# ADR 0006: identidad visual y movimiento

- Estado: aceptada; la paleta y el favicon, reemplazados por el [ADR 0017](0017-sistema-c.md)
- Fecha: 2026-12-04
- Tramo: checkpoint de marca, antes de S2

## Contexto

El sistema visual B (paleta, tipografía, favicon, modo y reglas de movimiento) se definió el 2026-12-04. Tiene que
entrar al sitio como una sola fuente de verdad, verificable en el CI, sin pedir nada a terceros al cargar la
página y sin perder los presupuestos de Lighthouse cuando en S2 lleguen las animaciones del inicio.

## Decisión

- **Tokens en formato DTCG** en [`diseno/tokens.json`](../../diseno/tokens.json), fuente única. El modo oscuro
  es el `$value`; el claro va en `$extensions`. `herramientas/tokens.mjs` genera `src/styles/tokens.css` con
  `light-dark()` y el bloque de `prefers-reduced-motion`; el CI comprueba que el archivo versionado coincide.
- **Contraste medido en el CI:** `herramientas/contraste.mjs` mide 19 pares en los dos modos (38 medidas)
  contra WCAG 2.2: 4,5 para texto y 3 para controles y marcas. Un par que no llega frena el merge.
- **Fuentes alojadas:** Hanken Grotesk y JetBrains Mono, variables, de `@fontsource-variable` fijadas por
  versión, cargadas con la API de fuentes de Astro: subconjunto latino, `font-display: swap`, fallback con
  métricas ajustadas y preload solo de la familia de texto.
- **Oscuro por defecto,** con un interruptor que pasa a claro y lo recuerda en `localStorage`. Un script en
  línea en `<head>` aplica el modo guardado antes de pintar. Sin JavaScript, el interruptor no se muestra y la
  página queda en oscuro.
- **Movimiento con CSS nativo** (transiciones, `@property`, vistas de desplazamiento) y **Motion** solo donde
  CSS no alcance; Motion se instala en S2 con la primera animación que lo necesite. Cada animación corre una
  vez y el sitio no tiene bucles. Con movimiento reducido, todo aparece en su estado final.
- **Presupuestos:** 30 kB de JavaScript comprimido por página y CLS menor a 0,1.

## Alternativas

| Alternativa                                          | Por qué no                                                                                     |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Style Dictionary para generar el CSS                 | Una dependencia y su configuración para un solo archivo de salida; el generador son 140 líneas |
| Variables CSS escritas a mano                        | Sin fuente única, el contraste no se puede medir en el CI contra lo que se publica             |
| Google Fonts por CDN                                 | Una petición a terceros en cada visita, y una excepción más en la CSP de S3                    |
| Seguir `prefers-color-scheme` al entrar              | El sistema es oscuro por defecto; el claro queda a un clic y se recuerda                       |
| GSAP para el movimiento                              | Más peso del que admite el presupuesto de 30 kB para lo que el inicio necesita                 |
| Animaciones en bucle (el paquete de la arquitectura) | Choca con la regla del sistema: el paquete da dos pasadas al entrar en pantalla y se detiene   |

## Consecuencias

- Un color nuevo o cambiado pasa por `tokens.json`, `npm run tokens` y `npm run contraste`; editar
  `tokens.css` a mano rompe el CI.
- El script en línea del modo tendrá que entrar a la CSP de S3 por su hash.
- Las fuentes salen de `node_modules` en el build: subir de versión un paquete de Fontsource es un cambio en
  `package.json` y su lockfile, con la regla de dos semanas de antigüedad.
- La guía de uso (paleta, tipografía, favicon, movimiento y logos del stack) vive en
  [`docs/marca.md`](../marca.md).
