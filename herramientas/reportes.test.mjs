// Propósito : prueba la colección reportes (ADR 0020): su esquema, que cada marcador sea una cifra de la vitrina igual en
//             los dos idiomas, que ninguna cifra esté escrita a mano, el formato de las cifras y la ficha que se arma.
// Entradas  : src/content/reportes/*.json, src/datos/vitrina.json y src/datos/p1.json del repo.
// Salidas   : el resultado de node --test; falla si el contenido no cumple el contrato.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { z } from "astro/zod";

import { decimalesDe, formatearCifraVitrina, numeroDeVitrina, rellenar } from "../src/i18n/cifras.mjs";
import { escribirNumero } from "../src/i18n/formato.mjs";
import { armarFicha, datosEstructuradosDeReporte, esquemaDeReporte } from "../src/i18n/reportes.mjs";
import { rutasDeReporte } from "../src/i18n/textos.mjs";
import { REPORTES } from "./vitrina.mjs";

const leerJson = (ruta) => JSON.parse(readFileSync(new URL(ruta, import.meta.url), "utf8"));
const VITRINA = leerJson("../src/datos/vitrina.json");
const DATOS_P1 = leerJson("../src/datos/p1.json");
const CARPETA = new URL("../src/content/reportes/", import.meta.url);
const CONTENIDOS = readdirSync(CARPETA)
  .filter((archivo) => archivo.endsWith(".json"))
  .map((archivo) => ({ slug: archivo.replace(/\.json$/, ""), datos: leerJson(`../src/content/reportes/${archivo}`) }));
// La portada la resuelve Astro; fuera del build basta con que sea una ruta.
const ESQUEMA = esquemaDeReporte(() => z.string().min(1));

const marcadoresDe = (texto) => [...texto.matchAll(/\{(\w+)\}/g)].map(([, id]) => id).sort();

/**
 * Lista los textos de un valor con su ruta, para comparar los dos idiomas campo a campo.
 * @param {unknown} valor - un nodo del contenido.
 * @param {string} ruta - la ruta del nodo.
 * @returns {[string, string][]} pares de ruta y texto.
 */
function listarTextos(valor, ruta = "") {
  if (typeof valor === "string") {
    return [[ruta, valor]];
  }
  if (valor && typeof valor === "object") {
    return Object.entries(valor).flatMap(([clave, hijo]) => listarTextos(hijo, `${ruta}.${clave}`));
  }
  return [];
}

test("hay un reporte por cada ficha de la vitrina y cada uno cumple el esquema", () => {
  assert.deepEqual(
    CONTENIDOS.map(({ slug }) => slug),
    Object.keys(REPORTES),
  );
  for (const { slug, datos } of CONTENIDOS) {
    const resultado = ESQUEMA.safeParse(datos);
    assert.ok(resultado.success, `${slug}: ${resultado.error?.message}`);
  }
});

test("el esquema falla si falta un idioma, un campo o un elemento de una lista", () => {
  const [{ datos }] = CONTENIDOS;
  const sinIdioma = structuredClone(datos);
  delete sinIdioma.en;
  const sinCampo = structuredClone(datos);
  delete sinCampo.es.corte;
  const listaCorta = structuredClone(datos);
  listaCorta.en.cifras.pop();
  for (const alterado of [sinIdioma, sinCampo, listaCorta]) {
    assert.equal(ESQUEMA.safeParse(alterado).success, false);
  }
});

test("el esquema falla si una captura va sin su texto alternativo, o el texto sin la captura", () => {
  const { datos } = CONTENIDOS.find(({ slug }) => slug === "retencion-salud");
  const posicion = datos.comun.evidencias.findIndex(({ captura }) => captura);
  const sinTexto = structuredClone(datos);
  delete sinTexto.en.evidencias[posicion].altCaptura;
  const sinCaptura = structuredClone(datos);
  delete sinCaptura.comun.evidencias[posicion].captura;
  for (const alterado of [sinTexto, sinCaptura]) {
    assert.match(ESQUEMA.safeParse(alterado).error?.message ?? "", /captura y altCaptura van juntas/);
  }
});

