// Propósito : lee de un MP4 el texto que queda fuera de sus cajas de datos: marca, metadatos y nombres de pista. La
//             imagen y el audio van comprimidos en las cajas mdat y no se leen acá: un video publicado se ata por su
//             huella a la copia revisada que declara src/datos/p3.json (ADR 0022).
// Entradas  : los bytes de un archivo.
// Salidas   : las funciones esMp4 y textoFueraDeMdat.

// Cada caja empieza con su largo (4 bytes) y su tipo (4 bytes); la primera de un MP4 es ftyp.
const LARGO_CABECERA = 8;
// Con largo 1, el largo real va en los 8 bytes que siguen a la cabecera; con 0, la caja llega al final del archivo.
const LARGO_EXTENDIDO = 1;
const HASTA_EL_FINAL = 0;

/**
 * Dice si unos bytes son un MP4, por el tipo de su primera caja.
 * @param {Buffer} datos - los bytes del archivo.
 * @returns {boolean} true si la primera caja es ftyp.
 */
export function esMp4(datos) {
  return datos.subarray(4, LARGO_CABECERA).toString("latin1") === "ftyp";
}

/**
 * Lee el largo de la caja que empieza en una posición.
 * @param {Buffer} datos - los bytes del MP4.
 * @param {number} inicio - dónde empieza la caja.
 * @returns {number} el largo en bytes, con la cabecera.
 */
function largoDeCaja(datos, inicio) {
  const largo = datos.readUInt32BE(inicio);
  if (largo === LARGO_EXTENDIDO) {
    return Number(datos.readBigUInt64BE(inicio + LARGO_CABECERA));
  }
  return largo === HASTA_EL_FINAL ? datos.length - inicio : largo;
}

/**
 * Devuelve el texto de un MP4 sin sus cajas mdat, que son la imagen y el audio.
 * @param {Buffer} datos - los bytes del MP4.
 * @returns {string} el texto, leído como latin1 para no perder bytes.
 * @throws {Error} si una caja declara un largo imposible: no se puede saber qué quedó sin leer.
 */
export function textoFueraDeMdat(datos) {
  const partes = [];
  let inicio = 0;
  while (inicio < datos.length) {
    const largo = inicio + LARGO_CABECERA <= datos.length ? largoDeCaja(datos, inicio) : 0;
    if (largo < LARGO_CABECERA || inicio + largo > datos.length) {
      throw new Error(`MP4 inválido en textoFueraDeMdat: caja mal formada en el byte ${inicio}`);
    }
    if (datos.subarray(inicio + 4, inicio + LARGO_CABECERA).toString("latin1") !== "mdat") {
      partes.push(datos.subarray(inicio, inicio + largo).toString("latin1"));
    }
    inicio += largo;
  }
  return partes.join("\n");
}
