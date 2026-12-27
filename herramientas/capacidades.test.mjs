// Propósito : prueba la vista por capacidad (ADR 0010, 0013, 0018 y 0020): la taxonomía, la evidencia de cada proyecto,
//             cómo agruparPorCapacidad la junta con sus reportes por área y sus artículos, la ordena, deja fuera la capacidad sin evidencia y da
//             página a la que tiene dos fuentes, los enlaces de la evidencia al repo del proyecto, y los textos y
//             los datos estructurados de la página de una capacidad.
// Entradas  : src/content/capacidades.json, src/content/proyectos/*.json, src/content/reportes/*.json y el frontmatter de
//             src/content/articulos/*/en.md del repo; enlacesDeEvidencia, con una evidencia de prueba.
// Salidas   : el resultado de node --test; falla si una evidencia no tiene prueba, si la vista no sale como se espera o
//             si un enlace al repo no apunta a donde GitHub sirve el archivo.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import {
  agruparPorCapacidad,
  datosEstructuradosDeCapacidad,
  enlacesDeEvidencia,
  MINIMO_FUENTES,
  resumirFuentes,
  textosDeCapacidad,
} from "../src/i18n/capacidades.mjs";
import { armarDiapositivas } from "../src/i18n/carrusel.mjs";

const CAPACIDADES = JSON.parse(readFileSync(new URL("../src/content/capacidades.json", import.meta.url), "utf8"));
const CARPETA_PROYECTOS = new URL("../src/content/proyectos/", import.meta.url);
const PROYECTOS = readdirSync(CARPETA_PROYECTOS)
  .filter((archivo) => archivo.endsWith(".json"))
  .map((archivo) => ({
    id: archivo.replace(/\.json$/, ""),
    ...JSON.parse(readFileSync(new URL(archivo, CARPETA_PROYECTOS), "utf8")),
  }));
const CARPETA_REPORTES = new URL("../src/content/reportes/", import.meta.url);
const REPORTES = readdirSync(CARPETA_REPORTES)
  .filter((archivo) => archivo.endsWith(".json"))
  .map((archivo) => ({
    slug: archivo.replace(/\.json$/, ""),
    ...JSON.parse(readFileSync(new URL(archivo, CARPETA_REPORTES), "utf8")),
  }));
// Las capacidades con evidencia hoy, en el orden de la taxonomía, y las que esperan su primera evidencia.
const CAPACIDADES_VISIBLES = ["data-engineering", "data-quality", "data-modeling", "bi-visualization", "dataops", "ai"];
const CAPACIDADES_SIN_EVIDENCIA = ["governance"];
// Los proyectos que prueban cada capacidad, en el orden de su clave.
const PROYECTOS_POR_CAPACIDAD = {
  "data-engineering": ["itsm-analytics-e2e"],
  "data-quality": ["itsm-analytics-e2e"],
  "data-modeling": ["itsm-analytics-e2e", "itsm-data-agent"],
  "bi-visualization": ["itsm-analytics-e2e"],
  dataops: ["itsm-analytics-e2e", "itsm-data-agent"],
  ai: ["itsm-data-agent"],
};
// Las capacidades con dos fuentes hoy: las que tienen página (ADR 0013). BI & Visualization la gana con los reportes
// por área (ADR 0020).
const CAPACIDADES_CON_PAGINA = ["data-engineering", "data-quality", "data-modeling", "bi-visualization", "dataops"];
// Los reportes por área que prueban cada capacidad, en el orden de lectura del carrusel.
const REPORTES_POR_CAPACIDAD = {
  "data-engineering": ["retencion-salud", "operaciones-mineria"],
  "data-modeling": [
    "finanzas-banca",
    "comercial-banca",
    "retencion-salud",
    "operaciones-mineria",
    "desercion-educacion",
  ],
  "bi-visualization": [
    "finanzas-banca",
    "comercial-banca",
    "retencion-salud",
    "operaciones-mineria",
    "desercion-educacion",
  ],
};
const CARPETA_ARTICULOS = new URL("../src/content/articulos/", import.meta.url);
const PATRON_CAPACIDAD_ARTICULO = /^capacidad:\s*"?([\w-]+)"?\s*$/m;
// Los artículos del repo en la forma que recibe la vista: basta su capacidad y su ruta.
const ARTICULOS = readdirSync(CARPETA_ARTICULOS).map((slug) => ({
  capacidad: PATRON_CAPACIDAD_ARTICULO.exec(readFileSync(new URL(`${slug}/en.md`, CARPETA_ARTICULOS), "utf8"))?.[1],
  titulo: slug,
  url: `/writing/${slug}/`,
}));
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
  test(`con el contenido del sitio salen las 6 capacidades con evidencia, en orden, en ${idioma}`, () => {
    const vista = agruparPorCapacidad(CAPACIDADES, PROYECTOS, idioma);
    assert.deepEqual(
      vista.map((capacidad) => capacidad.id),
      CAPACIDADES_VISIBLES,
    );
    for (const capacidad of vista) {
      assert.ok(capacidad.descripcion, `falta la descripción de ${capacidad.id}`);
      assert.ok(capacidad.icono, `falta el ícono de ${capacidad.id}`);
      assert.ok(capacidad.evidencias.every((evidencia) => evidencia.textos?.construido));
    }
  });

  test(`con el contenido del sitio tienen página las 5 capacidades con dos fuentes, en ${idioma}`, () => {
    const vista = agruparPorCapacidad(CAPACIDADES, PROYECTOS, idioma, ARTICULOS, REPORTES);
    assert.deepEqual(
      vista.filter((capacidad) => capacidad.pagina).map((capacidad) => capacidad.id),
      CAPACIDADES_CON_PAGINA,
    );
  });
}

