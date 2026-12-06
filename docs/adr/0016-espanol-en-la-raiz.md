# ADR 0016: español en la raíz, inglés en /en/ y términos técnicos en inglés

- Estado: aceptada
- Fecha: 2026-12-06
- Tramo: S3d, idioma
- Reemplaza a: [ADR 0003](0003-idiomas-por-ruta.md)

## Contexto

Hasta S3c el inglés vivía en la raíz y el español en `/es/` (ADR 0003). Jurgen decidió que el español pasa a idioma
predeterminado y que el texto en español deja de traducir los términos técnicos: «dashboard» y no «tablero», «batch» y
no «lote». Un término técnico en inglés es el que se usa en el oficio y demuestra seniority; traducido, se lee como
un texto de otro rubro. Medido el 2026-12-06:

- El sitemap de `161c907` lista **28 URL**: 14 páginas por idioma, cada una con su par.
- El contenido y los componentes en español traducen unos 190 términos técnicos (conteo con `grep -i`, con formas
  parecidas como «lotes»): «lote» 117 veces, «cuarentena» 26, «tablero» 10, «marca de agua» 10.
- El dominio sirve desde el mismo día (ADR 0015) y no está dado de alta en Search Console: mover las rutas ahora no
  pierde posicionamiento, pero las URL ya circulan en LinkedIn y en CV enviados.

Hechos de la plataforma que pesan en la decisión, leídos en la documentación de `_redirects` de Workers static assets
(modificada el 2026-08-25):

- Una regla es `origen destino código`. Sin código la redirección es **302**: el 301 se escribe siempre.
- Admite un splat (`/es/*` a `/:splat`) y marcadores con nombre. El límite es de 2.000 reglas estáticas y 100
  dinámicas.
- **Las redirecciones se aplican antes que los assets**, exista o no un archivo en la ruta, y antes que `_headers`.
  Gana la primera regla que coincide, y las estáticas van antes que las dinámicas.
- La documentación no dice si se conserva la query de la URL de origen ni si `_headers` se suma a la respuesta 301.

## Decisión

- **i18n por rutas de Astro con el español por defecto:** `defaultLocale: "es"` y `prefixDefaultLocale: false`. El
  español vive en `/` y el inglés en `/en/`.
- **Cada idioma conserva los nombres de sus rutas.** El español pierde el prefijo (`/proyectos/`, `/articulos/`,
  `/capacidades/`, `/sobre-mi/`, `/como-trabajo/`, `/cv/`) y el inglés lo gana con sus nombres actuales
  (`/en/projects/`, `/en/writing/`, `/en/capabilities/`, `/en/about/`, `/en/how-i-work/`, `/en/cv/`). Los slugs no
  cambian (ADR 0009).
- **Las URL viejas redirigen con 301 desde `public/_redirects`:** `/es/*` a `/:splat`, y cada carpeta inglesa a su
  par bajo `/en/`, con y sin barra final. Las reglas estáticas van primero y cada una lleva el código 301 escrito.
- **Cuatro rutas cambian de idioma en el mismo lugar, sin redirección:** `/`, `/cv/`, `/cv/jurgen-maldonado-cv.pdf` y
  la 404 de la raíz pasan del inglés al español. Su versión en inglés queda en `/en/`, `/en/cv/`, el PDF bajo
  `/en/cv/` y `/en/404.html`; el selector de idioma y los `hreflang` llevan a ella.
- **Una prueba fija las 28 URL del sitemap de `161c907`** en una lista versionada y exige, para cada una, un 301 a su
  par nuevo o un 200 en español para `/` y `/cv/`. Corre contra `public/_redirects` y `dist/` en el gate y el CI, y
  por HTTP contra el deploy de prueba y el dominio.
- **`x-default`, canónicas, `hreflang` y sitemap pasan al español en la raíz.** El `@id` de la persona no cambia,
  porque ya cuelga de la raíz del dominio (ADR 0014).
