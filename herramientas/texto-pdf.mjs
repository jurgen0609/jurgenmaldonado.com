// Propósito : lee de un PDF el texto que queda fuera de sus streams: el diccionario de metadatos (título, creador,
//             fechas) y los enlaces. El contenido de las páginas va comprimido en streams y no se lee acá: el PDF del
//             CV lo ata a su página la huella de herramientas/cv-pdf.mjs (ADR 0011).
// Entradas  : los bytes de un archivo.
// Salidas   : las funciones esPdf, textoFueraDeStreams y rutasLocales.

const FIRMA_PDF = "%PDF-";
const PATRON_STREAM = /stream\r?\n[\s\S]*?endstream/g;
// Una ruta de la máquina que generó el PDF: una unidad de Windows, una carpeta de usuario o un servidor local.
const PATRON_RUTA_LOCAL = /(?<![A-Za-z])[A-Za-z]:\\|\/(?:Users|home)\/|file:|localhost|127\.0\.0\.1/g;

/**
 * Dice si unos bytes son un PDF, por su firma.
 * @param {Buffer} datos - los bytes del archivo.
 * @returns {boolean} true si empiezan con la firma %PDF-.
 */
export function esPdf(datos) {
  return datos.subarray(0, FIRMA_PDF.length).toString("latin1") === FIRMA_PDF;
}

/**
 * Devuelve el texto de un PDF sin sus streams: metadatos, enlaces y estructura.
 * @param {Buffer} datos - los bytes del PDF.
 * @returns {string} el texto, leído como latin1 para no perder bytes.
 */
export function textoFueraDeStreams(datos) {
  return datos.toString("latin1").replace(PATRON_STREAM, "");
}

/**
 * Lista las rutas de la máquina local que aparecen fuera de los streams de un PDF.
 * @param {Buffer} datos - los bytes del PDF.
 * @returns {string[]} cada coincidencia, vacío si no hay.
 */
export function rutasLocales(datos) {
  return textoFueraDeStreams(datos).match(PATRON_RUTA_LOCAL) ?? [];
}