for (const idioma of /** @type {("en" | "es")[]} */ (["es", "en"])) {
  test(`cada tarjeta lleva sus proyectos y después los reportes que la prueban, en ${idioma}`, () => {
    const vista = agruparPorCapacidad(CAPACIDADES, PROYECTOS, idioma, [], REPORTES);
    assert.deepEqual(
      vista.map((capacidad) => [capacidad.id, armarDiapositivas(capacidad, REPORTES, idioma).map(({ id }) => id)]),
      CAPACIDADES_VISIBLES.map((id) => [id, [...PROYECTOS_POR_CAPACIDAD[id], ...(REPORTES_POR_CAPACIDAD[id] ?? [])]]),
    );
  });
}

test("los reportes por área suman fuentes solo a las capacidades que prueban", () => {
  const vista = agruparPorCapacidad(CAPACIDADES, PROYECTOS, "es", ARTICULOS, REPORTES);
  const conReportes = vista.filter((capacidad) => capacidad.reportes.length > 0);
  assert.deepEqual(
    Object.fromEntries(conReportes.map(({ id, reportes }) => [id, [...reportes].sort()])),
    Object.fromEntries(Object.entries(REPORTES_POR_CAPACIDAD).map(([id, reportes]) => [id, [...reportes].sort()])),
  );
  for (const capacidad of vista) {
    assert.equal(
      capacidad.fuentes,
      capacidad.evidencias.length + capacidad.reportes.length + capacidad.articulos.length,
    );
  }
});

test("la vista rechaza un reporte de una capacidad fuera de la taxonomía", () => {
  const ajeno = [{ slug: "otro", comun: { evidencias: [{ capacidad: "sql-magic" }] } }];
  assert.throws(
    () => agruparPorCapacidad(CAPACIDADES, [proyectoDePrueba(["dataops"])], "en", [], ajeno),
    /Capacidad inválida en el reporte otro: sql-magic/,
  );
});

test("cada evidencia de un proyecto tiene sus textos en los dos idiomas", () => {
  for (const { id, comun, en, es } of PROYECTOS) {
    assert.equal(en.evidencias.length, comun.evidencias.length, `textos en inglés de ${id}`);
    assert.equal(es.evidencias.length, comun.evidencias.length, `textos en español de ${id}`);
  }
});

test("cada proyecto tiene su área y 3 o 4 desarrollos por evidencia, la misma cantidad en los dos idiomas", () => {
  for (const { id, en, es } of PROYECTOS) {
    assert.ok(en.area && es.area, `falta el área de ${id}`);
    en.evidencias.forEach(({ desarrollos }, posicion) => {
      const donde = `${id}, evidencia ${posicion + 1}`;
      assert.ok(desarrollos.length >= 3 && desarrollos.length <= 4, `desarrollos fuera de rango en ${donde}`);
      assert.equal(es.evidencias[posicion].desarrollos.length, desarrollos.length, `idiomas distintos en ${donde}`);
    });
  }
});

