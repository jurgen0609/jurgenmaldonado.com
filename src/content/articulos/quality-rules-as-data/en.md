---
titulo: "Quality rules as data: thresholds that change with a commit"
entradilla: "In the ITSM case each of the {reglas} quality rules is a row with its thresholds and their origin, one procedure turns them into a verdict, and recalibrating a rule leaves a trail in git."
fecha: "2026-12-06"
orden: 2
capacidad: "data-quality"
proyecto: "itsm-analytics-e2e"
adrs: ["docs/adr/0010-reglas-sobre-estado-candidato.md", "docs/adr/0009-despliegue-dw-reejecutable.md"]
codigo: ["dw/090_semilla_cfg.sql", "dw/085_ctrl_reglas.sql"]
---

## The situation

Every batch of the ITSM case reaches the same question before it publishes anything: is the pending data good enough? The spec answers with {reglas} quality rules, each with a layer, a severity and a threshold. A rule that stops (FRENA, in the case's vocabulary) keeps the batch out of gold, and the report keeps showing the last good batch. A rule that warns (AVISA) lets the batch publish and shows up on the report's data quality page.

Writing the rules was the easy part. The thresholds were not settled on day one: I calibrated several of them while building, against a day-by-day simulation of the whole log. In most pipelines I have seen, a threshold like that ends up as a literal in a Python `if`, in a view, or halfway down a stored procedure. Six months later somebody asks why the duplicate check stops where it does, and the only answer is a blame on a code line with a commit message that says "adjust threshold".

I wanted that question to have a better answer, sitting next to the number itself.

## The decision

The rules are data. The table `cfg.regla` holds one row per rule: id, name, what it measures, layer, severity, unit, a warn threshold, a stop threshold, whether failing rows go to quarantine, whether the rule is active, and a text column with the origin of the threshold. A rule that stops without a stop threshold is rejected by a check constraint, so a row cannot say FRENA and then never fire.

The rows come from a seed file, applied with a `MERGE` on every deploy. The repo is the source of truth. Calibrating a threshold is a commit, and a change made by hand in the database is reverted by the next deploy. This is the row for GR01, the rule that keeps the event key unique:

```sql fuente="dw/090_semilla_cfg.sql#L26-L31"
    , (
        'GR01', N'Clave de evento única'
        , N'La clave (number, sys_mod_count) es única; las filas sobrantes van a cuarentena.'
        , 'silver', 'FRENA', N'eventos del lote que sobran por clave repetida', 'eventos'
        , 0, 10, 1, 1, N'Perfil, sección 4: 5 en el log; simulación diaria (T4): hasta 2 por lote'
    )
```

Read it from the end. The last value is the reason for the numbers before it: the source profile found the duplicates in the log, and the daily simulation saw at most two per batch. It warns from the first spare event, stops above {umbralFreno} in a batch, and sends the spare rows to quarantine.

## How it works

One procedure, `ctrl.EvaluarReglas`, evaluates every rule for a batch inside a single transaction. It does not look at silver as published. It reads the candidate state, the published data plus the pending data minus whatever is in quarantine, through the same inline functions that define silver with one flag turned on. That way the rules judge exactly what silver will show if the batch publishes, and there is only one derivation of things like the resolution date.

The order is fixed. Quarantine first (GR01 and ES01, the rules that remove rows), then the rules on pending events, on touched incidents, on the whole state, and on the operation itself (freshness and volume). Each measurement lands in a table variable. The verdict comes from one place:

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

The thresholds are copied into each result row on purpose. If a rule is recalibrated next month, the audit of last month's batches still shows the numbers they were judged against. Python only reads the result and stops the batch if any rule says FRENA. The schema contract, which the ingestion checks at load time, applies the same comparison against the same table.

## What I ruled out

One query per rule, sent from Python. It would have been {viajesPorLote} round trips per batch and the logic split between two languages.

GR01 checked only inside the batch. The daily simulation showed that {duplicadosEntreLotes} of the {duplicadosClave} duplicates arrive in different batches, so the winning version can show up after the losing one was already published. GR01 compares against the whole state, and if the loser was published, it goes to quarantine in the batch that brings the winner.

Rolling back the quarantine of a stopped batch. It looks tidier, but then the data quality page could not show why the batch stopped. The quarantine survives the stop and keeps counting, so the batch stops again until someone fixes the source or the threshold.

Domain lists written into the procedure. The valid states and the priority matrix are tables with their own seed, so the state dimension in gold reuses them instead of repeating them.

## How it is proven

The integration suite drives each rule with a case built to trigger it, and checks that a clean base gives OK across the board. Other tests cover the behavior around the rules. A later version sends the published one to quarantine. Evaluating a batch twice replaces its results without duplicating the quarantine. The check constraint rejects a stopping rule with no stop threshold. A seed row altered by hand in the database is caught by the deploy fingerprint and put back by the `MERGE`.

The test I like most changes the configuration, not the code. It sets the GR01 stop threshold to zero and runs a batch. The batch stops, publication is skipped and the watermark does not move. A second run stops again, because the quarantine is still counting. Then the test restores the threshold, and the next batch publishes with one row in quarantine.

The calibration itself is on record. The first stop threshold for GR01 and ES01 was a percentage of the batch. In the daily simulation, a single spare event stopped {lotesFrenadosCalibracion} batches that were otherwise fine. The fix was a clarification in the spec, E6, and a change in the seed: stop above {umbralFreno} events in a batch.

With the full log, {cuarentena} events end up in quarantine and {eventosTransicion} reach gold as transitions. The published run has {lotes} batches, {lotesFrenados} of them stopped, and the last batch closes with {reglasAvisa} rules in warning, each one visible with its value on the data quality page.

## What changes at scale

The cost is in the rules that describe the whole candidate state, like reopen counts or resolutions taken from the log. Every batch rereads everything for them, and that nearly tripled the time of the daily simulation. With more history, those rules move to the touched incidents and keep the total by difference.

The seed with a `MERGE` fits a project with one author and a warehouse rebuilt from the source. With several authors, or a production database that cannot be rebuilt, the case moves to versioned migrations, and the numbered files under `dw/` already have the shape those tools expect. The rules stay rows either way. Adding one is still an insert with its thresholds and their reason, plus the measurement in the procedure and a test case that fires it.
