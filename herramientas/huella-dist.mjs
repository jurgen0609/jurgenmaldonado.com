// Propósito : calcula la huella sha256 de una carpeta de build, para comprobar que dos builds seguidos dan la
//             misma salida.
// Entradas  : la carpeta, como primer argumento; dist/ si no se pasa.
// Salidas   : la huella en hexadecimal en la consola; código 1 si la carpeta no existe o no tiene archivos.
// Ejecución : node herramientas/huella-dist.mjs [carpeta]; solo lee, se puede repetir.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CARPETA_POR_DEFECTO = "dist";

/**
 * Calcula la huella de una carpeta: sha256 de cada ruta relativa y su contenido, en orden alfabético.
 * La ruta se escribe con "/" para que la huella sea la misma en Windows y en Linux.
 * @param {string} carpeta - la carpeta de build.
 * @returns {string} la huella en hexadecimal.
 * @throws {Error} si la carpeta no existe o no tiene archivos.
 */
export function calcularHuella(carpeta) {
  if (!existsSync(carpeta)) {
    throw new Error(`No se pudo calcular la huella de ${carpeta}: la carpeta no existe`);
  }
  const rutasRelativas = readdirSync(carpeta, { recursive: true, withFileTypes: true })
    .filter((entrada) => entrada.isFile())
    .map((entrada) => path.relative(carpeta, path.join(entrada.parentPath, entrada.name)).split(path.sep).join("/"))
    .sort();
  if (rutasRelativas.length === 0) {
    throw new Error(`No se pudo calcular la huella de ${carpeta}: la carpeta no tiene archivos`);
  }
  const hash = createHash("sha256");
  for (const rutaRelativa of rutasRelativas) {
    hash.update(`${rutaRelativa}\0`);
    hash.update(readFileSync(path.join(carpeta, rutaRelativa)));
    hash.update("\0");
  }
  return hash.digest("hex");
}

function main() {
  const carpeta = process.argv[2] ?? CARPETA_POR_DEFECTO;
  try {
    console.log(calcularHuella(carpeta));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
