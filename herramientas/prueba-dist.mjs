// Propósito : prueba el sitio ya construido: que cada inicio traiga en el HTML, sin JavaScript, las 38 herramientas,
//             las 9 prácticas, las cifras finales de P1 y la atribución de sus datos, y que su JavaScript quepa en
//             el presupuesto comprimido.
// Entradas  : dist/index.html y dist/es/index.html, con los scripts que referencian en dist/; src/datos/stack.json,
//             src/datos/p1.json y src/content/inicio.json.
// Salidas   : el resultado de node --test; falla si falta contenido sin JavaScript o si se pasa el presupuesto.
// Ejecución : npm run build y después npm run prueba:dist; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { gzipSync } from "node:zlib";

import { formatearCifra } from "../src/i18n/formato.mjs";
import { ENLACES } from "../src/i18n/textos.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const DIST = path.join(RAIZ, "dist");
const PAGINAS = { en: "index.html", es: path.join("es", "index.html") };
// Presupuesto de docs/marca.md: 30 kB de JavaScript comprimido por página.
const PRESUPUESTO_JS_BYTES = 30 * 1024;
// Las cifras de P1 que el inicio muestra con su valor final en el HTML.
const CIFRAS_EN_HTML = ["pctSla", "medianaHoras", "p90Horas", "eventos", "reglas", "lotes"];
const STACK = JSON.parse(readFileSync(path.join(RAIZ, "src", "datos", "stack.json"), "utf8"));
const DATOS_P1 = JSON.parse(readFileSync(path.join(RAIZ, "src", "datos", "p1.json"), "utf8"));
const INICIO = JSON.parse(readFileSync(path.join(RAIZ, "src", "content", "inicio.json"), "utf8"));

/**
 * Lee una página del sitio construido.
 * @param {string} archivo - la ruta de la página dentro de dist.
 * @returns {string} el HTML.
 * @throws {Error} si el sitio no está construido.
 */
function leerPagina(archivo) {
  const ruta = path.join(DIST, archivo);
  if (!existsSync(ruta)) {
    throw new Error(`No existe ${ruta}: corre npm run build antes de npm run prueba:dist`);
  }
  return readFileSync(ruta, "utf8");
}

/**
 * Suma el JavaScript de una página comprimido con gzip: los scripts en línea y los que carga por src.
 * @param {string} html - el HTML de la página.
 * @returns {number} los bytes comprimidos.
 */
function bytesJsComprimidos(html) {
  const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
  return scripts.reduce((total, [, atributos, contenido]) => {
    const src = atributos.match(/src="([^"]+)"/)?.[1];
    const codigo = src ? readFileSync(path.join(DIST, src)) : Buffer.from(contenido);
    return total + gzipSync(codigo).length;
  }, 0);
}

/**
 * Cuenta los elementos de una lista dentro del bloque que abre un id.
 * @param {string} html - el HTML de la página.
 * @param {string} id - el id del bloque.
 * @returns {number} la cantidad de li hasta el primer cierre de lista.
 */
function itemsDelBloque(html, id) {
  const inicio = html.indexOf(`id="${id}"`);
  assert.ok(inicio >= 0, `falta el bloque ${id}`);
  const bloque = html.slice(inicio, html.indexOf("</ul>", inicio));
  return bloque.match(/<li[\s>]/g)?.length ?? 0;
}

const totalHerramientas = STACK.grupos.reduce((total, grupo) => total + grupo.herramientas.length, 0);

for (const [idioma, archivo] of Object.entries(PAGINAS)) {
  test(`${archivo} trae sin JavaScript las ${totalHerramientas} herramientas y las ${STACK.practicas.length} prácticas`, () => {
    const html = leerPagina(archivo);
    const fichas = html.match(/<li class="ficha"/g)?.length ?? 0;
    assert.equal(fichas, totalHerramientas);
    assert.equal(itemsDelBloque(html, "panel-practicas"), STACK.practicas.length);
  });

  test(`${archivo} trae las cifras finales de P1 en el HTML`, () => {
    const html = leerPagina(archivo);
    for (const id of CIFRAS_EN_HTML) {
      const texto = formatearCifra(DATOS_P1.cifras[id].valor, idioma);
      assert.ok(html.includes(texto), `falta ${id} (${texto}) en ${archivo}`);
    }
  });

  test(`${archivo} atribuye los datos de P1 bajo la captura, con su fuente y su licencia`, () => {
    const html = leerPagina(archivo);
    const pie = html.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/)?.[1];
    assert.ok(pie, `falta el pie de la captura en ${archivo}`);
    assert.ok(pie.includes(`href="${ENLACES.datosP1}"`), "el pie no enlaza al registro de datos");
    assert.ok(pie.includes(`href="${ENLACES.licenciaDatosP1}"`), "el pie no enlaza a la licencia");
    // Astro puede perder el espacio entre dos expresiones: se compara el texto visible, sin etiquetas.
    const fuente = INICIO[idioma].proyecto.fuenteDatos;
    const esperado = `${fuente.prefijo} ${fuente.titulo}, ${fuente.autoria}, ${fuente.licencia}. ${fuente.cambios}`;
    assert.equal(
      pie
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim(),
      esperado,
    );
  });

  test(`${archivo} carga 30 kB de JavaScript comprimido o menos`, () => {
    const bytes = bytesJsComprimidos(leerPagina(archivo));
    assert.ok(bytes <= PRESUPUESTO_JS_BYTES, `${bytes} bytes de JavaScript comprimido en ${archivo}`);
  });
}
