// Propósito : genera el PDF del CV en EN y ES imprimiendo /cv/ y /es/cv/ con un navegador headless, y guarda la
//             huella de las páginas que lo producen; con --comprobar, revisa sin navegador que el PDF siga al día
//             (ADR 0011).
// Entradas  : dist/ ya construido (dist/cv/index.html, dist/es/cv/index.html y su CSS); .env con CV_PDF_NAVEGADOR,
//             la ruta de Edge o Chrome (ver .env.example), solo para generar.
// Salidas   : public/cv/jurgen-maldonado-cv.pdf, public/es/cv/jurgen-maldonado-cv.pdf y herramientas/cv.huella; con
//             --comprobar, una línea con el veredicto. Código 0 si todo está al día, 1 si no.
// Ejecución : npm run cv-pdf (construye y genera; con la huella igual y los PDF presentes no reescribe nada, salvo
//             con --forzar); npm run cv-pdf:comprobar en el gate y el CI, después del build. Se puede repetir.

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";

import { RUTAS_CV, RUTAS_PDF_CV } from "../src/i18n/textos.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const DIST = path.join(RAIZ, "dist");
const PUBLICO = path.join(RAIZ, "public");
const ARCHIVO_HUELLA = path.join(RAIZ, "herramientas", "cv.huella");
const ARCHIVO_ENTORNO = path.join(RAIZ, ".env");
const PATRON_CSS = /href="(\/_astro\/[^"]+\.css)"/g;
const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript" };
const TIPO_POR_DEFECTO = "application/octet-stream";
const INTENTOS_CONEXION = 50;
const PAUSA_CONEXION_MS = 200;
const TIEMPO_LIMITE_MS = 30000;

/**
 * Espera un tiempo.
 * @param {number} milisegundos - cuánto esperar.
 * @returns {Promise<void>} se resuelve al terminar.
 */
