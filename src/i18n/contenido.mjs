// Propósito : entrega el contenido del inicio en un idioma, tipado por el esquema de la colección.
// Entradas  : la colección inicio de src/content.config.mjs.
// Salidas   : la función contenidoDe.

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
