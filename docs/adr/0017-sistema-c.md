# ADR 0017: sistema C, base azul marino y acento azul

- Estado: aceptada
- Fecha: 2026-12-07
- Tramo: S6, rediseño visual
- Reemplaza en parte a: [ADR 0006](0006-identidad-visual-y-movimiento.md), en la paleta y el favicon

## Contexto

El sistema B (ADR 0006) era casi monocromo y sin color de acento: el color solo codificaba datos o estados. Jurgen
lo revisó contra un sitio de referencia y pidió una paleta que transmita confianza y profesionalismo, su foto en la
primera vista y un sitio que presente a un consultor senior y no solo a un desarrollador. El canvas del sistema C se
firmó el 2026-12-07. El reporte de Power BI de P1, que el caso embebe al clic (ADR 0008), ya usa un azul principal
propio: `#6fa3ff` en oscuro y `#2952b8` en claro.

## Decisión

- **Base azul marino y acento azul.** Fondo, superficie, realce y líneas toman un tinte azul (`#0b1220` de fondo en
  oscuro, `#f6f8fb` en claro). El token nuevo `acento` es el azul principal del reporte de P1, así el sitio y el
  reporte embebido se leen como una sola marca. El botón principal pasa al acento.
- **El acento se mide como texto.** `herramientas/contraste.mjs` suma acento sobre fondo, superficie y realce a 4,5:
  28 pares en los dos modos, 56 medidas, todas en AA.
- **El color de estado no cambia de papel.** Verde, ámbar y rojo (`pasa`, `avisa`, `frena`) siguen solo para datos y
  estados; el acento no los reemplaza.
- **Halo de la foto.** `halo-inicio` y `halo-fin` son el degradado del círculo detrás de la foto, el mismo en los dos
  modos. Es decoración: no lleva texto encima y no entra a la medición.
- **Logos y favicon con la tinta nueva.** Los logos de una sola tinta pasan a `#e8ecf1` en oscuro y `#1c2128` en
  claro; el favicon toma la superficie azul marino y su último nodo pasa del verde al acento.
- **Sin cambios** en tipografía, escala, espacios, radios ni movimiento: siguen los del ADR 0006.

## Alternativas

| Alternativa                                    | Por qué no                                                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Seguir monocromo (sistema B)                   | Jurgen lo encontró frío para presentarse como consultor; no transmite la confianza que busca      |
| Azul petróleo con un teal secundario           | Más distintivo, pero no coincide con el reporte de P1 que el sitio embebe                         |
| Índigo y violeta, como el sitio de referencia  | Se asocia a desarrollo web más que a datos y finanzas, y copia la referencia en vez de inspirarse |
| Un acento propio distinto del azul del reporte | Dos azules casi iguales en la misma pantalla, el del sitio y el del reporte, se leen como error   |

## Consecuencias

- Cambia el aspecto de todas las páginas con un solo archivo, `diseno/tokens.json`; `src/styles/tokens.css` se
  regenera con `npm run tokens` y el CI compara.
- Las tarjetas para redes (`public/og/*.png`) toman los tokens nuevos cuando se regeneran con el texto nuevo del
  inicio, en el mismo tramo.
- La composición del hero cambió en S7 (canvas firmado el 2026-12-07): el halo y el anillo quedan tras el torso,
  concéntricos y cortados en la base de la foto, porque un halo alto detrás de la cabeza se leía como una aureola. La
  tarjeta del método nunca tapa la foto: si el hero mide menos de 65.5rem, pasa debajo del retrato.
- `public/apple-touch-icon.png` se volvió a renderizar con Edge headless desde el favicon nuevo, como dice
  [`docs/marca.md`](../marca.md).
