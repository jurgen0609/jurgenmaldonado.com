// Propósito : fija en un solo lugar la foto de la persona, que el hero muestra y los datos estructurados citan.
// Entradas  : src/assets/persona/jurgen.png, el recorte con fondo transparente y sin metadatos.
// Salidas   : FOTO_PERSONA y la función urlDeFoto.

import { getImage } from "astro:assets";

import FOTO_PERSONA from "../assets/persona/jurgen.png";

export { FOTO_PERSONA };

/**
 * Publica la foto en WebP, con su transparencia, y devuelve su URL absoluta para el Person de schema.org.
 * @param {URL | undefined} sitio - la URL del sitio (Astro.site), base de la URL absoluta.
 * @returns {Promise<string>} la URL absoluta de la foto.
 * @throws {TypeError} si el sitio no declara su URL, sin la que la ruta de la foto no se vuelve absoluta.
 */
export async function urlDeFoto(sitio) {
  const foto = await getImage({ src: FOTO_PERSONA, format: "webp" });
  return new URL(foto.src, sitio).href;
}
