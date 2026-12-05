// Propósito : rellena los marcadores {id} de los textos con las cifras de P1, con el formato de cada idioma, para
//             que ninguna cifra de P1 se escriba a mano en el contenido; da el sufijo de cada unidad.
// Entradas  : src/datos/p1.json; los textos del contenido con marcadores {id}; el formato de src/i18n/formato.mjs.
// Salidas   : las funciones decimalesDe, formatearCifra, sufijoDeUnidad, cifraP1, rellenar y partirEnMarcador.

import DATOS_P1 from "../datos/p1.json" with { type: "json" };
import { formatearCifra } from "./formato.mjs";

export { decimalesDe, formatearCifra } from "./formato.mjs";

const PATRON_MARCADOR = /\{(\w+)\}/g;
// El inglés pega el signo de porcentaje a la cifra; el español lo separa. La hora va separada en los dos.
// El espacio es duro (U+00A0) para que la unidad no quede sola en otra línea.
const SUFIJOS_DE_UNIDAD = {
  porcentaje: { en: "%", es: " %" },
  horas: { en: " h", es: " h" },
};

/**
 * Devuelve el sufijo de una unidad en un idioma, con su espacio si lo lleva.
 * @param {string} unidad - porcentaje u horas.
 * @param {string} idioma - en o es.
 * @returns {string} el sufijo.
 * @throws {Error} si la unidad o el idioma no tienen sufijo.
 */
export function sufijoDeUnidad(unidad, idioma) {
  const sufijo = SUFIJOS_DE_UNIDAD[unidad]?.[idioma];
  if (sufijo === undefined) {
    throw new Error(`Unidad inválida en sufijoDeUnidad: ${unidad} en ${idioma}`);
  }
  return sufijo;
}

/**
 * Devuelve el valor de una cifra de P1.
 * @param {string} id - la clave de la cifra en p1.json.
 * @returns {number} su valor.
 * @throws {Error} si la cifra no existe en p1.json.
 */
export function cifraP1(id) {
  const cifra = DATOS_P1.cifras[id];
  if (!cifra) {
    throw new Error(`Cifra de P1 inválida en el contenido: {${id}}`);
  }
  return cifra.valor;
}

/**
 * Reemplaza cada marcador {id} de un texto por la cifra de P1 con el formato del idioma.
 * @param {string} texto - el texto con marcadores.
 * @param {string} idioma - en o es.
 * @returns {string} el texto con las cifras.
 */
export function rellenar(texto, idioma) {
  return texto.replace(PATRON_MARCADOR, (_marcador, id) => formatearCifra(cifraP1(id), idioma));
}

/**
 * Parte un texto en el primer marcador, para mostrar esa cifra aparte (por ejemplo, una que cuenta).
 * @param {string} texto - el texto con un marcador.
 * @param {string} idioma - en o es.
 * @returns {{ antes: string, id: string, despues: string }} el texto antes y después, rellenados, y el id.
 * @throws {Error} si el texto no tiene marcador.
 */
export function partirEnMarcador(texto, idioma) {
  const [coincidencia] = texto.matchAll(PATRON_MARCADOR);
  if (!coincidencia) {
    throw new Error(`Texto inválido en partirEnMarcador: no tiene marcador: ${texto}`);
  }
  const fin = coincidencia.index + coincidencia[0].length;
  return {
    antes: rellenar(texto.slice(0, coincidencia.index), idioma),
    id: coincidencia[1],
    despues: rellenar(texto.slice(fin), idioma),
  };
}
