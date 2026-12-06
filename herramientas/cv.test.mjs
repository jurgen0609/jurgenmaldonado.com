// Propósito : prueba el CV público y el método de How I work (ADR 0011): que los dos idiomas vayan parejos, que las
//             fechas vayan en orden, que no se publique una certificación en curso ni un contacto privado, que los
//             años del resumen del inicio no superen los del CV, y cómo se escribe un periodo en cada idioma.
// Entradas  : src/content/cv.json, src/content/metodo.json y src/content/inicio.json del repo; copias alteradas de
//             ellos para ver fallar cada regla.
// Salidas   : el resultado de node --test; falla si el CV o el método rompen una regla, o si una regla no detecta la
//             copia alterada.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { aniosDeExperiencia, formatearMes, formatearPeriodo, problemasDelCv } from "../src/i18n/cv.mjs";
import { problemasDelMetodo } from "../src/i18n/metodo.mjs";

const leerJson = (archivo) => JSON.parse(readFileSync(new URL(`../src/content/${archivo}`, import.meta.url), "utf8"));
const CV = leerJson("cv.json");
const METODO = leerJson("metodo.json");
const INICIO = leerJson("inicio.json");
// Lo que el CV público no lleva (ADR 0011): una certificación en curso, un teléfono o un correo personal.
const PATRON_EN_CURSO = /\b(?:en proceso|en curso|in progress|ongoing)\b/i;
const PATRON_TELEFONO = /(?:\+?51[\s-]?)?\b9\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/;
const PATRON_CORREO_PERSONAL = /@(?:gmail|hotmail|outlook|yahoo)\./i;

/**
 * Devuelve una copia profunda de un contenido, para alterarla sin tocar el original.
 * @param {object} contenido - el contenido leído de un JSON.
 * @returns {object} la copia.
 */
function copiar(contenido) {
  return structuredClone(contenido);
}

test("el CV del repo no tiene problemas de paridad ni de fechas", () => {
  assert.deepEqual(problemasDelCv(CV), []);
});

test("problemasDelCv detecta un empleo con distinta cantidad de logros en cada idioma", () => {
  const cv = copiar(CV);
  cv.es.experiencia[0].logros.push("Un logro que el inglés no tiene.");
  assert.match(problemasDelCv(cv).join("\n"), /experiencia 1: \d+ logros en en y \d+ en es/);
});

test("problemasDelCv detecta un idioma con un empleo de menos", () => {
  const cv = copiar(CV);
  cv.en.experiencia.pop();
  assert.match(problemasDelCv(cv).join("\n"), /en\.experiencia/);
});

test("problemasDelCv detecta un empleo que termina antes de empezar y uno fuera de orden", () => {
  const cv = copiar(CV);
  cv.comun.experiencia[0].fin = "2020-01";
  const mensajes = problemasDelCv(cv).join("\n");
  assert.match(mensajes, /termina \(2020-01\) antes de empezar/);
  assert.match(mensajes, /termina después de/);
});

test("el CV no publica una certificación en curso, un teléfono ni un correo personal", () => {
  const texto = JSON.stringify(CV);
  assert.doesNotMatch(texto, PATRON_EN_CURSO);
  assert.doesNotMatch(texto, PATRON_TELEFONO);
  assert.doesNotMatch(texto, PATRON_CORREO_PERSONAL);
});

test("los patrones del contenido privado detectan lo que buscan", () => {
  assert.match("DP-600, en proceso", PATRON_EN_CURSO);
  assert.match("(51) 912 345 678", PATRON_TELEFONO);
  assert.match("alguien@gmail.com", PATRON_CORREO_PERSONAL);
});

test("los años del resumen del inicio no superan los que da el CV", () => {
  const anios = aniosDeExperiencia(CV.comun.experiencia, CV.comun.actualizado);
  for (const idioma of ["en", "es"]) {
    const [aniosDelResumen] = INICIO[idioma].resumen.datos;
    assert.ok(
      aniosDelResumen.valor <= anios,
      `${idioma}: el resumen dice ${aniosDelResumen.valor} y el CV da ${anios}`,
    );
  }
});

test("aniosDeExperiencia cuenta desde el primer empleo que no es práctica y cuenta entero el mes de fin", () => {
  const experiencia = [
    { inicio: "2024-11", fin: "2026-10" },
    { inicio: "2018-12", fin: "2019-11", esPractica: true },
  ];
  assert.equal(aniosDeExperiencia(experiencia, "2026-12"), 2);
  assert.equal(aniosDeExperiencia([{ inicio: "2024-01", fin: null }], "2026-12"), 3);
});

test("un periodo se escribe con el mes abreviado de cada idioma", () => {
  assert.equal(formatearMes("2024-11", "en"), "Nov 2024");
  assert.equal(formatearMes("2024-09", "es"), "set. 2024");
  assert.equal(formatearPeriodo({ inicio: "2023-11", fin: null }, "en", "Present"), "Nov 2023 – Present");
  assert.throws(() => formatearMes("2024-11", "fr"), /Idioma inválido/);
});

test("el método del repo no tiene problemas de paridad", () => {
  assert.deepEqual(problemasDelMetodo(METODO), []);
});

test("problemasDelMetodo detecta una evidencia sin etiqueta y un toolkit de más", () => {
  const metodo = copiar(METODO);
  metodo.comun.pasos[0].evidencias.push("https://example.com/");
  metodo.comun.toolkits.push({ id: "otro", nombre: "otro" });
  const mensajes = problemasDelMetodo(metodo).join("\n");
  assert.match(mensajes, /paso problema: 1 etiquetas para 2 enlaces/);
  assert.match(mensajes, /toolkits: \d+ filas para \d+ toolkits/);
});

test("el método no enlaza al código de los toolkits", () => {
  const enlaces = METODO.comun.pasos.flatMap((paso) => paso.evidencias);
  for (const toolkit of METODO.comun.toolkits) {
    assert.ok(!enlaces.some((enlace) => enlace.includes(toolkit.id)), `enlace al código de ${toolkit.id}`);
  }
});
