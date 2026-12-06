# ADR 0014: descubrimiento y páginas de error

- Estado: aceptada
- Fecha: 2026-12-06
- Tramo: S3a, producción

## Contexto

Hasta S2, una ruta inexistente devolvía 404 sin cuerpo: quien llegaba por un enlace roto no tenía cómo volver al
sitio. Tampoco había `sitemap.xml` ni `robots.txt`, y los pares de idioma tienen rutas traducidas (`/about/` y
`/es/sobre-mi/`), así que no se deducen cambiando el prefijo. Tres hechos del build y de la plataforma pesan en la
decisión:

- Astro solo nombra `404.html` a la página `src/pages/404.astro` de la raíz. Con `build.format: "directory"`, la de
  español (`src/pages/es/404.astro`) sale como `es/404/index.html`, una página más.
- Cloudflare, con `"not_found_handling": "404-page"`, responde una ruta inexistente con el `404.html` más cercano
  subiendo carpetas y con estado 404: una ruta bajo `/es/` recibe `es/404.html` si existe.
- La página de error se sirve en la URL que se pidió, no en la suya: un enlace relativo o un ancla sin ruta apunta a
  una dirección que no existe.

## Decisión

### 404 por idioma

- **Una página por idioma, desde un solo componente.** `src/components/NoEncontrada.astro` dice que la dirección no
  existe y ofrece tres caminos de vuelta: el inicio, los proyectos y los artículos de su idioma. `src/pages/404.astro`
  y `src/pages/es/404.astro` lo envuelven en `Base.astro`.
- **La integración local `salida-del-sitio`** (`src/integraciones/salida.mjs`, gancho `astro:build:done`) mueve
  `es/404/index.html` a `es/404.html` al terminar el build, antes de que `herramientas/cabeceras.mjs` lea `dist/`.
- **`Base.astro` acepta una página de error** (`esPaginaDeError`): lleva `noindex` y no lleva canónica ni
  `hreflang`, sus anclas del menú van con la ruta del inicio delante, y el enlace de idioma lleva al inicio del otro
  idioma sin la etiqueta de «esta página en el otro idioma», porque no hay par.
- **Lighthouse** evalúa las dos 404 con rendimiento, accesibilidad y buenas prácticas en 90 o más, como el resto, y
  de la categoría SEO solo las auditorías que aplican a una página de error (título, descripción, texto de enlaces,
  anclas rastreables, idioma): `is-crawlable` falla por diseño con el `noindex`.

### Sitemap y robots

- **El sitemap lo escribe la misma integración** al terminar el build: una entrada por página HTML indexable, con la
  canónica y los `hreflang` que declara la propia página (como `xhtml:link`), ordenadas por URL y sin `lastmod`. Las
  404 quedan fuera por su `noindex`, y una página sin canónica ni `noindex` corta el build con su ruta.
- **`public/robots.txt` permite todo a todos los rastreadores, también a los de IA**, y anuncia
  `https://jurgenmaldonado.com/sitemap.xml`. El sitio existe para que lo encuentren y lo citen, y lo que publica ya
  es público.

### Tarjetas para redes

- **Una tarjeta por idioma, de 1200 x 630, dibujada desde el sistema de diseño.** `herramientas/og.mjs` arma un HTML
  con `tokens.css`, las dos fuentes alojadas y el rol y el titular del resumen del inicio (`inicio.json`), lo captura
  con Edge headless y lo deja en `public/og/en.png` y `public/og/es.png`. El navegador se abre con
  `herramientas/navegador.mjs`, el mismo que imprime el PDF del CV.
- **Una huella ata las imágenes a lo que las produce**, como el PDF del CV (ADR 0011): el HTML de la tarjeta lleva
  los tokens y las fuentes adentro, así que la huella cambia con un texto, un token, una fuente o el diseño, y da
  igual en Windows y en Linux. `npm run og:comprobar` la revisa sin navegador en el gate (capa «tarjetas para
  redes») y en el CI.
- **`Base.astro` declara la tarjeta en cada página indexable:** `og:title`, `og:description`, `og:url` (la canónica),
  `og:type` (`article` en los artículos), `og:locale` y su alternativo (`en_US` y `es_PE`), `og:site_name`,
  `og:image` absoluta con su tipo, ancho, alto y texto alternativo, y `twitter:card` `summary_large_image`. Las 404
  no llevan tarjeta.

### La persona en los datos estructurados

- **Una sola persona, con un `@id` fijo en la raíz del dominio** (`https://jurgenmaldonado.com/#persona`), armada en
  `src/i18n/persona.mjs`: nombre, cargo en el idioma de la página, Lima como ciudad y los perfiles públicos de
  LinkedIn y GitHub (`sameAs`).
