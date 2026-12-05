// Propósito : da formato a una cifra con los separadores y los decimales de cada idioma, sin depender de los datos,
//             para que lo usen igual el build y el script de movimiento del navegador.
// Entradas  : la cifra y el idioma (en o es).
// Salidas   : las funciones decimalesDe y formatearCifra.

// Español con coma decimal y punto de miles, la convención de los documentos del sitio.
const LOCALES = { en: "en-US", es: "es-ES" };

/**
 * Cuenta los decimales con que se escribe un número.
 * @param {number} valor - el número.
 * @returns {number} la cantidad de decimales, 0 si es entero.
 */
export function decimalesDe(valor) {
  return Number.isInteger(valor) ? 0 : String(valor).split(".")[1].length;
}

/**
 * Da formato a una cifra con los separadores del idioma y una cantidad fija de decimales.
 * @param {number} valor - la cifra.
 * @param {string} idioma - en o es.
 * @param {number} [decimales] - los decimales que se muestran; por defecto, los de la cifra.
 * @returns {string} la cifra lista para publicar.
 * @throws {Error} si el idioma no tiene locale.
 */
export function formatearCifra(valor, idioma, decimales = decimalesDe(valor)) {
  const locale = LOCALES[/** @type {keyof typeof LOCALES} */ (idioma)];
  if (!locale) {
    throw new Error(`Idioma inválido en formatearCifra: ${idioma}`);
  }
  return new Intl.NumberFormat(locale, { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(
    valor,
  );
}
