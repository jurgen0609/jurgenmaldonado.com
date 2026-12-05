// Propósito : entrega el contenido del inicio en un idioma, la taxonomía de capacidades y los proyectos, tipados por
//             el esquema de su colección.
// Entradas  : las colecciones inicio, capacidades y proyectos de src/content.config.mjs.
// Salidas   : las funciones contenidoDe, proyectoDe, capacidadesDelSitio y proyectosDelSitio.

import { getCollection, getEntry } from "astro:content";

/**
 * Lee el contenido del inicio en un idioma.
 * @param {"en" | "es"} idioma - el idioma de la página.
 * @returns el contenido validado por el esquema de la colección.
 * @throws {Error} si la colección no tiene ese idioma.
 */
export async function contenidoDe(idioma) {
  const entrada = await getEntry("inicio", idioma);
  if (!entrada) {
    throw new Error(`Contenido inválido en la colección inicio: falta el idioma ${idioma}`);
  }
  return entrada.data;
}

/**
 * Lee un proyecto: sus datos comunes y sus textos en los dos idiomas.
 * @param {string} id - el id del proyecto, el nombre de su archivo en src/content/proyectos.
 * @returns el proyecto validado por el esquema de la colección.
 * @throws {Error} si la colección no tiene ese proyecto.
 */
export async function proyectoDe(id) {
  const entrada = await getEntry("proyectos", id);
  if (!entrada) {
    throw new Error(`Proyecto inválido en la colección proyectos: ${id}`);
  }
  return entrada.data;
}

/**
 * Lee la taxonomía de capacidades (ADR 0010), en la forma que recibe agruparPorCapacidad.
 * @returns las capacidades validadas por el esquema de la colección, cada una con su id.
 */
export async function capacidadesDelSitio() {
  const entradas = await getCollection("capacidades");
  return entradas.map((entrada) => entrada.data);
}

/**
 * Lee todos los proyectos, cada uno con su id, en la forma que recibe agruparPorCapacidad.
 * @returns los proyectos validados por el esquema de la colección, en el orden de su clave (P1, P2 y P10).
 */
export async function proyectosDelSitio() {
  const entradas = await getCollection("proyectos");
  return entradas
    .map((entrada) => ({ id: entrada.id, ...entrada.data }))
    .sort((uno, otro) => uno.comun.clave.localeCompare(otro.comun.clave, "en", { numeric: true }));
}
