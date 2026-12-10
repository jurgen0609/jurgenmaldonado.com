// Propósito : genera src/datos/p3.json con las cifras, la tabla de la evaluación y la respuesta anotada del caso de P3,
//             cada cifra con la línea del README de itsm-data-agent que la prueba, en un commit fijo, y copia el póster y
//             el video; con --comprobar solo compara. En los dos modos exige que cada ADR, archivo de código y documento
//             que cita el proyecto exista en ese commit (ADR 0022).
// Entradas  : el clon de P3 en GATE_P3_RUTA (en .env) o en ../p03-itsm-data-agent, leído con git en COMMIT_P3: el
//             README, docs/img/demo-poster.png y docs/video/demo.mp4; src/content/proyectos/itsm-data-agent.json.
// Salidas   : src/datos/p3.json, src/assets/p3/demo-poster.png y public/p3/demo.mp4, o con --comprobar un mensaje por
//             diferencia y código 1.
// Ejecución : npm run datos-p3 (escribe) o npm run datos-p3:comprobar (solo lee); se puede repetir.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { huellaDe, numeroDeMuestra } from "./vitrina.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVO_ENTORNO = path.join(RAIZ, ".env");
export const RUTA_DATOS_P3 = path.join(RAIZ, "src", "datos", "p3.json");
export const RUTA_PROYECTO_P3 = path.join(RAIZ, "src", "content", "proyectos", "itsm-data-agent.json");
const RUTA_CLON_POR_DEFECTO = path.join("..", "p03-itsm-data-agent");
const ARGUMENTO_COMPROBAR = "--comprobar";
export const REPO_P3 = "https://github.com/jurgen0609/itsm-data-agent";
export const COMMIT_P3 = "63e690a7d81810701cd47311ae78e605747928b0";
const README = "README.md";
// El video pesa más que el tope por defecto de spawnSync (1 MiB) si crece.
const TOPE_DE_LECTURA_BYTES = 32 * 1024 * 1024;
const COPIAS = {
  poster: { origen: "docs/img/demo-poster.png", destino: "src/assets/p3/demo-poster.png" },
  video: { origen: "docs/video/demo.mp4", destino: "public/p3/demo.mp4" },
};

// La cita es el texto del README que prueba la cifra; la muestra, la parte de la cita que dice el número.
const CIFRAS = [
  { id: "p3Aciertos", cita: "60 de 60 preguntas correctas", muestra: "60" },
  { id: "p3Preguntas", cita: "60 de 60 preguntas correctas", muestra: "60" },
  { id: "p3CostoTotal", cita: "0.0357 USD en total", muestra: "0.0357" },
  { id: "p3CostoPregunta", cita: "0.00060 USD por pregunta en promedio", muestra: "0.00060" },
  { id: "p3CostoP90", cita: "0.00108 USD en el p90", muestra: "0.00108" },
  { id: "p3Metricas", cita: "one of 11 metrics", muestra: "11" },
  { id: "p3Herramientas", cita: "through 4 strict tools", muestra: "4" },
  { id: "p3Racha", cita: "met in 3 runs in a row", muestra: "3" },
  { id: "p3Adrs", cita: "8 ADRs record the decisions", muestra: "8" },
  { id: "p3CifrasControl", cita: "las 9 cifras de control", muestra: "9" },
  { id: "p3Grupos", cita: "60 preguntas en 6 grupos", muestra: "6" },
  { id: "p3VideoSegundos", cita: "(65 s, sin audio)", muestra: "65" },
];

// La línea del README que fecha la última corrida completa del set dorado y nombra el modelo y su informe.
const PATRON_CORRIDA =
  /el (\d{1,2}) de (\p{L}+) de (\d{4}), con (.+?) en esfuerzo `(\w+)`.*\[informe\]\((docs\/qa\/[\w.-]+\.json)\)/u;
const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "setiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
// Una fila de la tabla de grupos: «| Cifras de control | 18 de 18 | 100 % |».
const PATRON_GRUPO = /^\| (.+?) \| (\d+) de (\d+) \| (\d+) % \|$/;

