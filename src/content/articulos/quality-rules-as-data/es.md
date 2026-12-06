---
titulo: "Reglas de calidad como datos: umbrales que cambian con un commit"
entradilla: "En el caso ITSM cada una de las {reglas} reglas de calidad es una fila con sus umbrales y su origen, un solo procedimiento las convierte en veredicto, y recalibrar una regla deja rastro en git."
fecha: "2026-12-06"
orden: 2
capacidad: "data-quality"
proyecto: "itsm-analytics-e2e"
adrs: ["docs/adr/0010-reglas-sobre-estado-candidato.md", "docs/adr/0009-despliegue-dw-reejecutable.md"]
codigo: ["dw/090_semilla_cfg.sql", "dw/085_ctrl_reglas.sql"]
---

## La situación

Cada lote del caso ITSM llega a la misma pregunta antes de publicar nada: ¿lo pendiente está lo bastante bien? La spec responde con {reglas} reglas de calidad, cada una con su capa, su severidad y su umbral. Una regla que FRENA deja el lote fuera de gold, y el reporte sigue mostrando el último lote bueno. Una regla que AVISA deja publicar el lote y aparece en la página de calidad del reporte.

Escribir las reglas fue lo fácil. Los umbrales no quedaron fijos el primer día: calibré varios mientras construía, contra una simulación día por día del log completo. En la mayoría de los pipelines que he visto, un umbral así termina como un literal en un `if` de Python, en una vista o a mitad de un procedimiento almacenado. Seis meses después alguien pregunta por qué el control de duplicados frena justo ahí, y la única respuesta es un blame sobre una línea de código con un mensaje de commit que dice "ajusta umbral".

Quería que esa pregunta tuviera una respuesta mejor, al lado del número mismo.

## La decisión

Las reglas son datos. La tabla `cfg.regla` guarda una fila por regla: id, nombre, qué mide, capa, severidad, unidad, un umbral de aviso, un umbral de freno, si las filas que fallan van a cuarentena, si la regla está activa y una columna de texto con el origen del umbral. Una regla que frena sin umbral de freno la rechaza una restricción CHECK, así ninguna fila puede decir FRENA y no dispararse nunca.

Las filas salen de un archivo semilla que se aplica con un `MERGE` en cada despliegue. El repo es la fuente de verdad. Calibrar un umbral es un commit, y un cambio hecho a mano en la base se revierte en el siguiente despliegue. Esta es la fila de GR01, la regla que mantiene única la clave del evento:

```sql fuente="dw/090_semilla_cfg.sql#L26-L31"
    , (
        'GR01', N'Clave de evento única'
        , N'La clave (number, sys_mod_count) es única; las filas sobrantes van a cuarentena.'
        , 'silver', 'FRENA', N'eventos del lote que sobran por clave repetida', 'eventos'
        , 0, 10, 1, 1, N'Perfil, sección 4: 5 en el log; simulación diaria (T4): hasta 2 por lote'
    )
```

Conviene leerla desde el final. El último valor es la razón de los números que van antes: el perfil de la fuente encontró los duplicados en el log, y la simulación diaria vio como máximo dos por lote. Avisa desde el primer evento sobrante, frena sobre {umbralFreno} en un lote y manda las filas sobrantes a cuarentena.

## Cómo funciona

Un solo procedimiento, `ctrl.EvaluarReglas`, evalúa todas las reglas de un lote dentro de una transacción. No mira silver tal como está publicado. Lee el estado candidato, lo publicado más lo pendiente menos lo que está en cuarentena, a través de las mismas funciones en línea que definen silver, con un parámetro encendido. Así las reglas juzgan exactamente lo que silver va a mostrar si el lote publica, y hay una sola derivación de cosas como la fecha de resolución.

El orden es fijo. Primero la cuarentena (GR01 y ES01, las reglas que retiran filas), después las reglas sobre los eventos pendientes, sobre los incidentes tocados, sobre todo el estado y sobre la operación misma (frescura y volumen). Cada medición cae en una variable de tabla. El veredicto sale de un solo lugar:

