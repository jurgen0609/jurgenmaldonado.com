// Propósito : calcula el avance de una cifra que cuenta hasta su valor.
// Entradas  : el tiempo transcurrido y la duración, en milisegundos; los usa src/scripts/movimiento.mjs.
// Salidas   : las funciones avanceDeLaCuenta y suavizar, sin efectos en la página.

/**
 * Calcula qué parte de la cuenta pasó. El navegador puede entregar al primer cuadro una hora anterior al inicio de la
 * cuenta: ese tiempo negativo vale 0, para que la cifra nunca baje de su punto de partida.
 * @param {number} transcurrido - los milisegundos desde el inicio, negativos si el cuadro es anterior.
 * @param {number} duracion - los milisegundos que dura la cuenta.
 * @returns {number} el avance, de 0 a 1.
 */
export function avanceDeLaCuenta(transcurrido, duracion) {
  return Math.min(1, Math.max(0, transcurrido / duracion));
}

/**
 * Curva de salida cúbica: arranca rápido y se posa en el valor final.
 * @param {number} avance - de 0 a 1.
 * @returns {number} el avance suavizado, de 0 a 1.
 */
export function suavizar(avance) {
  return 1 - (1 - avance) ** 3;
}
