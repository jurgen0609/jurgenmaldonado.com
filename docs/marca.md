# Marca y sistema de diseño

Guía de uso del sistema C, firmado el 2026-12-07. La paleta y el favicon salen del
[ADR 0017](adr/0017-sistema-c.md); tipografía, movimiento y logos siguen el
[ADR 0006](adr/0006-identidad-visual-y-movimiento.md). La fuente única es
[`diseno/tokens.json`](../diseno/tokens.json); `src/styles/tokens.css` se genera desde ahí.

## Paleta

Base azul marino con un solo acento, el azul principal del reporte de P1, para que el sitio y el reporte embebido se
lean como una sola marca. Verde, ámbar y rojo siguen solo para datos y estados.

| Token                   | Oscuro    | Claro     | Uso                                                       |
| ----------------------- | --------- | --------- | --------------------------------------------------------- |
| `--color-fondo`         | `#0b1220` | `#f6f8fb` | fondo de la página                                        |
| `--color-superficie`    | `#111a2b` | `#ffffff` | marcos, tarjetas y paneles                                |
| `--color-realce`        | `#172236` | `#eef2f8` | hover, fila destacada y fondo de íconos                   |
| `--color-linea`         | `#1e2a40` | `#e3e8f0` | separadores                                               |
| `--color-linea-marco`   | `#26344d` | `#d5dce6` | borde de marcos                                           |
| `--color-linea-control` | `#5f6f8a` | `#848d9a` | borde de controles y subrayado de enlaces                 |
| `--color-tinta`         | `#e8ecf1` | `#1c2128` | texto principal y enlaces                                 |
| `--color-tinta-suave`   | `#a3adbd` | `#525c6b` | texto secundario                                          |
| `--color-tinta-tenue`   | `#8893a6` | `#5f6977` | notas y metadatos                                         |
| `--color-acento`        | `#6fa3ff` | `#2952b8` | el nombre en el titular, rótulos de sección, cifras clave |
| `--color-boton`         | `#6fa3ff` | `#2952b8` | botón principal                                           |
| `--color-sobre-boton`   | `#0b1220` | `#ffffff` | texto sobre el botón principal                            |
| `--color-halo-inicio`   | `#6fa3ff` | `#6fa3ff` | degradado del círculo detrás de la foto, arriba           |
| `--color-halo-fin`      | `#2952b8` | `#2952b8` | degradado del círculo detrás de la foto, abajo            |
| `--color-contexto`      | `#34405a` | `#cbd3df` | serie de contexto en gráficos                             |
| `--color-pasa`          | `#4cc38a` | `#1c7146` | estado correcto, regla que pasa, la serie clave           |
| `--color-avisa`         | `#e3b24a` | `#8a5800` | aviso                                                     |
| `--color-frena`         | `#ff8a7a` | `#b42318` | falla, regla que frena                                    |

`npm run contraste` mide 28 pares en los dos modos contra WCAG 2.2: las tres tintas y el acento sobre fondo,
superficie y realce, el texto del botón, los tres estados sobre fondo y superficie y los colores de código (4,5), y la
línea de control y la serie de contexto (3). El CI corre la misma medición. El halo es decoración, sin texto encima, y
no se mide.

## Tipografía

- **Hanken Grotesk** (variable, 100 a 900) para todo el texto: `--fuente-texto`.
- **JetBrains Mono** (variable, 100 a 800) para cifras, código y etiquetas técnicas: `--fuente-tecnica`.
- Alojadas en el sitio con la API de fuentes de Astro (`astro.config.mjs`), solo el subconjunto latino.
- Escala en `--texto-*`; el titular usa `--texto-display` con `--tracking-display`.

## Modo

Oscuro por defecto. El botón de la cabecera pasa a claro (`data-modo="claro"` en `<html>`) y lo guarda en
`localStorage` con la clave `modo`. Volver a oscuro borra la clave.

## Favicon

`public/favicon.svg`: cinco nodos en línea, el último en `--color-acento`, sobre la superficie azul marino.
`public/apple-touch-icon.png` (180 px, opaco y sin esquinas, que iOS redondea) se renderizó con Edge headless
desde el mismo dibujo:

```bash
msedge --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=180,180 \
  --screenshot=public/apple-touch-icon.png icono-180.html
```