/**
 * Ubica un bloque generado del README, entre sus marcas <!-- vitrina:nombre -->.
 * @param {string[]} lineas - las líneas del README.
 * @param {string} nombre - el nombre del bloque.
 * @returns {{ desde: number, lineas: string[] }} la línea del README donde empieza el contenido (desde 1) y el
 *   contenido.
 * @throws {Error} si falta una de las dos marcas.
 */
function bloqueDe(lineas, nombre) {
  const inicio = lineas.indexOf(`<!-- vitrina:${nombre} -->`);
  const fin = lineas.indexOf(`<!-- /vitrina:${nombre} -->`);
  if (inicio < 0 || fin < inicio) {
    throw new Error(`Bloque inválido en ${README}: falta vitrina:${nombre}`);
  }
  return { desde: inicio + 2, lineas: lineas.slice(inicio + 1, fin) };
}

/**
 * Cuenta los decimales que escribe una muestra: «0.00060» tiene 5, aunque su valor sea 0.0006.
 * @param {string} muestra - el número tal como está escrito en el README.
 * @returns {number} la cantidad de decimales.
 */
export function decimalesDeMuestra(muestra) {
  return muestra.split(".")[1]?.length ?? 0;
}

/**
 * Arma una cifra con su evidencia a partir de las líneas del README.
 * @param {{ id: string, cita: string, muestra: string }} definicion - una entrada de CIFRAS.
 * @param {string[]} lineas - las líneas del README.
 * @returns {object} el valor, sus decimales y la evidencia (archivo, línea, cita y muestra).
 * @throws {Error} si la cita ya no está en el README o la muestra no está en la cita.
 */
export function armarCifra({ id, cita, muestra }, lineas) {
  const indice = lineas.findIndex((linea) => linea.includes(cita));
  if (indice < 0 || !cita.includes(muestra)) {
    throw new Error(`Cita inválida en ${README} para ${id}: «${cita}» ya no está en P3`);
  }
  const evidencia = { archivo: README, linea: indice + 1, cita, muestra };
  return { valor: numeroDeMuestra(muestra), decimales: decimalesDeMuestra(muestra), evidencia };
}

/**
 * Lee la fecha, el modelo, el esfuerzo y el informe de la última corrida completa.
 * @param {string[]} lineas - las líneas del bloque vitrina:cifras.
 * @returns {{ fecha: string, modelo: string, esfuerzo: string, informe: string }} la corrida, con la fecha AAAA-MM-DD.
 * @throws {Error} si el bloque ya no describe la corrida.
 */
function leerCorrida(lineas) {
  const coincidencia = lineas.map((linea) => linea.match(PATRON_CORRIDA)).find(Boolean);
  const mes = coincidencia ? MESES.indexOf(coincidencia[2]) + 1 : 0;
  if (!coincidencia || mes === 0) {
    throw new Error(`Corrida inválida en ${README}: el bloque vitrina:cifras no dice fecha, modelo e informe`);
  }
  const [, dia, , anio, modelo, esfuerzo, informe] = coincidencia;
  const fecha = `${anio}-${String(mes).padStart(2, "0")}-${dia.padStart(2, "0")}`;
  return { fecha, modelo, esfuerzo, informe };
}

/**
 * Lee la tabla de aciertos por grupo del set dorado.
 * @param {{ desde: number, lineas: string[] }} bloque - el bloque vitrina:cifras.
 * @returns {object[]} un grupo por fila, con sus aciertos, su total, su umbral y su evidencia.
 * @throws {Error} si el bloque no trae la tabla.
 */
function leerGrupos({ desde, lineas }) {
  const grupos = lineas.flatMap((cita, indice) => {
    const coincidencia = cita.match(PATRON_GRUPO);
    if (!coincidencia) {
      return [];
    }
    const [, grupo, aciertos, total, umbral] = coincidencia;
    const evidencia = { archivo: README, linea: desde + indice, cita };
    return [{ grupo, aciertos: Number(aciertos), total: Number(total), umbral: Number(umbral), evidencia }];
  });
  if (grupos.length === 0) {
    throw new Error(`Tabla inválida en ${README}: vitrina:cifras no trae los grupos del set`);
  }
  return grupos;
}

