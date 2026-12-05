# ADR 0009: colección de proyectos y rutas por idioma

- Estado: aceptada
- Fecha: 2026-12-05
- Tramo: S2b, página del caso P1

## Contexto

El inicio enlazaba «Read the case» al README de P1 en GitHub. S2b publica el caso en el sitio, y el portafolio
va a sumar más proyectos (P2 en adelante) con la misma estructura: pregunta de negocio, cifras, problema,
hallazgos, reporte, arquitectura, decisiones, ingeniería, stack y documentación. Cada uno en inglés y en
español, con el mismo contrato de cifras con evidencia del ADR 0007.

## Decisión

- **Una colección `proyectos`, un JSON por proyecto.** `src/content.config.mjs` la declara con el loader `glob`
  sobre `src/content/proyectos/*.json`; el nombre del archivo es el id y el slug de la URL. Cada archivo tiene
  tres partes con su esquema: `comun` (clave, repo, cifras, hallazgos con sus barras, ADR de cada decisión y
  rutas de la documentación) y `en` y `es` con los textos. Las cifras van por marcador (`{mediaHoras}`), como
  en el inicio.
- **Rutas por idioma.** `src/pages/projects/[slug].astro` y `src/pages/es/proyectos/[slug].astro` generan las
  páginas con `getStaticPaths` sobre la colección y las dos usan `Caso.astro`. `rutasDeProyecto(id)` en
  `src/i18n/textos.mjs` da el par de rutas, que usan el selector de idioma, los `hreflang` y el enlace del
  inicio. La ruta en español traduce la carpeta (`/es/proyectos/`) y mantiene el slug en inglés, que es el
  nombre del repo.
- **La cabecera vuelve al inicio.** En una página que no es el inicio, `Base.astro` arma las anclas de la
  cabecera con la ruta del inicio de su idioma (`/#stack`, `/es/#proyectos`).
- **Las pruebas recorren cada proyecto.** `herramientas/inicio.test.mjs` aplica a cada archivo de la colección
  la paridad de forma entre idiomas, los marcadores y la regla de ninguna cifra a mano, y comprueba que cada
  cifra y cada barra sea una cifra de P1 con una etiqueta por barra. `herramientas/prueba-dist.mjs` comprueba
  que cada página tenga su par en el otro idioma, con los mismos `hreflang`.

## Alternativas

| Alternativa                                                 | Por qué no                                                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Una página `.astro` escrita a mano por proyecto             | El texto y la estructura se mezclan, y la paridad entre idiomas no se puede probar         |
| Markdown o MDX por proyecto e idioma                        | Dos archivos que divergen sin aviso; las barras y las cifras necesitan datos con esquema   |
| Slug traducido en español (`/es/proyectos/analitica-itsm/`) | Dos nombres para el mismo repo; el slug en inglés enlaza con el nombre que se ve en GitHub |
| Seguir enlazando al README de P1                            | El README es técnico; el caso cuenta la historia para quien decide                         |

## Consecuencias

- Sumar un proyecto es un JSON nuevo en `src/content/proyectos/` con su par de textos: las dos rutas salen
  solas, y las pruebas fallan si falta un idioma o una cifra no tiene evidencia.
- Las cifras de un proyecto distinto de P1 van a necesitar su propio generador con evidencia, como
  `datos-p1.mjs`; hoy `cifraP1` y las pruebas solo admiten cifras de `p1.json`.
- Las capturas y los ADR que enlaza un caso apuntan al repo del proyecto en `main`: si allá se renombra un
  archivo, lychee lo detecta en el CI.
