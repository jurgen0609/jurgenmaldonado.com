// Propósito : prueba la vista por capacidad (ADR 0010): la taxonomía, la evidencia de cada proyecto, cómo
//             agruparPorCapacidad la junta con su artículo, la ordena y deja fuera la capacidad sin evidencia, y los
//             enlaces de la evidencia al repo del proyecto.
// Entradas  : src/content/capacidades.json y src/content/proyectos/*.json del repo; enlacesDeEvidencia, con una
//             evidencia de prueba.
// Salidas   : el resultado de node --test; falla si una evidencia no tiene prueba, si la vista no sale como se espera o
//             si un enlace al repo no apunta a donde GitHub sirve el archivo.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { agruparPorCapacidad, enlacesDeEvidencia } from "../src/i18n/capacidades.mjs";

const CAPACIDADES = JSON.parse(readFileSync(new URL("../src/content/capacidades.json", import.meta.url), "utf8"));
const CARPETA_PROYECTOS = new URL("../src/content/proyectos/", import.meta.url);
const PROYECTOS = readdirSync(CARPETA_PROYECTOS)
  .filter((archivo) => archivo.endsWith(".json"))
  .map((archivo) => ({
    id: archivo.replace(/\.json$/, ""),
    ...JSON.parse(readFileSync(new URL(archivo, CARPETA_PROYECTOS), "utf8")),
  }));
// Las capacidades con evidencia hoy, en el orden de la taxonomía, y las que esperan su primera evidencia.
const CAPACIDADES_VISIBLES = ["data-engineering", "data-quality", "data-modeling", "bi-visualization", "dataops"];
const CAPACIDADES_SIN_EVIDENCIA = ["governance", "ai"];
const PATRON_ADR = /^docs\/adr\/\d{4}-[a-z0-9-]+\.md$/;

/**
 * Arma un proyecto mínimo con una evidencia por capacidad, para probar la vista sin el contenido del sitio.
 * @param {string[]} ids - las capacidades de su evidencia, en orden.
 * @returns {{ id: string, comun: object, en: object, es: object }} el proyecto de prueba.
 */
function proyectoDePrueba(ids) {
  const textos = { evidencias: ids.map((id) => ({ construido: `Construido para ${id}` })) };
  return {
    id: "proyecto-de-prueba",
    comun: {
      clave: "PX",
      evidencias: ids.map((id) => ({ capacidad: id, adrs: ["docs/adr/0001-prueba.md"], codigo: [] })),
    },
    en: textos,
    es: textos,
  };
}

/**
 * Dice si una ruta es relativa a la raíz del repo del proyecto: sin barra inicial, sin subir de carpeta y sin URL.
 * @param {string} ruta - la ruta de un archivo o carpeta del repo.
 * @returns {boolean} true si se puede enlazar dentro del repo.
 */
function esRutaDelRepo(ruta) {
  return !ruta.startsWith("/") && !ruta.includes("://") && !ruta.split("/").includes("..");
}

test("la taxonomía tiene ids y órdenes únicos, y una descripción en los dos idiomas", () => {
  const ids = CAPACIDADES.map((capacidad) => capacidad.id);
  const ordenes = CAPACIDADES.map((capacidad) => capacidad.orden);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(ordenes).size, ordenes.length);
  for (const capacidad of CAPACIDADES) {
    assert.ok(capacidad.en.descripcion && capacidad.es.descripcion, `falta una descripción en ${capacidad.id}`);
  }
});

test("la taxonomía declara governance y ai antes de que tengan evidencia", () => {
  const ids = CAPACIDADES.map((capacidad) => capacidad.id);
  for (const id of CAPACIDADES_SIN_EVIDENCIA) {
    assert.ok(ids.includes(id), `falta ${id} en la taxonomía`);
  }
});

for (const idioma of ["en", "es"]) {
  test(`con el contenido del sitio salen las 5 capacidades con evidencia, en orden, en ${idioma}`, () => {
    const vista = agruparPorCapacidad(CAPACIDADES, PROYECTOS, idioma);
    assert.deepEqual(
      vista.map((capacidad) => capacidad.id),
      CAPACIDADES_VISIBLES,
    );
    for (const capacidad of vista) {
      assert.ok(capacidad.descripcion, `falta la descripción de ${capacidad.id}`);
      assert.ok(capacidad.evidencias.every((evidencia) => evidencia.textos?.construido));
    }
  });
}

test("cada evidencia de un proyecto tiene sus textos en los dos idiomas", () => {
  for (const { id, comun, en, es } of PROYECTOS) {
    assert.equal(en.evidencias.length, comun.evidencias.length, `textos en inglés de ${id}`);
    assert.equal(es.evidencias.length, comun.evidencias.length, `textos en español de ${id}`);
  }
});