/**
 * Lee la respuesta anotada: el texto que imprime la CLI, tal como está entre las cercas del bloque.
 * @param {{ desde: number, lineas: string[] }} bloque - el bloque vitrina:ejemplo.
 * @returns {{ archivo: string, desde: number, lineas: string[] }} las líneas de la respuesta y dónde empiezan.
 * @throws {Error} si el bloque no es un bloque de código.
 */
function leerRespuesta({ desde, lineas }) {
  const abre = lineas.findIndex((linea) => linea.startsWith("```"));
  const cierra = lineas.findLastIndex((linea) => linea.startsWith("```"));
  if (abre < 0 || cierra <= abre) {
    throw new Error(`Bloque inválido en ${README}: vitrina:ejemplo no es un bloque de código`);
  }
  return { archivo: README, desde: desde + abre + 1, lineas: lineas.slice(abre + 1, cierra) };
}

/**
 * Arma el contenido de p3.json: el origen, las huellas de las copias, la corrida, las cifras, los grupos y la
 * respuesta.
 * @param {(archivo: string) => string} leerTexto - lee un archivo de texto de P3 en el commit fijado.
 * @param {(archivo: string) => Buffer} leerBinario - lee un binario de P3 en el commit fijado.
 * @returns {string} el JSON con dos espacios de sangría y salto de línea final.
 */
export function generarDatos(leerTexto, leerBinario) {
  const lineas = leerTexto(README).split("\n");
  const copias = Object.fromEntries(
    Object.entries(COPIAS).map(([nombre, copia]) => [
      nombre,
      { ...copia, sha256: huellaDe(leerBinario(copia.origen)) },
    ]),
  );
  const bloqueCifras = bloqueDe(lineas, "cifras");
  const contenido = {
    origen: { repo: REPO_P3, commit: COMMIT_P3 },
    copias,
    corrida: leerCorrida(bloqueCifras.lineas),
    cifras: Object.fromEntries(CIFRAS.map((definicion) => [definicion.id, armarCifra(definicion, lineas)])),
    grupos: leerGrupos(bloqueCifras),
    respuesta: leerRespuesta(bloqueDe(lineas, "ejemplo")),
  };
  return `${JSON.stringify(contenido, null, 2)}\n`;
}

/**
 * Compara la copia versionada consigo misma: cada cifra con su muestra, cada grupo con su fila y cada archivo copiado
 * con su huella. No necesita el clon de P3, así que corre también en el CI.
 * @param {{ copias: object, cifras: object, grupos: object[] }} datos - el contenido de p3.json.
 * @param {(destino: string) => Buffer} leerCopia - lee un archivo copiado, por su ruta en el sitio.
 * @returns {string[]} un mensaje por diferencia.
 */
export function problemasDeCopia(datos, leerCopia) {
  const cifras = Object.entries(datos.cifras).flatMap(([id, { valor, decimales, evidencia }]) => {
    const { cita, muestra } = evidencia;
    const esCoherente =
      cita.includes(muestra) && numeroDeMuestra(muestra) === valor && decimalesDeMuestra(muestra) === decimales;
    return esCoherente ? [] : [`${id}: el valor ${valor} no coincide con su muestra «${muestra}»`];
  });
  const grupos = datos.grupos.flatMap(({ grupo, aciertos, total, umbral, evidencia }) => {
    const esperada = `| ${grupo} | ${aciertos} de ${total} | ${umbral} % |`;
    return evidencia.cita === esperada ? [] : [`${grupo}: la fila no coincide con su cita «${evidencia.cita}»`];
  });
  const copias = Object.values(datos.copias).flatMap(({ destino, sha256 }) =>
    huellaDe(leerCopia(destino)) === sha256 ? [] : [`${destino}: no coincide con el archivo de P3`],
  );
  return [...cifras, ...grupos, ...copias];
}

/**
 * Comprueba que cada ruta de P3 que cita el proyecto exista en el commit fijado.
 * @param {{ comun: { documentos: string[], evidencias: { adrs: string[], codigo: string[] }[] } }} proyecto - el
 *   contenido de itsm-data-agent.json.
 * @param {(ruta: string) => boolean} existe - dice si la ruta está en el commit.
 * @returns {string[]} un mensaje por ruta que no existe.
 */
