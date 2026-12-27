// Propósito : prueba el sitio ya construido: que cada inicio traiga en el HTML, sin JavaScript, las 38 herramientas,
//             las 9 prácticas y las cifras finales de P1, una tarjeta por capacidad con evidencia, con los desarrollos
//             de cada proyecto, sin medidores ni estrellas, con enlaces a anclas que existen en el caso, la portada
//             de P1 como enlace a la demo
//             del caso, sin iframe ni enlace a Power BI, y sin la arquitectura; que cada caso traiga
//             sus cifras, sus barras, la arquitectura una vez, un bloque por capacidad, la demo como enlace, sin
//             iframe, y el enlace a How I work desde DataOps; que Sobre mí y el CV traigan los empleos de cv.json en
//             orden, y How I work sus 5 pasos con sus pruebas y sus dos apartados; que ninguna página enlace
//             a un repo que no sea público; que toda página atribuya los datos de P1 y quepa en el presupuesto de
//             JavaScript, que traiga en la cabecera Sobre mí y el CV, en su pie el correo, los perfiles y el CV en
//             PDF, y en línea el opt-in de la transición entre páginas, y que cada página tenga su par en el otro
//             idioma, enlazado con hreflang, con el español en la raíz y en x-default; que cada artículo esté en los dos idiomas y en su índice, en orden, con
//             sus cifras resueltas, sus datos estructurados y cada fragmento enlazado a P1 en el commit fijado; y que
//             haya una página por capacidad con dos fuentes y ninguna más, con su nombre, sus bloques por proyecto,
//             sus artículos, las otras capacidades y sus datos estructurados, enlazada desde el inicio, el caso y
//             sus artículos; que la 404 de cada idioma esté en su archivo, sin indexar y con los caminos de vuelta;
//             que el sitemap lleve cada página con su canónica y sus pares, y robots.txt lo anuncie; que cada
//             página declare su tarjeta para redes, con la imagen de las medidas que dice; que el inicio salude con
//             el nombre de pila en el acento y su tarjeta diga el rol y el titular; que el inicio pida la foto
//             del hero sin carga diferida y en AVIF y WebP; que el inicio y Sobre mí publiquen a la persona, con su
//             foto servida desde dist/, citada por el mismo @id en cada autor; y que la CSP publicada en _headers
//             cubra cada script y estilo en línea y cada carga, sin manejadores on* ni URL javascript:, y que
//             _headers saque del índice solo los hosts de workers.dev; y que cada URL anterior al ADR 0016 llegue
//             a una página de dist/ en su idioma, con _redirects publicado; y que ninguna página en español traduzca
//             un término técnico del glosario; que el inicio y la página de BI & Visualization listen los reportes por
//             área en un carrusel, del nivel estratégico al operativo, sin enlaces a Power BI; y que cada reporte tenga su ficha en los dos idiomas, enlazada con su par
//             y en el sitemap, con la demo como enlace, las cifras de la vitrina y la atribución de sus datos.
// Entradas  : las páginas, los PDF, las tarjetas, el CSS, _headers, _redirects, sitemap.xml y robots.txt de dist/,
//             con los scripts que referencian; herramientas/urls-anteriores.json y glosario.json; src/datos/stack.json,
//             src/datos/p1.json, src/content/inicio.json, src/content/capacidades.json, src/content/proyectos/*.json,
//             src/content/cv.json, src/content/metodo.json, src/content/reportes/*.json y las carpetas de
//             src/content/articulos.
// Salidas   : el resultado de node --test; falla si falta contenido sin JavaScript o si se pasa el presupuesto.
// Ejecución : npm run build y después npm run prueba:dist; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { gzipSync } from "node:zlib";

import { RUTAS_INDICE_ARTICULOS, rutasDeArticulo } from "../src/i18n/articulos.mjs";
import { agruparPorCapacidad, CAPACIDAD_CON_CARRUSEL } from "../src/i18n/capacidades.mjs";
import { armarDiapositivas, armarTarjetas } from "../src/i18n/carrusel.mjs";
import { cifraDeProyecto, formatearCifraVitrina } from "../src/i18n/cifras.mjs";
import { formatearCifra } from "../src/i18n/formato.mjs";
import { NOMBRE_DE_PILA, NOMBRE_PERSONA } from "../src/i18n/persona.mjs";
import {
  ANCLAS,
  ENLACES,
  LOCALES_OG,
  MEDIDAS_OG,
  PROYECTO_P1,
  RUTAS_COMO_TRABAJO,
  RUTAS_CV,
  RUTAS_INICIO,
  RUTAS_OG,
  RUTAS_PDF_CV,
  RUTAS_SOBRE_MI,
  rutasDeProyecto,
  rutasDeReporte,
} from "../src/i18n/textos.mjs";
import { codigoEnLinea, fuenteDeHash } from "./cabeceras.mjs";
import { textoVisible as textoLeido, traduccionesEnDist } from "./glosario.mjs";
import { leerUrlsAnteriores, RUTA_REDIRECCIONES } from "./redirecciones.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const DIST = path.join(RAIZ, "dist");
const PAGINAS = { en: path.join("en", "index.html"), es: "index.html" };
// El nombre base de la foto de la persona, que Astro conserva en cada versión que publica.
const NOMBRE_FOTO = "jurgen";
const CASOS = {
  en: path.join("en", "projects", PROYECTO_P1, "index.html"),
  es: path.join("proyectos", PROYECTO_P1, "index.html"),
};
// Presupuesto de docs/marca.md: 30 kB de JavaScript comprimido por página.
const PRESUPUESTO_JS_BYTES = 30 * 1024;
// Las cifras de P1 que el inicio muestra con su valor final en el HTML: las de la prueba de cada capacidad.
const CIFRAS_EN_HTML = ["eventos", "cifrasControl", "lotes", "reglas", "cuarentena"];
const STACK = JSON.parse(readFileSync(path.join(RAIZ, "src", "datos", "stack.json"), "utf8"));
const DATOS_P1 = JSON.parse(readFileSync(path.join(RAIZ, "src", "datos", "p1.json"), "utf8"));
const CARPETA_PROYECTOS = path.join(RAIZ, "src", "content", "proyectos");
const PROYECTOS = readdirSync(CARPETA_PROYECTOS)
  .filter((archivo) => archivo.endsWith(".json"))
  .map((archivo) => ({
    id: archivo.replace(/\.json$/, ""),
    ...JSON.parse(readFileSync(path.join(CARPETA_PROYECTOS, archivo), "utf8")),
  }));
const PROYECTO = PROYECTOS.find((proyecto) => proyecto.id === PROYECTO_P1);
// El caso del agente (ADR 0022): sin reporte ni hallazgos, con evaluación, respuesta anotada y video.
const PROYECTO_P3 = PROYECTOS.find((proyecto) => proyecto.id === "itsm-data-agent");
const CASOS_P3 = {
  en: path.join("en", "projects", PROYECTO_P3.id, "index.html"),
  es: path.join("proyectos", PROYECTO_P3.id, "index.html"),
};
const CAPACIDADES = JSON.parse(readFileSync(path.join(RAIZ, "src", "content", "capacidades.json"), "utf8"));
const CARPETA_REPORTES = path.join(RAIZ, "src", "content", "reportes");
const REPORTES = readdirSync(CARPETA_REPORTES)
  .filter((archivo) => archivo.endsWith(".json"))
  .map((archivo) => ({
    slug: archivo.replace(/\.json$/, ""),
    ...JSON.parse(readFileSync(path.join(CARPETA_REPORTES, archivo), "utf8")),
  }));
// Un número con el formato de es-ES, que el sitio no usa (ADR 0021): punto de miles («141.712») o coma decimal («66,2»).
const PATRON_FORMATO_ES_ES = /(?<![\d.,])(?:\d{1,3}(?:\.\d{3})+|\d+,\d{1,2})(?![.,]?\d)/g;
// Una cifra de P1 de mil o más escrita sin agrupar, como «1901» en lugar de «1,901».
const CIFRAS_SIN_AGRUPAR = Object.values(DATOS_P1.cifras)
  .map((cifra) => cifra.valor)
  .filter((valor) => Number.isInteger(valor) && valor >= 1000);
const PATRON_SIN_AGRUPAR = new RegExp(`(?<![\\d.,])(?:${CIFRAS_SIN_AGRUPAR.join("|")})(?![.,]?\\d)`, "g");
const INICIO = JSON.parse(readFileSync(path.join(RAIZ, "src", "content", "inicio.json"), "utf8"));
// Lo que se lee como autocalificación (ADR 0010): un medidor, una barra de progreso o estrellas.
const PATRON_AUTOCALIFICACION = /<meter[\s>]|<progress[\s>]|role="(?:progressbar|meter|slider)"|[★☆]/;
// Un enlace a la página de un proyecto con un ancla: /proyectos/<id>/#<ancla> o /en/projects/<id>/#<ancla>.
const PATRON_ENLACE_AL_CASO = /href="((?:\/proyectos|\/en\/projects)\/([\w-]+)\/)#([\w-]+)"/g;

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
    const barras = PROYECTO.comun.hallazgos.filas.flatMap((hallazgo) => hallazgo.barras);
    const ids = [...PROYECTO.comun.cifras, ...barras];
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

