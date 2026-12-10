// Propósito : corre las compuertas de calidad del sitio antes de cada push y da un veredicto GO o NO-GO: las
//             mismas del CI más el estándar de código, la lista negra y el CV público, que usan lo privado y solo
//             corren acá.
// Entradas  : el repo; .env con GATE_VERIFICAR_RUTA, GATE_PYTHON, GATE_LISTA_NEGRA_RUTA y, opcionales, GATE_P1_RUTA,
//             GATE_P3_RUTA y GATE_VITRINA_RUTA (ver .env.example); los clones de P1, P3 y bi-report-gallery; lychee,
//             gitleaks y Python en el PATH.
// Salidas   : una línea por capa en la consola, con el detalle de las que fallan, y el veredicto; código 0 con
//             GO y 1 con NO-GO.
// Ejecución : npm run gate, desde la raíz del repo; reconstruye dist/ y se puede repetir.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { RUTAS_CV, RUTAS_PDF_CV } from "../src/i18n/textos.mjs";
import { hallazgosPrivados } from "./contenido-privado.mjs";
import { FUENTE_POR_DEFECTO as FUENTE_CV } from "./copiar-cv.mjs";
import { calcularHuella } from "./huella-dist.mjs";
import { esMp4, textoFueraDeMdat } from "./texto-mp4.mjs";
import { esPdf, rutasLocales, textoFueraDeStreams } from "./texto-pdf.mjs";
import { esPng, textosDePng } from "./texto-png.mjs";
import { huellaDe } from "./vitrina.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(RAIZ, "dist");
// Las páginas del CV dentro de dist/, como las lista readdirSync: en/cv/index.html.
const PAGINAS_CV = Object.values(RUTAS_CV).map((ruta) => path.join(ruta, "index.html").replace(/^[\\/]+/, ""));
const ARCHIVO_ENTORNO = path.join(RAIZ, ".env");
const EXTENSIONES_DE_CODIGO = [".mjs", ".astro"];
const CONTRATO_ENTORNO = ".env.example";
const LISTA_NEGRA_POR_DEFECTO = path.join("..", "docs", "lista-negra.txt");
const PYTHON_POR_DEFECTO = "python";
const LINEAS_DE_DETALLE = 40;
const PATRON_HASH_INTEGRIDAD = /sha(?:1|256|384|512)-[A-Za-z0-9+/]+=*/g;
const BYTE_NULO = 0;
// Las copias de P3 con su huella: un video solo pasa la lista negra si es una de ellas.
const DATOS_P3 = path.join(RAIZ, "src", "datos", "p3.json");

/**
 * Ejecuta un comando en la raíz del repo y devuelve si terminó bien y su salida.
 * @param {string} comando - el ejecutable.
 * @param {string[]} argumentos - sus argumentos.
 * @returns {{ exito: boolean, texto: string }} el resultado.
 */
function correr(comando, argumentos) {
  const salida = spawnSync(comando, argumentos, { cwd: RAIZ, encoding: "utf8" });
  if (salida.error) {
    return { exito: false, texto: `No se pudo ejecutar ${comando}: ${salida.error.message}` };
  }
  return { exito: salida.status === 0, texto: `${salida.stdout}${salida.stderr}` };
}

/**
 * Corre un script de package.json con el mismo npm que lanzó el gate.
 * En Windows npm es un .cmd, que Node solo ejecuta por la consola; con node y npm_execpath no hace falta.
 * @param {string} script - el nombre del script.
 * @returns {{ exito: boolean, texto: string }} el resultado.
 */
function correrScript(script) {
  const npmCli = process.env.npm_execpath;
  if (!npmCli) {
    return { exito: false, texto: "No se pudo correr el script: el gate se lanza con npm run gate" };
  }
  return correr(process.execPath, [npmCli, "run", script]);
}

/**
 * Lista los archivos que entrarían al repo: los versionados y los nuevos que git no ignora.
 * @returns {string[]} rutas relativas a la raíz, con "/".
 */
function listarArchivosDelRepo() {
  const salida = correr("git", ["ls-files", "--cached", "--others", "--exclude-standard"]);
  return salida.texto.split("\n").filter((ruta) => ruta && existsSync(path.join(RAIZ, ruta)));
}

function capaBuildReproducible() {
  const huellas = [];
  for (let vuelta = 0; vuelta < 2; vuelta += 1) {
    const build = correrScript("build");
    if (!build.exito) {
      return build;
    }
    huellas.push(calcularHuella(path.join(RAIZ, "dist")));
  }
  const [primera, segunda] = huellas;
  const esReproducible = primera === segunda;
  const texto = esReproducible ? `huella ${primera}` : `huellas distintas: ${primera} y ${segunda}`;
  return { exito: esReproducible, texto };
}

