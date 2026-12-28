---
titulo: "Control figures agreed before building and checked on every batch"
entradilla: "Before the ITSM case had a warehouse, its spec already said what the numbers had to be. Every batch reconciles against them inside the publishing transaction, and the semantic model carries versioned evidence that it does too."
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

## The situation

Most wrong numbers on a dashboard are not wrong enough to notice. A join that drops a few rows, a filter that leaks, a measure that counts open incidents as resolved: the total moves by a fraction of a percent and nobody can say whether it is right, because nobody wrote down beforehand what right was.

In the ITSM case I wrote it down first. Section 8 of the spec lists the control figures, computed straight from the source CSV by the data profile and the quarantine rules, before there was a warehouse or a model: {eventos} events in RAW, {eventosTransicion} events in the transition fact, {incidentes} incidents, {incidentesResueltosLog} with a resolution date, {incidentesEnSlaLog} that met the SLA, a median of {medianaHorasLog} hours to resolution and a mean of {mediaHorasLog}, plus reopenings and reassignments. The rule attached to them is short. The pipeline and the report have to match them exactly.

## The decision

The control figures are data, and matching them is a gate.

They live in `cfg.cifra_control`, with their expected value and the API clock from which they apply (the end of the log), loaded from a seed like the quality rules and covered by the same deploy fingerprint. A figure in the seed that nobody measures counts as a difference, so the list cannot rot quietly.

Gold is rebuilt inside the publishing transaction of each batch: mark the pending rows as published, rebuild the star, measure, and only then decide. The rule that measures, CC01, does {cuadresPorLote} reconciliations between layers on every batch: published RAW outside quarantine against the transition fact, silver incidents against the incident fact, and the sum of events per incident against the transition fact. Once the API clock reaches the end of the log, it also checks the {cifrasModelo} figures of section 8, to two decimals. CC01 stops the batch, and stopping here means this:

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

Either the batch, the watermark and gold publish together, or none of them does. The report can only ever read a star that reconciles.

## How it works

There is one detail in there that took me a while to get right. The result of CC01 is written after the transaction closes, in both branches. If it were written inside, a stop would roll back its own record, and the data quality page would show a stopped batch with no reason.

The warehouse was the easy half. The semantic model was harder, because the report reads measures, not tables, and only Power BI Desktop or a paid service can evaluate DAX. The CI runs on Linux and has neither. So the measurement runs locally: a PowerShell script finds Desktop with the project open, runs one DAX query through ADOMD with the same measures the report draws, no filters, and hands the result to Python, which decides whether it reconciles. There is no tolerance beyond the precision the spec prints.

The result is written to `docs/qa/cuadre-modelo.json` and committed, with the expected value from the spec and from `cfg`, the value obtained, and a sha256 fingerprint of the model's TMDL definition. The CI cannot measure, but it can check that the evidence still matches the spec and, where the model is versioned, that it still describes it:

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

Change a measure, a relationship or a table and the fingerprint moves. The gate says NO-GO until someone measures again. The Power BI file is not published, so in the public repo this layer compares the figures only. The same layer rereads section 8 on every run, so a figure edited in the spec that no longer matches, or a renamed row, breaks it too.

Writing the figures down early paid off in a way I did not expect. The spec prints {pctSlaControl} % next to {incidentesEnSlaLog} of {incidentes} incidents, but the SLA KPI in the model measures over resolved incidents: {enSlaResueltosLog} of {incidentesResueltosLog}. Both round to {pctSlaControl} %, by coincidence. The headline the site shows, {pctSla} %, is the same KPI over a third population, the {resueltosPeriodo} incidents resolved in the representative period, {enSlaPeriodo} of them on time. Three numbers, one definition, and the population of each one written next to it. Without the control figures I would have had one percentage and an argument.

## What I ruled out

Measuring CC01 after the commit. It would leave a gold that does not reconcile in front of the report until the next batch.

Hard-coding the figures in the procedure. They would hide from the deploy and its fingerprint, and the stop could not be tested with a synthetic fixture.

Rebuilding only the incidents a batch touched, from the start. It means more code and two load paths before knowing whether they are needed. It stays as the growth path, with its trigger written in the ADR.

For the model: running DAX in CI, which has no tabular engine on Linux and does not justify a paid service for a portfolio; evidence without a fingerprint, which would go stale without warning the first time a measure changes; and a fingerprint of only the reconciled measures, because a relationship or a table can move the figures too, and splitting what affects what is not worth the risk.

## How it is proven

With the synthetic fixture, one test moves the date from which the section 8 figures apply to before the fixture starts, so none of them can match. The batch stops on CC01 with all {cifrasModelo} figures as differences, gold has no incidents and the watermark has not moved. The test puts the date back, and the next batch publishes with CC01 at zero. Other tests check that republishing does not change gold or its keys, and that a later version of an event takes the published one out of gold, as GR01 requires.

The full load of the real CSV gives the {cifrasModelo} figures exactly in gold, with CC01 at zero. In the day-by-day simulation of the whole log, CC01 is at zero in every batch, and the last one closes {cuadresUltimoLote} reconciliations with no difference. On the model side, every figure the model can compute reconciles against the spec, and `cfg` agrees with the spec on all the figures it holds. The events in RAW are the exception the model cannot see, because RAW is not imported, so CC01 keeps reconciling that one.

## What changes at scale

Rebuilding the whole star on every publication is a choice with a known price. Today it takes seconds per batch. The ADR names the threshold at which I would switch to rebuilding only the touched incidents, and gold is already shaped for it: each transition row stores the hours since the previous event rather than until the next one, so a row does not change when later events arrive.

On the model side, the step that needs a person is the local measurement. With a tabular engine in the pipeline, such as a paid capacity, the same Python check could run against a live measurement instead of committed evidence, and the fingerprint would become a second line of defense instead of the only one. The figures themselves would not move. They were agreed before the first table existed, and that is the part I would keep on any project.
