// Propósito : prueba la copia de las cifras y capturas de los reportes por área (ADR 0020): que la copia versionada sea
//             coherente y que una cifra alterada, una captura distinta o un cuadre que no coincide se detecten.
// Entradas  : src/datos/vitrina.json y las capturas de src/assets/vitrina/ del repo; lecturas de prueba del cuadre.
// Salidas   : el resultado de node --test; falla si la copia no coincide con su evidencia o si un error no se detecta.
// Ejecución : npm test; solo lee, se puede repetir. La comparación con bi-report-gallery la hace el gate local.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import {
  CAPTURAS_DE_EVIDENCIA,
  COMMIT_VITRINA,
  numeroDeMuestra,
  problemasDeCopia,
  problemasDeCuadre,
  REPORTES,
  RUTA_DATOS_VITRINA,
} from "./vitrina.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const DATOS = JSON.parse(readFileSync(RUTA_DATOS_VITRINA, "utf8"));
const leerCopia = (destino) => readFileSync(path.join(RAIZ, destino));

/**
 * Arma el lector de un cuadre-modelo.json de prueba, con las cifras de control que cada reporte publica.
 * @param {number} [fallan] - cuántas cifras del cuadre no cuadran.
 * @returns {(archivo: string) => string} el lector.
 */
function cuadreDePrueba(fallan = 0) {
  return (archivo) => {
    const prefijo = REPORTES[archivo.split("/")[1]];
    const total = DATOS.cifras[`${prefijo}CuadreTotal`].valor;
    return JSON.stringify({
      cifras: Array.from({ length: total }, (_, posicion) => ({ cuadra: posicion >= fallan })),
    });
  };
}

test("vitrina.json sale del commit fijado de bi-report-gallery", () => {
  assert.equal(DATOS.origen.commit, COMMIT_VITRINA);
});

test("cada cifra se cita del README de su reporte", () => {
  for (const [slug, prefijo] of Object.entries(REPORTES)) {
    const citadas = Object.entries(DATOS.cifras).filter(([id]) => id.startsWith(prefijo));
    for (const [id, { evidencia }] of citadas) {
      assert.equal(evidencia.archivo, `reportes/${slug}/README.md`, id);
    }
  }
});

test("cada cifra coincide con su muestra y cada captura con su huella", () => {
  assert.ok(Object.keys(DATOS.cifras).length > 0, "vitrina.json no tiene cifras");
  assert.deepEqual(Object.keys(DATOS.capturas), [...Object.keys(REPORTES), ...Object.keys(CAPTURAS_DE_EVIDENCIA)]);
  assert.deepEqual(problemasDeCopia(DATOS, leerCopia), []);
});

test("una cifra alterada se detecta", () => {
  const alterado = structuredClone(DATOS);
  alterado.cifras.finUtilidadReal.valor += 1;
  const problemas = problemasDeCopia(alterado, leerCopia);
  assert.equal(problemas.length, 1);
  assert.match(problemas[0], /^finUtilidadReal:/);
});

test("una captura con otra huella se detecta", () => {
  const alterado = structuredClone(DATOS);
  alterado.capturas["finanzas-banca"].sha256 = "0".repeat(64);
  const problemas = problemasDeCopia(alterado, leerCopia);
  assert.equal(problemas.length, 1);
  assert.match(problemas[0], /finanzas-banca-p1\.png/);
});

test("el cuadre publicado se compara con el cuadre-modelo.json de cada reporte", () => {
  assert.deepEqual(problemasDeCuadre(DATOS, cuadreDePrueba()), []);
  assert.equal(problemasDeCuadre(DATOS, cuadreDePrueba(1)).length, Object.keys(REPORTES).length);
});

test("la muestra se lee con coma de miles, punto decimal y signo menos", () => {
  assert.equal(numeroDeMuestra("1,237.6"), 1237.6);
  assert.equal(numeroDeMuestra("+47.6"), 47.6);
  assert.equal(numeroDeMuestra("−2,350"), -2350);
  assert.throws(() => numeroDeMuestra("siete"), /Muestra inválida/);
});
