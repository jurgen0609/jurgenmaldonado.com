---
titulo: "Cifras de control acordadas antes de construir y cuadradas por batch"
entradilla: "Antes de que el caso ITSM tuviera un warehouse, su spec ya decía cuánto tenían que dar las cifras. Cada batch cuadra contra ellas dentro de la transacción de publicación, y el semantic model guarda evidencia versionada de que también cuadra."
fecha: "2026-12-06"
orden: 3
capacidad: "data-modeling"
proyecto: "itsm-analytics-e2e"
adrs:
  [
    "docs/adr/0011-gold-en-la-transaccion-de-publicacion.md",
    "docs/adr/0014-cuadre-del-modelo-con-evidencia-y-huella.md",
  ]
codigo: ["dw/089_ctrl_publicacion.sql", "herramientas/cuadre_modelo.py"]
---

## La situación

La mayoría de las cifras equivocadas de un dashboard no están lo bastante equivocadas como para notarse. Un join que pierde unas filas, un filtro que se cuela, una measure que cuenta como resueltos incidentes abiertos: el total se mueve una fracción de punto y nadie puede decir si está bien, porque nadie escribió antes qué era estar bien.

En el caso ITSM lo escribí primero. La sección 8 de la spec lista las cifras de control, calculadas directo del CSV de la fuente por el perfil de datos y las reglas de quarantine, antes de que existiera un warehouse o un modelo: {eventos} eventos en RAW, {eventosTransicion} eventos en el hecho de transiciones, {incidentes} incidentes, {incidentesResueltosLog} con fecha de resolución, {incidentesEnSlaLog} que cumplieron el SLA, una mediana de {medianaHorasLog} horas a resolución y un promedio de {mediaHorasLog}, más reaperturas y reasignaciones. La regla que las acompaña es corta. El pipeline y el reporte tienen que cuadrar exacto con ellas.

## La decisión

Las cifras de control son datos, y cuadrar con ellas es una compuerta.

Viven en `cfg.cifra_control`, con su valor esperado y el reloj de la API desde el que valen (el final del log), cargadas desde una semilla como las reglas de calidad y cubiertas por la misma huella del despliegue. Una cifra de la semilla que nadie mide cuenta como diferencia, así la lista no se pudre en silencio.

Gold se reconstruye dentro de la transacción de publicación de cada batch: marcar lo pendiente como publicado, reconstruir la estrella, medir y recién ahí decidir. La regla que mide, CC01, hace {cuadresPorLote} cuadres entre capas en cada batch: RAW publicado fuera de quarantine contra el hecho de transiciones, incidentes de silver contra el hecho de incidentes, y la suma de eventos por incidente contra el hecho de transiciones. Cuando el reloj de la API llega al final del log, revisa además las {cifrasModelo} cifras de la sección 8, con dos decimales. CC01 frena el batch, y frenar acá significa esto:

```sql fuente="dw/089_ctrl_publicacion.sql#L255-L263"
        -- Un FRENA revierte la publicación entera: RAW sigue pendiente, la marca no avanza y gold
        -- vuelve al último lote bueno.
        IF @ResultadoCc01 = @ResultadoFrena
            BEGIN
                ROLLBACK TRANSACTION;

                SET @Estado = 'frenado';
                SET @FilasPublicadas = 0;
            END
```

O se publican juntos el batch, el watermark y gold, o no se publica ninguno. El reporte solo puede leer una estrella que cuadra.

## Cómo funciona

Hay un detalle ahí que me costó dejar bien. El resultado de CC01 se escribe después de cerrar la transacción, en las dos ramas. Si se escribiera adentro, un freno revertiría su propio registro, y la página de calidad mostraría un batch frenado sin motivo.

El warehouse fue la mitad fácil. El semantic model costó más, porque el reporte lee measures y no tablas, y solo Power BI Desktop o un servicio de pago evalúan DAX. El CI corre en Linux y no tiene ninguno de los dos. Así que la medición corre en local: un script de PowerShell encuentra Desktop con el proyecto abierto, corre una query DAX por ADOMD con las mismas measures que pinta el reporte, sin filtros, y le pasa el resultado a Python, que decide si cuadra. No hay más tolerancia que la precisión que imprime la spec.

El resultado se escribe en `docs/qa/cuadre-modelo.json` y entra al repo, con el valor esperado según la spec y según `cfg`, el valor obtenido y una huella sha256 de la definición TMDL del modelo. El CI no puede medir, pero sí comprobar que la evidencia siga cuadrando con la spec y, donde está versionado el modelo, que todavía lo describa:

