// Propósito : prueba el sitio ya construido: que cada inicio traiga en el HTML, sin JavaScript, las 38 herramientas,
//             las 9 prácticas y las cifras finales de P1; que cada caso traiga sus cifras y sus barras y la demo
//             como enlace, sin iframe; que toda página atribuya los datos de P1 y quepa en el presupuesto de
//             JavaScript, que traiga en su pie el correo y los perfiles y en línea el opt-in de la transición entre
//             páginas, y que cada página tenga su par en el otro idioma, enlazado con hreflang.
// Entradas  : las páginas de dist/, con los scripts que referencian; src/datos/stack.json, src/datos/p1.json y
//             src/content/proyectos/itsm-analytics-e2e.json.
// Salidas   : el resultado de node --test; falla si falta contenido sin JavaScript o si se pasa el presupuesto.
// Ejecución : npm run build y después npm run prueba:dist; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { gzipSync } from "node:zlib";

import { formatearCifra } from "../src/i18n/formato.mjs";
import { ENLACES, PROYECTO_P1 } from "../src/i18n/textos.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const DIST = path.join(RAIZ, "dist");
const PAGINAS = { en: "index.html", es: path.join("es", "index.html") };
const CASOS = {
  en: path.join("projects", PROYECTO_P1, "index.html"),
  es: path.join("es", "proyectos", PROYECTO_P1, "index.html"),
};
// Presupuesto de docs/marca.md: 30 kB de JavaScript comprimido por página.
const PRESUPUESTO_JS_BYTES = 30 * 1024;
// Las cifras de P1 que el inicio muestra con su valor final en el HTML: las dos de la tarjeta del proyecto y las de
// la prueba de Data Engineering y de Data Quality.
const CIFRAS_EN_HTML = ["pctSla", "medianaHoras", "eventos", "lotes", "reglas", "cuarentena"];
const STACK = JSON.parse(readFileSync(path.join(RAIZ, "src", "datos", "stack.json"), "utf8"));
const DATOS_P1 = JSON.parse(readFileSync(path.join(RAIZ, "src", "datos", "p1.json"), "utf8"));
const PROYECTO = JSON.parse(
  readFileSync(path.join(RAIZ, "src", "content", "proyectos", `${PROYECTO_P1}.json`), "utf8"),
);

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

// Un módulo de Astro importa sus partes con rutas relativas o desde la raíz: import"./movimiento.js".
const PATRON_IMPORTACION = /(?:import|from)\s*["']((?:\.{1,2})?\/[^"']+\.js)["']/g;

/**
 * Suma un módulo de dist comprimido con gzip, más los módulos que importa, cada uno una sola vez.
 * @param {string} codigo - el código del módulo.
 * @param {string} carpeta - la carpeta del módulo dentro del sitio, para resolver sus rutas relativas.
 * @param {Set<string>} contados - los módulos ya sumados.
 * @returns {number} los bytes comprimidos del módulo y sus importaciones.
 */
function bytesConImportaciones(codigo, carpeta, contados) {
  return [...codigo.matchAll(PATRON_IMPORTACION)].reduce((total, [, ruta]) => {
    const absoluta = ruta.startsWith("/") ? ruta : path.posix.join(carpeta, ruta);
    if (contados.has(absoluta)) {
      return total;
    }
    contados.add(absoluta);
    const importado = readFileSync(path.join(DIST, absoluta), "utf8");
    return (
      total + gzipSync(importado).length + bytesConImportaciones(importado, path.posix.dirname(absoluta), contados)
    );
  }, gzipSync(codigo).length);
}

/**
 * Suma el JavaScript de una página comprimido con gzip: los scripts en línea, los que carga por src y los módulos
 * que estos importan.
 * @param {string} html - el HTML de la página.
 * @returns {number} los bytes comprimidos.
 */
