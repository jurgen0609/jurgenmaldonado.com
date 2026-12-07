# ADR 0018: la tarjeta de capacidad lista los desarrollos por proyecto

- Estado: aceptada
- Fecha: 2026-12-07
- Tramo: S7, ajustes del inicio
- Reemplaza en parte a: [ADR 0010](0010-inicio-por-capacidades.md), en el contenido de la tarjeta, y
  [ADR 0012](0012-articulos-con-paridad-cifras-y-fragmentos.md), en el artículo dentro de la tarjeta

## Contexto

La tarjeta de cada capacidad mostraba lo construido, la decisión, la alternativa descartada, el artículo y la prueba
del primer proyecto. Jurgen revisó el inicio en producción: el título «Nivel demostrado, no declarado» sonaba a texto
generado, la tarjeta pedía leer tres párrafos para saber qué se había hecho y no tenía lugar para un segundo proyecto.
El sitio va a sumar reportes por área, así que una capacidad va a tener varias fuentes. El canvas de S7 se firmó el
2026-12-07.

## Decisión

- **Un bloque por proyecto.** Cada tarjeta muestra el ícono, el nombre, la descripción y, por cada proyecto que la
  prueba, su clave y su área («P1, Gerencia TI: mesa de servicio») con 3 o 4 desarrollos en una línea cada uno.
  Después, el mini gráfico de la primera evidencia y los enlaces a la página de la capacidad y a cada caso.
- **El contenido vive en el proyecto.** `en|es.area` y `en|es.evidencias[].desarrollos` en
  `src/content/proyectos/<id>.json`, con las cifras por marcador (ADR 0007). El esquema exige entre 3 y 4.
- **La decisión y la alternativa quedan donde se pueden explicar:** en la página de la capacidad (ADR 0013) y en el
  caso, que no cambian. El artículo sigue en esa página y en la sección de artículos del inicio.
- **El título dice qué hay:** «Lo que construyo, proyecto por proyecto» / «What I build, project by project».
- **Sigue sin autocalificación:** no hay barras, estrellas, porcentajes de dominio ni años por capacidad.

## Alternativas

| Alternativa                                          | Por qué no                                                                               |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Mantener Construido, Decisión y Descartado           | Tres párrafos por proyecto: la tarjeta no crece a un segundo proyecto sin volverse texto |
| Mostrar solo el proyecto principal                   | Los siguientes quedarían escondidos detrás de un enlace, y son lo que se quiere mostrar  |
| Escribir los desarrollos en `inicio.json`            | Dos fuentes de la misma evidencia, que divergen sin aviso (ADR 0010)                     |
| Armar los desarrollos partiendo la frase construida  | Una frase del caso no es una lista: saldría cortada y distinta en cada idioma            |
| Conservar la cifra de la prueba bajo el mini gráfico | Repite las cifras que ya van en los desarrollos                                          |
| Un carrusel por proyecto desde ahora                 | Con un solo proyecto no hay nada que recorrer; llega con los reportes por área           |

## Consecuencias

- Sumar un proyecto suma su bloque a cada tarjeta de las capacidades que prueba, sin tocar código. Con varios
  proyectos la tarjeta crece en alto: ahí se revisa el carrusel en el lugar del mini gráfico.
- Cada proyecto nuevo escribe sus desarrollos además de su evidencia, en los dos idiomas; el build falla si faltan.
- El inicio ya no enlaza cada artículo desde su capacidad: los enlaza la sección de artículos.
- `pruebaCifra` y `pruebaTexto` se siguen usando en el caso y en la página de la capacidad.
