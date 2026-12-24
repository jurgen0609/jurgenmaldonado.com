// Propósito : prueba el detector del glosario (ADR 0016): que encuentre cada traducción prohibida sin importar
//             mayúsculas, tildes ni saltos de línea, solo como palabra completa, fuera del código y en los atributos
//             que se leen, y que deje pasar lo que se queda en español.
// Entradas  : herramientas/glosario.json y fragmentos de HTML armados en la prueba.
// Salidas   : el resultado de node --test; falla si el detector deja pasar una traducción o marca una que no lo es.
// Ejecución : npm test; no lee dist/ ni escribe nada, se puede repetir.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import { leerGlosario, leerNombresPropios, textoVisible, traduccionesEn } from "./glosario.mjs";

const GLOSARIO = leerGlosario();
const DECLARADO = JSON.parse(readFileSync(path.join(import.meta.dirname, "glosario.json"), "utf8"));

/**
 * Devuelve las traducciones que el detector encuentra en un HTML, como texto en minúsculas.
 * @param {string} html - el fragmento de HTML.
 * @returns {string[]} cada traducción encontrada.
 */
function encontradasEn(html) {
  return traduccionesEn(textoVisible(html), GLOSARIO).map((hallazgo) => hallazgo.encontrada.toLowerCase());
}

test("el glosario declara los 13 términos del ADR 0016 y lo que se queda en español", () => {
  assert.equal(DECLARADO.terminos.length, 13);
  assert.deepEqual(DECLARADO.seQuedanEnEspanol, ["ingesta", "cifra de control"]);
  assert.deepEqual(
    DECLARADO.revisionManual.map((entrada) => entrada.palabra),
    ["indicador", "esquema", "medida", "consulta"],
  );
});

test("cada traducción prohibida se detecta en un párrafo", () => {
  for (const { traduccion } of GLOSARIO) {
    assert.deepEqual(encontradasEn(`<p>Un texto con ${traduccion} en medio.</p>`), [traduccion.toLowerCase()]);
  }
});

test("la detección ignora mayúsculas, tildes y saltos de línea, y exige palabra completa", () => {
  assert.deepEqual(encontradasEn("<p>El Tablero y los LOTES.</p>"), ["tablero", "lotes"]);
  assert.deepEqual(encontradasEn("<p>un almacen\n  de datos</p>"), ["almacen de datos"]);
  assert.deepEqual(encontradasEn("<p>loteria, tableros123 y cuarentenario</p>"), []);
});

test("el código, los scripts y los estilos quedan fuera; los atributos leídos, dentro", () => {
  assert.deepEqual(encontradasEn("<pre><code>-- un lote de P1</code></pre><p>texto</p>"), []);
  assert.deepEqual(encontradasEn("<p>la columna <code>lote</code> de P1</p>"), []);
  assert.deepEqual(encontradasEn("<script>const tablero = 1;</script><style>.lote{}</style>"), []);
  assert.deepEqual(encontradasEn('<img alt="El tablero de P1"><meta name="description" content="Un lote">'), [
    "tablero",
    "lote",
  ]);
});

test("lo que se queda en español y lo que va a revisión manual no se marcan", () => {
  assert.deepEqual(encontradasEn("<p>La ingesta, la cifra de control y el indicador.</p>"), []);
  assert.deepEqual(encontradasEn("<p>Un esquema, una medida y una consulta, a medida que avanza.</p>"), []);
});

test("cada hallazgo dice el término en inglés y trae el texto original con su contexto", () => {
  const [hallazgo] = traduccionesEn(textoVisible("<p>Se cargó el último Lote del día.</p>"), GLOSARIO);
  assert.equal(hallazgo.ingles, "batch");
  assert.equal(hallazgo.encontrada, "Lote");
  assert.equal(hallazgo.contexto, "Se cargó el último Lote del día.");
});

test("un nombre de página del reporte de P1 se descuenta como página o sin traducir, y en ningún otro lugar", () => {
  // Nombre de prueba con una traducción prohibida dentro: los nombres vigentes de P1 no traen ninguna.
  const nombres = ["pagina calidad de datos"];
  const buscar = (html) => traduccionesEn(textoVisible(html), GLOSARIO, nombres).map((hallazgo) => hallazgo.encontrada);
  assert.deepEqual(buscar("<p>La página Calidad de datos lista las cifras.</p>"), []);
  assert.deepEqual(buscar('<img alt="Página Calidad de datos del reporte">'), []);
  assert.deepEqual(buscar('<td class="pagina" translate="no">Calidad de datos</td>'), []);
  assert.deepEqual(buscar("<p>Calidad de datos declarativa, en la página Calidad de datos.</p>"), ["Calidad de datos"]);
});

test("cada página del reporte de P1 se arma como «página <nombre>», sin mayúsculas ni tildes", () => {
  assert.equal(leerNombresPropios().length, DECLARADO.nombresPropios.paginasDelReporteP1.length);
  assert.ok(leerNombresPropios().includes("pagina confianza de la informacion"));
});

test("una frase larga se cuenta una vez y no otra por su palabra corta, y el reporte sigue el orden del texto", () => {
  assert.deepEqual(encontradasEn("<p>El almacén de datos, después el almacén y un lote.</p>"), [
    "almacén de datos",
    "almacén",
    "lote",
  ]);
});

test("las entidades del HTML se resuelven antes de buscar", () => {
  assert.deepEqual(encontradasEn("<p>almac&#233;n&nbsp;de datos y marca de&#x20;agua</p>"), [
    "almacén de datos",
    "marca de agua",
  ]);
});
