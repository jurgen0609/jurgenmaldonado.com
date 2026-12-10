# ADR 0022: casos por tipo de proyecto, con bloques opcionales y cifras por proyecto

- Estado: aceptada
- Fecha: 2026-12-10
- Extiende el [ADR 0007](0007-cifras-de-p1-con-evidencia.md), el [ADR 0009](0009-coleccion-de-proyectos-y-rutas.md) y el
  [ADR 0021](0021-un-solo-formato-de-cifras.md)

## Contexto

La página de un caso se armó para un proyecto de BI: hallazgos con barras, la captura de una página del reporte, la
demo en vivo y las cifras de `p1.json`. El proyecto 3 es un agente de IA: no tiene reporte propio ni hallazgos. Lo que
hay que mostrar es cuánto acierta, cuánto cuesta, quién pone cada línea de una respuesta y cómo se ve en uso.

## Decisión

- **Una sola plantilla con bloques opcionales.** Un caso declara en sus datos comunes los bloques que tiene
  (`hallazgos`, `reporte`, `evaluacion`, `respuesta`, `video`) y en cada idioma sus textos. El esquema rechaza un bloque
  sin textos, textos sin bloque y un caso sin hallazgos ni evaluación (`problemasDelCaso`, en `src/i18n/caso.mjs`).
- **Cada proyecto tiene sus cifras con evidencia.** `herramientas/datos-p3.mjs` lee el README de P3 en un commit fijo y
  escribe `src/datos/p3.json` con cada cifra, su cita y sus decimales: `0.00060` se publica así, sin redondear. El mismo
  generador copia el póster y el video, con su sha256. Los ids de P3 empiezan con `p3` y no se repiten con los de P1.
- **Cada caso puede declarar su stack.** Sin declararlo, muestra las herramientas del inicio marcadas como usadas en
  P1. El stack del inicio no cambia.
- **La respuesta del agente se publica tal como la imprime la consola**, leída de la fuente, en español en los dos
  idiomas. Solo el enlace al reporte se abrevia en pantalla.
- **El video se sirve desde el sitio**, sin reproductor de terceros: `preload="none"`, póster propio y
  `media-src 'self'` en la CSP.
- **El gate lee los MP4.** La lista negra revisa sus metadatos y exige que el video sea una copia declarada en
  `p3.json`; la imagen no se puede leer y se revisa en el repo de origen, antes de publicarlo.

## Alternativas

| Alternativa                                  | Por qué no                                                                   |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| Una plantilla por tipo de proyecto           | Duplica encabezado, arquitectura, capacidades, stack y documentación         |
| Forzar el agente a la forma de un caso de BI | Pediría hallazgos y barras que el proyecto no tiene                          |
| Escribir las cifras de P3 a mano             | Rompe el ADR 0007: ninguna cifra publicada sin evidencia                     |
| Subir el video a YouTube o similar           | Suma un origen ajeno a la CSP y rastreo de terceros                          |
| Eximir `public/p3/` de la lista negra        | Dejaría pasar cualquier archivo nuevo en esa carpeta sin que nadie lo revise |

## Consecuencias

- Un proyecto nuevo de otro tipo suma sus bloques al esquema y a la plantilla.
- `evaluacion` y `respuesta` leen hoy `p3.json`; con un segundo proyecto de este tipo habrá que indicar su fuente.
- El video entra al repo y a cada clon: pesa 450 kB. Un video mucho más pesado pediría otro almacenamiento.
- `datos-p3:comprobar` necesita el clon de P3, así que corre en el gate local y no en el CI.
