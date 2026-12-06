# ADR 0003: idiomas por ruta, inglés en la raíz y español en /es/

- Estado: reemplazada por [ADR 0016](0016-espanol-en-la-raiz.md)
- Fecha: 2026-12-04
- Tramo: S1, esqueleto del sitio

## Contexto

El sitio se lee en inglés y en español. El inglés es el idioma principal, como en los README públicos
del portafolio. Cada idioma tiene que poder indexarse y compartirse con su propia URL.

## Decisión

- **i18n por rutas de Astro:** `locales: ["en", "es"]`, `defaultLocale: "en"` y
  `prefixDefaultLocale: false`. El inglés vive en `/` y el español en `/es/`.
- Cada página declara su `lang`, su URL canónica y los `hreflang` de los dos idiomas más `x-default`
  (al inglés).
- Los textos de interfaz viven en `src/i18n/textos.mjs`, con las mismas claves en los dos idiomas. El
  selector de idioma lleva a la misma página en el otro idioma.

## Alternativas

| Alternativa                          | Por qué no                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------------- |
| Selector que traduce en el navegador | Una sola URL para dos idiomas: el buscador indexa uno y no se puede compartir el otro |
| Subdominios (`es.`)                  | Un registro DNS y una configuración más por idioma, sin beneficio para dos idiomas    |
| Prefijo en los dos idiomas (`/en/`)  | La raíz quedaría como redirección; el idioma principal merece la URL más corta        |

## Consecuencias

- lychee revisa la canónica y los `hreflang` contra `dist/`, remapeando el dominio a la carpeta: un
  `hreflang` a una página que no existe hace fallar el CI.
- En S2 una prueba de paridad exige que cada ruta en un idioma tenga su par en el otro.