test("cada marcador es una cifra de la vitrina y es el mismo en los dos idiomas", () => {
  for (const { slug, datos } of CONTENIDOS) {
    const textosEs = new Map(listarTextos(datos.es));
    for (const [ruta, textoEn] of listarTextos(datos.en)) {
      const donde = `${slug}${ruta}`;
      assert.deepEqual(marcadoresDe(textosEs.get(ruta)), marcadoresDe(textoEn), `marcadores distintos en ${donde}`);
      for (const id of marcadoresDe(textoEn)) {
        assert.ok(id in VITRINA.cifras, `{${id}} no es una cifra de la vitrina, en ${donde}`);
      }
    }
    for (const { id } of datos.comun.cifras) {
      assert.ok(id in VITRINA.cifras, `${id} no es una cifra de la vitrina, en ${slug}`);
    }
  }
});

test("ningún id de la vitrina coincide con uno de P1", () => {
  const repetidos = Object.keys(VITRINA.cifras).filter((id) => id in DATOS_P1.cifras);
  assert.deepEqual(repetidos, []);
});

test("ninguna cifra de la vitrina de dos o más dígitos está escrita a mano en los textos", () => {
  const formas = Object.keys(VITRINA.cifras)
    .map((id) => numeroDeVitrina(id).replace(/^[+−]/, ""))
    .filter((forma) => forma.replace(/[.,]/g, "").length > 1);
  for (const { slug, datos } of CONTENIDOS) {
    for (const [ruta, texto] of [...listarTextos(datos.en), ...listarTextos(datos.es)]) {
      for (const forma of formas) {
        const patron = new RegExp(`(^|[^\\d.,])${forma.replace(".", "\\.")}(?!\\d)`);
        assert.ok(!patron.test(texto), `${forma} a mano en ${slug}${ruta}`);
      }
    }
  }
});

test("el número de cada cifra es el que está escrito en el README", () => {
  for (const [id, { evidencia }] of Object.entries(VITRINA.cifras)) {
    assert.equal(numeroDeVitrina(id), evidencia.muestra, id);
  }
});

test("las cifras de la vitrina salen con el estándar en los dos idiomas, con su unidad", () => {
  assert.equal(formatearCifraVitrina("finUtilidadReal", "es"), "1,238 M");
  assert.equal(formatearCifraVitrina("finUtilidadReal", "en"), "1,238 M");
  assert.equal(formatearCifraVitrina("finBrechaPct", "es"), "+4.0 %");
  assert.equal(formatearCifraVitrina("finBrechaPct", "en"), "+4.0%");
  assert.equal(formatearCifraVitrina("opeDesvio", "es"), "−2,350 t");
  assert.equal(formatearCifraVitrina("opeRitmo", "en"), "6,870 t/h");
  assert.equal(rellenar("{opeCuadreTotal} y {eventos}", "es"), "12,804 y 141,712");
  assert.throws(() => formatearCifraVitrina("noExiste", "es"), /inválida/);
});

test("las cifras de P1 y las de la vitrina salen del mismo formato (ADR 0021)", () => {
  for (const [id, { valor }] of Object.entries(DATOS_P1.cifras)) {
    assert.equal(rellenar(`{${id}}`, "es"), rellenar(`{${id}}`, "en"), id);
    assert.equal(rellenar(`{${id}}`, "es"), escribirNumero(valor, decimalesDe(valor)), id);
  }
  for (const [id, { valor, evidencia }] of Object.entries(VITRINA.cifras)) {
    const decimales = evidencia.muestra.split(".")[1]?.length ?? 0;
    assert.equal(numeroDeVitrina(id).replace(/^\+/, ""), escribirNumero(valor, decimales), id);
    for (const idioma of ["en", "es"]) {
      assert.ok(formatearCifraVitrina(id, idioma).startsWith(numeroDeVitrina(id)), id);
    }
  }
});

