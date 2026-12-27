# ADR 0024: una sola vitrina de proyectos

- Estado: aceptada
- Fecha: 2026-12-27
- Reemplaza la sección «Reportes por área» del inicio del [ADR 0020](0020-reportes-de-la-vitrina-con-evidencia.md)

## Contexto

El inicio separaba los reportes por área, en un carrusel filtrable por nivel, de los proyectos de punta a punta. Para
quien visita el sitio son lo mismo: algo construido, con su resultado. La separación obligaba a recorrer dos listas y
dejaba la mitad del trabajo fuera de la vista.

## Decisión

- **Una sola sección «Proyectos»** en el inicio, con las siete soluciones al mismo nivel. Cada tarjeta lleva su color,
  el área, el origen de los datos, el hallazgo como título y su captura; la que no tiene captura muestra una pregunta y
  su respuesta. Los datos de cada tarjeta viven en el JSON de su proyecto o reporte.
- **Una sola familia de direcciones:** las fichas pasan de `/reportes/<id>/` a `/proyectos/<id>/`, con redirección
  permanente.
- El carrusel de la capacidad BI & Visualization no cambia.

## Alternativa descartada

Mantener las dos secciones y sumar un enlace entre ellas: no resuelve que el visitante tenga que entender una
clasificación interna.

## Consecuencias

El inicio es más largo y muestra siete capturas; las imágenes se cargan diferidas y en varios anchos. Las cifras de los
títulos siguen saliendo de `src/datos/`, así que no se escriben a mano.
