// Propósito : genera src/content/cv.json desde el CV público oficial, conservando los textos propios del sitio y la
//             verificación y el nombre en inglés de cada certificación; con --comprobar solo compara (ADR 0019).
// Entradas  : la fuente en --fuente <ruta> o en ../../proyecto-cv-jurgen/publico/cv.json; src/content/cv.json; el
//             correo y los perfiles de src/i18n/textos.mjs y el dominio de astro.config.mjs.
// Salidas   : src/content/cv.json, o con --comprobar un mensaje y código 1 si no coincide con la fuente; código 1 si
//             el contacto de la fuente difiere del que publica el sitio.
// Ejecución : npm run copiar-cv (escribe) o npm run copiar-cv:comprobar (solo lee); se puede repetir.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { format, resolveConfig } from "prettier";

import { textoDeEnlace } from "../src/i18n/cv.mjs";
import { ENLACES, IDIOMAS } from "../src/i18n/textos.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const DESTINO = path.join(RAIZ, "src", "content", "cv.json");
export const FUENTE_POR_DEFECTO = path.resolve(RAIZ, "..", "..", "proyecto-cv-jurgen", "publico", "cv.json");
// Los textos de la página, que la fuente oficial no trae.
const TEXTOS_DEL_SITIO = ["pagina", "etiquetas", "sobreMi"];
// Los datos de una certificación que la fuente oficial no trae.
const DATOS_DE_CERTIFICACION = ["nombreEn", "verificacion"];

/**
 * Compara el contacto de la fuente con el que publica el sitio.
 * @param {Record<string, string>} contacto - comun.contacto de la fuente.
 * @param {{ correo: string, perfilLinkedin: string, perfilGithub: string, sitio: string }} enlaces - los del sitio.
 * @throws {Error} si falta un dato o difiere.
 */
function comprobarContacto(contacto, enlaces) {
  const esperado = {
    correo: enlaces.correo,
    linkedin: textoDeEnlace(enlaces.perfilLinkedin),
    github: textoDeEnlace(enlaces.perfilGithub),
    web: textoDeEnlace(enlaces.sitio),
  };
  const claves = new Set([...Object.keys(esperado), ...Object.keys(contacto ?? {})]);
  const distintas = [...claves].filter((clave) => contacto?.[clave] !== esperado[clave]);
  if (distintas.length > 0) {
    throw new Error(`Contacto inválido en la fuente: ${distintas.join(", ")} difiere del sitio`);
  }
}

/**
 * Une el CV oficial con lo que es propio del sitio.
 * @param {object} publico - el cv.json de la fuente oficial.
 * @param {object} actual - el cv.json del sitio.
 * @param {{ correo: string, perfilLinkedin: string, perfilGithub: string, sitio: string }} enlaces - los del sitio.
 * @returns {object} el cv.json que corresponde publicar, en el orden comun, en, es.
 * @throws {Error} si el contacto difiere o al sitio le falta un texto propio.
 */
export function unirCv(publico, actual, enlaces) {
  const { contacto, certificaciones, ...comun } = publico.comun;
  comprobarContacto(contacto, enlaces);
  const actuales = new Map(actual.comun.certificaciones.map((certificacion) => [certificacion.id, certificacion]));
  const unido = {
    comun: {
      ...comun,
      certificaciones: certificaciones.map((certificacion) => {
        const propia = actuales.get(certificacion.id) ?? {};
        const claves = DATOS_DE_CERTIFICACION.filter((clave) => propia[clave]);
        return { ...certificacion, ...Object.fromEntries(claves.map((clave) => [clave, propia[clave]])) };
      }),
    },
  };
  for (const idioma of [...IDIOMAS].sort()) {
    const faltantes = TEXTOS_DEL_SITIO.filter((clave) => !actual[idioma]?.[clave]);
    if (faltantes.length > 0) {
      throw new Error(`CV del sitio inválido en ${idioma}: falta ${faltantes.join(", ")}`);
    }
    const propios = Object.fromEntries(TEXTOS_DEL_SITIO.map((clave) => [clave, actual[idioma][clave]]));
    unido[idioma] = { ...publico[idioma], ...propios };
  }
  return unido;
}

/**
 * Genera el texto de cv.json con el formato de Prettier del repo.
 * @param {string} rutaFuente - el cv.json oficial.
 * @param {string} rutaDestino - el cv.json del sitio.
 * @param {{ correo: string, perfilLinkedin: string, perfilGithub: string, sitio: string }} enlaces - los del sitio.
 * @returns {Promise<string>} el contenido que debe tener el destino.
 */
async function generarTexto(rutaFuente, rutaDestino, enlaces) {
  const leer = (ruta) => JSON.parse(readFileSync(ruta, "utf8"));
  const unido = unirCv(leer(rutaFuente), leer(rutaDestino), enlaces);
  // Sin saltos de línea en la entrada, Prettier deja en una línea cada objeto que entra en el ancho.
  const opciones = await resolveConfig(DESTINO);
  return format(JSON.stringify(unido), { ...opciones, endOfLine: "lf", filepath: DESTINO });
}

/**
 * Escribe el cv.json del sitio desde la fuente, o comprueba que ya coincida.
 * @param {{ fuente: string, destino: string, enlaces: object, esComprobacion: boolean }} opciones - rutas y modo.
 * @returns {Promise<boolean>} false solo si, al comprobar, el destino difiere de la fuente.
 * @throws {Error} si no existe la fuente o el contacto difiere.
 */
export async function sincronizarCv({ fuente, destino, enlaces, esComprobacion }) {
  if (!existsSync(fuente)) {
    throw new Error(`No existe la fuente ${fuente}`);
  }
  const esperado = await generarTexto(fuente, destino, enlaces);
  if (esComprobacion) {
    return readFileSync(destino, "utf8").replaceAll("\r\n", "\n") === esperado;
  }
  writeFileSync(destino, esperado);
  return true;
}

async function main() {
  const argumentos = process.argv.slice(2);
  const posicion = argumentos.indexOf("--fuente");
  const esComprobacion = argumentos.includes("--comprobar");
  try {
    if (posicion >= 0 && !argumentos[posicion + 1]) {
      throw new Error("--fuente va seguido de una ruta");
    }
    const { default: configuracion } = await import("../astro.config.mjs");
    const coincide = await sincronizarCv({
      fuente: posicion >= 0 ? path.resolve(argumentos[posicion + 1]) : FUENTE_POR_DEFECTO,
      destino: DESTINO,
      enlaces: { ...ENLACES, sitio: configuracion.site },
      esComprobacion,
    });
    if (!coincide) {
      console.error("cv.json no coincide con el CV oficial: correr npm run copiar-cv y npm run cv-pdf");
      process.exitCode = 1;
      return;
    }
    console.log(esComprobacion ? "cv.json coincide con el CV oficial" : "Copiado el CV oficial a src/content/cv.json");
  } catch (error) {
    console.error(`No se pudo copiar el CV: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
