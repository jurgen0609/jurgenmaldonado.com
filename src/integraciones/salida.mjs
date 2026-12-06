// Propósito : ajusta la salida del build para Cloudflare Workers y los buscadores (ADR 0014): deja la 404 de cada
//             idioma como <idioma>/404.html, donde not_found_handling la busca, y escribe el sitemap con cada página
//             indexable y sus pares de idioma.
// Entradas  : la carpeta de salida que Astro pasa al gancho astro:build:done, con las páginas ya construidas.
// Salidas   : dist/en/404.html en lugar de dist/en/404/index.html; dist/sitemap.xml, una entrada por página con su
//             canónica y sus hreflang, ordenadas por URL.
// Ejecución : la corre astro build al terminar, desde astro.config.mjs; se puede repetir.

import { existsSync, readdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Astro solo nombra 404.html la de la raíz; las de las carpetas de idioma salen como una página más.
const IDIOMAS_CON_CARPETA = ["en"];
const NOMBRE_404 = "404";
const NOMBRE_SITEMAP = "sitemap.xml";
const PATRON_CANONICA = /<link rel="canonical" href="([^"]+)"/;
const PATRON_ALTERNA = /<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g;
const PATRON_NOINDEX = /<meta name="robots" content="noindex"/;

/**
 * Mueve la 404 de cada carpeta de idioma a <idioma>/404.html.
 * @param {string} carpetaSalida - la ruta de dist/.
 * @returns {string[]} las rutas que quedaron, relativas a dist/.
 * @throws {Error} si falta la 404 de un idioma.
 */
export function moverPaginasDeError(carpetaSalida) {
  return IDIOMAS_CON_CARPETA.map((idioma) => {
    const carpeta = path.join(carpetaSalida, idioma, NOMBRE_404);
    const origen = path.join(carpeta, "index.html");
    const destino = path.join(carpetaSalida, idioma, `${NOMBRE_404}.html`);
    if (!existsSync(origen)) {
      throw new Error(`No se pudo mover la 404 de ${idioma}: no existe ${origen}`);
    }
    renameSync(origen, destino);
    rmdirSync(carpeta);
    return path.relative(carpetaSalida, destino).split(path.sep).join("/");
  });
}

/**
 * Lee de una página lo que el sitemap publica de ella: su canónica y sus pares de idioma.
 * @param {string} html - el HTML de la página.
 * @param {string} archivo - la ruta de la página, para el mensaje de error.
 * @returns {{loc: string, alternas: string[][]} | null} la entrada, o null si la página pide no indexarse.
 * @throws {Error} si una página indexable no declara su canónica.
 */
export function entradaDeSitemap(html, archivo) {
  if (PATRON_NOINDEX.test(html)) {
    return null;
  }
  const canonica = html.match(PATRON_CANONICA);
  if (!canonica) {
    throw new Error(`No se pudo armar el sitemap: ${archivo} no tiene canónica ni noindex`);
  }
  const alternas = [...html.matchAll(PATRON_ALTERNA)].map(([, idioma, url]) => [idioma, url]);
  return { loc: canonica[1], alternas };
}

/**
 * Arma el XML del sitemap, con los hreflang de cada URL como xhtml:link y sin lastmod, para que el build sea
 * reproducible. Las URL ya vienen escapadas del atributo HTML, con las mismas entidades que XML.
 * @param {{loc: string, alternas: string[][]}[]} entradas - una por página indexable.
 * @returns {string} el sitemap.
 */
export function armarSitemap(entradas) {
  const urls = [...entradas]
    .sort((una, otra) => una.loc.localeCompare(otra.loc, "en"))
    .map(({ loc, alternas }) => {
      const enlaces = alternas.map(
        ([idioma, url]) => `    <xhtml:link rel="alternate" hreflang="${idioma}" href="${url}"/>`,
      );
      return ["  <url>", `    <loc>${loc}</loc>`, ...enlaces, "  </url>"].join("\n");
    });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

/**
 * Escribe dist/sitemap.xml con cada página HTML de la salida que se puede indexar.
 * @param {string} carpetaSalida - la ruta de dist/.
 * @returns {number} cuántas URL lleva el sitemap.
 * @throws {Error} si una página indexable no declara su canónica.
 */
export function escribirSitemap(carpetaSalida) {
  const entradas = readdirSync(carpetaSalida, { recursive: true })
    .filter((archivo) => archivo.endsWith(".html"))
    .map((archivo) => entradaDeSitemap(readFileSync(path.join(carpetaSalida, archivo), "utf8"), archivo))
    .filter((entrada) => entrada !== null);
  writeFileSync(path.join(carpetaSalida, NOMBRE_SITEMAP), armarSitemap(entradas));
  return entradas.length;
}

/**
 * Integración de Astro que ajusta la salida al terminar el build.
 * @returns {import("astro").AstroIntegration} la integración.
 */
export function salidaDelSitio() {
  return {
    name: "salida-del-sitio",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const carpetaSalida = fileURLToPath(dir);
        const movidas = moverPaginasDeError(carpetaSalida);
        logger.info(`Páginas 404 movidas: ${movidas.join(", ")}`);
        logger.info(`${NOMBRE_SITEMAP} con ${escribirSitemap(carpetaSalida)} URL`);
      },
    },
  };
}
