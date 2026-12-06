# ADR 0013: una página por capacidad con dos fuentes, desde una vista única

- Estado: aceptada
- Fecha: 2026-12-06
- Tramo: S2f, páginas por capacidad

## Contexto

El ADR 0010 fijó las rutas `/capabilities/<id>/` y `/es/capacidades/<id>/` y las dejó para cuando una capacidad
tuviera evidencia de dos fuentes o más. Con los artículos de S2c (ADR 0012), cuatro capacidades llegan a dos fuentes:
el bloque de P1 y su artículo. Quedaban abiertas cinco preguntas: qué cuenta como fuente y dónde se calcula la
condición, qué muestra la página, cómo se llega a ella, si hay un índice y qué datos estructurados lleva.

Hasta ahora cada componente armaba su propia vista: el inicio con todos los proyectos y los artículos, el caso solo
con su proyecto. Con esa forma, el caso vería una sola fuente en cada capacidad y no sabría cuál tiene página.

## Decisión

- **La condición se calcula.** Una fuente es una evidencia de un proyecto o un artículo que declara la capacidad.
  `agruparPorCapacidad` cuenta las fuentes de cada capacidad y le da sus rutas (`pagina`) desde `MINIMO_FUENTES`, que
  vale 2; si no, `pagina` es null. La vista lleva todos los artículos de la capacidad, en su orden, no solo el
  primero. Un artículo solo no hace aparecer una capacidad: sin evidencia de un proyecto, la capacidad no sale.
- **Una vista para todo el sitio.** `vistaDeCapacidades(idioma)` (`src/i18n/contenido.mjs`) junta la taxonomía, todos
  los proyectos y todos los artículos. El inicio, el caso, los artículos y las páginas por capacidad la leen;
  `agruparPorCapacidad` sigue siendo una función pura, probada sin Astro.
- **Qué muestra la página.** Cabecera con el nombre, la línea de la capacidad y de qué fuentes sale su evidencia; un
  bloque por proyecto con lo construido, el detalle, la decisión con la alternativa descartada, la prueba con su mini
  gráfico y los enlaces a sus ADR, a su código y a su bloque en el caso; los artículos que la explican, y las otras
  capacidades con página. Sin barras, estrellas ni porcentajes, como el inicio. La captura del caso no se repite.
- **Cómo se llega.** La tarjeta del inicio suma «All evidence» / «Toda la evidencia» primero en su fila de enlaces; el
  bloque del caso suma un enlace a la página; el artículo enlaza la página desde el nombre de su capacidad y desde
  «Read the code». Cada enlace sale solo si la capacidad tiene página. La cabecera y el pie no cambian.
- **Sin índice.** La sección `#capacidades` del inicio es el índice; la página vuelve ahí.
- **Datos estructurados.** `CollectionPage` de schema.org con `about` (la capacidad) y un `ItemList` con sus fuentes
  en el orden de la página: el bloque de cada proyecto en su caso y cada artículo.
- **Textos de interfaz** en `src/i18n/capacidades.mjs` (`textosDeCapacidad`), como los de los artículos.

## Alternativas

| Alternativa                                       | Por qué no                                                                                    |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Una página para cada capacidad con evidencia      | La de BI & Visualization, con una sola fuente, repetiría el caso: lo que el ADR 0010 evitó    |
| La lista de capacidades con página escrita a mano | Se olvida al publicar el artículo de BI o P2; la condición tiene que salir del contenido      |
| Que cada componente arme su vista                 | El caso pasa solo su proyecto y vería una fuente en todas; dos cálculos de una regla divergen |
| Solo el primer artículo de cada capacidad         | La página de una capacidad con dos artículos escondería el segundo                            |
| Un índice `/capabilities/`                        | Repetiría las tarjetas del inicio en un segundo lugar que mantener, con cuatro entradas       |
| La página solo con enlaces                        | Una página delgada, que no se sostiene sola ni ante un buscador                               |
| Copiar también la captura del caso                | Peso sin información nueva; el caso queda a un clic                                           |
| Los textos de interfaz en `inicio.json`           | Mezcla la página con el inicio y hace crecer su esquema estricto por algo que no es el inicio |
| `DefinedTerm` como datos estructurados            | Describe una entrada de glosario, no una colección de evidencia                               |
| Editar el ADR 0010                                | Está aceptada; lo nuevo va en este ADR, que la cita                                           |

## Consecuencias

- Hoy salen cuatro páginas por idioma: Data Engineering, Data Quality, Data Modeling y DataOps. BI & Visualization
  enlaza al caso hasta su segunda fuente; Governance y AI no salen hasta su primera evidencia.
- Publicar el artículo de BI o sumar P2 crea la página que corresponda, con sus enlaces, sin tocar código.
- `prueba-dist` exige exactamente las páginas que la vista calcula, y que cada enlace que entra apunte a una página
  que existe.
- Si las capacidades pasan de ocho o hay varios proyectos por capacidad, se revisa el índice y el filtro por proyecto.
