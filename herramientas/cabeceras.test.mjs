// Propósito : prueba el generador de public/_headers: el hash de cada código en línea, qué scripts cuentan, la
//             política, el noindex de workers.dev y los topes de Cloudflare (ADR 0005 y 0015).
// Entradas  : fragmentos de HTML armados en la prueba; hashes de referencia calculados con openssl.
// Salidas   : el resultado de node --test; falla si un hash, la política o un tope no salen como se espera.
// Ejecución : npm test; no lee dist/ ni escribe nada, se puede repetir.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  MAXIMO_CARACTERES_LINEA,
  MAXIMO_REGLAS,
  armarPolitica,
  codigoEnLinea,
  fuenteDeHash,
  generarCabeceras,
  hashesDePaginas,
  problemasDeTopes,
} from "./cabeceras.mjs";

// Calculados con: printf '%s' "<texto>" | openssl dgst -sha256 -binary | base64.
const HASH_VACIO = "'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='";
const SCRIPT_REFERENCIA = 'console.log("hola");\n';
const HASH_REFERENCIA = "'sha256-xVCZP9vyrJ5RtE/k3VcGVnKBxmYJKUxKk4jALBj8Lm8='";

test("el hash coincide con el de openssl, con el formato que lee la CSP", () => {
  assert.equal(fuenteDeHash(""), HASH_VACIO);
  assert.equal(fuenteDeHash(SCRIPT_REFERENCIA), HASH_REFERENCIA);
});

test("un CRLF da el mismo hash que un LF, como lo normaliza el navegador", () => {
  assert.equal(fuenteDeHash(SCRIPT_REFERENCIA.replace("\n", "\r\n")), HASH_REFERENCIA);
});

test("cuentan los scripts que ejecutan en línea y no los de src ni los bloques de datos", () => {
  const html = [
    "<script>uno()</script>",
    '<script type="module">dos()</script>',
    '<script type="module" src="/_astro/tres.js"></script>',
    '<script type="application/ld+json">{"@type":"Person"}</script>',
  ].join("");
  assert.deepEqual(codigoEnLinea(html).scripts, ["uno()", "dos()"]);
});

test("cuentan todos los estilos en línea, con o sin atributos", () => {
  const html = '<style>a{color:red}</style><style data-x="1">b{color:blue}</style>';
  assert.deepEqual(codigoEnLinea(html).estilos, ["a{color:red}", "b{color:blue}"]);
});

test("el mismo código en varias páginas da un solo hash, y el orden no cambia el resultado", () => {
  const paginas = ["<script>a()</script><style>x{}</style>", "<style>x{}</style><script>a()</script>"];
  const hashes = hashesDePaginas(paginas);
  assert.equal(hashes.scripts.length, 1);
  assert.equal(hashes.estilos.length, 1);
  assert.deepEqual(hashesDePaginas([...paginas].reverse()), hashes);
});

test("la política bloquea por defecto y abre solo lo del sitio, sus hashes y el reporte de Power BI", () => {
  const politica = armarPolitica({ scripts: [HASH_REFERENCIA], estilos: [HASH_VACIO] });
  assert.match(politica, /^default-src 'none'; /);
  assert.ok(politica.includes(`script-src 'self' https://static.cloudflareinsights.com ${HASH_REFERENCIA};`));
  assert.ok(politica.includes(`style-src 'self' ${HASH_VACIO};`));
  assert.ok(politica.includes("media-src 'self';"));
  assert.ok(politica.includes("frame-src https://app.powerbi.com;"));
  assert.ok(politica.includes("frame-ancestors 'none'"));
  assert.doesNotMatch(politica, /script-src[^;]*unsafe/);
});

test("la política abre a Web Analytics solo el beacon en script-src; las mediciones van a 'self'", () => {
  const directivas = armarPolitica({ scripts: [], estilos: [] }).split("; ");
  assert.ok(directivas.includes("script-src 'self' https://static.cloudflareinsights.com"));
  assert.ok(directivas.includes("connect-src 'self'"));
  const otras = directivas.filter((directiva) => !/^script-src /.test(directiva));
  assert.ok(otras.every((directiva) => !directiva.includes("cloudflareinsights")));
});

test("el archivo lleva una regla para todo el sitio con la CSP aplicada y las cabeceras fijas", () => {
  const texto = generarCabeceras({ scripts: [], estilos: [] });
  const lineas = texto.split("\n");
  assert.match(lineas[0], /^# /);
  assert.equal(lineas[1], "/*");
  // El nombre completo con sus dos puntos: Content-Security-Policy-Report-Only no bloquea nada.
  for (const nombre of ["Content-Security-Policy", "Strict-Transport-Security", "X-Content-Type-Options"]) {
    assert.ok(
      lineas.some((linea) => linea.startsWith(`  ${nombre}: `)),
      `falta ${nombre}`,
    );
  }
  assert.ok(texto.endsWith("\n"));
});

test("los assets con hash de /_astro/ quitan la caché por defecto y quedan inmutables, después de la regla general", () => {
  const lineas = generarCabeceras({ scripts: [], estilos: [] }).split("\n");
  const regla = lineas.indexOf("/_astro/*");
  assert.ok(regla > lineas.indexOf("/*"), "la regla de /_astro/ va después de la general");
  assert.deepEqual(lineas.slice(regla + 1, regla + 3), [
    "  ! Cache-Control",
    "  Cache-Control: public, max-age=31536000, immutable",
  ]);
});

test("los hosts de workers.dev quedan fuera del índice y el dominio no lleva noindex", () => {
  const lineas = generarCabeceras({ scripts: [], estilos: [] }).split("\n");
  const regla = lineas.indexOf("https://:worker.:cuenta.workers.dev/*");
  assert.ok(regla > 0, "falta la regla de los hosts de workers.dev");
  assert.equal(lineas[regla + 1], "  X-Robots-Tag: noindex");
  const otrasReglas = lineas.filter((linea, posicion) => posicion !== regla + 1);
  assert.ok(
    otrasReglas.every((linea) => !linea.includes("X-Robots-Tag")),
    "noindex fuera de la regla de workers.dev",
  );
});

test("los topes de Cloudflare se detectan: una línea larga y demasiadas reglas", () => {
  assert.deepEqual(problemasDeTopes(generarCabeceras({ scripts: [], estilos: [] })), []);
  const lineaLarga = `/*\n  X-Prueba: ${"a".repeat(MAXIMO_CARACTERES_LINEA)}\n`;
  assert.equal(problemasDeTopes(lineaLarga).length, 1);
  const reglas = Array.from({ length: MAXIMO_REGLAS + 1 }, (_, posicion) => `/r${posicion}\n  X-Prueba: 1`).join("\n");
  assert.equal(problemasDeTopes(reglas).length, 1);
});
