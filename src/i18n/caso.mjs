// Propósito : arma los bloques de la página de un caso que dependen de sus datos (ADR 0022): las cifras del encabezado,
//             la tabla de la evaluación y la respuesta anotada; revisa que cada bloque declarado tenga sus textos.
// Entradas  : los datos comunes y los textos de un proyecto de la colección proyectos; src/datos/p3.json; las cifras de
//             src/i18n/cifras.mjs.
// Salidas   : las funciones problemasDelCaso, cifrasDelCaso, altDeLaPortada, armarEvaluacion y armarRespuesta.

import DATOS_P3 from "../datos/p3.json" with { type: "json" };
import { rellenar, sufijoDeUnidad, vistaDeCifra } from "./cifras.mjs";
import { LOCALES_FECHA } from "./formato.mjs";

// La palabra que une los aciertos con su total: «18 de 18».
const DE_UN_TOTAL = { en: "of", es: "de" };
// Los bloques opcionales que se declaran en los datos comunes y llevan sus textos en cada idioma.
const BLOQUES = ["hallazgos", "evaluacion", "respuesta", "video"];
const PATRON_URL = /https:\/\/\S+/;
// Lo que se muestra de un enlace de Publish to Web: el sitio y la página, sin el token.
const PATRON_TOKEN = /\?r=[\w=-]+/;

/**
 * Revisa que los textos de un idioma correspondan a los bloques que declara el proyecto.
 * @param {string} idioma - en o es.
 * @param {object} comun - los datos comunes del proyecto.
 * @param {object} textos - los textos del idioma.
 * @returns {string[]} un mensaje por problema.
 */
function problemasDeTextos(idioma, comun, textos) {
  const problemas = BLOQUES.filter((bloque) => Boolean(comun[bloque]) !== Boolean(textos[bloque])).map(
    (bloque) => `Caso inválido en ${idioma}.${bloque}: el bloque y sus textos van juntos`,
  );
  if (Boolean(comun.reporte) !== Boolean(textos.demo)) {
    problemas.push(`Caso inválido en ${idioma}.demo: el reporte y sus textos van juntos`);
  }
  if (!textos.demo && !textos.video) {
    problemas.push(`Caso inválido en ${idioma}: la portada necesita el texto de la demo o del video`);
  }
  if (textos.evaluacion && textos.evaluacion.grupos.length !== DATOS_P3.grupos.length) {
    problemas.push(`Caso inválido en ${idioma}.evaluacion: un nombre por grupo de p3.json`);
  }
  return problemas;
}

/**
 * Revisa la coherencia de un proyecto que el esquema no cubre campo a campo.
 * @param {{ comun: object, en: object, es: object }} proyecto - el proyecto de la colección.
 * @returns {string[]} un mensaje por problema.
 */
export function problemasDelCaso({ comun, en, es }) {
  const sinEvidencia =
    comun.hallazgos || comun.evaluacion ? [] : ["Caso inválido en proyectos: necesita hallazgos o evaluación"];
  return [...sinEvidencia, ...problemasDeTextos("en", comun, en), ...problemasDeTextos("es", comun, es)];
}

/**
 * Arma las cifras que un caso muestra en su encabezado y en su tarjeta del inicio.
 * @param {{ id: string, unidad?: string, total?: string }[]} cifras - las cifras que declara el proyecto.
 * @param {string[]} detalles - el texto de cada una en el idioma.
 * @param {"en" | "es"} idioma - el idioma de la página.
 * @returns {{ valor: number, decimales: number, sufijo: string, detalle: string }[]} las cifras.
 */
export function cifrasDelCaso(cifras, detalles, idioma) {
  return cifras.map((cifra, posicion) => ({ ...vistaDeCifra(cifra, idioma), detalle: detalles[posicion] }));
}

/**
 * Devuelve el texto alternativo de la portada de un caso: la captura de su reporte o el póster de su video.
 * @param {{ demo?: { altCaptura: string }, video?: { alt: string } }} textos - los textos del caso.
 * @returns {string} el texto alternativo.
 * @throws {Error} si el caso no tiene demo ni video.
 */
export function altDeLaPortada({ demo, video }) {
  const alt = demo?.altCaptura ?? video?.alt;
  if (!alt) {
    throw new Error("Caso inválido en altDeLaPortada: no tiene demo ni video");
  }
  return alt;
}

/**
 * Arma el bloque de la evaluación: la introducción, la línea de la corrida y una fila por grupo del set dorado.
 * @param {{ introduccion: string, corrida: string, grupos: string[] }} textos - los textos del bloque; la corrida lleva
 *   [fecha], [modelo] y [esfuerzo].
 * @param {"en" | "es"} idioma - el idioma de la página.
 * @returns {{ introduccion: string, corrida: string, informe: string,
 *   filas: { grupo: string, aciertos: string, umbral: string }[] }} el bloque, con la ruta del informe en P3.
 */
export function armarEvaluacion(textos, idioma) {
  const { fecha, modelo, esfuerzo, informe } = DATOS_P3.corrida;
  const opciones = { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" };
  const dia = new Intl.DateTimeFormat(LOCALES_FECHA[idioma], opciones).format(new Date(fecha));
  const corrida = textos.corrida.replace("[fecha]", dia).replace("[modelo]", modelo).replace("[esfuerzo]", esfuerzo);
  return {
    introduccion: rellenar(textos.introduccion, idioma),
    corrida: rellenar(corrida, idioma),
    informe,
    filas: DATOS_P3.grupos.map(({ aciertos, total, umbral }, posicion) => ({
      grupo: textos.grupos[posicion],
      aciertos: `${aciertos} ${DE_UN_TOTAL[idioma]} ${total}`,
      umbral: `${umbral}${sufijoDeUnidad("porcentaje", idioma)}`,
    })),
  };
}

/**
 * Arma las líneas de la respuesta anotada tal como las imprime la consola; el enlace al reporte queda aparte, con un
 * texto sin el token.
 * @returns {{ antes: string, url?: string, enlace?: string, despues?: string }[]} una entrada por línea.
 */
export function armarRespuesta() {
  return DATOS_P3.respuesta.lineas.map((linea) => {
    const coincidencia = linea.match(PATRON_URL);
    if (!coincidencia) {
      return { antes: linea };
    }
    const [url] = coincidencia;
    return {
      antes: linea.slice(0, coincidencia.index),
      url,
      enlace: url.replace("https://", "").replace(PATRON_TOKEN, "?r=…"),
      despues: linea.slice(coincidencia.index + url.length),
    };
  });
}
