# ADR 0007: cifras de P1 con evidencia

- Estado: aceptada
- Fecha: 2026-12-05
- Tramo: S2a, inicio del sitio

## Contexto

El inicio presenta el proyecto 1 (P1, [`itsm-analytics-e2e`](https://github.com/jurgen0609/itsm-analytics-e2e))
con cifras: 66,2 % de incidentes resueltos en SLA, 6,7 h de resolución mediana, 141.712 eventos, 16 reglas de
calidad, 359 lotes diarios, 11 capas del gate y otras más, además de cinco mini gráficos y una captura del reporte.
El sitio solo declara lo construido: cada cifra tiene que poder rastrearse hasta el repo público de P1, y una
cifra escrita a mano en un texto se desactualiza sin que nadie lo note cuando P1 cambia.

Tres cifras del canvas firmado no estaban escritas en P1 con esa forma: el p90 de 287 h, los 359 lotes diarios
(el informe del gate dice «52 lotes publicados») y las 3 reglas en ámbar. Las tres existen en el
`datos.json` del prototipo de P1; los 52 lotes son la simulación semanal del CI de P1 y los 359, la simulación
diaria del registro completo, que es la que cuenta el inicio.

## Decisión

- **Un generador con evidencia.** `herramientas/datos-p1.mjs` lee P1 con `git show` en un commit fijado
  (`COMMIT_P1`, hoy `765d7a2`), no en la rama abierta del clon, y escribe `src/datos/p1.json`. Cada cifra
  guarda su valor y la evidencia que la prueba, de una de cuatro formas:
  - **línea:** la cita del `README.md` de P1 que dice el número, con su línea;
  - **conteo:** las filas en `OK` del informe `docs/qa/gate.md`;
  - **json:** la ruta dentro de `reporte/diseno/prototipo/datos.json`, con el valor crudo (el p90 se redondea
    hacia abajo: «pasa de 287 h» es cierto con 287,9);
  - **suma:** los sumandos que dan el total, como los lotes frenados por las 16 reglas.
- **Tres comprobaciones en dos lugares.**
  - `npm run datos-p1:comprobar` regenera desde P1 y compara con el archivo versionado. Necesita el clon de
    P1 (`GATE_P1_RUTA` o `../p01-itsm-analytics-e2e`), así que corre en la capa `datos P1` del gate local.
  - `herramientas/inicio.test.mjs`, en el CI: cada valor coincide con su propia evidencia, las series cuadran
    con las cifras, `p1.json` viene del commit fijado y ninguna cifra de P1 de dos o más dígitos está escrita a
    mano en `src/content/inicio.json`: los textos la piden con un marcador (`{p90Horas}`).
  - `herramientas/prueba-dist.mjs`, en el CI después del build: el HTML trae las cifras finales sin
    JavaScript.
- **Serie mensual, no semanal.** El canvas dibujaba las barras de ingesta por semana. La serie semanal de P1 solo
  cubre el período representativo (14 semanas de marzo a mayo de 2016, la primera de 6 días), y la fila de
  ingesta habla de los 141.712 eventos del registro completo. Las barras usan la serie mensual
  (`abiertosPorMes`, 13 meses de febrero de 2016 a febrero de 2017), que cubre lo mismo que la cifra de su fila y
  no tiene una barra corta por una semana incompleta.
- **La captura y la atribución de los datos.** La captura del reporte es
  `docs/img/resumen.png` de P1, copiada a `src/assets/p1/` y servida en WebP con `<Picture>`. Los datos de
  P1 son el _Incident management process enriched event log_ (Amaral, Fantinato y Peres, 2018, UCI Machine
  Learning Repository) bajo CC BY 4.0, que pide atribución, enlace a la licencia y aviso de cambios junto a lo
  derivado. Un pie bajo la captura lo dice en los dos idiomas, con enlace al DOI y a la licencia, y
  `prueba-dist.mjs` comprueba su texto completo en `dist/`.

## Alternativas

| Alternativa                                   | Por qué no                                                                                     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Cifras escritas a mano en los textos          | Nada avisa cuando P1 cambia, y no hay forma de mostrar de dónde sale cada número               |
| Leer P1 en la rama abierta del clon           | El resultado depende de lo que esté en el disco ese día; con el commit fijado es reproducible  |
| Bajar P1 desde GitHub en el CI                | Una petición a la red en cada build; con la evidencia dentro de `p1.json` el CI no necesita P1 |
| Serie semanal del canvas                      | Cubre solo el período representativo y su primera semana tiene 6 días                          |
| Atribución solo por el enlace «Read the case» | El README de P1 trae la cita, pero el enlace no está junto a la imagen ni dice que la atribuye |

## Consecuencias

- Cambiar una cifra de P1 en el sitio es mover `COMMIT_P1`, correr `npm run datos-p1` y revisar el diff de
  `p1.json`. Si una cita ya no está en P1, el generador falla con la cita que falta.
- Una cifra que nació o creció en P1 después de `COMMIT_P1` puede llevar su propio commit, guardado en su
  evidencia. En `COMMIT_R8` se leen el total de ADR (`adrs`), contado en el índice de `docs/adr/` de P1, y 6 cifras
  del README del reporte reconstruido. Las demás siguen en `COMMIT_P1`: el README posterior se reescribió y ya no
  trae sus citas.
- Una cifra nueva en el inicio entra a `CIFRAS` de `datos-p1.mjs` con su evidencia y a los textos como
  marcador; escrita a mano, la prueba la rechaza.
- El CI no ve P1: si alguien edita `p1.json` y su evidencia a la vez sin regenerar, solo lo detecta la capa
  `datos P1` del gate local, que corre antes de cada push.
- La captura no se regenera sola: si el reporte de P1 cambia, se copia de nuevo a mano desde el commit fijado.
