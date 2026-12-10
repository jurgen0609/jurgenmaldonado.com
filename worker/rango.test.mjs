// Propósito : prueba la lectura de la cabecera Range: los tres tipos de tramo, los recortes y los casos que se ignoran.
// Entradas  : worker/rango.mjs.
// Salidas   : el resultado de node --test.

import assert from "node:assert/strict";
import { test } from "node:test";

import { interpretarRango, RANGO_INSATISFACIBLE } from "./rango.mjs";

const TAMANO = 1000;

test("lee un tramo con inicio y fin, como el que Safari pide primero", () => {
  assert.deepEqual(interpretarRango("bytes=0-1", TAMANO), { inicio: 0, fin: 1 });
});

test("un tramo sin fin llega hasta el último byte", () => {
  assert.deepEqual(interpretarRango("bytes=100-", TAMANO), { inicio: 100, fin: 999 });
});

test("un tramo final da los últimos n bytes, y todo el archivo si n lo pasa", () => {
  assert.deepEqual(interpretarRango("bytes=-500", TAMANO), { inicio: 500, fin: 999 });
  assert.deepEqual(interpretarRango("bytes=-5000", TAMANO), { inicio: 0, fin: 999 });
});

test("un fin más allá del archivo se recorta al último byte", () => {
  assert.deepEqual(interpretarRango("bytes=900-5000", TAMANO), { inicio: 900, fin: 999 });
});

test("un inicio en el final o después, o un tramo final vacío, no se pueden servir", () => {
  assert.equal(interpretarRango("bytes=1000-", TAMANO), RANGO_INSATISFACIBLE);
  assert.equal(interpretarRango("bytes=2000-3000", TAMANO), RANGO_INSATISFACIBLE);
  assert.equal(interpretarRango("bytes=-0", TAMANO), RANGO_INSATISFACIBLE);
  assert.equal(interpretarRango("bytes=0-1", 0), RANGO_INSATISFACIBLE);
});

test("sin cabecera, mal formada, al revés o con varios tramos se ignora y va el archivo entero", () => {
  for (const cabecera of [null, "", "bytes=-", "bytes=a-b", "items=0-1", "bytes=5-2", "bytes=0-1,5-9"]) {
    assert.equal(interpretarRango(cabecera, TAMANO), null, `cabecera ${cabecera}`);
  }
});
