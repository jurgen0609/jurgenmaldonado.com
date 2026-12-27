// Propósito : arma los datos del panel del stack en un idioma: grupos con sus herramientas y logos, prácticas y
//             pestañas con su total, las herramientas destacadas que el hero muestra como fichas y el stack de un caso.
// Entradas  : src/datos/stack.json; los textos del stack de la colección inicio; los logos que publica Vite.
// Salidas   : las funciones armarStack, armarStackDelCaso y armarDestacadas.

import STACK from "../datos/stack.json" with { type: "json" };

/**
 * @typedef {{ src: string, modo: "ambos" | "oscuro" | "claro" }} Imagen
 * @typedef {{ nombre: string, detalle: string, imagenes: Imagen[], sigla?: string, p1: boolean }} Herramienta
 * @typedef {{ id: string, nombre: string, herramientas: Herramienta[] }} Grupo
 * @typedef {{ nombre: string, detalle: string, p1: boolean }} Practica
 * @typedef {{ id: string, nombre: string, total: number }} Pestana
 * @typedef {{ nombre: string, imagenes: Imagen[], soloAncha: boolean }} Destacada
 */

/**
 * Devuelve la URL publicada de un archivo de logo.
 * @param {Record<string, unknown>} logos - los logos de src/assets/logos, por ruta, como los entrega Vite.
 * @param {string} archivo - el nombre del archivo.
 * @returns {string | undefined} la URL, o undefined si el archivo no existe.
 */
function urlDelLogo(logos, archivo) {
  const logo = /** @type {{ src?: string } | undefined} */ (logos[`../assets/logos/${archivo}`]);
  return logo?.src;
}

/**
 * Resuelve las imágenes de un logo: una para los dos modos, o una por modo.
 * @param {Record<string, unknown>} logos - los logos publicados.
 * @param {string} logo - el nombre base del logo en stack.json.
 * @returns {Imagen[]} una imagen por modo que la necesita.
 * @throws {Error} si el logo no tiene archivo.
 */
function imagenesDelLogo(logos, logo) {
  const comun = urlDelLogo(logos, `${logo}.svg`);
  if (comun) {
    return [{ src: comun, modo: "ambos" }];
  }
  const oscuro = urlDelLogo(logos, `${logo}-oscuro.svg`);
  const claro = urlDelLogo(logos, `${logo}-claro.svg`);
  if (!oscuro || !claro) {
    throw new Error(`Logo inválido en stack.json: ${logo} no tiene archivo`);
  }
  return [
    { src: oscuro, modo: "oscuro" },
    { src: claro, modo: "claro" },
  ];
}

/**
 * Devuelve el nombre de una herramienta en un idioma: el de stack.json, o su versión en español si la tiene.
 * @param {{ nombre: string, nombreEs?: string }} herramienta - la herramienta de stack.json.
 * @param {"en" | "es"} idioma - el idioma de la página.
 * @returns {string} el nombre.
 */
function nombreEnIdioma(herramienta, idioma) {
  return (idioma === "es" && herramienta.nombreEs) || herramienta.nombre;
}

/**
 * Arma los datos del panel del stack en un idioma.
 * @param {"en" | "es"} idioma - el idioma de la página.
 * @param {{ grupos: Record<string, string>, todo: string, tituloPracticas: string }} textos - los textos del stack.
 * @param {Record<string, unknown>} logos - los logos publicados, por ruta.
 * @returns {{ grupos: Grupo[], practicas: Practica[], pestanas: Pestana[], totalHerramientas: number }} el panel.
 */
