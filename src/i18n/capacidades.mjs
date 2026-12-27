// Propósito : arma la vista por capacidad (ADR 0010, 0013 y 0020): junta bajo cada capacidad la evidencia de cada
//             proyecto, sus artículos y los reportes por área que la prueban, en el orden de la taxonomía, deja fuera la capacidad que no tiene evidencia y marca con
//             sus rutas la que tiene fuentes para una página propia. Reúne también los textos de esa página y sus
//             datos estructurados.
// Entradas  : las capacidades de src/content/capacidades.json y los proyectos de src/content/proyectos/, como los
//             entrega la colección o como se leen del disco; los artículos de src/content/articulos/ (ADR 0012); la
//             persona de src/i18n/persona.mjs, para author; los reportes de src/content/reportes/ (ADR 0020).
// Salidas   : las constantes MINIMO_FUENTES y CAPACIDAD_CON_CARRUSEL y las funciones agruparPorCapacidad, enlacesDeEvidencia,
//             textosDeCapacidad, resumirFuentes y datosEstructuradosDeCapacidad.

import { referenciaPersona } from "./persona.mjs";
import { IDIOMAS, rutasDeCapacidad } from "./textos.mjs";

// Una capacidad tiene página propia desde dos fuentes: con una sola, la página repetiría el caso (ADR 0010).
export const MINIMO_FUENTES = 2;
// La única capacidad cuya página muestra el carrusel de reportes por área (ADR 0020).
export const CAPACIDAD_CON_CARRUSEL = "bi-visualization";

// Un ADR se nombra por el número con que empieza su archivo, como en el índice del repo.
const PATRON_NUMERO_ADR = /(\d{4})-[^/]+\.md$/;

/**
 * @typedef {object} Evidencia lo que no cambia con el idioma en la evidencia de una capacidad.
 * @property {string} capacidad - el id de la capacidad en la taxonomía.
 * @property {string[]} adrs - las rutas de sus ADR en el repo del proyecto.
 * @property {string[]} codigo - las rutas de su código en el repo; una carpeta termina en /.
 * @property {string} [grafico] - el mini gráfico que la acompaña en el inicio.
 * @property {import("astro").ImageMetadata} [captura] - la captura que la acompaña en el caso.
 */

/**
 * @typedef {object} TextosDeEvidencia los textos de una evidencia en un idioma.
 * @property {string[]} desarrollos - lo que se desarrolló, para la tarjeta del inicio, con marcadores.
 * @property {string} construido - lo construido, en una línea.
 * @property {string} decision - la decisión que se tomó.
 * @property {string} alternativa - la alternativa que se descartó y por qué.
 * @property {string} detalle - el detalle que va en el caso.
 * @property {string} pruebaCifra - la cifra de la prueba, con marcadores.
 * @property {string} pruebaTexto - el texto que acompaña a la cifra.
 * @property {string} [etiquetaGrafico] - la etiqueta accesible del mini gráfico.
 * @property {{ alt: string, pie: string }} [captura] - el texto alternativo y el pie de la captura.
 */

/**
 * @typedef {Evidencia & { proyecto: string, clave: string, nombreCorto: string, area: string, textos: TextosDeEvidencia }}
 *   EvidenciaDeLaVista una evidencia con su proyecto, su clave, su nombre corto y, en el idioma de la vista, el área del
 *   proyecto y sus textos.
 */

/**
 * @typedef {object} FuenteDeEvidencia un proyecto, con su id, en la forma que la vista necesita.
 * @property {string} id - el id del proyecto.
 * @property {{ clave: string, evidencias: Evidencia[] }} comun - su clave y su evidencia.
 * @property {{ area: string, evidencias: TextosDeEvidencia[] }} en - su área y los textos de su evidencia en inglés.
 * @property {{ area: string, evidencias: TextosDeEvidencia[] }} es - su área y los textos de su evidencia en español.
 */

/**
 * Lista la evidencia de un proyecto, cada una con su proyecto, su clave y sus textos en un idioma.
 * @param {FuenteDeEvidencia} proyecto - el proyecto con su id.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @param {Set<string>} idsValidos - los ids de la taxonomía.
 * @returns {EvidenciaDeLaVista[]} la evidencia del proyecto, en el orden de su archivo.
 * @throws {Error} si una evidencia nombra una capacidad fuera de la taxonomía o si el proyecto repite una.
 */
