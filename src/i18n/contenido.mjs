// Propósito : entrega el contenido del inicio en un idioma y el de un proyecto, tipados por el esquema de su
//             colección.
// Entradas  : las colecciones inicio y proyectos de src/content.config.mjs.
// Salidas   : las funciones contenidoDe y proyectoDe.

import { getEntry } from "astro:content";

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
