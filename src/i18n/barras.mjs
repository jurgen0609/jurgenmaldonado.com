// Propósito : arma las barras de un hallazgo del caso: el ancho de cada una sobre su escala y su valor en texto, con
//             la unidad de cada idioma.
// Entradas  : un hallazgo de la colección proyectos (tipo, escala y barras con su cifra), sus etiquetas y el
//             idioma; las cifras de src/i18n/cifras.mjs.
// Salidas   : la función armarBarras, que usan el gráfico del caso y sus pruebas.

import { cifraDeProyecto, formatearCifra, sufijoDeUnidad } from "./cifras.mjs";

// Una escala de porcentaje llega a 100; la de máximo, a la barra más larga.
const ESCALA_PORCENTAJE = 100;
const DECIMALES_ANCHO = 2;

/**
 * @typedef {object} Hallazgo
 * @property {string} tipo - barras o apilada.
 * @property {string} escala - porcentaje o maximo.
 * @property {{ id: string, unidad?: string }[]} barras - cada barra con su cifra de un proyecto y su unidad.
 */

/**
 * @typedef {object} Barra
 * @property {string} etiqueta - el nombre de la barra en el idioma.
 * @property {string} ancho - el ancho sobre la escala, como porcentaje de CSS.
 * @property {string} texto - el valor formateado, con su unidad.
 */

/**
 * Arma las barras de un hallazgo, en el orden en que vienen.
 * @param {Hallazgo} hallazgo - el hallazgo con su escala y sus barras.
 * @param {string[]} etiquetas - una etiqueta por barra, en el idioma.
 * @param {"en" | "es"} idioma - el idioma del formato.
 * @returns {Barra[]} cada barra con su etiqueta, su ancho y su valor en texto.
 */
export function armarBarras(hallazgo, etiquetas, idioma) {
  const valores = hallazgo.barras.map((barra) => cifraDeProyecto(barra.id).valor);
  const tope = hallazgo.escala === "porcentaje" ? ESCALA_PORCENTAJE : Math.max(...valores);
  return hallazgo.barras.map((barra, posicion) => ({
    etiqueta: etiquetas[posicion],
    ancho: `${((valores[posicion] / tope) * 100).toFixed(DECIMALES_ANCHO)}%`,
    texto: `${formatearCifra(valores[posicion], idioma)}${barra.unidad ? sufijoDeUnidad(barra.unidad, idioma) : ""}`,
  }));
}
