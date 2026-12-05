// Propósito : reúne los textos de interfaz del sitio por idioma, las rutas de cada página en los dos idiomas
//             y los enlaces externos.
// Entradas  : ninguna.
// Salidas   : las constantes IDIOMAS, RUTAS_INICIO, ENLACES y TEXTOS, y la función textosDe.

export const IDIOMAS = ["en", "es"];

export const RUTAS_INICIO = { en: "/", es: "/es/" };

export const ENLACES = {
  repoP1: "https://github.com/jurgen0609/itsm-analytics-e2e",
  perfilGithub: "https://github.com/jurgen0609",
  correo: "contacto@jurgenmaldonado.com",
};

export const TEXTOS = {
  en: {
    tituloPagina: "Jurgen Maldonado: BI and Analytics Engineer",
    descripcion:
      "BI and Analytics Engineer. Data pipelines from the API to the dashboard, with quality rules and control figures.",
    saltarAlContenido: "Skip to content",
    nombreOtroIdioma: "Español",
    etiquetaOtroIdioma: "Ver esta página en español",
    etiquetaNavegacion: "Language and display",
    modoClaro: "Light mode",
    rol: "BI / Analytics Engineer",
    promesa: "From the API to the dashboard.",
    intro:
      "I build data pipelines end to end: ingestion, data quality, dimensional modeling and Power BI reports, with automated checks at every step.",
    tituloProyecto: "Featured project",
    nombreProyecto: "ITSM analytics, end to end",
    resumenProyecto:
      "A simulated ITSM API feeds a SQL Server warehouse with hash-versioned raw data, declarative quality rules and a control figure. A six-page Power BI report reads the gold layer, and CI runs a QA gate on every change.",
    verCodigo: "Code on GitHub",
    tituloContacto: "Contact",
    licencia: "Site code under the MIT license. Content and brand: all rights reserved.",
  },
  es: {
    tituloPagina: "Jurgen Maldonado: BI and Analytics Engineer",
    descripcion:
      "BI and Analytics Engineer. Pipelines de datos de la API al tablero, con reglas de calidad y cifras de control.",
    saltarAlContenido: "Saltar al contenido",
    nombreOtroIdioma: "English",
    etiquetaOtroIdioma: "View this page in English",
    etiquetaNavegacion: "Idioma y vista",
    modoClaro: "Modo claro",
    rol: "BI / Analytics Engineer",
    promesa: "De la API al tablero.",
    intro:
      "Construyo pipelines de datos de punta a punta: ingesta, calidad de datos, modelado dimensional y reportes en Power BI, con verificaciones automáticas en cada paso.",
    tituloProyecto: "Proyecto destacado",
    nombreProyecto: "Analítica ITSM, de punta a punta",
    resumenProyecto:
      "Una API ITSM simulada alimenta un almacén en SQL Server con datos crudos versionados por hash, reglas de calidad declarativas y una cifra de control. Un reporte de Power BI de seis páginas lee la capa gold, y el CI corre un gate de QA en cada cambio.",
    verCodigo: "Código en GitHub",
    tituloContacto: "Contacto",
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
