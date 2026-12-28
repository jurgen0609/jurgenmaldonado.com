---
titulo: "Un solo veredicto GO/NO-GO para mi máquina y el CI"
entradilla: "El caso ITSM se revisa a sí mismo en {capasGate} capas, en Windows con herramientas privadas y en Linux en GitHub Actions. Un solo módulo de Python decide el veredicto en los dos lados, y una revisión que no corrió cuenta como falla."
fecha: "2026-12-06"
orden: 4
capacidad: "dataops"
proyecto: "itsm-analytics-e2e"
adrs: ["docs/adr/0007-linters-publicos-y-propios.md", "docs/adr/0015-bpa-en-el-gate-local.md"]
codigo: ["herramientas/gate_qa.py", ".github/workflows/ci.yml"]
---

## La situación

Al final del caso ITSM había mucho que revisar antes de dar un cambio por terminado: linters de Python y SQL, pruebas unitarias, pruebas de integración contra SQL Server y la API simulada, una simulación del log completo, las cifras de control, el cuadre del semantic model, el proyecto de Power BI contra sus schemas, secretos, documentación, mis linters propios y el Best Practice Analyzer.

Esas revisiones corren en dos lugares muy distintos. Mi máquina es Windows, con Power BI Desktop, Tabular Editor y herramientas que no publico. GitHub Actions es Linux, público, y no tiene nada de eso. La forma habitual en que esto sale mal es silenciosa. El YAML del workflow decide una cosa, un script local decide otra, y un día una revisión deja de correr en uno de los dos y todo sigue en verde.

## La decisión

El veredicto se define una sola vez, en `herramientas/gate_qa.py`, por capas. Son {capasGate}: las del repo público y tres más, para el archivo de Power BI y mis linters propios, que un módulo aparte suma a la misma función. Cada capa devuelve ok, falla o no aplica. El veredicto es GO si ninguna capa falla, y una capa que no dejó resultado cuenta como falla.

En el CI, cada job corre sus propias capas con `--modo ci` y deja un resultado JSON por capa como artefacto. Un job final los junta y le pide el veredicto al mismo módulo. En mi máquina, el gate corre todas las capas y suma lo que vive fuera del repo: mis linters de código propios y el escaneo de los términos que nunca pueden publicarse. Sus rutas llegan por `.env`. Sin ellas, el gate local es NO-GO, no un GO más callado.

La corrida local escribe su reporte en `docs/qa/gate.md`, que entra al repo. Muestra el resultado de mis linters privados, nunca su código ni la lista de términos. El repo público muestra lo que encontraron mis herramientas sin publicar las herramientas.

## Cómo funciona

Casi todo el módulo son las capas mismas. La parte que hace honesto al veredicto es corta:

```python fuente="herramientas/gate_qa.py#L858-L871"
    omitidas = CAPAS_ALMACEN if nivel == NIVEL_RAPIDO and sin_pipeline else ()
    consolidados = []
    for capa in capas:
        if capa in resultados:
            consolidados.append(resultados[capa])
        elif capa in omitidas:
            consolidados.append(ResultadoCapa(capa, ESTADO_NO_APLICA, MOTIVO_SIN_PIPELINE))
        else:
            consolidados.append(
                ResultadoCapa(
                    capa, ESTADO_FALLA, "Sin resultado: la capa no corrió o su job no lo dejó"
                )
            )
    return consolidados
```

El recorrido va sobre las capas que el veredicto exige, no sobre los resultados que llegaron. Un job que se cayó antes de escribir su archivo, un artefacto que no subió, una capa que alguien olvidó conectar a un job nuevo: todos pasan a ser una falla con su motivo, en vez de desaparecer de la lista. La función que decide el GO además rechaza una lista vacía. El `all()` de Python es verdadero sobre nada, y un gate en el que no corrió nada no debería pasar. La excepción está escrita: en el nivel rápido de un pull request, si el cambio no toca el pipeline, las capas del warehouse quedan como no aplica.

El lado del CI solo mueve resultados. El workflow tiene {jobsCi} jobs, y el último es el gate:

```yaml fuente=".github/workflows/ci.yml#L203-L227"
  gate:
    needs: [nivel, estilo, unitarias, integracion, secretos]
    # Corre aunque un job falle: una capa sin resultado también es NO-GO, y el resumen lo muestra.
    if: always()
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    env:
      # Si el job nivel no dejó salida, el veredicto es el estricto: completo y con pipeline.
      NIVEL: ${{ needs.nivel.outputs.nivel || 'completo' }}
      TOCA_PIPELINE: ${{ needs.nivel.outputs.toca_pipeline }}
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1  # v7.0.1
        with:
          persist-credentials: false
      - uses: ./.github/actions/preparar-entorno
      - name: Resultados de los jobs
        uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333  # v8.0.2
        with:
          pattern: qa-*
          path: ${{ runner.temp }}/qa
      - name: Capas cuadre_modelo y documentacion
        run: >-
          python -m herramientas.gate_qa --modo ci
          --capa cuadre_modelo --capa documentacion
          --carpeta "$RUNNER_TEMP/qa/qa-gate"
```

`if: always()` es la línea importante. Sin ella, un job que falla haría saltar el gate, y el resumen nunca diría qué capa falló ni por qué. El gate también corre las capas que no necesitan base de datos: el cuadre del modelo y la documentación. Y si el job que calcula el nivel no dejó salida, exige el veredicto completo. Las acciones van fijadas a un hash de commit, y el checkout no guarda el token.

El job de integración que está detrás levanta SQL Server y la API simulada con Docker Compose, crea credenciales aleatorias nuevas en cada corrida y las enmascara en el log. Descarga la fuente pública una vez, verifica su sha256 y la deja en caché. En el nivel completo, la capa de simulación reproduce después el log completo semana a semana sobre una base que recrea cada vez: {lotesSemanales} batches, y cada uno tiene que publicar.

Una cosa más que me enseñó a no confiar en los códigos de salida. Tabular Editor sale con 0 cuando el analizador encuentra problemas, y también cuando ni siquiera puede cargar el modelo, en cuyo caso no reporta hallazgos. La capa del analizador exige la línea que dice que el análisis corrió, y falla si la salida dice que el modelo no cargó.

## Lo que descarté

El veredicto escrito en el YAML del workflow. Eso da dos definiciones de GO, una para el CI y otra para mi máquina, y se separan con el tiempo.

Publicar mis linters propios en el repo. Son parte de cómo trabajo, y el portafolio muestra lo que encontraron, no su código.

Instalarlos en el CI desde un repositorio privado. Necesita un token con acceso a ese repositorio guardado en uno público, y ata el CI de cualquiera que clone el repo a un acceso que no tiene.

Solo linters públicos, en todos lados. Es más simple, pero el gate local perdería las revisiones de cabeceras, comentarios y valores de entorno que le exijo a todo mi código. Quien clona el repo corre el mismo gate que el CI; mi gate local es un superconjunto, nunca un veredicto distinto sobre las mismas capas.

## Cómo se prueba

El veredicto tiene sus propias pruebas unitarias. Todas las capas en ok es GO. No aplica no bloquea. Una falla es NO-GO. Una capa que falta pasa a ser una falla que dice "sin resultado" y deja el veredicto en NO-GO. Ningún resultado no es GO. Los resultados además sobreviven la ida y vuelta por JSON, que es como viajan entre jobs.

La última corrida local está en el repo. Cerró en GO con las {capasGate} capas en ok: {pruebasUnitarias} pruebas unitarias y {pruebasIntegracion} de integración pasando, el despliegue reejecutado sin cambios, {lotesSemanales} batches semanales publicados sin ningún freno, CC01 en cero en el último batch con {cuadresUltimoLote} cuadres sin diferencia, la evidencia del modelo todavía igual a su huella, gitleaks limpio sobre toda la historia y ningún término de la lista en todo el repo.

## Qué cambia a escala

Si el proyecto suma autores, los linters privados pasan a ser un paquete versionado o se reemplazan por reglas públicas equivalentes, y esa capa empieza a correr también en el CI. Ese es el camino de crecimiento que deja escrito el ADR.

La capa más lenta es la simulación, unos minutos reproduciendo el log. También es la que más tiempo conservaría, porque es lo más parecido a correr el pipeline durante un año. Una fuente más grande me llevaría a reproducir una muestra en cada push y el log completo con una programación, y el veredicto no tendría que cambiar en nada. Una capa nueva es su función más una entrada en la tupla de capas exigidas.

Este sitio funciona igual. Su gate local corre las revisiones del CI más las que necesitan archivos privados, como esa lista de términos.
