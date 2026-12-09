# jurgenmaldonado.com

Sitio personal de Jurgen Maldonado, consultor senior de BI y datos: un sitio estático y bilingüe (español en `/`,
inglés en `/en/`), hecho con Astro y servido por Cloudflare Workers. El texto en español escribe en inglés los
términos técnicos (dashboard, batch, data warehouse), y una prueba del CI lo hace cumplir.

> **English summary:** a static, bilingual personal site (Spanish at `/`, English at `/en/`), built with Astro and
> served by Cloudflare Workers. Every change goes through a pull request with CI green, and Cloudflare deploys what
> reaches `main`. The URLs from before the move to Spanish at the root answer with a 301 to their new address. The
> home is organized by capability, with the evidence in each project's JSON. Project 1 figures come from its repo
> with evidence, and the page is complete without JavaScript. About, How I work and the CV (page and PDF) come
> from a single public source. Articles are Markdown, in both languages with the same structure, with figures by
> marker and code fragments identical to P1. Decisions live in [`docs/adr/`](docs/adr/README.md).

## Cómo funciona

```mermaid
flowchart LR
  rama[Rama] --> pr[Pull request]
  pr --> ci[CI: check, lint, tokens, contraste, pruebas, build, CV en PDF, HTML, pruebas sobre el sitio, enlaces, Lighthouse, gitleaks]
  pr --> preview[Workers Builds: URL de vista previa de la rama]
  ci -->|en verde| main[main, protegida]
  main --> deploy[Workers Builds: deploy a producción]
```

- **Stack:** Astro 7 (salida estática), Node 26 (fijado en `.nvmrc`) y Cloudflare Workers static assets.
- **Sistema de diseño:** design tokens en [`diseno/tokens.json`](diseno/tokens.json) (DTCG), generados a CSS con
  modo oscuro y claro, fuentes alojadas en el sitio y el contraste WCAG 2.2 revisado en el CI. Guía:
  [`docs/marca.md`](docs/marca.md).
- **Quality gates (CI):** `astro check`, ESLint y Prettier, design tokens al día, 50 mediciones de contraste (los
  pares de color en modo oscuro y claro), pruebas unitarias (sistema de diseño, contenido, evidencia por capacidad,
  cifras del proyecto 1 contra su evidencia, el CV y el método, los artículos con su paridad de idioma, sus cifras
  por marcador y sus rangos de fragmentos, las 301 de las URL anteriores y el detector del glosario), dos builds con
  la misma huella sha256 de `dist/`, el CV en PDF al día con su página, html-validate, pruebas sobre el sitio
  construido (contenido sin JavaScript, una tarjeta por capacidad con evidencia y sin medidores ni estrellas, enlaces
  a anclas que existen en el caso, la arquitectura solo en el caso, la atribución de los datos, la demo del caso
  como enlace simple, los enlaces de contacto y el CV en PDF en cada pie, Sobre mí y el CV en cada cabecera, los
  mismos empleos y en el mismo orden en Sobre mí y el CV, los cinco pasos de Cómo trabajo con su prueba, ningún
  enlace a un repo que no sea público, el par en español e inglés de cada página con `x-default` al español, cada
  artículo en su índice y en el inicio con sus cifras resueltas, sus datos estructurados y cada fragmento enlazado a
  P1 en el commit fijado, cada URL anterior con su página nueva en su idioma, ninguna página en español que traduzca
  un término del glosario y el presupuesto de JavaScript), lychee (enlaces internos, canónica y `hreflang` contra
  `dist/`), Lighthouse CI (90 o más en las cuatro categorías, en móvil) y gitleaks sobre toda la historia (con una
  excepción acotada, el enlace público de Power BI, en [`.gitleaks.toml`](.gitleaks.toml)).
- **Protección de la rama:** un ruleset sin bypass ([`docs/github/ruleset-main.json`](docs/github/ruleset-main.json)).
- **Cadena de suministro:** actions fijadas por SHA de commit, binarios comprobados por sha256 y dependencias
  instaladas con `npm install --before=<hoy menos 14 días>` y bloqueadas.
