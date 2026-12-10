// Propósito : interpreta la cabecera Range de un pedido: el tramo de bytes que pide y si el archivo puede servirlo.
// Entradas  : el valor de la cabecera Range y el tamaño del archivo en bytes.
// Salidas   : la función interpretarRango y la marca RANGO_INSATISFACIBLE.

// Un solo tramo, con inicio, con fin o con los dos: bytes=0-1, bytes=100- o bytes=-500 (RFC 9110, sección 14.1.2).
const PATRON_RANGO = /^bytes=(\d*)-(\d*)$/;
export const RANGO_INSATISFACIBLE = "insatisfacible";

/**
 * Arma el tramo final de un archivo, el que pide bytes=-n.
 * @param {number} largo - cuántos bytes del final pide.
 * @param {number} tamano - el tamaño del archivo.
 * @returns {{inicio: number, fin: number} | string} el tramo, o RANGO_INSATISFACIBLE si no hay bytes que dar.
 */
function tramoFinal(largo, tamano) {
  if (largo === 0 || tamano === 0) {
    return RANGO_INSATISFACIBLE;
  }
  return { inicio: Math.max(tamano - largo, 0), fin: tamano - 1 };
}

/**
 * Interpreta la cabecera Range contra el tamaño del archivo.
 * @param {string | null} cabecera - el valor de Range, o null si el pedido no la trae.
 * @param {number} tamano - el tamaño del archivo en bytes.
 * @returns {{inicio: number, fin: number} | string | null} el tramo, con el fin recortado al archivo;
 *   RANGO_INSATISFACIBLE si empieza después del final; o null si no hay cabecera, está mal formada o pide varios
 *   tramos: el RFC permite ignorarla y responder el archivo entero.
 */
export function interpretarRango(cabecera, tamano) {
  const partes = PATRON_RANGO.exec((cabecera ?? "").trim());
  if (partes === null || (partes[1] === "" && partes[2] === "")) {
    return null;
  }
  const [, textoInicio, textoFin] = partes;
  if (textoInicio === "") {
    return tramoFinal(Number(textoFin), tamano);
  }
  const inicio = Number(textoInicio);
  const fin = textoFin === "" ? tamano - 1 : Number(textoFin);
  if (textoFin !== "" && fin < inicio) {
    return null;
  }
  if (inicio >= tamano) {
    return RANGO_INSATISFACIBLE;
  }
  return { inicio, fin: Math.min(fin, tamano - 1) };
}
