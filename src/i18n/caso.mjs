// Propósito : arma las cifras de la página de un proyecto y revisa que cada bloque declarado tenga sus textos
//             (ADR 0022 y 0025).
// Entradas  : los datos comunes y los textos de un proyecto de la colección proyectos; las cifras de
//             src/i18n/cifras.mjs.
// Salidas   : las funciones problemasDelCaso, cifrasDelCaso, altDeLaPortada y filaDeCifras.

import { vistaDeCifra } from "./cifras.mjs";

// Los bloques opcionales que se declaran en los datos comunes y llevan sus textos en cada idioma.
const BLOQUES = ["video"];
// Un proyecto con reporte lleva su demo y responde su pregunta.
const TEXTOS_DEL_REPORTE = ["demo", "pregunta", "si", "respuesta", "cifras"];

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
  for (const bloque of TEXTOS_DEL_REPORTE) {
    if (Boolean(comun.reporte) !== Boolean(textos[bloque])) {
      problemas.push(`Caso inválido en ${idioma}.${bloque}: va junto con el reporte`);
    }
  }
  if (!textos.demo && !textos.video) {
    problemas.push(`Caso inválido en ${idioma}: la portada necesita el texto de la demo o del video`);
  }
  return problemas;
}

/**
 * Revisa la coherencia de un proyecto que el esquema no cubre campo a campo.
 * @param {{ comun: object, en: object, es: object }} proyecto - el proyecto de la colección.
 * @returns {string[]} un mensaje por problema.
 */
export function problemasDelCaso({ comun, en, es }) {
  return [...problemasDeTextos("en", comun, en), ...problemasDeTextos("es", comun, es)];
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
 * Entrega las cifras que recibe la fila de cifras, con su forma declarada para el marcado.
 * @param {{ id: string, etiqueta: string, valor: string, contexto?: string, estado?: string }[]} cifras - las cifras.
 * @returns {{ id: string, etiqueta: string, valor: string, contexto?: string, estado?: string }[]} las mismas.
 */
export function filaDeCifras(cifras) {
  return cifras;
}
