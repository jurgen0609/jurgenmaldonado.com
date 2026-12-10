// Propósito : prueba el Worker de rangos contra un binding ASSETS falso que responde como Workers Static Assets:
//             200 con el archivo entero aunque el pedido traiga Range.
// Entradas  : worker/index.mjs.
// Salidas   : el resultado de node --test.

import assert from "node:assert/strict";
import { test } from "node:test";

import { servirConRango } from "./index.mjs";

const URL_VIDEO = "https://jurgenmaldonado.com/p3/demo.mp4";
const ETAG = '"abc123"';
const ARCHIVO = Uint8Array.from({ length: 100 }, (_, posicion) => posicion);

/**
 * Arma un binding ASSETS falso que guarda los pedidos que recibe.
 * @param {number} [estado] - el estado con que responde; 200 por defecto.
 * @returns {{fetch: (pedido: Request) => Promise<Response>, pedidos: Request[]}} el binding.
 */
function assetsFalso(estado = 200) {
  const pedidos = [];
  return {
    pedidos,
    async fetch(pedido) {
      pedidos.push(pedido);
      const cabeceras = { "Content-Type": "video/mp4", ETag: ETAG, "X-Content-Type-Options": "nosniff" };
      const conCuerpo = estado === 200 && pedido.method !== "HEAD";
      return new Response(conCuerpo ? ARCHIVO.slice() : null, { status: estado, headers: cabeceras });
    },
  };
}

/**
 * Arma un pedido al video.
 * @param {Record<string, string>} cabeceras - las cabeceras del pedido.
 * @param {string} [metodo] - GET por defecto.
 * @returns {Request} el pedido.
 */
function pedido(cabeceras, metodo = "GET") {
  return new Request(URL_VIDEO, { method: metodo, headers: cabeceras });
}

test("un rango da 206 con el tramo, su Content-Range y las cabeceras del asset", async () => {
  const assets = assetsFalso();
  const respuesta = await servirConRango(pedido({ Range: "bytes=0-1" }), assets);
  assert.equal(respuesta.status, 206);
  assert.equal(respuesta.headers.get("Content-Range"), "bytes 0-1/100");
  assert.equal(respuesta.headers.get("Content-Length"), "2");
  assert.equal(respuesta.headers.get("Accept-Ranges"), "bytes");
  assert.equal(respuesta.headers.get("X-Content-Type-Options"), "nosniff");
  assert.deepEqual(new Uint8Array(await respuesta.arrayBuffer()), Uint8Array.from([0, 1]));
  assert.equal(assets.pedidos[0].headers.get("Range"), null);
});

test("un tramo final corta los últimos bytes", async () => {
  const respuesta = await servirConRango(pedido({ Range: "bytes=-3" }), assetsFalso());
  assert.equal(respuesta.headers.get("Content-Range"), "bytes 97-99/100");
  assert.deepEqual(new Uint8Array(await respuesta.arrayBuffer()), Uint8Array.from([97, 98, 99]));
});

test("un rango fuera del archivo da 416 con el tamaño", async () => {
  const respuesta = await servirConRango(pedido({ Range: "bytes=100-" }), assetsFalso());
  assert.equal(respuesta.status, 416);
  assert.equal(respuesta.headers.get("Content-Range"), "bytes */100");
});

test("sin rango pasa el archivo entero y anuncia que acepta rangos", async () => {
  const respuesta = await servirConRango(pedido({}), assetsFalso());
  assert.equal(respuesta.status, 200);
  assert.equal(respuesta.headers.get("Accept-Ranges"), "bytes");
  assert.equal((await respuesta.arrayBuffer()).byteLength, 100);
});

test("varios tramos o un If-Range viejo dan el archivo entero", async () => {
  for (const cabeceras of [{ Range: "bytes=0-1,5-9" }, { Range: "bytes=0-1", "If-Range": '"viejo"' }]) {
    const respuesta = await servirConRango(pedido(cabeceras), assetsFalso());
    assert.equal(respuesta.status, 200);
    assert.equal((await respuesta.arrayBuffer()).byteLength, 100);
  }
});

test("un If-Range con el ETag actual mantiene el rango", async () => {
  const respuesta = await servirConRango(pedido({ Range: "bytes=10-19", "If-Range": ETAG }), assetsFalso());
  assert.equal(respuesta.status, 206);
});

test("un HEAD con rango da las cabeceras del tramo sin cuerpo", async () => {
  const assets = assetsFalso();
  const respuesta = await servirConRango(pedido({ Range: "bytes=0-1" }, "HEAD"), assets);
  assert.equal(respuesta.status, 206);
  assert.equal(respuesta.headers.get("Content-Length"), "2");
  assert.equal(respuesta.body, null);
  assert.equal(assets.pedidos[0].method, "GET");
});

test("un 304 o un 404 del asset pasan tal cual", async () => {
  for (const estado of [304, 404]) {
    const respuesta = await servirConRango(pedido({ Range: "bytes=0-1" }), assetsFalso(estado));
    assert.equal(respuesta.status, estado);
    assert.equal(respuesta.headers.get("Accept-Ranges"), null);
  }
});
