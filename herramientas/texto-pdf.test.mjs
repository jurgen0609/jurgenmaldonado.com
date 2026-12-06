// Propósito : prueba la lectura del texto de un PDF fuera de sus streams: reconoce un PDF, no lee lo comprimido y
//             encuentra rutas locales en los metadatos sin confundir una URL https con una unidad de Windows.
// Entradas  : PDF mínimos armados en memoria y los dos PDF del CV en public/, si existen.
// Salidas   : el resultado de node --test; falla si la lectura no sale como se espera.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { RUTAS_PDF_CV } from "../src/i18n/textos.mjs";
import { esPdf, rutasLocales, textoFueraDeStreams } from "./texto-pdf.mjs";

/**
 * Arma un PDF mínimo con un título y un stream.
 * @param {string} titulo - el título del diccionario de metadatos.
 * @param {string} contenido - lo que va dentro del stream.
 * @returns {Buffer} los bytes del PDF.
 */
function pdfDePrueba(titulo, contenido) {
  return Buffer.from(
    `%PDF-1.4\n1 0 obj << /Title (${titulo}) >> endobj\n2 0 obj << >> stream\n${contenido}\nendstream`,
  );
}

test("esPdf reconoce un PDF por su firma y rechaza otro archivo", () => {
  assert.equal(esPdf(pdfDePrueba("CV", "")), true);
  assert.equal(esPdf(Buffer.from("<!doctype html>")), false);
});

test("textoFueraDeStreams lee los metadatos y deja fuera el stream", () => {
  const texto = textoFueraDeStreams(pdfDePrueba("Jurgen Maldonado CV", "texto de la página"));
  assert.match(texto, /Jurgen Maldonado CV/);
  assert.doesNotMatch(texto, /texto de la página/);
});

test("rutasLocales encuentra una ruta de Windows y no confunde una URL https", () => {
  assert.deepEqual(rutasLocales(pdfDePrueba("https://github.com/jurgen0609", "")), []);
  assert.deepEqual(rutasLocales(pdfDePrueba("C:\\Users\\alguien\\cv.html", "")), ["C:\\"]);
  assert.deepEqual(rutasLocales(pdfDePrueba("file:///tmp/cv.html", "")), ["file:"]);
});

test("los PDF del CV no traen rutas locales en sus metadatos", () => {
  for (const ruta of Object.values(RUTAS_PDF_CV)) {
    const archivo = new URL(`../public${ruta}`, import.meta.url);
    assert.ok(existsSync(archivo), `falta public${ruta}: corre npm run cv-pdf`);
    assert.deepEqual(rutasLocales(readFileSync(archivo)), []);
  }
});