function evidenciasDe(proyecto, idioma, idsValidos) {
  const vistas = new Set();
  return proyecto.comun.evidencias.map((evidencia, posicion) => {
    if (!idsValidos.has(evidencia.capacidad)) {
      throw new Error(`Capacidad inválida en el proyecto ${proyecto.id}: ${evidencia.capacidad}`);
    }
    if (vistas.has(evidencia.capacidad)) {
      throw new Error(`Capacidad repetida en el proyecto ${proyecto.id}: ${evidencia.capacidad}`);
    }
    vistas.add(evidencia.capacidad);
    return {
      ...evidencia,
      proyecto: proyecto.id,
      clave: proyecto.comun.clave,
      nombreCorto: proyecto[idioma].nombreCorto,
      area: proyecto[idioma].area,
      textos: proyecto[idioma].evidencias[posicion],
    };
  });
}

/**
 * @typedef {object} ReporteComoFuente un reporte por área en la forma que la vista necesita.
 * @property {string} slug - el slug del reporte.
 * @property {{ evidencias: { capacidad: string }[] }} comun - las capacidades que prueba.
 */

/**
 * Lista los reportes por área que prueban cada capacidad.
 * @param {ReporteComoFuente[]} reportes - los reportes, cada uno con su slug.
 * @param {Set<string>} idsValidos - los ids de la taxonomía.
 * @returns {Map<string, string[]>} los slugs de los reportes de cada capacidad.
 * @throws {Error} si un reporte nombra una capacidad fuera de la taxonomía.
 */
function reportesPorCapacidad(reportes, idsValidos) {
  const porCapacidad = new Map();
  for (const { slug, comun } of reportes) {
    for (const { capacidad } of comun.evidencias) {
      if (!idsValidos.has(capacidad)) {
        throw new Error(`Capacidad inválida en el reporte ${slug}: ${capacidad}`);
      }
      porCapacidad.set(capacidad, [...(porCapacidad.get(capacidad) ?? []), slug]);
    }
  }
  return porCapacidad;
}

/**
 * @typedef {object} ArticuloDeLaVista un artículo en la forma que la vista necesita, ya en el idioma de la vista.
 * @property {string} capacidad - el id de la capacidad que explica.
 * @property {string} titulo - su título, con las cifras resueltas.
 * @property {string} url - su ruta en el idioma de la vista.
 * @property {string} [entradilla] - su entradilla, con las cifras resueltas.
 * @property {string} [minutos] - su tiempo de lectura, ya escrito.
 */

/**
 * @typedef {object} CapacidadDeLaVista una capacidad con evidencia, en el idioma de la vista.
 * @property {string} id - el id de la capacidad en la taxonomía.
 * @property {string} nombre - su nombre, el mismo en los dos idiomas.
 * @property {string} icono - el nombre de su ícono en src/i18n/iconos.mjs.
 * @property {string} descripcion - su línea en el idioma de la vista.
 * @property {EvidenciaDeLaVista[]} evidencias - la evidencia de cada proyecto que la prueba.
 * @property {ArticuloDeLaVista[]} articulos - los artículos que la explican, en su orden.
 * @property {string[]} reportes - los slugs de los reportes por área que la prueban.
 * @property {number} fuentes - cuántas fuentes la prueban: cada evidencia de un proyecto, cada reporte y cada
 *   artículo.
 * @property {Record<string, string> | null} pagina - la ruta de su página en cada idioma; null sin fuentes para ella.
 */

/**
 * Junta la evidencia de los proyectos bajo cada capacidad, en un idioma, con los artículos que la explican y los
 * reportes por área que la prueban, y le da
 * página a la que llega a MINIMO_FUENTES. Una capacidad sin evidencia no sale: la taxonomía puede declararla
 * (governance, ai) antes de que haya algo que la pruebe.
 * @param {{ id: string, orden: number, nombre: string, icono: string, en: { descripcion: string }, es: { descripcion: string } }[]} capacidades - la taxonomía.
 * @param {FuenteDeEvidencia[]} proyectos - cada proyecto con su id.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @param {ArticuloDeLaVista[]} [articulos] - los artículos del idioma, en su orden; sin ellos, ninguna lleva artículo.
 * @param {ReporteComoFuente[]} [reportes] - los reportes por área; sin ellos, ninguna lleva reporte.
 * @returns {CapacidadDeLaVista[]} las capacidades con evidencia, en el orden de la taxonomía.
 * @throws {Error} si el idioma no está en IDIOMAS, si una evidencia es inválida (ver evidenciasDe) o si un artículo
 *   o un reporte nombra una capacidad fuera de la taxonomía.
 */