```sql fuente="dw/085_ctrl_reglas.sql#L591-L610"
        INSERT INTO ctrl.resultado_regla (
            IdLote, IdRegla, Valor, FilasAfectadas, Resultado, UmbralAviso, UmbralFreno, Detalle
        )
        SELECT
            @IdLote AS IdLote
            , reg.IdRegla
            , med.Valor
            , med.FilasAfectadas
            , CASE
                WHEN reg.UmbralFreno IS NOT NULL AND med.Valor > reg.UmbralFreno THEN 'FRENA'
                WHEN reg.UmbralAviso IS NOT NULL AND med.Valor > reg.UmbralAviso THEN 'AVISA'
                ELSE 'OK'
            END AS Resultado
            , reg.UmbralAviso
            , reg.UmbralFreno
            , med.Detalle
        FROM @Medicion AS med
        INNER JOIN cfg.regla AS reg
            ON med.IdRegla = reg.IdRegla
        WHERE reg.EsActiva = 1;
```

Los umbrales se copian a cada fila de resultado a propósito. Si una regla se recalibra el mes que viene, la auditoría de los lotes del mes pasado sigue mostrando los números con los que se juzgaron. Python solo lee el resultado y frena el lote si alguna regla dice FRENA. El contrato de esquema, que la ingesta revisa al cargar, aplica la misma comparación contra la misma tabla.

## Lo que descarté

Una consulta por regla, enviada desde Python. Habrían sido {viajesPorLote} viajes por lote y la lógica repartida entre dos lenguajes.

GR01 revisada solo dentro del lote. La simulación diaria mostró que {duplicadosEntreLotes} de los {duplicadosClave} duplicados llegan en lotes distintos, así que la versión que gana puede aparecer después de que la que pierde ya se publicó. GR01 compara contra todo el estado, y si la que pierde estaba publicada, pasa a cuarentena en el lote que trae a la ganadora.

Revertir la cuarentena de un lote frenado. Parece más ordenado, pero entonces la página de calidad no podría mostrar por qué se frenó el lote. La cuarentena sobrevive al freno y sigue contando, así que el lote vuelve a frenar hasta que alguien corrija la fuente o el umbral.

Listas de dominio escritas dentro del procedimiento. Los estados válidos y la matriz de prioridad son tablas con su propia semilla, así la dimensión de estado de gold las reusa en vez de repetirlas.

## Cómo se prueba

La suite de integración dispara cada regla con un caso armado para ella, y comprueba que una base limpia da OK en todas. Otras pruebas cubren lo que rodea a las reglas. Una versión posterior manda a cuarentena la publicada. Evaluar un lote dos veces reemplaza sus resultados sin duplicar la cuarentena. La restricción CHECK rechaza una regla que frena sin umbral de freno. Una fila de la semilla alterada a mano en la base la detecta la huella del despliegue y la restaura el `MERGE`.

La prueba que más me gusta cambia la configuración, no el código. Pone en cero el umbral de freno de GR01 y corre un lote. El lote frena, la publicación se omite y la marca de agua no se mueve. Una segunda corrida vuelve a frenar, porque la cuarentena sigue contando. Después la prueba restaura el umbral, y el lote siguiente publica con una fila en cuarentena.

La calibración misma queda registrada. El primer umbral de freno de GR01 y ES01 era un porcentaje del lote. En la simulación diaria, un solo evento sobrante frenaba {lotesFrenadosCalibracion} lotes que por lo demás estaban bien. La corrección fue una enmienda a la spec, E6, y un cambio en la semilla: frenar sobre {umbralFreno} eventos en un lote.

Con el log completo, {cuarentena} eventos quedan en cuarentena y {eventosTransicion} llegan a gold como transiciones. La corrida publicada tiene {lotes} lotes, {lotesFrenados} de ellos frenados, y el último lote cierra con {reglasAvisa} reglas en aviso, cada una visible con su valor en la página de calidad.

## Qué cambia a escala

El costo está en las reglas que describen todo el estado candidato, como el conteo de reaperturas o las resoluciones tomadas del log. Cada lote relee todo para ellas, y eso casi triplicó el tiempo de la simulación diaria. Con más historia, esas reglas pasan a los incidentes tocados y mantienen el total por diferencia.

La semilla con `MERGE` le queda bien a un proyecto de un autor y a un almacén que se reconstruye desde la fuente. Con varios autores, o con una base de producción que no se puede reconstruir, el caso pasa a migraciones versionadas, y los archivos numerados de `dw/` ya tienen la forma que esas herramientas esperan. Las reglas siguen siendo filas en los dos casos. Sumar una sigue siendo un insert con sus umbrales y su razón, más la medición en el procedimiento y un caso de prueba que la dispare.
