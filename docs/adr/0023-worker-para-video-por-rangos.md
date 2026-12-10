# ADR 0023: un Worker solo para /p3/\*, que atiende los pedidos por rango del video

- Estado: aceptada
- Fecha: 2026-12-10
- Modifica el [ADR 0001](0001-hosting-en-workers-static-assets.md); extiende el [ADR 0022](0022-casos-por-tipo-de-proyecto.md)

## Contexto

El caso de P3 publica su video desde el sitio (`/p3/demo.mp4`, 450,056 bytes, ADR 0022). Safari, en iPhone y en Mac,
pide un video por tramos: el primer pedido lleva `Range: bytes=0-1` y espera `206 Partial Content` con
`Content-Range`; si recibe `200`, no reproduce. La guía de Apple para servir video exige que el servidor atienda esos
pedidos.

Medido el 2026-12-10: a un pedido con `Range: bytes=0-1`, Workers Static Assets responde `200` con el archivo entero y
sin `Content-Range`, en la vista previa del PR (el video) y en producción (un PDF y un PNG ya publicados). Edge y
Chrome reproducen igual; Safari no.

## Decisión

- **El Worker deja de ser solo de assets, pero solo para `/p3/*`.** `wrangler.jsonc` declara
  `main: worker/index.mjs`, el binding `ASSETS` y `run_worker_first: ["/p3/*"]`. Las demás rutas las sirve el Asset
  Worker sin invocar código, como antes.
- **El Worker pide el archivo al binding `ASSETS` sin la cabecera `Range` y corta el tramo.** Responde `206` con
  `Content-Range`, `Content-Length` y `Accept-Ranges: bytes`; `416` con `Content-Range: bytes */<tamaño>` si el tramo
  empieza después del final; y el archivo entero (`200`) si no hay `Range`, si pide varios tramos, si está mal
  formado o si un `If-Range` no coincide con el `ETag`, como permite el RFC 9110. Un `304` o un `404` del asset pasan
  tal cual.
- **Las cabeceras de `_headers` se conservan.** La respuesta de `ASSETS.fetch` ya las trae (CSP, HSTS, `nosniff`,
  comprobado en `wrangler dev`) y el Worker las copia al tramo.
- La lógica de rangos es una función pura (`worker/rango.mjs`) con sus pruebas, y el Worker se prueba contra un
  `ASSETS` falso que responde como Static Assets (`worker/*.test.mjs`, en `npm test`).

## Alternativas

| Alternativa                                            | Por qué no                                                                                                      |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Un script baja el MP4 entero al dar play y usa `blob:` | Más JavaScript en el cliente, `blob:` en `media-src` y los controles nativos interceptados; sin JS no hay video |
| El video en R2 con un subdominio propio                | Pide habilitar R2 en la cuenta y suma un origen a la CSP para un solo archivo                                   |
| `run_worker_first: true`                               | Todo el sitio pasaría por código y contaría en la cuota de Workers, sin necesidad                               |
| Publicar así, con el enlace de descarga                | En Safari el video no carga                                                                                     |

## Consecuencias

- Los pedidos a `/p3/*` cuentan en la cuota gratuita de Workers (100,000 por día), que sobra para el tráfico del sitio.
  El resto sigue sin costo.
- El Worker lee el archivo entero en memoria para cortar el tramo: sirve para un video de cientos de kB. Un video de
  varios MB pasa a R2, con un ADR nuevo.
- Otra carpeta con video suma su ruta a `run_worker_first`.
- El bloque `previews` sigue vacío: el único binding, `ASSETS`, es el mismo en producción y en las vistas previas.
