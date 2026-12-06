// Propósito : hace cumplir el glosario del ADR 0016 en el texto en español: busca en el texto visible de cada página
//             en español de dist/ las traducciones de términos técnicos que se escriben en inglés, fuera del código y
//             de los nombres propios que declara el glosario.
// Entradas  : herramientas/glosario.json y las páginas .html de dist/ con lang="es".
// Salidas   : las funciones leerGlosario, leerNombresPropios, textoVisible, traduccionesEn y traduccionesEnDist; por
//             línea de comandos, una línea por traducción encontrada, con su página y su contexto. Código 0 sin
//             traducciones, 1 con alguna.
// Ejecución : npm run build y después npm run glosario; solo lee, se puede repetir.

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(import.meta.dirname, "..");
const DIST = path.join(RAIZ, "dist");
const RUTA_GLOSARIO = path.join(RAIZ, "herramientas", "glosario.json");
const IDIOMA_REVISADO = "es";
// El código se queda como en P1 (ADR 0012): sus identificadores en español no son prosa.
const PATRON_BLOQUES_FUERA = /<(script|style|pre|code)\b[^>]*>[\s\S]*?<\/\1>/gi;
// Un elemento con translate="no" lleva un nombre propio, como el de una página del reporte de P1.
const PATRON_SIN_TRADUCIR = /<(\w+)\b[^>]*\btranslate="no"[^>]*>[\s\S]*?<\/\1>/gi;
// La forma en que el texto cita una página del reporte de P1.
const PREFIJO_PAGINA = "página ";
// Los atributos que se leen como texto: el alternativo de una imagen, los rótulos y los metadatos.
const PATRON_ATRIBUTOS_LEIDOS = /\s(?:alt|title|aria-label|content)="([^"]*)"/gi;
const PATRON_ETIQUETA = /<[^>]+>/g;
const ENTIDADES = { "&amp;": "&", "&quot;": '"', "&#39;": "'", "&lt;": "<", "&gt;": ">", "&nbsp;": " " };
const PATRON_ENTIDAD = /&(?:amp|quot|#39|lt|gt|nbsp);|&#(\d+);|&#x([\da-f]+);/gi;
// Caracteres de contexto a cada lado de una traducción encontrada, para el reporte.
const CARACTERES_CONTEXTO = 40;

/**
 * Lee el glosario y arma una expresión por traducción prohibida, sin mayúsculas ni tildes y con palabra completa.
 * @returns {{ ingles: string, traduccion: string, patron: RegExp }[]} las traducciones prohibidas.
 */
export function leerGlosario() {
  return leerArchivoGlosario().terminos.flatMap((termino) =>
    termino.traducciones.map((traduccion) => {
      const cuerpo = normalizar(traduccion)
        .split(/\s+/)
        .map((palabra) => palabra.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("\\s+");
      return {
        ingles: termino.ingles,
        traduccion,
        patron: new RegExp(`(?<![\\p{L}\\p{N}])${cuerpo}(?![\\p{L}\\p{N}])`, "gu"),
      };
    }),
  );
}

/**
 * Arma las formas en que el texto cita un nombre propio del glosario, ya normalizadas: «página <nombre>».
 * @returns {string[]} las citas que la búsqueda descuenta.
 */
export function leerNombresPropios() {
  const { paginasDelReporteP1 } = leerArchivoGlosario().nombresPropios;
  return paginasDelReporteP1.map((nombre) => normalizar(`${PREFIJO_PAGINA}${nombre}`));
}

/**
 * Lee el archivo del glosario.
 * @returns {{ terminos: { ingles: string, traducciones: string[] }[],
 *   nombresPropios: { paginasDelReporteP1: string[] } }} el glosario de herramientas/glosario.json.
 */
function leerArchivoGlosario() {
  return JSON.parse(readFileSync(RUTA_GLOSARIO, "utf8"));
}

/**
 * Pasa un texto a minúsculas y le quita las tildes, conservando su largo para que el contexto siga alineado.
 * @param {string} texto - el texto original.
 * @returns {string} el texto normalizado.
 */
function normalizar(texto) {
  return [...texto].map((caracter) => caracter.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()).join("");
}

/**
 * Extrae el texto que lee una persona en una página: el del cuerpo y el de los atributos leídos, sin código.
 * @param {string} html - el HTML de la página.
 * @returns {string} el texto visible, con las entidades resueltas.
 */
export function textoVisible(html) {
  const sinCodigo = html.replace(PATRON_BLOQUES_FUERA, " ").replace(PATRON_SIN_TRADUCIR, " ");
  const atributos = [...sinCodigo.matchAll(PATRON_ATRIBUTOS_LEIDOS)].map((coincidencia) => coincidencia[1]);
  const cuerpo = sinCodigo.replace(PATRON_ETIQUETA, " ");
  return [cuerpo, ...atributos]
    .join(" ")
    .replace(PATRON_ENTIDAD, (entidad, decimal, hexadecimal) => {
      if (decimal || hexadecimal) {
        return String.fromCodePoint(decimal ? Number(decimal) : Number.parseInt(hexadecimal, 16));
      }
      return ENTIDADES[entidad.toLowerCase()];
    })
    .replace(/\s+/g, " ");
}

/**
 * Busca las traducciones prohibidas en un texto.
 * @param {string} texto - el texto en español.
 * @param {{ ingles: string, traduccion: string, patron: RegExp }[]} glosario - lo que devuelve leerGlosario.
 * @param {string[]} [nombresPropios] - lo que devuelve leerNombresPropios: se tapan antes de buscar.
 * @returns {{ ingles: string, encontrada: string, contexto: string }[]} cada traducción, con su contexto, en el orden
 *   del texto.
 */
export function traduccionesEn(texto, glosario, nombresPropios = []) {
  // Lo encontrado y los nombres propios se tapan con espacios del mismo largo: el contexto sigue alineado con el
  // texto original y una frase larga («almacén de datos») no se cuenta otra vez por su palabra corta («almacén»).
  const tapar = (parcial, desde, largo) =>
    `${parcial.slice(0, desde)}${" ".repeat(largo)}${parcial.slice(desde + largo)}`;
  let normalizado = nombresPropios.reduce(
    (parcial, nombre) => parcial.replaceAll(nombre, " ".repeat(nombre.length)),
    normalizar(texto),
  );
  const hallazgos = [];
  const deMasLargaAMasCorta = [...glosario].sort((una, otra) => otra.traduccion.length - una.traduccion.length);
  for (const { ingles, patron } of deMasLargaAMasCorta) {
    for (const coincidencia of [...normalizado.matchAll(patron)]) {
      const largo = coincidencia[0].length;
      hallazgos.push({ indice: coincidencia.index, ingles, largo });
      normalizado = tapar(normalizado, coincidencia.index, largo);
    }
  }
  return hallazgos
    .sort((uno, otro) => uno.indice - otro.indice)
    .map(({ indice, ingles, largo }) => ({
      ingles,
      encontrada: texto.slice(indice, indice + largo),
      contexto: texto.slice(Math.max(0, indice - CARACTERES_CONTEXTO), indice + largo + CARACTERES_CONTEXTO).trim(),
    }));
}

/**
 * Recorre las páginas en español de dist/ y junta las traducciones de cada una.
 * @returns {{ archivo: string, ingles: string, encontrada: string, contexto: string }[]} lo encontrado, por página.
 */
export function traduccionesEnDist() {
  const glosario = leerGlosario();
  const nombresPropios = leerNombresPropios();
  return readdirSync(DIST, { recursive: true })
    .filter((archivo) => archivo.endsWith(".html"))
    .sort()
    .flatMap((archivo) => {
      const html = readFileSync(path.join(DIST, archivo), "utf8");
      if (!html.includes(`<html lang="${IDIOMA_REVISADO}"`)) {
        return [];
      }
      return traduccionesEn(textoVisible(html), glosario, nombresPropios).map((hallazgo) => ({ archivo, ...hallazgo }));
    });
}

/**
 * Reporta las traducciones de dist/ y fija el código de salida.
 * @returns {void}
 */
function main() {
  try {
    const hallazgos = traduccionesEnDist();
    for (const { archivo, ingles, encontrada, contexto } of hallazgos) {
      console.log(`${archivo}: «${encontrada}» se escribe ${ingles}: ...${contexto}...`);
    }
    console.log(`Traducciones del glosario en las páginas en español: ${hallazgos.length}`);
    process.exitCode = hallazgos.length === 0 ? 0 : 1;
  } catch (error) {
    console.error(`No se pudo revisar el glosario en dist/: ${error.message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  main();
}
