// Propósito : prueba el CV público y el método de How I work (ADR 0011): que los dos idiomas vayan parejos, que las
//             fechas vayan en orden, que no se publique una certificación en curso ni un contacto privado, que los
//             años de la trayectoria del inicio no superen los del CV, que cada dato de About cite su respaldo en el
//             CV, y cómo se escribe un periodo en cada idioma.
// Entradas  : src/content/cv.json, src/content/metodo.json y src/content/inicio.json del repo; copias alteradas de
//             ellos para ver fallar cada regla.
// Salidas   : el resultado de node --test; falla si el CV o el método rompen una regla, o si una regla no detecta la
//             copia alterada.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  aniosDeExperiencia,
  formatearAnios,
  formatearMes,
  formatearPeriodo,
  nombreDeCertificacion,
  problemasDelCv,
  problemasDeRespaldo,
} from "../src/i18n/cv.mjs";
import { problemasDelMetodo } from "../src/i18n/metodo.mjs";
import { hallazgosPrivados } from "./contenido-privado.mjs";

const leerJson = (archivo) => JSON.parse(readFileSync(new URL(`../src/content/${archivo}`, import.meta.url), "utf8"));
const CV = leerJson("cv.json");
const METODO = leerJson("metodo.json");
const INICIO = leerJson("inicio.json");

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
  assert.deepEqual(hallazgosPrivados(JSON.stringify(CV)), []);
});

test("los patrones del contenido privado detectan lo que buscan", () => {
  assert.deepEqual(hallazgosPrivados("DP-600, en proceso"), ["enCurso"]);
  assert.deepEqual(hallazgosPrivados("(51) 912 345 678"), ["telefono"]);
  assert.deepEqual(hallazgosPrivados("alguien@gmail.com"), ["correoPersonal"]);
});

test("los años de la franja de trayectoria del inicio no superan los que da el CV", () => {
  const anios = aniosDeExperiencia(CV.comun.experiencia, CV.comun.actualizado);
  for (const idioma of ["en", "es"]) {
    const [aniosDeTrayectoria] = INICIO[idioma].trayectoria.cifras;
    assert.ok(
      aniosDeTrayectoria.valor <= anios,
      `${idioma}: la trayectoria dice ${aniosDeTrayectoria.valor} y el CV da ${anios}`,
    );
  }
});

test("cada dato de About cita su respaldo en el CV, en los dos idiomas", () => {
  for (const idioma of ["en", "es"]) {
    assert.deepEqual(problemasDeRespaldo(INICIO[idioma].sobreMi.datos, CV, idioma), []);
  }
});

test("problemasDeRespaldo detecta una entrada que no existe, una cita ausente y un número que la cita no tiene", () => {
  const respaldo = { seccion: "experiencia", id: "ferreyros", cita: "Lideré como Tech Lead a 4 analistas" };
  const datos = [
    { cifra: "4 analistas", respaldo: { ...respaldo, id: "inventado" } },
    { cifra: "4 analistas", respaldo: { ...respaldo, cita: "Lideré a 40 analistas" } },
    { cifra: "5 analistas", respaldo },
    { cifra: "Desde 2024", respaldo: { seccion: "docencia", id: "cibertec", cita: "2023-11" } },
  ];
  const mensajes = problemasDeRespaldo(datos, CV, "es");
  assert.equal(mensajes.length, datos.length);
  assert.match(mensajes[0], /no hay inventado en experiencia/);
  assert.match(mensajes[1], /la cita no está en experiencia ferreyros/);
  assert.match(mensajes[2], /5 no está en la cita/);
  assert.match(mensajes[3], /2024 no está en la cita/);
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

test("Sobre mí resume un periodo en años, con uno solo si empieza y termina el mismo año", () => {
  assert.equal(formatearAnios({ inicio: "2024-11", fin: "2026-10" }, "Present"), "2024 – 2026");
  assert.equal(formatearAnios({ inicio: "2022-06", fin: "2022-12" }, "Present"), "2022");
  assert.equal(formatearAnios({ inicio: "2023-11", fin: null }, "actualidad"), "2023 – actualidad");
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

test("una certificación con nombre en español muestra en inglés la traducción y el nombre oficial", () => {
  const conTraduccion = { nombre: "Excel Avanzado", nombreEn: "Advanced Excel" };
  assert.equal(nombreDeCertificacion(conTraduccion, "en"), "Advanced Excel (Excel Avanzado)");
  assert.equal(nombreDeCertificacion(conTraduccion, "es"), "Excel Avanzado");
  assert.equal(nombreDeCertificacion({ nombre: "Tableau" }, "en"), "Tableau");
});