function bytesJsComprimidos(html) {
  const contados = new Set();
  const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
  return scripts.reduce((total, [, atributos, contenido]) => {
    const src = atributos.match(/src="([^"]+)"/)?.[1];
    if (src && contados.has(src)) {
      return total;
    }
    if (src) {
      contados.add(src);
    }
    const codigo = src ? readFileSync(path.join(DIST, src), "utf8") : contenido;
    return total + bytesConImportaciones(codigo, src ? path.posix.dirname(src) : "/", contados);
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
}

/**
 * Lista las páginas del sitio construido.
 * @returns {string[]} la ruta de cada index.html dentro de dist.
 */
function paginasDeDist() {
  return readdirSync(DIST, { recursive: true }).filter((archivo) => path.basename(archivo) === "index.html");
}

/**
 * Lee las URL alternas de una página por idioma, de sus enlaces hreflang.
 * @param {string} html - el HTML de la página.
 * @returns {Record<string, string>} la URL de cada idioma, x-default incluido.
 */
function alternasDe(html) {
  const enlaces = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
  return Object.fromEntries(enlaces.map(([, idioma, url]) => [idioma, url]));
}

/**
 * Convierte una URL publicada en la ruta de su página dentro de dist.
 * @param {string} url - la URL absoluta de la página.
 * @returns {string} la ruta del index.html que la sirve.
 */
function archivoDeUrl(url) {
  return path.join(...new URL(url).pathname.split("/").filter(Boolean), "index.html");
}

for (const [idioma, archivo] of Object.entries(CASOS)) {
  test(`${archivo} trae las cifras y las barras finales del caso en el HTML`, () => {
    const html = leerPagina(archivo);
    const ids = [...PROYECTO.comun.cifras, ...PROYECTO.comun.hallazgos.flatMap((hallazgo) => hallazgo.barras)];
    for (const { id } of ids) {
      const texto = formatearCifra(DATOS_P1.cifras[id].valor, idioma);
      assert.ok(html.includes(texto), `falta ${id} (${texto}) en ${archivo}`);
    }
  });

  test(`${archivo} publica la demo como enlace al reporte, sin iframe`, () => {
    const html = leerPagina(archivo);
    assert.ok(!html.includes("<iframe"), `hay un iframe en el HTML de ${archivo}`);
    const inicioDemo = html.indexOf("data-demo");
    assert.ok(inicioDemo >= 0, `falta la demo en ${archivo}`);
    assert.ok(html.slice(inicioDemo, html.indexOf("</a>", inicioDemo)).includes(`href="${PROYECTO.comun.reporte}"`));
  });
}

for (const [idioma, archivo] of [...Object.entries(PAGINAS), ...Object.entries(CASOS)]) {
  test(`${archivo} atribuye los datos de P1 bajo la captura, con su fuente y su licencia`, () => {
    const html = leerPagina(archivo);
    const { datos, licencia } = PROYECTO.comun.atribucion;
    const pie = [...html.matchAll(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/g)]
      .map((coincidencia) => coincidencia[1])
      .find((texto) => texto.includes(`href="${datos}"`));
    assert.ok(pie, `falta el pie con la atribución en ${archivo}`);
    assert.ok(pie.includes(`href="${licencia}"`), "el pie no enlaza a la licencia");
    // Astro puede perder el espacio entre dos expresiones: se compara el texto visible, sin etiquetas.
    const fuente = PROYECTO[idioma].atribucion;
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

test("cada página trae en el pie el correo, LinkedIn y GitHub", () => {
  for (const archivo of paginasDeDist()) {
    const html = leerPagina(archivo);
    const pie = html.slice(html.indexOf('<footer class="pie'), html.indexOf("</footer>"));
    assert.ok(pie.length > 0, `falta el pie en ${archivo}`);
    for (const url of [`mailto:${ENLACES.correo}`, ENLACES.perfilLinkedin, ENLACES.perfilGithub]) {
      assert.ok(pie.includes(`href="${url}"`), `falta ${url} en el pie de ${archivo}`);
    }
  }
});

test("cada página trae en línea, en su head, el opt-in de la transición entre páginas y su corte con movimiento reducido", () => {
  for (const archivo of paginasDeDist()) {
    const html = leerPagina(archivo);
    const cabeza = html.slice(0, html.indexOf("</head>"));
    const estilos = [...cabeza.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((coincidencia) =>
      coincidencia[1].replace(/\s+/g, ""),
    );
    const optIn = estilos.find((css) => css.includes("@view-transition{navigation:auto;}"));
    assert.ok(optIn, `falta el opt-in en línea en ${archivo}`);
    assert.ok(
      optIn.includes("@media(prefers-reduced-motion:reduce){@view-transition{navigation:none;}}"),
      `el opt-in de ${archivo} no se corta con movimiento reducido`,
    );
  }
});

test("cada página tiene su par en el otro idioma y las dos se enlazan con los mismos hreflang", () => {
  const paginas = paginasDeDist();
  assert.ok(paginas.length >= 4, `solo hay ${paginas.length} páginas en dist`);
  for (const archivo of paginas) {
    const alternas = alternasDe(leerPagina(archivo));
    assert.deepEqual(Object.keys(alternas).sort(), ["en", "es", "x-default"], `hreflang incompletos en ${archivo}`);
    assert.ok(Object.values(alternas).map(archivoDeUrl).includes(archivo), `${archivo} no está entre sus alternas`);
    for (const idioma of ["en", "es"]) {
      const par = archivoDeUrl(alternas[idioma]);
      assert.deepEqual(alternasDe(leerPagina(par)), alternas, `${par} no enlaza igual que ${archivo}`);
    }
  }
});