- **El inicio publica el sitio y la persona completa** (`WebSite`, con la persona como editora, y `Person`); **Sobre
  mí, una `ProfilePage`** con la persona como entidad principal. Los artículos (`Article`) y las páginas de capacidad
  (`CollectionPage`) la citan en `author` por el mismo `@id`, también desde `/es/`.

## Alternativas

| Alternativa                                                | Por qué no                                                                                                        |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Una sola 404 bilingüe                                      | Mezcla dos idiomas bajo un solo `lang`, y quien llega desde `/es/` lee primero en inglés                          |
| Elegir el idioma por `Accept-Language` en un Worker        | Pide código de Worker (ADR 0001), y la ruta pedida ya dice el idioma                                              |
| `"not_found_handling": "single-page-application"`          | Respondería el inicio con estado 200 en toda ruta inexistente: un 404 blando para los buscadores                  |
| `build.format: "file"` para que Astro escriba `404.html`   | Cambia las URL de las 28 páginas del sitio por una sola, y rompe canónicas y enlaces ya publicados                |
| `@astrojs/sitemap`                                         | Una dependencia más para 28 URL, y arma los pares por el prefijo de idioma: con rutas traducidas no los encuentra |
| `lastmod` con la fecha del build                           | Cambia en cada corrida y rompe la huella del build reproducible que comprueba el CI                               |
| Bloquear los rastreadores de entrenamiento de IA           | El sitio quiere que lo citen también desde un asistente, y lo que publica ya es público                           |
| Una tarjeta por página                                     | 28 imágenes que regenerar con cada texto, cuando la del idioma ya presenta el sitio y a quien lo firma            |
| Tarjeta generada en el build con una librería de SVG a PNG | Una dependencia nativa más en el build de Cloudflare, para dos imágenes que cambian poco                          |
| Dibujar la tarjeta a mano en un editor de imágenes         | Se desfasa del titular y de los tokens sin que nada lo avise                                                      |
| La persona completa repetida en cada página                | Copias que se desfasan; con un `@id`, los buscadores unen todas las páginas a una sola persona                    |

## Consecuencias

- Un idioma nuevo con carpeta propia se suma a `IDIOMAS_CON_CARPETA` en `src/integraciones/salida.mjs`; si falta su
  404, la integración corta el build con el idioma que falló.
- `herramientas/prueba-dist.mjs` prueba que cada 404 está en su idioma, con `noindex`, sin canónica ni pares, con los
  tres enlaces de vuelta, y que no queda la carpeta `es/404/`.
- **Las vistas previas de los PR no sirven las 404 propias.** Worker Previews (`npx wrangler preview`, en beta
  abierta, ADR 0004) responde una ruta inexistente con su propio 404: el texto «Not found» (9 bytes), con
  `X-Robots-Tag: noindex` y sin ninguna cabecera de `_headers`. wrangler 4.165 sí envía `not_found_handling` en ese
  despliegue, y la documentación de Previews no lo menciona como limitación. Con `wrangler deploy`, el camino de
  producción, las mismas rutas dan 404 con la página de su idioma y todas las cabeceras (medido el 2026-12-06 en un
  despliegue de prueba en una cuenta temporal). Las 404 se verifican en producción o con un `wrangler deploy` de
  prueba, nunca en la vista previa; las páginas `/404` y `/es/404` sí se pueden revisar ahí, servidas con estado 200.
  Alternativa descartada: volver a las Version URLs (`wrangler versions upload`) en las ramas, que pide reescribir
  ADR 0004 y cambiar el comando en el panel por un defecto de una función en beta.
- El `noindex` y la falta de canónica dejan la página fuera del índice aunque alguien enlace su ruta directa.
- Una página nueva entra sola al sitemap si declara su canónica; `herramientas/prueba-dist.mjs` prueba que el sitemap
  y las páginas digan lo mismo, y que `robots.txt` anuncie el sitemap del dominio de las canónicas.
- Cambiar el titular o el rol del inicio, un token o una fuente deja el CI en rojo hasta correr `npm run og` y
  versionar las imágenes y `herramientas/og.huella`. `herramientas/prueba-dist.mjs` prueba que cada página declare
  la tarjeta con los mismos datos que su `<head>` y que las imágenes midan lo que dicen.
- `NAVEGADOR_HEADLESS` en el `.env` reemplaza a `CV_PDF_NAVEGADOR`: la usan el PDF del CV y las tarjetas.
- Un dato de la persona (un perfil nuevo, el cargo) cambia en `src/i18n/persona.mjs` y llega a todas las páginas;
  `herramientas/prueba-dist.mjs` prueba que todo autor cite el mismo `@id` que publican el inicio y Sobre mí.