for (const [idioma, archivo] of Object.entries(CASOS_P3)) {
  test(`${archivo} trae las cifras del agente con los decimales de su fuente`, () => {
    const html = leerPagina(archivo);
    for (const { id } of PROYECTO_P3.comun.cifras) {
      const { valor, decimales } = cifraDeProyecto(id);
      const texto = formatearCifra(valor, idioma, decimales);
      assert.ok(html.includes(texto), `falta ${id} (${texto}) en ${archivo}`);
    }
  });

  test(`${archivo} publica el video propio sin descargarlo antes de tiempo, sin iframe`, () => {
    const html = leerPagina(archivo);
    assert.ok(!html.includes("<iframe"), `hay un iframe en el HTML de ${archivo}`);
    const video = html.match(/<video\b[^>]*>/)?.[0] ?? "";
    assert.match(video, /\spreload="none"/, `el video de ${archivo} se descarga solo`);
    assert.doesNotMatch(video, /\sautoplay/);
    assert.ok(
      html.includes(`<source src="${PROYECTO_P3.comun.video}" type="video/mp4"`),
      `falta el video en ${archivo}`,
    );
    assert.ok(existsSync(path.join(DIST, PROYECTO_P3.comun.video)), "el video no está en dist");
  });
}

test("ninguna página en español escribe un número con otro formato que el estándar (ADR 0021)", () => {
  const hallazgos = paginasDeDist().flatMap((archivo) => {
    const html = leerPagina(archivo);
    if (idiomaDe(html) !== "es") {
      return [];
    }
    // El gráfico en SVG dibuja con coordenadas: sus números no son texto de lectura.
    const texto = textoLeido(html.replace(/<svg[\s\S]*?<\/svg>/g, " "));
    const encontrados = [PATRON_FORMATO_ES_ES, PATRON_SIN_AGRUPAR].flatMap((patron) => texto.match(patron) ?? []);
    return encontrados.length > 0 ? [`${archivo}: ${encontrados.join(" ")}`] : [];
  });
  assert.deepEqual(hallazgos, []);
});

/**
 * Recorta el HTML de una sección: desde el elemento que abre su id hasta su cierre.
 * @param {string} html - el HTML de la página.
 * @param {string} id - el id de la sección.
 * @returns {string} el HTML de la sección.
 */
function seccionDe(html, id) {
  const inicio = html.lastIndexOf("<section", html.indexOf(`id="${id}"`));
  assert.ok(inicio >= 0 && html.includes(`id="${id}"`), `falta la sección ${id}`);
  return html.slice(inicio, html.indexOf("</section>", inicio));
}

for (const [idioma, archivo] of Object.entries(PAGINAS)) {
  const vista = agruparPorCapacidad(CAPACIDADES, PROYECTOS, idioma);

  test(`${archivo} trae una tarjeta por capacidad con evidencia, y ninguna sin evidencia`, () => {
    const seccion = seccionDe(leerPagina(archivo), "capacidades");
    // El HTML escapa el & de «BI & Visualization».
    const titulos = [...seccion.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map(([, titulo]) =>
      titulo.replaceAll("&amp;", "&").trim(),
    );
    assert.deepEqual(
      titulos,
      vista.map((capacidad) => capacidad.nombre),
    );
    const sinEvidencia = CAPACIDADES.filter((capacidad) => !vista.some((visible) => visible.id === capacidad.id));
    assert.ok(sinEvidencia.length > 0, "la prueba necesita una capacidad sin evidencia en la taxonomía");
    for (const capacidad of sinEvidencia) {
      assert.ok(!seccion.includes(`#${capacidad.id}"`), `sale ${capacidad.id}, que no tiene evidencia`);
    }
  });

  test(`${archivo} no autocalifica: sin medidores, barras de progreso ni estrellas en las capacidades`, () => {
    const seccion = seccionDe(leerPagina(archivo), "capacidades");
    assert.doesNotMatch(seccion, PATRON_AUTOCALIFICACION);
  });

  test(`${archivo} enlaza cada capacidad y cada chip a un ancla que existe en el caso del mismo idioma`, () => {
    const enlaces = [...leerPagina(archivo).matchAll(PATRON_ENLACE_AL_CASO)];
    assert.ok(enlaces.length >= vista.length, `solo hay ${enlaces.length} enlaces a un ancla del caso`);
    for (const [, ruta, id, ancla] of enlaces) {
      assert.equal(ruta, rutasDeProyecto(id)[idioma], `el enlace a ${ruta} no es del idioma ${idioma}`);
      const caso = leerPagina(path.join(...ruta.split("/").filter(Boolean), "index.html"));
      assert.ok(caso.includes(`id="${ancla}"`), `falta el ancla ${ancla} en ${ruta}`);
    }
  });

  test(`${archivo} lleva desde la vitrina a la página de cada proyecto, sin iframe ni enlace a Power BI`, () => {
    const html = leerPagina(archivo);
    assert.ok(!html.includes("<iframe"), `hay un iframe en el HTML de ${archivo}`);
    assert.ok(!html.includes("app.powerbi.com"), `el inicio ${archivo} apunta a Power BI sin pasar por la demo`);
    const vitrina = seccionDe(html, ANCLAS.proyectos);
    for (const { id, slug } of [...PROYECTOS, ...REPORTES]) {
      assert.ok(vitrina.includes(`href="${rutasDeProyecto(id ?? slug)[idioma]}"`), `falta ${id ?? slug} en la vitrina`);
    }
  });

  test(`${archivo} no repite el caso: sin la arquitectura ni las etapas`, () => {
    const html = leerPagina(archivo);
    assert.doesNotMatch(html, /class="arquitectura[\s"]/);
    assert.doesNotMatch(html, /class="etapas[\s"]/);
  });
}

for (const [idioma, archivo] of Object.entries(CASOS)) {
  test(`${archivo} trae la arquitectura una sola vez y un bloque por capacidad, con su id, en orden`, () => {
    const html = leerPagina(archivo);
    assert.equal(html.match(/class="arquitectura[\s"]/g)?.length ?? 0, 1);
    const seccion = seccionDe(html, "capacidades");
    const ids = [...seccion.matchAll(/<li class="capacidad[^"]*"[^>]*id="([\w-]+)"/g)].map(([, id]) => id);
    const esperados = agruparPorCapacidad(CAPACIDADES, [PROYECTO], idioma).map((capacidad) => capacidad.id);
    assert.deepEqual(ids, esperados);
    assert.doesNotMatch(seccion, PATRON_AUTOCALIFICACION);
  });
}

