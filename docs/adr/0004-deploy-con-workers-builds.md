# ADR 0004: deploy con Workers Builds y main protegida

- Estado: aceptada
- Fecha: 2026-12-04
- Tramo: S1, esqueleto del sitio

## Contexto

Lo que entra a `main` se publica. La compuerta tiene que estar antes del merge, y el deploy no debería
necesitar un token de Cloudflare guardado en GitHub.

## Decisión

- **Workers Builds** (integración Git de Cloudflare) construye y publica desde el repo, con la app de
  GitHub de Cloudflare: build `npm run build` y deploy `npx wrangler deploy` en `main`.
- **Vista previa por rama:** en una rama que no es `main`, el build publica una vista previa con su URL
  (`npx wrangler preview`, el comando por defecto) y Cloudflare la comenta en el pull request. El comando
  exige el bloque `previews` en `wrangler.jsonc`; va vacío porque el sitio no tiene variables ni bindings.
- **main protegida** por un ruleset sin bypass, versionado en
  [`docs/github/ruleset-main.json`](../github/ruleset-main.json): todo cambio entra por pull request, con
  los checks `calidad`, `lighthouse` y `secretos` del CI en verde y la rama al día; sin force push ni
  borrado. Se aplica con `gh api --method POST repos/<repo>/rulesets --input docs/github/ruleset-main.json`.

## Alternativas

| Alternativa                               | Por qué no                                                                                      |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------- |
| GitHub Actions con `wrangler deploy`      | Pide un token de Cloudflare como secreto en GitHub; con Workers Builds no hay token que filtrar |
| Deploy manual con `wrangler`              | Depende de una máquina y salta la compuerta                                                     |
| Protección clásica de rama desde el panel | No queda versionada; el ruleset se lee y se reaplica desde el repo                              |

## Consecuencias

- La compuerta es GitHub: sin CI en verde no hay merge, y sin merge no hay deploy a producción.
- La vista previa de una rama se publica aunque su CI falle: sirve para revisar, no para publicar.
- Las URL de vista previa son públicas en `workers.dev` (con `X-Robots-Tag: noindex`) y Cloudflare las
  publica en el pull request. No se suben ramas con contenido que no pueda ser público; si hiciera falta,
  se protegen con Cloudflare Access. Por lo mismo, el subdominio `workers.dev` de la cuenta es neutro, sin
  datos personales.
