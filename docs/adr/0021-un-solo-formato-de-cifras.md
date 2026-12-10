# ADR 0021: un solo formato de cifras en los dos idiomas

- Estado: aceptada
- Fecha: 2026-12-09
- Extiende el [ADR 0007](0007-cifras-de-p1-con-evidencia.md) y el [ADR 0020](0020-reportes-de-la-vitrina-con-evidencia.md)

## Contexto

Las cifras de P1 salían con el formato de cada idioma: en español, con `es-ES` (`141.712`, `66,2` y `1901` sin
separador de miles). Las de la vitrina ya salían como `1,237.6` en los dos (ADR 0020), y la tarjeta de capacidad va a
mostrar las dos fuentes juntas. `es-ES` además no es la convención del Perú, y el mes de una fecha decía
«septiembre».

## Decisión

- **Un solo escritor de números**, `escribirNumero` en `src/i18n/formato.mjs`: coma de miles, punto decimal y el menos
  U+2212, igual en los dos idiomas. Lo usan las cifras de P1, las de la vitrina, las barras del caso y el conteo
  animado. M y K abrevian, y la unidad va después del número.
- **Los números salen en `en-US`.** Así el conteo, que formatea en el navegador, no depende de sus datos regionales.
- **El porcentaje conserva el sufijo de cada idioma:** ` %` en español y `%` en inglés.
- **Las fechas salen con la locale de cada idioma**, `es-PE` en español: «setiembre». `LOCALES_FECHA` es la misma para
  los artículos y el CV.
- **Las muestras de la evidencia no cambian:** `p1.json` guarda el número tal como está escrito en P1, que usa el
  formato español.

## Alternativas

| Alternativa                                 | Por qué no                                                                   |
| ------------------------------------------- | ---------------------------------------------------------------------------- |
| `es-PE` para los números en español         | Da lo mismo que `en-US` y ata el conteo del navegador a sus datos regionales |
| Mantener el formato de cada idioma          | Una misma tarjeta mostraría `141.712` junto a `1,237.6`                      |
| Escribir los separadores a mano, sin `Intl` | `Intl` ya agrupa y redondea                                                  |

## Consecuencias

- `prueba:dist` falla si una página en español muestra un número con punto de miles, con coma decimal o una cifra de P1
  de mil o más sin agrupar.
- La spec de P1 escribe `63,4` y el sitio, `63.4`: es el mismo número.
- **`npm run build` usa `astro build --force`.** Astro guarda el render de cada `.md` por su contenido y Workers Builds
  conserva esa caché entre builds: sin `--force`, un cambio de formato o de una cifra de `p1.json` publica los artículos
  con el valor anterior. El costo es renderizar todo el Markdown en cada build.
