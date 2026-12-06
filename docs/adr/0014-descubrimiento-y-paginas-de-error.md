# ADR 0014: descubrimiento y páginas de error

- Estado: aceptada
- Fecha: 2026-12-06
- Tramo: S3a, producción

## Contexto

Hasta S2, una ruta inexistente devolvía 404 sin cuerpo: quien llegaba por un enlace roto no tenía cómo volver al
sitio. Tres hechos del build y de la plataforma pesan en la decisión:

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

## Alternativas

| Alternativa                                              | Por qué no                                                                                         |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Una sola 404 bilingüe                                    | Mezcla dos idiomas bajo un solo `lang`, y quien llega desde `/es/` lee primero en inglés           |
| Elegir el idioma por `Accept-Language` en un Worker      | Pide código de Worker (ADR 0001), y la ruta pedida ya dice el idioma                               |
| `"not_found_handling": "single-page-application"`        | Respondería el inicio con estado 200 en toda ruta inexistente: un 404 blando para los buscadores   |
| `build.format: "file"` para que Astro escriba `404.html` | Cambia las URL de las 28 páginas del sitio por una sola, y rompe canónicas y enlaces ya publicados |

## Consecuencias

- Un idioma nuevo con carpeta propia se suma a `IDIOMAS_CON_CARPETA` en `src/integraciones/salida.mjs`; si falta su
  404, la integración corta el build con el idioma que falló.
- `herramientas/prueba-dist.mjs` prueba que cada 404 está en su idioma, con `noindex`, sin canónica ni pares, con los
  tres enlaces de vuelta, y que no queda la carpeta `es/404/`.
- El `noindex` y la falta de canónica dejan la página fuera del índice aunque alguien enlace su ruta directa.
