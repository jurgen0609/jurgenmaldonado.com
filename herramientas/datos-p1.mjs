// Propósito : genera src/datos/p1.json con las cifras y series de P1 que publican el inicio y el caso, cada cifra con la
//             evidencia que la prueba en el repo público de P1, en un commit fijo; con --comprobar solo compara.
// Entradas  : el clon de P1 en GATE_P1_RUTA (en .env) o en ../p01-itsm-analytics-e2e, leído con git show en
//             COMMIT_P1: README.md, docs/qa/gate.md y reporte/diseno/prototipo/datos.json.
// Salidas   : src/datos/p1.json, o con --comprobar un mensaje y código 1 si el archivo no coincide con P1.
// Ejecución : npm run datos-p1 (escribe) o npm run datos-p1:comprobar (solo lee); se puede repetir.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVO_ENTORNO = path.join(RAIZ, ".env");
export const RUTA_DATOS_P1 = path.join(RAIZ, "src", "datos", "p1.json");
const RUTA_P1_POR_DEFECTO = path.join("..", "p01-itsm-analytics-e2e");
const ARGUMENTO_COMPROBAR = "--comprobar";
export const REPO_P1 = "https://github.com/jurgen0609/itsm-analytics-e2e";
export const COMMIT_P1 = "765d7a29ae87784c2966c3b91b7afa54ce25f3bb";
const README = "README.md";
const GATE = "docs/qa/gate.md";
const DATOS = "reporte/diseno/prototipo/datos.json";
// Una fila del informe del gate en verde: «| capa | OK | ...».
const PATRON_CAPA_OK = /^\| [a-z_]+ \| OK \|/gm;
// Cualquier fila de capa del informe, con su nombre y su veredicto.
const PATRON_CAPA = /^\| ([a-z_]+) \| ([A-Z]+) \|/gm;

// La cita es el texto de P1 que prueba la cifra; la muestra, la parte de la cita que dice el número.
const CIFRAS = [
  { id: "pctSla", tipo: "linea", archivo: README, cita: "66.2 % of resolved incidents met the SLA", muestra: "66.2" },
  { id: "medianaHoras", tipo: "linea", archivo: README, cita: "resolved in 6.7 hours", muestra: "6.7" },
  { id: "eventos", tipo: "linea", archivo: README, cita: "141,712 events of 24,918", muestra: "141,712" },
  { id: "reglas", tipo: "linea", archivo: README, cita: "16 rules live in a config table", muestra: "16" },
  { id: "cuarentena", tipo: "linea", archivo: README, cita: "(10 of 141,712)", muestra: "10" },
  { id: "cifrasControl", tipo: "linea", archivo: README, cita: "the 9 control figures agreed", muestra: "9" },
  { id: "dimensiones", tipo: "linea", archivo: README, cita: "seven dimensions", muestra: "seven" },
  {
    id: "hechos",
    tipo: "linea",
    archivo: README,
    cita: "one row per incident and one per event",
    muestra: "one row per incident and one per event",
  },
  { id: "paginas", tipo: "linea", archivo: README, cita: "de 6 páginas", muestra: "6" },
  {
    id: "pctPeriodo",
    tipo: "linea",
    archivo: README,
    cita: "where 98.1 % of the incidents were opened",
    muestra: "98.1",
  },
  { id: "pctSlaMinimo", tipo: "linea", archivo: README, cita: "It collapsed to 5.5 % in the week", muestra: "5.5" },
  { id: "picoBacklog", tipo: "linea", archivo: README, cita: "1,901 open incidents on 16 March", muestra: "1,901" },
  { id: "mediaHoras", tipo: "linea", archivo: README, cita: "but the mean is 92.7 hours", muestra: "92.7" },
  {
    id: "pctNoTrabajo",
    tipo: "linea",
    archivo: README,
    cita: "62.2 % of the time to resolution is not work",
    muestra: "62.2",
  },
  { id: "pctCola", tipo: "linea", archivo: README, cita: "26.5 % in queue", muestra: "26.5" },
  { id: "pctEspera", tipo: "linea", archivo: README, cita: "35.7 % waiting", muestra: "35.7" },
  {
    id: "pctTraspasos",
    tipo: "linea",
    archivo: README,
    cita: "One group receives 24.9 % of all transfers",
    muestra: "24.9",
  },
  { id: "traspasos", tipo: "linea", archivo: README, cita: "(16,817 group-to-group handoffs)", muestra: "16,817" },
  { id: "incidentes", tipo: "linea", archivo: README, cita: "events of 24,918", muestra: "24,918" },
  { id: "adrs", tipo: "linea", archivo: README, cita: "15 architecture decision records", muestra: "15" },
  { id: "capasGate", tipo: "conteo", archivo: GATE, patron: PATRON_CAPA_OK.source },
  {
    id: "p90Horas",
    tipo: "json",
    archivo: DATOS,
    ruta: ["periodos", "representativo", "tarjetas", "p90Horas"],
    redondeo: "abajo",
  },
  { id: "lotes", tipo: "json", archivo: DATOS, ruta: ["calidad", "ultimoLote", "lotesPublicados"] },
  { id: "reglasAvisa", tipo: "json", archivo: DATOS, ruta: ["calidad", "ultimoLote", "reglasAvisa"] },
  { id: "lotesFrenados", tipo: "suma", archivo: DATOS, ruta: ["calidad", "reglas"], campo: "lotesFrena" },
];

