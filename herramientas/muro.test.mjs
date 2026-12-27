// Propósito : prueba la vitrina de proyectos del inicio: que entren los reportes y los proyectos, en el orden declarado,
//             con sus cifras resueltas, y que la tarjeta sin captura traiga su pregunta y su respuesta.
// Entradas  : src/content/proyectos/*.json y src/content/reportes/*.json del repo.
// Salidas   : el resultado de node --test.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { armarMuro } from "../src/i18n/muro.mjs";

/**
 * Lee los JSON de una colección.
 * @param {string} coleccion - la carpeta de la colección en src/content.
 * @param {string} llave - el nombre del campo que recibe el nombre del archivo.
 * @returns {object[]} cada archivo con su nombre sin extensión.
 */
function leerColeccion(coleccion, llave) {
  const carpeta = new URL(`../src/content/${coleccion}/`, import.meta.url);
  return readdirSync(carpeta)
    .filter((archivo) => archivo.endsWith(".json"))
    .map((archivo) => ({
      [llave]: archivo.replace(/\.json$/, ""),
      ...JSON.parse(readFileSync(new URL(archivo, carpeta), "utf8")),
    }));
}

const PROYECTOS = leerColeccion("proyectos", "id");
const REPORTES = leerColeccion("reportes", "slug");

test("la vitrina junta reportes y proyectos en el orden declarado, sin posiciones repetidas", () => {
  for (const idioma of /** @type {("en" | "es")[]} */ (["es", "en"])) {
    const piezas = armarMuro(PROYECTOS, REPORTES, idioma);
    assert.deepEqual(
      piezas.map((pieza) => pieza.orden),
      piezas.map((_pieza, posicion) => posicion + 1),
    );
    assert.equal(piezas.length, PROYECTOS.length + REPORTES.length);
    for (const pieza of piezas) {
      assert.doesNotMatch(`${pieza.hallazgo} ${pieza.chat?.respuesta ?? ""}`, /\{\w+\}/);
    }
    assert.equal(piezas.filter((pieza) => pieza.chat).length, 1);
  }
});

test("la vitrina rechaza un idioma que el sitio no tiene", () => {
  assert.throws(() => armarMuro([], [], "pt"), /Idioma inválido/);
});
