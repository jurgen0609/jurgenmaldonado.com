// Propósito : prueba las tarjetas del carrusel de reportes por área y las diapositivas de los destacados de cada
//             capacidad (ADR 0020): qué entra, en qué orden y a dónde lleva cada una, y que sus textos tengan las
//             mismas claves en los dos idiomas.
// Entradas  : src/content/proyectos/*.json y src/content/reportes/*.json del repo.
// Salidas   : el resultado de node --test; falla si el carrusel no sale como se espera.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { armarDiapositivas, armarTarjetas, vistaDeDiapositiva } from "../src/i18n/carrusel.mjs";
import { TEXTOS_CARRUSEL } from "../src/i18n/textos.mjs";

/**
 * Lee los JSON de una colección.
 * @param {string} coleccion - la carpeta de la colección en src/content.
 * @returns {{ nombre: string, datos: object }[]} cada archivo con su nombre sin extensión.
 */
function leerColeccion(coleccion) {
  const carpeta = new URL(`../src/content/${coleccion}/`, import.meta.url);
  return readdirSync(carpeta)
    .filter((archivo) => archivo.endsWith(".json"))
    .map((archivo) => ({
      nombre: archivo.replace(/\.json$/, ""),
      datos: JSON.parse(readFileSync(new URL(archivo, carpeta), "utf8")),
    }));
}

const PROYECTOS = leerColeccion("proyectos").map(({ nombre, datos }) => ({ id: nombre, ...datos }));
const REPORTES = leerColeccion("reportes").map(({ nombre, datos }) => ({ slug: nombre, ...datos }));

test("el carrusel va del nivel estratégico al operativo, y P1 lleva a su caso", () => {
  assert.deepEqual(
    armarTarjetas(PROYECTOS, REPORTES, "es").map((tarjeta) => [tarjeta.nivel, tarjeta.url, tarjeta.accion]),
    [
      ["estrategico", "/proyectos/finanzas-banca/", "Ver el proyecto"],
      ["tactico", "/proyectos/itsm-analytics-e2e/", "Ver el proyecto"],
      ["tactico", "/proyectos/comercial-banca/", "Ver el proyecto"],
      ["tactico", "/proyectos/retencion-salud/", "Ver el proyecto"],
      ["operativo", "/proyectos/operaciones-mineria/", "Ver el proyecto"],
      ["operativo", "/proyectos/desercion-educacion/", "Ver el proyecto"],
    ],
  );
  assert.deepEqual(
    armarTarjetas(PROYECTOS, REPORTES, "en").map((tarjeta) => tarjeta.url),
    [
      "/en/projects/finanzas-banca/",
      "/en/projects/itsm-analytics-e2e/",
      "/en/projects/comercial-banca/",
      "/en/projects/retencion-salud/",
      "/en/projects/operaciones-mineria/",
      "/en/projects/desercion-educacion/",
    ],
  );
});

test("dentro de un nivel manda el orden, el proyecto va antes y sin nivel no entra", () => {
  const textos = { area: "Área", nombre: "Nombre", pregunta: "¿Pregunta?", demo: { altCaptura: "Captura" } };
  const reporte = (slug, orden) => ({ slug, comun: { nivel: "tactico", orden }, en: textos, es: textos });
  const proyecto = (id, nivel) => ({ id, comun: { nivel }, en: textos, es: textos });
  const tarjetas = armarTarjetas(
    [proyecto("caso", "tactico"), proyecto("sin-nivel", undefined)],
    [reporte("segundo", 2), reporte("primero", 1)],
    "es",
  );
  assert.deepEqual(
    tarjetas.map((tarjeta) => tarjeta.id),
    ["caso", "primero", "segundo"],
  );
  assert.throws(() => armarTarjetas([], [], "pt"), /Idioma inválido/);
});

/**
 * Arma la capacidad de la vista que reciben las diapositivas: un proyecto que la prueba y los reportes que la suman.
 * @param {string[]} reportes - los slugs de los reportes de la capacidad.
 * @returns {object} la capacidad.
 */
