// Propósito : arma las tarjetas del carrusel de reportes por área (ADR 0020): los reportes con ficha y los proyectos
//             con nivel, en el orden de lectura, del directorio al turno.
// Entradas  : los proyectos, cada uno con su id, y los reportes, cada uno con su slug, como los entrega
//             src/i18n/contenido.mjs; el idioma; los textos y las rutas de src/i18n/textos.mjs.
// Salidas   : las funciones armarTarjetas, textosDeCarrusel y vistaDelCarrusel.

import { IDIOMAS, NIVELES, rutasDeProyecto, rutasDeReporte, TEXTOS_CARRUSEL } from "./textos.mjs";

/**
 * @typedef {object} TarjetaDeReporte lo que muestra la tarjeta de un reporte en un idioma.
 * @property {string} id - el id del proyecto o el slug del reporte.
 * @property {"estrategico" | "tactico" | "operativo"} nivel - para quién decide; es el valor del filtro.
 * @property {number} orden - el orden dentro del nivel.
 * @property {string} url - el caso del proyecto o la ficha del reporte.
 * @property {string} accion - el texto de la acción de la tarjeta.
 * @property {string} etiquetaNivel - el nivel, escrito.
 * @property {string} area - el área y el sector.
 * @property {string} nombre - el nombre del reporte.
 * @property {string} pregunta - la pregunta que responde.
 * @property {import("astro").ImageMetadata} portada - la captura de su primera página.
 * @property {string} alt - el texto alternativo de la captura.
 */

/**
 * Arma la tarjeta de un proyecto o de un reporte, que comparten los campos que muestra.
 * @param {{ id: string, orden: number, url: string, accion: string, idioma: "en" | "es", comun: object,
 *   propios: { area: string, nombre: string, pregunta: string, demo: { altCaptura: string } } }} fuente - lo común y
 *   los textos del idioma, con su destino.
 * @returns {TarjetaDeReporte} la tarjeta.
 */
function armarTarjeta({ id, orden, url, accion, idioma, comun, propios }) {
  return {
    id,
    nivel: comun.nivel,
    orden,
    url,
    accion,
    etiquetaNivel: TEXTOS_CARRUSEL[idioma].nivelTarjeta[comun.nivel],
    area: propios.area,
    nombre: propios.nombre,
    pregunta: propios.pregunta,
    portada: comun.portada,
    alt: propios.demo.altCaptura,
  };
}

/**
 * Arma las tarjetas del carrusel en un idioma, ordenadas por nivel y, dentro del nivel, por orden. Un proyecto entra
 * solo si declara su nivel; como no declara orden, va antes que los reportes de ese nivel.
 * @param {{ id: string, comun: object, en: object, es: object }[]} proyectos - los proyectos del sitio.
 * @param {{ slug: string, comun: object, en: object, es: object }[]} reportes - los reportes con ficha.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns {TarjetaDeReporte[]} las tarjetas, del nivel estratégico al operativo.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function armarTarjetas(proyectos, reportes, idioma) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en armarTarjetas: ${idioma}`);
  }
  const { verCaso, verFicha } = TEXTOS_CARRUSEL[idioma];
  const niveles = Object.keys(NIVELES[idioma]);
  const casos = proyectos
    .filter((proyecto) => proyecto.comun.nivel)
    .map((proyecto) =>
      armarTarjeta({
        id: proyecto.id,
        orden: 0,
        url: rutasDeProyecto(proyecto.id)[idioma],
        accion: verCaso,
        idioma,
        comun: proyecto.comun,
        propios: proyecto[idioma],
      }),
    );
  const fichas = reportes.map((reporte) =>
    armarTarjeta({
      id: reporte.slug,
      orden: reporte.comun.orden,
      url: rutasDeReporte(reporte.slug)[idioma],
      accion: verFicha,
      idioma,
      comun: reporte.comun,
      propios: reporte[idioma],
    }),
  );
  return [...casos, ...fichas].sort(
    (una, otra) => niveles.indexOf(una.nivel) - niveles.indexOf(otra.nivel) || una.orden - otra.orden,
  );
}

/**
 * Devuelve los textos del carrusel en un idioma.
 * @param {string} idioma - en o es.
 * @returns {typeof TEXTOS_CARRUSEL.es} los textos.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function textosDeCarrusel(idioma) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en textosDeCarrusel: ${idioma}`);
  }
  return TEXTOS_CARRUSEL[/** @type {"en" | "es"} */ (idioma)];
}

/**
 * Arma lo que muestra el carrusel además de sus tarjetas: sus textos, los botones del filtro y las partes del contador,
 * que el script reescribe.
 * @param {string} idioma - en o es.
 * @param {TarjetaDeReporte[]} tarjetas - las tarjetas de armarTarjetas.
 * @returns {{ textos: typeof TEXTOS_CARRUSEL.es, filtros: { nivel: string, nombre: string }[],
 *   tarjetas: TarjetaDeReporte[], contador: string[] }} la vista; el filtro de nivel vacío muestra todos.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function vistaDelCarrusel(idioma, tarjetas) {
  const textos = textosDeCarrusel(idioma);
  const niveles = Object.entries(NIVELES[/** @type {"en" | "es"} */ (idioma)]);
  return {
    textos,
    filtros: [{ nivel: "", nombre: textos.todos }, ...niveles.map(([nivel, nombre]) => ({ nivel, nombre }))],
    tarjetas,
    contador: textos.contador.split(/\{(?:n|total)\}/),
  };
}
