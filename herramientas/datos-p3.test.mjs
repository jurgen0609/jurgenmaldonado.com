// Propósito : prueba la copia de las cifras, la evaluación, la respuesta, el póster y el video de P3 (ADR 0022): que
//             la copia versionada sea coherente y que una cita ausente, una cifra o un archivo alterados y una ruta que
//             no existe en P3 se detecten.
// Entradas  : src/datos/p3.json, src/content/proyectos/itsm-data-agent.json, src/assets/p3/ y public/p3/ del repo.
// Salidas   : el resultado de node --test; falla si la copia no coincide con su evidencia o si un error no se detecta.
// Ejecución : npm test; solo lee, se puede repetir. La comparación con el repo de P3 la hace el gate local.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import {
  armarCifra,
  COMMIT_P3,
  decimalesDeMuestra,
  problemasDeCopia,
  problemasDeRutas,
  RUTA_DATOS_P3,
  RUTA_PROYECTO_P3,
} from "./datos-p3.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const DATOS = JSON.parse(readFileSync(RUTA_DATOS_P3, "utf8"));
const PROYECTO = JSON.parse(readFileSync(RUTA_PROYECTO_P3, "utf8"));
const leerCopia = (destino) => readFileSync(path.join(RAIZ, destino));

test("p3.json sale del commit fijado de P3", () => {
  assert.equal(DATOS.origen.commit, COMMIT_P3);
});

test("cada cifra coincide con su muestra, cada grupo con su fila y cada copia con su huella", () => {
  assert.ok(Object.keys(DATOS.cifras).length > 0, "p3.json no tiene cifras");
  assert.deepEqual(problemasDeCopia(DATOS, leerCopia), []);
});

test("los aciertos por grupo suman las preguntas del set y los aciertos de la corrida", () => {
  const sumar = (campo) => DATOS.grupos.reduce((total, grupo) => total + grupo[campo], 0);
  assert.equal(sumar("total"), DATOS.cifras.p3Preguntas.valor);
  assert.equal(sumar("aciertos"), DATOS.cifras.p3Aciertos.valor);
});

test("una cifra, un grupo o una copia alterados se detectan", () => {
  const alterado = structuredClone(DATOS);
  alterado.cifras.p3CostoPregunta.valor = 0.0007;
  alterado.grupos[0].aciertos -= 1;
  alterado.copias.video.sha256 = "0".repeat(64);
  const problemas = problemasDeCopia(alterado, leerCopia);
  assert.equal(problemas.length, 3);
  assert.match(problemas[0], /^p3CostoPregunta:/);
  assert.match(problemas[2], /demo\.mp4/);
});

test("los decimales son los que escribe la muestra, también el cero final", () => {
  assert.equal(decimalesDeMuestra("0.00060"), 5);
  assert.equal(decimalesDeMuestra("60"), 0);
  assert.equal(DATOS.cifras.p3CostoPregunta.decimales, 5);
});

test("una cita que ya no está en el README frena la generación", () => {
  const definicion = { id: "p3Metricas", cita: "one of 11 metrics", muestra: "11" };
  assert.equal(armarCifra(definicion, ["picks one of 11 metrics"]).evidencia.linea, 1);
  assert.throws(() => armarCifra(definicion, ["picks one of 12 metrics"]), /Cita inválida/);
});

test("un ADR o un archivo de código que no existe en P3 se detecta", () => {
  assert.deepEqual(
    problemasDeRutas(PROYECTO, () => true),
    [],
  );
  const alterado = structuredClone(PROYECTO);
  alterado.comun.evidencias[0].codigo.push("agente/no-existe.py");
  const problemas = problemasDeRutas(alterado, (ruta) => ruta !== "agente/no-existe.py");
  assert.equal(problemas.length, 1);
  assert.match(problemas[0], /no-existe\.py/);
});