// Las cifras de tipo línea se escriben en palabras en el README; la muestra se traduce con este mapa.
const NUMEROS_EN_PALABRAS = { seven: 7, "one row per incident and one per event": 2 };

/**
 * Lee un archivo de P1 tal como está en COMMIT_P1, sin depender de la rama abierta en el clon.
 * @param {string} rutaP1 - la carpeta del clon de P1.
 * @param {string} archivo - la ruta del archivo dentro de P1, con "/".
 * @returns {string} el contenido, con fin de línea LF.
 * @throws {Error} si git no encuentra el commit o el archivo.
 */
function leerDeP1(rutaP1, archivo) {
  const salida = spawnSync("git", ["-C", rutaP1, "show", `${COMMIT_P1}:${archivo}`], { encoding: "utf8" });
  if (salida.error || salida.status !== 0) {
    throw new Error(`No se pudo leer ${archivo} de P1 en ${COMMIT_P1}: ${salida.stderr || salida.error?.message}`);
  }
  return salida.stdout.replace(/\r\n/g, "\n");
}

/**
 * Convierte la muestra de una cita al número que dice.
 * @param {string} muestra - la parte de la cita con el número, en cifras o en palabras.
 * @returns {number} el número.
 * @throws {Error} si la muestra no es un número ni está en NUMEROS_EN_PALABRAS.
 */
export function numeroDeMuestra(muestra) {
  if (muestra in NUMEROS_EN_PALABRAS) {
    return NUMEROS_EN_PALABRAS[muestra];
  }
  const numero = Number(muestra.replaceAll(",", ""));
  if (Number.isNaN(numero)) {
    throw new Error(`Muestra inválida en la cita: ${muestra}`);
  }
  return numero;
}

/**
 * Recorre un objeto por una lista de claves.
 * @param {object} objeto - el objeto de partida.
 * @param {string[]} ruta - las claves en orden.
 * @returns {unknown} el valor al final de la ruta.
 * @throws {Error} si una clave no existe.
 */
function leerRuta(objeto, ruta) {
  return ruta.reduce((actual, clave) => {
    if (actual === null || typeof actual !== "object" || !(clave in actual)) {
      throw new Error(`Ruta inválida en ${DATOS}: ${ruta.join(".")}`);
    }
    return actual[clave];
  }, objeto);
}

/**
 * Arma la evidencia y el valor de una cifra a partir de los archivos de P1.
 * @param {object} definicion - una entrada de CIFRAS.
 * @param {Record<string, string>} archivos - el texto de cada archivo de P1, por su ruta.
 * @returns {{ valor: number, evidencia: object }} la cifra con su evidencia.
 * @throws {Error} si la cita ya no está en P1 o el tipo no se reconoce.
 */
