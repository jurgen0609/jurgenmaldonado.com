// Propósito : prueba las tarjetas del carrusel de reportes por área (ADR 0020): qué entra, en qué orden y a dónde
//             lleva cada una, y que sus textos tengan las mismas claves en los dos idiomas.
// Entradas  : src/content/proyectos/*.json y src/content/reportes/*.json del repo.
// Salidas   : el resultado de node --test; falla si el carrusel no sale como se espera.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { armarTarjetas } from "../src/i18n/carrusel.mjs";
import { TEXTOS_CARRUSEL } from "../src/i18n/textos.mjs";

/**
 * Lee los JSON de una colección.
 * @param {string} coleccion - la carpeta de la colección en src/content.
 * @returns {{ nombre: string, datos: object }[]} cada archivo con su nombre sin extensión.
 */
function leerColeccion(coleccion) {
  const carpeta = new URL(`../src/content/${coleccion}/`, import.meta.url);
  return readdirSync(carpeta)
    .filter((archivo) => archivo.endsWith(".json"))
    .map((archivo) => ({
      nombre: archivo.replace(/\.json$/, ""),
      datos: JSON.parse(readFileSync(new URL(archivo, carpeta), "utf8")),
    }));
}

const PROYECTOS = leerColeccion("proyectos").map(({ nombre, datos }) => ({ id: nombre, ...datos }));
const REPORTES = leerColeccion("reportes").map(({ nombre, datos }) => ({ slug: nombre, ...datos }));

test("el carrusel va del nivel estratégico al operativo, y P1 lleva a su caso", () => {
  assert.deepEqual(
    armarTarjetas(PROYECTOS, REPORTES, "es").map((tarjeta) => [tarjeta.nivel, tarjeta.url, tarjeta.accion]),
    [
      ["estrategico", "/reportes/finanzas-banca/", "Ver la ficha"],
      ["tactico", "/proyectos/itsm-analytics-e2e/", "Ver el caso"],
      ["operativo", "/reportes/operaciones-mineria/", "Ver la ficha"],
    ],
  );
  assert.deepEqual(
    armarTarjetas(PROYECTOS, REPORTES, "en").map((tarjeta) => tarjeta.url),
    ["/en/reports/finanzas-banca/", "/en/projects/itsm-analytics-e2e/", "/en/reports/operaciones-mineria/"],
  );
});

test("dentro de un nivel manda el orden, el proyecto va antes y sin nivel no entra", () => {
  const textos = { area: "Área", nombre: "Nombre", pregunta: "¿Pregunta?", demo: { altCaptura: "Captura" } };
  const reporte = (slug, orden) => ({ slug, comun: { nivel: "tactico", orden }, en: textos, es: textos });
  const proyecto = (id, nivel) => ({ id, comun: { nivel }, en: textos, es: textos });
  const tarjetas = armarTarjetas(
    [proyecto("caso", "tactico"), proyecto("sin-nivel", undefined)],
    [reporte("segundo", 2), reporte("primero", 1)],
    "es",
  );
  assert.deepEqual(
    tarjetas.map((tarjeta) => tarjeta.id),
    ["caso", "primero", "segundo"],
  );
  assert.throws(() => armarTarjetas([], [], "pt"), /Idioma inválido/);
});

test("los textos del carrusel tienen las mismas claves en los dos idiomas", () => {
  const claves = (textos) => JSON.stringify(Object.keys(textos)) + JSON.stringify(Object.keys(textos.nivelTarjeta));
  assert.equal(claves(TEXTOS_CARRUSEL.en), claves(TEXTOS_CARRUSEL.es));
});
