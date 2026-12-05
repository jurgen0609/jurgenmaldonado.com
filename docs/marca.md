# Marca y sistema de diseño

Guía de uso del sistema B, firmado el 2026-12-04. La decisión y sus alternativas están en el
[ADR 0006](adr/0006-identidad-visual-y-movimiento.md). La fuente única es
[`diseno/tokens.json`](../diseno/tokens.json); `src/styles/tokens.css` se genera desde ahí.

## Paleta

Neutra, casi monocroma. El color solo codifica datos o estados: no hay color de acento ni enlaces en azul.

| Token                   | Oscuro    | Claro     | Uso                                             |
| ----------------------- | --------- | --------- | ----------------------------------------------- |
| `--color-fondo`         | `#0a0a0b` | `#fafafa` | fondo de la página                              |
| `--color-superficie`    | `#111113` | `#ffffff` | marcos y paneles                                |
| `--color-realce`        | `#18181b` | `#f2f2f3` | hover y fila destacada                          |
| `--color-linea`         | `#1e1e21` | `#e8e8ea` | separadores                                     |
| `--color-linea-marco`   | `#26262a` | `#dcdce0` | borde de marcos                                 |
| `--color-linea-control` | `#64646b` | `#8a8a91` | borde de controles y subrayado de enlaces       |
| `--color-tinta`         | `#ededed` | `#0a0a0b` | texto principal y enlaces                       |
| `--color-tinta-suave`   | `#a1a1a6` | `#55555b` | texto secundario                                |
| `--color-tinta-tenue`   | `#8a8a8f` | `#6b6b72` | notas y metadatos                               |
| `--color-boton`         | `#ededed` | `#0a0a0b` | botón principal                                 |
| `--color-sobre-boton`   | `#0a0a0b` | `#fafafa` | texto sobre el botón principal                  |
| `--color-contexto`      | `#3a3a40` | `#d4d4d8` | serie de contexto en gráficos                   |
| `--color-pasa`          | `#4cc38a` | `#1c7146` | estado correcto, regla que pasa, la serie clave |
| `--color-avisa`         | `#e3b24a` | `#8a5800` | aviso                                           |
| `--color-frena`         | `#ff8a7a` | `#b42318` | falla, regla que frena                          |

`npm run contraste` mide 19 pares en los dos modos contra WCAG 2.2: las tres tintas sobre fondo, superficie y
realce, el texto del botón, los tres estados sobre fondo y superficie (4,5), y la línea de control y la serie de
contexto (3). El CI corre la misma medición.

## Tipografía

- **Hanken Grotesk** (variable, 100 a 900) para todo el texto: `--fuente-texto`.
- **JetBrains Mono** (variable, 100 a 800) para cifras, código y etiquetas técnicas: `--fuente-tecnica`.
- Alojadas en el sitio con la API de fuentes de Astro (`astro.config.mjs`), solo el subconjunto latino.
- Escala en `--texto-*`; el titular usa `--texto-display` con `--tracking-display`.

## Modo

Oscuro por defecto. El botón de la cabecera pasa a claro (`data-modo="claro"` en `<html>`) y lo guarda en
`localStorage` con la clave `modo`. Volver a oscuro borra la clave.

## Favicon

`public/favicon.svg`: cinco nodos en línea, el último en `--color-pasa`, sobre la superficie oscura.
`public/apple-touch-icon.png` (180 px, opaco y sin esquinas, que iOS redondea) se renderizó con Edge headless
desde el mismo dibujo:

```bash
msedge --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=180,180 \
  --screenshot=public/apple-touch-icon.png icono-180.html
```

`icono-180.html` es una página con el SVG a 180 px, sin márgenes y con el fondo `#111113`.

## Movimiento

- Cada animación corre una vez; el sitio no tiene bucles.
- Duraciones y curvas de los tokens: `--duracion-*` y `--curva-*`. Las entradas usan `--duracion-entrada`,
  `--entrada-distancia` y `--entrada-escalonado`.
- Con `prefers-reduced-motion: reduce`, las duraciones de entrada y dibujo pasan a 0 y la distancia a 0 px: todo
  aparece en su estado final.
- CSS nativo primero; Motion solo donde CSS no alcance. Presupuesto: 30 kB de JavaScript comprimido por página y
  CLS menor a 0,1.

### Efectos firmados para el inicio (S2)

1. El titular aparece palabra por palabra.
2. Las cifras del resumen y del proyecto destacado cuentan hasta su valor una vez, al entrar en pantalla.
3. El stack va en pestañas por grupo, con un indicador que se desliza a la pestaña activa y los elementos que
   entran escalonados.
4. Una luz tenue sigue al puntero sobre el panel del stack (solo con puntero fino).
5. En la arquitectura del proyecto, un paquete de datos recorre las capas y enciende cada nodo: **dos pasadas al
   entrar en pantalla y se detiene** con las seis capas encendidas.
6. Los gráficos pequeños de la tabla por etapa se dibujan al entrar en pantalla.
7. La cabecera queda fija con fondo translúcido y desenfoque.
8. Hover sutil en enlaces, filas y controles.

## Logos del stack

- Logos oficiales, sin alterar su forma, siempre con el nombre de la herramienta al lado.
- Fuentes: [Simple Icons](https://simpleicons.org/) (CC0), `@fabric-msft/svg-icons` (MIT) para Power BI,
  Fabric y Data Factory, e iconos de arquitectura de Azure de Microsoft, bajo sus propios términos.
- Una herramienta sin logo con licencia lleva un monograma en `--fuente-tecnica`.
- Color de marca cuando contrasta 3:1 con el fondo del modo; si no, la tinta del modo.
- Debajo del stack va la línea: «Logos belong to their owners and only name the tool; no endorsement implied.»
