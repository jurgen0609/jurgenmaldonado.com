# jurgenmaldonado.com

Personal site of Jurgen Maldonado, BI and Analytics Engineer: a static, bilingual site (English at `/`,
Spanish at `/es/`) built with Astro and served by Cloudflare Workers.

> **Resumen en español:** sitio personal estático y bilingüe (inglés en `/`, español en `/es/`), hecho
> con Astro y servido por Cloudflare Workers. Cada cambio entra por pull request con el CI en verde, y
> Cloudflare publica lo que llega a `main`. El inicio se ordena por capacidades, con la evidencia en el JSON de
> cada proyecto. Las cifras del proyecto 1 salen de su repo con evidencia, y la página se ve completa sin
> JavaScript. Las decisiones están en [`docs/adr/`](docs/adr/README.md).

## How it works

```mermaid
flowchart LR
  rama[Branch] --> pr[Pull request]
  pr --> ci[CI: check, lint, tokens, contrast, tests, build, HTML, built-site tests, links, Lighthouse, gitleaks]
  pr --> preview[Workers Builds: branch preview URL]
  ci -->|green| main[main, protected]
  main --> deploy[Workers Builds: production deploy]
```

- **Stack:** Astro 7 (static output), Node 26 (pinned in `.nvmrc`), Cloudflare Workers static assets.
- **Design system:** design tokens in [`diseno/tokens.json`](diseno/tokens.json) (DTCG), generated into CSS
  with dark and light modes, self-hosted fonts and WCAG 2.2 contrast checked in CI. Guide:
  [`docs/marca.md`](docs/marca.md).
- **Quality gates (CI):** `astro check`, ESLint and Prettier, design tokens in sync, contrast of 38 color
  pairs, unit tests (design system, content, capability evidence and project 1 figures against their evidence), two builds with the same sha256 fingerprint
  of `dist/`, html-validate, tests over the built site (content without JavaScript, one card per capability with evidence
  and no meters or stars, links to anchors that exist in the case, the architecture only in the case, data
  attribution, the case demo as a plain link, contact links in every footer, an English and Spanish pair for
  every page, and the JavaScript budget), lychee (internal links, canonical and `hreflang` checked against `dist/`),
  Lighthouse CI (90+ in all four categories, mobile) and gitleaks over the full history (one scoped exception, the public Power BI link, in
  [`.gitleaks.toml`](.gitleaks.toml)).
- **Branch protection:** a ruleset with no bypass ([`docs/github/ruleset-main.json`](docs/github/ruleset-main.json)).
- **Supply chain:** actions pinned by commit SHA, binaries checked by sha256, dependencies installed with
  `npm install --before=<today minus 14 days>` and locked.
- **Content:** the home page texts live in a content collection with a schema, in English and Spanish
  ([`src/content/inicio.json`](src/content/inicio.json)). The home is organized by capability
  ([ADR 0010](docs/adr/0010-inicio-por-capacidades.md)): a taxonomy in
  [`src/content/capacidades.json`](src/content/capacidades.json) and, in each project's JSON, its evidence per
  capability (what was built, the decision, the alternative ruled out and the proof, with its decision records and
  code). The home cards and the blocks of each case are built from that single source, and a capability without
  evidence is not shown. Each project is a JSON file in
  [`src/content/proyectos/`](src/content/proyectos/) that builds its case page at `/projects/<id>/` and
  `/es/proyectos/<id>/` ([ADR 0009](docs/adr/0009-coleccion-de-proyectos-y-rutas.md)); the live Power BI report
  loads only on click, in the frame of its screenshot ([ADR 0008](docs/adr/0008-demo-del-reporte-al-clic.md)). Every figure of project 1 comes from
  [`src/datos/p1.json`](src/datos/p1.json), generated from a pinned commit of
  [itsm-analytics-e2e](https://github.com/jurgen0609/itsm-analytics-e2e) with the line, path or count that
  proves it ([ADR 0007](docs/adr/0007-cifras-de-p1-con-evidencia.md)). The page is complete without JavaScript;
  motion is CSS plus three small modules, within 30 kB of compressed JavaScript per page.
- **DNS and mail:** [`docs/dns.md`](docs/dns.md).

## Development

```bash
fnm use            # or nvm use: Node from .nvmrc
npm ci
npm run dev        # http://localhost:4321
npm run gate       # local gate: CI checks plus the private code standard and blocklist
```

`npm run gate` needs a `.env` (see [`.env.example`](.env.example)), [lychee](https://lychee.cli.rs/) and
[gitleaks](https://github.com/gitleaks/gitleaks) on the `PATH`.

| Script                       | What it does                                                             |
| ---------------------------- | ------------------------------------------------------------------------ |
| `npm run check`              | `astro check`                                                            |
| `npm run lint`               | ESLint and `prettier --check`                                            |
| `npm run tokens`             | generate `src/styles/tokens.css` from `diseno/tokens.json`               |
| `npm run tokens:comprobar`   | check that `tokens.css` matches the tokens                               |
| `npm run contraste`          | WCAG 2.2 contrast of the color pairs, dark and light                     |
| `npm run datos-p1`           | generate `src/datos/p1.json` from the pinned commit of P1                |
| `npm run datos-p1:comprobar` | check that `p1.json` matches P1 (needs the P1 clone)                     |
| `npm test`                   | unit tests: design system, content and P1 figures                        |
| `npm run build`              | static build into `dist/`                                                |
| `npm run validar-html`       | html-validate over `dist/`                                               |
| `npm run prueba:dist`        | tests over `dist/`: content without JS, language pairs and the JS budget |
| `npm run enlaces`            | lychee over `dist/`                                                      |
| `npm run huella`             | sha256 fingerprint of `dist/`                                            |
| `npm run lighthouse`         | Lighthouse CI over `dist/`                                               |

## License

The site code is under the [MIT license](LICENSE). The content (texts, images and brand) is not: all
rights reserved. The project 1 screenshot and figures derive from the _Incident management process enriched
event log_ (Amaral, Fantinato and Peres, 2018, UCI Machine Learning Repository,
[doi:10.24432/C57S4H](https://doi.org/10.24432/C57S4H)), under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
