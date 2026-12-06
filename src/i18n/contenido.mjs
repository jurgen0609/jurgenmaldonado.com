// Propósito : entrega el contenido del inicio en un idioma, la taxonomía de capacidades, los proyectos, el CV, el
//             método y los artículos, tipados por el esquema de su colección.
// Entradas  : las colecciones inicio, capacidades, proyectos, cv, metodo y articulos de src/content.config.mjs.
// Salidas   : las funciones contenidoDe, proyectoDe, cvDelSitio, metodoDelSitio, capacidadesDelSitio,
//             proyectosDelSitio, articulosDelSitio, resumenesDeArticulos y vistaDeCapacidades.

import { getCollection, getEntry } from "astro:content";

import { armarArticulos, textosDeArticulos } from "./articulos.mjs";
import { agruparPorCapacidad } from "./capacidades.mjs";
import { rellenar } from "./cifras.mjs";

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
 * proyectos y todos los artículos. Es la única que decide qué capacidad tiene página; el inicio, el caso, los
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
  );
}
