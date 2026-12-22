# ADR 0019: el CV se copia de la fuente oficial

- Estado: aceptada
- Fecha: 2026-12-08
- Reemplaza: el punto «Una fuente pública derivada» del ADR 0011

## Contexto

El ADR 0011 dejó `src/content/cv.json` como una versión pública escrita a mano a partir del CV privado. El repo
privado ahora produce su propia versión publicable (`publico/cv.json`), ya filtrada. Mantener dos redacciones
significa dos textos que se separan sin que nada avise.

## Decisión

- `herramientas/copiar-cv.mjs` genera `src/content/cv.json` desde `publico/cv.json`. El resultado se versiona y se
  revisa en el PR, como antes.
- La fuente manda en título, ubicación, resumen, habilidades, experiencia, docencia, educación y certificaciones.
- El sitio conserva lo que es de la página: `pagina`, `etiquetas`, `sobreMi` y, de cada certificación, la
  `verificacion` y el nombre traducido (`nombreEn`), unidos por `id`. La versión en inglés muestra la traducción y el
  nombre oficial entre paréntesis.
- El contacto de la fuente no se copia. Se compara con el correo, los perfiles y el dominio que publica el sitio, y
  la copia falla si difieren.
- La capa «CV público» del gate local corre `copiar-cv:comprobar` si la fuente existe. El CI público no ve el repo
  privado, igual que con la lista negra.

Los demás puntos del ADR 0011 siguen vigentes.

## Alternativas

| Alternativa                      | Por qué no                                                             |
| -------------------------------- | ---------------------------------------------------------------------- |
| Leer el repo privado en el build | El build público dependería de un repo privado                         |
| Submódulo del repo privado       | Expone su ruta y su historia, y Workers Builds no tiene acceso         |
| Copiar a mano                    | Es lo que había: el desfase no se detecta y el contacto se puede colar |

## Consecuencias

- Un cambio de CV se hace en el repo privado; en el sitio van `npm run copiar-cv` y `npm run cv-pdf`.
- Un campo nuevo en la fuente rompe el build por el esquema estricto de la colección, hasta declararlo.
