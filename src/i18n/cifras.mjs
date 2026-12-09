// Propósito : rellena los marcadores {id} de los textos con las cifras de P1, con el formato de cada idioma, y con las
//             de los reportes por área, con su unidad (ADR 0020), para que ninguna se escriba a mano en el contenido;
//             da el sufijo de cada unidad.
// Entradas  : src/datos/p1.json y src/datos/vitrina.json; los textos del contenido con marcadores {id}; el formato de
//             src/i18n/formato.mjs.
// Salidas   : las funciones decimalesDe, formatearCifra, sufijoDeUnidad, cifraP1, cifraDeVitrina, numeroDeVitrina,
//             formatearCifraVitrina, rellenar y partirEnMarcador.

import DATOS_P1 from "../datos/p1.json" with { type: "json" };
import DATOS_VITRINA from "../datos/vitrina.json" with { type: "json" };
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

// La vitrina escribe 1,237.6 en los dos idiomas: coma de miles, punto decimal y la unidad después (ADR 0020).
// El porcentaje usa el sufijo de cada idioma; el resto no cambia con el idioma. El espacio es duro (U+00A0).
const UNIDADES_VITRINA = {
  millones: { decimales: 1, sufijo: () => "\u00a0M" },
  porcentaje: { decimales: 1, sufijo: (idioma) => sufijoDeUnidad("porcentaje", idioma) },
  toneladas: { decimales: 0, sufijo: () => "\u00a0t" },
  toneladasHora: { decimales: 0, sufijo: () => "\u00a0t/h" },
  conteo: { decimales: 0, sufijo: () => "" },
};

/**
 * Devuelve una cifra de los reportes por área, con su unidad y su evidencia.
 * @param {string} id - la clave de la cifra en vitrina.json.
 * @returns {{ valor: number, unidad: string, conSigno?: boolean, evidencia: { linea: number, muestra: string } }} la
 *   cifra.
 * @throws {Error} si la cifra no existe en vitrina.json.
 */
export function cifraDeVitrina(id) {
  const cifra = DATOS_VITRINA.cifras[id];
  if (!cifra) {
    throw new Error(`Cifra de la vitrina inválida en el contenido: {${id}}`);
  }
  return cifra;
}

/**
 * Escribe el número de una cifra de la vitrina, con su signo y sin su unidad: el menos es U+2212.
 * @param {string} id - la clave de la cifra en vitrina.json.
 * @returns {string} el número, igual en los dos idiomas.
 * @throws {Error} si la cifra no existe o su unidad no se reconoce.
 */
export function numeroDeVitrina(id) {
  const { valor, unidad, conSigno } = cifraDeVitrina(id);
  const formato = UNIDADES_VITRINA[unidad];
  if (!formato) {
    throw new Error(`Unidad inválida en vitrina.json: ${unidad} en ${id}`);
  }
  const decimales = { minimumFractionDigits: formato.decimales, maximumFractionDigits: formato.decimales };
  const signoPositivo = conSigno && valor > 0 ? "+" : "";
  const signo = valor < 0 ? "−" : signoPositivo;
  return `${signo}${Math.abs(valor).toLocaleString("en-US", decimales)}`;
}

/**
 * Escribe una cifra de la vitrina con su unidad.
 * @param {string} id - la clave de la cifra en vitrina.json.
 * @param {string} idioma - en o es.
 * @returns {string} la cifra como se publica.
 * @throws {Error} si la cifra no existe o su unidad no se reconoce.
 */
export function formatearCifraVitrina(id, idioma) {
  const numero = numeroDeVitrina(id);
  return `${numero}${UNIDADES_VITRINA[cifraDeVitrina(id).unidad].sufijo(idioma)}`;
}

/**
 * Reemplaza cada marcador {id} de un texto por su cifra: la de los reportes por área, con su unidad, o la de P1 con el
 * formato del idioma. Los ids de las dos fuentes no se repiten.
 * @param {string} texto - el texto con marcadores.
 * @param {string} idioma - en o es.
 * @returns {string} el texto con las cifras.
 */
export function rellenar(texto, idioma) {
  return texto.replace(PATRON_MARCADOR, (_marcador, id) =>
    id in DATOS_VITRINA.cifras ? formatearCifraVitrina(id, idioma) : formatearCifra(cifraP1(id), idioma),
  );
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
