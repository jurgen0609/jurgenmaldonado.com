// Propósito : da formato a las cifras con el estándar del sitio, igual en los dos idiomas (1,237.6, ADR 0021), sin
//             depender de los datos, para que lo usen igual el build y el script de movimiento del navegador; fija la
//             locale de las fechas de cada idioma.
// Entradas  : la cifra, el idioma (en o es) y la cantidad de decimales.
// Salidas   : las funciones decimalesDe, escribirNumero y formatearCifra, y la constante LOCALES_FECHA.

// Español de Perú en las fechas: el mes es «setiembre».
export const LOCALES_FECHA = { en: "en-US", es: "es-PE" };
// Los números salen en en-US en los dos idiomas: no dependen de los datos regionales del navegador.
const LOCALE_NUMEROS = "en-US";
// El menos tipográfico (U+2212) mide lo mismo que el signo más.
const SIGNO_MENOS = "\u2212";

/**
 * Cuenta los decimales con que se escribe un número.
 * @param {number} valor - el número.
 * @returns {number} la cantidad de decimales, 0 si es entero.
 */
export function decimalesDe(valor) {
  return Number.isInteger(valor) ? 0 : String(valor).split(".")[1].length;
}

/**
 * Escribe un número con coma de miles, punto decimal y una cantidad fija de decimales.
 * @param {number} valor - el número.
 * @param {number} decimales - los decimales que se muestran.
 * @returns {string} el número, con U+2212 si es negativo.
 */
export function escribirNumero(valor, decimales) {
  const opciones = { minimumFractionDigits: decimales, maximumFractionDigits: decimales };
  return new Intl.NumberFormat(LOCALE_NUMEROS, opciones).format(valor).replace("-", SIGNO_MENOS);
}

/**
 * Da formato a una cifra de un texto del sitio.
 * @param {number} valor - la cifra.
 * @param {string} idioma - en o es; no cambia el número, y un idioma desconocido es un error del contenido.
 * @param {number} [decimales] - los decimales que se muestran; por defecto, los de la cifra.
 * @returns {string} la cifra lista para publicar.
 * @throws {Error} si el idioma no es del sitio.
 */
export function formatearCifra(valor, idioma, decimales = decimalesDe(valor)) {
  if (!(idioma in LOCALES_FECHA)) {
    throw new Error(`Idioma inválido en formatearCifra: ${idioma}`);
  }
  return escribirNumero(valor, decimales);
}