export function agruparPorCapacidad(capacidades, proyectos, idioma, articulos = [], reportes = []) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en agruparPorCapacidad: ${idioma}`);
  }
  const idsValidos = new Set(capacidades.map((capacidad) => capacidad.id));
  const ajeno = articulos.find((articulo) => !idsValidos.has(articulo.capacidad));
  if (ajeno) {
    throw new Error(`Capacidad inválida en el artículo ${ajeno.url}: ${ajeno.capacidad}`);
  }
  const evidencias = proyectos.flatMap((proyecto) => evidenciasDe(proyecto, idioma, idsValidos));
  const deReportes = reportesPorCapacidad(reportes, idsValidos);
  return [...capacidades]
    .sort((una, otra) => una.orden - otra.orden)
    .map((capacidad) => {
      const propias = evidencias.filter((evidencia) => evidencia.capacidad === capacidad.id);
      const explicaciones = articulos.filter((articulo) => articulo.capacidad === capacidad.id);
      const porArea = deReportes.get(capacidad.id) ?? [];
      const fuentes = propias.length + porArea.length + explicaciones.length;
      return {
        id: capacidad.id,
        nombre: capacidad.nombre,
        icono: capacidad.icono,
        descripcion: capacidad[idioma].descripcion,
        evidencias: propias,
        articulos: explicaciones,
        reportes: porArea,
        fuentes,
        pagina: fuentes >= MINIMO_FUENTES ? rutasDeCapacidad(capacidad.id) : null,
      };
    })
    .filter((capacidad) => capacidad.evidencias.length > 0);
}

/**
 * Arma la URL de un archivo o una carpeta en la rama principal de un repo: GitHub sirve las carpetas en tree y los
 * archivos en blob.
 * @param {string} repo - la URL del repo.
 * @param {string} ruta - la ruta relativa a la raíz del repo; termina en / si es una carpeta.
 * @returns {string} la URL en GitHub.
 */
function urlEnElRepo(repo, ruta) {
  const vista = ruta.endsWith("/") ? "tree" : "blob";
  return `${repo}/${vista}/main/${ruta}`;
}

/**
 * Arma los enlaces de una evidencia al repo de su proyecto: cada ADR nombrado por su número y cada archivo o carpeta
 * de código por su ruta.
 * @param {Evidencia} evidencia - la evidencia, con sus rutas de ADR y de código.
 * @param {string} repo - la URL del repo del proyecto.
 * @returns {{ registros: { nombre: string, url: string }[], archivos: { nombre: string, url: string }[] }} los
 *   enlaces a los ADR y al código, en el orden de la evidencia.
 */
export function enlacesDeEvidencia(evidencia, repo) {
  return {
    registros: evidencia.adrs.map((ruta) => ({
      nombre: `ADR ${PATRON_NUMERO_ADR.exec(ruta)?.[1] ?? ruta}`,
      url: urlEnElRepo(repo, ruta),
    })),
    archivos: evidencia.codigo.map((ruta) => ({ nombre: ruta, url: urlEnElRepo(repo, ruta) })),
  };
}

// Los textos de interfaz de la página de una capacidad (ADR 0013); {capacidad}, {proyecto}, {descripcion}, {fuentes} y
// {lista} se reemplazan al armarla.
const TEXTOS_CAPACIDAD = {
  en: {
    etiqueta: "Capability",
    tituloPagina: "{capacidad}: Jurgen Maldonado",
    descripcion: "{descripcion} {fuentes}, with the decision records and the code behind it.",
    volver: "All capabilities",
    fuentes: "Evidence from {lista}",
    proyecto: ["project", "projects"],
    reporte: ["report", "reports"],
    articulo: ["article", "articles"],
    conjuncion: "and",
    enProyectos: "In the projects",
    articulos: "Articles",
    otras: "Other capabilities",
    etiquetas: {
      construido: "Built",
      decision: "Decision",
      alternativa: "Ruled out",
      prueba: "Proof",
      adrs: "Decision records:",
      codigo: "Code:",
    },
    verCaso: "The {capacidad} block in the {proyecto} case study",
    todaLaEvidencia: "All evidence",
    todaLaEvidenciaDe: "All {capacidad} evidence",
  },
  es: {
    etiqueta: "Capacidad",
    tituloPagina: "{capacidad}: Jurgen Maldonado",
    descripcion: "{descripcion} {fuentes}, con los registros de decisión y el código que la respaldan.",
    volver: "Todas las capacidades",
    fuentes: "Evidencia de {lista}",
    proyecto: ["proyecto", "proyectos"],
    reporte: ["reporte", "reportes"],
    articulo: ["artículo", "artículos"],
    conjuncion: "y",
    enProyectos: "En los proyectos",
    articulos: "Artículos",
    otras: "Otras capacidades",
    etiquetas: {
      construido: "Construido",
      decision: "Decisión",
      alternativa: "Descartado",
      prueba: "Prueba",
      adrs: "Registros de decisión:",
      codigo: "Código:",
    },
    verCaso: "El bloque {capacidad} en el caso {proyecto}",
    todaLaEvidencia: "Toda la evidencia",
    todaLaEvidenciaDe: "Toda la evidencia de {capacidad}",
  },
};

/**
 * Devuelve los textos de interfaz de la página de una capacidad en un idioma.
 * @param {string} idioma - en o es.
 * @returns {typeof TEXTOS_CAPACIDAD.en} los textos.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function textosDeCapacidad(idioma) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en textosDeCapacidad: ${idioma}`);
  }
  return TEXTOS_CAPACIDAD[/** @type {"en" | "es"} */ (idioma)];
}