function esperar(milisegundos) {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

/**
 * Convierte una ruta del sitio en el archivo de dist/ que la sirve.
 * @param {string} ruta - la ruta del sitio, como /es/cv/.
 * @returns {string} la ruta absoluta del archivo.
 */
function archivoDeRuta(ruta) {
  const relativa = decodeURIComponent(ruta.split("?")[0]).replace(/^\/+/, "");
  const archivo = path.join(DIST, relativa);
  return relativa === "" || relativa.endsWith("/") ? path.join(archivo, "index.html") : archivo;
}

/**
 * Calcula la huella de lo que se imprime: el HTML de /cv/ y /es/cv/ ya construido y el CSS que enlaza. Los nombres
 * del CSS y de las fuentes llevan su propio hash, así que la huella cambia con el contenido, el formato y el estilo.
 * @returns {string} el sha256 en hexadecimal.
 * @throws {Error} si el sitio no está construido.
 */
function calcularHuellaCv() {
  const hash = createHash("sha256");
  for (const ruta of Object.values(RUTAS_CV)) {
    const archivo = archivoDeRuta(ruta);
    if (!existsSync(archivo)) {
      throw new Error(`No existe ${archivo}: corre npm run build antes`, { cause: archivo });
    }
    const html = readFileSync(archivo, "utf8");
    hash.update(ruta).update(html);
    for (const [, hoja] of html.matchAll(PATRON_CSS)) {
      hash.update(hoja).update(readFileSync(archivoDeRuta(hoja)));
    }
  }
  return hash.digest("hex");
}

/**
 * Lee la huella guardada del último PDF generado.
 * @returns {string | null} la huella, o null si no hay.
 */
function huellaGuardada() {
  return existsSync(ARCHIVO_HUELLA) ? readFileSync(ARCHIVO_HUELLA, "utf8").trim() : null;
}

/**
 * Revisa que el PDF esté al día: la huella actual es la guardada y los dos PDF existen.
 * @returns {{ esValido: boolean, mensaje: string }} el veredicto.
 */
function comprobar() {
  const actual = calcularHuellaCv();
  const faltantes = Object.values(RUTAS_PDF_CV).filter((ruta) => !existsSync(path.join(PUBLICO, ruta)));
  if (faltantes.length > 0) {
    return { esValido: false, mensaje: `PDF del CV inválido: falta ${faltantes.join(", ")}; corre npm run cv-pdf` };
  }
  if (actual !== huellaGuardada()) {
    return {
      esValido: false,
      mensaje: `PDF del CV desfasado: la página cambió (huella ${actual}); corre npm run cv-pdf`,
    };
  }
  return { esValido: true, mensaje: `PDF del CV al día (huella ${actual})` };
}

/**
 * Sirve dist/ en un puerto libre de la máquina local, para que el navegador cargue la página con su CSS y fuentes.
 * @returns {Promise<{ base: string, cerrar: Function }>} la URL base y la función que apaga el servidor.
 */
async function servirDist() {
  const servidor = createServer((pedido, respuesta) => {
    const archivo = archivoDeRuta(pedido.url ?? "/");
    if (!archivo.startsWith(DIST) || !existsSync(archivo)) {
      respuesta.writeHead(404).end();
      return;
    }
    respuesta.writeHead(200, { "content-type": TIPOS[path.extname(archivo)] ?? TIPO_POR_DEFECTO });
    respuesta.end(readFileSync(archivo));
  });
  await new Promise((resolver) => servidor.listen(0, "127.0.0.1", resolver));
  const direccion = /** @type {import("node:net").AddressInfo} */ (servidor.address());
  return { base: `http://127.0.0.1:${direccion.port}`, cerrar: () => servidor.close() };
}

/**
 * Se conecta por CDP a la página de un navegador y devuelve cómo enviarle comandos y esperar eventos.
 * @param {string} urlSocket - el webSocketDebuggerUrl de la página.
 * @returns {Promise<{ enviar: Function, evento: Function, cerrar: Function }>} el cliente.
 */
async function conectarCdp(urlSocket) {
  const socket = new WebSocket(urlSocket);
  await new Promise((resolver) => socket.addEventListener("open", resolver, { once: true }));
  const pendientes = new Map();
  const oyentes = new Set();
  let siguienteId = 0;
  socket.addEventListener("message", ({ data }) => {
    const mensaje = JSON.parse(data);
    const pendiente = pendientes.get(mensaje.id);
    if (pendiente) {
      pendientes.delete(mensaje.id);
      if (mensaje.error) {
        pendiente.rechazar(new Error(mensaje.error.message));
      } else {
        pendiente.resolver(mensaje.result);
      }
      return;
    }
    oyentes.forEach((oyente) => oyente(mensaje));
  });
  const enviar = (metodo, parametros = {}) =>
    new Promise((resolver, rechazar) => {
      siguienteId += 1;
      pendientes.set(siguienteId, { resolver, rechazar });
      socket.send(JSON.stringify({ id: siguienteId, method: metodo, params: parametros }));
    });
  const evento = (metodo) =>
    new Promise((resolver) => {
      const oyente = (mensaje) => {
        if (mensaje.method === metodo) {
          oyentes.delete(oyente);
          resolver(mensaje.params);
        }
      };
      oyentes.add(oyente);
    });
  return { enviar, evento, cerrar: () => socket.close() };
}

/**
 * Abre el navegador headless con un perfil temporal y se conecta a su primera página.
 * @param {string} navegador - la ruta del ejecutable de Edge o Chrome.
 * @returns {Promise<{ cliente: object, cerrar: Function }>} el cliente CDP y la función que cierra todo.
 * @throws {Error} si el navegador no abre la depuración remota a tiempo.
 */
async function abrirNavegador(navegador) {
  const perfil = mkdtempSync(path.join(tmpdir(), "cv-pdf-"));
  const banderas = ["--headless=new", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${perfil}`];
  const proceso = spawn(navegador, [...banderas, "about:blank"], { stdio: "ignore" });
  const archivoPuerto = path.join(perfil, "DevToolsActivePort");
  let pagina;
  for (let intento = 0; intento < INTENTOS_CONEXION && !pagina; intento += 1) {
    await esperar(PAUSA_CONEXION_MS);
    if (existsSync(archivoPuerto)) {
      const [puerto] = readFileSync(archivoPuerto, "utf8").split("\n");
      const objetivos = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json();
      pagina = objetivos.find((objetivo) => objetivo.type === "page");
    }
  }
  const cerrarProceso = () => {
    proceso.kill();
    rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  if (!pagina) {
    cerrarProceso();
    throw new Error(`No se pudo abrir ${navegador}: no expuso la depuración remota a tiempo`);
  }
  const cliente = await conectarCdp(pagina.webSocketDebuggerUrl);
  return {
    cliente,
    cerrar: () => {
      cliente.cerrar();
      cerrarProceso();
    },
  };
}

/**
 * Imprime una página como PDF A4, con las fuentes ya cargadas y la hoja de impresión del CV.
 * @param {{ enviar: Function, evento: Function }} cliente - el cliente CDP.
 * @param {string} url - la URL de la página.
 * @returns {Promise<Buffer>} el PDF.
 */
async function imprimir(cliente, url) {
  const cargada = cliente.evento("Page.loadEventFired");
  await cliente.enviar("Page.navigate", { url });
  await Promise.race([cargada, esperar(TIEMPO_LIMITE_MS)]);
  await cliente.enviar("Runtime.evaluate", { expression: "document.fonts.ready.then(() => true)", awaitPromise: true });
  const { data } = await cliente.enviar("Page.printToPDF", {
    preferCSSPageSize: true,
    printBackground: false,
    displayHeaderFooter: false,
  });
  return Buffer.from(data, "base64");
}

/**
 * Genera los dos PDF y guarda la huella, salvo que ya estén al día y no se pida forzar.
 * @param {boolean} esForzado - true para regenerar aunque la huella no haya cambiado.
 * @returns {Promise<string>} el mensaje de lo que hizo.
 * @throws {Error} si falta CV_PDF_NAVEGADOR o el navegador no imprime.
 */
async function generar(esForzado) {
  const huella = calcularHuellaCv();
  if (!esForzado && comprobar().esValido) {
    return `PDF del CV al día (huella ${huella}): no se regenera`;
  }
  const navegador = process.env.CV_PDF_NAVEGADOR;
  if (!navegador || !existsSync(navegador)) {
    throw new Error(`CV_PDF_NAVEGADOR inválida en .env: ${navegador ?? "(vacía)"}`);
  }
  const servidor = await servirDist();
  const { cliente, cerrar } = await abrirNavegador(navegador);
  try {
    await cliente.enviar("Page.enable");
    for (const idioma of Object.keys(RUTAS_CV)) {
      const pdf = await imprimir(cliente, `${servidor.base}${RUTAS_CV[idioma]}`);
      const destino = path.join(PUBLICO, RUTAS_PDF_CV[idioma]);
      mkdirSync(path.dirname(destino), { recursive: true });
      writeFileSync(destino, pdf);
    }
  } finally {
    cerrar();
    servidor.cerrar();
  }
  writeFileSync(ARCHIVO_HUELLA, `${huella}\n`);
  return `Generados 2 PDF del CV (huella ${huella})`;
}

async function main() {
  const argumentos = process.argv.slice(2);
  if (existsSync(ARCHIVO_ENTORNO)) {
    process.loadEnvFile(ARCHIVO_ENTORNO);
  }
  try {
    if (argumentos.includes("--comprobar")) {
      const { esValido, mensaje } = comprobar();
      console.log(mensaje);
      process.exitCode = esValido ? 0 : 1;
      return;
    }
    console.log(await generar(argumentos.includes("--forzar")));
  } catch (error) {
    console.error(`No se pudo generar el PDF del CV: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

await main();
