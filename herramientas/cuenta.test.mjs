// Propósito : prueba que una cifra que cuenta vaya de 0 a su valor sin salirse de ese rango.
// Entradas  : las funciones de src/i18n/cuenta.mjs.
// Salidas   : el resultado de node --test.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { test } from "node:test";

import { avanceDeLaCuenta, suavizar } from "../src/i18n/cuenta.mjs";

const DURACION = 1800;

test("un cuadro anterior al inicio no lleva la cifra a negativo", () => {
  for (const transcurrido of [-1584, -16, -0.1]) {
    assert.equal(suavizar(avanceDeLaCuenta(transcurrido, DURACION)), 0);
  }
});

test("la cuenta sube sin retroceder y termina en el valor", () => {
  const avances = [0, 300, 900, 1500, 1800, 5000].map((ms) => suavizar(avanceDeLaCuenta(ms, DURACION)));
  assert.equal(avances[0], 0);
  assert.deepEqual(avances.slice(-2), [1, 1]);
  assert.deepEqual(
    avances,
    avances.toSorted((a, b) => a - b),
  );
});
