// Propósito : define lo que el sitio no publica aunque esté en el CV privado (ADR 0011): un teléfono, un correo
//             personal y una certificación en curso, para que lo busquen igual las pruebas y el gate local.
// Entradas  : ninguna.
// Salidas   : la constante PATRONES_PRIVADOS y la función hallazgosPrivados.

export const PATRONES_PRIVADOS = {
  telefono: /(?:\+?51[\s-]?)?\b9\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/,
  correoPersonal: /@(?:gmail|hotmail|outlook|yahoo)\./i,
  enCurso: /\b(?:en proceso|en curso|in progress|ongoing)\b/i,
};

/**
 * Lista qué patrones privados aparecen en un texto.
 * @param {string} texto - el texto a revisar.
 * @returns {string[]} el nombre de cada patrón que aparece, vacío si ninguno.
 */
export function hallazgosPrivados(texto) {
  return Object.entries(PATRONES_PRIVADOS)
    .filter(([, patron]) => patron.test(texto))
    .map(([nombre]) => nombre);
}
