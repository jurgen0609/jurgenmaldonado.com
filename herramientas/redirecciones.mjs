// Propósito : lee las redirecciones de public/_redirects con las reglas de Workers static assets y, por línea de
//             comandos, comprueba por HTTP que un deploy redirija con 301 cada URL anterior al ADR 0016 a su par, o
//             la sirva en su idioma si no cambió de lugar.
// Entradas  : public/_redirects y herramientas/urls-anteriores.json; el argumento --base con el origen del deploy.
// Salidas   : las funciones leerReglas, resolverRuta y leerUrlsAnteriores; por línea de comandos, una línea por URL
//             y, al final, la query y las cabeceras que conserva el 301. Código 0 si todo coincide, 1 si no.
// Ejecución : node herramientas/redirecciones.mjs --base https://<host>; solo lee, se puede repetir.

import { readFileSync } from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(import.meta.dirname, "..");
export const RUTA_REDIRECCIONES = path.join(RAIZ, "public", "_redirects");
const RUTA_URLS_ANTERIORES = path.join(RAIZ, "herramientas", "urls-anteriores.json");
// Toda regla es permanente: sin código, Cloudflare responde 302 (ADR 0016).
export const CODIGO_PERMANENTE = 301;
const COMODIN = "*";
const MARCADOR_SPLAT = ":splat";
const ARGUMENTO_BASE = "--base";
// Una query de prueba, para saber si el 301 la conserva: la documentación de Cloudflare no lo dice.
const QUERY_DE_PRUEBA = "?origen=prueba";
// La cabecera que _headers pone en toda respuesta: dice si las cabeceras llegan también al 301.
const CABECERA_TESTIGO = "strict-transport-security";
const PATRON_IDIOMA = /<html lang="([a-z]+)"/;

/**
 * Lee las reglas de un _redirects: origen, destino y código, en el orden del archivo.
 * @param {string} texto - el contenido del archivo.
 * @returns {{ origen: string, destino: string, codigo: number, esSplat: boolean }[]} las reglas.
 * @throws {Error} si una línea no tiene los tres campos, no es 301, usa un marcador con nombre, tiene el comodín
 *   fuera del final o es estática después de una con splat.
 */
export function leerReglas(texto) {
  const reglas = [];
  texto.split(/\r?\n/).forEach((linea, indice) => {
    const limpia = linea.trim();
    if (limpia === "" || limpia.startsWith("#")) {
      return;
    }
    const ubicacion = `línea ${indice + 1}`;
    const campos = limpia.split(/\s+/);
    if (campos.length !== 3 || Number(campos[2]) !== CODIGO_PERMANENTE) {
      throw new Error(`Regla inválida en ${ubicacion}: ${limpia}`);
    }
    const [origen, destino] = campos;
    const esSplat = origen.includes(COMODIN);
    if (/:[A-Za-z]/.test(origen) || (esSplat && origen.indexOf(COMODIN) !== origen.length - 1)) {
      throw new Error(`Origen inválido en ${ubicacion}: ${origen}`);
    }
    if (!esSplat && reglas.some((regla) => regla.esSplat)) {
      throw new Error(`Regla estática inválida en ${ubicacion}: va después de una con splat`);
    }
    reglas.push({ origen, destino, codigo: CODIGO_PERMANENTE, esSplat });
  });
  return reglas;
}

/**
 * Resuelve una ruta contra las reglas: la primera que coincide gana, como en Cloudflare.
 * @param {{ origen: string, destino: string, codigo: number, esSplat: boolean }[]} reglas - las reglas leídas.
 * @param {string} ruta - la ruta pedida, sin query.
 * @returns {{ destino: string, codigo: number } | null} el destino y el código, o null si ninguna coincide.
 */
export function resolverRuta(reglas, ruta) {
  for (const regla of reglas) {
    if (!regla.esSplat && regla.origen === ruta) {
      return { destino: regla.destino, codigo: regla.codigo };
    }
    const prefijo = regla.origen.slice(0, -COMODIN.length);
    if (regla.esSplat && ruta.startsWith(prefijo)) {
      return { destino: regla.destino.replace(MARCADOR_SPLAT, ruta.slice(prefijo.length)), codigo: regla.codigo };
    }
  }
  return null;
}

