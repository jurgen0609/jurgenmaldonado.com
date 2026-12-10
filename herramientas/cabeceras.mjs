// Propósito : genera public/_headers desde el sitio construido: las cabeceras de seguridad, la política de seguridad
//             de contenido con el hash de cada script y estilo en línea, la caché inmutable de /_astro/ y el noindex
//             de los hosts de workers.dev; con --comprobar solo compara (ADR 0005 y 0015).
// Entradas  : las páginas .html de dist/; el argumento opcional --comprobar.
// Salidas   : public/_headers, o con --comprobar un mensaje y código 1 si el archivo no coincide con dist/ o pasa los
//             topes de Cloudflare (100 reglas y 2.000 caracteres por línea).
// Ejecución : npm run build y después npm run cabeceras (escribe; el dist/ de ese build queda con el archivo
//             anterior hasta el siguiente build) o npm run cabeceras:comprobar en el gate y el CI; se puede repetir.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(import.meta.dirname, "..");
const DIST = path.join(RAIZ, "dist");
export const RUTA_CABECERAS = path.join(RAIZ, "public", "_headers");
const ARGUMENTO_COMPROBAR = "--comprobar";
const COMENTARIO = "# Generado por herramientas/cabeceras.mjs desde dist/: no se edita a mano (ADR 0005).";
// Topes de Cloudflare para _headers en Workers static assets.
export const MAXIMO_REGLAS = 100;
export const MAXIMO_CARACTERES_LINEA = 2000;
// Aplicada: el navegador bloquea lo que la política no permite (ADR 0005).
const NOMBRE_CSP = "Content-Security-Policy";
// El reporte de P1 con Publish to Web, que la demo crea al clic (ADR 0008).
const ORIGEN_REPORTE = "https://app.powerbi.com";
// Web Analytics de Cloudflare: la zona inyecta el beacon solo en el dominio. El beacon envía las mediciones a
// /cdn-cgi/rum del propio dominio, que cubre 'self' (ADR 0015).
const ORIGEN_BEACON = "https://static.cloudflareinsights.com";
// Solo estos tipos ejecutan; un application/ld+json es un bloque de datos y la CSP no lo mira.
const TIPOS_EJECUTABLES = new Set(["", "module", "text/javascript"]);
const CABECERAS_FIJAS = [
  ["Strict-Transport-Security", "max-age=31536000; includeSubDomains"],
  ["X-Content-Type-Options", "nosniff"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  // La pantalla completa queda con su valor por defecto: el visor de Power BI la ofrece dentro del iframe.
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()"],
  ["X-Frame-Options", "DENY"],
  ["Cross-Origin-Opener-Policy", "same-origin"],
];
// Lo que Astro emite en /_astro/ lleva un hash en el nombre: un cambio es una URL nueva y nunca hace falta revalidar.
const RUTA_INMUTABLE = "/_astro/*";
const CACHE_INMUTABLE = "public, max-age=31536000, immutable";
// Producción y vistas previas en workers.dev (worker.cuenta.workers.dev): el índice queda solo para el dominio (ADR 0015).
const HOSTS_WORKERS_DEV = "https://:worker.:cuenta.workers.dev/*";

/**
 * Calcula el hash que el navegador compara con la CSP: sha256 del texto del elemento, en base64.
 * @param {string} contenido - el texto entre la etiqueta de apertura y la de cierre.
 * @returns {string} la fuente de la CSP, con sus comillas: 'sha256-...'.
 */
export function fuenteDeHash(contenido) {
  // El navegador normaliza los finales de línea a LF antes de leer el documento.
  const normalizado = contenido.replace(/\r\n?/g, "\n");
  return `'sha256-${createHash("sha256").update(normalizado, "utf8").digest("base64")}'`;
}

/**
 * Lista los scripts y estilos en línea de una página que la CSP tiene que permitir.
 * @param {string} html - el HTML de la página.
 * @returns {{ scripts: string[], estilos: string[] }} el texto de cada script ejecutable sin src y de cada estilo.
 */
export function codigoEnLinea(html) {
  const scripts = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)]
    .filter(([, atributos = ""]) => {
      const tipo = atributos.match(/\stype="([^"]*)"/)?.[1] ?? "";
      return !/\ssrc=/.test(atributos) && TIPOS_EJECUTABLES.has(tipo);
    })
    .map(([, , contenido]) => contenido);
  const estilos = [...html.matchAll(/<style(\s[^>]*)?>([\s\S]*?)<\/style>/g)].map(([, , contenido]) => contenido);
  return { scripts, estilos };
}

/**
 * Reúne los hashes del código en línea de un conjunto de páginas, sin repetidos y ordenados.
 * @param {string[]} paginas - el HTML de cada página.
 * @returns {{ scripts: string[], estilos: string[] }} las fuentes de hash de scripts y de estilos.
 */
export function hashesDePaginas(paginas) {
  const scripts = new Set();
  const estilos = new Set();
  for (const html of paginas) {
    const codigo = codigoEnLinea(html);
    codigo.scripts.forEach((contenido) => scripts.add(fuenteDeHash(contenido)));
    codigo.estilos.forEach((contenido) => estilos.add(fuenteDeHash(contenido)));
  }
  return { scripts: [...scripts].sort(), estilos: [...estilos].sort() };
}