`icono-180.html` es una página con el SVG a 180 px, sin márgenes y con el fondo `#111a2b`.

## Movimiento

- Cada animación corre una vez; el sitio no tiene bucles.
- Duraciones y curvas de los tokens: `--duracion-*` y `--curva-*`. Las entradas usan `--duracion-entrada`,
  `--entrada-distancia` y `--entrada-escalonado`.
- Con `prefers-reduced-motion: reduce`, las duraciones de entrada y dibujo pasan a 0 y la distancia a 0 px: todo
  aparece en su estado final.
- Solo se animan `transform` y `opacity`, que no recalculan el diseño. La entrada con desenfoque del canvas se
  cambió por un desplazamiento corto.
- CSS nativo y dos módulos propios en `src/scripts/` (`movimiento.mjs` y `stack.mjs`), sin dependencias: Motion no
  hizo falta. Presupuesto: 30 kB de JavaScript comprimido por página, que mide `npm run prueba:dist`, y CLS menor
  a 0,1, que mide Lighthouse.

### Cómo se mueve el sitio (S2a y S2e)

Todo el movimiento vive en [`src/styles/movimiento.css`](../src/styles/movimiento.css), en dos tramos:

- **La primera vista entra al cargar, solo con CSS.** Sus animaciones están dentro de
  `@media (prefers-reduced-motion: no-preference)` y no esperan al script.
- **Bajo la primera vista, cada animación espera en pausa.** `src/scripts/movimiento.mjs` pone
  `data-movimiento` en `<html>`; con esa marca, cada animación de un bloque con `data-revelar` queda en su primer
  cuadro con `animation-play-state: paused`. Un `IntersectionObserver` (umbral 0,2) le pone `data-visible` al
  bloque una sola vez, y eso la pasa a `running`. Los selectores en pausa usan solo clases y atributos: uno con
  selector de elemento pesaría más que la regla que reanuda y su animación no arrancaría nunca.
  `herramientas/movimiento.test.mjs` lo comprueba.

Sin JavaScript no hay `data-movimiento`, así que nada queda en pausa ni oculto: la página se ve en su estado final.
Con movimiento reducido, el script no pone la marca y la primera vista no anima. `npm run prueba:dist` comprueba
que el HTML sin JavaScript trae las 38 herramientas, las 9 prácticas y las cifras finales.

### Los efectos firmados

