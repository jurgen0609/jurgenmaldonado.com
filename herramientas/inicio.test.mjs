// Propósito : prueba el contenido del inicio: que cada cifra de P1 coincida con su evidencia y que las series
//             cuadren con esas cifras.
// Entradas  : src/datos/p1.json del repo.
// Salidas   : el resultado de node --test; falla si una cifra no coincide con su evidencia.
// Ejecución : npm test; solo lee, se puede repetir. La comparación con el repo de P1 la hace el gate local.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { COMMIT_P1, RUTA_DATOS_P1, numeroDeMuestra } from "./datos-p1.mjs";

const DATOS_P1 = JSON.parse(readFileSync(RUTA_DATOS_P1, "utf8"));
const CIFRAS = Object.entries(DATOS_P1.cifras);

/**
 * Calcula el valor que una evidencia prueba, según su forma.
 * @param {object} evidencia - la evidencia de una cifra en p1.json.
 * @param {number} valor - el valor publicado, para saber si se redondeó hacia abajo.
 * @returns {number} el valor que la evidencia sostiene.
 */
function valorDeEvidencia(evidencia, valor) {
  if ("muestra" in evidencia) {
    return numeroDeMuestra(evidencia.muestra);
  }
  if ("conteo" in evidencia) {
    return evidencia.conteo;
  }
  if ("sumandos" in evidencia) {
    return evidencia.sumandos.reduce((total, sumando) => total + sumando, 0);
  }
  return Number.isInteger(valor) ? Math.floor(evidencia.crudo) : evidencia.crudo;
}

test("p1.json sale del commit fijado de P1", () => {
  assert.equal(DATOS_P1.origen.commit, COMMIT_P1);
});

for (const [id, { valor, evidencia }] of CIFRAS) {
  test(`la cifra ${id} coincide con su evidencia en P1`, () => {
    assert.equal(typeof valor, "number");
    if ("cita" in evidencia) {
      assert.ok(evidencia.cita.includes(evidencia.muestra), `la muestra no está en la cita de ${id}`);
    }
    assert.equal(valorDeEvidencia(evidencia, valor), valor);
  });
}

test("las reglas de la serie cuadran con las cifras de calidad", () => {
  const { reglas } = DATOS_P1.series;
  assert.equal(reglas.length, DATOS_P1.cifras.reglas.valor);
  assert.equal(reglas.filter((regla) => regla.avisa).length, DATOS_P1.cifras.reglasAvisa.valor);
});

test("la serie mensual de incidentes no está vacía y viene en orden", () => {
  const meses = DATOS_P1.series.abiertosPorMes.map((fila) => fila.mes);
  assert.ok(meses.length > 0);
  assert.deepEqual(meses, [...meses].sort());
});
