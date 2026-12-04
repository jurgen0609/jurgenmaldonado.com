# ADR 0002: Astro como generador, con salida estática

- Estado: aceptada
- Fecha: 2026-12-04
- Tramo: S1, esqueleto del sitio

## Contexto

El sitio tiene dos idiomas, un caso de proyecto y un compendio de artículos que crece con el tiempo.
Cada pieza nueva tiene que costar un archivo por idioma, no una página copiada a mano. La meta de
Lighthouse es 90 o más en las cuatro categorías, también en móvil, con animación activa.

## Decisión

- **Astro 7, salida estática** (`output: "static"`). Astro manda 0 kB de JS por defecto y trae i18n
  por rutas y colecciones de contenido con esquema.
- **JavaScript con JSDoc**, sin sintaxis de TypeScript: ESLint lee el frontmatter de los `.astro` como
  JavaScript, y `astro check` valida los tipos que se infieren.
- **Node fijado en `.nvmrc`** (26.13.1, LTS activa) para el CI, el build de Cloudflare y el desarrollo
  local. Las dependencias se instalan con `npm install --before=<hoy menos 14 días>`: toda versión,
  también las transitivas, tiene 2 semanas o más publicada. El lockfile lo fija.
- **Compuertas:** `astro check`, ESLint y Prettier con los plugins de Astro, html-validate, lychee,
  Lighthouse CI y gitleaks, en el CI y en el gate local (`npm run gate`).

## Alternativas

| Alternativa                  | Por qué no                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| Next.js                      | Buena parte de lo que ofrece pide runtime; para un sitio estático suma JS sin beneficio      |
| HTML escrito a mano          | Cada idioma y cada pieza nueva se copiaría; sin esquema, un campo faltante no frena el build |
| TypeScript en el frontmatter | Pide el parser de TypeScript en ESLint; se revisa si el sitio suma lógica tipada             |

## Consecuencias

- Dos builds seguidos dan la misma salida: el gate y el CI comparan la huella sha256 de `dist/`
  (`herramientas/huella-dist.mjs`).
- Una actualización de dependencias repite el `--before` con la fecha del día y pasa por el gate.