export function problemasDeRutas({ comun }, existe) {
  const rutas = [...comun.documentos, ...comun.evidencias.flatMap(({ adrs, codigo }) => [...adrs, ...codigo])];
  return [...new Set(rutas)]
    .filter((ruta) => !existe(ruta.replace(/\/$/, "")))
    .map((ruta) => `itsm-data-agent.json: ${ruta} no existe en P3 en ${COMMIT_P3.slice(0, 7)}`);
}

/**
 * Arma los lectores de P3 en el commit fijado, sin depender de la rama abierta en el clon.
 * @returns {{ leerTexto: (archivo: string) => string, leerBinario: (archivo: string) => Buffer,
 *   existe: (ruta: string) => boolean }} los lectores.
 * @throws {Error} si el clon no existe, o al leer, si git no encuentra el commit o el archivo.
 */
function lectoresDelClon() {
  const clon = path.resolve(RAIZ, process.env.GATE_P3_RUTA ?? RUTA_CLON_POR_DEFECTO);
  if (!existsSync(clon)) {
    throw new Error(`no existe el clon de P3 en ${clon}`);
  }
  const git = (argumentos) => spawnSync("git", ["-C", clon, ...argumentos], { maxBuffer: TOPE_DE_LECTURA_BYTES });
  const leerBinario = (archivo) => {
    const salida = git(["show", `${COMMIT_P3}:${archivo}`]);
    if (salida.error || salida.status !== 0) {
      const causa = salida.error?.message ?? salida.stderr.toString("utf8");
      throw new Error(`No se pudo leer ${archivo} de P3 en ${COMMIT_P3}: ${causa}`);
    }
    return salida.stdout;
  };
  const leerTexto = (archivo) => leerBinario(archivo).toString("utf8").replace(/\r\n/g, "\n");
  const existe = (ruta) => git(["cat-file", "-e", `${COMMIT_P3}:${ruta}`]).status === 0;
  return { leerTexto, leerBinario, existe };
}

/**
 * Escribe p3.json y las copias desde P3, o con la comprobación solo compara.
 * @param {boolean} esComprobacion - true para comparar sin escribir.
 * @returns {string[]} los problemas, vacío si la copia quedó o ya estaba al día.
 * @throws {Error} si el clon no existe o una cita ya no está.
 */
export function sincronizarDatosP3(esComprobacion) {
  const { leerTexto, leerBinario, existe } = lectoresDelClon();
  const esperado = generarDatos(leerTexto, leerBinario);
  const datos = JSON.parse(esperado);
  if (!esComprobacion) {
    writeFileSync(RUTA_DATOS_P3, esperado, "utf8");
    for (const { origen, destino } of Object.values(datos.copias)) {
      mkdirSync(path.dirname(path.join(RAIZ, destino)), { recursive: true });
      writeFileSync(path.join(RAIZ, destino), leerBinario(origen));
    }
  }
  const esIgual = readFileSync(RUTA_DATOS_P3, "utf8").replace(/\r\n/g, "\n") === esperado;
  const rutas = existsSync(RUTA_PROYECTO_P3)
    ? problemasDeRutas(JSON.parse(readFileSync(RUTA_PROYECTO_P3, "utf8")), existe)
    : ["Proyecto inválido en la colección proyectos: falta itsm-data-agent.json"];
  return [
    ...(esIgual ? [] : ["p3.json no coincide con P3: correr npm run datos-p3"]),
    ...problemasDeCopia(datos, (destino) => readFileSync(path.join(RAIZ, destino))),
    ...rutas,
  ];
}

function main() {
  if (existsSync(ARCHIVO_ENTORNO)) {
    process.loadEnvFile(ARCHIVO_ENTORNO);
  }
  const esComprobacion = process.argv.includes(ARGUMENTO_COMPROBAR);
  try {
    const problemas = sincronizarDatosP3(esComprobacion);
    if (problemas.length > 0) {
      console.error(problemas.join("\n"));
      process.exitCode = 1;
      return;
    }
    console.log(esComprobacion ? "p3.json coincide con P3" : "Generado src/datos/p3.json");
  } catch (error) {
    console.error(`No se pudo generar p3.json: ${error.message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  main();
}
