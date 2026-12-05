// Propósito : arma los datos del panel del stack en un idioma: grupos con sus herramientas y logos, prácticas y
//             pestañas con su total.
// Entradas  : src/datos/stack.json; los textos del stack de la colección inicio; los logos que publica Vite.
// Salidas   : la función armarStack.

import STACK from "../datos/stack.json" with { type: "json" };

/**
 * @typedef {{ src: string, modo: "ambos" | "oscuro" | "claro" }} Imagen
 * @typedef {{ nombre: string, detalle: string, imagenes: Imagen[], sigla?: string, p1: boolean }} Herramienta
 * @typedef {{ id: string, nombre: string, herramientas: Herramienta[] }} Grupo
 * @typedef {{ nombre: string, detalle: string, p1: boolean }} Practica
 * @typedef {{ id: string, nombre: string, total: number }} Pestana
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
      nombre: (idioma === "es" && herramienta.nombreEs) || herramienta.nombre,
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
