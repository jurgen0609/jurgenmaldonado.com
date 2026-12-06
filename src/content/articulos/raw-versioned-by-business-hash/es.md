---
titulo: "Reprocesar sin contar dos veces: RAW versionada por hash de negocio"
entradilla: "La ingesta del caso ITSM vuelve a leer, a propósito, ventanas que ya cargó, y aun así cada versión de un evento entra una sola vez: {eventos} eventos en RAW, {hashesDistintos} hashes distintos."
fecha: "2026-12-06"
orden: 1
capacidad: "data-engineering"
proyecto: "itsm-analytics-e2e"
adrs: ["docs/adr/0002-incremental-marca-refresco-barrido.md"]
codigo: ["ingesta/hash_negocio.py", "dw/040_raw.sql"]
---

## La situación

El caso lee un log de auditoría real y anonimizado de ServiceNow a través de una API ITSM simulada: {eventos} eventos de {incidentes} incidentes. La API entrega los eventos por `sys_updated_at`, con un reloj propio. Hasta ahí, nada raro. El problema es que una herramienta ITSM real no garantiza que un evento sea visible en el instante que marca su fecha. Puede aparecer horas después, y la API simulada tiene una falla configurable que hace justamente eso.

Una ventana que solo pide lo posterior a la última fecha cargada pierde esos eventos para siempre. Nada falla y nada avisa. Las cifras quedan un poco bajas, para siempre. Por eso la ingesta tiene que volver a leer lo que ya recorrió, y eso solo funciona si releer no hace daño: reprocesar una ventana no puede agregar ni una fila duplicada a RAW. La spec lo deja escrito como requisito de la etapa de ingesta, y lo traté como lo primero que tenía que salir bien.

## La decisión

Versiono RAW por un hash de negocio. Cada evento lleva el sha256 de sus {columnasContrato} columnas de la fuente, serializadas como un arreglo JSON en el orden del contrato de esquema. No entra nada de la extracción: ni el reloj de la API, ni el batch, ni la fecha de carga. La misma versión de un evento da el mismo hash en cada corrida, y un índice único sobre ese hash hace que una segunda copia no tenga dónde caer.

Con eso resuelto, releer pasa a ser un seguro barato y no un riesgo. Cada batch extrae en tres pasadas y carga una sola vez:

1. La ventana, desde el watermark menos {solapeMinutos} minutos hasta el reloj de la API.
2. El refresco. Los incidentes cuyo último estado cargado no es `Closed`, y que llevan más de {refrescoHoras} horas sin eventos, se vuelven a pedir por número, hasta {refrescoTope} por batch, primero los que se quedaron quietos hace menos.
3. El barrido. Cada {barridoLotes} batches relee los últimos {barridoDias} días. Recupera los eventos atrasados de incidentes que el warehouse todavía no vio, que el refresco no puede pedir porque aún no conoce su número.

El watermark es el mayor `sys_updated_at` ya publicado, y nunca retrocede.

## Cómo funciona

El hash es pequeño a propósito. `serializar_evento` arma el arreglo de valores en el orden del contrato y `calcular_hash` lo resume:

```python fuente="ingesta/hash_negocio.py#L32-L47"
def calcular_hash(evento: Mapping[str, str]) -> bytes:
    """Calcula el hash de negocio de un evento.

    Solo entran las 36 columnas de la fuente: ningún dato de la extracción (reloj de la API,
    lote, fecha de carga), así la misma versión de un evento da el mismo hash en cada corrida.

    Args:
        evento: evento con las 36 columnas del contrato.

    Returns:
        El sha256, 32 bytes.

    Raises:
        KeyError: si falta una columna del contrato.
    """
    return hashlib.sha256(serializar_evento(evento)).digest()
```

Dos detalles pesan más de lo que parece. Los valores van en un arreglo JSON y no en un texto concatenado, así ningún contenido puede imitar el límite entre dos columnas: `"Caller 1"` seguido de `"2"` y `"Caller 12"` seguido de un valor vacío son eventos distintos, con hashes distintos. Y el serializador lee las columnas por nombre desde el contrato, así que un campo que la API agregue a su respuesta se ignora en vez de cambiar en silencio todos los hashes.

Del lado del warehouse, la garantía es una restricción y no una convención:

```sql fuente="dw/040_raw.sql#L67-L75"
-- La versión de un evento entra una sola vez: el reproceso de una ventana no duplica.
IF
    INDEXPROPERTY(
        OBJECT_ID(N'raw.evento_incidente'), N'UX_raw_evento_incidente_HashNegocio', 'IndexId'
    ) IS NULL
    BEGIN
        CREATE UNIQUE NONCLUSTERED INDEX UX_raw_evento_incidente_HashNegocio
            ON raw.evento_incidente (HashNegocio);
    END;
```

