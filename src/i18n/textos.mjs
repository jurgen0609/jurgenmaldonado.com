// Propósito : reúne los textos de interfaz del sitio por idioma, las rutas de cada página en los dos idiomas
//             y los enlaces externos.
// Entradas  : ninguna.
// Salidas   : las constantes IDIOMAS, RUTAS_INICIO, ENLACES, ANCLAS y TEXTOS, y las funciones rutasDeProyecto y
//             textosDe.

export const IDIOMAS = ["en", "es"];

/** @type {Record<string, string>} */
export const RUTAS_INICIO = { en: "/", es: "/es/" };

// El id de P1 en la colección proyectos: el nombre de su archivo y de su repo.
export const PROYECTO_P1 = "itsm-analytics-e2e";

// Carpeta de las páginas de proyecto en cada idioma; cada proyecto suma su id (ADR 0008).
const CARPETAS_PROYECTOS = { en: "/projects/", es: "/es/proyectos/" };

/**
 * Devuelve la ruta de la página de un proyecto en cada idioma.
 * @param {string} id - el id del proyecto en la colección proyectos.
 * @returns {Record<string, string>} la ruta por idioma.
 */
export function rutasDeProyecto(id) {
  return Object.fromEntries(IDIOMAS.map((codigo) => [codigo, `${CARPETAS_PROYECTOS[codigo]}${id}/`]));
}

export const ENLACES = {
  repoP1: "https://github.com/jurgen0609/itsm-analytics-e2e",
  reporteP1:
    "https://app.powerbi.com/view?r=eyJrIjoiNTU5M2M2MTYtOWZmZC00OTIyLWJiMWEtNTY3OGRlNWQ5YWRiIiwidCI6IjcwMTVkNGQxLTA2YmMtNDg0MS04NmM3LTBhOWQxMmZiYTgyZiIsImMiOjR9",
  // El registro público de incidentes que usa P1 y su licencia, que pide atribución junto a lo derivado de él.
  datosP1: "https://doi.org/10.24432/C57S4H",
  licenciaDatosP1: "https://creativecommons.org/licenses/by/4.0/",
  perfilGithub: "https://github.com/jurgen0609",
  perfilLinkedin: "https://www.linkedin.com/in/jurgenmaldonado",
  correo: "contacto@jurgenmaldonado.com",
};

// Anclas de las secciones del inicio, compartidas por la cabecera y los componentes.
export const ANCLAS = { stack: "stack", proyectos: "proyectos", contacto: "contacto" };

export const TEXTOS = {
  en: {
    tituloPagina: "Jurgen Maldonado: BI and data engineer",
    descripcion:
      "BI and data engineer in Lima, Peru. Pipelines, warehouses and Power BI reports, from the source system to the dashboard, with a proof at every stage.",
    saltarAlContenido: "Skip to content",
    nombreOtroIdioma: "Español",
    etiquetaOtroIdioma: "Ver esta página en español",
    etiquetaNavegacion: "Sections, language and display",
    navStack: "Stack",
    navProyectos: "Projects",
    contactar: "Get in touch",
    modoClaro: "Light mode",
    licencia: "Site code under the MIT license. Content and brand: all rights reserved.",
  },
  es: {
    tituloPagina: "Jurgen Maldonado: ingeniero de BI y datos",
    descripcion:
      "Ingeniero de BI y datos en Lima, Perú. Pipelines, almacenes de datos y reportes de Power BI, del sistema de origen al tablero, con una prueba en cada etapa.",
    saltarAlContenido: "Saltar al contenido",
    nombreOtroIdioma: "English",
    etiquetaOtroIdioma: "View this page in English",
    etiquetaNavegacion: "Secciones, idioma y vista",
    navStack: "Stack",
    navProyectos: "Proyectos",
    contactar: "Escríbeme",
    modoClaro: "Modo claro",
    licencia: "Código del sitio con licencia MIT. Contenido y marca: todos los derechos reservados.",
  },
};

/**
 * Devuelve los textos de interfaz de un idioma.
 * @param {string} idioma - código del idioma, uno de IDIOMAS.
 * @returns {Record<string, string>} los textos de ese idioma.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function textosDe(idioma) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en textosDe: ${idioma}`);
  }
  return TEXTOS[idioma];
}
