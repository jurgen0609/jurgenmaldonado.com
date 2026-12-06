// Propósito : prueba el ajuste de la salida del build: el movimiento de la 404 de cada idioma y el sitemap.
// Entradas  : las funciones de src/integraciones/salida.mjs y carpetas temporales armadas por cada prueba.
// Salidas   : el resultado de node --test.
// Ejecución : npm test; crea y borra sus propias carpetas temporales.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { armarSitemap, entradaDeSitemap, escribirSitemap, moverPaginasDeError } from "./salida.mjs";

const ORIGEN = "https://ejemplo.test";

/**
 * Arma el HTML mínimo de una página con su canónica y sus pares de idioma.
 * @param {string} ruta - la ruta de la página, que es también su canónica.
 * @param {string} rutaPar - la ruta de su par en inglés.
 * @returns {string} el HTML.
 */
function paginaIndexable(ruta, rutaPar) {
  return [
    `<html><head><link rel="canonical" href="${ORIGEN}${ruta}">`,
    `<link rel="alternate" hreflang="es" href="${ORIGEN}${ruta}">`,
    `<link rel="alternate" hreflang="en" href="${ORIGEN}${rutaPar}">`,
    `<link rel="alternate" hreflang="x-default" href="${ORIGEN}${ruta}">`,
    "</head><body></body></html>",
  ].join("");
}

const PAGINA_DE_ERROR = '<html><head><meta name="robots" content="noindex"></head><body></body></html>';

/**
 * Crea una carpeta temporal con archivos, y la borra al terminar la prueba.
 * @param {import("node:test").TestContext} contexto - el contexto de la prueba.
 * @param {Record<string, string>} archivos - el contenido de cada archivo, por ruta relativa.
 * @returns {string} la ruta de la carpeta.
 */
function carpetaCon(contexto, archivos) {
  const carpeta = mkdtempSync(path.join(os.tmpdir(), "salida-"));
  contexto.after(() => rmSync(carpeta, { recursive: true, force: true }));
  for (const [ruta, contenido] of Object.entries(archivos)) {
    mkdirSync(path.dirname(path.join(carpeta, ruta)), { recursive: true });
    writeFileSync(path.join(carpeta, ruta), contenido);
  }
  return carpeta;
}

test("la 404 de inglés pasa de en/404/index.html a en/404.html, sin dejar la carpeta", (contexto) => {
  const carpeta = carpetaCon(contexto, { "en/404/index.html": PAGINA_DE_ERROR });
  assert.deepEqual(moverPaginasDeError(carpeta), ["en/404.html"]);
  assert.equal(readFileSync(path.join(carpeta, "en", "404.html"), "utf8"), PAGINA_DE_ERROR);
  assert.ok(!existsSync(path.join(carpeta, "en", "404")));
});

test("sin la 404 de inglés el ajuste falla con el idioma", (contexto) => {
  const carpeta = carpetaCon(contexto, { "index.html": paginaIndexable("/", "/en/") });
  assert.throws(() => moverPaginasDeError(carpeta), /404 de en/);
});

test("una página con noindex no entra al sitemap", () => {
  assert.equal(entradaDeSitemap(PAGINA_DE_ERROR, "404.html"), null);
});

test("una página indexable sin canónica corta el sitemap con su ruta", () => {
  assert.throws(() => entradaDeSitemap("<html><head></head></html>", "sin-canonica.html"), /sin-canonica\.html/);
});

test("la entrada de una página lleva su canónica y sus pares en el orden de la página", () => {
  assert.deepEqual(entradaDeSitemap(paginaIndexable("/sobre-mi/", "/en/about/"), "sobre-mi/index.html"), {
    loc: `${ORIGEN}/sobre-mi/`,
    alternas: [
      ["es", `${ORIGEN}/sobre-mi/`],
      ["en", `${ORIGEN}/en/about/`],
      ["x-default", `${ORIGEN}/sobre-mi/`],
    ],
  });
});

test("el sitemap ordena las URL y declara los hreflang como xhtml:link, sin lastmod", () => {
  const xml = armarSitemap([
    { loc: `${ORIGEN}/en/`, alternas: [["en", `${ORIGEN}/en/`]] },
    { loc: `${ORIGEN}/`, alternas: [["es", `${ORIGEN}/`]] },
  ]);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset '));
  assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((coincidencia) => coincidencia[1]);
  assert.deepEqual(locs, [`${ORIGEN}/`, `${ORIGEN}/en/`]);
  assert.ok(xml.includes(`<xhtml:link rel="alternate" hreflang="en" href="${ORIGEN}/en/"/>`));
  assert.ok(!xml.includes("lastmod"));
});

test("el sitemap escrito lleva las páginas indexables de toda la carpeta y deja fuera las 404", (contexto) => {
  const carpeta = carpetaCon(contexto, {
    "index.html": paginaIndexable("/", "/en/"),
    "en/index.html": paginaIndexable("/en/", "/en/"),
    "404.html": PAGINA_DE_ERROR,
    "en/404.html": PAGINA_DE_ERROR,
  });
  assert.equal(escribirSitemap(carpeta), 2);
  const xml = readFileSync(path.join(carpeta, "sitemap.xml"), "utf8");
  assert.equal((xml.match(/<url>/g) ?? []).length, 2);
  assert.ok(!xml.includes("404"));
});