for (const [idioma, archivo] of [...Object.entries(PAGINAS), ...Object.entries(CASOS)]) {
  test(`${archivo} atribuye los datos de P1 junto a su captura, con su fuente y su licencia`, () => {
    const html = leerPagina(archivo);
    const { datos, licencia } = PROYECTO.comun.atribucion;
    // En un caso va al pie de la captura; en el inicio, en un párrafo bajo la vitrina.
    const pie = [...html.matchAll(/<(figcaption|p class="atribucion")[^>]*>([\s\S]*?)<\/(?:figcaption|p)>/g)]
      .map((coincidencia) => coincidencia[2])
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
    // El español es el idioma por defecto, en la raíz, y el inglés vive en /en/ (ADR 0016).
    assert.equal(alternas["x-default"], alternas.es, `x-default no apunta al español en ${archivo}`);
    assert.match(new URL(alternas.en).pathname, /^\/en\//, `la página en inglés de ${archivo} no está en /en/`);
    assert.doesNotMatch(
      new URL(alternas.es).pathname,
      /^\/(en|es)\//,
      `la página en español de ${archivo} tiene prefijo`,
    );
    for (const idioma of ["en", "es"]) {
      const par = archivoDeUrl(alternas[idioma]);
      assert.deepEqual(alternasDe(leerPagina(par)), alternas, `${par} no enlaza igual que ${archivo}`);
    }
  }
});

// Las páginas de S2d (ADR 0011): Sobre mí y el CV salen de la misma fuente.
const CV = JSON.parse(readFileSync(path.join(RAIZ, "src", "content", "cv.json"), "utf8"));
const IDS_DE_EMPLEO = CV.comun.experiencia.map((empleo) => empleo.id);
const SOBRE_MI = { en: path.join("en", "about", "index.html"), es: path.join("sobre-mi", "index.html") };
const PAGINAS_CV = { en: path.join("en", "cv", "index.html"), es: path.join("cv", "index.html") };

for (const archivo of Object.values(SOBRE_MI)) {
  test(`${archivo} trae a los mismos empleadores que el CV, en el mismo orden`, () => {
    const ids = [...leerPagina(archivo).matchAll(/data-empleo="([\w-]+)"/g)].map(([, id]) => id);
    assert.deepEqual(ids, IDS_DE_EMPLEO);
  });
}

for (const archivo of Object.values(PAGINAS_CV)) {
  test(`${archivo} trae cada empleo de cv.json, en orden, con sus logros`, () => {
    const html = leerPagina(archivo);
    const ids = [...html.matchAll(/<article class="empleo" id="([\w-]+)"/g)].map(([, id]) => id);
    assert.deepEqual(ids.slice(0, IDS_DE_EMPLEO.length), IDS_DE_EMPLEO);
    const logros = html.match(/<ul class="logros"/g)?.length ?? 0;
    assert.equal(logros, CV.en.experiencia.filter((empleo) => empleo.logros.length > 0).length);
  });
}

// How I work (ADR 0011): los 5 pasos con su prueba, y los apartados de herramientas e IA aplicada, sin enlaces.
const METODO = JSON.parse(readFileSync(path.join(RAIZ, "src", "content", "metodo.json"), "utf8"));
const COMO_TRABAJO = { en: path.join("en", "how-i-work", "index.html"), es: path.join("como-trabajo", "index.html") };
// Los únicos repos públicos que el sitio puede enlazar; cualquier otro es privado.
const REPOS_PUBLICOS = new Set([PROYECTO_P1, "itsm-data-agent", "jurgenmaldonado.com", "bi-report-gallery"]);

for (const archivo of Object.values(COMO_TRABAJO)) {
  test(`${archivo} trae los 5 pasos en orden, cada uno con sus pruebas, y los apartados sin enlaces`, () => {
    const html = leerPagina(archivo);
    const ids = [...html.matchAll(/data-paso="([\w-]+)"/g)].map(([, id]) => id);
    assert.deepEqual(
      ids,
      METODO.comun.pasos.map((paso) => paso.id),
    );
    for (const url of METODO.comun.pasos.flatMap((paso) => paso.evidencias)) {
      assert.ok(html.includes(`href="${url}"`), `falta la prueba ${url} en ${archivo}`);
    }
    for (const apartado of ["herramientas", "ia"]) {
      assert.doesNotMatch(
        seccionDe(html, `como-trabajo-${apartado}`),
        /<a\s/,
        `${apartado} trae un enlace en ${archivo}`,
      );
    }
  });
}

test("el caso enlaza a How I work desde el bloque de DataOps", () => {
  for (const [idioma, archivo] of Object.entries(CASOS)) {
    const html = leerPagina(archivo);
    const inicio = html.indexOf('<li class="capacidad" id="dataops"');
    assert.ok(inicio >= 0, `falta el bloque de DataOps en ${archivo}`);
    // El bloque termina donde empieza la capacidad siguiente o la lista.
    const siguiente = html.indexOf('<li class="capacidad"', inicio + 1);
    const bloque = html.slice(inicio, siguiente > 0 ? siguiente : html.indexOf("</ol>", inicio));
    assert.ok(bloque.includes(`href="${RUTAS_COMO_TRABAJO[idioma]}"`), `falta How I work en DataOps de ${archivo}`);
  }
});

test("ninguna página enlaza a un repo que no sea público", () => {
  for (const archivo of paginasDeDist()) {
    const repos = [...leerPagina(archivo).matchAll(/href="https:\/\/github\.com\/jurgen0609\/([\w.-]+)/g)];
    const privados = repos.map(([, repo]) => repo).filter((repo) => !REPOS_PUBLICOS.has(repo));
    assert.deepEqual(privados, [], `${archivo} enlaza a repos fuera de los públicos`);
  }
});

// Las rutas de S2d en cada idioma, y lo que cada página trae en la cabecera y el pie (ADR 0011).
const PAGINAS_S2D = [RUTAS_SOBRE_MI, RUTAS_COMO_TRABAJO, RUTAS_CV];

/**
 * Lee el idioma de una página construida desde su elemento html.
 * @param {string} html - el HTML de la página.
 * @returns {string} el código del idioma.
 */
function idiomaDe(html) {
  const idioma = html.match(/<html[^>]* lang="(\w+)"/)?.[1];
  assert.ok(idioma, "falta el atributo lang en <html>");
  return idioma;
}

test("las 3 páginas de S2d existen en inglés y en español", () => {
  for (const rutas of PAGINAS_S2D) {
    for (const ruta of Object.values(rutas)) {
      assert.ok(existsSync(path.join(DIST, ruta, "index.html")), `falta ${ruta} en dist`);
    }
  }
});

test("cada página trae en la cabecera Sobre mí y el CV de su idioma", () => {
  for (const archivo of paginasDeDist()) {
    const html = leerPagina(archivo);
    const idioma = idiomaDe(html);
    const cabecera = html.slice(html.indexOf('<header class="cabecera'), html.indexOf("</header>"));
    for (const ruta of [RUTAS_SOBRE_MI[idioma], RUTAS_CV[idioma]]) {
      assert.ok(cabecera.includes(`href="${ruta}"`), `falta ${ruta} en la cabecera de ${archivo}`);
    }
  }
});

test("cada página trae en el pie el CV en PDF de su idioma, y el PDF está en dist", () => {
  for (const archivo of paginasDeDist()) {
    const html = leerPagina(archivo);
    const ruta = RUTAS_PDF_CV[idiomaDe(html)];
    const pie = html.slice(html.indexOf('<footer class="pie'), html.indexOf("</footer>"));
    assert.ok(pie.includes(`href="${ruta}"`), `falta ${ruta} en el pie de ${archivo}`);
  }
  for (const ruta of Object.values(RUTAS_PDF_CV)) {
    const pdf = path.join(DIST, ruta);
    assert.ok(existsSync(pdf), `falta ${ruta} en dist: corre npm run cv-pdf`);
    assert.equal(readFileSync(pdf).subarray(0, 5).toString("latin1"), "%PDF-");
  }
});

// El CV se imprime en A4 y cabe en dos páginas (Cv.astro): si pasa, la hoja de impresión dejó de pisar las reglas
// globales y la cabecera, el pie o la letra de pantalla salen en el papel.
const PAGINAS_MAXIMAS_CV = 2;

test(`el PDF del CV de cada idioma cabe en ${PAGINAS_MAXIMAS_CV} páginas`, () => {
  for (const ruta of Object.values(RUTAS_PDF_CV)) {
    const pdf = readFileSync(path.join(DIST, ruta)).toString("latin1");
    const paginas = pdf.match(/\/Type\s*\/Page(?!s)\b/g)?.length ?? 0;
    assert.ok(paginas >= 1 && paginas <= PAGINAS_MAXIMAS_CV, `${ruta} tiene ${paginas} páginas`);
  }
});

// Los artículos (ADR 0012): uno por carpeta de src/content/articulos, en el orden de su frontmatter.
const CARPETA_ARTICULOS = path.join(RAIZ, "src", "content", "articulos");
const SLUGS_ARTICULOS = readdirSync(CARPETA_ARTICULOS, { withFileTypes: true })
  .filter((entrada) => entrada.isDirectory())
  .map((entrada) => ({
    slug: entrada.name,
    orden: Number(
      readFileSync(path.join(CARPETA_ARTICULOS, entrada.name, "en.md"), "utf8").match(/^orden: (\d+)$/m)?.[1],
    ),
  }))
  .sort((uno, otro) => uno.orden - otro.orden)
  .map((articulo) => articulo.slug);
const PATRON_MARCADOR_SIN_RESOLVER = /\{[A-Za-z]\w*\}/;
const PATRON_PERMALINK_P1 = new RegExp(
  String.raw`^${DATOS_P1.origen.repo}/blob/${DATOS_P1.origen.commit}/[\w./-]+#L\d+-L\d+$`,
);

for (const idioma of ["en", "es"]) {
  const rutaIndice = RUTAS_INDICE_ARTICULOS[idioma];

  test(`el índice ${rutaIndice} lista cada artículo en el orden declarado`, () => {
    const html = leerPagina(path.join(rutaIndice, "index.html"));
    const listados = [...html.matchAll(/<li data-articulo="([\w-]+)"/g)].map((coincidencia) => coincidencia[1]);
    assert.deepEqual(listados, SLUGS_ARTICULOS);
    for (const slug of SLUGS_ARTICULOS) {
      assert.ok(html.includes(`href="${rutasDeArticulo(slug)[idioma]}"`), `el índice no enlaza ${slug}`);
    }
  });

  for (const slug of SLUGS_ARTICULOS) {
    const archivo = path.join(rutasDeArticulo(slug)[idioma], "index.html");

    test(`${archivo} trae las cifras resueltas: ningún marcador fuera del código`, () => {
      const html = leerPagina(archivo).replace(/<pre[\s\S]*?<\/pre>/g, "");
      const principal = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
      assert.doesNotMatch(principal, PATRON_MARCADOR_SIN_RESOLVER);
    });

    test(`${archivo} trae los datos estructurados de un Article de su idioma, con el título de la página`, () => {
      const html = leerPagina(archivo);
      const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
      assert.ok(json, `faltan los datos estructurados en ${archivo}`);
      const datos = JSON.parse(json);
      assert.equal(datos["@type"], "Article");
      assert.equal(datos.inLanguage, idioma);
      assert.equal(datos.headline, html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].trim());
      assert.match(datos.datePublished, /^\d{4}-\d{2}-\d{2}$/);
    });

    test(`${archivo} enlaza cada fragmento a sus líneas en P1, en el commit fijado`, () => {
      const html = leerPagina(archivo);
      const bloques = html.match(/<pre class="[^"]*codigo/g)?.length ?? 0;
      const enlaces = [...html.matchAll(/<figcaption><a href="([^"]+)">/g)].map((coincidencia) => coincidencia[1]);
      assert.equal(enlaces.length, bloques, `hay fragmentos sin pie en ${archivo}`);
      for (const enlace of enlaces) {
        assert.match(enlace, PATRON_PERMALINK_P1);
      }
    });
  }
}

// El inicio y el pie con los artículos (ADR 0012): la capacidad de cada artículo, leída de su frontmatter.
const CAPACIDAD_DE_ARTICULO = new Map(
  SLUGS_ARTICULOS.map((slug) => [
    slug,
    readFileSync(path.join(CARPETA_ARTICULOS, slug, "en.md"), "utf8").match(/^capacidad: "([\w-]+)"$/m)?.[1],
  ]),
);

for (const [idioma, archivo] of Object.entries(PAGINAS)) {
  test(`${archivo} ordena las secciones: franja, resultados, proyectos, capacidades, About, artículos, stack y contacto`, () => {
    const html = leerPagina(archivo);
    const posiciones = [
      'class="trayectoria',
      'id="titulo-resultados"',
      'id="proyectos"',
      'id="capacidades"',
      'id="titulo-sobre-mi-inicio"',
      'id="articulos"',
      'id="titulo-stack"',
      'id="contacto"',
    ].map((id) => html.indexOf(id));
    assert.ok(
      posiciones.every((posicion) => posicion >= 0),
      `falta una sección: ${posiciones.join(", ")}`,
    );
    assert.deepEqual(
      posiciones,
      [...posiciones].sort((una, otra) => una - otra),
    );
  });

  test(`${archivo} trae en About cada dato con su ícono, y en el contacto la invitación, el correo y los perfiles`, () => {
    const html = leerPagina(archivo);
    const { sobreMi, contacto } = INICIO[idioma];
    const about = html.slice(html.lastIndexOf("<section", html.indexOf('id="titulo-sobre-mi-inicio"')));
    const datos = about.slice(about.indexOf('<dl class="datos'), about.indexOf("</dl>"));
    const iconos = [...datos.matchAll(/data-icono="([\w-]+)"/g)].map((coincidencia) => coincidencia[1]);
    assert.deepEqual(
      iconos,
      sobreMi.datos.map((dato) => dato.icono),
    );
    const cierre = seccionDe(html, ANCLAS.contacto);
    assert.ok(decodificar(cierre).includes(contacto.invitacion), "falta la invitación en el contacto");
    assert.ok(cierre.includes(`href="mailto:${ENLACES.correo}"`), "falta el correo en el contacto");
    for (const [nombre, url] of [
      ["GitHub", ENLACES.perfilGithub],
      ["LinkedIn", ENLACES.perfilLinkedin],
    ]) {
      assert.match(cierre, new RegExp(`href="${url}" aria-label="${nombre}"`), `falta ${nombre} en el contacto`);
    }
  });

  test(`${archivo} lista cada artículo en el orden declarado y enlaza el índice`, () => {
    const seccion = seccionDe(leerPagina(archivo), "articulos");
    const listados = [...seccion.matchAll(/<li [^>]*data-articulo="([\w-]+)"/g)].map((coincidencia) => coincidencia[1]);
    assert.deepEqual(listados, SLUGS_ARTICULOS);
    for (const slug of SLUGS_ARTICULOS) {
      assert.ok(seccion.includes(`href="${rutasDeArticulo(slug)[idioma]}"`), `la sección no enlaza ${slug}`);
    }
    assert.ok(seccion.includes(`href="${RUTAS_INDICE_ARTICULOS[idioma]}"`), "la sección no enlaza el índice");
  });

  test(`${archivo} lista en cada tarjeta de capacidad una diapositiva por proyecto o reporte, con sus desarrollos`, () => {
    const seccion = seccionDe(leerPagina(archivo), "capacidades");
    const tarjetas = seccion.split(/<li class="tarjeta/).slice(1);
    const vista = agruparPorCapacidad(CAPACIDADES, PROYECTOS, idioma, [], REPORTES);
    assert.equal(tarjetas.length, vista.length);
    vista.forEach((capacidad, posicion) => {
      const tarjeta = decodificar(tarjetas[posicion]);
      const esperadas = armarDiapositivas(capacidad, REPORTES, idioma);
      const diapositivas = tarjeta.split(/<li data-diapositiva=/).slice(1);
      assert.equal(diapositivas.length, esperadas.length, `diapositivas de la tarjeta ${capacidad.id}`);
      esperadas.forEach((esperada, orden) => {
        const donde = `${esperada.id} en la tarjeta ${capacidad.id}`;
        const desarrollos = [...diapositivas[orden].matchAll(/<li(?: [^>]*)?>([^<]+)<\/li>/g)].map(([, texto]) =>
          texto.trim(),
        );
        assert.deepEqual(desarrollos, esperada.desarrollos, `desarrollos de ${donde}`);
        assert.ok(textoVisible(diapositivas[orden]).includes(esperada.fuente), `falta la fuente de ${donde}`);
        assert.ok(diapositivas[orden].includes(`href="${esperada.url}"`), `falta el enlace de ${donde}`);
      });
    });
  });

  test(`${archivo} no lleva botones en la tarjeta de una sola diapositiva, y los trae ocultos en las demás`, () => {
    const seccion = seccionDe(leerPagina(archivo), "capacidades");
    const tarjetas = seccion.split(/<li class="tarjeta/).slice(1);
    const vista = agruparPorCapacidad(CAPACIDADES, PROYECTOS, idioma, [], REPORTES);
    vista.forEach((capacidad, posicion) => {
      const varias = armarDiapositivas(capacidad, REPORTES, idioma).length > 1;
      const tarjeta = tarjetas[posicion];
      assert.equal(tarjeta.includes("data-carrusel"), varias, `carrusel en ${capacidad.id}`);
      assert.equal((tarjeta.match(/<button/g) ?? []).length, varias ? 2 : 0, `botones en ${capacidad.id}`);
      for (const clase of ["flechas", "contador"]) {
        assert.equal(new RegExp(`class="${clase}"[^>]*\\shidden`).test(tarjeta), varias, `${clase} en ${capacidad.id}`);
      }
    });
  });

  test(`${archivo} no pone en las tarjetas de capacidad la decisión ni el artículo, que quedan en su página`, () => {
    const seccion = seccionDe(leerPagina(archivo), "capacidades");
    assert.doesNotMatch(seccion, /<dl|data-articulo/);
  });
}

test("cada página trae en el pie el índice de artículos de su idioma", () => {
  for (const archivo of paginasDeDist()) {
    const html = leerPagina(archivo);
    const ruta = RUTAS_INDICE_ARTICULOS[idiomaDe(html)];
    const pie = html.slice(html.indexOf('<footer class="pie'), html.indexOf("</footer>"));
    assert.ok(pie.includes(`href="${ruta}"`), `falta ${ruta} en el pie de ${archivo}`);
  }
});

// Las páginas por capacidad (ADR 0010 y 0013): la vista esperada se arma con la evidencia de los proyectos y la
// capacidad de cada artículo, leída de su frontmatter.
const CARPETAS_CAPACIDADES = { en: path.join("en", "capabilities"), es: "capacidades" };
const RUTAS_VOLVER = { en: "/en/#capacidades", es: "/#capacidades" };

/**
 * Arma la vista por capacidad que el sitio tiene que publicar en un idioma, con sus artículos.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns la vista de agruparPorCapacidad, con la página de cada capacidad o null.
 */
function vistaEsperada(idioma) {
  const articulos = SLUGS_ARTICULOS.map((slug) => ({
    capacidad: CAPACIDAD_DE_ARTICULO.get(slug) ?? "",
    titulo: slug,
    url: rutasDeArticulo(slug)[idioma],
  }));
  return agruparPorCapacidad(CAPACIDADES, PROYECTOS, idioma, articulos, REPORTES);
}

/**
 * Corta el bloque de una capacidad en el caso: desde su id hasta el bloque siguiente o el fin de la lista.
 * @param {string} html - el HTML del caso.
 * @param {string} id - el id de la capacidad.
 * @returns {string} el HTML del bloque.
 */
function bloqueDelCaso(html, id) {
  const inicio = html.indexOf(`id="${id}"`);
  assert.ok(inicio >= 0, `falta el bloque ${id} en el caso`);
  const siguiente = html.indexOf('<li class="capacidad', inicio + 1);
  return html.slice(inicio, siguiente >= 0 ? siguiente : html.indexOf("</ol>", inicio));
}

for (const idioma of /** @type {("en" | "es")[]} */ (["en", "es"])) {
  const vista = vistaEsperada(idioma);
  const conPagina = vista.filter((capacidad) => capacidad.pagina);

  test(`dist trae en ${CARPETAS_CAPACIDADES[idioma]} una página por capacidad con dos fuentes, y ninguna más`, () => {
    assert.ok(conPagina.length > 0, "la prueba necesita al menos una capacidad con página");
    const publicadas = readdirSync(path.join(DIST, CARPETAS_CAPACIDADES[idioma])).sort();
    assert.deepEqual(publicadas, conPagina.map((capacidad) => capacidad.id).sort());
    for (const capacidad of CAPACIDADES.filter((una) => !conPagina.some((otra) => otra.id === una.id))) {
      assert.ok(
        !existsSync(path.join(DIST, CARPETAS_CAPACIDADES[idioma], capacidad.id)),
        `sale la página de ${capacidad.id}, que no tiene dos fuentes`,
      );
    }
  });

  for (const capacidad of conPagina) {
    const archivo = path.join(CARPETAS_CAPACIDADES[idioma], capacidad.id, "index.html");

    test(`${archivo} trae su nombre, vuelve a la sección del inicio y no autocalifica`, () => {
      const html = leerPagina(archivo);
      const principal = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
      assert.equal(
        html
          .match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1]
          .replaceAll("&amp;", "&")
          .trim(),
        capacidad.nombre,
      );
      assert.equal(
        html.match(/<title>([^<]+)<\/title>/)?.[1].replaceAll("&amp;", "&"),
        `${capacidad.nombre}: Jurgen Maldonado`,
      );
      assert.ok(principal.includes(`href="${RUTAS_VOLVER[idioma]}"`), `no vuelve a ${RUTAS_VOLVER[idioma]}`);
      assert.doesNotMatch(principal, PATRON_AUTOCALIFICACION);
      assert.doesNotMatch(principal, PATRON_MARCADOR_SIN_RESOLVER);
    });

    test(`${archivo} trae un bloque por proyecto, enlazado a un ancla que existe en su caso`, () => {
      const html = leerPagina(archivo);
      const proyectos = [...html.matchAll(/data-proyecto="([\w-]+)"/g)].map((coincidencia) => coincidencia[1]);
      assert.deepEqual(
        proyectos,
        capacidad.evidencias.map((evidencia) => evidencia.proyecto),
      );
      for (const proyecto of proyectos) {
        const ruta = rutasDeProyecto(proyecto)[idioma];
        assert.ok(html.includes(`href="${ruta}#${capacidad.id}"`), `no enlaza ${ruta}#${capacidad.id}`);
        const caso = leerPagina(path.join(...ruta.split("/").filter(Boolean), "index.html"));
        assert.ok(caso.includes(`id="${capacidad.id}"`), `falta el ancla ${capacidad.id} en ${ruta}`);
      }
    });

    test(`${archivo} lista sus artículos y las otras capacidades con página, y nada más`, () => {
      const html = leerPagina(archivo);
      const articulos = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*data-articulo/g)].map((uno) => uno[1]);
      assert.deepEqual(
        articulos,
        capacidad.articulos.map((articulo) => articulo.url),
      );
      const otras = [...html.matchAll(/data-otra="([\w-]+)"/g)].map((coincidencia) => coincidencia[1]);
      assert.deepEqual(
        otras,
        conPagina.filter((otra) => otra.id !== capacidad.id).map((otra) => otra.id),
      );
    });

    test(`${archivo} enlaza las fichas de sus reportes`, () => {
      const html = leerPagina(archivo);
      const propias = tarjetasEsperadas(idioma).filter((ficha) => capacidad.reportes.includes(ficha.id));
      for (const ficha of propias) {
        assert.ok(html.includes(`href="${ficha.url}"`), `falta la ficha ${ficha.url} en ${archivo}`);
      }
    });

    test(`${archivo} trae los datos estructurados de una CollectionPage con sus fuentes en orden`, () => {
      const html = leerPagina(archivo);
      const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
      assert.ok(json, `faltan los datos estructurados en ${archivo}`);
      const datos = JSON.parse(json);
      assert.equal(datos["@type"], "CollectionPage");
      assert.equal(datos.inLanguage, idioma);
      assert.equal(datos.about.name, capacidad.nombre);
      assert.equal(new URL(datos.url).pathname, capacidad.pagina?.[idioma]);
      const fichas = tarjetasEsperadas(idioma);
      const esperadas = [
        ...capacidad.evidencias.map((evidencia) => `${rutasDeProyecto(evidencia.proyecto)[idioma]}#${capacidad.id}`),
        ...fichas.filter((ficha) => capacidad.reportes.includes(ficha.id)).map((ficha) => ficha.url),
        ...capacidad.articulos.map((articulo) => articulo.url),
      ];
      assert.deepEqual(
        datos.mainEntity.itemListElement.map((item) => {
          const url = new URL(item.url);
          return `${url.pathname}${url.hash}`;
        }),
        esperadas,
      );
    });
  }

  test(`${PAGINAS[idioma]} enlaza la página de cada capacidad que la tiene, y solo esas`, () => {
    const seccion = seccionDe(leerPagina(PAGINAS[idioma]), "capacidades");
    const tarjetas = seccion.split(/<li class="tarjeta/).slice(1);
    assert.equal(tarjetas.length, vista.length);
    vista.forEach((capacidad, posicion) => {
      const enlaces = [...tarjetas[posicion].matchAll(/<a [^>]*href="([^"]+)"[^>]*data-pagina-capacidad/g)].map(
        (coincidencia) => coincidencia[1],
      );
      assert.deepEqual(enlaces, capacidad.pagina ? [capacidad.pagina[idioma]] : [], `tarjeta ${capacidad.id}`);
    });
  });

  test(`${CASOS[idioma]} enlaza desde cada bloque la página de su capacidad, si la tiene`, () => {
    const html = leerPagina(CASOS[idioma]);
    for (const capacidad of vista.filter((una) => una.evidencias.some((e) => e.proyecto === PROYECTO_P1))) {
      const enlaces = [...bloqueDelCaso(html, capacidad.id).matchAll(/href="([^"]+)" data-pagina-capacidad/g)].map(
        (coincidencia) => coincidencia[1],
      );
      assert.deepEqual(enlaces, capacidad.pagina ? [capacidad.pagina[idioma]] : [], `bloque ${capacidad.id}`);
    }
  });

  test(`cada artículo en ${idioma} enlaza la página de su capacidad, si la tiene`, () => {
    for (const slug of SLUGS_ARTICULOS) {
      const html = leerPagina(path.join(rutasDeArticulo(slug)[idioma], "index.html"));
      const capacidad = vista.find((una) => una.id === CAPACIDAD_DE_ARTICULO.get(slug));
      const enlaces = new Set(
        [...html.matchAll(/href="([^"]+)" data-pagina-capacidad/g)].map((coincidencia) => coincidencia[1]),
      );
      assert.deepEqual([...enlaces], capacidad?.pagina ? [capacidad.pagina[idioma]] : [], `artículo ${slug}`);
    }
  });
}

