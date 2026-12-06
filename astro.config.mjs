// Propósito : configura el build estático del sitio, sus idiomas por ruta (ES en /, EN en /en/), las fuentes
//             alojadas en el propio sitio, el Markdown de los artículos (marcadores de cifras y resaltado del código) y
//             el ajuste de la salida para Cloudflare.
// Entradas  : los woff2 latinos de @fontsource-variable en node_modules; el plugin de marcadores y el tema de
//             src/markdown/; la integración de src/integraciones/; la leen astro build, check y dev.
// Salidas   : la configuración que Astro usa para generar dist/.

import { defineConfig, fontProviders } from "astro/config";

import { satteri } from "@astrojs/markdown-satteri";

import { salidaDelSitio } from "./src/integraciones/salida.mjs";
import { marcadoresDeP1 } from "./src/markdown/marcadores.mjs";
import { TEMA_CODIGO, TRANSFORMADOR_CLASES } from "./src/markdown/resaltado.mjs";

// Los paquetes de Fontsource no exportan sus woff2, por eso la ruta va desde la raíz y no como import.
const CARPETA_FUENTES = "./node_modules/@fontsource-variable";
// Subconjunto latino de Fontsource: cubre inglés y español sin bajar latin-ext.
const RANGO_LATINO = [
  "U+0000-00FF",
  "U+0131",
  "U+0152-0153",
  "U+02BB-02BC",
  "U+02C6",
  "U+02DA",
  "U+02DC",
  "U+0304",
  "U+0308",
  "U+0329",
  "U+2000-206F",
  "U+20AC",
  "U+2122",
  "U+2191",
  "U+2193",
  "U+2212",
  "U+2215",
  "U+FEFF",
  "U+FFFD",
];

/**
 * Declara una familia variable alojada, con su fallback ajustado para que el cambio de fuente no mueva el layout.
 * @param {string} nombre - el nombre de la familia, igual al de diseno/tokens.json.
 * @param {string} paquete - la carpeta del paquete de Fontsource.
 * @param {string} variableCss - la propiedad CSS que Astro publica para la familia.
 * @param {string} pesos - el rango de pesos del eje wght, como lo declara el paquete.
 * @param {string[]} fallbacks - las familias de respaldo, la primera genérica para el ajuste de métricas.
 * @returns {object} la entrada para fonts.
 */
function familiaAlojada(nombre, paquete, variableCss, pesos, fallbacks) {
  return {
    provider: fontProviders.local(),
    name: nombre,
    cssVariable: variableCss,
    fallbacks,
    optimizedFallbacks: true,
    display: "swap",
    unicodeRange: RANGO_LATINO,
    options: {
      variants: [
        {
          src: [`${CARPETA_FUENTES}/${paquete}/files/${paquete}-latin-wght-normal.woff2`],
          weight: pesos,
          style: "normal",
        },
      ],
    },
  };
}

export default defineConfig({
  site: "https://jurgenmaldonado.com",
  output: "static",
  build: { format: "directory" },
  // La 404 de cada idioma queda donde Cloudflare la busca (ADR 0014).
  integrations: [salidaDelSitio()],
  i18n: {
    locales: ["es", "en"],
    defaultLocale: "es",
    // El español, idioma principal, vive en la raíz sin prefijo; el inglés, en /en/ (ADR 0016).
    routing: { prefixDefaultLocale: false },
  },
  // Los artículos (ADR 0012): las cifras de P1 se resuelven en el build y el código se resalta con los tokens, sin JS.
  markdown: {
    processor: satteri({ mdastPlugins: [marcadoresDeP1] }),
    shikiConfig: { theme: TEMA_CODIGO, transformers: [TRANSFORMADOR_CLASES], wrap: false },
  },
  fonts: [
    familiaAlojada("Hanken Grotesk", "hanken-grotesk", "--fuente-alojada-texto", "100 900", ["sans-serif"]),
    familiaAlojada("JetBrains Mono", "jetbrains-mono", "--fuente-alojada-tecnica", "100 800", ["monospace"]),
  ],
});
