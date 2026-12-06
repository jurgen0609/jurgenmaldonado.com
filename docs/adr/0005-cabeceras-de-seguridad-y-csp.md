# ADR 0005: cabeceras de seguridad y política de seguridad de contenido

- Estado: aceptada
- Fecha: 2026-12-06
- Tramo: S3a, producción

## Contexto

El sitio es un Worker de solo assets (ADR 0001) y hasta S2 no enviaba ninguna cabecera de seguridad. Lo que la
política de seguridad de contenido (CSP) tiene que permitir, medido sobre el `dist/` de las 28 páginas:

- 4 scripts en línea distintos: el modo guardado antes de pintar y el interruptor (`Base.astro`), las pestañas del
  stack y la demo del caso, que Astro deja en línea por su tamaño.
- 10 estilos en línea distintos: el opt-in de la transición entre páginas, que va en línea a propósito (napkin del
  sitio, 8), los dos `@font-face` de las fuentes alojadas y 7 bloques de componentes.
- 424 atributos `style` que solo fijan propiedades propias (`--orden`, `--ancho`, `--transicion`).
- Ningún manejador `on*=`, ninguna URL `data:` y un solo origen externo: `https://app.powerbi.com`, el reporte de P1
  que la demo crea al clic (ADR 0008).

Cloudflare aplica un archivo `_headers` a las respuestas de los assets, con reglas por ruta o por host, hasta 100
reglas y 2.000 caracteres por línea.

## Decisión

- **La CSP va en cabecera, desde `public/_headers`, y los hashes no se escriben a mano.**
  `herramientas/cabeceras.mjs` lee `dist/`, calcula el sha256 de cada script ejecutable en línea (no los
  `application/ld+json`, que son datos) y de cada `<style>`, y escribe el archivo, que se versiona. Con
  `--comprobar`, el gate (capa «cabeceras») y el CI fallan si un código en línea cambió sin regenerarlo o si el
  archivo pasa los topes de Cloudflare: todo código en línea nuevo pasa por revisión en el PR.
- **La política:** `default-src 'none'`; `script-src` y `style-src` con `'self'` y sus hashes, sin `unsafe-inline` ni
  `eval`; `style-src-attr 'unsafe-inline'` para los atributos de propiedades propias; `img-src`, `font-src` y
  `connect-src` en `'self'` (más el origen del beacon de Web Analytics en `script-src`, ADR 0015);
  `frame-src https://app.powerbi.com`; `base-uri`, `form-action` y `frame-ancestors` en
  `'none'`.
- **Las cabeceras fijas:** `Strict-Transport-Security` de 1 año con `includeSubDomains` y sin `preload`;
  `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy` con
  cámara, micrófono, geolocalización, pago y USB apagados (la pantalla completa queda para el visor de Power BI);
  `X-Frame-Options: DENY` para los navegadores sin `frame-ancestors`, y `Cross-Origin-Opener-Policy: same-origin`.
- **Primero en modo reporte.** La CSP entra como `Content-Security-Policy-Report-Only` y pasa a aplicarse solo
  después de un recorrido por CDP con 0 violaciones: cada página, las 404, el modo, las pestañas, la demo de Power BI
  abierta, una navegación con transición y los PDF del CV, en local con `wrangler dev` (que aplica `_headers`) y en
  la vista previa del PR.
- **Aplicada desde S3a.** El recorrido dio 0 violaciones el 2026-12-06 en la vista previa del PR #11, y en un
  despliegue de prueba con `wrangler deploy` para las 404, que la vista previa no sirve (ADR 0014). Desde entonces
  `herramientas/cabeceras.mjs` escribe `Content-Security-Policy`, y las pruebas del generador y de `dist/` fallan si
  vuelve a modo reporte.

## Alternativas

| Alternativa                                         | Por qué no                                                                                                      |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| CSP nativa de Astro 7 (`security.csp`)              | Va por `<meta>`: no admite `frame-ancestors` ni modo reporte, y no hashea los `is:inline`                       |
| `'unsafe-inline'` en `script-src`                   | Anula la protección contra scripts inyectados, que es el motivo de la CSP                                       |
| `'unsafe-hashes'` con el hash de cada atributo      | 26 hashes hoy, uno más por cada valor nuevo de una lista; el sitio no recibe entrada que pueda inyectar estilos |
| Reescribir los 424 atributos `style` como clases    | Mucho cambio en los componentes para un riesgo que un sitio sin entrada de usuarios no tiene                    |
| Semanas en modo reporte en producción               | Sin un endpoint de reportes no se aprende nada, y el endpoint pide código de Worker                             |
| Un Worker con código que pone las cabeceras y nonce | Rompe el sitio de solo assets (ADR 0001) para lo que `_headers` ya resuelve                                     |

## Consecuencias

- Un script o estilo en línea nuevo, o un cambio de versión de Astro que cambie su salida, deja el CI en rojo hasta
  correr `npm run build` y `npm run cabeceras`, y versionar el archivo.
- Un origen externo nuevo (una fuente, un video, una analítica) exige cambiar la política en el generador y su ADR.
- La línea de la CSP ronda los 1.030 caracteres. Si se acerca al tope de 2.000, el CSS de los componentes pasa a
  archivo (`build.inlineStylesheets: "never"`) y quedan en línea solo los estilos de `Base.astro`.
- `_headers` no aplica a lo que responda código de Worker: si algún día el Worker suma `main` (ADR 0001), las
  cabeceras pasan a ese código.