function capaEstilo() {
  const rutaVerificar = process.env.GATE_VERIFICAR_RUTA;
  if (!rutaVerificar || !existsSync(rutaVerificar)) {
    return { exito: false, texto: `GATE_VERIFICAR_RUTA inválida en .env: ${rutaVerificar ?? "(vacía)"}` };
  }
  const archivos = listarArchivosDelRepo().filter(
    (ruta) => EXTENSIONES_DE_CODIGO.includes(path.extname(ruta)) || path.basename(ruta) === CONTRATO_ENTORNO,
  );
  const [python, ...argumentosPython] = (process.env.GATE_PYTHON ?? PYTHON_POR_DEFECTO).split(/\s+/);
  return correr(python, [...argumentosPython, rutaVerificar, ...archivos]);
}

/**
 * Busca los términos en los metadatos de un video. Su imagen no se puede leer: el video pasa solo si es una copia que
 * src/datos/p3.json declara por su huella, revisada al publicarla en su repo.
 * @param {string} ruta - ruta relativa a la raíz.
 * @param {Buffer} datos - los bytes del video.
 * @param {string[]} terminos - términos en minúsculas.
 * @returns {string[]} un problema por hallazgo; el término no se imprime.
 */
function buscarEnVideo(ruta, datos, terminos) {
  const copias = Object.values(JSON.parse(readFileSync(DATOS_P3, "utf8")).copias);
  if (!copias.some((copia) => copia.sha256 === huellaDe(datos))) {
    return [`${ruta}: video sin revisar, no es una copia declarada en src/datos/p3.json`];
  }
  const texto = textoFueraDeMdat(datos).toLowerCase();
  return terminos.some((termino) => texto.includes(termino)) ? [`${ruta}:metadatos`] : [];
}

/**
 * Busca los términos de la lista negra en un archivo, sin distinguir mayúsculas.
 * @param {string} ruta - ruta relativa a la raíz.
 * @param {string[]} terminos - términos en minúsculas.
 * @returns {string[]} una ubicación "archivo:línea" (o "archivo:fragmento" en un PNG) por coincidencia; el término
 *   no se imprime.
 */
function buscarTerminos(ruta, terminos) {
  const datos = readFileSync(path.join(RAIZ, ruta));
  if (esPng(datos)) {
    return textosDePng(datos).flatMap(({ ubicacion, texto }) =>
      terminos.some((termino) => texto.toLowerCase().includes(termino)) ? [`${ruta}:${ubicacion}`] : [],
    );
  }
  // De un PDF se leen sus metadatos y enlaces; sus páginas las cubre la capa del CV público por la huella.
  if (esPdf(datos)) {
    const texto = textoFueraDeStreams(datos).toLowerCase();
    return terminos.some((termino) => texto.includes(termino)) ? [`${ruta}:metadatos`] : [];
  }
  if (esMp4(datos)) {
    return buscarEnVideo(ruta, datos, terminos);
  }
  // Un binario sin lector no se sabe leer: se frena hasta revisarlo a mano o sumar su lector.
  if (datos.includes(BYTE_NULO)) {
    return [`${ruta}: binario sin lector, revisar a mano`];
  }
  // Un hash de integridad (sha512-...) es base64 al azar: contiene siglas cortas por casualidad, nunca un nombre.
  const lineas = datos.toString("utf8").replace(PATRON_HASH_INTEGRIDAD, "").toLowerCase().split("\n");
  return lineas.flatMap((linea, indice) =>
    terminos.some((termino) => linea.includes(termino)) ? [`${ruta}:${indice + 1}`] : [],
  );
}

/**
 * Lee la lista negra privada, que vive fuera del repo.
 * @returns {string[]} los términos en minúsculas.
 * @throws {Error} si no se encuentra o si está dentro del repo.
 */
function leerListaNegra() {
  const rutaLista = path.resolve(RAIZ, process.env.GATE_LISTA_NEGRA_RUTA ?? LISTA_NEGRA_POR_DEFECTO);
  if (!existsSync(rutaLista)) {
    throw new Error(`No se encontró la lista negra en ${rutaLista}`);
  }
  // La lista es privada: dentro del repo terminaría publicada.
  if (rutaLista.startsWith(`${RAIZ}${path.sep}`)) {
    throw new Error("La lista negra está dentro del repo: tiene que vivir fuera de él");
  }
  return readFileSync(rutaLista, "utf8")
    .split(/\r?\n/)
    .map((termino) => termino.trim().toLowerCase())
    .filter(Boolean);
}

