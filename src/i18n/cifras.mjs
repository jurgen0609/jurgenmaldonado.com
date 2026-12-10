// Propósito : rellena los marcadores {id} de los textos con las cifras de los proyectos y con las de los reportes por
//             área, estas con su unidad (ADR 0020), todas con el formato estándar (ADR 0021), para que ninguna se escriba
//             a mano en el contenido; da el sufijo de cada unidad y la vista de las cifras de un caso (ADR 0022).
// Entradas  : src/datos/p1.json, src/datos/p3.json y src/datos/vitrina.json; los textos del contenido con marcadores
//             {id}; el formato de src/i18n/formato.mjs.
// Salidas   : las funciones decimalesDe, formatearCifra, sufijoDeUnidad, cifraP1, cifraDeProyecto, vistaDeCifra,
//             cifraDeVitrina, numeroDeVitrina, formatearCifraVitrina, rellenar y partirEnMarcador.

import DATOS_P1 from "../datos/p1.json" with { type: "json" };
import DATOS_P3 from "../datos/p3.json" with { type: "json" };
import DATOS_VITRINA from "../datos/vitrina.json" with { type: "json" };
import { decimalesDe, escribirNumero, formatearCifra } from "./formato.mjs";

export { decimalesDe, formatearCifra } from "./formato.mjs";

const PATRON_MARCADOR = /\{(\w+)\}/g;
// El inglés pega el signo de porcentaje a la cifra; el español lo separa. La hora va separada en los dos.
// El espacio es duro (U+00A0) para que la unidad no quede sola en otra línea.
const SUFIJOS_DE_UNIDAD = {
  porcentaje: { en: "%", es: " %" },
  horas: { en: " h", es: " h" },
  usd: { en: " USD", es: " USD" },
};
// La palabra que une una cifra con su total: «60 de 60».
const DE_UN_TOTAL = { en: "of", es: "de" };

/**
 * Devuelve el sufijo de una unidad en un idioma, con su espacio si lo lleva.
 * @param {string} unidad - porcentaje, horas o usd.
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
 * Devuelve una cifra de un proyecto, de P1 o de P3, con los decimales con que la escribe su fuente.
 * @param {string} id - la clave de la cifra; las de P3 empiezan con p3 y no se repiten en P1.
 * @returns {{ valor: number, decimales: number }} la cifra.
 * @throws {Error} si ningún proyecto tiene la cifra.
 */
export function cifraDeProyecto(id) {
  const cifra = DATOS_P3.cifras[id];
  if (cifra) {
    return { valor: cifra.valor, decimales: cifra.decimales };
  }
  const valor = cifraP1(id);
  return { valor, decimales: decimalesDe(valor) };
}

/**
 * Arma una cifra de un caso para mostrarla aparte: su valor, sus decimales y lo que va después del número, que es su
 * unidad o el total del que sale («de 60»).
 * @param {{ id: string, unidad?: string, total?: string }} cifra - la cifra como la declara el proyecto.
 * @param {string} idioma - en o es.
 * @returns {{ valor: number, decimales: number, sufijo: string }} la vista de la cifra.
 * @throws {Error} si la cifra, su total o su unidad no se reconocen.
 */
export function vistaDeCifra({ id, unidad, total }, idioma) {
  const { valor, decimales } = cifraDeProyecto(id);
  if (total) {
    const deTotal = cifraDeProyecto(total);
    const texto = formatearCifra(deTotal.valor, idioma, deTotal.decimales);
    return { valor, decimales, sufijo: ` ${DE_UN_TOTAL[idioma]} ${texto}` };
  }
  return { valor, decimales, sufijo: unidad ? sufijoDeUnidad(unidad, idioma) : "" };
}

// La unidad va después del número (ADR 0020), que sale con el formato estándar en los dos idiomas (ADR 0021).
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
  const signoPositivo = conSigno && valor > 0 ? "+" : "";
  return `${signoPositivo}${escribirNumero(valor, formato.decimales)}`;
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
 * Reemplaza cada marcador {id} de un texto por su cifra: la de los reportes por área, con su unidad, o la de un
 * proyecto, sin unidad. Los ids de las tres fuentes no se repiten.
 * @param {string} texto - el texto con marcadores.
 * @param {string} idioma - en o es.
 * @returns {string} el texto con las cifras.
 */
export function rellenar(texto, idioma) {
  return texto.replace(PATRON_MARCADOR, (_marcador, id) => {
    if (id in DATOS_VITRINA.cifras) {
      return formatearCifraVitrina(id, idioma);
    }
    const { valor, decimales } = cifraDeProyecto(id);
    return formatearCifra(valor, idioma, decimales);
  });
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
