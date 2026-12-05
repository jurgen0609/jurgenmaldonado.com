// Propósito : extrae el texto legible de un PNG, sus fragmentos tEXt, zTXt e iTXt, para que la lista negra lo revise.
//             Los píxeles van comprimidos en IDAT: son bytes al azar que contienen siglas cortas por casualidad.
// Entradas  : el contenido de un archivo, como Buffer.
// Salidas   : las funciones esPng y textosDePng.

import { inflateSync } from "node:zlib";

const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
// Cada fragmento lleva 4 bytes de largo, 4 de tipo, el contenido y 4 de CRC.
const BYTES_LARGO_Y_TIPO = 8;
const BYTES_CRC = 4;
const SEPARADOR = 0;

/**
 * Dice si un archivo es un PNG por su firma, no por su extensión.
 * @param {Buffer} datos - el contenido del archivo.
 * @returns {boolean} true si empieza con la firma de PNG.
 */
export function esPng(datos) {
  return datos.subarray(0, FIRMA_PNG.length).equals(FIRMA_PNG);
}

/**
 * Parte un contenido en sus campos separados por un byte 0, hasta un máximo de campos.
 * @param {Buffer} contenido - el contenido del fragmento.
 * @param {number} campos - cuántos campos separar; el último se queda con el resto.
 * @returns {Buffer[]} los campos.
 */
function partirCampos(contenido, campos) {
  const partes = [];
  let resto = contenido;
  while (partes.length < campos - 1) {
    const fin = resto.indexOf(SEPARADOR);
    if (fin < 0) {
      break;
    }
    partes.push(resto.subarray(0, fin));
    resto = resto.subarray(fin + 1);
  }
  return [...partes, resto];
}

/**
 * Lee el texto de un fragmento de texto de PNG, descomprimido si viene comprimido.
 * @param {string} tipo - tEXt, zTXt o iTXt.
 * @param {Buffer} contenido - el contenido del fragmento.
 * @returns {string} la palabra clave y el texto, separados por un espacio.
 * @throws {Error} si el texto comprimido está dañado.
 */
function leerFragmento(tipo, contenido) {
  if (tipo === "tEXt") {
    const [clave, texto] = partirCampos(contenido, 2);
    return `${clave.toString("latin1")} ${texto.toString("latin1")}`;
  }
  if (tipo === "zTXt") {
    // Tras la clave va un byte con el método de compresión, siempre zlib.
    const [clave, comprimido] = partirCampos(contenido, 2);
    return `${clave.toString("latin1")} ${inflateSync(comprimido.subarray(1)).toString("latin1")}`;
  }
  // iTXt: clave, marca de compresión y método (2 bytes), idioma, clave traducida y texto en UTF-8.
  const [clave, resto] = partirCampos(contenido, 2);
  const esComprimido = resto[0] === 1;
  const [idioma, claveTraducida, texto] = partirCampos(resto.subarray(2), 3);
  const legible = esComprimido ? inflateSync(texto) : texto;
  return [clave.toString("latin1"), idioma.toString("latin1"), claveTraducida, legible]
    .map((parte) => parte.toString())
    .join(" ");
}

/**
 * Extrae los fragmentos de texto de un PNG.
 * @param {Buffer} datos - el contenido de un PNG.
 * @returns {{ ubicacion: string, texto: string }[]} uno por fragmento de texto, con su tipo y su orden.
 * @throws {Error} si un texto comprimido está dañado.
 */
export function textosDePng(datos) {
  const textos = [];
  let posicion = FIRMA_PNG.length;
  while (posicion + BYTES_LARGO_Y_TIPO <= datos.length) {
    const largo = datos.readUInt32BE(posicion);
    const tipo = datos.toString("latin1", posicion + 4, posicion + BYTES_LARGO_Y_TIPO);
    const inicio = posicion + BYTES_LARGO_Y_TIPO;
    if (["tEXt", "zTXt", "iTXt"].includes(tipo)) {
      const texto = leerFragmento(tipo, datos.subarray(inicio, inicio + largo));
      textos.push({ ubicacion: `${tipo} ${textos.length + 1}`, texto });
    }
    posicion = inicio + largo + BYTES_CRC;
  }
  return textos;
}