El procedimiento de carga, `raw.CargarEventosNuevos`, inserta solo las filas del batch cuyo hash todavía no está en RAW, dentro de una transacción que se revierte entera si falla cualquier paso. Antes de insertar, cuenta cuántas filas nuevas trajo cada pasada y lo anota en `ctrl.paso`. Esa cuenta es la que me dice si el refresco y el barrido se ganan su lugar: lo atrasado que recuperan queda medido, no supuesto. El índice es la red de seguridad. Si un cambio futuro al procedimiento pierde el `NOT EXISTS`, el insert falla contra el índice en vez de duplicar un día de eventos sin que nadie lo note.

## Lo que descarté

Una carga completa en cada corrida. Es simple e idempotente por construcción, y para un log de este tamaño habría funcionado. Pero relee los {eventos} eventos en cada batch, y el sentido del caso es un patrón que aguante una fuente real con años de historia.

Un watermark sin solape ni pasadas extra. Es la carga incremental de manual, y es la que pierde para siempre los eventos que llegan tarde. La prueba de retraso lo muestra.

Un solape grande, de días en vez de una hora, en lugar del refresco y el barrido. Cubre el atraso a costa de releer días en cada batch. El barrido hace esa relectura una vez cada {barridoLotes} batches.

Refrescar primero los incidentes quietos más antiguos. Los incidentes estancados por semanas llenan el tope en cada corrida, y lo atrasado reciente nunca se pide.

La que más tiempo me tomó descartar fue la clave natural del evento, `number` más `sys_mod_count`. En un log de auditoría parece la clave única obvia. La fuente no está de acuerdo: repite esa clave con contenido distinto en {duplicadosClave} casos. Un índice único sobre la clave habría botado versiones que silver necesita ver, para que la regla de calidad GR01 elija la que gana y mande la otra a quarantine. El hash de la fila completa conserva cada versión distinta en RAW y deja esa decisión a la capa que le corresponde.

## Cómo se prueba

La idempotencia es una afirmación, así que la suite de integración intenta romperla. Una prueba carga un batch, lo vuelve a cargar, después lleva el watermark al inicio del log y carga una tercera vez. El segundo y el tercer batch publican los dos, con {filasReproceso} filas nuevas. Otra deja caer la API a mitad de un batch y comprueba que el batch fallido no deja nada. La más pesada carga dos veces el log real completo: la primera carga trae {eventos} filas y la segunda trae {filasReproceso}.

Lo atrasado tiene su propia prueba. La API simulada retrasa un incidente del fixture, el barrido se configura para correr más seguido, y la prueba comprueba que el barrido recupera los primeros eventos que la ventana ya había dejado atrás y que el refresco recupera el cierre.

El hash también tiene pruebas unitarias. Un hash de referencia queda fijado sobre una fila del fixture, así un cambio en la serialización hace fallar una prueba en vez de obligar a recargar todo. El orden de las claves y los campos ajenos no cambian el hash; un valor distinto sí, y también mover texto entre columnas vecinas. Si falta una columna del contrato, el cálculo lanza un error en vez de resumir una fila incompleta.

En la simulación diaria del log completo, RAW termina con {eventos} eventos y {hashesDistintos} hashes distintos, todos publicados.

## Qué cambia a escala

El hash depende del nombre y del orden de las {columnasContrato} columnas. Es un acoplamiento real, y prefiero que sea ruidoso. La regla de contrato de esquema CS01 frena el batch antes de calcular cualquier hash si una columna cambia de nombre, aparece o se mueve, así un cambio de esquema pasa a ser una migración deliberada y no un recálculo silencioso de la historia.

Con N fuentes, `ctrl.marca_agua` ya guarda una fila por fuente, y el contrato pasa a ser uno por fuente. Con un orquestador, cada batch es una tarea que reintenta sola. Los parámetros de las tres pasadas viven en `cfg.parametro` y se calibran con un commit, así que moverlos es un cambio revisado y no una edición de código. Un índice filtrado sobre las filas sin publicar mantiene pequeña la búsqueda de lo pendiente mientras RAW crece.

Lo primero que revisaría frente a una fuente real es el tope del refresco. En la simulación, muchos batches califican más incidentes de los que el tope permite, y la mayoría son tickets resueltos que esperan el cierre automático, quietos por naturaleza. Mantuve {refrescoTope} y dejé que el barrido cubra el resto. Una fuente con otra política de cierre podría justificar otro número. Eso es un cambio de una fila, con su evidencia en el commit.
