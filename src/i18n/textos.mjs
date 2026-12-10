// Propósito : reúne los textos de interfaz del sitio por idioma, las rutas de cada página en los dos idiomas
//             y los enlaces externos.
// Entradas  : ninguna.
// Salidas   : las constantes IDIOMAS, IDIOMA_PREDETERMINADO, RUTAS_INICIO, RUTAS_SOBRE_MI, RUTAS_COMO_TRABAJO, RUTAS_CV, RUTAS_PDF_CV,
//             ENLACES, ANCLAS, ANCLAS_CASO, NIVELES, TEXTOS_CARRUSEL, TEXTOS_FICHA y TEXTOS, y las funciones rutasDeProyecto,
//             rutasDeCapacidad, rutasDeReporte y textosDe.

export const IDIOMAS = ["es", "en"];
// El idioma de la raíz, sin prefijo, y el de x-default; el inglés vive en /en/ (ADR 0016).
export const IDIOMA_PREDETERMINADO = "es";

/** @type {Record<string, string>} */
export const RUTAS_INICIO = { en: "/en/", es: "/" };

// El id de P1 en la colección proyectos: el nombre de su archivo y de su repo.
export const PROYECTO_P1 = "itsm-analytics-e2e";

// Carpeta de las páginas de proyecto en cada idioma; cada proyecto suma su id (ADR 0008).
const CARPETAS_PROYECTOS = { en: "/en/projects/", es: "/proyectos/" };

/**
 * Devuelve la ruta de la página de un proyecto en cada idioma.
 * @param {string} id - el id del proyecto en la colección proyectos.
 * @returns {Record<string, string>} la ruta por idioma.
 */
export function rutasDeProyecto(id) {
  return Object.fromEntries(IDIOMAS.map((codigo) => [codigo, `${CARPETAS_PROYECTOS[codigo]}${id}/`]));
}

// Carpeta de las páginas por capacidad en cada idioma: se traduce la carpeta y no el id (ADR 0010).
const CARPETAS_CAPACIDADES = { en: "/en/capabilities/", es: "/capacidades/" };

/**
 * Devuelve la ruta de la página de una capacidad en cada idioma.
 * @param {string} id - el id de la capacidad en la taxonomía.
 * @returns {Record<string, string>} la ruta por idioma.
 */
export function rutasDeCapacidad(id) {
  return Object.fromEntries(IDIOMAS.map((codigo) => [codigo, `${CARPETAS_CAPACIDADES[codigo]}${id}/`]));
}

// Carpeta de las fichas de los reportes por área en cada idioma; cada ficha suma su slug (ADR 0020).
export const CARPETAS_REPORTES = { en: "/en/reports/", es: "/reportes/" };

/**
 * Devuelve la ruta de la ficha de un reporte en cada idioma.
 * @param {string} slug - el slug del reporte, la carpeta que tiene en bi-report-gallery.
 * @returns {Record<string, string>} la ruta por idioma.
 */
export function rutasDeReporte(slug) {
  return Object.fromEntries(IDIOMAS.map((codigo) => [codigo, `${CARPETAS_REPORTES[codigo]}${slug}/`]));
}

// Las páginas sueltas de S2d (ADR 0011): en español la carpeta es el slug y se traduce.
/** @type {Record<string, string>} */
export const RUTAS_SOBRE_MI = { en: "/en/about/", es: "/sobre-mi/" };
/** @type {Record<string, string>} */
export const RUTAS_COMO_TRABAJO = { en: "/en/how-i-work/", es: "/como-trabajo/" };
/** @type {Record<string, string>} */
export const RUTAS_CV = { en: "/en/cv/", es: "/cv/" };
// El PDF del CV en cada idioma, que genera herramientas/cv-pdf.mjs en public/.
export const NOMBRE_PDF_CV = "jurgen-maldonado-cv.pdf";
/** @type {Record<string, string>} */
export const RUTAS_PDF_CV = { en: `${RUTAS_CV.en}${NOMBRE_PDF_CV}`, es: `${RUTAS_CV.es}${NOMBRE_PDF_CV}` };
// La tarjeta para redes de cada idioma, que dibuja herramientas/og.mjs en public/ (ADR 0014).
/** @type {Record<string, string>} */
export const RUTAS_OG = { en: "/og/en.png", es: "/og/es.png" };
// El tamaño que recomiendan las redes para una imagen grande, en proporción 1,91 a 1.
export const MEDIDAS_OG = { ancho: 1200, alto: 630 };
// El idioma y la región de cada página para Open Graph: el español es el de Perú.
/** @type {Record<string, string>} */
export const LOCALES_OG = { en: "en_US", es: "es_PE" };