test("la vista lleva el área del proyecto en el idioma pedido", () => {
  for (const idioma of ["en", "es"]) {
    const [primera] = agruparPorCapacidad(CAPACIDADES, PROYECTOS, idioma);
    assert.equal(primera.evidencias[0].area, PROYECTOS[0][idioma].area);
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

test("cada capacidad lleva todos sus artículos en su orden, y la que no tiene artículos lleva una lista vacía", () => {
  const articulos = [
    { capacidad: "dataops", titulo: "Uno", url: "/writing/uno/" },
    { capacidad: "data-modeling", titulo: "Otro", url: "/writing/otro/" },
    { capacidad: "dataops", titulo: "Dos", url: "/writing/dos/" },
  ];
  const vista = agruparPorCapacidad(CAPACIDADES, [proyectoDePrueba(["dataops", "data-quality"])], "en", articulos);
  assert.deepEqual(
    vista.map((capacidad) => [capacidad.id, capacidad.articulos.map((articulo) => articulo.url)]),
    [
      ["data-quality", []],
      ["dataops", ["/writing/uno/", "/writing/dos/"]],
    ],
  );
  const sinArticulos = agruparPorCapacidad(CAPACIDADES, [proyectoDePrueba(["dataops"])], "en");
  assert.deepEqual(sinArticulos[0].articulos, []);
});

test("una capacidad tiene página desde dos fuentes, y un artículo cuenta como fuente", () => {
  assert.equal(MINIMO_FUENTES, 2);
  const otroProyecto = { ...proyectoDePrueba(["data-quality"]), id: "otro-proyecto" };
  const articulos = [{ capacidad: "dataops", titulo: "Uno", url: "/writing/uno/" }];
  const vista = agruparPorCapacidad(
    CAPACIDADES,
    [proyectoDePrueba(["dataops", "data-quality", "data-modeling"]), otroProyecto],
    "es",
    articulos,
  );
  assert.deepEqual(
    vista.map((capacidad) => [capacidad.id, capacidad.fuentes, capacidad.pagina?.es ?? null]),
    [
      ["data-quality", 2, "/capacidades/data-quality/"],
      ["data-modeling", 1, null],
      ["dataops", 2, "/capacidades/dataops/"],
    ],
  );
  assert.deepEqual(vista[0].pagina, { en: "/en/capabilities/data-quality/", es: "/capacidades/data-quality/" });
});

test("un artículo solo no da página a una capacidad sin evidencia de un proyecto", () => {
  const articulos = [
    { capacidad: "governance", titulo: "Uno", url: "/writing/uno/" },
    { capacidad: "governance", titulo: "Dos", url: "/writing/dos/" },
  ];
  const vista = agruparPorCapacidad(CAPACIDADES, [proyectoDePrueba(["dataops"])], "en", articulos);
  assert.deepEqual(
    vista.map((capacidad) => capacidad.id),
    ["dataops"],
  );
});

test("las fuentes de una capacidad se escriben con su cantidad, en singular o plural, sin la parte vacía", () => {
  const unaYUna = { evidencias: [{}], articulos: [{}] };
  assert.equal(resumirFuentes(unaYUna, "en"), "Evidence from 1 project and 1 article");
  assert.equal(resumirFuentes(unaYUna, "es"), "Evidencia de 1 proyecto y 1 artículo");
  assert.equal(resumirFuentes({ evidencias: [{}, {}], articulos: [] }, "en"), "Evidence from 2 projects");
  assert.equal(
    resumirFuentes({ evidencias: [{}], articulos: [{}, {}] }, "es"),
    "Evidencia de 1 proyecto y 2 artículos",
  );
  const conReportes = { evidencias: [{}], reportes: ["a", "b"], articulos: [] };
  assert.equal(resumirFuentes(conReportes, "es"), "Evidencia de 1 proyecto y 2 reportes");
  assert.equal(
    resumirFuentes({ ...conReportes, articulos: [{}] }, "en"),
    "Evidence from 1 project, 2 reports and 1 article",
  );
  assert.throws(() => resumirFuentes(unaYUna, "pt"), /Idioma inválido/);
});

test("los textos de la página de una capacidad tienen las mismas claves en los dos idiomas", () => {
  const claves = (textos) => JSON.stringify(Object.keys(textos)) + JSON.stringify(Object.keys(textos.etiquetas));
  assert.equal(claves(textosDeCapacidad("en")), claves(textosDeCapacidad("es")));
  assert.throws(() => textosDeCapacidad("pt"), /Idioma inválido/);
});

test("los datos estructurados de una capacidad son una CollectionPage con sus fuentes en orden y «<» escapado", () => {
  const json = datosEstructuradosDeCapacidad({
    nombre: "Data Quality",
    descripcion: "Stop a <script> figure.",
    idioma: "en",
    url: "https://ejemplo.com/capabilities/data-quality/",
    sitio: "https://ejemplo.com/",
    partes: [
      { nombre: "P1", url: "https://ejemplo.com/projects/p1/#data-quality" },
      { nombre: "Uno", url: "https://ejemplo.com/writing/uno/" },
    ],
  });
  assert.ok(!json.includes("<"), "el JSON no puede traer «<» sin escapar");
  const datos = JSON.parse(json);
  assert.equal(datos["@type"], "CollectionPage");
  assert.equal(datos.about.name, "Data Quality");
  assert.equal(datos.description, "Stop a <script> figure.");
  assert.equal(datos.author["@id"], "https://ejemplo.com/#persona");
  assert.deepEqual(
    datos.mainEntity.itemListElement.map((item) => [item.position, item.name]),
    [
      [1, "P1"],
      [2, "Uno"],
    ],
  );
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