/**
 * Arma la política de seguridad de contenido del sitio.
 * @param {{ scripts: string[], estilos: string[] }} hashes - las fuentes de hash del código en línea.
 * @returns {string} el valor de la cabecera, con sus directivas separadas por punto y coma.
 */
export function armarPolitica(hashes) {
  const directivas = [
    "default-src 'none'",
    ["script-src 'self'", ORIGEN_BEACON, ...hashes.scripts].join(" "),
    ["style-src 'self'", ...hashes.estilos].join(" "),
    // Los atributos style del sitio solo fijan propiedades propias (--orden, --ancho, --transicion).
    "style-src-attr 'unsafe-inline'",
    "img-src 'self'",
    // El video de un caso se sirve desde el propio sitio (ADR 0022).
    "media-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    `frame-src ${ORIGEN_REPORTE}`,
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ];
  return directivas.join("; ");
}

/**
 * Arma el archivo _headers: una regla para todo el sitio con la CSP y las cabeceras fijas, otra que cambia la
 * revalidación por defecto de Cloudflare por una caché inmutable en los assets con hash, y otra que saca del índice
 * los hosts de workers.dev.
 * @param {{ scripts: string[], estilos: string[] }} hashes - las fuentes de hash del código en línea.
 * @returns {string} el texto del archivo, con final de línea LF.
 */
export function generarCabeceras(hashes) {
  const cabeceras = [[NOMBRE_CSP, armarPolitica(hashes)], ...CABECERAS_FIJAS];
  return [
    COMENTARIO,
    "/*",
    ...cabeceras.map(([nombre, valor]) => `  ${nombre}: ${valor}`),
    RUTA_INMUTABLE,
    // Sin quitar antes la cabecera por defecto, Cloudflare uniría los dos valores con una coma.
    "  ! Cache-Control",
    `  Cache-Control: ${CACHE_INMUTABLE}`,
    HOSTS_WORKERS_DEV,
    "  X-Robots-Tag: noindex",
    "",
  ].join("\n");
}

/**
 * Revisa los topes de Cloudflare sobre el texto de _headers.
 * @param {string} texto - el archivo completo.
 * @returns {string[]} un mensaje por tope superado.
 */
export function problemasDeTopes(texto) {
  const lineas = texto.split("\n");
  const reglas = lineas.filter((linea) => linea.length > 0 && !/^\s/.test(linea) && !linea.startsWith("#"));
  const problemas = reglas.length > MAXIMO_REGLAS ? [`${reglas.length} reglas, el tope es ${MAXIMO_REGLAS}`] : [];
  lineas.forEach((linea, posicion) => {
    if (linea.length > MAXIMO_CARACTERES_LINEA) {
      problemas.push(`Línea ${posicion + 1} con ${linea.length} caracteres, el tope es ${MAXIMO_CARACTERES_LINEA}`);
    }
  });
  return problemas;
}

/**
 * Lee el HTML de todas las páginas del sitio construido.
 * @returns {string[]} el HTML de cada archivo .html de dist/.
 * @throws {Error} si el sitio no está construido.
 */
function leerPaginasDeDist() {
  if (!existsSync(DIST)) {
    throw new Error("no existe dist/: correr npm run build antes");
  }
  return readdirSync(DIST, { recursive: true })
    .filter((archivo) => String(archivo).endsWith(".html"))
    .map((archivo) => readFileSync(path.join(DIST, String(archivo)), "utf8"));
}

/**
 * Genera _headers desde dist/ y lo escribe, o con comprobar solo dice si el archivo versionado coincide.
 * @param {boolean} esComprobacion - si es true no escribe nada.
 * @returns {string[]} los problemas encontrados; vacío si el archivo quedó (o ya estaba) al día.
 */
export function sincronizarCabeceras(esComprobacion) {
  const esperado = generarCabeceras(hashesDePaginas(leerPaginasDeDist()));
  const problemas = problemasDeTopes(esperado);
  if (!esComprobacion) {
    writeFileSync(RUTA_CABECERAS, esperado, "utf8");
    return problemas;
  }
  const actual = existsSync(RUTA_CABECERAS) ? readFileSync(RUTA_CABECERAS, "utf8").replace(/\r\n/g, "\n") : "";
  if (actual !== esperado) {
    problemas.unshift("public/_headers no coincide con el código en línea de dist/: correr npm run cabeceras");
  }
  return problemas;
}

function main() {
  const esComprobacion = process.argv.includes(ARGUMENTO_COMPROBAR);
  try {
    const problemas = sincronizarCabeceras(esComprobacion);
    if (problemas.length > 0) {
      problemas.forEach((problema) => console.error(problema));
      process.exitCode = 1;
      return;
    }
    console.log(esComprobacion ? "public/_headers coincide con dist/" : "Generado public/_headers");
  } catch (error) {
    console.error(`No se pudo generar public/_headers: ${error.message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  main();
}
