// Propósito : sirve el video del caso de P3 con pedidos por rango (206), que Safari exige para reproducirlo:
//             Workers Static Assets responde 200 con el archivo entero aunque el pedido traiga Range (ADR 0023).
// Entradas  : el pedido del navegador y el binding ASSETS con los archivos de dist/. Solo llegan las rutas de
//             run_worker_first en wrangler.jsonc; el resto del sitio lo sirve el Asset Worker sin pasar por acá.
// Salidas   : la respuesta del asset, entera o en un tramo, con Accept-Ranges: bytes.

import { interpretarRango, RANGO_INSATISFACIBLE } from "./rango.mjs";

const ESTADO_OK = 200;
const ESTADO_PARCIAL = 206;
const ESTADO_INSATISFACIBLE = 416;

/**
 * Copia una respuesta del asset y anuncia que acepta rangos.
 * @param {Response} asset - la respuesta del Asset Worker.
 * @returns {Response} la misma respuesta; si es 200, con Accept-Ranges: bytes.
 */
function anunciarRangos(asset) {
  if (asset.status !== ESTADO_OK) {
    return asset;
  }
  const respuesta = new Response(asset.body, asset);
  respuesta.headers.set("Accept-Ranges", "bytes");
  return respuesta;
}

/**
 * Arma el pedido al asset sin las cabeceras de rango: el tramo se corta acá, sobre el archivo entero.
 * @param {Request} pedido - el pedido del navegador.
 * @returns {Request} un GET a la misma URL; un HEAD también necesita el cuerpo para saber el tamaño.
 */
function pedirArchivoEntero(pedido) {
  const cabeceras = new Headers(pedido.headers);
  cabeceras.delete("Range");
  cabeceras.delete("If-Range");
  return new Request(pedido.url, { method: "GET", headers: cabeceras });
}

/**
 * Dice si el rango sigue valiendo: un If-Range distinto del ETag actual pide el archivo entero.
 * @param {Request} pedido - el pedido del navegador.
 * @param {Response} asset - la respuesta del Asset Worker.
 * @returns {boolean} true si no hay If-Range o si coincide con el ETag.
 */
function esRangoVigente(pedido, asset) {
  const validador = pedido.headers.get("If-Range");
  return validador === null || validador === asset.headers.get("ETag");
}

/**
 * Arma la respuesta de un tramo, o el 416 si el tramo no existe.
 * @param {Response} asset - la respuesta del Asset Worker, de la que salen las cabeceras.
 * @param {ArrayBuffer} cuerpo - el archivo entero.
 * @param {{inicio: number, fin: number} | string} rango - el tramo pedido o RANGO_INSATISFACIBLE.
 * @param {boolean} esHead - true si el pedido es HEAD y la respuesta va sin cuerpo.
 * @returns {Response} el 206 con Content-Range, o el 416 con el tamaño.
 */
function responderTramo(asset, cuerpo, rango, esHead) {
  const tamano = cuerpo.byteLength;
  const cabeceras = new Headers(asset.headers);
  cabeceras.set("Accept-Ranges", "bytes");
  // El cuerpo ya viene decodificado: una Content-Encoding copiada del asset describiría otros bytes.
  cabeceras.delete("Content-Encoding");
  if (rango === RANGO_INSATISFACIBLE) {
    cabeceras.set("Content-Range", `bytes */${tamano}`);
    cabeceras.set("Content-Length", "0");
    return new Response(null, { status: ESTADO_INSATISFACIBLE, headers: cabeceras });
  }
  const tramo = cuerpo.slice(rango.inicio, rango.fin + 1);
  cabeceras.set("Content-Range", `bytes ${rango.inicio}-${rango.fin}/${tamano}`);
  cabeceras.set("Content-Length", String(tramo.byteLength));
  return new Response(esHead ? null : tramo, { status: ESTADO_PARCIAL, headers: cabeceras });
}

/**
 * Responde un pedido con el asset, cortando el tramo que pide su cabecera Range.
 * @param {Request} pedido - el pedido del navegador.
 * @param {{fetch: (pedido: Request) => Promise<Response>}} assets - el binding ASSETS.
 * @returns {Promise<Response>} 206 con el tramo; 416 si no existe; si no, la respuesta del asset con
 *   Accept-Ranges (un 304 o un 404 pasan tal cual).
 */
export async function servirConRango(pedido, assets) {
  const cabeceraRango = pedido.headers.get("Range");
  if (cabeceraRango === null) {
    return anunciarRangos(await assets.fetch(pedido));
  }
  const asset = await assets.fetch(pedirArchivoEntero(pedido));
  if (asset.status !== ESTADO_OK || !esRangoVigente(pedido, asset)) {
    return anunciarRangos(asset);
  }
  const esHead = pedido.method === "HEAD";
  const cuerpo = await asset.arrayBuffer();
  const rango = interpretarRango(cabeceraRango, cuerpo.byteLength);
  if (rango === null) {
    return anunciarRangos(new Response(esHead ? null : cuerpo, asset));
  }
  return responderTramo(asset, cuerpo, rango, esHead);
}

export default {
  /**
   * Punto de entrada del Worker.
   * @param {Request} pedido - el pedido del navegador.
   * @param {{ASSETS: {fetch: (pedido: Request) => Promise<Response>}}} entorno - los bindings de wrangler.jsonc.
   * @returns {Promise<Response>} la respuesta de servirConRango.
   */
  fetch(pedido, entorno) {
    return servirConRango(pedido, entorno.ASSETS);
  },
};