- **Glosario de términos técnicos que se quedan en inglés** (`herramientas/glosario.json`), con una prueba en el
  gate y el CI que falla si el texto visible de una página en español usa una traducción prohibida, fuera del código.
  Quedan en inglés: dashboard (no tablero), data warehouse o warehouse (no almacén), batch (no lote), watermark (no
  marca de agua), quarantine (no cuarentena), data quality (no calidad de datos), data modeling o dimensional
  modeling (no modelado), quality gate (no compuerta de calidad), data engineering (no ingeniería de datos), semantic
  model (no modelo semántico), reporting (no reportería), lineage (no linaje) y orchestrator (no orquestador). Se
  quedan en español «ingesta» y «cifra de control».
- **Lo que depende del sentido no entra a la prueba** y se revisa a mano: «indicador» pasa a KPI cuando nombra un
  KPI, «esquema» a schema, «medida» a measure y «consulta» a query cuando son el término técnico («a medida que» se
  queda).
- **Los nombres de las páginas del reporte de P1 son nombres propios** y se citan como se llaman («la página Calidad
  de datos»): el glosario los declara y la prueba los descuenta en esa forma y dentro de un elemento con
  `translate="no"`.
- Los textos de interfaz siguen en `src/i18n/textos.mjs` con las mismas claves en los dos idiomas, y la prueba de
  paridad sigue exigiendo el par de cada ruta.

## Alternativas

| Alternativa                                    | Por qué no                                                                                   |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Detectar el idioma del navegador en la raíz    | Una URL sin idioma fijo: la caché y el buscador ven una sola versión y no se puede compartir |
| Prefijo en los dos idiomas (`/es/` y `/en/`)   | La raíz quedaría como redirección; el idioma principal merece la URL más corta               |
| Inglés en la raíz, solo con el glosario        | Contradice la decisión de Jurgen: el público principal lee en español                        |
| Renombrar las rutas inglesas al mover a `/en/` | Suma redirecciones y rompe enlaces sin ningún beneficio                                      |
| Redirecciones en un script de Worker           | Pide código en un Worker de solo assets (ADR 0001) para lo que `_redirects` resuelve         |
| Redirect Rules de la zona                      | Las vistas previas en `workers.dev` no las verían; `_redirects` viaja con el build           |
| Revisar las traducciones a ojo en cada PR      | Unas 190 ocurrencias hoy; una regla declarativa, como las de calidad de P1, no se olvida     |
| Editar el ADR 0003                             | Se pierde la historia de la decisión                                                         |

## Consecuencias

- De las 28 URL del sitemap, 26 responden 301 a su par y 2 (`/` y `/cv/`) cambian de idioma en el mismo lugar: un
  enlace en inglés a la raíz o al CV abre ahora en español, a un clic de su versión en inglés.
- Medido el 2026-12-06 en un deploy de prueba en una cuenta temporal, porque la vista previa del PR no aplica
  `_headers` ni la 404 (S3a): las 34 URL de la lista responden como se espera; el 301 conserva la query
  (`/about/?origen=prueba` va a `/en/about/?origen=prueba`) y lleva todas las cabeceras de `_headers`, CSP y HSTS
  incluidas, aunque la redirección se aplica antes que los assets. Una ruta inexistente recibe la 404 de su idioma:
  `/no-existe` la española y `/en/no-existe/x/` la inglesa, con las mismas cabeceras.
- Los ADR 0009 a 0015 citan las rutas de antes (`/es/proyectos/`, `/cv/` en inglés). No se editan: se leen con el
  mapa de este ADR.
- El README del sitio pasa a español principal con un resumen en inglés. El de P1 y el de perfil (S4) siguen la misma
  convención, cada uno en su repo.
- Los scripts de QA que recorren el sitio desde afuera del repo se ponen al día con las rutas nuevas.
- Un tercer idioma tendría su prefijo, como `/en/`, sin mover el español.
