// Propósito : mide el contraste WCAG 2.2 de los pares de color del sistema en sus dos modos, oscuro y claro.
// Entradas  : diseno/tokens.json.
// Salidas   : una línea por par con la razón en cada modo y el mínimo; código 1 si alguna medida falla.
// Ejecución : npm run contraste; solo lee, se puede repetir.

import { readFileSync } from "node:fs";

import { RUTA_TOKENS } from "./tokens.mjs";

const EXTENSION_MODOS = "com.jurgenmaldonado.modos";
const MINIMO_TEXTO = 4.5;
// Controles, foco y marcas que hay que distinguir del fondo: WCAG 1.4.11 pide 3.
const MINIMO_NO_TEXTO = 3;
const TINTAS = ["tinta", "tinta-suave", "tinta-tenue"];
const FONDOS_DE_TEXTO = ["fondo", "superficie", "realce"];
const ESTADOS = ["pasa", "avisa", "frena"];
// El resaltado de los fragmentos de código de los artículos, sobre el fondo del bloque y el de la página.
const TINTAS_DE_CODIGO = ["codigo-clave", "codigo-cadena", "codigo-constante"];

export const PARES = [
  ...TINTAS.flatMap((tinta) => FONDOS_DE_TEXTO.map((fondo) => [tinta, fondo, MINIMO_TEXTO])),
  ["sobre-boton", "boton", MINIMO_TEXTO],
  // El acento marca el nombre, los rótulos de sección y los enlaces de acción: se lee como texto en los tres fondos.
  ...FONDOS_DE_TEXTO.map((fondo) => ["acento", fondo, MINIMO_TEXTO]),
  ...ESTADOS.flatMap((estado) => ["fondo", "superficie"].map((fondo) => [estado, fondo, MINIMO_TEXTO])),
  ["linea-control", "fondo", MINIMO_NO_TEXTO],
  ["linea-control", "superficie", MINIMO_NO_TEXTO],
  ["tinta", "contexto", MINIMO_NO_TEXTO],
  ...TINTAS_DE_CODIGO.flatMap((tinta) => ["realce", "superficie"].map((fondo) => [tinta, fondo, MINIMO_TEXTO])),
];

/**
 * Devuelve la luminancia relativa de un color #rrggbb.
 * @param {string} hexadecimal - el color.
 * @returns {number} la luminancia, de 0 a 1.
 */
export function luminancia(hexadecimal) {
  const canales = [1, 3, 5].map((inicio) => Number.parseInt(hexadecimal.slice(inicio, inicio + 2), 16) / 255);
  const lineales = canales.map((canal) => (canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lineales[0] + 0.7152 * lineales[1] + 0.0722 * lineales[2];
}

/**
 * Devuelve la razón de contraste entre dos colores.
 * @param {string} colorA - un color #rrggbb.
 * @param {string} colorB - el otro.
 * @returns {number} la razón, de 1 a 21.
 */
export function razonContraste(colorA, colorB) {
  const [alta, baja] = [luminancia(colorA), luminancia(colorB)].sort((a, b) => b - a);
  return (alta + 0.05) / (baja + 0.05);
}

/**
 * Arma la paleta de cada modo desde el grupo color del archivo DTCG.
 * @param {object} tokens - el archivo DTCG ya leído.
 * @returns {{ oscuro: Record<string, string>, claro: Record<string, string> }} un color por nombre y modo.
 */
export function paletasPorModo(tokens) {
  const colores = Object.entries(tokens.color).filter(([clave]) => !clave.startsWith("$"));
  return {
    oscuro: Object.fromEntries(colores.map(([nombre, token]) => [nombre, token.$value])),
    claro: Object.fromEntries(
      colores.map(([nombre, token]) => [nombre, token.$extensions?.[EXTENSION_MODOS]?.claro ?? token.$value]),
    ),
  };
}

/**
 * Mide cada par en los dos modos.
 * @param {object} tokens - el archivo DTCG ya leído.
 * @returns {{ par: string, modo: string, razon: number, minimo: number, esValida: boolean }[]} una medida por par y modo.
 * @throws {Error} si un par nombra un color que no existe.
 */
export function medirPares(tokens) {
  const paletas = paletasPorModo(tokens);
  return PARES.flatMap(([primero, segundo, minimo]) =>
    Object.entries(paletas).map(([modo, paleta]) => {
      if (!paleta[primero] || !paleta[segundo]) {
        throw new Error(`Par inválido en contraste.mjs: ${primero} / ${segundo}`);
      }
      const razon = razonContraste(paleta[primero], paleta[segundo]);
      return { par: `${primero} / ${segundo}`, modo, razon, minimo, esValida: razon >= minimo };
    }),
  );
}

function main() {
  try {
    const medidas = medirPares(JSON.parse(readFileSync(RUTA_TOKENS, "utf8")));
    for (const medida of medidas) {
      const veredicto = medida.esValida ? "OK" : "FALLA";
      console.log(
        `${medida.par.padEnd(28)} ${medida.modo.padEnd(7)} ${medida.razon.toFixed(2).padStart(5)}  min ${medida.minimo}  ${veredicto}`,
      );
    }
    const fallas = medidas.filter((medida) => !medida.esValida).length;
    console.log(`${medidas.length} medidas, ${fallas} fallas`);
    process.exitCode = fallas === 0 ? 0 : 1;
  } catch (error) {
    console.error(`No se pudo medir el contraste: ${error.message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  main();
}
