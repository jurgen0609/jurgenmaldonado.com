// Propósito : resuelve en el build los marcadores {id} de la prosa de los artículos con la cifra de P1 en el formato
//             de su idioma (ADR 0007 y 0012), para que ninguna cifra de P1 se escriba a mano en un Markdown.
// Entradas  : cada Markdown que procesa Sätteri, el procesador de Markdown de Astro, con la URL de su archivo; las
//             cifras de src/datos/p1.json por medio de rellenar().
// Salidas   : la fábrica marcadoresDeP1 para mdastPlugins: rellena cada nodo de texto de un artículo, y un marcador
//             desconocido hace fallar el build con el nombre del archivo. El código, en bloque o en línea, no se toca.

import { fileURLToPath } from "node:url";

import { rellenar } from "../i18n/cifras.mjs";

// Solo los artículos llevan marcadores; el idioma es el nombre del archivo dentro de la carpeta del artículo.
const PATRON_ARTICULO = /(?:^|\/)src\/content\/articulos\/[a-z0-9-]+\/(en|es)\.md$/;

/**
 * Devuelve el idioma de un artículo a partir de la ruta de su archivo.
 * @param {string} ruta - la ruta del archivo, con cualquier separador.
 * @returns {string | undefined} en o es; undefined si el archivo no es un artículo.
 */
export function idiomaDeArticulo(ruta) {
  return PATRON_ARTICULO.exec(ruta.replaceAll("\\", "/"))?.[1];
}

/**
 * Fábrica del plugin de Sätteri: devuelve el visitante solo para los artículos.
 * @param {{ fileURL: URL | undefined }} contexto - lo que Sätteri sabe del documento antes de leerlo.
 * @returns {object | null} el plugin, o null si el documento no es un artículo.
 */
export function marcadoresDeP1(contexto) {
  const ruta = contexto.fileURL ? fileURLToPath(contexto.fileURL) : "";
  const idioma = idiomaDeArticulo(ruta);
  if (!idioma) {
    return null;
  }
  return {
    name: "marcadores-de-p1",
    text(nodo, visita) {
      let valor;
      try {
        valor = rellenar(nodo.value, idioma);
      } catch (error) {
        throw new Error(`${error.message}, en ${ruta}`, { cause: error });
      }
      if (valor !== nodo.value) {
        visita.setField(nodo, "value", valor);
      }
    },
  };
}