/**
 * Lee la lista de las URL anteriores al ADR 0016, con su par nuevo y su idioma.
 * @returns {{ sitemap: { anterior: string, nueva: string, idioma: string }[],
 *   fueraDelSitemap: { anterior: string, nueva: string, idioma: string }[] }} las dos listas.
 */
export function leerUrlsAnteriores() {
  return JSON.parse(readFileSync(RUTA_URLS_ANTERIORES, "utf8"));
}

/**
 * Comprueba una URL anterior contra el deploy: un 301 a su par, o un 200 en su idioma si no cambió de lugar.
 * @param {string} base - el origen del deploy.
 * @param {{ anterior: string, nueva: string, idioma: string }} url - la URL anterior y lo esperado.
 * @returns {Promise<string | null>} el problema encontrado, o null si coincide.
 */
async function comprobarUrl(base, url) {
  const respuesta = await fetch(new URL(url.anterior, base), { redirect: "manual" });
  if (url.anterior !== url.nueva) {
    const destino = new URL(respuesta.headers.get("location") ?? "", base);
    const esperado = new URL(url.nueva, base);
    if (respuesta.status !== CODIGO_PERMANENTE || destino.href !== esperado.href) {
      return `${respuesta.status} a ${destino.pathname}, se esperaba ${CODIGO_PERMANENTE} a ${url.nueva}`;
    }
    return null;
  }
  if (respuesta.status !== 200) {
    return `${respuesta.status}, se esperaba 200`;
  }
  const esPagina = (respuesta.headers.get("content-type") ?? "").startsWith("text/html");
  const idioma = esPagina ? PATRON_IDIOMA.exec(await respuesta.text())?.[1] : url.idioma;
  return idioma === url.idioma ? null : `en ${idioma}, se esperaba ${url.idioma}`;
}

/**
 * Comprueba en el deploy todas las URL anteriores y reporta la query y las cabeceras del 301.
 * @param {string} base - el origen del deploy.
 * @returns {Promise<boolean>} true si todas coinciden.
 */
async function comprobarDeploy(base) {
  const { sitemap, fueraDelSitemap } = leerUrlsAnteriores();
  let esTodoIgual = true;
  for (const url of [...sitemap, ...fueraDelSitemap]) {
    const problema = await comprobarUrl(base, url);
    console.log(`${problema ? "FALLA" : "OK   "}  ${url.anterior}${problema ? `: ${problema}` : ""}`);
    esTodoIgual &&= problema === null;
  }
  const conQuery = sitemap.find((url) => url.anterior !== url.nueva);
  const respuesta = await fetch(new URL(`${conQuery.anterior}${QUERY_DE_PRUEBA}`, base), { redirect: "manual" });
  console.log(`Query en el 301: ${respuesta.headers.get("location")}`);
  console.log(`${CABECERA_TESTIGO} en el 301: ${respuesta.headers.get(CABECERA_TESTIGO) ?? "no llega"}`);
  console.log(`URL comprobadas: ${sitemap.length} del sitemap y ${fueraDelSitemap.length} fuera de él`);
  return esTodoIgual;
}

/**
 * Lee el origen del deploy de los argumentos y corre la comprobación.
 * @returns {Promise<void>} termina con el código de salida en process.exitCode.
 */
async function main() {
  const posicion = process.argv.indexOf(ARGUMENTO_BASE);
  const base = posicion === -1 ? undefined : process.argv[posicion + 1];
  if (!base || !URL.canParse(base)) {
    console.error(`Argumento inválido en ${ARGUMENTO_BASE}: ${base ?? "falta el origen del deploy"}`);
    process.exitCode = 1;
    return;
  }
  try {
    process.exitCode = (await comprobarDeploy(base)) ? 0 : 1;
  } catch (error) {
    console.error(`No se pudo comprobar ${base}: ${error.message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  await main();
}
