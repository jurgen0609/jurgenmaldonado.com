// Propósito : dibuja con un navegador headless la tarjeta para redes (Open Graph) de cada idioma, de 1200 x 630,
//             desde los tokens, las fuentes alojadas y el resumen del inicio, y guarda su huella; con --comprobar,
//             revisa sin navegador que las imágenes sigan al día (ADR 0014).
// Entradas  : src/styles/tokens.css, los woff2 latinos de @fontsource-variable, src/content/inicio.json, el nombre
//             de src/i18n/persona.mjs y el site de astro.config.mjs; .env con NAVEGADOR_HEADLESS, solo para generar.
// Salidas   : public/og/en.png, public/og/es.png y herramientas/og.huella; con --comprobar, una línea con el
//             veredicto. Código 0 si todo está al día, 1 si no.
// Ejecución : npm run og (con la huella igual y las imágenes presentes no reescribe nada, salvo con --forzar);
//             npm run og:comprobar en el gate y el CI. Se puede repetir.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import configuracion from "../astro.config.mjs";
import { NOMBRE_PERSONA } from "../src/i18n/persona.mjs";
import { IDIOMAS, MEDIDAS_OG, RUTAS_OG } from "../src/i18n/textos.mjs";
import { abrirNavegador, navegadorDelEntorno } from "./navegador.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const PUBLICO = path.join(RAIZ, "public");
const ARCHIVO_HUELLA = path.join(RAIZ, "herramientas", "og.huella");
const ARCHIVO_ENTORNO = path.join(RAIZ, ".env");
const ARCHIVO_TOKENS = path.join(RAIZ, "src", "styles", "tokens.css");
const ARCHIVO_INICIO = path.join(RAIZ, "src", "content", "inicio.json");
const CARPETA_FUENTES = path.join(RAIZ, "node_modules", "@fontsource-variable");
// Las mismas familias y rangos de peso que astro.config.mjs aloja para el sitio.
const FUENTES = [
  { familia: "Hanken Grotesk", paquete: "hanken-grotesk", pesos: "100 900" },
  { familia: "JetBrains Mono", paquete: "jetbrains-mono", pesos: "100 800" },
];
const ENTIDADES_HTML = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
// Corre en el navegador: carga cada fuente declarada y dice si todas quedaron listas antes de la captura.
const EXPRESION_FUENTES =
  "Promise.all([...document.fonts].map((cara) => cara.load()))" +
  '.then(() => [...document.fonts].every((cara) => cara.status === "loaded"))';

/**
 * Escapa un texto para ponerlo dentro del HTML de la tarjeta.
 * @param {string} texto - el texto.
 * @returns {string} el texto con sus caracteres especiales como entidades.
 */
