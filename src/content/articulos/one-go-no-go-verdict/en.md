---
titulo: "One GO/NO-GO verdict for my machine and the CI"
entradilla: "The ITSM case checks itself in {capasGate} layers, on Windows with private tools and on Linux in GitHub Actions. One Python module decides the verdict in both places, and a check that did not run counts as a failure."
fecha: "2026-12-06"
orden: 4
capacidad: "dataops"
proyecto: "itsm-analytics-e2e"
adrs: ["docs/adr/0007-linters-publicos-y-propios.md", "docs/adr/0015-bpa-en-el-gate-local.md"]
codigo: ["herramientas/gate_qa.py", ".github/workflows/ci.yml"]
---

## The situation

By the end of the ITSM case there was a lot to check before calling a change done: linters for Python and SQL, unit tests, integration tests against SQL Server and the mock API, a simulation of the whole log, the control figures, the reconciliation of the semantic model, the Power BI project against its schemas, secrets, documentation, my own linters and the Best Practice Analyzer.

Those checks run in two very different places. My machine is Windows, with Power BI Desktop, Tabular Editor and tools I do not publish. GitHub Actions is Linux, public, and has none of that. The usual way this goes wrong is quiet. The workflow YAML decides one thing, a local script decides another, and one day a check stops running in one of them and everything stays green.

## The decision

The verdict is defined once, in `herramientas/gate_qa.py`, layer by layer. There are {capasGate}: the ones in the public repo and three more, for the Power BI file and my own linters, which a separate module adds to the same function. Each layer returns ok, failure or not applicable. The verdict is GO if no layer fails, and a layer that left no result counts as a failure.

In CI, each job runs its own layers with `--modo ci` and leaves one JSON result per layer as an artifact. A final job collects them and asks the same module for the verdict. On my machine, the gate runs every layer and adds what lives outside the repo: my own code linters and the scan of the terms that can never be published. Their paths come from `.env`. Without them, the local gate is NO-GO, not a quieter GO.

The local run writes its report to `docs/qa/gate.md`, which is committed. It shows the result of my private linters, never their code or the list of terms. The public repo shows the outcome of my tooling without shipping the tooling.

## How it works

Most of the module is the layers themselves. The part that makes the verdict honest is short:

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

The loop goes over the layers the verdict requires, not over the results that happened to arrive. A job that crashed before writing its file, an artifact that failed to upload, a layer someone forgot to wire into a new job: all of them become a failure with a reason, instead of disappearing from the list. The function that decides GO also refuses an empty list. Python's `all()` is true over nothing, and a gate where nothing ran should not pass. The one exception is written down: at the quick level of a pull request, if the change does not touch the pipeline, the warehouse layers are marked not applicable.

The CI side only moves results around. The workflow has {jobsCi} jobs, and the last one is the gate:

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

`if: always()` is the important line. Without it, a failing job would skip the gate, and the summary would never say which layer failed or why. The gate also runs the layers that need no database: the model check and the documentation. And if the job that computes the level left no output, it demands the full verdict. Actions are pinned to a commit hash, and checkout does not keep the token.

The integration job behind it starts SQL Server and the mock API with Docker Compose, creates fresh random credentials on every run and masks them in the log. It downloads the public source once, verifies its sha256, and caches it. At the full level, the simulation layer then replays the whole log week by week on a database it recreates each time: {lotesSemanales} batches, every one of which has to publish.

One more thing that taught me not to trust exit codes. Tabular Editor exits with 0 when the analyzer finds problems, and also when it cannot load the model at all, in which case it reports no findings. The analyzer layer requires the line that says the analysis ran, and fails if the output says the model did not load.

## What I ruled out

The verdict written in the workflow YAML. That gives two definitions of GO, one for CI and one for my machine, and they drift.

Publishing my own linters in the repo. They are part of how I work, and the portfolio shows what they found, not their code.

Installing them in CI from a private repository. It needs a token with access to that repository stored in a public one, and it ties the CI of anyone who clones the repo to access they do not have.

Public linters only, everywhere. Simpler, but the local gate would lose the checks on headers, comments and environment values that I hold all my code to. Anyone who clones the repo runs the same gate as the CI; my local gate is a superset of it, never a different verdict on the same layers.

## How it is proven

The verdict has its own unit tests. All layers ok is GO. Not applicable does not block. One failure is NO-GO. A missing layer becomes a failure that says "no result" and makes the verdict NO-GO. No results at all is not GO. The results also survive the round trip through JSON, which is how they travel between jobs.

The last local run is in the repo. It closed GO with all {capasGate} layers ok: {pruebasUnitarias} unit tests and {pruebasIntegracion} integration tests passing, the deploy rerun with no changes, {lotesSemanales} weekly batches published with none stopped, CC01 at zero in the last batch with {cuadresUltimoLote} reconciliations and no difference, the model evidence still matching its fingerprint, gitleaks clean over the whole history, and no listed term anywhere in the repo.

## What changes at scale

If the project gains authors, the private linters either become a versioned package or are replaced by equivalent public rules, and that layer starts running in CI too. That is the growth path written in the ADR.

The slowest layer is the simulation, a few minutes of replaying the log. It is also the one I would keep longest, because it is the closest thing to running the pipeline for a year. A bigger source would push me to replay a sample on every push and the full log on a schedule, and the verdict would not need to change at all. A new layer is its function plus one entry in the tuple of required layers.

This site works the same way. Its local gate runs the CI checks plus the ones that need private files, like that list of terms.