// Las páginas de dirección inexistente (ADR 0014): una por idioma, en el archivo donde Cloudflare la busca.
const PAGINAS_DE_ERROR = { en: "en/404.html", es: "404.html" };

for (const [idioma, archivo] of Object.entries(PAGINAS_DE_ERROR)) {
  test(`${archivo} está en su idioma, fuera de los buscadores y con los caminos de vuelta`, () => {
    const html = leerPagina(archivo);
    assert.ok(html.includes(`<html lang="${idioma}"`), `${archivo} no declara ${idioma}`);
    assert.ok(html.includes('<meta name="robots" content="noindex">'), `falta noindex en ${archivo}`);
    // El enlace de idioma del header lleva hreflang en un <a>; lo que no debe estar es el <link> de la cabecera.
    assert.doesNotMatch(html, /<link[^>]+(rel="canonical"|hreflang=)/, `${archivo} trae canónica o pares de idioma`);
    const inicio = RUTAS_INICIO[idioma];
    for (const url of [inicio, `${inicio}#${ANCLAS.proyectos}`, RUTAS_INDICE_ARTICULOS[idioma]]) {
      assert.ok(html.includes(`href="${url}"`), `falta el enlace a ${url} en ${archivo}`);
    }
  });
}

test("ninguna 404 de idioma queda como carpeta en dist", () => {
  assert.ok(!existsSync(path.join(DIST, "en", "404")), "dist/en/404/ existe: la integración de salida no corrió");
});

