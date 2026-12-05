// Propósito : arma la vista por capacidad (ADR 0010): junta bajo cada capacidad la evidencia de cada fuente, en el
//             orden de la taxonomía, y deja fuera la capacidad que no tiene evidencia.
// Entradas  : las capacidades de src/content/capacidades.json y los proyectos de src/content/proyectos/, como los
//             entrega la colección o como se leen del disco.
// Salidas   : la función agruparPorCapacidad.

import { IDIOMAS } from "./textos.mjs";

/**
 * Lista la evidencia de un proyecto, cada una con su proyecto, su clave y sus textos en un idioma.
 * @param {{ id: string, comun: object, en: object, es: object }} proyecto - el proyecto con su id.
 * @param {string} idioma - en o es.
 * @param {Set<string>} idsValidos - los ids de la taxonomía.
 * @returns {object[]} la evidencia del proyecto, en el orden de su archivo.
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
 * Junta la evidencia de los proyectos bajo cada capacidad, en un idioma. Una capacidad sin evidencia no sale: la
 * taxonomía puede declararla (governance, ai) antes de que haya algo que la pruebe.
 * @param {{ id: string, orden: number, nombre: string, en: { descripcion: string }, es: { descripcion: string } }[]} capacidades - la taxonomía.
 * @param {{ id: string, comun: object, en: object, es: object }[]} proyectos - cada proyecto con su id.
 * @param {string} idioma - en o es.
 * @returns {{ id: string, nombre: string, descripcion: string, evidencias: object[] }[]} las capacidades con
 *   evidencia, en el orden de la taxonomía.
 * @throws {Error} si el idioma no está en IDIOMAS, o si una evidencia es inválida (ver evidenciasDe).
 */
export function agruparPorCapacidad(capacidades, proyectos, idioma) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en agruparPorCapacidad: ${idioma}`);
  }
  const idsValidos = new Set(capacidades.map((capacidad) => capacidad.id));
  const evidencias = proyectos.flatMap((proyecto) => evidenciasDe(proyecto, idioma, idsValidos));
  return [...capacidades]
    .sort((una, otra) => una.orden - otra.orden)
    .map((capacidad) => ({
      id: capacidad.id,
      nombre: capacidad.nombre,
      descripcion: capacidad[idioma].descripcion,
      evidencias: evidencias.filter((evidencia) => evidencia.capacidad === capacidad.id),
    }))
    .filter((capacidad) => capacidad.evidencias.length > 0);
}
