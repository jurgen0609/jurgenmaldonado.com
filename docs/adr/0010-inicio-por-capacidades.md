# ADR 0010: el inicio por capacidades, con la evidencia en cada proyecto

- Estado: aceptada
- Fecha: 2026-12-05
- Tramo: S2e, arquitectura de información

## Contexto

El inicio contaba un proyecto (P1) en vez de contar a la persona, y repetía su caso: la arquitectura salía en el
inicio y en `/projects/itsm-analytics-e2e/`, y la tabla «Stage by stage» del inicio decía con otras palabras lo
mismo que «Decisions» y «Engineering» del caso. El sitio va a sumar proyectos (P2) y artículos (S2c), así que el
inicio necesita una forma que crezca con ellos sin repetirlos.

Mostrar el nivel en cada área tiene un riesgo conocido: barras, estrellas y porcentajes de dominio se leen como
autocalificación y nadie los puede revisar.

## Decisión

- **El inicio se ordena por capacidades.** Después de la portada (resumen y stack, sin cambios) va la sección
  «Capabilities» / «Capacidades» (ancla `#capacidades`), con una tarjeta por capacidad; después, las tarjetas de
  proyecto, y al final el contacto. Las secciones de artículos (S2c) y de Sobre mí y CV (S2d) entran con su tramo.
- **Nivel demostrado, no declarado.** Cada tarjeta muestra lo construido, la decisión con la alternativa que se
  descartó y la prueba: una cifra con evidencia (ADR 0007), un ADR o un archivo del repo del proyecto. No hay
  barras, estrellas, porcentajes de dominio ni años por capacidad. El esquema de la evidencia es estricto: una
  clave que no está declarada (un «nivel») hace fallar el build, y `prueba-dist` rechaza un medidor o una estrella
  dentro de `#capacidades`.
- **Taxonomía aparte, evidencia en cada proyecto.** `src/content/capacidades.json` (colección `capacidades`) nombra
  las capacidades: id, orden, nombre (el mismo en los dos idiomas) y una línea en EN y ES. La evidencia vive en
  `src/content/proyectos/<id>.json`, en pares por posición: `comun.evidencias` (capacidad, ADR, código, gráfico,
  captura) y `en|es.evidencias` (construido, decisión, alternativa, detalle y prueba). Hay una evidencia por
  capacidad y por proyecto, con al menos un ADR o un archivo de código.
- **La vista se arma.** `agruparPorCapacidad` (`src/i18n/capacidades.mjs`) junta la evidencia de todas las fuentes,
  la ordena por la taxonomía y deja fuera la capacidad que no tiene evidencia. Governance y AI están declaradas y
  no salen hasta que algo las pruebe.
- **El detalle vive en el caso.** Cada proyecto tiene la sección «Capability by capability» con un bloque por
  capacidad cuyo `id` es el id de la capacidad (`#data-quality`); la tarjeta del inicio enlaza ahí. La arquitectura
  del proyecto queda solo en su caso.
- **Páginas por capacidad cuando haya dos fuentes.** `/capabilities/<id>/` y `/es/capacidades/<id>/` (carpeta
  traducida y slug en inglés, como el ADR 0009) se publican cuando una capacidad tenga evidencia de dos fuentes o
  más: P2 o un artículo de S2c.

## Alternativas

| Alternativa                                          | Por qué no                                                                                           |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Barras, estrellas o porcentaje de dominio            | Nadie puede verificarlos, y es lo primero que descarta un lector técnico                             |
| La sección escrita a mano en `inicio.json`           | Dos fuentes de la misma evidencia, que divergen sin aviso cuando el proyecto cambia                  |
| Un archivo de evidencia por capacidad                | Separa la prueba de su proyecto, y sumar P2 obligaría a editar cinco archivos                        |
| Las páginas `/capabilities/` desde ya                | Con una sola fuente cada una, cinco páginas repetirían el caso, que es lo que esta decisión resuelve |
| «Fields» / «Campos» como nombre de la sección        | En inglés se lee como los campos de un formulario                                                    |
| «Services» como nombre de la sección                 | Es oferta, y la Fase 2 decidió capacidades sin oferta hasta que nazca la consultora                  |
| «Analytics Engineering & DataOps» como una capacidad | Como capacidad solo tendría la evidencia de DataOps; Analytics Engineer queda como identidad         |

## Consecuencias

- Sumar un proyecto es sumar su JSON con su evidencia: su tarjeta y su aporte a cada capacidad salen solos, y las
  pruebas fallan si una evidencia nombra una capacidad que no existe, repite una o no trae prueba.
- Los artículos de S2c llevan la misma evidencia por capacidad; `agruparPorCapacidad` los suma como otra fuente.
- Las cifras de la evidencia siguen limitadas a P1 (`cifraP1`) hasta el generador por proyecto que anota el ADR 0009.
- Las decisiones y la lista de ingeniería del caso pasan a ser la evidencia de cada capacidad: el ancla
  `#decisiones` del caso deja de existir.