export const ENLACES = {
  perfilGithub: "https://github.com/jurgen0609",
  perfilLinkedin: "https://www.linkedin.com/in/jurgenmaldonado/",
  correo: "contacto@jurgenmaldonado.com",
};

// Anclas de las secciones del inicio, compartidas por la cabecera y los componentes.
export const ANCLAS = {
  stack: "stack",
  capacidades: "capacidades",
  proyectos: "proyectos",
  articulos: "articulos",
  reportes: "reportes",
  contacto: "contacto",
};

// Anclas estables de las secciones del caso: el inicio y los artículos enlazan a ellas. Dentro de capacidades, cada
// bloque lleva el id de su capacidad (#data-quality), que es el ancla de la tarjeta del inicio.
export const ANCLAS_CASO = { reporte: "reporte", video: "video", capacidades: "capacidades" };

// El nivel de un reporte: para quién decide. El orden de las claves es el de lectura, del directorio al turno.
export const NIVELES = {
  en: { estrategico: "Strategic", tactico: "Tactical", operativo: "Operational" },
  es: { estrategico: "Estratégico", tactico: "Táctico", operativo: "Operativo" },
};

// Los textos del carrusel de reportes por área, de su tarjeta y de los destacados de cada capacidad; {n} y {total} los
// escribe el contador.
export const TEXTOS_CARRUSEL = {
  en: {
    seccion: "Reports by area",
    titulo: "Each report, designed for whoever reads it",
    introduccion:
      "One report per business area, at the level of whoever decides: strategic for the board, tactical for management, operational for the shift. Each one answers its question in 5 seconds, without a click.",
    grupoFiltro: "Filter the reports by level",
    todos: "All",
    lista: "Reports by area",
    anterior: "Previous report",
    siguiente: "Next report",
    contador: "{n} of {total}",
    repo: "Code and data for the reports by area on GitHub",
    nivelTarjeta: { estrategico: "Strategic level", tactico: "Tactical level", operativo: "Operational level" },
    verFicha: "See the details",
    verCaso: "See the case study",
    destacados: {
      lista: "Projects and reports that prove {capacidad}",
      anterior: "Previous in {capacidad}",
      siguiente: "Next in {capacidad}",
    },
  },
  es: {
    seccion: "Reportes por área",
    titulo: "Cada reporte, diseñado para quien lo lee",
    introduccion:
      "Un reporte por área de negocio, al nivel de quien decide: estratégico para el directorio, táctico para la gerencia, operativo para el turno. Cada uno responde su pregunta en 5 segundos, sin hacer un clic.",
    grupoFiltro: "Filtrar los reportes por nivel",
    todos: "Todos",
    lista: "Reportes por área",
    anterior: "Reporte anterior",
    siguiente: "Reporte siguiente",
    contador: "{n} de {total}",
    repo: "Código y datos de los reportes por área en GitHub",
    nivelTarjeta: { estrategico: "Nivel estratégico", tactico: "Nivel táctico", operativo: "Nivel operativo" },
    verFicha: "Ver la ficha",
    verCaso: "Ver el caso",
    destacados: {
      lista: "Proyectos y reportes que prueban {capacidad}",
      anterior: "Anterior en {capacidad}",
      siguiente: "Siguiente en {capacidad}",
    },
  },
};

