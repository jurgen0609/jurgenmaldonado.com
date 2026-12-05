// Propósito : prueba que cada animación en pausa de src/styles/movimiento.css se reanude al entrar su bloque: ningún
//             selector en pausa pesa más que los que reanudan, y estos van declarados después.
// Entradas  : src/styles/movimiento.css.
// Salidas   : el resultado de node --test; falla si una regla en pausa le gana a la que la reanuda.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const CSS = readFileSync(new URL("../src/styles/movimiento.css", import.meta.url), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);
const PATRON_REGLA = /([^{}]+)\{([^{}]*)\}/g;

/**
 * Calcula la especificidad de un selector simple de esta hoja: ids, clases o atributos o seudoclases, y elementos.
 * @param {string} selector - un selector, sin comas.
 * @returns {number[]} la especificidad como [ids, clases, elementos].
 */
function especificidad(selector) {
  const sinWhere = selector.replace(/:where\([^)]*\)/g, "");
  const contar = (texto, patron) => [...texto.matchAll(patron)].length;
  const ids = contar(sinWhere, /#[\w-]+/g);
  const clases = contar(sinWhere, /\.[\w-]+/g) + contar(sinWhere, /\[[^\]]+\]/g) + contar(sinWhere, /(?<!:):[\w-]+/g);
  const elementos = contar(sinWhere.replace(/\[[^\]]+\]/g, ""), /(?:^|[\s>+~])[a-z][\w-]*/gi);
  return [ids, clases, elementos];
}

/**
 * Compara dos especificidades.
 * @param {number[]} una - la primera.
 * @param {number[]} otra - la segunda.
 * @returns {number} negativo si la primera pesa menos, 0 si pesan igual y positivo si pesa más.
 */
function comparar(una, otra) {
  return una.reduce((diferencia, valor, indice) => diferencia || valor - otra[indice], 0);
}

const reglas = [...CSS.matchAll(PATRON_REGLA)].map(([, selectores, cuerpo], orden) => ({
  selectores: selectores.split(",").map((selector) => selector.trim()),
  cuerpo,
  orden,
}));
const enPausa = reglas.filter((regla) => /\bpaused\b/.test(regla.cuerpo));
const queReanudan = reglas.filter((regla) => /animation-play-state:\s*running/.test(regla.cuerpo));

test("la hoja tiene reglas en pausa y una regla que las reanuda", () => {
  assert.ok(enPausa.length > 0);
  assert.equal(queReanudan.length, 1);
});

test("calcula la especificidad de los selectores de la hoja", () => {
  assert.deepEqual(especificidad(":root[data-movimiento] [data-revelar] .gate li"), [0, 4, 1]);
  assert.deepEqual(especificidad(":root[data-movimiento] [data-revelar][data-visible] *"), [0, 4, 0]);
});

test("ninguna animación en pausa pesa más que la regla que la reanuda, y esta va después", () => {
  const [reanuda] = queReanudan;
  const pesoMinimo = reanuda.selectores
    .map(especificidad)
    .reduce((menor, peso) => (comparar(peso, menor) < 0 ? peso : menor));
  for (const regla of enPausa) {
    assert.ok(regla.orden < reanuda.orden, `${regla.selectores[0]} va después de la regla que reanuda`);
    for (const selector of regla.selectores) {
      assert.ok(comparar(especificidad(selector), pesoMinimo) <= 0, `${selector} pesa más que la regla que reanuda`);
    }
  }
});