/**
 * Escribe de qué fuentes sale la evidencia de una capacidad, como «Evidence from 1 project and 1 article».
 * @param {{ evidencias: unknown[], articulos: unknown[], reportes?: unknown[] }} capacidad - la capacidad de la vista:
 *   una evidencia por proyecto, sus reportes y sus artículos.
 * @param {string} idioma - en o es.
 * @returns {string} la frase, sin punto final; omite la parte que no tiene fuentes.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function resumirFuentes(capacidad, idioma) {
  const textos = textosDeCapacidad(idioma);
  const partes = [
    [capacidad.evidencias.length, textos.proyecto],
    [(capacidad.reportes ?? []).length, textos.reporte],
    [capacidad.articulos.length, textos.articulo],
  ]
    .filter(([cantidad]) => cantidad > 0)
    .map(([cantidad, formas]) => `${cantidad} ${cantidad === 1 ? formas[0] : formas[1]}`);
  const lista = [partes.slice(0, -1).join(", "), ...partes.slice(-1)].filter(Boolean).join(` ${textos.conjuncion} `);
  return textos.fuentes.replace("{lista}", lista);
}

/**
 * Arma los datos estructurados de la página de una capacidad (schema.org CollectionPage), listos para un script
 * application/ld+json: la capacidad como tema y sus fuentes como lista, en el orden de la página.
 * @param {{ nombre: string, descripcion: string, idioma: string, url: string, sitio: string,
 *   partes: { nombre: string, url: string }[] }} pagina - el nombre y la descripción de la capacidad, el idioma, las
 *   URL absolutas de la página y del sitio, y cada fuente con su nombre y su URL absoluta.
 * @returns {string} el JSON, con «<» escapado para que el texto no pueda cerrar el script.
 */
export function datosEstructuradosDeCapacidad({ nombre, descripcion, idioma, url, sitio, partes }) {
  const datos = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: nombre,
    description: descripcion,
    inLanguage: idioma,
    url,
    about: { "@type": "Thing", name: nombre },
    author: referenciaPersona(sitio),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: partes.map((parte, posicion) => ({
        "@type": "ListItem",
        position: posicion + 1,
        name: parte.nombre,
        url: parte.url,
      })),
    },
  };
  return JSON.stringify(datos).replaceAll("<", "\\u003c");
}