// Los textos de la ficha de un reporte que no dependen del reporte; {n}, {cuadran} y {total} se reemplazan al armarla.
export const TEXTOS_FICHA = {
  en: {
    volver: "Reports by area",
    etiquetaPregunta: "The 5-second question",
    notaRespuesta: "Answered on the first page, without a click.",
    meta: { audiencia: "Audience", nivel: "Level", area: "Area", sector: "Sector" },
    cifrasTitulo: "The figures, with their source",
    cifrasNota: "Each figure links to the README line it comes from, at the published commit.",
    fuente: "README, line {n}",
    decisionesTitulo: "Decisions",
    verificacionTitulo: "How it was verified",
    cuadreCifra: "{cuadran} of {total}",
    cuadreEtiqueta: "control figures tie out",
    pruebas: {
      cuadre: "The model tie-out",
      gate: "The quality gate",
      servicio: "The test in the service",
      spec: "The report spec",
    },
    repo: "See the code on GitHub",
    todos: "All reports by area",
  },
  es: {
    volver: "Reportes por área",
    etiquetaPregunta: "La pregunta de los 5 segundos",
    notaRespuesta: "Se responde en la primera página, sin hacer un clic.",
    meta: { audiencia: "Audiencia", nivel: "Nivel", area: "Área", sector: "Sector" },
    cifrasTitulo: "Las cifras, con su fuente",
    cifrasNota: "Cada cifra enlaza a la línea del README de la que sale, en el commit publicado.",
    fuente: "README, línea {n}",
    decisionesTitulo: "Decisiones",
    verificacionTitulo: "Cómo se verificó",
    cuadreCifra: "{cuadran} de {total}",
    cuadreEtiqueta: "cifras de control cuadran",
    pruebas: {
      cuadre: "El cuadre del modelo",
      gate: "El gate de calidad",
      servicio: "La prueba en el servicio",
      spec: "La spec del reporte",
    },
    repo: "Ver el código en GitHub",
    todos: "Todos los reportes por área",
  },
};

export const TEXTOS = {
  en: {
    tituloPagina: "Jurgen Maldonado: senior BI and data consultant",
    descripcion:
      "Senior BI and data consultant in Lima, Peru. I lead BI, data and applied AI projects, from the requirement with the business to the solution in production.",
    saltarAlContenido: "Skip to content",
    nombreOtroIdioma: "Español",
    etiquetaOtroIdioma: "Ver esta página en español",
    etiquetaNavegacion: "Sections, language and display",
    navCapacidades: "Capabilities",
    navProyectos: "Projects",
    navSobreMi: "About",
    navCv: "CV",
    pdfCv: "CV in PDF",
    navArticulos: "Writing",
    contactar: "Get in touch",
    modoClaro: "Light mode",
    licencia: "Site code under the MIT license. Content and brand: all rights reserved.",
    metodoDelCaso: "The method behind this project: how I work",
    noEncontradaTitulo: "Page not found",
    noEncontradaTexto:
      "This address doesn't lead to a page on this site. It may have moved, or the link may have a typo.",
    noEncontradaInicio: "Home",
  },
  es: {
    tituloPagina: "Jurgen Maldonado: consultor senior de BI y datos",
    descripcion:
      "Consultor senior de BI y datos en Lima, Perú. Lidero proyectos de BI, datos e IA aplicada, del requerimiento con el negocio a la solución en producción.",
    saltarAlContenido: "Saltar al contenido",
    nombreOtroIdioma: "English",
    etiquetaOtroIdioma: "View this page in English",
    etiquetaNavegacion: "Secciones, idioma y vista",
    navCapacidades: "Capacidades",
    navProyectos: "Proyectos",
    navSobreMi: "Sobre mí",
    navCv: "CV",
    pdfCv: "CV en PDF",
    navArticulos: "Artículos",
    contactar: "Escríbeme",
    modoClaro: "Modo claro",
    licencia: "Código del sitio con licencia MIT. Contenido y marca: todos los derechos reservados.",
    metodoDelCaso: "El método detrás de este proyecto: cómo trabajo",
    noEncontradaTitulo: "Página no encontrada",
    noEncontradaTexto:
      "Esta dirección no lleva a ninguna página del sitio. Puede que se haya movido o que el enlace tenga un error.",
    noEncontradaInicio: "Inicio",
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
