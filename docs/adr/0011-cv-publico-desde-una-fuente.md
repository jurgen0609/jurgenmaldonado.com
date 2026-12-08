# ADR 0011: el CV público desde una sola fuente, con el PDF atado a ella

- Estado: aceptada, punto 1 reemplazado por la 0019
- Fecha: 2026-12-05
- Tramo: S2d, sobre mí, cómo trabajo y CV

## Contexto

El sitio necesita presentar a la persona: quién es, cómo trabaja y su CV, en página y en PDF. El CV vive en un repo
privado (`proyecto-cv-jurgen`) como Markdown y Word, con datos que no se publican: teléfono, correo personal, los
nombres de los clientes de cada empleo y productos de proveedores. Un PDF exportado a mano se desfasa de la página
apenas cambia una fecha, y no se puede revisar en un diff.

## Decisión

- **Una fuente pública derivada.** `src/content/cv.json` (colección `cv`) es la versión publicable del CV, escrita a
  partir del CV privado y revisada en el PR. Lleva lo que no cambia con el idioma en `comun` (empleador, fechas
  `AAAA-MM`, equipo a cargo, docencia, educación y certificaciones) y los textos en `en` y `es` (título, resumen,
  habilidades, rol y logros de cada empleo, y los textos de la página Sobre mí), en pares por posición. El esquema
  es estricto: una clave no declarada rompe el build, y `problemasDelCv` (`src/i18n/cv.mjs`) lo rompe también si
  los dos idiomas no tienen los mismos empleos y la misma cantidad de logros, o si una fecha no va en orden.
- **El filtro del CV público.** Los empleadores y la docencia aparecen con su nombre. Los clientes de cada empleo
  se nombran por su sector («un banco de comercio exterior», «una empresa minera»), sin nombres de proveedores. No
  van el teléfono ni el correo personal: el contacto es `contacto@jurgenmaldonado.com`. Una certificación en curso
  no se publica hasta obtenerla. Los logros con cifra conservan su redacción; la versión en inglés traduce sin
  agregar logros. La lista negra del cuartel cubre a los clientes y el gate la corre sobre la fuente y `dist/`.
- **El método en su propia fuente.** `src/content/metodo.json` (colección `metodo`) trae los 5 pasos de How I work,
  cada uno con su evidencia enlazada en un repo público, y los toolkits propios nombrados como producto: una línea
  por toolkit, lo que produce y sin enlace a su código, que es privado.
- **Rutas.** `/about/`, `/how-i-work/` y `/cv/`; en español, `/es/sobre-mi/`, `/es/como-trabajo/` y `/es/cv/`. En una
  página suelta la carpeta es el slug, y se traduce como en el ADR 0009. La cabecera suma About y CV; How I work se
  alcanza desde el inicio, Sobre mí y el caso, para que la cabecera no pase de 4 enlaces.
- **El PDF nace de la página.** `herramientas/cv-pdf.mjs` construye el sitio, imprime `/cv/` y `/es/cv/` con Edge
  headless y deja los dos PDF en `public/cv/` y `public/es/cv/`, más `herramientas/cv.huella`: el sha256 del HTML
  ya construido de las dos páginas y del CSS que enlazan. Medir lo construido y no solo `cv.json` cubre también el
  formato de las fechas y la hoja de impresión; como el CSS y las fuentes llevan su hash en el nombre, un cambio de
  estilo cambia la huella. Un cambio en la cabecera del sitio también la cambia aunque la impresión la oculte: pide
  regenerar de más, nunca de menos. La huella queda fuera de `public/` para no publicar un archivo que no es para el
  lector. Con la huella igual y los PDF presentes, `cv-pdf` no los reescribe (el navegador fecha cada PDF); con
  `--comprobar` recalcula la huella sin navegador y falla si no coincide, así que corre en el gate y en el CI.
- **Los años no se escriben a mano.** Una prueba exige que los años del resumen del inicio no superen los que da
  `cv.json`, contados desde el primer empleo que no es práctica.

## Alternativas

| Alternativa                                    | Por qué no                                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Subir el PDF que se exporta de Word            | Trae teléfono, correo personal y clientes; no se revisa en un diff y se desfasa de la página     |
| Leer el CV privado en el build                 | El sitio público dependería de un repo privado                                                   |
| Generar el PDF al desplegar                    | Workers Builds no trae navegador                                                                 |
| Una librería de PDF                            | Un segundo diseño que mantener, y el texto ya no sería el de la página                           |
| Comparar los bytes del PDF en el CI            | El navegador escribe la fecha de creación: cada corrida cambia                                   |
| How I work como sección de Sobre mí            | Mezcla a la persona con el método, y el video «Cómo trabajo» de la Fase 4 necesita su página     |
| How I work también en la cabecera              | Con idioma, modo y contacto, 5 enlaces no entran sin partir la marca bajo 1.000 px               |
| La trayectoria completa en Sobre mí y en el CV | El mismo bloque dos veces; Sobre mí la resume en una línea por empleo y el detalle vive en el CV |

## Consecuencias

- Un empleo o un logro nuevo es una entrada en `cv.json` y `npm run cv-pdf`; si falta regenerar, el gate y el CI
  fallan por la huella.
- La lista negra no viaja al CI público. La capa «CV público» del gate local la corre sobre cada página de `dist/`,
  busca ahí teléfono y correo personal (y en el CV, una certificación en curso), comprueba la huella y revisa que
  los metadatos del PDF no traigan rutas locales. Del PDF, la capa de lista negra lee lo que queda fuera de sus
  streams (metadatos y enlaces); sus páginas quedan cubiertas por la huella, que las ata a la página escaneada.
- S3 puede armar el JSON-LD `Person` (cargo, credenciales y perfiles) desde la misma fuente.
- Un caso de estudio real, tras revisar contrato y NDA, se enlaza desde su empleo sin nombrar al cliente.
