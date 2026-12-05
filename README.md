# jurgenmaldonado.com

Personal site of Jurgen Maldonado, BI and Analytics Engineer: a static, bilingual site (English at `/`,
Spanish at `/es/`) built with Astro and served by Cloudflare Workers.

> **Resumen en español:** sitio personal estático y bilingüe (inglés en `/`, español en `/es/`), hecho
> con Astro y servido por Cloudflare Workers. Cada cambio entra por pull request con el CI en verde, y
> Cloudflare publica lo que llega a `main`. Las decisiones están en [`docs/adr/`](docs/adr/README.md).

## How it works

```mermaid
flowchart LR
  rama[Branch] --> pr[Pull request]
  pr --> ci[CI: check, lint, tokens, contrast, tests, build, HTML, links, Lighthouse, gitleaks]
  pr --> preview[Workers Builds: branch preview URL]
  ci -->|green| main[main, protected]
  main --> deploy[Workers Builds: production deploy]
```

- **Stack:** Astro 7 (static output), Node 26 (pinned in `.nvmrc`), Cloudflare Workers static assets.
- **Design system:** design tokens in [`diseno/tokens.json`](diseno/tokens.json) (DTCG), generated into CSS
  with dark and light modes, self-hosted fonts and WCAG 2.2 contrast checked in CI. Guide:
  [`docs/marca.md`](docs/marca.md).
- **Quality gates (CI):** `astro check`, ESLint and Prettier, design tokens in sync, contrast of 38 color
  pairs, unit tests, two builds with the same sha256 fingerprint
  of `dist/`, html-validate, lychee (internal links, canonical and `hreflang` checked against `dist/`),
  Lighthouse CI (90+ in all four categories, mobile) and gitleaks over the full history.
- **Branch protection:** a ruleset with no bypass ([`docs/github/ruleset-main.json`](docs/github/ruleset-main.json)).
- **Supply chain:** actions pinned by commit SHA, binaries checked by sha256, dependencies installed with
  `npm install --before=<today minus 14 days>` and locked.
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

| Script                     | What it does                                               |
| -------------------------- | ---------------------------------------------------------- |
| `npm run check`            | `astro check`                                              |
| `npm run lint`             | ESLint and `prettier --check`                              |
| `npm run tokens`           | generate `src/styles/tokens.css` from `diseno/tokens.json` |
| `npm run tokens:comprobar` | check that `tokens.css` matches the tokens                 |
| `npm run contraste`        | WCAG 2.2 contrast of the color pairs, dark and light       |
| `npm test`                 | unit tests of the design system tools                      |
| `npm run build`            | static build into `dist/`                                  |
| `npm run validar-html`     | html-validate over `dist/`                                 |
| `npm run enlaces`          | lychee over `dist/`                                        |
| `npm run huella`           | sha256 fingerprint of `dist/`                              |
| `npm run lighthouse`       | Lighthouse CI over `dist/`                                 |

## License

The site code is under the [MIT license](LICENSE). The content (texts, images and brand) is not: all
rights reserved.
