// Propósito : arma las tarjetas del carrusel de reportes por área (ADR 0020): los reportes con ficha y los proyectos
//             con nivel, en el orden de lectura, del directorio al turno. Arma también las diapositivas de los
//             destacados de cada capacidad: primero sus proyectos y después sus reportes, en ese mismo orden.
// Entradas  : los proyectos, cada uno con su id, y los reportes, cada uno con su slug, como los entrega
//             src/i18n/contenido.mjs; la capacidad de la vista de agruparPorCapacidad; el idioma; los textos y las rutas de
//             src/i18n/textos.mjs; las cifras, por marcador.
// Salidas   : las funciones armarTarjetas, siguienteTarjeta, armarDiapositivas, vistaDeDiapositiva, textosDeCarrusel y vistaDelCarrusel.

import { rellenar } from "./cifras.mjs";
import {
  ANCLAS_CASO,
  IDIOMAS,
  NIVELES,
  ORIGENES_DE_DATOS,
  rutasDeProyecto,
  rutasDeReporte,
  TEXTOS_CARRUSEL,
} from "./textos.mjs";

/**
 * @typedef {object} TarjetaDeReporte lo que muestra la tarjeta de un reporte en un idioma.
 * @property {string} id - el id del proyecto o el slug del reporte.
 * @property {"estrategico" | "tactico" | "operativo"} nivel - para quién decide; es el valor del filtro.
 * @property {number} orden - el orden dentro del nivel.
 * @property {string} url - el caso del proyecto o la ficha del reporte.
 * @property {string} accion - el texto de la acción de la tarjeta.
 * @property {string} etiquetaNivel - el nivel, escrito.
 * @property {string} etiquetaDatos - el origen de sus datos, escrito.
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
    etiquetaDatos: ORIGENES_DE_DATOS[idioma][comun.origenDatos],
    area: propios.area,
    nombre: propios.nombre,
    pregunta: propios.pregunta,
    portada: comun.portada,
    alt: propios.demo.altCaptura,
  };
}

/**
 * Compara dos tarjetas o dos reportes en el orden de lectura: por nivel, del directorio al turno, y después por orden.
 * @param {{ nivel: string, orden: number }} uno - el primero.
 * @param {{ nivel: string, orden: number }} otro - el segundo.
 * @returns {number} negativo si uno va antes, positivo si va después.
 */
function porLectura(uno, otro) {
  const niveles = Object.keys(NIVELES.es);
  return niveles.indexOf(uno.nivel) - niveles.indexOf(otro.nivel) || uno.orden - otro.orden;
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
  const { verProyecto } = TEXTOS_CARRUSEL[idioma];
  const casos = proyectos
    .filter((proyecto) => proyecto.comun.nivel)
    .map((proyecto) =>
      armarTarjeta({
        id: proyecto.id,
        orden: 0,
        url: rutasDeProyecto(proyecto.id)[idioma],
        accion: verProyecto,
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
      accion: verProyecto,
      idioma,
      comun: reporte.comun,
      propios: reporte[idioma],
    }),
  );
  return [...casos, ...fichas].sort(porLectura);
}

/**
 * Devuelve el proyecto que sigue a otro en el orden de lectura; después del último va el primero.
 * @param {TarjetaDeReporte[]} tarjetas - las de armarTarjetas.
 * @param {string} id - el id del proyecto o el slug del reporte que se está leyendo.
 * @returns {TarjetaDeReporte} la tarjeta siguiente.
 * @throws {Error} si el id no está entre las tarjetas.
 */
export function siguienteTarjeta(tarjetas, id) {
  const posicion = tarjetas.findIndex((tarjeta) => tarjeta.id === id);
  if (posicion < 0) {
    throw new Error(`Proyecto inválido en siguienteTarjeta: ${id}`);
  }
  return tarjetas[(posicion + 1) % tarjetas.length];
}

/**
 * @typedef {object} Diapositiva lo que muestra un destacado de una capacidad: un proyecto o un reporte que la prueba.
 * @property {string} id - el id del proyecto o el slug del reporte.
 * @property {string | null} proyecto - el nombre corto del proyecto; null en un reporte.
 * @property {string} fuente - de dónde sale: el nombre corto y el área del proyecto, o el área del reporte.
 * @property {string[]} desarrollos - lo que se desarrolló, con sus cifras.
 * @property {string} url - el bloque de la capacidad en el caso, o la ficha del reporte.
 * @property {string} [grafico] - el mini gráfico que la acompaña; un reporte lleva su captura.
 * @property {string} [etiquetaGrafico] - la etiqueta del gráfico de un proyecto o el texto alternativo de la captura.
 * @property {import("astro").ImageMetadata} [portada] - la captura de un reporte: la de su evidencia o su portada.
 */

/**
 * Arma el destacado de un reporte para una capacidad.
 * @param {{ slug: string, comun: object, en: object, es: object }} reporte - el reporte con su slug.
 * @param {string} capacidad - el id de la capacidad.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns {Diapositiva} la diapositiva.
 * @throws {Error} si el reporte no tiene evidencia de la capacidad.
 */
function diapositivaDeReporte(reporte, capacidad, idioma) {
  const posicion = reporte.comun.evidencias.findIndex((evidencia) => evidencia.capacidad === capacidad);
  if (posicion < 0) {
    throw new Error(`Reporte inválido en armarDiapositivas: ${reporte.slug} no prueba ${capacidad}`);
  }
  const evidencia = reporte.comun.evidencias[posicion];
  const propios = reporte[idioma];
  const { desarrollos, altCaptura } = propios.evidencias[posicion];
  return {
    id: reporte.slug,
    proyecto: null,
    fuente: propios.area,
    desarrollos: desarrollos.map((desarrollo) => rellenar(desarrollo, idioma)),
    url: rutasDeReporte(reporte.slug)[idioma],
    grafico: evidencia.grafico,
    etiquetaGrafico: altCaptura ?? propios.demo.altCaptura,
    portada: evidencia.captura ?? reporte.comun.portada,
  };
}

