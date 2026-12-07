// Propósito : fija en un solo lugar los datos de la persona que firma el sitio y arma sus datos estructurados
//             (schema.org Person), que el inicio, Sobre mí, los artículos y las páginas de capacidad citan con el
//             mismo @id (ADR 0014).
// Entradas  : los perfiles públicos de src/i18n/textos.mjs; la URL del sitio y la de la foto que pasa cada página.
// Salidas   : NOMBRE_DE_PILA, NOMBRE_PERSONA, referenciaPersona, datosEstructuradosDelInicio y
//             datosEstructuradosDeSobreMi.

import { ENLACES, IDIOMAS } from "./textos.mjs";

export const NOMBRE_DE_PILA = "Jurgen";
export const NOMBRE_PERSONA = `${NOMBRE_DE_PILA} Maldonado`;
const CARGOS = { en: "Senior BI and data consultant", es: "Consultor senior de BI y datos" };
// Los @id cuelgan de la raíz del dominio, así la persona y el sitio son los mismos desde cualquier idioma.
const RUTA_ID_PERSONA = "/#persona";
const RUTA_ID_SITIO = "/#sitio";
const DIRECCION = { "@type": "PostalAddress", addressLocality: "Lima", addressCountry: "PE" };

/**
 * Serializa unos datos estructurados para un script application/ld+json.
 * @param {object} datos - el objeto de schema.org.
 * @returns {string} el JSON, con «<» escapado para que el texto no pueda cerrar el script.
 */
function aJsonLd(datos) {
  return JSON.stringify(datos).replaceAll("<", "\\u003c");
}

/**
 * Devuelve la referencia a la persona para el autor de una página: su @id, su nombre y su URL.
 * @param {string} sitio - la URL absoluta del inicio del idioma de la página.
 * @returns {{ "@type": string, "@id": string, name: string, url: string }} la referencia.
 */
export function referenciaPersona(sitio) {
  return { "@type": "Person", "@id": new URL(RUTA_ID_PERSONA, sitio).href, name: NOMBRE_PERSONA, url: sitio };
}

/**
 * Arma la persona completa: la referencia más su cargo en el idioma, su foto, su ciudad y sus perfiles públicos.
 * @param {string} idioma - en o es.
 * @param {string} sitio - la URL absoluta del inicio del idioma.
 * @param {string} imagen - la URL absoluta de la foto, servida por el sitio.
 * @returns {object} el Person de schema.org.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
function personaCompleta(idioma, sitio, imagen) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en personaCompleta: ${idioma}`);
  }
  return {
    ...referenciaPersona(sitio),
    jobTitle: CARGOS[/** @type {"en" | "es"} */ (idioma)],
    image: imagen,
    address: DIRECCION,
    sameAs: [ENLACES.perfilLinkedin, ENLACES.perfilGithub],
  };
}

/**
 * Arma los datos estructurados del inicio: el sitio (WebSite), publicado por la persona, y la persona completa.
 * @param {{ idioma: string, sitio: string, imagen: string }} pagina - el idioma, la URL absoluta del inicio de ese
 *   idioma y la de la foto.
 * @returns {string} el JSON-LD.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function datosEstructuradosDelInicio({ idioma, sitio, imagen }) {
  const persona = personaCompleta(idioma, sitio, imagen);
  return aJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": new URL(RUTA_ID_SITIO, sitio).href,
        url: new URL("/", sitio).href,
        name: NOMBRE_PERSONA,
        inLanguage: IDIOMAS,
        publisher: { "@id": persona["@id"] },
      },
      persona,
    ],
  });
}

/**
 * Arma los datos estructurados de Sobre mí: una ProfilePage cuya entidad principal es la persona completa.
 * @param {{ idioma: string, url: string, sitio: string, imagen: string }} pagina - el idioma, la URL absoluta de la
 *   página, la del inicio de ese idioma y la de la foto.
 * @returns {string} el JSON-LD.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function datosEstructuradosDeSobreMi({ idioma, url, sitio, imagen }) {
  return aJsonLd({
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url,
    inLanguage: idioma,
    mainEntity: personaCompleta(idioma, sitio, imagen),
  });
}
