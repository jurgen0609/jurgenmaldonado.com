// Propósito : entrega el contenido del inicio en un idioma, la taxonomía de capacidades, los proyectos, el CV, el
//             método, los artículos y los reportes, tipados por el esquema de su colección.
// Entradas  : las colecciones inicio, capacidades, proyectos, cv, metodo, articulos y reportes de
//             src/content.config.mjs.
// Salidas   : las funciones contenidoDe, proyectoDe, cvDelSitio, metodoDelSitio, capacidadesDelSitio,
//             proyectosDelSitio, reporteDe, reportesDelSitio, articulosDelSitio, resumenesDeArticulos,
//             vistaDeCapacidades, paginaDeCapacidad y tarjetasDeReportes.

import { getCollection, getEntry } from "astro:content";

import { armarArticulos, textosDeArticulos } from "./articulos.mjs";
import {
  agruparPorCapacidad,
  CAPACIDAD_CON_CARRUSEL,
  enlacesDeEvidencia,
  resumirFuentes,
  textosDeCapacidad,
} from "./capacidades.mjs";
import { armarTarjetas } from "./carrusel.mjs";
import { rellenar } from "./cifras.mjs";
import { ANCLAS_CASO, rutasDeProyecto, rutasDeReporte } from "./textos.mjs";

/**
 * Lee el contenido del inicio en un idioma.
 * @param {"en" | "es"} idioma - el idioma de la página.
 * @returns el contenido validado por el esquema de la colección.
 * @throws {Error} si la colección no tiene ese idioma.
 */
export async function contenidoDe(idioma) {
  const entrada = await getEntry("inicio", idioma);
  if (!entrada) {
    throw new Error(`Contenido inválido en la colección inicio: falta el idioma ${idioma}`);
  }
  return entrada.data;
}

/**
 * Lee un proyecto: sus datos comunes y sus textos en los dos idiomas.
 * @param {string} id - el id del proyecto, el nombre de su archivo en src/content/proyectos.
 * @returns el proyecto validado por el esquema de la colección.
 * @throws {Error} si la colección no tiene ese proyecto.
 */
export async function proyectoDe(id) {
  const entrada = await getEntry("proyectos", id);
  if (!entrada) {
    throw new Error(`Proyecto inválido en la colección proyectos: ${id}`);
  }
  return entrada.data;
}

/**
 * Lee una entrada única de una colección: el CV o el método.
 * @param {"cv" | "metodo"} coleccion - la colección, que tiene una sola entrada con su mismo nombre.
 * @returns el contenido validado por el esquema de la colección.
 * @throws {Error} si la colección no tiene su entrada.
 */
async function entradaUnica(coleccion) {
  const entrada = await getEntry(coleccion, coleccion);
  if (!entrada) {
    throw new Error(`Contenido inválido en la colección ${coleccion}: falta src/content/${coleccion}.json`);
  }
  return entrada.data;
}

/**
 * Lee el CV público (ADR 0011): la parte común y los textos en los dos idiomas.
 * @returns el CV validado por el esquema de la colección.
 */
export async function cvDelSitio() {
  return /** @type {import("astro:content").CollectionEntry<"cv">["data"]} */ (await entradaUnica("cv"));
}

/**
 * Lee el método de How I work (ADR 0011): la parte común y los textos en los dos idiomas.
 * @returns el método validado por el esquema de la colección.
 */
export async function metodoDelSitio() {
  return /** @type {import("astro:content").CollectionEntry<"metodo">["data"]} */ (await entradaUnica("metodo"));
}

/**
 * Lee la taxonomía de capacidades (ADR 0010), en la forma que recibe agruparPorCapacidad.
 * @returns las capacidades validadas por el esquema de la colección, cada una con su id.
 */
export async function capacidadesDelSitio() {
  const entradas = await getCollection("capacidades");
  return entradas.map((entrada) => entrada.data);
}

/**
 * Lee todos los proyectos, cada uno con su id, en la forma que recibe agruparPorCapacidad.
 * @returns los proyectos validados por el esquema de la colección, en el orden de su clave (P1, P2 y P10).
 */
export async function proyectosDelSitio() {
  const entradas = await getCollection("proyectos");
  return entradas
    .map((entrada) => ({ id: entrada.id, ...entrada.data }))
    .sort((uno, otro) => uno.comun.clave.localeCompare(otro.comun.clave, "en", { numeric: true }));
}

/**
 * Lee un reporte: sus datos comunes y sus textos en los dos idiomas.
 * @param {string} slug - el slug del reporte, el nombre de su archivo en src/content/reportes.
 * @returns el reporte validado por el esquema de la colección.
 * @throws {Error} si la colección no tiene ese reporte.
 */
export async function reporteDe(slug) {
  const entrada = await getEntry("reportes", slug);
  if (!entrada) {
    throw new Error(`Reporte inválido en la colección reportes: ${slug}`);
  }
  return entrada.data;
}

/**
 * Lista los reportes con ficha, cada uno con su slug.
 * @returns los reportes validados por el esquema de la colección.
 */
export async function reportesDelSitio() {
  const entradas = await getCollection("reportes");
  return entradas.map((entrada) => ({ slug: entrada.id, ...entrada.data }));
}

/**
 * Lee los artículos de un idioma (ADR 0012), en el orden declarado, cada uno con sus rutas y su tiempo de lectura.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns los artículos, cada uno con su entrada de la colección; falla si a un artículo le falta un idioma.
 */
