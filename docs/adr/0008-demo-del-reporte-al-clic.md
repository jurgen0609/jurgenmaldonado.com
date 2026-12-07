# ADR 0008: demo del reporte al clic

- Estado: aceptada
- Fecha: 2026-12-05
- Tramo: S2b, página del caso P1

## Contexto

El reporte de P1 está publicado con _Publish to Web_ de Power BI: abre sin cuenta desde un enlace público
(`ENLACES.reporteP1`, con su excepción acotada en `.gitleaks.toml`). La página del caso quiere que se pueda
recorrer ahí mismo, pero un `iframe` del reporte al cargar la página trae el visor de Power BI completo desde
Microsoft: varios megabytes, peticiones a terceros antes de que la persona pida nada y una caída segura del
puntaje de rendimiento de Lighthouse, que el CI exige en 90 o más. En un teléfono, además, un reporte de 16:9
dentro de la página no se lee.

## Decisión

- **Fachada con la captura.** La sección `#reporte` del caso (`src/components/Demo.astro`) muestra la captura de
  la página Resumen en WebP con `<Picture>`, dentro de un enlace al reporte y en un marco con
  `aspect-ratio: 16 / 9`. Sin JavaScript, o con el enlace abierto en otra pestaña, el enlace lleva al reporte.
- **El reporte carga al clic, en el mismo marco.** `src/scripts/demo.mjs` (467 B comprimido) escucha el clic del
  enlace. Desde 760 px y sin tecla modificadora, crea un solo `iframe` con `title`, en el mismo marco: el alto no
  cambia. El marco pasa a `data-estado="cargando"` (la captura se desenfoca y un `role="status"` dice «Loading
  the report») y, con el evento `load` del `iframe`, a `listo`: el reporte aparece por opacidad y el enlace sale
  del DOM. El foco pasa al `iframe` al crearlo, y mientras carga el enlace queda fuera del orden de tabulación.
- **Bajo 760 px sigue el enlace.** El reporte se abre a pantalla completa, donde sí se lee.
- **El aviso y la atribución van junto al reporte.** El texto de la sección avisa que el reporte está en
  español, y el pie de la captura atribuye los datos de P1 (CC BY 4.0) con el mismo componente que el inicio,
  `Atribucion.astro` (ADR 0007).

## Alternativas

| Alternativa                          | Por qué no                                                                                                 |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `iframe` al cargar la página         | Trae el visor de Power BI sin que se pida, con peticiones a terceros, y hunde el rendimiento de Lighthouse |
| `iframe` con `loading="lazy"`        | Carga igual al acercarse con el scroll, sin que la persona lo pida                                         |
| Solo el enlace al reporte            | Se pierde recorrer el reporte sin salir del caso                                                           |
| Una librería de fachada de terceros  | Una dependencia para unas 60 líneas propias                                                                |
| Abrir el reporte en un diálogo modal | Más código y más estados de foco para lo mismo que el marco ya da, sin cambiar el alto de la página        |

## Consecuencias

- La página del caso no hace peticiones a Microsoft hasta el clic. `herramientas/prueba-dist.mjs` comprueba que
  el HTML trae la demo como enlace al reporte y ningún `iframe`.
- El evento `load` llega cuando el visor de Power BI cargó, no cuando los visuales terminaron de dibujarse: desde
  ahí, la espera la muestra el propio reporte.
- La política de seguridad de contenido de S3 (ADR 0005) tiene que permitir el reporte en
  `frame-src` (`https://app.powerbi.com`).
- La captura no se regenera sola: si el reporte de P1 cambia, se copia de nuevo desde el commit fijado de P1.
- El inicio no embebe el reporte (S6, ADR 0017): la portada de la tarjeta del proyecto es un enlace con el botón
  «Ver reporte en vivo» que lleva a esta sección del caso (`#reporte`), y el reporte carga recién con el clic en
  la demo. `herramientas/prueba-dist.mjs` comprueba que el inicio trae ese enlace, sin `iframe` y sin enlaces a
  Power BI.