// Las redirecciones de las URL anteriores (ADR 0016): cada destino se sirve en su idioma y _redirects llega a dist/.
const { sitemap: URLS_DEL_SITEMAP, fueraDelSitemap: URLS_FUERA_DEL_SITEMAP } = leerUrlsAnteriores();

/**
 * Devuelve el archivo de dist/ que sirve una ruta: el index.html de su carpeta, o el archivo si tiene extensión.
 * @param {string} ruta - la ruta del sitio, como /en/about/.
 * @returns {string} la ruta del archivo, relativa a dist/.
 */
function archivoDeRuta(ruta) {
  const partes = ruta.split("/").filter(Boolean);
  return path.extname(ruta) ? path.join(...partes) : path.join(...partes, "index.html");
}

test("cada URL anterior llega a una página de dist/ en su idioma, y ninguna redirigida sigue publicada", () => {
  for (const url of [...URLS_DEL_SITEMAP, ...URLS_FUERA_DEL_SITEMAP]) {
    const archivo = archivoDeRuta(url.nueva);
    assert.ok(existsSync(path.join(DIST, archivo)), `falta ${url.nueva} en dist`);
    if (archivo.endsWith(".html")) {
      assert.equal(idiomaDe(leerPagina(archivo)), url.idioma, `${url.nueva} no está en ${url.idioma}`);
    }
    if (url.anterior !== url.nueva) {
      assert.ok(!existsSync(path.join(DIST, archivoDeRuta(url.anterior))), `${url.anterior} sigue en dist`);
    }
  }
});

test("_redirects llega a dist/ igual que en public/", () => {
  assert.equal(readFileSync(path.join(DIST, "_redirects"), "utf8"), readFileSync(RUTA_REDIRECCIONES, "utf8"));
});

// El glosario (ADR 0016): el texto en español escribe en inglés los términos técnicos, fuera del código.
test("ninguna página en español traduce un término técnico del glosario", () => {
  const hallazgos = traduccionesEnDist().map(
    ({ archivo, ingles, encontrada }) => `${archivo}: «${encontrada}» se escribe ${ingles}`,
  );
  assert.deepEqual(hallazgos, [], `traducciones del glosario en dist (npm run glosario las lista con su contexto)`);
});

// El sitemap y robots.txt (ADR 0014): el sitemap repite la canónica y los pares de idioma que declara cada página.
const PATRON_CANONICA = /<link rel="canonical" href="([^"]+)"/;

/**
 * Lee las entradas del sitemap construido.
 * @returns {Map<string, Record<string, string>>} los hreflang de cada URL del sitemap, por URL.
 */