```python fuente="herramientas/cuadre_modelo.py#L333-L340"
    if evidencia is None:
        raise CuadreInvalidoError(
            f"Falta {RUTA_EVIDENCIA_RELATIVA}: correr herramientas/cuadrar_modelo.ps1"
        )
    if huella is not None and evidencia["huella"] != huella:
        raise CuadreInvalidoError(
            "El TMDL cambió después de la medición: correr herramientas/cuadrar_modelo.ps1"
        )
```

Si cambia una measure, una relación o una tabla, la huella se mueve. El gate da NO-GO hasta que alguien vuelva a medir. El archivo de Power BI no se publica, así que en el repo público esta capa compara solo las cifras. La misma capa relee la sección 8 en cada corrida, así que una cifra editada en la spec que ya no cuadra, o una fila renombrada, también la rompe.

Escribir las cifras temprano rindió de una forma que no esperaba. La spec imprime {pctSlaControl} % junto a {incidentesEnSlaLog} de {incidentes} incidentes, pero el KPI de SLA del modelo mide sobre los resueltos: {enSlaResueltosLog} de {incidentesResueltosLog}. Los dos redondean a {pctSlaControl} %, por coincidencia. El titular que muestra el sitio, {pctSla} %, es el mismo KPI sobre una tercera población, los {resueltosPeriodo} incidentes resueltos en el período representativo, {enSlaPeriodo} de ellos a tiempo. Tres números, una sola definición, y la población de cada uno escrita al lado. Sin las cifras de control habría tenido un porcentaje y una discusión.

## Lo que descarté

Medir CC01 después del commit. Dejaría frente al reporte un gold que no cuadra hasta el batch siguiente.

Escribir las cifras fijas en el procedimiento. Quedarían escondidas del despliegue y de su huella, y el freno no se podría probar con un fixture sintético.

Reconstruir desde el inicio solo los incidentes que tocó un batch. Es más código y dos caminos de carga antes de saber si hacen falta. Queda como camino de crecimiento, con su disparador escrito en el ADR.

Para el modelo: correr DAX en el CI, que en Linux no tiene motor tabular y no justifica un servicio de pago para un portafolio; evidencia sin huella, que quedaría vieja sin aviso la primera vez que cambie una measure; y una huella solo de las measures que se cuadran, porque una relación o una tabla también pueden mover las cifras, y separar qué afecta a qué no vale el riesgo.

## Cómo se prueba

Con el fixture sintético, una prueba adelanta la fecha desde la que valen las cifras de la sección 8 a antes de que empiece el fixture, así ninguna puede cuadrar. El batch frena por CC01 con las {cifrasModelo} cifras como diferencia, gold queda sin incidentes y el watermark no se mueve. La prueba devuelve la fecha, y el batch siguiente publica con CC01 en cero. Otras pruebas comprueban que republicar no cambia gold ni sus claves, y que una versión posterior de un evento saca de gold a la publicada, como pide GR01.

La carga completa del CSV real da exactas en gold las {cifrasModelo} cifras, con CC01 en cero. En la simulación día por día del log completo, CC01 queda en cero en todos los batches, y el último cierra {cuadresUltimoLote} cuadres sin diferencia. Del lado del modelo, cada cifra que el modelo puede calcular cuadra con la spec, y `cfg` coincide con la spec en todas las cifras que guarda. Los eventos en RAW son la excepción que el modelo no ve, porque RAW no se importa, así que esa la sigue cuadrando CC01.

## Qué cambia a escala

Reconstruir la estrella entera en cada publicación es una elección con un precio conocido. Hoy toma segundos por batch. El ADR nombra el umbral en el que pasaría a reconstruir solo los incidentes tocados, y gold ya tiene la forma para eso: cada fila de transición guarda las horas desde el evento anterior y no hasta el siguiente, así una fila no cambia cuando llegan eventos posteriores.

Del lado del modelo, el paso que necesita a una persona es la medición local. Con un motor tabular dentro del pipeline, como una capacidad de pago, el mismo chequeo de Python podría correr contra una medición en vivo en vez de contra evidencia versionada, y la huella pasaría a ser una segunda línea de defensa y no la única. Las cifras mismas no se moverían. Se acordaron antes de que existiera la primera tabla, y esa es la parte que conservaría en cualquier proyecto.