function capacidadDePrueba(reportes) {
  const textos = { desarrollos: ["Uno de {eventos} eventos"], etiquetaGrafico: "Barras de {eventos}" };
  const evidencia = {
    proyecto: "itsm-analytics-e2e",
    clave: "P1",
    nombreCorto: "Analítica ITSM",
    area: "Área",
    grafico: "barras",
    textos,
  };
  return { id: "data-modeling", evidencias: [evidencia], reportes };
}

test("los destacados van con el proyecto primero y después los reportes en orden de lectura, con sus cifras", () => {
  const diapositivas = armarDiapositivas(capacidadDePrueba(["operaciones-mineria", "finanzas-banca"]), REPORTES, "es");
  assert.deepEqual(
    diapositivas.map((diapositiva) => [diapositiva.fuente, diapositiva.url, diapositiva.grafico]),
    [
      ["Analítica ITSM, Área", "/proyectos/itsm-analytics-e2e/#buenas-practicas", "barras"],
      ["Finanzas: banca", "/proyectos/finanzas-banca/", "captura"],
      ["Operaciones: minería", "/proyectos/operaciones-mineria/", "captura"],
    ],
  );
  assert.deepEqual(diapositivas[0].desarrollos, ["Uno de 141,712 eventos"]);
  assert.equal(diapositivas[0].etiquetaGrafico, "Barras de 141,712");
  for (const diapositiva of diapositivas.slice(1)) {
    const { comun, es } = REPORTES.find((reporte) => reporte.slug === diapositiva.id);
    const posicion = comun.evidencias.findIndex(({ capacidad }) => capacidad === "data-modeling");
    assert.equal(diapositiva.portada, comun.evidencias[posicion].captura ?? comun.portada);
    assert.equal(diapositiva.etiquetaGrafico, es.evidencias[posicion].altCaptura ?? es.demo.altCaptura);
  }
});

test("una evidencia con captura propia muestra esa captura y su texto, y las demás la portada del reporte", () => {
  const retencion = REPORTES.find((reporte) => reporte.slug === "retencion-salud");
  const destacadoDe = (id) =>
    armarDiapositivas({ id, evidencias: [], reportes: ["retencion-salud"] }, REPORTES, "es")[0];
  const pipeline = destacadoDe("data-engineering");
  assert.match(pipeline.portada, /retencion-salud-pipeline\.png$/);
  assert.match(pipeline.etiquetaGrafico, /^Corrida del pipeline/);
  const modelo = destacadoDe("data-modeling");
  assert.equal(modelo.portada, retencion.comun.portada);
  assert.equal(modelo.etiquetaGrafico, retencion.es.demo.altCaptura);
});

test("el enlace de un destacado se nombra por capacidad en un proyecto y por área en un reporte", () => {
  const rotulos = { capacidad: "Data Modeling", verEn: "Verlo en", verProyecto: "Ver el proyecto" };
  assert.deepEqual(
    armarDiapositivas(capacidadDePrueba(["finanzas-banca"]), REPORTES, "es")
      .map((diapositiva) => vistaDeDiapositiva(diapositiva, rotulos))
      .map(({ enlace, nombreEnlace }) => [enlace, nombreEnlace]),
    [
      ["Verlo en Analítica ITSM", "Verlo en Analítica ITSM: Data Modeling"],
      ["Ver el proyecto", "Ver el proyecto: Finanzas: banca"],
    ],
  );
});

test("los destacados rechazan un reporte que falta, uno sin la capacidad y un idioma inválido", () => {
  assert.throws(() => armarDiapositivas(capacidadDePrueba(["otro"]), REPORTES, "es"), /falta otro/);
  const sinEvidencia = { ...capacidadDePrueba(["finanzas-banca"]), id: "dataops" };
  assert.throws(() => armarDiapositivas(sinEvidencia, REPORTES, "es"), /finanzas-banca no prueba dataops/);
  assert.throws(() => armarDiapositivas(capacidadDePrueba([]), REPORTES, "pt"), /Idioma inválido/);
});

test("los textos del carrusel tienen las mismas claves en los dos idiomas", () => {
  const claves = (textos) =>
    [textos, textos.nivelTarjeta, textos.destacados].map((grupo) => JSON.stringify(Object.keys(grupo))).join();
  assert.equal(claves(TEXTOS_CARRUSEL.en), claves(TEXTOS_CARRUSEL.es));
});
