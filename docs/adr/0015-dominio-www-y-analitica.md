# ADR 0015: dominio propio, www y analítica

- Estado: aceptada
- Fecha: 2026-12-06
- Tramo: S3b, producción

## Contexto

Hasta S3a el sitio se servía solo en `jurgenmaldonado-com.jurgenmaldonado.workers.dev`, aunque las canónicas, los
`hreflang`, el sitemap y las tarjetas de las 28 páginas ya apuntaban a `https://jurgenmaldonado.com`. La zona del
dominio vive en Cloudflare (`docs/dns.md`) y, medido el 2026-12-06, el apex no tenía registros A, AAAA ni CNAME y
`www` no existía. Hechos de la plataforma que pesan en la decisión, leídos en la documentación de Cloudflare el mismo
día:

- Un Worker toma un hostname como **Custom Domain** con `routes: [{ "pattern": ..., "custom_domain": true }]`: el
  deploy crea el registro DNS y el certificado. No se puede crear sobre un hostname que ya tiene un CNAME.
- `_redirects` de Workers static assets no redirige de un dominio a otro. Una redirección de `www` va en una
  **Redirect Rule** de la zona, y la zona solo ve el tráfico de un hostname que resuelve y pasa por su proxy.
- `_headers` admite reglas por host: `https://:version.:subdomain.workers.dev/*` alcanza a los hosts de `workers.dev`
  (producción y vistas previas) y no al dominio. Cuando varias reglas coinciden, la respuesta lleva las cabeceras de
  todas.
- **Web Analytics automático** inyecta el beacon (`<script type="module" src="https://static.cloudflareinsights.com/
beacon.min.js" integrity=...>`) en el HTML que pasa por el proxy de la zona, y envía las mediciones a
  `/cdn-cgi/rum` del propio dominio. La documentación no dice si la inyección alcanza a un Worker con Custom Domain:
  se comprueba en producción.

## Decisión

- **El apex es el sitio.** `jurgenmaldonado.com` entra como Custom Domain en `wrangler.jsonc` y lo crea el deploy de
  Workers Builds al hacer merge. Si el token de Workers Builds no alcanza, el dominio se agrega en el panel
  (Workers & Pages, el Worker, Settings, Domains & Routes) y se repite el deploy: el `routes` versionado no cambia.
- **`www` redirige con 301 a la raíz, conservando la ruta y la query**, por una Redirect Rule de la zona
  (`https://www.jurgenmaldonado.com/*` a `https://jurgenmaldonado.com/${1}`). Para que la zona vea el tráfico, `www`
  lleva un AAAA a `100::` con proxy: la dirección de descarte que Cloudflare documenta para un hostname que solo
  redirige.
- **`workers.dev` sigue activo**, porque las vistas previas de los PR se sirven ahí (ADR 0004), **con
  `X-Robots-Tag: noindex`** en una regla de `_headers` por host que escribe `herramientas/cabeceras.mjs`. Así el índice
  es solo del dominio, aunque alguien enlace la URL de `workers.dev`.
- **Web Analytics automático en el dominio**, sin snippet en el código: el beacon solo existe donde la zona lo inyecta,
  así que no cuenta las vistas previas ni las cargas de Lighthouse del CI. La CSP (ADR 0005) suma
  `https://static.cloudflareinsights.com` en `script-src`. El envío automático va a `/cdn-cgi/rum` del dominio, que ya
  cubre `'self'` en `connect-src`. `https://cloudflareinsights.com`, el destino del beacon cuando se instala como
  snippet, no se permite: pasar a snippet sería un cambio de decisión, con su propio ADR.
- **Los cambios de la zona se anotan en `docs/dns.md`** en el mismo PR, como el correo.

## Alternativas

| Alternativa                                         | Por qué no                                                                                                       |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `www` como sitio y el apex que redirige             | El dominio corto es el que se escribe y el que ya declaran las canónicas de las 28 páginas                       |
| `www` como segundo Custom Domain del Worker         | Serviría el mismo HTML en dos hosts: contenido duplicado, aunque la canónica lo mitigue                          |
| Redirección de `www` en código de Worker            | Pide código en un Worker de solo assets (ADR 0001) para lo que una regla de la zona resuelve                     |
| Apagar `workers.dev`                                | Las vistas previas de los PR dependen de él (ADR 0004)                                                           |
| Snippet manual de Web Analytics en `Base.astro`     | Contaría las vistas previas y las ~90 cargas de Lighthouse de cada corrida del CI, y suma un script a cada build |
| Analítica de terceros (Google Analytics, Plausible) | Un origen y un aviso de cookies más para un sitio que solo necesita visitas y páginas                            |
| Route con patrón (`jurgenmaldonado.com/*`)          | Pide crear a mano el registro DNS proxied; el Custom Domain lo crea con su certificado                           |

## Consecuencias

- El primer deploy después del merge crea el dominio. Las 404 propias se verifican ahí (ADR 0014), no en la vista
  previa del PR.
- El HTML servido en el dominio es igual al de `dist/` salvo el beacon: una diferencia más señala una función de la
  zona que reescribe el HTML (ofuscación de correos, Rocket Loader) y se apaga.
- Si la zona no inyecta el beacon en las respuestas del Worker, Web Analytics no cuenta nada y la decisión se revisa en
  un ADR nuevo; la CSP ya permite el beacon y no cambia.
- Un hostname nuevo (un subdominio para otro proyecto) se agrega en la zona y en `docs/dns.md`; el HSTS con
  `includeSubDomains` (ADR 0005) lo obliga a tener HTTPS desde el primer día.
- `herramientas/cabeceras.test.mjs` y `herramientas/prueba-dist.mjs` prueban que el `noindex` alcanza solo a los
  hosts de `workers.dev` y que la CSP abre a Web Analytics solo el beacon.

## Comprobado en producción (2026-12-06)

Tras el merge de S3b (`688ef07`), sobre `https://jurgenmaldonado.com`:

- **La zona inyecta el beacon en las respuestas del Worker con Custom Domain.** Va antes de `</body>` y depende del
  User-Agent: `curl` sin agente, o con uno corto, no lo recibe, y un agente de navegador sí. Las 28 páginas son iguales
  a `dist/` salvo ese script, y las 404 son idénticas.
- **El beacon envía a `/cdn-cgi/rum` del dominio** (POST con respuesta 204), medido por CDP en `/`, `/es/` y el caso;
  ninguna petición a `https://cloudflareinsights.com`. Por eso ese origen salió de `connect-src`.
- Web Analytics registró las visitas de la verificación en el panel.
