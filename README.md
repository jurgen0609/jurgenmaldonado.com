# jurgenmaldonado.com

Sitio personal de Jurgen Maldonado, consultor senior de BI y datos: un sitio estático y bilingüe (español en `/`,
inglés en `/en/`), hecho con Astro y servido por Cloudflare Workers. El texto en español escribe en inglés los
términos técnicos (dashboard, batch, data warehouse), y una prueba del CI lo hace cumplir.

> **English summary:** a static, bilingual personal site (Spanish at `/`, English at `/en/`), built with Astro and served by
> Cloudflare Workers. Every figure is copied from a pinned commit of its project and tested against the line that backs it, and the
> pages are complete without JavaScript.

## Cómo funciona

```mermaid
flowchart LR
  rama[Rama] --> pr[Pull request]
  pr --> ci[CI: check, lint, tokens, contraste, pruebas, build, CV en PDF, HTML, pruebas sobre el sitio, enlaces, Lighthouse, gitleaks]
  pr --> preview[Workers Builds: URL de vista previa de la rama]
  ci -->|en verde| main[main, protegida]
  main --> deploy[Workers Builds: deploy a producción]
```

- **Stack:** Astro (salida estática), Node y Cloudflare Workers static assets.
- **Cada cifra tiene su prueba.** Las de los proyectos y reportes se copian de un commit fijado de su repo, y se comparan
  con la línea que las respalda ([ADR 0007](docs/adr/0007-cifras-de-p1-con-evidencia.md),
  [ADR 0020](docs/adr/0020-reportes-de-la-vitrina-con-evidencia.md)).
- **La evidencia ordena el contenido.** Una capacidad sin un proyecto que la demuestre no se muestra
  ([ADR 0010](docs/adr/0010-inicio-por-capacidades.md)).
- **El CI frena el cambio** si falla el estilo, el contraste WCAG 2.2, los enlaces, el par de idiomas de cada página o si Lighthouse
  baja de 90 en móvil.
- **Seguridad:** content security policy por hashes, dependencias bloqueadas y gitleaks sobre toda la historia
  ([ADR 0005](docs/adr/0005-cabeceras-de-seguridad-y-csp.md)).

Más detalle: [arquitectura](docs/arquitectura.md), [guía de marca](docs/marca.md) y [decisiones](docs/adr/README.md).

## Desarrollo

```bash
fnm use            # o nvm use: el Node de .nvmrc
npm ci
npm run dev        # http://localhost:4321
npm run gate       # gate local: las comprobaciones del CI más el estándar de código privado y la lista negra
```

`npm run gate` necesita un `.env` (ver [`.env.example`](.env.example)), [lychee](https://lychee.cli.rs/) y
[gitleaks](https://github.com/gitleaks/gitleaks) en el `PATH`. `npm run cv-pdf` y `npm run og` necesitan un
navegador Chromium, indicado en `NAVEGADOR_HEADLESS` del `.env`.

La lista completa de scripts está en [docs/arquitectura.md](docs/arquitectura.md#scripts).

## Licencia

El código del sitio está bajo la [licencia MIT](LICENSE). El contenido (textos, imágenes y marca) no: todos los
derechos reservados. La captura y las cifras del proyecto 1 derivan del _Incident management process enriched
event log_ (Amaral, Fantinato y Peres, 2018, UCI Machine Learning Repository,
[doi:10.24432/C57S4H](https://doi.org/10.24432/C57S4H)), bajo
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