export function escaparHtml(texto) {
  return texto.replace(/[&<>"]/g, (caracter) => ENTIDADES_HTML[caracter]);
}

/**
 * Arma el HTML autocontenido de la tarjeta de un idioma: los tokens y las fuentes van dentro, así la huella no
 * depende de la máquina que la calcula.
 * @param {{ idioma: string, ubicacion: string, titular: string, nombre: string, dominio: string, tokens: string,
 *   fuentes: { familia: string, pesos: string, base64: string }[] }} insumos - lo que muestra la tarjeta y cómo.
 * @returns {string} el HTML de la tarjeta.
 */
export function armarTarjeta({ idioma, ubicacion, titular, nombre, dominio, tokens, fuentes }) {
  const caras = fuentes.map(
    ({ familia, pesos, base64 }) =>
      `@font-face{font-family:"${familia}";src:url(data:font/woff2;base64,${base64}) format("woff2");` +
      `font-weight:${pesos};font-display:block}`,
  );
  const estilo = [
    "html,body{margin:0}",
    `body{box-sizing:border-box;width:${MEDIDAS_OG.ancho}px;height:${MEDIDAS_OG.alto}px;padding:72px 80px 64px;` +
      "display:flex;flex-direction:column;background:var(--color-fondo);color:var(--color-tinta);" +
      "font-family:var(--fuente-texto)}",
    ".ubicacion{margin:0;font-family:var(--fuente-tecnica);font-size:26px;color:var(--color-tinta-tenue)}",
    "h1{margin:auto 0;font-size:96px;font-weight:600;letter-spacing:var(--tracking-display);line-height:1.04;" +
      "text-wrap:balance}",
    ".pie{display:flex;justify-content:space-between;align-items:baseline;padding-top:32px;" +
      "border-top:1px solid var(--color-linea-marco)}",
    ".nombre{font-size:36px;font-weight:600}",
    ".dominio{font-family:var(--fuente-tecnica);font-size:26px;color:var(--color-tinta-suave)}",
  ];
  return [
    "<!doctype html>",
    `<html lang="${idioma}"><head><meta charset="utf-8"><style>`,
    ...caras,
    tokens,
    ...estilo,
    "</style></head><body>",
    `<p class="ubicacion">${escaparHtml(ubicacion)}</p>`,
    `<h1>${escaparHtml(titular)}</h1>`,
    `<div class="pie"><span class="nombre">${escaparHtml(nombre)}</span>` +
      `<span class="dominio">${escaparHtml(dominio)}</span></div>`,
    "</body></html>",
  ].join("\n");
}

/**
 * Arma la tarjeta de cada idioma con los insumos del repo.
 * @returns {Record<string, string>} el HTML de cada tarjeta, por idioma.
 * @throws {Error} si falta una fuente (sin npm ci) o el resumen de un idioma.
 */
export function tarjetasDelSitio() {
  // Sin el fin de línea de Windows, la huella da igual en local y en el CI.
  const tokens = readFileSync(ARCHIVO_TOKENS, "utf8").replace(/\r\n/g, "\n");
  const fuentes = FUENTES.map(({ familia, paquete, pesos }) => ({
    familia,
    pesos,
    base64: readFileSync(path.join(CARPETA_FUENTES, paquete, "files", `${paquete}-latin-wght-normal.woff2`)).toString(
      "base64",
    ),
  }));
  const inicio = JSON.parse(readFileSync(ARCHIVO_INICIO, "utf8"));
  const dominio = new URL(configuracion.site).host;
  return Object.fromEntries(
    IDIOMAS.map((idioma) => {
      const { ubicacion, titular } = inicio[idioma].resumen;
      return [idioma, armarTarjeta({ idioma, ubicacion, titular, nombre: NOMBRE_PERSONA, dominio, tokens, fuentes })];
    }),
  );
}

/**
 * Calcula la huella de las tarjetas: cambia con los textos, los tokens, las fuentes y el diseño.
 * @param {Record<string, string>} tarjetas - el HTML de cada tarjeta, por idioma.
 * @returns {string} el sha256 en hexadecimal.
 */
export function huellaDe(tarjetas) {
  const hash = createHash("sha256");
  for (const idioma of Object.keys(tarjetas).sort()) {
    hash.update(`${idioma}\0`).update(tarjetas[idioma]).update("\0");
  }
  return hash.digest("hex");
}

/**
 * Revisa que las imágenes estén al día: las dos existen y la huella guardada es la de las tarjetas actuales.
 * @param {Record<string, string>} tarjetas - el HTML de cada tarjeta, por idioma.
 * @returns {{ esValido: boolean, mensaje: string }} el veredicto.
 */
function comprobar(tarjetas) {
  const actual = huellaDe(tarjetas);
  const faltantes = Object.values(RUTAS_OG).filter((ruta) => !existsSync(path.join(PUBLICO, ruta)));
  if (faltantes.length > 0) {
    return {
      esValido: false,
      mensaje: `Tarjetas para redes inválidas: falta ${faltantes.join(", ")}; corre npm run og`,
    };
  }
  const guardada = existsSync(ARCHIVO_HUELLA) ? readFileSync(ARCHIVO_HUELLA, "utf8").trim() : null;
  if (actual !== guardada) {
    return {
      esValido: false,
      mensaje: `Tarjetas para redes desfasadas: cambió un texto, un token o una fuente (huella ${actual}); corre npm run og`,
    };
  }
  return { esValido: true, mensaje: `Tarjetas para redes al día (huella ${actual})` };
}

/**
 * Dibuja una tarjeta y la captura como PNG del tamaño de Open Graph, con sus fuentes ya cargadas.
 * @param {{ enviar: Function }} cliente - el cliente CDP.
 * @param {string} html - el HTML de la tarjeta.
 * @returns {Promise<Buffer>} el PNG.
 * @throws {Error} si una fuente no carga.
 */
async function dibujar(cliente, html) {
  const { ancho, alto } = MEDIDAS_OG;
  await cliente.enviar("Emulation.setDeviceMetricsOverride", {
    width: ancho,
    height: alto,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const { frameTree } = await cliente.enviar("Page.getFrameTree");
  await cliente.enviar("Page.setDocumentContent", { frameId: frameTree.frame.id, html });
  const { result } = await cliente.enviar("Runtime.evaluate", { expression: EXPRESION_FUENTES, awaitPromise: true });
  if (result.value !== true) {
    throw new Error("No se pudo dibujar la tarjeta: una fuente no cargó");
  }
  const { data } = await cliente.enviar("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width: ancho, height: alto, scale: 1 },
  });
  return Buffer.from(data, "base64");
}

/**
 * Dibuja las dos tarjetas y guarda la huella, salvo que ya estén al día y no se pida forzar.
 * @param {boolean} esForzado - true para dibujarlas aunque la huella no haya cambiado.
 * @returns {Promise<string>} el mensaje de lo que hizo.
 * @throws {Error} si falta NAVEGADOR_HEADLESS o el navegador no dibuja.
 */
async function generar(esForzado) {
  const tarjetas = tarjetasDelSitio();
  const veredicto = comprobar(tarjetas);
  if (!esForzado && veredicto.esValido) {
    return `${veredicto.mensaje}: no se dibujan`;
  }
  const { cliente, cerrar } = await abrirNavegador(navegadorDelEntorno(), "og");
  try {
    for (const idioma of IDIOMAS) {
      const destino = path.join(PUBLICO, RUTAS_OG[idioma]);
      mkdirSync(path.dirname(destino), { recursive: true });
      writeFileSync(destino, await dibujar(cliente, tarjetas[idioma]));
    }
  } finally {
    await cerrar();
  }
  const huella = huellaDe(tarjetas);
  writeFileSync(ARCHIVO_HUELLA, `${huella}\n`);
  return `Dibujadas ${IDIOMAS.length} tarjetas para redes (huella ${huella})`;
}

async function main() {
  const argumentos = process.argv.slice(2);
  if (existsSync(ARCHIVO_ENTORNO)) {
    process.loadEnvFile(ARCHIVO_ENTORNO);
  }
  try {
    if (argumentos.includes("--comprobar")) {
      const { esValido, mensaje } = comprobar(tarjetasDelSitio());
      console.log(mensaje);
      process.exitCode = esValido ? 0 : 1;
      return;
    }
    console.log(await generar(argumentos.includes("--forzar")));
  } catch (error) {
    console.error(
      `No se pudo dibujar las tarjetas para redes: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  await main();
}