| #   | Efecto                                                                                         | Cómo está hecho                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | El titular aparece palabra por palabra                                                         | `Resumen.astro` envuelve cada palabra en un `span.palabra` con su `--orden`; la animación `palabra` (opacidad y 0,35 em hacia arriba, 900 ms) entra con 70 ms entre palabras, al cargar                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 2   | Las cifras del resumen y de los proyectos cuentan una vez hasta su valor                       | `Cifra.astro` deja la cifra final en el HTML, en un `span` con `aria-hidden` y `data-cuenta`, más una copia para el lector de pantalla. Al entrar en pantalla, `movimiento.mjs` fija el ancho final (sin saltos de diseño) y cuenta 1,8 s con salida cúbica y `Intl.NumberFormat` del idioma. Cuentan las del resumen, las de la tarjeta de cada proyecto y las del encabezado del caso                                                                                                                                                                                                                            |
| 3   | El stack en pestañas, con indicador que se desliza y fichas escalonadas                        | `stack.mjs` muestra las 6 pestañas con el patrón de WAI-ARIA (clic, flechas, Inicio y Fin, `aria-selected`, `tabindex` itinerante y `hidden` en los paneles). El indicador se mueve con `translateX` y `scaleX`. Las fichas entran con `sube-corto` (420 ms, 22 ms entre fichas) al cargar y al mostrarse su panel                                                                                                                                                                                                                                                                                                 |
| 4   | Una luz tenue sigue al puntero sobre el panel del stack                                        | `stack.mjs` escucha `pointermove` solo con `(pointer: fine)` y sin movimiento reducido, y escribe `--luz-x` y `--luz-y`; `Stack.astro` dibuja un `radial-gradient` de 24 rem con la tinta al 6 %, que aparece por opacidad                                                                                                                                                                                                                                                                                                                                                                                         |
| 5   | En el caso, el paquete recorre la arquitectura dos veces y se detiene con las capas encendidas | En `Arquitectura.astro`, que solo sale en el caso (ADR 0010), la vía se dibuja con `scaleX` y el `.carril` corre la animación `paquete` (6 s, lineal, `animation-iteration-count: 2`) y cada `.nodo` se enciende y late cuando el paquete pasa (667 ms entre nodos), también 2 veces. El paquete solo existe desde 1.001 px, con la vía horizontal                                                                                                                                                                                                                                                                 |
| 6   | Los mini gráficos de las tarjetas de capacidad se dibujan al entrar en pantalla                | Los SVG de `src/components/graficos/` salen del build con `p1.json`, y `GraficoEvidencia.astro` elige el de cada prueba. Cada tarjeta de `Capacidades.astro` es un bloque con `data-revelar` que sube con `--orden` por columna; al entrar, las barras crecen con `scaleY`, las celdas de las reglas se encienden por escala y opacidad, la estrella muestra líneas y dimensiones por opacidad y enciende los hechos, y el recorte y la lista del gate suben                                                                                                                                                       |
| 7   | Cabecera fija, translúcida y con desenfoque                                                    | `Base.astro`: `position: sticky`, fondo al 72 % con `color-mix` y `backdrop-filter: blur(14px) saturate(140%)`. No anima: el desenfoque es del fondo, no una transición                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 8   | Hover sutil en enlaces, chips y controles                                                      | Los enlaces de acción (`.subraya`) retiran el subrayado hacia la derecha; el interruptor de modo toma `--color-realce`; los chips de capacidad de la tarjeta de proyecto toman el borde de contexto; las fichas suben 1 px con borde de contexto; la portada del proyecto escala a 1,015                                                                                                                                                                                                                                                                                                                           |
| 9   | El nombre y la clave del proyecto viajan de su tarjeta del inicio al caso (S2b)                | `@view-transition { navigation: auto; }` en un `<style>` en línea del `<head>` de `Base.astro`: la página nueva lee el opt-in al llegar a `<body>`, y en una hoja externa que se revalida por red la transición se descartaba. Cada elemento con la clase `.transicion` toma su `view-transition-name` de la variable `--transicion` (`titulo-<id>`, `clave-<id>`), así el nombre sirve para cualquier proyecto. Al llegar por una transición, `Base.astro` pone `data-llegada` con el evento `pagereveal`, y lo que viaja y su bloque se muestran en su estado final. Con movimiento reducido, `navigation: none` |

Con movimiento reducido, el indicador de pestañas y la captura cambian sin transición.

### El caso (S2b)

- **Barras del build.** Los hallazgos dibujan sus barras con HTML y CSS desde `p1.json`
  (`src/i18n/barras.mjs` y `graficos/BarrasCaso.astro`), con el valor también en texto. Las barras sueltas usan
  `--color-tinta` y `--color-tinta-tenue` sobre `--color-realce`; la apilada deja el resto de la escala en
  `--color-realce`, con borde, y su leyenda lo nombra sin cifra. El ancho llega como `--ancho`, porque
  html-validate no admite un estilo en línea que no sea una propiedad propia.
- **Estados de la demo** ([ADR 0008](adr/0008-demo-del-reporte-al-clic.md)): en reposo, la captura con el botón
  centrado y el escalado de 1,015 al pasar el puntero; cargando, la captura desenfocada (2 px, brillo 0,7) con
  el estado en una pastilla con los colores del botón; listo, el reporte aparece por opacidad en el mismo marco
  de 16:9.

## Logos del stack

- Logos oficiales, sin alterar su forma, siempre con el nombre de la herramienta al lado.
- Fuentes: [Simple Icons](https://simpleicons.org/) (CC0), `@fabric-msft/svg-icons` (MIT) para Power BI,
  Fabric y Data Factory, e iconos de arquitectura de Azure de Microsoft, bajo sus propios términos.
- Una herramienta sin logo con licencia lleva un monograma en `--fuente-tecnica`.
- Color de marca cuando contrasta 3:1 con el fondo del modo; si no, la tinta del modo.
- Debajo del stack va la línea: «Logos belong to their owners and only name the tool; no endorsement implied.»
