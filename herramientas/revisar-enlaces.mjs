// Propósito : revisa con lychee los enlaces de las páginas de dist/: los internos contra la carpeta y las URL
//             del dominio propio (canónica y hreflang) remapeadas a ella.
// Entradas  : dist/ ya construido, lychee en el PATH, lychee.toml y el site de astro.config.mjs.
// Salidas   : el reporte de lychee en la consola y su código de salida: 0 sin enlaces rotos.
// Ejecución : node herramientas/revisar-enlaces.mjs, desde la raíz del repo; solo lee, se puede repetir.

import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import configuracion from "../astro.config.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CARPETA_BUILD = path.join(RAIZ, "dist");

/**
 * Arma los argumentos de lychee con el remapeo del dominio propio a la carpeta de build.
 * @param {string} carpeta - la carpeta de build, absoluta.
 * @param {string} sitio - la URL del sitio declarada en la configuración de Astro.
 * @returns {string[]} los argumentos para lychee.
 */
export function armarArgumentos(carpeta, sitio) {
  const dominio = new URL("/", sitio).href.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  const urlCarpeta = pathToFileURL(`${carpeta}${path.sep}`).href;
  return [
    "--config",
    "lychee.toml",
    "--root-dir",
    carpeta,
    "--remap",
    `^${dominio}(.*)$ ${urlCarpeta}$1`,
    "dist/**/*.html",
  ];
}

function main() {
  const salida = spawnSync("lychee", armarArgumentos(CARPETA_BUILD, configuracion.site), {
    cwd: RAIZ,
    stdio: "inherit",
  });
  if (salida.error) {
    console.error(`No se pudo ejecutar lychee: ${salida.error.message}`);
    process.exitCode = 1;
    return;
  }
  process.exitCode = salida.status ?? 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
