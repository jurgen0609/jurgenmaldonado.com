# ADR 0020: reportes de la vitrina con evidencia por copia fijada

- Estado: aceptada
- Fecha: 2026-12-09
- Tramo: S8b, la ficha de cada reporte. Extiende el [ADR 0007](0007-cifras-de-p1-con-evidencia.md)

## Contexto

El repo público [`bi-report-gallery`](https://github.com/jurgen0609/bi-report-gallery) publica reportes de Power BI por
área de negocio. El sitio presenta cada uno en su ficha: la pregunta de los 5 segundos con su respuesta, la demo al
clic, de 3 a 4 cifras, las decisiones y cómo se verificó. Como con P1, cada cifra tiene que rastrearse hasta el repo, y
cada captura tiene que ser la que el repo publica.

El reporte de P1 es un proyecto de punta a punta, con caso propio. Un reporte de la vitrina no lo es: no tiene
arquitectura, hallazgos ni artículos, así que no cabe en la colección `proyectos`, cuyo esquema los exige.

## Decisión

- **Una colección `reportes`**, un archivo por reporte en `src/content/reportes/<slug>.json`, con los bloques `comun`,
  `es` y `en` y esquema estricto (`src/i18n/reportes.mjs`). El slug es la carpeta del reporte en la vitrina. El build
  falla si falta un idioma o un campo, o si una lista de un idioma no tiene el largo de la común.
- **Una copia fijada con evidencia.** `herramientas/vitrina.mjs` lee la vitrina con `git show` en un commit fijado
  (`COMMIT_VITRINA`) y escribe `src/datos/vitrina.json`: por cifra, su valor, su unidad y la línea
  entera del `README.md` de su reporte que la dice; por captura, su huella sha256. Copia las capturas a
  `src/assets/vitrina/`.
- **Dos comprobaciones.**
  - `npm run vitrina:comprobar`, en la capa `datos vitrina` del gate local: la copia es igual a la vitrina y cada
    cuadre publicado coincide con su `qa/cuadre-modelo.json`.
  - En el CI, sin la vitrina: cada valor coincide con su muestra, cada captura con su huella, cada marcador de los textos
    es una cifra de la copia y ninguna está escrita a mano; y el HTML construido trae esas cifras.
- **Un formato para la vitrina:** `1,237.6` (coma de miles, punto decimal), M, t y t/h en los dos idiomas, con el signo
  menos U+2212. El porcentaje sigue el sufijo de cada idioma. Las cifras de P1 conservan el formato de cada idioma
  hasta que se unifiquen en un cambio propio.
- **La ficha** vive en `/reportes/<slug>/` y `/en/reports/<slug>/`, con datos estructurados `CreativeWork`. La demo es
  la del caso ([ADR 0008](0008-demo-del-reporte-al-clic.md)), generalizada: recibe el enlace, la portada, los textos y
  lo que va bajo la captura.

## Alternativas

| Alternativa                                | Por qué no                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Los reportes como entradas de `proyectos`  | El esquema exige caso, arquitectura y hallazgos: habría que volverlos opcionales para todos |
| Bajar la vitrina desde GitHub en el build  | Una petición a la red en cada build, con el resultado atado a lo que haya ese día           |
| Un submódulo de git con la vitrina         | Trae el monorepo entero al build para usar dos imágenes y un README                         |
| Enlazar las capturas desde GitHub          | La CSP solo admite imágenes propias, y Astro no las podría optimizar                        |
| Una función de formato común con P1, ahora | Cambia cifras ya publicadas de P1, el CV y su PDF: va en su propio cambio                   |

## Consecuencias

- Actualizar un reporte es mover `COMMIT_VITRINA`, correr `npm run vitrina` y revisar el diff. Si una cita ya no está en
  el README, el generador falla con la cita que falta.
- Un reporte nuevo pide sus cifras en `vitrina.mjs`, su JSON en los dos idiomas y su prefijo en `REPORTES`.
- El CI no ve la vitrina: una edición a mano de `vitrina.json` junto con su evidencia solo la detecta la capa
  `datos vitrina` del gate local, como pasa con P1.
- El CSS de la demo, que ahora comparten dos rutas, sale en línea en las páginas que la usan: la CSP lleva su hash.

## Reportes en las páginas de capacidad

El carrusel es solo de BI & Visualization. Las demás páginas de capacidad listan las fichas de los reportes que la
prueban, con su nombre, su pregunta y su área: la cabecera los cuenta como fuente y tienen que poder abrirse.

## Destacados en las tarjetas de capacidad (S8d)

Se cumplió lo que anunció el [ADR 0018](0018-capacidades-por-proyecto.md): con más de una fuente por capacidad, el mini
gráfico de la tarjeta del inicio pasa a un carrusel. Es el mismo de los reportes por área, en modo compacto.

- Cada diapositiva lleva el bloque de su fuente: nombre, desarrollos, gráfico o captura y enlace. Así la tarjeta no
  crece al sumar reportes. Primero van los proyectos y después los reportes, del nivel estratégico al operativo.
- Un reporte se muestra con su captura (BI & Visualization) o con sus cifras de control sobre una barra llena (Data
  Modeling). La barra es un cuadre, no una medida de dominio ([ADR 0010](0010-inicio-por-capacidades.md)).
- Con una sola diapositiva no hay contador, flechas ni foco en la lista.
- El inicio muestra desde ahora cifras de la vitrina junto a las de P1, con un solo formato
  ([ADR 0021](0021-un-solo-formato-de-cifras.md)).
- Las páginas de capacidad conservan el gráfico del proyecto.
- Una evidencia puede llevar su propia captura, con su texto alternativo: Data Engineering muestra la corrida del pipeline
  de Retención de enfermería y no su portada. Se copia de la vitrina con su huella, como las portadas.