test("cada evidencia tiene al menos un ADR o un archivo de código, con rutas del repo del proyecto", () => {
  for (const { id, comun } of PROYECTOS) {
    for (const evidencia of comun.evidencias) {
      const donde = `${id}, ${evidencia.capacidad}`;
      assert.ok(evidencia.adrs.length + evidencia.codigo.length > 0, `sin prueba en ${donde}`);
      for (const adr of evidencia.adrs) {
        assert.match(adr, PATRON_ADR, `ADR inválido en ${donde}`);
      }
      for (const ruta of evidencia.codigo) {
        assert.ok(esRutaDelRepo(ruta), `ruta de código inválida en ${donde}: ${ruta}`);
      }
    }
  }
});

test("una evidencia con gráfico o captura trae su texto en los dos idiomas, y sin ellos no lo trae", () => {
  for (const { id, comun, en, es } of PROYECTOS) {
    comun.evidencias.forEach((evidencia, posicion) => {
      for (const textos of [en, es]) {
        const { etiquetaGrafico, captura } = textos.evidencias[posicion];
        assert.equal(Boolean(etiquetaGrafico), Boolean(evidencia.grafico), `etiqueta del gráfico en ${id}`);
        assert.equal(Boolean(captura), Boolean(evidencia.captura), `textos de la captura en ${id}`);
      }
    });
  }
});

test("una capacidad sin evidencia no sale en la vista", () => {
  const vista = agruparPorCapacidad(CAPACIDADES, [proyectoDePrueba(["dataops", "data-quality"])], "es");
  assert.deepEqual(
    vista.map((capacidad) => capacidad.id),
    ["data-quality", "dataops"],
  );
  assert.equal(vista[0].evidencias[0].clave, "PX");
});

test("cada capacidad lleva su primer artículo, y la que no tiene artículo lleva null", () => {
  const articulos = [
    { capacidad: "dataops", titulo: "Uno", url: "/writing/uno/" },
    { capacidad: "dataops", titulo: "Dos", url: "/writing/dos/" },
  ];
  const vista = agruparPorCapacidad(CAPACIDADES, [proyectoDePrueba(["dataops", "data-quality"])], "en", articulos);
  assert.deepEqual(
    vista.map((capacidad) => [capacidad.id, capacidad.articulo?.url ?? null]),
    [
      ["data-quality", null],
      ["dataops", "/writing/uno/"],
    ],
  );
  const sinArticulos = agruparPorCapacidad(CAPACIDADES, [proyectoDePrueba(["dataops"])], "en");
  assert.equal(sinArticulos[0].articulo, null);
});

test("la vista rechaza un artículo de una capacidad fuera de la taxonomía", () => {
  const ajeno = [{ capacidad: "sql-magic", titulo: "Uno", url: "/writing/uno/" }];
  assert.throws(
    () => agruparPorCapacidad(CAPACIDADES, [proyectoDePrueba(["dataops"])], "en", ajeno),
    /Capacidad inválida en el artículo \/writing\/uno\/: sql-magic/,
  );
});

test("la vista rechaza una capacidad fuera de la taxonomía, una repetida y un idioma inválido", () => {
  assert.throws(() => agruparPorCapacidad(CAPACIDADES, [proyectoDePrueba(["sql-magic"])], "en"), /inválida/);
  assert.throws(() => agruparPorCapacidad(CAPACIDADES, [proyectoDePrueba(["dataops", "dataops"])], "en"), /repetida/);
  assert.throws(() => agruparPorCapacidad(CAPACIDADES, PROYECTOS, "pt"), /Idioma inválido/);
});

test("los enlaces de una evidencia nombran cada ADR por su número y abren las carpetas en tree y los archivos en blob", () => {
  const repo = "https://github.com/cuenta/proyecto";
  const { registros, archivos } = enlacesDeEvidencia(
    { capacidad: "dataops", adrs: ["docs/adr/0007-linters-publicos.md"], codigo: ["ingesta/", "dw/085_reglas.sql"] },
    repo,
  );
  assert.deepEqual(registros, [{ nombre: "ADR 0007", url: `${repo}/blob/main/docs/adr/0007-linters-publicos.md` }]);
  assert.deepEqual(archivos, [
    { nombre: "ingesta/", url: `${repo}/tree/main/ingesta/` },
    { nombre: "dw/085_reglas.sql", url: `${repo}/blob/main/dw/085_reglas.sql` },
  ]);
});
