# ADR 0025: una sola forma de página de proyecto

- Estado: aceptada
- Fecha: 2026-12-27
- Reemplaza la plantilla de casos del [ADR 0022](0022-casos-por-tipo-de-proyecto.md); sus cifras con evidencia y el video
  propio se mantienen

## Contexto

Las páginas de los reportes, la de Analítica ITSM y la del asistente tenían estructuras distintas, y las dos últimas
abrían con el detalle de ingeniería. Quien evalúa un proyecto quiere saber qué problema resuelve, qué se hizo y qué se
logró; el detalle técnico está en el repo.

## Decisión

- **La misma forma para los siete proyectos:** portada con la pregunta y su respuesta, el reporte en vivo o el video,
  sus cifras, el problema, tres puntos, qué se hizo, las buenas prácticas donde el proyecto está en versión final y el
  cierre con el contacto y el proyecto siguiente.
- **Componentes compartidos** (`PortadaProyecto`, `CifrasProyecto`, `BloquesProyecto`, `CierreProyecto`) entre las
  fichas de reportes y los casos; cada proyecto aporta solo sus datos y textos.
- **Las páginas de capacidad enlazan a las buenas prácticas** del proyecto, que reemplazan al recorrido capacidad por
  capacidad dentro del caso.
- **En celular, el reporte en vivo se presenta con dos zonas ampliadas de su captura** y un botón que abre Power BI. Las
  zonas se declaran en píxeles (`comun.recortes`) sobre la misma imagen: no hay archivos aparte que actualizar.

## Alternativas

| Alternativa                             | Por qué no                                                                 |
| --------------------------------------- | -------------------------------------------------------------------------- |
| Mantener una plantilla larga para casos | El primer pantallazo seguía hablando de la arquitectura y no del resultado |
| La captura completa en celular          | A 390 px de ancho no se lee ninguna cifra                                  |
| Recortes como imágenes aparte           | Habría que rehacerlos a mano cada vez que cambia la captura                |

## Consecuencias

- Un proyecto nuevo declara sus textos y, si tiene reporte, sus dos recortes; el build falla si faltan.
- Al cambiar una captura hay que revisar que sus recortes sigan cayendo en la zona que muestran.
