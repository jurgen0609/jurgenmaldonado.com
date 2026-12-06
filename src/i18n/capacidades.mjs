// Propósito : arma la vista por capacidad (ADR 0010): junta bajo cada capacidad la evidencia de cada fuente y su
//             artículo, en el orden de la taxonomía, y deja fuera la capacidad que no tiene evidencia.
// Entradas  : las capacidades de src/content/capacidades.json y los proyectos de src/content/proyectos/, como los
//             entrega la colección o como se leen del disco; los artículos de src/content/articulos/ (ADR 0012).
// Salidas   : las funciones agruparPorCapacidad y enlacesDeEvidencia.

import { IDIOMAS } from "./textos.mjs";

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
 * @typedef {Evidencia & { proyecto: string, clave: string, textos: TextosDeEvidencia }} EvidenciaDeLaVista una
 *   evidencia con su proyecto, la clave del proyecto y sus textos en el idioma de la vista.
 */

/**
 * @typedef {object} FuenteDeEvidencia un proyecto, con su id, en la forma que la vista necesita.
 * @property {string} id - el id del proyecto.
 * @property {{ clave: string, evidencias: Evidencia[] }} comun - su clave y su evidencia.
 * @property {{ evidencias: TextosDeEvidencia[] }} en - los textos de su evidencia en inglés.
 * @property {{ evidencias: TextosDeEvidencia[] }} es - los textos de su evidencia en español.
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
      textos: proyecto[idioma].evidencias[posicion],
    };
  });
}

/**
 * @typedef {object} ArticuloDeLaVista un artículo en la forma que la vista necesita, ya en el idioma de la vista.
 * @property {string} capacidad - el id de la capacidad que explica.
 * @property {string} titulo - su título, con las cifras resueltas.
 * @property {string} url - su ruta en el idioma de la vista.
 */

/**
 * Junta la evidencia de los proyectos bajo cada capacidad, en un idioma, con el primer artículo que la explica. Una
 * capacidad sin evidencia no sale: la taxonomía puede declararla (governance, ai) antes de que haya algo que la pruebe.
 * @param {{ id: string, orden: number, nombre: string, en: { descripcion: string }, es: { descripcion: string } }[]} capacidades - la taxonomía.
 * @param {FuenteDeEvidencia[]} proyectos - cada proyecto con su id.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @param {ArticuloDeLaVista[]} [articulos] - los artículos del idioma, en su orden; sin ellos, ninguna lleva artículo.
 * @returns {{ id: string, nombre: string, descripcion: string, evidencias: EvidenciaDeLaVista[], articulo: ArticuloDeLaVista | null }[]}
 *   las capacidades con evidencia, en el orden de la taxonomía.
 * @throws {Error} si el idioma no está en IDIOMAS, si una evidencia es inválida (ver evidenciasDe) o si un artículo
 *   nombra una capacidad fuera de la taxonomía.
 */
export function agruparPorCapacidad(capacidades, proyectos, idioma, articulos = []) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en agruparPorCapacidad: ${idioma}`);
  }
  const idsValidos = new Set(capacidades.map((capacidad) => capacidad.id));
  const ajeno = articulos.find((articulo) => !idsValidos.has(articulo.capacidad));
  if (ajeno) {
    throw new Error(`Capacidad inválida en el artículo ${ajeno.url}: ${ajeno.capacidad}`);
  }
  const evidencias = proyectos.flatMap((proyecto) => evidenciasDe(proyecto, idioma, idsValidos));
  return [...capacidades]
    .sort((una, otra) => una.orden - otra.orden)
    .map((capacidad) => ({
      id: capacidad.id,
      nombre: capacidad.nombre,
      descripcion: capacidad[idioma].descripcion,
      evidencias: evidencias.filter((evidencia) => evidencia.capacidad === capacidad.id),
      articulo: articulos.find((articulo) => articulo.capacidad === capacidad.id) ?? null,
    }))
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
