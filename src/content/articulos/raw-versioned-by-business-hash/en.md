---
titulo: "Reprocess without counting twice: raw data versioned by business hash"
entradilla: "The ingestion of the ITSM case rereads windows it already loaded, on purpose, and still lands each version of an event exactly once: {eventos} events in RAW, {hashesDistintos} distinct hashes."
fecha: "2026-12-06"
orden: 1
capacidad: "data-engineering"
proyecto: "itsm-analytics-e2e"
adrs: ["docs/adr/0002-incremental-marca-refresco-barrido.md"]
codigo: ["ingesta/hash_negocio.py", "dw/040_raw.sql"]
---

## The situation

The case study reads a real, anonymized ServiceNow audit log through a mock ITSM API: {eventos} events about {incidentes} incidents. The API serves events by `sys_updated_at`, with a clock of its own. So far, so ordinary. The catch is that a real ITSM tool does not promise an event is visible at the moment its timestamp says. It can show up hours later, and the mock API has a fault switch that does exactly that.

A window that only asks for what comes after the last loaded timestamp loses those late events for good. Nothing fails and nothing warns. The numbers are just a little low, forever. So the ingestion has to read back over ground it already covered, and that only works if reading back is harmless: reprocessing a window cannot add a single duplicate row to RAW. The spec writes that down as a requirement of the ingestion stage, and I treated it as the first thing to get right.

## The decision

I version RAW by a business hash. Every event gets the sha256 of its {columnasContrato} source columns, serialized as a JSON array in the order of the schema contract. Nothing from the extraction goes in: not the API clock, not the batch, not the load date. The same version of an event gives the same hash on every run, and a unique index on that hash means a second copy has nowhere to land.

With that in place, rereading is cheap insurance instead of a risk. Each batch extracts in three passes and loads once:

1. The window, from the watermark minus {solapeMinutos} minutes up to the API clock.
2. The refresh. Incidents whose last loaded state is not `Closed`, and that have had no events for more than {refrescoHoras} hours, are requested again by number, up to {refrescoTope} per batch, the most recently quiet first.
3. The sweep. Every {barridoLotes} batches it rereads the last {barridoDias} days. It catches late events of incidents the warehouse has never seen, which the refresh cannot ask for because it does not know their numbers yet.

The watermark is the highest `sys_updated_at` already published, and it never moves back.

## How it works

The hash is small on purpose. `serializar_evento` builds the array of values in contract order and `calcular_hash` digests it (the code and its comments are in Spanish, like the rest of the case):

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

Two details matter more than they look. The values go into a JSON array, not a joined string, so no content can imitate the boundary between two columns: `"Caller 1"` followed by `"2"` and `"Caller 12"` followed by an empty value are different events with different hashes. And the serializer reads the columns by name from the contract, so a field the API adds to its payload is ignored instead of quietly changing every hash.

On the warehouse side the guarantee is a constraint, not a convention:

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

The load procedure, `raw.CargarEventosNuevos`, inserts only the rows of the batch whose hash is not in RAW yet, inside one transaction that rolls back whole if any step fails. Before inserting, it counts how many new rows each pass brought and writes that to `ctrl.paso`. That count is how I know the refresh and the sweep earn their keep: the late data they recover is measured, not assumed. The index is the backstop. If a future change to the procedure drops the `NOT EXISTS`, the insert fails on the index instead of doubling a day of events without anyone noticing.

## What I ruled out

A full load on every run. It is simple and idempotent by construction, and for a log this size it would have worked. But it rereads all {eventos} events per batch, and the point of the case is a pattern that survives a real source with years of history.

A watermark with no overlap and no extra passes. This is the textbook incremental load, and it is the one that loses late events for good. The delay test shows it.

A large overlap, days instead of an hour, in place of the refresh and the sweep. It covers the delay, at the cost of rereading days on every batch. The sweep does that rereading once every {barridoLotes} batches.

Refreshing the oldest quiet incidents first. Incidents stuck for weeks fill the cap on every run, and the recent late data never gets asked for.

The one I spent longest on was the natural event key, `number` plus `sys_mod_count`. For an audit log it looks like the obvious unique key. The source disagrees: it repeats that key with different content in {duplicadosClave} cases. A unique index on the key would have thrown away versions that silver needs to see, so that the quality rule GR01 can pick the winner and send the loser to quarantine. Hashing the whole row keeps every distinct version in RAW and leaves that decision to the layer that owns it.

## How it is proven

Idempotence is a claim, so the integration suite tries to break it. One test loads a batch, loads it again, then moves the watermark back to the start of the log and loads a third time. The second and third batches both publish, with {filasReproceso} new rows. Another lets the API go down in the middle of a batch and checks that the failed batch leaves nothing behind. The heaviest one loads the full real log twice: the first load brings {eventos} rows and the second brings {filasReproceso}.

Late data has its own test. The mock API delays one incident of the fixture, the sweep is set to run more often, and the test checks that the sweep recovers the first events the window had already left behind while the refresh recovers the closure.

The hash has unit tests too. A reference hash is pinned to one fixture row, so a change in serialization fails a test instead of forcing a full reload. Key order and unrelated fields do not change the hash; one changed value does, and so does moving text between neighboring columns. A missing contract column raises an error instead of hashing a partial row.

In the daily simulation of the whole log, RAW ends with {eventos} events and {hashesDistintos} distinct hashes, all of them published.

## What changes at scale

The hash depends on the name and order of the {columnasContrato} columns. That is a real coupling, and I would rather have it loud. The schema contract rule CS01 stops the batch before any hash is computed if a column is renamed, added or moved, so a schema change becomes a deliberate migration and not a silent rehash of history.

With N sources, `ctrl.marca_agua` already keeps one row per source, and the contract becomes one per source. With an orchestrator, each batch becomes a task that retries on its own. The parameters of the three passes live in `cfg.parametro` and are calibrated by commit, so moving them is a reviewed change rather than a code edit. A filtered index on unpublished rows keeps the lookup of pending work small while RAW grows.

The first thing I would revisit on a real source is the refresh cap. In the simulation, many batches qualify more incidents than the cap allows, and most of them are resolved tickets waiting for automatic closure, quiet by nature. I kept {refrescoTope} and let the sweep cover the rest. A source with a different closure policy could justify another number. That is a one-row change, with its evidence in the commit.
