// Propósito : prueba el lector de MP4 del gate con cajas armadas a mano y con el video publicado.
// Entradas  : herramientas/texto-mp4.mjs y public/p3/demo.mp4.
// Salidas   : el resultado de node --test.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { esMp4, textoFueraDeMdat } from "./texto-mp4.mjs";

/**
 * Arma una caja de MP4 con su largo y su tipo.
 * @param {string} tipo - las cuatro letras de la caja.
 * @param {string} cuerpo - su contenido.
 * @returns {Buffer} los bytes de la caja.
 */
function caja(tipo, cuerpo) {
  const cabecera = Buffer.alloc(8);
  cabecera.writeUInt32BE(8 + cuerpo.length);
  cabecera.write(tipo, 4, "latin1");
  return Buffer.concat([cabecera, Buffer.from(cuerpo, "latin1")]);
}

test("reconoce un MP4 por su primera caja", () => {
  assert.equal(esMp4(caja("ftyp", "isom")), true);
  assert.equal(esMp4(Buffer.from("%PDF-1.7")), false);
});

test("devuelve los metadatos y deja fuera la imagen y el audio", () => {
  const datos = Buffer.concat([caja("ftyp", "isom"), caja("moov", "titulo visible"), caja("mdat", "comprimido")]);
  const texto = textoFueraDeMdat(datos);
  assert.ok(texto.includes("titulo visible"));
  assert.ok(!texto.includes("comprimido"));
});

test("una caja mal formada detiene la lectura en vez de callarse", () => {
  const rota = Buffer.concat([caja("ftyp", "isom"), Buffer.from([0, 0, 0, 99, 109, 111, 111, 118])]);
  assert.throws(() => textoFueraDeMdat(rota), /caja mal formada/);
});

test("el video publicado se lee entero y no lleva rutas locales en sus metadatos", () => {
  const datos = readFileSync(new URL("../public/p3/demo.mp4", import.meta.url));
  assert.equal(esMp4(datos), true);
  assert.doesNotMatch(textoFueraDeMdat(datos), /[A-Za-z]:\\|\/(?:Users|home)\//);
});