function capaListaNegra() {
  try {
    const terminos = leerListaNegra();
    const coincidencias = listarArchivosDelRepo().flatMap((ruta) => buscarTerminos(ruta, terminos));
    const texto = coincidencias.length > 0 ? coincidencias.join("\n") : `${terminos.length} términos, 0 coincidencias`;
    return { exito: coincidencias.length === 0, texto };
  } catch (error) {
    return { exito: false, texto: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Revisa una página de dist/: sin términos de la lista negra ni contacto privado; en el CV, tampoco una
 * certificación en curso.
 * @param {string} archivo - la página, relativa a dist/.
 * @param {string[]} terminos - los términos de la lista negra.
 * @returns {string[]} un problema por hallazgo; el término no se imprime.
 */
function problemasDePagina(archivo, terminos) {
  const texto = readFileSync(path.join(DIST, archivo), "utf8");
  const enMinusculas = texto.toLowerCase();
  const problemas = terminos.some((termino) => enMinusculas.includes(termino)) ? [`${archivo}: lista negra`] : [];
  const esCv = PAGINAS_CV.includes(archivo);
  const hallazgos = hallazgosPrivados(texto).filter((hallazgo) => esCv || hallazgo !== "enCurso");
  return [...problemas, ...hallazgos.map((hallazgo) => `${archivo}: ${hallazgo}`)];
}

function capaCvPublico() {
  const comprobacion = correrScript("cv-pdf:comprobar");
  const problemas = comprobacion.exito ? [] : [comprobacion.texto.trim()];
  // La fuente oficial vive en un repo privado: donde no está clonado, no hay con qué comparar (ADR 0019).
  const copia = existsSync(FUENTE_CV) ? correrScript("copiar-cv:comprobar") : undefined;
  if (copia && !copia.exito) {
    problemas.push(copia.texto.trim());
  }
  try {
    const terminos = leerListaNegra();
    const paginas = readdirSync(DIST, { recursive: true }).filter((archivo) => String(archivo).endsWith(".html"));
    problemas.push(...paginas.flatMap((archivo) => problemasDePagina(String(archivo), terminos)));
    for (const ruta of Object.values(RUTAS_PDF_CV)) {
      const rutas = rutasLocales(readFileSync(path.join(RAIZ, "public", ruta)));
      problemas.push(...rutas.map((encontrada) => `public${ruta}: ruta local en los metadatos (${encontrada})`));
    }
    const texto =
      problemas.length > 0
        ? problemas.join("\n")
        : `PDF al día, ${copia ? "cv.json igual a la fuente" : "sin fuente oficial que comparar"}, ${paginas.length} páginas de dist/ sin lista negra ni contacto privado, metadatos sin rutas locales`;
    return { exito: problemas.length === 0, texto };
  } catch (error) {
    return { exito: false, texto: error instanceof Error ? error.message : String(error) };
  }
}

function capaSecretos() {
  const historia = correr("gitleaks", ["git", "--no-banner", "--redact", "."]);
  const preparados = correr("gitleaks", ["git", "--staged", "--no-banner", "--redact", "."]);
  return { exito: historia.exito && preparados.exito, texto: `${historia.texto}${preparados.texto}` };
}

const CAPAS = [
  { nombre: "astro check", ejecutar: () => correrScript("check") },
  { nombre: "lint", ejecutar: () => correrScript("lint") },
  { nombre: "tokens", ejecutar: () => correrScript("tokens:comprobar") },
  { nombre: "datos P1", ejecutar: () => correrScript("datos-p1:comprobar") },
  { nombre: "datos P3", ejecutar: () => correrScript("datos-p3:comprobar") },
  { nombre: "datos vitrina", ejecutar: () => correrScript("vitrina:comprobar") },
  { nombre: "contraste", ejecutar: () => correrScript("contraste") },
  { nombre: "pruebas", ejecutar: () => correrScript("test") },
  { nombre: "build reproducible", ejecutar: capaBuildReproducible, conDetalle: true },
  { nombre: "CV público", ejecutar: capaCvPublico, conDetalle: true },
  { nombre: "cabeceras", ejecutar: () => correrScript("cabeceras:comprobar") },
  { nombre: "tarjetas para redes", ejecutar: () => correrScript("og:comprobar") },
  { nombre: "html-validate", ejecutar: () => correrScript("validar-html") },
  { nombre: "presupuesto JS", ejecutar: () => correrScript("prueba:dist") },
  { nombre: "enlaces", ejecutar: () => correrScript("enlaces") },
  { nombre: "lighthouse", ejecutar: () => correrScript("lighthouse") },
  { nombre: "estilo", ejecutar: capaEstilo },
  { nombre: "lista negra", ejecutar: capaListaNegra, conDetalle: true },
  { nombre: "secretos", ejecutar: capaSecretos },
];

function main() {
  if (existsSync(ARCHIVO_ENTORNO)) {
    process.loadEnvFile(ARCHIVO_ENTORNO);
  }
  let esGo = true;
  for (const capa of CAPAS) {
    const resultado = capa.ejecutar();
    console.log(`${resultado.exito ? "GO   " : "NO-GO"}  ${capa.nombre}`);
    esGo &&= resultado.exito;
    if (!resultado.exito || capa.conDetalle) {
      console.log(resultado.texto.trim().split("\n").slice(-LINEAS_DE_DETALLE).join("\n"));
    }
  }
  console.log(`\nVeredicto: ${esGo ? "GO" : "NO-GO"}`);
  process.exitCode = esGo ? 0 : 1;
}

main();
