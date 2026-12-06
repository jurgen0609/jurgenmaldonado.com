---
titulo: "Reprocess without counting twice: a raw layer versioned by business hash"
entradilla: "Draft."
fecha: "2026-12-06"
orden: 1
capacidad: "data-engineering"
proyecto: "itsm-analytics-e2e"
adrs: ["docs/adr/0002-incremental-marca-refresco-barrido.md"]
codigo: ["ingesta/hash_negocio.py", "dw/040_raw.sql"]
---

## The situation

Draft with {eventos} events.

## The decision

Draft.

## How it works

Draft.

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

## What I ruled out

Draft.

## How it is proven

Draft.

## What changes at scale

Draft.

## Read the code

Draft.