test("la ficha trae sus cifras con valor, sus textos rellenos y el enlace a su carpeta del repo", () => {
  for (const { slug, datos } of CONTENIDOS) {
    for (const idioma of /** @type {("en" | "es")[]} */ (["en", "es"])) {
      const ficha = armarFicha(datos, idioma, slug);
      assert.deepEqual(
        ficha.cifras.map(({ id, valor }) => [id, valor]),
        datos.comun.cifras.map(({ id }) => [id, formatearCifraVitrina(id, idioma)]),
      );
      assert.deepEqual(
        ficha.problema.parrafos,
        datos[idioma].problema.parrafos.map((parrafo) => rellenar(parrafo, idioma)),
      );
      for (const [ruta, texto] of listarTextos([ficha.problema, ficha.ayuda, ficha.hice, ficha.practicas])) {
        assert.doesNotMatch(texto, /\{\w+\}/, `${slug}${ruta}`);
      }
      assert.equal(ficha.ayuda.puntos.length, 3, slug);
      assert.equal(ficha.meta.length, 3);
      assert.equal(ficha.repo, `${VITRINA.origen.repo}/tree/main/reportes/${slug}`);
    }
  }
});

test("Finanzas y Comercial todavía no declaran buenas prácticas; los otros tres, sí", () => {
  const sinPracticas = CONTENIDOS.filter(({ datos }) => !datos.es.practicas).map(({ slug }) => slug);
  assert.deepEqual(sinPracticas, ["comercial-banca", "finanzas-banca"]);
  const { datos } = CONTENIDOS.find(({ slug }) => slug === "retencion-salud");
  const listaCorta = structuredClone(datos);
  listaCorta.en.practicas.pop();
  assert.match(ESQUEMA.safeParse(listaCorta).error?.message ?? "", /no tiene el largo de es\.practicas/);
});

test("la ficha muestra las capturas propias de sus evidencias, en su orden y con su texto", () => {
  for (const { slug, datos } of CONTENIDOS) {
    for (const idioma of /** @type {("en" | "es")[]} */ (["en", "es"])) {
      const propias = datos.comun.evidencias.flatMap(({ captura }, posicion) =>
        captura ? [{ imagen: captura, texto: datos[idioma].evidencias[posicion].altCaptura }] : [],
      );
      assert.deepEqual(armarFicha(datos, idioma).capturas, propias, slug);
    }
  }
  const operaciones = CONTENIDOS.find(({ slug }) => slug === "operaciones-mineria").datos;
  assert.equal(armarFicha(operaciones, "es").capturas.length, 2);
});

test("la ficha de Finanzas enlaza su fuente pública; la de Operaciones, ninguna", () => {
  const [finanzas, operaciones] = ["finanzas-banca", "operaciones-mineria"].map((buscado) =>
    armarFicha(CONTENIDOS.find(({ slug }) => slug === buscado).datos, "es"),
  );
  assert.equal(finanzas.atribucion.mencion, "BCRPData");
  assert.ok(finanzas.atribucion.url);
  assert.equal(operaciones.atribucion.url, undefined);
  assert.throws(() => armarFicha(CONTENIDOS[0].datos, "pt"), /Idioma inválido/);
});

test("la ficha de Deserción enlaza su fuente pública en la mención que declara", () => {
  const { datos } = CONTENIDOS.find(({ slug }) => slug === "desercion-educacion");
  for (const idioma of ["es", "en"]) {
    const { atribucion } = armarFicha(datos, idioma);
    assert.equal(atribucion.mencion, "UCI Machine Learning Repository");
    assert.equal(atribucion.url, "https://doi.org/10.24432/C5MC89");
    assert.ok(atribucion.antes.includes("Realinho"));
  }
});

test("la ficha vive en /proyectos/ y en /en/projects/, y sus datos estructurados escapan «<»", () => {
  assert.deepEqual(rutasDeReporte("finanzas-banca"), {
    es: "/proyectos/finanzas-banca/",
    en: "/en/projects/finanzas-banca/",
  });
  const json = datosEstructuradosDeReporte({
    nombre: "Reporte",
    descripcion: "Una <b>descripción</b>.",
    idioma: "es",
    url: "https://ejemplo.com/reportes/uno/",
    sitio: "https://ejemplo.com/",
  });
  assert.ok(!json.includes("<"));
  assert.equal(JSON.parse(json)["@type"], "CreativeWork");
  assert.equal(JSON.parse(json).author["@id"], "https://ejemplo.com/#persona");
});
