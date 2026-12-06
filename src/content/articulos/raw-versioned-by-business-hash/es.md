---
titulo: "Reprocesar sin contar dos veces: una capa RAW versionada por hash de negocio"
entradilla: "Borrador."
fecha: "2026-12-06"
orden: 1
capacidad: "data-engineering"
proyecto: "itsm-analytics-e2e"
adrs: ["docs/adr/0002-incremental-marca-refresco-barrido.md"]
codigo: ["ingesta/hash_negocio.py", "dw/040_raw.sql"]
---

## La situación

Borrador con {eventos} eventos.

## La decisión

Borrador.

## Cómo funciona

Borrador.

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

## Lo que descarté

Borrador.

## Cómo se prueba

Borrador.

## Qué cambia a escala

Borrador.

## Para seguir

Borrador.
