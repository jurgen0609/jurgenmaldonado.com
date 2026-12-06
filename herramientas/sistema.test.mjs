// Propósito : prueba el generador de tokens.css y la medición de contraste del sistema de diseño.
// Entradas  : diseno/tokens.json y src/styles/tokens.css del repo.
// Salidas   : el resultado de node --test; falla si el CSS no coincide o si un par de color no alcanza su mínimo.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { PARES, luminancia, medirPares, razonContraste } from "./contraste.mjs";
import { RUTA_TOKENS, generarCss, sincronizarTokens, valorCss } from "./tokens.mjs";

const TOKENS = JSON.parse(readFileSync(RUTA_TOKENS, "utf8"));
const MODOS = 2;

test("el generador es determinista", () => {
  assert.equal(generarCss(TOKENS), generarCss(structuredClone(TOKENS)));
});

test("tokens.css versionado coincide con los tokens", () => {
  assert.equal(sincronizarTokens(true), true);
});

test("un color con modo claro sale con light-dark, claro primero", () => {
  assert.match(generarCss(TOKENS), /--color-fondo: light-dark\(#fafafa, #0a0a0b\);/);
});

test("el movimiento reducido lleva las duraciones de entrada a cero", () => {
  assert.match(generarCss(TOKENS), /@media \(prefers-reduced-motion: reduce\)[\s\S]*--duracion-entrada: 0ms;/);
});

test("los valores DTCG se convierten a CSS", () => {
  assert.equal(valorCss({ value: 0.75, unit: "rem" }, "dimension"), "0.75rem");
  assert.equal(valorCss([0.16, 1, 0.3, 1], "cubicBezier"), "cubic-bezier(0.16, 1, 0.3, 1)");
  assert.equal(valorCss(["Hanken Grotesk", "sans-serif"], "fontFamily"), '"Hanken Grotesk", sans-serif');
  assert.throws(() => valorCss({ value: 1 }, "color"));
});

test("la luminancia y la razón dan los valores de WCAG", () => {
  assert.equal(luminancia("#000000"), 0);
  assert.equal(luminancia("#ffffff"), 1);
  assert.equal(razonContraste("#000000", "#ffffff"), 21);
});

test("los 50 pares del sistema pasan su mínimo", () => {
  const medidas = medirPares(TOKENS);
  assert.equal(medidas.length, PARES.length * MODOS);
  assert.deepEqual(
    medidas.filter((medida) => !medida.esValida).map((medida) => `${medida.par} ${medida.modo}`),
    [],
  );
});

test("un color que no alcanza el mínimo se detecta", () => {
  const alterados = structuredClone(TOKENS);
  alterados.color["tinta-tenue"].$value = "#3a3a40";
  const fallas = medirPares(alterados).filter((medida) => !medida.esValida);
  assert.ok(fallas.some((medida) => medida.par === "tinta-tenue / fondo" && medida.modo === "oscuro"));
});
