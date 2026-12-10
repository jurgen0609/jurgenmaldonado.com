# ADR 0001: hosting en Cloudflare Workers con static assets

- Estado: aceptada; modificada por el [ADR 0023](0023-worker-para-video-por-rangos.md), que pone código propio solo en
  `/p3/*`
- Fecha: 2026-12-04
- Tramo: S1, esqueleto del sitio

## Contexto

El sitio es estático: HTML, CSS y unos pocos kB de JS generados en el build. El dominio y su DNS ya
viven en Cloudflare (registrado en Cloudflare Registrar, ver [dns.md](../dns.md)). El sitio necesita, a
lo largo de la Fase 2: vista previa por rama, cabeceras de seguridad (CSP, HSTS), redirecciones y una
analítica sin cookies.

Cloudflare recomienda Workers para proyectos nuevos: Pages sigue soportado, pero las funciones nuevas
llegan a Workers ([matriz de compatibilidad](https://developers.cloudflare.com/workers/static-assets/compatibility-matrix/),
leída el 2026-12-04).

## Decisión

El sitio se sirve como **Worker con static assets**, sin código propio: `wrangler.jsonc` apunta
`assets.directory` a `dist/` y no declara `main`. Las peticiones a assets estáticos no se cobran, así
que el hosting cuesta USD 0 al mes con tráfico de vitrina.

## Alternativas

| Alternativa                     | Por qué no                                                                                               |
| ------------------------------- | -------------------------------------------------------------------------------------------------------- |
| GitHub Pages con dominio propio | Sin vista previa por rama, sin cabeceras propias ni redirecciones, y el DNS quedaría en Cloudflare igual |
| Cloudflare Pages                | Soportado, pero lo nuevo de la plataforma llega a Workers; migrar después costaría más que empezar ahí   |
| Servidor propio (VPS, Railway)  | Costo y mantenimiento sin beneficio para un sitio estático                                               |

## Consecuencias

- Las cabeceras de seguridad y la 404 propia se agregan en S3; antes se comprueba que Workers aplique
  `_headers` a los assets, y si no, se pone un Worker mínimo delante (ADR nuevo).
- Si el sitio necesita lógica (un formulario), se agrega `main` al mismo Worker, sin migrar el hosting.
