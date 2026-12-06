// Propósito : prueba las redirecciones de public/_redirects (ADR 0016): que cada URL anterior del sitemap de 161c907
//             y las de fuera de él lleguen con 301 a su par, que /, /cv/ y el PDF del CV no se redirijan, y que el
//             lector rechace lo que Cloudflare leería distinto.
// Entradas  : public/_redirects y herramientas/urls-anteriores.json; reglas armadas en la prueba.
// Salidas   : el resultado de node --test; falla si una URL anterior no llega a su par o una regla es inválida.
// Ejecución : npm test; no lee dist/ ni escribe nada, se puede repetir.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  CODIGO_PERMANENTE,
  RUTA_REDIRECCIONES,
  leerReglas,
  leerUrlsAnteriores,
  resolverRuta,
} from "./redirecciones.mjs";

// El sitemap de 161c907: 14 páginas por idioma (ADR 0016).
const URLS_EN_EL_SITEMAP = 28;
// Las dos que cambian de idioma en el mismo lugar, sin redirección.
const URLS_SIN_REDIRECCION = 2;
const REGLAS = leerReglas(readFileSync(RUTA_REDIRECCIONES, "utf8"));
const { sitemap, fueraDelSitemap } = leerUrlsAnteriores();

test("la lista trae las 28 URL del sitemap de 161c907, sin repetir, y 26 cambian de lugar", () => {
  assert.equal(sitemap.length, URLS_EN_EL_SITEMAP);
  assert.equal(new Set(sitemap.map((url) => url.anterior)).size, URLS_EN_EL_SITEMAP);
  const quietas = sitemap.filter((url) => url.anterior === url.nueva).map((url) => url.anterior);
  assert.deepEqual(quietas, ["/", "/cv/"]);
  assert.equal(sitemap.length - quietas.length, URLS_EN_EL_SITEMAP - URLS_SIN_REDIRECCION);
});

for (const url of [...sitemap, ...fueraDelSitemap]) {
  test(`${url.anterior} llega a ${url.nueva}`, () => {
    const resultado = resolverRuta(REGLAS, url.anterior);
    if (url.anterior === url.nueva) {
      assert.equal(resultado, null, `${url.anterior} no debe redirigir: cambia de idioma en el mismo lugar`);
      return;
    }
    assert.deepEqual(resultado, { destino: url.nueva, codigo: CODIGO_PERMANENTE });
  });
}

test("ninguna ruta nueva se redirige: el destino de cada 301 se sirve tal cual", () => {
  for (const url of [...sitemap, ...fueraDelSitemap]) {
    assert.equal(resolverRuta(REGLAS, url.nueva), null, `${url.nueva} vuelve a redirigir`);
  }
});

test("el lector rechaza una regla sin 301, un marcador con nombre y una estática después de un splat", () => {
  assert.throws(() => leerReglas("/a /b"), /Regla inválida en línea 1/);
  assert.throws(() => leerReglas("/a /b 302"), /Regla inválida/);
  assert.throws(() => leerReglas("/a/:id /b/:id 301"), /Origen inválido/);
  assert.throws(() => leerReglas("/a/*/b /c 301"), /Origen inválido/);
  assert.throws(() => leerReglas("/a/* /b/:splat 301\n/c /d 301"), /va después de una con splat/);
});

test("gana la primera regla que coincide y el splat puede quedar vacío", () => {
  const reglas = leerReglas("# comentario\n/a/ /x/ 301\n/a/* /b/:splat 301\n/* /c/:splat 301");
  assert.deepEqual(resolverRuta(reglas, "/a/"), { destino: "/x/", codigo: CODIGO_PERMANENTE });
  assert.deepEqual(resolverRuta(reglas, "/a/uno/"), { destino: "/b/uno/", codigo: CODIGO_PERMANENTE });
  assert.deepEqual(resolverRuta(reglas, "/z"), { destino: "/c/z", codigo: CODIGO_PERMANENTE });
  const soloSplat = leerReglas("/a/* /b/:splat 301");
  assert.deepEqual(resolverRuta(soloSplat, "/a/"), { destino: "/b/", codigo: CODIGO_PERMANENTE });
  assert.equal(resolverRuta(soloSplat, "/b/"), null);
});