/**
 * Arma los destacados de una capacidad: un proyecto o un reporte por diapositiva, primero los proyectos y después los
 * reportes en el orden de lectura.
 * @param {import("./capacidades.mjs").CapacidadDeLaVista} capacidad - la capacidad de la vista.
 * @param {{ slug: string, comun: object, en: object, es: object }[]} reportes - los reportes con ficha.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns {Diapositiva[]} las diapositivas.
 * @throws {Error} si el idioma no está en IDIOMAS o si un reporte de la capacidad no está en la lista.
 */
export function armarDiapositivas(capacidad, reportes, idioma) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en armarDiapositivas: ${idioma}`);
  }
  const deProyectos = capacidad.evidencias.map((evidencia) => ({
    id: evidencia.proyecto,
    proyecto: evidencia.nombreCorto,
    fuente: `${evidencia.nombreCorto}, ${evidencia.area}`,
    desarrollos: evidencia.textos.desarrollos.map((desarrollo) => rellenar(desarrollo, idioma)),
    url: `${rutasDeProyecto(evidencia.proyecto)[idioma]}#${ANCLAS_CASO.practicas}`,
    grafico: evidencia.grafico,
    etiquetaGrafico: evidencia.textos.etiquetaGrafico && rellenar(evidencia.textos.etiquetaGrafico, idioma),
  }));
  const propios = capacidad.reportes.map((slug) => {
    const reporte = reportes.find((candidato) => candidato.slug === slug);
    if (!reporte) {
      throw new Error(`Reporte inválido en armarDiapositivas: falta ${slug}`);
    }
    return reporte;
  });
  propios.sort((uno, otro) => porLectura(uno.comun, otro.comun));
  return [...deProyectos, ...propios.map((reporte) => diapositivaDeReporte(reporte, capacidad.id, idioma))];
}

/**
 * Agrega a una diapositiva el texto de su enlace y su nombre accesible, que distingue los enlaces de igual texto: por
 * capacidad en un proyecto y por área en un reporte.
 * @param {Diapositiva} diapositiva - la de armarDiapositivas.
 * @param {{ capacidad: string, verEn: string, verProyecto: string }} rotulos - el nombre de la capacidad, el texto del
 *   enlace a un proyecto con nombre, sin ese nombre, y el del enlace a los demás.
 * @returns {Diapositiva & { enlace: string, nombreEnlace: string }} la diapositiva con su enlace.
 */
export function vistaDeDiapositiva(diapositiva, { capacidad, verEn, verProyecto }) {
  const enlace = diapositiva.proyecto ? `${verEn} ${diapositiva.proyecto}` : verProyecto;
  const detalle = diapositiva.proyecto ? capacidad : diapositiva.fuente;
  return { ...diapositiva, enlace, nombreEnlace: `${enlace}: ${detalle}` };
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

// El trazo de cada flecha; la anterior retrocede un paso y la siguiente avanza uno.
const TRAZOS_FLECHA = { anterior: "M15 6l-6 6 6 6", siguiente: "M9 6l6 6-6 6" };

/**
 * @typedef {object} Destacados lo que recorre el carrusel compacto de una capacidad.
 * @property {string} capacidad - el nombre de la capacidad.
 * @property {string} verEn - el texto del enlace a un proyecto, sin su nombre.
 * @property {Diapositiva[]} diapositivas - las de armarDiapositivas.
 */

/**
 * Arma lo que muestra el carrusel: sus textos, los botones del filtro, las flechas y las partes del contador, que el
 * script reescribe. Con destacados, los rótulos nombran la capacidad y, con una sola diapositiva, no hay controles.
 * @param {string} idioma - en o es.
 * @param {TarjetaDeReporte[]} tarjetas - las tarjetas de armarTarjetas; vacía con destacados.
 * @param {Destacados} [destacados] - los destacados de una capacidad, en modo compacto.
 * @returns {{ textos: typeof TEXTOS_CARRUSEL.es, filtros: { nivel: string, nombre: string }[],
 *   tarjetas: TarjetaDeReporte[], diapositivas: Diapositiva[], contador: string[], total: number,
 *   conControles: boolean, nombreLista: string,
 *   flechas: { paso: number, etiqueta: string, trazo: string }[] }} la vista; el filtro de nivel vacío muestra todos.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function vistaDelCarrusel(idioma, tarjetas, destacados) {
  const textos = textosDeCarrusel(idioma);
  const niveles = Object.entries(NIVELES[/** @type {"en" | "es"} */ (idioma)]);
  const rotulos = destacados ? textos.destacados : textos;
  const nombrar = (rotulo) => rotulo.replace("{capacidad}", destacados?.capacidad ?? "");
  const diapositivas = destacados?.diapositivas ?? [];
  const total = destacados ? diapositivas.length : tarjetas.length;
  return {
    textos,
    filtros: [{ nivel: "", nombre: textos.todos }, ...niveles.map(([nivel, nombre]) => ({ nivel, nombre }))],
    tarjetas,
    diapositivas,
    contador: textos.contador.split(/\{(?:n|total)\}/),
    total,
    conControles: !destacados || total > 1,
    nombreLista: nombrar(rotulos.lista),
    flechas: [
      { paso: -1, etiqueta: nombrar(rotulos.anterior), trazo: TRAZOS_FLECHA.anterior },
      { paso: 1, etiqueta: nombrar(rotulos.siguiente), trazo: TRAZOS_FLECHA.siguiente },
    ],
  };
}
