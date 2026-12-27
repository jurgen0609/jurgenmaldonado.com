# Decisiones de arquitectura

Una decisión por archivo, con su contexto, la alternativa descartada y sus consecuencias.

| ADR                                                       | Decisión                                                                                      | Estado               |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------- |
| [0001](0001-hosting-en-workers-static-assets.md)          | Hosting en Cloudflare Workers con static assets                                               | código en 0023       |
| [0002](0002-astro-como-generador.md)                      | Astro como generador, con salida estática                                                     | aceptada             |
| [0003](0003-idiomas-por-ruta.md)                          | Idiomas por ruta: inglés en la raíz y español en /es/                                         | reemplazada por 0016 |
| [0004](0004-deploy-con-workers-builds.md)                 | Deploy con Workers Builds y main protegida                                                    | aceptada             |
| [0005](0005-cabeceras-de-seguridad-y-csp.md)              | Cabeceras de seguridad y CSP por hashes, generadas del build                                  | aceptada             |
| [0006](0006-identidad-visual-y-movimiento.md)             | Identidad visual y movimiento: sistema B                                                      | paleta en 0017       |
| [0007](0007-cifras-de-p1-con-evidencia.md)                | Cifras de P1 con evidencia, desde un commit fijado                                            | aceptada             |
| [0008](0008-demo-del-reporte-al-clic.md)                  | Demo del reporte de P1 al clic, en el marco de su captura                                     | aceptada             |
| [0009](0009-coleccion-de-proyectos-y-rutas.md)            | Colección de proyectos y rutas por idioma                                                     | aceptada             |
| [0010](0010-inicio-por-capacidades.md)                    | El inicio por capacidades, con la evidencia en cada proyecto                                  | tarjeta en 0018      |
| [0011](0011-cv-publico-desde-una-fuente.md)               | El CV público desde una sola fuente, con el PDF atado a ella                                  | punto 1 en 0019      |
| [0012](0012-articulos-con-paridad-cifras-y-fragmentos.md) | Artículos en Markdown con paridad probada, cifras por marcador y fragmentos iguales a P1      | tarjeta en 0018      |
| [0013](0013-paginas-por-capacidad.md)                     | Una página por capacidad con dos fuentes, desde una vista única                               | aceptada             |
| [0014](0014-descubrimiento-y-paginas-de-error.md)         | Descubrimiento: 404 por idioma, sitemap, robots, tarjetas para redes y la persona             | aceptada             |
| [0015](0015-dominio-www-y-analitica.md)                   | El apex como Custom Domain, www con 301, workers.dev sin indexar y Web Analytics automático   | aceptada             |
| [0016](0016-espanol-en-la-raiz.md)                        | Español en la raíz, inglés en /en/ con 301 desde las URL viejas y términos técnicos en inglés | aceptada             |
| [0017](0017-sistema-c.md)                                 | Sistema C: base azul marino y acento azul, el principal del reporte de P1                     | aceptada             |
| [0018](0018-capacidades-por-proyecto.md)                  | La tarjeta de capacidad lista los desarrollos por proyecto                                    | aceptada             |
| [0019](0019-cv-copiado-de-la-fuente-oficial.md)           | El CV se copia de la fuente oficial, con comprobación local                                   | aceptada             |
| [0020](0020-reportes-de-la-vitrina-con-evidencia.md)      | Reportes de la vitrina con evidencia por copia fijada                                         | aceptada             |
| [0021](0021-un-solo-formato-de-cifras.md)                 | Un solo formato de cifras en los dos idiomas                                                  | aceptada             |
| [0022](0022-casos-por-tipo-de-proyecto.md)                | Casos por tipo de proyecto: bloques opcionales y cifras por proyecto                          | aceptada             |
| [0023](0023-worker-para-video-por-rangos.md)              | Un Worker entrega el video por rangos                                                         | aceptada             |
| [0024](0024-una-sola-vitrina-de-proyectos.md)             | Una sola vitrina de proyectos                                                                 | aceptada             |
| [0025](0025-una-sola-forma-de-pagina-de-proyecto.md)      | Una sola forma de página de proyecto                                                          | aceptada             |
