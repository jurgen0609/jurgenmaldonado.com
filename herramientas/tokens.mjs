// Propósito : genera src/styles/tokens.css desde diseno/tokens.json (DTCG), con el modo oscuro de entrada, el claro
//             por light-dark() y el bloque de movimiento reducido; con --comprobar solo compara.
// Entradas  : diseno/tokens.json; el argumento opcional --comprobar.
// Salidas   : src/styles/tokens.css, o con --comprobar un mensaje y código 1 si el archivo no coincide con los tokens.
// Ejecución : npm run tokens (escribe) o npm run tokens:comprobar (solo lee); se puede repetir.

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const RUTA_TOKENS = path.join(RAIZ, "diseno", "tokens.json");
export const RUTA_CSS = path.join(RAIZ, "src", "styles", "tokens.css");
const EXTENSION_MODOS = "com.jurgenmaldonado.modos";
const EXTENSION_CSS = "com.jurgenmaldonado.css";
const EXTENSION_REDUCIDO = "com.jurgenmaldonado.movimientoReducido";
const ARGUMENTO_COMPROBAR = "--comprobar";
const CABECERA = "/* Generado por herramientas/tokens.mjs desde diseno/tokens.json: no se edita a mano. */";

/**
 * Recorre los grupos del archivo DTCG y devuelve cada token con su nombre CSS y su tipo heredado.
 * @param {object} grupo - un grupo del archivo, o el archivo entero.
 * @param {string[]} ruta - los nombres de los grupos que lo contienen.
 * @param {string | undefined} tipoHeredado - el $type del grupo padre.
 * @returns {{ nombre: string, token: object, tipo: string }[]} los tokens en el orden del archivo.
 */
export function listarTokens(grupo, ruta = [], tipoHeredado = undefined) {
  const tipo = grupo.$type ?? tipoHeredado;
  if ("$value" in grupo) {
    return [{ nombre: ruta.join("-"), token: grupo, tipo }];
  }
  return Object.entries(grupo)
    .filter(([clave]) => !clave.startsWith("$"))
    .flatMap(([clave, hijo]) => listarTokens(hijo, [...ruta, clave], tipo));
}

/**
 * Convierte un valor DTCG a texto CSS según su tipo.
 * @param {unknown} valor - el $value o el valor de un modo.
 * @param {string} tipo - el $type del token.
 * @returns {string} el valor listo para una propiedad personalizada.
 * @throws {Error} si el tipo o la forma del valor no se reconocen.
 */
export function valorCss(valor, tipo) {
  if (typeof valor === "string") {
    return valor;
  }
  if (tipo === "fontFamily" && Array.isArray(valor)) {
    return valor.map((familia) => (familia.includes(" ") ? `"${familia}"` : familia)).join(", ");
  }
  if (tipo === "cubicBezier" && Array.isArray(valor)) {
    return `cubic-bezier(${valor.join(", ")})`;
  }
  if ((tipo === "dimension" || tipo === "duration") && valor && typeof valor === "object") {
    return `${valor.value}${valor.unit}`;
  }
  throw new Error(`Valor inválido para el tipo ${tipo}: ${JSON.stringify(valor)}`);
}

/**
 * Devuelve la declaración CSS de un token: light-dark() si tiene modo claro, el CSS propio si lo declara.
 * @param {{ token: object, tipo: string }} entrada - el token y su tipo.
 * @returns {string} el valor de la propiedad.
 */
function declararValor({ token, tipo }) {
  const extensiones = token.$extensions ?? {};
  if (extensiones[EXTENSION_CSS]) {
    return extensiones[EXTENSION_CSS];
  }
  const oscuro = valorCss(token.$value, tipo);
  const claro = extensiones[EXTENSION_MODOS]?.claro;
  return claro ? `light-dark(${valorCss(claro, tipo)}, ${oscuro})` : oscuro;
}

/**
 * Arma el contenido completo de tokens.css, con el formato que Prettier acepta.
 * @param {object} tokens - el archivo DTCG ya leído.
 * @returns {string} el CSS, terminado en salto de línea.
 */
export function generarCss(tokens) {
  const entradas = listarTokens(tokens);
  const declaraciones = entradas.map((entrada) => `  --${entrada.nombre}: ${declararValor(entrada)};`);
  const reducidas = entradas
    .filter(({ token }) => token.$extensions?.[EXTENSION_REDUCIDO])
    .map(({ nombre, token }) => `    --${nombre}: ${token.$extensions[EXTENSION_REDUCIDO]};`);
  return [
    CABECERA,
    "",
    ":root {",
    "  color-scheme: dark;",
    ...declaraciones,
    "}",
    "",
    ':root[data-modo="claro"] {',
    "  color-scheme: light;",
    "}",
    "",
    "@media (prefers-reduced-motion: reduce) {",
    "  :root {",
    ...reducidas,
    "  }",
    "}",
    "",
  ].join("\n");
}

/**
 * Lee los tokens y escribe tokens.css, o con comprobar solo dice si el archivo versionado coincide.
 * @param {boolean} esComprobacion - si es true no escribe nada.
 * @returns {boolean} true si el archivo quedó (o ya estaba) igual a lo que generan los tokens.
 */
export function sincronizarTokens(esComprobacion) {
  const esperado = generarCss(JSON.parse(readFileSync(RUTA_TOKENS, "utf8")));
  if (!esComprobacion) {
    writeFileSync(RUTA_CSS, esperado, "utf8");
    return true;
  }
  const actual = readFileSync(RUTA_CSS, "utf8").replace(/\r\n/g, "\n");
  return actual === esperado;
}

function main() {
  const esComprobacion = process.argv.includes(ARGUMENTO_COMPROBAR);
  try {
    const estaSincronizado = sincronizarTokens(esComprobacion);
    if (!estaSincronizado) {
      console.error("tokens.css no coincide con diseno/tokens.json: correr npm run tokens");
      process.exitCode = 1;
      return;
    }
    console.log(esComprobacion ? "tokens.css coincide con diseno/tokens.json" : "Generado src/styles/tokens.css");
  } catch (error) {
    console.error(`No se pudo generar tokens.css: ${error.message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  main();
}
