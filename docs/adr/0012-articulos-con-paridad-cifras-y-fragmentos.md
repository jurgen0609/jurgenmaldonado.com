# ADR 0012: artículos en Markdown con paridad probada, cifras por marcador y fragmentos iguales a P1

- Estado: aceptada
- Fecha: 2026-12-06
- Tramo: S2c, artículos

## Contexto

El inicio muestra cada capacidad con una tarjeta y el caso con un bloque por capacidad (ADR 0010): alcanza para
decir qué se decidió, no para contar por qué, con el código delante. Los artículos dan esa profundidad, una decisión
de P1 por artículo, y tienen que cumplir las reglas del sitio: cada cifra sale de P1 con su evidencia (ADR 0007), en
público se declara solo lo construido, y el sitio es bilingüe con el inglés como idioma principal (ADR 0003).

Lo que se rompe en silencio con prosa a mano: una cifra escrita en el texto que se aparta de P1 cuando P1 cambia, un
fragmento de código que ya no es el del repo, y una traducción que pierde una sección, un fragmento o un enlace.
Además, Astro 7 procesa el Markdown con Sätteri, no con remark: `markdown.remarkPlugins` exige instalar
`@astrojs/markdown-remark`, que es otro procesador completo.

## Decisión

- **Colección `articulos`.** Una carpeta por artículo en `src/content/articulos/<slug>/` con `en.md` y `es.md`. El
  esquema es estricto: `titulo` (70 caracteres como máximo, porque es el `<title>` de la página), `entradilla`,
  `fecha`, `orden`, `capacidad` (de la taxonomía), `proyecto` (de la colección de proyectos), `adrs` y `codigo`. Cada
  clave del frontmatter lleva un valor JSON (cadena, número o lista), un subconjunto de YAML que Astro y la prueba
  leen igual.
- **Paridad probada.** `problemasDeParidad` (`src/i18n/articulos.mjs`) compara los dos idiomas de cada artículo: el
  frontmatter común, el nivel de cada título, cada bloque de código con su fuente y su contenido, los marcadores y
  los enlaces externos. `herramientas/articulos.test.mjs` la corre sobre cada artículo.
- **Cifras por marcador.** En el título, la entradilla y la prosa, una cifra de P1 se escribe `{id}` y se resuelve
  al construir, con el formato del idioma: el título y la entradilla con `rellenar`, el cuerpo con un plugin mdast de
  Sätteri (`src/markdown/marcadores.mjs`), que toma el idioma de la ruta del archivo. Un `{id}` que no está en
  `p1.json` rompe el build con el nombre del archivo. Una prueba prohíbe escribir a mano un valor de P1 de dos dígitos
  o más.
- **Fragmentos iguales a P1.** Un bloque de código lleva `fuente="ruta#Lx-Ly"` y 25 líneas como máximo.
  `datos-p1 --comprobar` lo compara con esas líneas de P1 en el commit fijado, con los finales de línea en LF. Un
  transformador de Shiki envuelve el bloque en un `figure` cuyo pie enlaza el permalink de esas líneas en ese commit.
  Prettier no formatea el código incrustado en los `.md` (`embeddedLanguageFormatting: "off"`): el bloque tiene que
  quedar igual a P1.
- **Resaltado con los tokens.** El tema de Shiki `sistema-b` usa como colores las variables CSS del sistema, y el
  transformador cambia cada `style` por una clase `tono-*`, porque html-validate no admite estilos en línea. Los
  tokens suman `codigo-clave`, `codigo-cadena` y `codigo-constante`, y `contraste` los mide contra `realce` y
  `superficie` a 4,5:1, en oscuro y en claro.
- **Rutas y páginas.** `/writing/<slug>/` y `/es/articulos/<slug>/`, con el mismo slug en los dos idiomas, como el id
  de un proyecto (ADR 0009); índices en `/writing/` y `/es/articulos/`. Cada página trae capacidad, fecha, tiempo de
  lectura (220 palabras por minuto, sin el código), proyecto, el bloque «Para seguir» con los ADR, el código y el
  bloque de la capacidad en el caso, anterior y siguiente, y los datos estructurados de un `Article` por el slot
  `cabeza` de `Base.astro`.
- **En el inicio.** Una sección entre los proyectos y About con una tarjeta por artículo; el pie de cada página
  enlaza el índice; cada tarjeta de capacidad muestra su artículo antes de la prueba (`agruparPorCapacidad` recibe
  los artículos). La cabecera no suma enlace.

## Alternativas

| Alternativa                                     | Por qué no                                                                                            |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| MDX                                             | Suma componentes dentro del contenido sin necesitarlos; con Markdown la paridad se prueba sobre texto |
| Un plugin de remark                             | Astro 7 procesa con Sätteri; remark exige instalar y mantener un segundo procesador                   |
| Cifras escritas a mano con una prueba que mira  | La prueba avisa tarde; con el marcador la cifra no puede apartarse de P1                              |
| Leer los fragmentos del clon de P1 al construir | El build dependería de un clon local que Workers Builds no tiene                                      |
| Un tema de Shiki de la librería                 | Colores fuera del sistema, sin contraste medido, y estilos en línea que html-validate rechaza         |
| Slug traducido en español                       | Dos ids por artículo para el mismo par; la carpeta ya es la clave del par                             |
| Artículos solo en inglés                        | El sitio es bilingüe (ADR 0003) y el público en español es parte del objetivo                         |

## Consecuencias

- Un artículo nuevo es una carpeta con dos `.md`. El build, las pruebas y el gate dicen qué falta: un marcador
  desconocido, un título más largo que 70, un par que diverge o un fragmento que no es el de P1.
- Mover `COMMIT_P1` revalida a la vez las cifras y los fragmentos: si una línea citada cambió, `datos-p1:comprobar`
  falla.
- La igualdad de los fragmentos se comprueba en el gate local, que tiene el clon de P1, como las cifras de `p1.json`.
  El CI comprueba la estructura, que cada rango tenga las líneas del bloque y que cada pie enlace a P1 en el commit
  fijado.
- El content layer guarda el render de cada archivo según su contenido: después de cambiar la configuración del
  procesador de Markdown, se borra `node_modules/.astro/data-store.json` para que se vuelva a procesar.
- S2f puede armar las páginas `/capabilities/<id>/` (ADR 0010) con los artículos de cada capacidad.
- En el inicio About pasa a ir entre el stack y las capacidades (S6, ADR 0017), y los artículos quedan entre los
  proyectos y el contacto. `herramientas/prueba-dist.mjs` comprueba el orden de las seis secciones.