- **Idiomas y redirecciones:** el español vive en la raíz y el inglés en `/en/`, cada uno con los nombres de sus
  rutas ([ADR 0016](docs/adr/0016-espanol-en-la-raiz.md), que reemplaza al 0003). Las URL anteriores (`/es/...` y
  las carpetas en inglés en la raíz) responden con 301 a su par desde [`public/_redirects`](public/_redirects), y
  una prueba las recorre con la lista fija de [`herramientas/urls-anteriores.json`](herramientas/urls-anteriores.json):
  las 28 del sitemap anterior y las que estaban fuera de él. `npm run redirecciones -- --base <origen>` hace la misma
  comprobación por HTTP contra un deploy.
- **Glosario:** [`herramientas/glosario.json`](herramientas/glosario.json) lista los términos técnicos que el
  español escribe en inglés y las traducciones que se rechazan. La prueba lee el texto visible de cada página en
  español, sin el código, y descuenta los nombres propios declarados (las páginas del reporte de P1). Lo que depende
  del sentido (indicador, esquema, medida, consulta) se revisa a mano.
- **Contenido:** los textos del inicio viven en una content collection con schema, en español e inglés
  ([`src/content/inicio.json`](src/content/inicio.json)). El inicio se ordena por capacidad
  ([ADR 0010](docs/adr/0010-inicio-por-capacidades.md)): una taxonomía en
  [`src/content/capacidades.json`](src/content/capacidades.json) y, en el JSON de cada proyecto, su evidencia por
  capacidad (lo construido, la decisión, la alternativa descartada y la prueba, con sus ADR y su código). Las
  tarjetas del inicio y los bloques de cada caso salen de esa única fuente, y una capacidad sin evidencia no se
  muestra. Cada proyecto es un JSON en [`src/content/proyectos/`](src/content/proyectos/) que arma su página de caso
  en `/proyectos/<id>/` y `/en/projects/<id>/` ([ADR 0009](docs/adr/0009-coleccion-de-proyectos-y-rutas.md)); el
  reporte de Power BI en vivo carga solo al clic, en el marco de su captura
  ([ADR 0008](docs/adr/0008-demo-del-reporte-al-clic.md)). Cada cifra del proyecto 1 sale de
  [`src/datos/p1.json`](src/datos/p1.json), generado desde un commit fijado de
  [itsm-analytics-e2e](https://github.com/jurgen0609/itsm-analytics-e2e) con la línea, la ruta o el conteo que la
  prueba ([ADR 0007](docs/adr/0007-cifras-de-p1-con-evidencia.md)). La página está completa sin JavaScript; el
  movimiento es CSS más tres módulos chicos, dentro de 30 kB de JavaScript comprimido por página.
- **Sobre mí, Cómo trabajo y CV:** `/sobre-mi/`, `/como-trabajo/` y `/cv/` (`/en/about/`, `/en/how-i-work/` y
  `/en/cv/`), desde dos colecciones ([ADR 0011](docs/adr/0011-cv-publico-desde-una-fuente.md)):
  [`src/content/cv.json`](src/content/cv.json), la versión pública del CV, copiada de la fuente oficial
  ([ADR 0019](docs/adr/0019-cv-copiado-de-la-fuente-oficial.md)), y
  [`src/content/metodo.json`](src/content/metodo.json), los cinco pasos del método, cada uno con su prueba en un repo
  público. El PDF se imprime desde la página del CV con Edge headless (`npm run cv-pdf`) y se versiona en `public/`,
  con una huella de la página construida en `herramientas/cv.huella`; el CI falla si la página cambió y el PDF no se
  regeneró.
- **Artículos:** `/articulos/<slug>/` y `/en/writing/<slug>/`, una decisión del proyecto 1 por artículo
  ([ADR 0012](docs/adr/0012-articulos-con-paridad-cifras-y-fragmentos.md)). Cada artículo es una carpeta en
  [`src/content/articulos/`](src/content/articulos/) con `es.md` y `en.md`, que tienen que compartir su estructura.
  Una cifra se escribe como `{id}` y se resuelve desde `p1.json` en el build; un fragmento de código nombra sus
  líneas en P1 (`fuente="ruta#Lx-Ly"`) y el gate local lo compara con ese commit. Shiki resalta el código con un
  tema armado desde los design tokens.
- **Capacidades:** `/capacidades/<id>/` y `/en/capabilities/<id>/`, una página por capacidad con evidencia de dos
  fuentes o más, un proyecto o un artículo ([ADR 0013](docs/adr/0013-paginas-por-capacidad.md)). Una sola vista del
  sitio decide qué capacidad tiene página; las tarjetas del inicio, los bloques del caso y los artículos la enlazan
  solo si existe. No hay índice: la sección Capacidades del inicio cumple ese papel.
- **Reportes por área:** `/reportes/<slug>/` y `/en/reports/<slug>/`, una ficha por reporte del repo
  [bi-report-gallery](https://github.com/jurgen0609/bi-report-gallery), desde la colección
  [`src/content/reportes/`](src/content/reportes/). Sus cifras y capturas salen de
  [`src/datos/vitrina.json`](src/datos/vitrina.json), copiado desde un commit fijado
  ([ADR 0020](docs/adr/0020-reportes-de-la-vitrina-con-evidencia.md)).
- **DNS y correo:** [`docs/dns.md`](docs/dns.md).

## Desarrollo

```bash
fnm use            # o nvm use: el Node de .nvmrc
npm ci
npm run dev        # http://localhost:4321
npm run gate       # gate local: las comprobaciones del CI más el estándar de código privado y la lista negra
```

`npm run gate` necesita un `.env` (ver [`.env.example`](.env.example)), [lychee](https://lychee.cli.rs/) y
[gitleaks](https://github.com/gitleaks/gitleaks) en el `PATH`. `npm run cv-pdf` y `npm run og` necesitan un
navegador Chromium, indicado en `NAVEGADOR_HEADLESS` del `.env`.

| Script                        | Qué hace                                                                                             |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm run check`               | `astro check`                                                                                        |
| `npm run lint`                | ESLint y `prettier --check`                                                                          |
| `npm run tokens`              | genera `src/styles/tokens.css` desde `diseno/tokens.json`                                            |
| `npm run tokens:comprobar`    | comprueba que `tokens.css` coincida con los tokens                                                   |
| `npm run contraste`           | contraste WCAG 2.2 de los pares de color, en oscuro y claro                                          |
| `npm run datos-p1`            | genera `src/datos/p1.json` desde el commit fijado de P1                                              |
| `npm run datos-p1:comprobar`  | comprueba que `p1.json` y los fragmentos de los artículos coincidan con P1 (pide el clon)            |
| `npm run vitrina`             | copia las cifras y capturas de los reportes por área desde el commit fijado de la vitrina            |
| `npm run vitrina:comprobar`   | comprueba que la copia y cada cuadre coincidan con la vitrina (pide el clon)                         |
| `npm test`                    | pruebas unitarias: sistema de diseño, contenido, cifras de P1, CV, método, artículos, 301 y glosario |
| `npm run build`               | build estático en `dist/`                                                                            |
| `npm run copiar-cv`           | copia el CV oficial a `src/content/cv.json`; con `:comprobar`, solo compara                          |
| `npm run cv-pdf`              | construye, imprime las páginas del CV en PDF y escribe su huella                                     |
| `npm run cv-pdf:comprobar`    | comprueba que los PDF del CV coincidan con las páginas construidas, sin navegador                    |
| `npm run cabeceras`           | escribe `public/_headers` con los hashes de la CSP del código en línea de `dist/`                    |
| `npm run cabeceras:comprobar` | comprueba que `_headers` coincida con `dist/` y con los topes de Cloudflare                          |
| `npm run og`                  | dibuja la tarjeta para redes de cada idioma y escribe su huella                                      |
| `npm run og:comprobar`        | comprueba que las tarjetas coincidan con sus entradas, sin navegador                                 |
| `npm run glosario`            | lista cada traducción del glosario en las páginas en español de `dist/`, con su contexto             |
| `npm run redirecciones`       | con `-- --base <origen>`, comprueba por HTTP las 301 de las URL anteriores en un deploy              |
| `npm run validar-html`        | html-validate sobre `dist/`                                                                          |
| `npm run prueba:dist`         | pruebas sobre `dist/`: contenido sin JS, pares de idioma, 301, glosario y presupuesto de JS          |
| `npm run enlaces`             | lychee sobre `dist/`                                                                                 |
| `npm run huella`              | huella sha256 de `dist/`                                                                             |
| `npm run lighthouse`          | Lighthouse CI sobre `dist/`                                                                          |

## Licencia

El código del sitio está bajo la [licencia MIT](LICENSE). El contenido (textos, imágenes y marca) no: todos los
derechos reservados. La captura y las cifras del proyecto 1 derivan del _Incident management process enriched
event log_ (Amaral, Fantinato y Peres, 2018, UCI Machine Learning Repository,
[doi:10.24432/C57S4H](https://doi.org/10.24432/C57S4H)), bajo
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
