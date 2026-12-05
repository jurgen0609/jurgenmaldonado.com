// Propósito : prueba el lector de texto de PNG que usa la lista negra: lee los tres fragmentos de texto, comprimidos
//             o no, y no lee los píxeles.
// Entradas  : PNG armados en memoria; los fragmentos llevan CRC en cero porque el lector no lo valida.
// Salidas   : el resultado de node --test.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateSync } from "node:zlib";

import { esPng, textosDePng } from "./texto-png.mjs";

const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const TERMINO = "nombre-de-prueba";

/**
 * Arma un fragmento de PNG con su largo, su tipo, su contenido y un CRC en cero.
 * @param {string} tipo - el tipo de cuatro letras.
 * @param {Buffer} contenido - el contenido.
 * @returns {Buffer} el fragmento.
 */
function fragmento(tipo, contenido) {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(contenido.length);
  return Buffer.concat([largo, Buffer.from(tipo, "latin1"), contenido, Buffer.alloc(4)]);
}

const cero = Buffer.from([0]);

test("reconoce un PNG por su firma y no por la extensión", () => {
  assert.equal(esPng(Buffer.concat([FIRMA_PNG, fragmento("IEND", Buffer.alloc(0))])), true);
  assert.equal(esPng(Buffer.from("<svg></svg>")), false);
});

test("lee el texto de tEXt, zTXt e iTXt, comprimido o no", () => {
  const png = Buffer.concat([
    FIRMA_PNG,
    fragmento("tEXt", Buffer.concat([Buffer.from("Author"), cero, Buffer.from(TERMINO)])),
    fragmento("zTXt", Buffer.concat([Buffer.from("Comment"), cero, cero, deflateSync(Buffer.from(TERMINO))])),
    fragmento(
      "iTXt",
      Buffer.concat([
        Buffer.from("Title"),
        cero,
        Buffer.from([1, 0]),
        Buffer.from("es"),
        cero,
        cero,
        deflateSync(Buffer.from(TERMINO)),
      ]),
    ),
    fragmento("IEND", Buffer.alloc(0)),
  ]);
  const textos = textosDePng(png);
  assert.equal(textos.length, 3);
  for (const { texto } of textos) {
    assert.ok(texto.includes(TERMINO), texto);
  }
});

test("no lee los píxeles comprimidos de IDAT", () => {
  const png = Buffer.concat([FIRMA_PNG, fragmento("IDAT", Buffer.from(TERMINO)), fragmento("IEND", Buffer.alloc(0))]);
  assert.deepEqual(textosDePng(png), []);
});