function entradasDelSitemap() {
  const xml = leerPagina("sitemap.xml");
  const bloques = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((coincidencia) => coincidencia[1]);
  const entradas = new Map(
    bloques.map((bloque) => [
      bloque.match(/<loc>([^<]+)<\/loc>/)[1],
      Object.fromEntries(
        [...bloque.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map(
          ([, idioma, url]) => [idioma, url],
        ),
      ),
    ]),
  );
  assert.equal(entradas.size, bloques.length, "hay URL repetidas en el sitemap");
  return entradas;
}

test("sitemap.xml lleva cada página del sitio una vez, con su canónica y sus mismos hreflang", () => {
  const entradas = entradasDelSitemap();
  const paginas = paginasDeDist();
  assert.equal(entradas.size, paginas.length, "el sitemap no tiene una URL por página");
  for (const archivo of paginas) {
    const html = leerPagina(archivo);
    const canonica = html.match(PATRON_CANONICA)?.[1];
    assert.ok(entradas.has(canonica), `falta ${canonica} (${archivo}) en el sitemap`);
    assert.deepEqual(entradas.get(canonica), alternasDe(html), `hreflang distintos para ${archivo}`);
  }
});

test("robots.txt permite todo el sitio y anuncia el sitemap del dominio de las canónicas", () => {
  const canonicaInicio = leerPagina(PAGINAS.en).match(PATRON_CANONICA)[1];
  const lineas = leerPagina("robots.txt")
    .split("\n")
    .map((linea) => linea.trim())
    .filter((linea) => linea !== "" && !linea.startsWith("#"));
  assert.deepEqual(lineas, ["User-agent: *", "Allow: /", `Sitemap: ${new URL("/sitemap.xml", canonicaInicio).href}`]);
});

test("_headers saca del índice solo los hosts de workers.dev, nunca el dominio de las canónicas", () => {
  const hostCanonico = new URL(leerPagina(PAGINAS.en).match(PATRON_CANONICA)[1]).host;
  const reglasConNoindex = [];
  let regla = "";
  for (const linea of leerPagina("_headers").split("\n")) {
    if (linea !== "" && !/^\s/.test(linea) && !linea.startsWith("#")) {
      regla = linea;
    } else if (/^\s+X-Robots-Tag:/.test(linea)) {
      reglasConNoindex.push(regla);
    }
  }
  // workers.dev sigue activo para las vistas previas, pero el índice es solo del dominio (ADR 0015).
  assert.ok(reglasConNoindex.length > 0, "falta el noindex de los hosts de workers.dev");
  for (const conNoindex of reglasConNoindex) {
    assert.match(conNoindex, /^https:\/\/[^/]+\.workers\.dev\//, `noindex fuera de workers.dev: ${conNoindex}`);
  }
  assert.ok(!hostCanonico.endsWith(".workers.dev"), `las canónicas apuntan a workers.dev: ${hostCanonico}`);
});

// La tarjeta para redes (ADR 0014): cada página indexable la declara con los mismos datos que su head, y la imagen
// mide lo que dicen sus metadatos.
const ENTIDADES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#34;": '"', "&#39;": "'" };

/**
 * Decodifica las entidades que Astro escribe en un texto o un atributo, para comparar los dos.
 * @param {string} texto - el texto tal como sale en el HTML.
 * @returns {string} el texto con sus entidades resueltas.
 */
function decodificar(texto) {
  return texto.replace(/&(?:amp|lt|gt|quot|#34|#39);/g, (entidad) => ENTIDADES[entidad]);
}

/**
 * Lee los metadatos Open Graph y de Twitter de una página.
 * @param {string} html - el HTML de la página.
 * @returns {Record<string, string>} el contenido de cada propiedad, decodificado.
 */
function metadatosSociales(html) {
  const metas = [...html.matchAll(/<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]*)"/g)];
  return Object.fromEntries(metas.map(([, nombre, valor]) => [nombre, decodificar(valor)]));
}

/**
 * Lee el ancho y el alto de un PNG de dist/ desde su cabecera IHDR.
 * @param {string} ruta - la ruta de la imagen en el sitio.
 * @returns {{ ancho: number, alto: number }} sus medidas en píxeles.
 */
function medidasDePng(ruta) {
  const archivo = path.join(DIST, ruta);
  assert.ok(existsSync(archivo), `falta ${ruta} en dist`);
  const bytes = readFileSync(archivo);
  assert.equal(bytes.subarray(1, 4).toString("latin1"), "PNG", `${ruta} no es un PNG`);
  return { ancho: bytes.readUInt32BE(16), alto: bytes.readUInt32BE(20) };
}

const ARCHIVOS_DE_ARTICULO = new Set(
  SLUGS_ARTICULOS.flatMap((slug) => Object.values(rutasDeArticulo(slug))).map((ruta) =>
    archivoDeUrl(new URL(ruta, "https://sitio.test").href),
  ),
);

test("cada página declara su tarjeta para redes con su título, descripción, canónica, idioma e imagen", () => {
  for (const archivo of paginasDeDist()) {
    const html = leerPagina(archivo);
    const idioma = idiomaDe(html);
    const canonica = html.match(PATRON_CANONICA)[1];
    const meta = metadatosSociales(html);
    assert.equal(meta["og:title"], decodificar(html.match(/<title>([^<]*)<\/title>/)[1]), `og:title en ${archivo}`);
    assert.equal(
      meta["og:description"],
      decodificar(html.match(/<meta name="description" content="([^"]*)"/)[1]),
      `og:description en ${archivo}`,
    );
    assert.equal(meta["og:url"], canonica, `og:url en ${archivo}`);
    assert.equal(meta["og:type"], ARCHIVOS_DE_ARTICULO.has(archivo) ? "article" : "website", `og:type en ${archivo}`);
    assert.equal(meta["og:locale"], LOCALES_OG[idioma], `og:locale en ${archivo}`);
    assert.equal(meta["og:image"], new URL(RUTAS_OG[idioma], canonica).href, `og:image en ${archivo}`);
    assert.equal(meta["og:image:width"], String(MEDIDAS_OG.ancho), `og:image:width en ${archivo}`);
    assert.equal(meta["og:image:height"], String(MEDIDAS_OG.alto), `og:image:height en ${archivo}`);
    assert.ok(meta["og:image:alt"]?.length > 0, `falta og:image:alt en ${archivo}`);
    assert.equal(meta["twitter:card"], "summary_large_image", `twitter:card en ${archivo}`);
  }
});

test("las tarjetas para redes de dist miden lo que declaran las páginas", () => {
  for (const ruta of Object.values(RUTAS_OG)) {
    assert.deepEqual(medidasDePng(ruta), MEDIDAS_OG, `medidas de ${ruta}`);
  }
});

test("el inicio saluda con el nombre de pila en el acento y su tarjeta dice el rol y el titular", () => {
  for (const [idioma, archivo] of Object.entries(PAGINAS)) {
    const html = leerPagina(archivo);
    const { saludo, ubicacion, titular } = INICIO[idioma].resumen;
    const titulo = html.match(/<h1 id="titulo-inicio"[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    const textoTitulo = decodificar(titulo.replace(/<[^>]+>/g, ""))
      .replace(/\s+/g, " ")
      .trim();
    assert.equal(textoTitulo, `${saludo} ${NOMBRE_DE_PILA}.`, `saludo del inicio en ${idioma}`);
    assert.match(
      titulo,
      new RegExp(`<span class="nombre"[^>]*>${NOMBRE_DE_PILA}</span>`),
      `nombre sin acento en ${idioma}`,
    );
    assert.equal(
      metadatosSociales(html)["og:image:alt"],
      `${NOMBRE_PERSONA}. ${ubicacion}. ${titular}`,
      `texto alternativo de la tarjeta en ${idioma}`,
    );
  }
});

test("las 404 no declaran tarjeta para redes", () => {
  for (const archivo of Object.values(PAGINAS_DE_ERROR)) {
    assert.deepEqual(metadatosSociales(leerPagina(archivo)), {}, `${archivo} trae metadatos para redes`);
  }
});

// La persona (ADR 0014): el inicio y Sobre mí la publican completa, y todo autor de una página la cita por su @id.
/**
 * Lee los bloques de datos estructurados de una página.
 * @param {string} html - el HTML de la página.
 * @returns {object[]} cada bloque, ya interpretado.
 */
function datosEstructuradosDe(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(([, json]) =>
    JSON.parse(json),
  );
}

/**
 * Calcula el @id que la persona debe tener en el dominio de las canónicas.
 * @param {string} html - el HTML de una página indexable.
 * @returns {string} el @id.
 */
function idPersonaDe(html) {
  return new URL("/#persona", html.match(PATRON_CANONICA)[1]).href;
}

for (const archivo of Object.values(PAGINAS)) {
  test(`${archivo} publica el sitio y la persona completa, con sus perfiles públicos`, () => {
    const html = leerPagina(archivo);
    const nodos = datosEstructuradosDe(html).flatMap((datos) => datos["@graph"] ?? []);
    const persona = nodos.find((nodo) => nodo["@type"] === "Person");
    const sitio = nodos.find((nodo) => nodo["@type"] === "WebSite");
    assert.ok(persona && sitio, `faltan el sitio o la persona en ${archivo}`);
    assert.equal(persona["@id"], idPersonaDe(html));
    assert.equal(persona.url, html.match(PATRON_CANONICA)[1]);
    assert.deepEqual(persona.sameAs, [ENLACES.perfilLinkedin, ENLACES.perfilGithub]);
    assert.deepEqual(sitio.publisher, { "@id": persona["@id"] });
  });

  test(`${archivo} pide la foto del hero sin carga diferida, con prioridad alta y en AVIF y WebP`, () => {
    const imagenes = leerPagina(archivo).match(/<picture[\s>][\s\S]*?<\/picture>/g) ?? [];
    const foto = imagenes.find((imagen) => imagen.includes(NOMBRE_FOTO));
    assert.ok(foto, `falta la foto del hero en ${archivo}`);
    assert.match(foto, /type="image\/avif"/);
    assert.match(foto, /type="image\/webp"/);
    const etiqueta = foto.match(/<img[^>]*>/)[0];
    assert.match(etiqueta, /fetchpriority="high"/);
    assert.doesNotMatch(etiqueta, /loading="lazy"/);
  });
}

for (const archivo of [...Object.values(PAGINAS), ...Object.values(SOBRE_MI)]) {
  test(`${archivo} publica la persona con su foto, servida desde dist`, () => {
    const html = leerPagina(archivo);
    const bloques = datosEstructuradosDe(html);
    const nodos = [...bloques.flatMap((datos) => datos["@graph"] ?? []), ...bloques.map((datos) => datos.mainEntity)];
    const persona = nodos.find((nodo) => nodo?.["@type"] === "Person" && nodo.image);
    assert.ok(persona, `falta la foto de la persona en ${archivo}`);
    const foto = new URL(persona.image);
    assert.equal(foto.origin, new URL(html.match(PATRON_CANONICA)[1]).origin);
    assert.ok(foto.pathname.includes(NOMBRE_FOTO), `${persona.image} no es la foto de la persona`);
    assert.ok(existsSync(path.join(DIST, decodeURIComponent(foto.pathname))), `${foto.pathname} no está en dist`);
  });
}

for (const archivo of Object.values(SOBRE_MI)) {
  test(`${archivo} es una ProfilePage con la persona como entidad principal`, () => {
    const html = leerPagina(archivo);
    const perfil = datosEstructuradosDe(html).find((datos) => datos["@type"] === "ProfilePage");
    assert.ok(perfil, `falta la ProfilePage en ${archivo}`);
    assert.equal(perfil.url, html.match(PATRON_CANONICA)[1]);
    assert.equal(perfil.mainEntity["@id"], idPersonaDe(html));
  });
}

test("todo autor de los datos estructurados es la persona, citada por el mismo @id", () => {
  let autores = 0;
  for (const archivo of paginasDeDist()) {
    const html = leerPagina(archivo);
    for (const datos of datosEstructuradosDe(html).filter((bloque) => bloque.author)) {
      autores += 1;
      assert.equal(datos.author["@id"], idPersonaDe(html), `autor de ${archivo}`);
    }
  }
  assert.ok(autores > 0, "ninguna página declara autor");
});

// La CSP publicada (ADR 0005): se lee de dist/_headers, que es lo que Cloudflare aplica, y se contrasta con lo que
// cada página trae en línea y con lo que carga.
const ORIGEN_PRUEBA = "https://sitio.test";
// Qué directiva gobierna cada carga del HTML; un enlace <a> navega, no carga, y queda fuera.
const DIRECTIVA_DE_LINK = {
  stylesheet: "style-src",
  icon: "img-src",
  "apple-touch-icon": "img-src",
  manifest: "manifest-src",
};
const DIRECTIVA_DE_ETIQUETA = {
  script: "script-src",
  img: "img-src",
  source: "img-src",
  iframe: "frame-src",
  video: "media-src",
  audio: "media-src",
  embed: "object-src",
  object: "object-src",
};

/**
 * Lee las directivas de la CSP aplicada que _headers pone en todas las rutas. Una CSP en modo reporte no cuenta:
 * no bloquea nada (ADR 0005).
 * @returns {Map<string, string[]>} las fuentes de cada directiva.
 */
function directivasCsp() {
  const lineas = leerPagina("_headers").split("\n");
  const linea = lineas.slice(lineas.indexOf("/*") + 1).find((una) => /^\s+Content-Security-Policy:/.test(una));
  assert.ok(linea, "falta la CSP aplicada de /* en dist/_headers");
  const directivas = linea
    .slice(linea.indexOf(":") + 1)
    .split(";")
    .map((directiva) => directiva.trim().split(/\s+/))
    .filter(([nombre]) => nombre);
  return new Map(directivas.map(([nombre, ...fuentes]) => [nombre, fuentes]));
}

/**
 * Devuelve las fuentes que permite una directiva, o las de default-src si la política no la declara.
 * @param {Map<string, string[]>} directivas - la política.
 * @param {string} nombre - la directiva.
 * @returns {string[]} sus fuentes.
 */
function fuentesDe(directivas, nombre) {
  return directivas.get(nombre) ?? directivas.get("default-src") ?? [];
}

/**
 * Dice qué directiva gobierna una etiqueta: la fuente de un video es media, aunque use la misma etiqueta que una imagen.
 * @param {string} nombre - la etiqueta.
 * @param {string} [tipo] - su atributo type.
 * @returns {string | undefined} la directiva.
 */
function directivaDe(nombre, tipo) {
  return nombre === "source" && tipo?.startsWith("video/") ? "media-src" : DIRECTIVA_DE_ETIQUETA[nombre];
}

/**
 * Arma la carga del póster de un video, que es una imagen.
 * @param {string} [url] - el atributo poster.
 * @returns {{ directiva: string, url: string }[]} la carga, o ninguna sin póster.
 */
function postersDe(url) {
  return url ? [{ directiva: "img-src", url }] : [];
}

/**
 * Lista lo que una página carga desde su HTML: cada URL con la directiva de la CSP que la gobierna.
 * @param {string} html - el HTML de la página.
 * @returns {{ directiva: string, url: string }[]} las cargas.
 */
function cargasDe(html) {
  const cargas = [];
  for (const [etiqueta, nombre] of html.matchAll(
    /<(script|link|img|source|iframe|video|audio|embed|object)\b[^>]*>/g,
  )) {
    const atributo = (clave) => etiqueta.match(new RegExp(`\\s${clave}="([^"]*)"`))?.[1];
    const urls = [atributo("src"), atributo("data"), ...(atributo("srcset") ?? "").split(",")]
      .map((valor) => valor?.trim().split(/\s+/)[0])
      .filter(Boolean);
    cargas.push(...postersDe(atributo("poster")));
    let directiva = directivaDe(nombre, atributo("type"));
    if (nombre === "link") {
      const rel = atributo("rel") ?? "";
      directiva = rel === "preload" ? `${atributo("as")}-src` : DIRECTIVA_DE_LINK[rel];
      if (directiva) {
        urls.push(atributo("href"));
      }
    }
    cargas.push(...urls.map((url) => ({ directiva, url })));
  }
  return cargas;
}

const PAGINAS_HTML = () => [...paginasDeDist(), ...Object.values(PAGINAS_DE_ERROR)];

test("la CSP publicada no deja pasar scripts sin hash, eval ni marcos ajenos", () => {
  const directivas = directivasCsp();
  assert.deepEqual(directivas.get("default-src"), ["'none'"]);
  for (const fuente of ["'unsafe-inline'", "'unsafe-eval'", "*", "data:", "https:"]) {
    assert.ok(!fuentesDe(directivas, "script-src").includes(fuente), `script-src permite ${fuente}`);
  }
  assert.deepEqual(directivas.get("frame-ancestors"), ["'none'"]);
  assert.deepEqual(directivas.get("base-uri"), ["'none'"]);
});

test("todo script y estilo en línea de cada página tiene su hash en la CSP publicada", () => {
  const directivas = directivasCsp();
  for (const archivo of PAGINAS_HTML()) {
    const { scripts, estilos } = codigoEnLinea(leerPagina(archivo));
    for (const [codigos, directiva] of [
      [scripts, "script-src"],
      [estilos, "style-src"],
    ]) {
      for (const codigo of codigos) {
        assert.ok(
          fuentesDe(directivas, directiva).includes(fuenteDeHash(codigo)),
          `${directiva} no permite un bloque en línea de ${archivo}: corre npm run build y npm run cabeceras`,
        );
      }
    }
  }
});

test("ninguna página usa manejadores on* ni URL javascript:", () => {
  for (const archivo of PAGINAS_HTML()) {
    const html = leerPagina(archivo);
    assert.doesNotMatch(html, /<[a-z][^>]*\son[a-z]+=/i, `manejador en línea en ${archivo}`);
    assert.doesNotMatch(html, /(?:href|src|action|formaction)="\s*javascript:/i, `URL javascript: en ${archivo}`);
  }
});

test("cada carga del HTML sale de un origen que su directiva de la CSP permite", () => {
  const directivas = directivasCsp();
  let cargas = 0;
  for (const archivo of PAGINAS_HTML()) {
    for (const { directiva, url } of cargasDe(leerPagina(archivo))) {
      cargas += 1;
      assert.ok(directiva, `carga sin directiva conocida en ${archivo}: ${url}`);
      const destino = new URL(url, `${ORIGEN_PRUEBA}/`);
      const fuente = destino.origin === ORIGEN_PRUEBA ? "'self'" : destino.origin;
      assert.ok(fuentesDe(directivas, directiva).includes(fuente), `${directiva} no permite ${url} (${archivo})`);
    }
  }
  assert.ok(cargas > 0, "no se encontró ninguna carga en el HTML");
});

test("el CSS de dist no carga URL externas ni data:", () => {
  const hojas = readdirSync(path.join(DIST, "_astro")).filter((archivo) => archivo.endsWith(".css"));
  const textos = [
    ...hojas.map((hoja) => [hoja, leerPagina(path.join("_astro", hoja))]),
    ...PAGINAS_HTML().map((archivo) => [archivo, codigoEnLinea(leerPagina(archivo)).estilos.join("\n")]),
  ];
  for (const [archivo, css] of textos) {
    assert.doesNotMatch(css, /url\(\s*["']?(?:data:|https?:|\/\/)/, `url() externa o data: en ${archivo}`);
  }
});

// Las fichas de los reportes por área (ADR 0020): una por reporte y por idioma.

/**
 * Deja el texto visible de un fragmento de HTML, con los espacios juntos.
 * @param {string} html - el fragmento.
 * @returns {string} el texto, sin etiquetas y con las entidades resueltas.
 */
function textoVisible(html) {
  return decodificar(html.replace(/<[^>]+>/g, ""))
    .replace(/[ \n\t]+/g, " ")
    .trim();
}

// Todo lo que se lee del sitio nombra los proyectos: ni «P1» ni «proyecto 1».
const PATRON_PROYECTO_POR_NUMERO = /\bP[13]\b|\b(?:proyecto|project) [13]\b/i;

test("cada página trae el botón del menú y el contacto en la cabecera, y ninguna nombra un proyecto por su número", () => {
  for (const archivo of paginasDeDist()) {
    const html = leerPagina(archivo).replace(/<(script|style)[\s\S]*?<\/\1>/g, "");
    const cabecera = html.slice(html.indexOf('<header class="cabecera'), html.indexOf("</header>"));
    assert.match(cabecera, /popovertarget="menu"/, `falta el menú en ${archivo}`);
    assert.ok(cabecera.includes(`mailto:${ENLACES.correo}`), `falta el contacto en la cabecera de ${archivo}`);
    assert.doesNotMatch(textoVisible(html), PATRON_PROYECTO_POR_NUMERO, archivo);
  }
});

test("el inicio avisa que las empresas son ficticias", () => {
  for (const [idioma, archivo] of Object.entries(PAGINAS)) {
    const vitrina = seccionDe(leerPagina(archivo), ANCLAS.proyectos);
    assert.ok(textoVisible(vitrina).includes(INICIO[idioma].proyectos.introduccion), `falta el aviso en ${archivo}`);
  }
});

test("cada reporte tiene su ficha", () => {
  assert.ok(REPORTES.length > 0, "la colección reportes no tiene archivos");
});

// Lo que la ficha no le dice al visitante. «gate» va como palabra: es parte de «aggregate», que cita la atribución.
const JERGA_DE_FICHA = [
  /cuadre/i,
  /cuadran/i,
  /\bgate\b/i,
  /huella/i,
  /README, l[ií]nea/i,
  /README, line/i,
  /sintético/i,
  /synthetic/i,
  /5[ -]segundos/i,
  /5[ -]seconds?/i,
  /ADR 00/,
];

for (const { slug, comun, ...textos } of REPORTES) {
  for (const idioma of /** @type {("en" | "es")[]} */ (["es", "en"])) {
    const rutas = rutasDeReporte(slug);
    const archivo = archivoDeRuta(rutas[idioma]);
    const propios = textos[idioma];

    test(`${archivo} está en su idioma, enlazada con su par y en el sitemap`, () => {
      const html = leerPagina(archivo);
      assert.equal(idiomaDe(html), idioma);
      const alternas = alternasDe(html);
      for (const codigo of ["en", "es"]) {
        assert.equal(new URL(alternas[codigo]).pathname, rutas[codigo]);
      }
      assert.ok(entradasDelSitemap().has(html.match(PATRON_CANONICA)[1]), `falta ${rutas[idioma]} en el sitemap`);
    });

    test(`${archivo} trae a la vista la pregunta y la demo como enlace al reporte, sin iframe`, () => {
      const html = leerPagina(archivo);
      assert.ok(textoVisible(html).includes(propios.pregunta), "falta la pregunta");
      assert.ok(textoVisible(html).includes(propios.paraQuien), "falta para quién es el reporte");
      for (const parrafo of [propios.tecnico.construccion, propios.tecnico.decisiones, propios.tecnico.garantia]) {
        assert.ok(textoVisible(html).includes(parrafo), `falta en el resumen técnico: ${parrafo}`);
      }
      assert.ok(!html.includes("<iframe"), `hay un iframe en el HTML de ${archivo}`);
      const inicioDemo = html.indexOf("data-demo");
      assert.ok(inicioDemo >= 0, `falta la demo en ${archivo}`);
      assert.ok(html.slice(inicioDemo, html.indexOf("</a>", inicioDemo)).includes(`href="${comun.reporte}"`));
    });

    test(`${archivo} publica las cifras de la vitrina, sin marcadores sin resolver`, () => {
      const html = leerPagina(archivo).replace(/<script[\s\S]*?<\/script>/g, "");
      const filas = [...html.matchAll(/<li data-cifra="(\w+)"[^>]*>([\s\S]*?)<\/li>/g)];
      assert.deepEqual(
        filas.map(([, id]) => id),
        comun.cifras.map((cifra) => cifra.id),
      );
      for (const [, id, fila] of filas) {
        assert.ok(fila.includes(formatearCifraVitrina(id, idioma)), `falta ${id} en ${archivo}`);
      }
      assert.doesNotMatch(html.slice(html.indexOf("<main"), html.indexOf("</main>")), PATRON_MARCADOR_SIN_RESOLVER);
    });

    test(`${archivo} atribuye sus propios datos, con la fuente enlazada si la tiene`, () => {
      const html = leerPagina(archivo);
      const parrafo = html.match(/<p class="atribucion"[^>]*>([\s\S]*?)<\/p>/)?.[1];
      assert.ok(parrafo, `falta la atribución en ${archivo}`);
      assert.equal(textoVisible(parrafo), propios.atribucion);
      // Los datos son de ejemplo, o reales con su fuente pública declarada y enlazada.
      const mencion = comun.atribucion.mencion ?? "BCRPData";
      assert.match(propios.atribucion, comun.atribucion.mencion ? /reales|real,/ : /de ejemplo|sample data/i);
      assert.equal(parrafo.includes("<a "), Boolean(comun.atribucion.fuente));
      if (comun.atribucion.fuente) {
        assert.ok(parrafo.includes(`href="${comun.atribucion.fuente}"`), "la atribución no enlaza su fuente");
        assert.ok(propios.atribucion.includes(mencion), `la atribución no cita ${mencion}`);
      }
    });

    test(`${archivo} cuenta el reporte sin jerga`, () => {
      const html = leerPagina(archivo).replace(/<(script|style)[\s\S]*?<\/\1>/g, "");
      const texto = textoVisible(html);
      const halladas = JERGA_DE_FICHA.filter((patron) => patron.test(texto)).map((patron) => patron.source);
      assert.deepEqual(halladas, [], `jerga en ${archivo}`);
    });

    test(`${archivo} carga 30 kB de JavaScript comprimido o menos`, () => {
      const bytes = bytesJsComprimidos(leerPagina(archivo));
      assert.ok(bytes <= PRESUPUESTO_JS_BYTES, `${bytes} bytes de JavaScript comprimido en ${archivo}`);
    });
  }
}

/**
 * Arma las tarjetas que el carrusel tiene que publicar en un idioma; la portada no se compara.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns las tarjetas de armarTarjetas.
 */
function tarjetasEsperadas(idioma) {
  return armarTarjetas(PROYECTOS, REPORTES, idioma);
}

// La página con carrusel (ADR 0020 y 0024): la capacidad BI & Visualization.
for (const idioma of /** @type {("en" | "es")[]} */ (["es", "en"])) {
  const capacidad = path.join(CARPETAS_CAPACIDADES[idioma], CAPACIDAD_CON_CARRUSEL, "index.html");

  for (const archivo of [capacidad]) {
    test(`${archivo} lista los reportes por área, del nivel estratégico al operativo, sin enlaces a Power BI`, () => {
      const html = leerPagina(archivo);
      const inicio = html.indexOf("data-carrusel");
      assert.ok(inicio >= 0, `falta el carrusel en ${archivo}`);
      const carrusel = html.slice(inicio, html.indexOf("</section>", inicio));
      const tarjetas = carrusel.split(/<li data-nivel=/).slice(1);
      const esperadas = tarjetasEsperadas(idioma);
      assert.deepEqual(
        tarjetas.map((tarjeta) => tarjeta.match(/<a href="([^"]+)"/)?.[1]),
        esperadas.map((tarjeta) => tarjeta.url),
      );
      esperadas.forEach((esperada, posicion) => {
        const texto = textoVisible(tarjetas[posicion]);
        for (const parte of [esperada.area, esperada.nombre, esperada.pregunta, esperada.etiquetaNivel]) {
          assert.ok(texto.includes(parte), `falta «${parte}» en la tarjeta ${esperada.id}`);
        }
        assert.ok(tarjetas[posicion].includes("<img"), `falta la captura de ${esperada.id}`);
      });
      assert.ok(!html.includes("app.powerbi.com"), `${archivo} apunta a Power BI desde el carrusel`);
      assert.ok(!html.includes("<iframe"), `hay un iframe en ${archivo}`);
      assert.doesNotMatch(carrusel, PATRON_AUTOCALIFICACION);
    });

    test(`${archivo} trae el filtro y las flechas ocultos hasta que corre su script, y 30 kB de JavaScript o menos`, () => {
      const html = leerPagina(archivo);
      for (const clase of ["filtro", "flechas", "contador"]) {
        assert.match(html, new RegExp(`class="${clase}"[^>]*\\shidden`), `${clase} no sale oculto en ${archivo}`);
      }
      assert.ok(bytesJsComprimidos(html) <= PRESUPUESTO_JS_BYTES, `${archivo} pasa el presupuesto de JavaScript`);
    });
  }

  test(`solo la capacidad ${CAPACIDAD_CON_CARRUSEL} muestra el carrusel, en ${idioma}`, () => {
    for (const id of readdirSync(path.join(DIST, CARPETAS_CAPACIDADES[idioma]))) {
      const html = leerPagina(path.join(CARPETAS_CAPACIDADES[idioma], id, "index.html"));
      assert.equal(html.includes("data-carrusel"), id === CAPACIDAD_CON_CARRUSEL, `carrusel en ${id}`);
    }
  });
}