export async function articulosDelSitio(idioma) {
  const entradas = await getCollection("articulos");
  return /** @type {{ slug: string, entrada: import("astro:content").CollectionEntry<"articulos">, rutas: Record<string, string>, minutos: number }[]} */ (
    armarArticulos(entradas, idioma)
  );
}

/**
 * Resume los artículos de un idioma para listarlos (el índice, el inicio y las tarjetas de capacidad): cada uno con
 * su capacidad y el nombre de esa capacidad, su título y su entradilla con las cifras resueltas, su ruta y su tiempo
 * de lectura ya escrito.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns los resúmenes, en el orden declarado.
 */
export async function resumenesDeArticulos(idioma) {
  const textos = textosDeArticulos(idioma);
  const nombres = new Map((await capacidadesDelSitio()).map((capacidad) => [capacidad.id, capacidad.nombre]));
  return (await articulosDelSitio(idioma)).map((articulo) => {
    const { capacidad, titulo, entradilla } = articulo.entrada.data;
    return {
      slug: articulo.slug,
      url: articulo.rutas[idioma],
      capacidad,
      nombreCapacidad: nombres.get(capacidad) ?? capacidad,
      titulo: rellenar(titulo, idioma),
      entradilla: rellenar(entradilla, idioma),
      minutos: textos.minutos.replace("{n}", String(articulo.minutos)),
    };
  });
}

/**
 * Arma la vista por capacidad de todo el sitio en un idioma (ADR 0013): la taxonomía con la evidencia de todos los
 * proyectos, todos los artículos y los reportes por área. Es la única que decide qué capacidad tiene página; el inicio, el caso, los
 * artículos y las páginas por capacidad la leen.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns las capacidades con evidencia, en el orden de la taxonomía, cada una con su página o null.
 */
export async function vistaDeCapacidades(idioma) {
  return agruparPorCapacidad(
    await capacidadesDelSitio(),
    await proyectosDelSitio(),
    idioma,
    await resumenesDeArticulos(idioma),
    await reportesDelSitio(),
  );
}

/**
 * Arma lo que muestra la página de una capacidad en un idioma (ADR 0013): la capacidad con su evidencia y sus
 * artículos, cada proyecto con su nombre, sus enlaces al repo y el ancla de la capacidad en su caso, las tarjetas
 * del carrusel si la página lo muestra, las fichas de sus reportes, las otras capacidades con página, el título y la descripción de la página, y sus fuentes en orden para los datos
 * estructurados.
 * @param {string} id - el id de la capacidad en la taxonomía.
 * @param {"en" | "es"} idioma - el idioma de la página.
 * @returns la página de la capacidad, con las rutas relativas a la raíz del sitio.
 * @throws {Error} si la capacidad no tiene página: le faltan fuentes o no está en la taxonomía.
 */
export async function paginaDeCapacidad(id, idioma) {
  const vista = await vistaDeCapacidades(idioma);
  const capacidad = vista.find((candidata) => candidata.id === id && candidata.pagina);
  if (!capacidad) {
    throw new Error(`Capacidad inválida en paginaDeCapacidad: ${id} no tiene página`);
  }
  const textos = textosDeCapacidad(idioma);
  const proyectos = await Promise.all(
    capacidad.evidencias.map(async (evidencia) => {
      const proyecto = await proyectoDe(evidencia.proyecto);
      return {
        evidencia,
        nombre: proyecto[idioma].nombre,
        rutaCaso: `${rutasDeProyecto(evidencia.proyecto)[idioma]}#${ANCLAS_CASO.practicas}`,
        ...enlacesDeEvidencia(evidencia, proyecto.comun.repo),
      };
    }),
  );
  const fuentes = resumirFuentes(capacidad, idioma);
  const todas = await tarjetasDeReportes(idioma);
  // Las fichas que la página lista son fuentes suyas; el proyecto del carrusel ya está en su bloque.
  const fichas = todas
    .filter((tarjeta) => capacidad.reportes.includes(tarjeta.id))
    .map((ficha) => ({ ...ficha, url: rutasDeReporte(ficha.id)[idioma] }));
  const tarjetas = id === CAPACIDAD_CON_CARRUSEL ? todas : [];
  return {
    capacidad,
    proyectos,
    tarjetas,
    fichas,
    fuentes,
    otras: vista
      .filter((otra) => otra.pagina && otra.id !== id)
      .map((otra) => ({ id: otra.id, nombre: otra.nombre, descripcion: otra.descripcion, url: otra.pagina?.[idioma] })),
    titulo: textos.tituloPagina.replace("{capacidad}", capacidad.nombre),
    descripcion: textos.descripcion.replace("{descripcion}", capacidad.descripcion).replace("{fuentes}", fuentes),
    partes: [
      ...proyectos.map((proyecto) => ({ nombre: proyecto.nombre, url: proyecto.rutaCaso })),
      ...fichas.map((ficha) => ({ nombre: ficha.nombre, url: ficha.url })),
      ...capacidad.articulos.map((articulo) => ({ nombre: articulo.titulo, url: articulo.url })),
    ],
  };
}

/**
 * Arma las tarjetas del carrusel de reportes por área en un idioma (ADR 0020).
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns las tarjetas, del nivel estratégico al operativo.
 */
export async function tarjetasDeReportes(idioma) {
  return armarTarjetas(await proyectosDelSitio(), await reportesDelSitio(), idioma);
}
