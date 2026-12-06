// Propósito : ajusta la salida del build para Cloudflare Workers (ADR 0014): deja la 404 de cada idioma como
//             <idioma>/404.html, donde not_found_handling la busca.
// Entradas  : la carpeta de salida que Astro pasa al gancho astro:build:done.
// Salidas   : dist/es/404.html en lugar de dist/es/404/index.html.
// Ejecución : la corre astro build al terminar, desde astro.config.mjs; se puede repetir.

import { existsSync, renameSync, rmdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Astro solo nombra 404.html la de la raíz; las de las carpetas de idioma salen como una página más.
const IDIOMAS_CON_CARPETA = ["es"];
const NOMBRE_404 = "404";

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
 * Integración de Astro que ajusta la salida al terminar el build.
 * @returns {import("astro").AstroIntegration} la integración.
 */
export function salidaDelSitio() {
  return {
    name: "salida-del-sitio",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const movidas = moverPaginasDeError(fileURLToPath(dir));
        logger.info(`Páginas 404 movidas: ${movidas.join(", ")}`);
      },
    },
  };
}