function armarCifra(definicion, archivos) {
  const texto = archivos[definicion.archivo];
  if (definicion.tipo === "linea") {
    const lineas = texto.split("\n");
    const indice = lineas.findIndex((linea) => linea.includes(definicion.cita));
    if (indice < 0) {
      throw new Error(`Cita inválida en ${definicion.archivo}: «${definicion.cita}» ya no está en P1`);
    }
    const { archivo, cita, muestra } = definicion;
    return { valor: numeroDeMuestra(muestra), evidencia: { archivo, linea: indice + 1, cita, muestra } };
  }
  if (definicion.tipo === "conteo") {
    const conteo = texto.match(new RegExp(definicion.patron, "gm"))?.length ?? 0;
    return { valor: conteo, evidencia: { archivo: definicion.archivo, patron: definicion.patron, conteo } };
  }
  const datos = JSON.parse(texto);
  if (definicion.tipo === "json") {
    const crudo = leerRuta(datos, definicion.ruta);
    const valor = definicion.redondeo === "abajo" ? Math.floor(crudo) : crudo;
    return { valor, evidencia: { archivo: definicion.archivo, ruta: definicion.ruta.join("."), crudo } };
  }
  if (definicion.tipo === "suma") {
    const sumandos = leerRuta(datos, definicion.ruta).map((fila) => fila[definicion.campo]);
    const valor = sumandos.reduce((total, sumando) => total + sumando, 0);
    return {
      valor,
      evidencia: { archivo: definicion.archivo, ruta: `${definicion.ruta.join(".")}[].${definicion.campo}`, sumandos },
    };
  }
  throw new Error(`Tipo de cifra inválido en CIFRAS: ${definicion.tipo}`);
}

/**
 * Arma el contenido de p1.json: el origen, las cifras con su evidencia y las series de los gráficos.
 * @param {Record<string, string>} archivos - el texto de cada archivo de P1, por su ruta.
 * @returns {string} el JSON con dos espacios de sangría y salto de línea final.
 */
export function generarDatos(archivos) {
  const cifras = Object.fromEntries(CIFRAS.map((definicion) => [definicion.id, armarCifra(definicion, archivos)]));
  const datos = JSON.parse(archivos[DATOS]);
  const series = {
    abiertosPorMes: datos.porMes.map(({ mes, abiertos }) => ({ mes, abiertos })),
    reglas: datos.calidad.reglas.map(({ regla, resultado }) => ({ codigo: regla, avisa: resultado === "AVISA" })),
    capasGate: [...archivos[GATE].matchAll(PATRON_CAPA)].map(([, nombre, veredicto]) => ({ nombre, veredicto })),
  };
  const contenido = { origen: { repo: REPO_P1, commit: COMMIT_P1, archivoSeries: DATOS }, cifras, series };
  return `${JSON.stringify(contenido, null, 2)}\n`;
}

/**
 * Lee los archivos de P1 y escribe p1.json, o con la comprobación solo compara.
 * @param {boolean} esComprobacion - true para comparar sin escribir.
 * @returns {boolean} true si p1.json quedó o ya estaba al día.
 * @throws {Error} si el clon de P1 no existe o una cita ya no está.
 */
export function sincronizarDatosP1(esComprobacion) {
  const rutaP1 = path.resolve(RAIZ, process.env.GATE_P1_RUTA ?? RUTA_P1_POR_DEFECTO);
  if (!existsSync(rutaP1)) {
    throw new Error(`no existe el clon de P1 en ${rutaP1}`);
  }
  const archivos = Object.fromEntries([README, GATE, DATOS].map((archivo) => [archivo, leerDeP1(rutaP1, archivo)]));
  const esperado = generarDatos(archivos);
  if (!esComprobacion) {
    writeFileSync(RUTA_DATOS_P1, esperado, "utf8");
    return true;
  }
  return readFileSync(RUTA_DATOS_P1, "utf8").replace(/\r\n/g, "\n") === esperado;
}

function main() {
  if (existsSync(ARCHIVO_ENTORNO)) {
    process.loadEnvFile(ARCHIVO_ENTORNO);
  }
  const esComprobacion = process.argv.includes(ARGUMENTO_COMPROBAR);
  try {
    if (!sincronizarDatosP1(esComprobacion)) {
      console.error("p1.json no coincide con P1: correr npm run datos-p1");
      process.exitCode = 1;
      return;
    }
    console.log(esComprobacion ? "p1.json coincide con P1" : "Generado src/datos/p1.json");
  } catch (error) {
    console.error(`No se pudo generar p1.json: ${error.message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  main();
}