export function armarStack(idioma, textos, logos) {
  /** @type {Grupo[]} */
  const grupos = STACK.grupos.map((grupo) => ({
    id: grupo.id,
    nombre: textos.grupos[grupo.id],
    herramientas: grupo.herramientas.map((herramienta) => ({
      nombre: nombreEnIdioma(herramienta, idioma),
      detalle: herramienta.detalle[idioma],
      imagenes: herramienta.logo ? imagenesDelLogo(logos, herramienta.logo) : [],
      sigla: herramienta.sigla,
      p1: herramienta.p1,
    })),
  }));
  /** @type {Practica[]} */
  const practicas = STACK.practicas.map((practica) => ({
    nombre: practica.nombre[idioma],
    detalle: practica.detalle[idioma],
    p1: practica.p1,
  }));
  const totalHerramientas = grupos.reduce((total, grupo) => total + grupo.herramientas.length, 0);
  const pestanas = [
    { id: "todo", nombre: textos.todo, total: totalHerramientas },
    ...grupos.map((grupo) => ({ id: grupo.id, nombre: grupo.nombre, total: grupo.herramientas.length })),
    { id: "practicas", nombre: textos.tituloPracticas, total: practicas.length },
  ];
  return { grupos, practicas, pestanas, totalHerramientas };
}

/**
 * Arma el stack que muestra un caso: el que declara el proyecto o, si no declara ninguno, el que el inicio marca como
 * usado en P1.
 * @param {"en" | "es"} idioma - el idioma de la página.
 * @param {{ grupos: Record<string, string>, todo: string, tituloPracticas: string }} textos - los textos del stack.
 * @param {Record<string, unknown>} logos - los logos publicados, por ruta.
 * @param {{ herramientas: (string | { nombre: string, sigla: string })[], practicas: string[] }} [propio] - las
 *   herramientas (por su nombre en stack.json, o propias con su sigla) y las prácticas (por su nombre en inglés).
 * @returns {{ herramientas: { nombre: string, detalle?: string, imagenes: Imagen[], sigla?: string }[],
 *   practicas: { nombre: string, detalle: string }[] }} el stack del caso.
 * @throws {Error} si el proyecto nombra una herramienta o una práctica que no está en stack.json.
 */
export function armarStackDelCaso(idioma, textos, logos, propio) {
  const { grupos, practicas } = armarStack(idioma, textos, logos);
  const delPanel = grupos.flatMap((grupo) => grupo.herramientas);
  if (!propio) {
    return {
      herramientas: delPanel.filter((herramienta) => herramienta.p1),
      practicas: practicas.filter((practica) => practica.p1),
    };
  }
  const nombres = STACK.grupos.flatMap((grupo) => grupo.herramientas.map((herramienta) => herramienta.nombre));
  const herramientas = propio.herramientas.map((pedida) => {
    if (typeof pedida !== "string") {
      return { ...pedida, imagenes: [] };
    }
    const posicion = nombres.indexOf(pedida);
    if (posicion < 0) {
      throw new Error(`Herramienta inválida en el stack del caso: ${pedida} no está en stack.json`);
    }
    return delPanel[posicion];
  });
  const practicasPropias = propio.practicas.map((pedida) => {
    const posicion = STACK.practicas.findIndex((practica) => practica.nombre.en === pedida);
    if (posicion < 0) {
      throw new Error(`Práctica inválida en el stack del caso: ${pedida} no está en stack.json`);
    }
    return practicas[posicion];
  });
  return { herramientas, practicas: practicasPropias };
}

/**
 * Arma las herramientas destacadas del hero, en el orden de stack.json, con su nombre y su logo.
 * @param {"en" | "es"} idioma - el idioma de la página.
 * @param {Record<string, unknown>} logos - los logos publicados, por ruta.
 * @returns {Destacada[]} una ficha por herramienta destacada, con las que solo caben en pantalla ancha al final.
 * @throws {Error} si una destacada no es el logo de una herramienta del stack.
 */
export function armarDestacadas(idioma, logos) {
  const herramientas = STACK.grupos.flatMap((grupo) => grupo.herramientas);
  const destacadas = [...STACK.destacadas, ...STACK.destacadasEnPantallaAncha];
  return destacadas.map((logo, posicion) => {
    const herramienta = herramientas.find((candidata) => candidata.logo === logo);
    if (!herramienta) {
      throw new Error(`Destacada inválida en stack.json: ${logo} no es el logo de una herramienta`);
    }
    return {
      nombre: nombreEnIdioma(herramienta, idioma),
      imagenes: imagenesDelLogo(logos, logo),
      soloAncha: posicion >= STACK.destacadas.length,
    };
  });
}
