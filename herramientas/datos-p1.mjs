// Propósito : genera src/datos/p1.json con las cifras y series de P1 que publican el inicio, el caso y los artículos,
//             cada cifra con la evidencia que la prueba en el repo público de P1, en un commit fijo; con --comprobar solo
//             compara. En los dos modos exige que cada fragmento de código de un artículo sea igual a sus líneas en P1.
// Entradas  : el clon del repo público de P1 en GATE_P1_RUTA (en .env) o en ../p01-publico, leído con git show en
//             COMMIT_P1: el README, la spec, los ADR y su índice, docs/cifras.md, docs/qa/series.json,
//             docs/qa/gate.md, el workflow del CI y los archivos que nombra cada fragmento;
//             src/content/articulos/<slug>/{en,es}.md, con sus bloques fuente="ruta#Lx-Ly".
// Salidas   : src/datos/p1.json, o con --comprobar un mensaje y código 1 si el archivo no coincide con P1; un mensaje
//             por fragmento que no coincide, y código 1.
// Ejecución : npm run datos-p1 (escribe) o npm run datos-p1:comprobar (solo lee); se puede repetir.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { estructuraDe } from "../src/i18n/articulos.mjs";
import { leerFuente } from "../src/markdown/resaltado.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVO_ENTORNO = path.join(RAIZ, ".env");
export const RUTA_DATOS_P1 = path.join(RAIZ, "src", "datos", "p1.json");
const RUTA_P1_POR_DEFECTO = path.join("..", "p01-publico");
const CARPETA_ARTICULOS = path.join(RAIZ, "src", "content", "articulos");
const IDIOMAS_ARTICULO = ["en", "es"];
const ARGUMENTO_COMPROBAR = "--comprobar";
export const REPO_P1 = "https://github.com/jurgen0609/itsm-analytics-e2e";
export const COMMIT_P1 = "8c3e3297b002e20a8f69c71b7149085094a44e5d";
const README = "README.md";
const GATE = "docs/qa/gate.md";
const DATOS = "docs/qa/series.json";
const RESUMEN = "docs/cifras.md";
const SPEC = "docs/spec.md";
const CI = ".github/workflows/ci.yml";
const INDICE_ADR = "docs/adr/README.md";
const ADR_INCREMENTAL = "docs/adr/0002-incremental-marca-refresco-barrido.md";
const ADR_REGLAS = "docs/adr/0010-reglas-sobre-estado-candidato.md";
const ADR_GOLD = "docs/adr/0011-gold-en-la-transaccion-de-publicacion.md";
const ADR_CUADRE = "docs/adr/0014-cuadre-del-modelo-con-evidencia-y-huella.md";
// Los documentos de P1 en español escriben 141.712 y 16,08: la muestra se lee con ese formato.
const FORMATO_ES = "es";
// Una fila del informe del gate en verde: «| capa | OK | ...».
const PATRON_CAPA_OK = /^\| [a-z_]+ \| OK \|/gm;
// Cualquier fila de capa del informe, con su nombre y su resultado.
const PATRON_CAPA = /^\| ([a-z_]+) \| ([A-Z]+) \|/gm;
// Una fila del índice de los ADR: «| [0001](0001-python-para-la-ingesta.md) | ...».
const PATRON_ADR = /^\| \[\d{4}\]\(/gm;
// Un job del workflow del CI: cada uno declara su máquina con runs-on, a cuatro espacios.
const PATRON_JOB_CI = /^ {4}runs-on: /gm;

// La cita es el texto de P1 que prueba la cifra; la muestra, la parte de la cita que dice el número.
const CIFRAS = [
  {
    id: "pctSla",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Incidentes resueltos que cumplieron el SLA | 66.2 %",
    muestra: "66.2",
  },
  {
    id: "medianaHoras",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Mediana de horas hasta la resolución | 6.7 |",
    muestra: "6.7",
  },
  { id: "eventos", tipo: "linea", archivo: RESUMEN, cita: "| Eventos de la fuente | 141,712 |", muestra: "141,712" },
  { id: "reglas", tipo: "linea", archivo: RESUMEN, cita: "| Reglas de calidad declaradas | 16 |", muestra: "16" },
  { id: "cuarentena", tipo: "linea", archivo: RESUMEN, cita: "| Eventos en cuarentena | 10 |", muestra: "10" },
  {
    id: "cifrasControl",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Cifras de control que deben cuadrar para publicar | 9 |",
    muestra: "9",
  },
  {
    id: "dimensiones",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Dimensiones del modelo en estrella | 7 |",
    muestra: "7",
  },
  {
    id: "hechos",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Tablas de hechos, una con una fila por incidente y otra por evento | 2 |",
    muestra: "2",
  },
  { id: "paginas", tipo: "linea", archivo: README, cita: "de 6 páginas", muestra: "6" },
  {
    id: "pctPeriodo",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Incidentes abiertos en el periodo, sobre el total | 98.1 %",
    muestra: "98.1",
  },
  {
    id: "pctSlaMinimo",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Semana de menor cumplimiento, del 7 al 13 de marzo | 5.5 % |",
    muestra: "5.5",
  },
  {
    id: "picoBacklog",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Máximo de incidentes abiertos, el 16 de marzo | 1,901 |",
    muestra: "1,901",
  },
  {
    id: "mediaHoras",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Promedio de horas hasta la resolución | 92.7 |",
    muestra: "92.7",
  },
  {
    id: "pctNoTrabajo",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Tiempo hasta la resolución que no es trabajo, en cola o en espera | 62.2 % |",
    muestra: "62.2",
  },
  {
    id: "pctCola",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Tiempo hasta la resolución en cola | 26.5 % |",
    muestra: "26.5",
  },
  {
    id: "pctEspera",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Tiempo hasta la resolución en espera | 35.7 % |",
    muestra: "35.7",
  },
  {
    id: "pctSlaMayo",
    tipo: "linea",
    archivo: README,
    cita: "en mayo llegó a 78.1 %",
    muestra: "78.1",
  },
  {
    id: "backlogCierre",
    tipo: "linea",
    archivo: README,
    cita: "a 1,246 el 31 de mayo",
    muestra: "1,246",
  },
  {
    id: "pctSlaSinCambio",
    tipo: "linea",
    archivo: README,
    cita: "80.0 % sin cambios de grupo",
    muestra: "80.0",
  },
  {
    id: "pctSlaConCambio",
    tipo: "linea",
    archivo: README,
    cita: "48.8 % con al menos uno",
    muestra: "48.8",
  },
  {
    id: "pctConCambio",
    tipo: "linea",
    archivo: README,
    cita: "El 44.1 % de los incidentes",
    muestra: "44.1",
  },
  {
    id: "pctEsperaUsuario",
    tipo: "linea",
    archivo: README,
    cita: "El 94.3 % de la",
    muestra: "94.3",
  },
  {
    id: "incidentes",
    tipo: "linea",
    archivo: RESUMEN,
    cita: "| Incidentes de la fuente | 24,918 |",
    muestra: "24,918",
  },
  { id: "adrs", tipo: "conteo", archivo: INDICE_ADR, patron: PATRON_ADR.source },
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
  // Artículo «RAW por hash» (S2c).
  {
    id: "columnasContrato",
    tipo: "linea",
    archivo: ADR_INCREMENTAL,
    cita: "sha256 del arreglo JSON de las 36 columnas",
    muestra: "36",
  },
  { id: "duplicadosClave", tipo: "linea", archivo: ADR_INCREMENTAL, cita: "(GR01, 5 casos)", muestra: "5" },
  {
    id: "hashesDistintos",
    tipo: "linea",
    archivo: ADR_INCREMENTAL,
    cita: "141.712 hashes distintos",
    muestra: "141.712",
    formato: FORMATO_ES,
  },
  { id: "filasReproceso", tipo: "linea", archivo: ADR_INCREMENTAL, cita: "0 filas nuevas", muestra: "0" },
  { id: "solapeMinutos", tipo: "linea", archivo: ADR_INCREMENTAL, cita: "`solape_minutos` (60)", muestra: "60" },
  {
    id: "refrescoHoras",
    tipo: "linea",
    archivo: ADR_INCREMENTAL,
    cita: "`refresco_horas_sin_eventos` (24)",
    muestra: "24",
  },
  {
    id: "refrescoTope",
    tipo: "linea",
    archivo: ADR_INCREMENTAL,
    cita: "`refresco_tope_incidentes` (1.000)",
    muestra: "1.000",
    formato: FORMATO_ES,
  },
  { id: "barridoLotes", tipo: "linea", archivo: ADR_INCREMENTAL, cita: "`barrido_cada_lotes` (7)", muestra: "7" },
  { id: "barridoDias", tipo: "linea", archivo: ADR_INCREMENTAL, cita: "`barrido_dias` (7)", muestra: "7" },
  // Artículo «reglas como datos».
  { id: "umbralFreno", tipo: "linea", archivo: SPEC, cita: "FRENA sobre 10 en un lote (E6)", muestra: "10" },
  {
    id: "lotesFrenadosCalibracion",
    tipo: "linea",
    archivo: SPEC,
    cita: "un solo evento sobrante frenaba 6 lotes",
    muestra: "6",
  },
  { id: "duplicadosEntreLotes", tipo: "linea", archivo: ADR_REGLAS, cita: "4 de los 5", muestra: "4" },
  { id: "viajesPorLote", tipo: "linea", archivo: ADR_REGLAS, cita: "14 viajes por lote", muestra: "14" },
  // Artículo «cifras de control». El 66,2 % del inicio (pctSla) es K1 sobre los incidentes resueltos de marzo a
  // mayo de 2016 (resueltosPeriodo y enSlaPeriodo); el 63,4 % de la spec es K1 sobre los resueltos de todo el log
  // (enSlaResueltosLog sobre incidentesResueltosLog), que la spec imprime junto a los 15.803 de todos los incidentes.
  {
    id: "eventosTransicion",
    tipo: "linea",
    archivo: SPEC,
    cita: "| Eventos en `hecho_transicion` | 141.702 |",
    muestra: "141.702",
    formato: FORMATO_ES,
  },
  {
    id: "incidentesResueltosLog",
    tipo: "linea",
    archivo: SPEC,
    cita: "| Incidentes con fecha de resolución | 24.905 |",
    muestra: "24.905",
    formato: FORMATO_ES,
  },
  {
    id: "incidentesEnSlaLog",
    tipo: "linea",
    archivo: SPEC,
    cita: "| Incidentes con `made_sla=true` | 15.803 (63,4 %) |",
    muestra: "15.803",
    formato: FORMATO_ES,
  },
  { id: "pctSlaControl", tipo: "linea", archivo: SPEC, cita: "15.803 (63,4 %)", muestra: "63,4", formato: FORMATO_ES },
  {
    id: "medianaHorasLog",
    tipo: "linea",
    archivo: SPEC,
    cita: "| Mediana de horas a resolución | 16,08 |",
    muestra: "16,08",
    formato: FORMATO_ES,
  },
  {
    id: "mediaHorasLog",
    tipo: "linea",
    archivo: SPEC,
    cita: "| Promedio de horas a resolución | 167,28 |",
    muestra: "167,28",
    formato: FORMATO_ES,
  },
  {
    id: "enSlaResueltosLog",
    tipo: "linea",
    archivo: ADR_CUADRE,
    cita: "K1 mide sobre los resueltos: 15.790 / 24.905",
    muestra: "15.790",
    formato: FORMATO_ES,
  },
  { id: "cifrasModelo", tipo: "linea", archivo: ADR_CUADRE, cita: "9 de 9 cifras cuadran", muestra: "9" },
  {
    id: "cuadresPorLote",
    tipo: "linea",
    archivo: ADR_GOLD,
    cita: "**Por lote, 3 cuadres entre capas**",
    muestra: "3",
  },
  { id: "cuadresUltimoLote", tipo: "linea", archivo: GATE, cita: "12 cuadres sin diferencia", muestra: "12" },
  {
    id: "resueltosPeriodo",
    tipo: "json",
    archivo: DATOS,
    ruta: ["periodos", "representativo", "tarjetas", "conResolucion"],
  },
  { id: "enSlaPeriodo", tipo: "json", archivo: DATOS, ruta: ["periodos", "representativo", "tarjetas", "enSla"] },
  // Artículo del gate (one-go-no-go-verdict).
  { id: "pruebasUnitarias", tipo: "linea", archivo: GATE, cita: "353 passed", muestra: "353" },
  { id: "pruebasIntegracion", tipo: "linea", archivo: GATE, cita: "74 passed", muestra: "74" },
  { id: "lotesSemanales", tipo: "linea", archivo: GATE, cita: "52 lotes publicados, 0 FRENA", muestra: "52" },
  { id: "jobsCi", tipo: "conteo", archivo: CI, patron: PATRON_JOB_CI.source },
];

// Cada archivo de P1 que el generador lee: el de cada cifra, más los de las series.
const LECTURAS_P1 = new Set([...CIFRAS.map(({ archivo }) => archivo), GATE, DATOS]);

/**
 * Lee un archivo de P1 tal como está en un commit fijo, sin depender de la rama abierta en el clon.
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
 * @param {string} muestra - la parte de la cita con el número.
 * @param {string} [formato] - es si la muestra usa punto de miles y coma decimal; por defecto, el del inglés.
 * @returns {number} el número.
 * @throws {Error} si la muestra no es un número.
 */
export function numeroDeMuestra(muestra, formato) {
  const normalizada =
    formato === FORMATO_ES ? muestra.replaceAll(".", "").replace(",", ".") : muestra.replaceAll(",", "");
  const numero = Number(normalizada);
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
 * Cuenta las líneas de un archivo que cumplen el patrón de una cifra.
 * @param {{ archivo: string, patron: string }} definicion - una entrada de CIFRAS de tipo conteo.
 * @param {string} texto - el contenido del archivo.
 * @returns {{ valor: number, evidencia: object }} la cifra con su evidencia.
 */
function armarConteo({ archivo, patron }, texto) {
  const conteo = [...texto.matchAll(new RegExp(patron, "gm"))].length;
  return { valor: conteo, evidencia: { archivo, patron, conteo } };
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
    const { archivo, cita, muestra, formato } = definicion;
    const evidencia = {
      archivo,
      linea: indice + 1,
      cita,
      muestra,
      ...(formato && { formato }),
    };
    return { valor: numeroDeMuestra(muestra, formato), evidencia };
  }
  if (definicion.tipo === "conteo") {
    return armarConteo(definicion, texto);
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
    capasGate: [...archivos[GATE].matchAll(PATRON_CAPA)].map(([, nombre, resultado]) => ({
      nombre,
      resultado,
    })),
  };
  const contenido = { origen: { repo: REPO_P1, commit: COMMIT_P1, archivoSeries: DATOS }, cifras, series };
  return `${JSON.stringify(contenido, null, 2)}\n`;
}

/**
 * Compara cada bloque de código de los artículos con sus líneas en P1: el mismo texto, con los finales de línea en LF.
 * @param {{ nombre: string, texto: string }[]} articulos - cada Markdown de artículo, con su ruta para los mensajes.
 * @param {(archivo: string) => string} leerArchivo - lee un archivo de P1 en el commit fijado.
 * @returns {string[]} un mensaje por bloque sin fuente, con un rango que el archivo no tiene o distinto de P1.
 */
export function problemasDeFragmentos(articulos, leerArchivo) {
  return articulos.flatMap(({ nombre, texto }) =>
    estructuraDe(texto).bloques.flatMap(({ meta, codigo }) => {
      const fuente = leerFuente(meta);
      if (!fuente) {
        return [`${nombre}: bloque sin fuente="ruta#Lx-Ly" válida (${meta || "sin atributos"})`];
      }
      const etiqueta = `${fuente.ruta}#L${fuente.desde}-L${fuente.hasta}`;
      let lineas;
      try {
        // El salto final no abre una línea más: un archivo de 47 líneas termina en la 47.
        lineas = leerArchivo(fuente.ruta).replace(/\n$/, "").split("\n");
      } catch (error) {
        return [`${nombre}: ${etiqueta} no se pudo leer de P1: ${error.message}`];
      }
      if (fuente.hasta > lineas.length) {
        return [`${nombre}: ${etiqueta} pasa del final del archivo, que tiene ${lineas.length} líneas`];
      }
      const esperado = lineas.slice(fuente.desde - 1, fuente.hasta).join("\n");
      return esperado === codigo ? [] : [`${nombre}: ${etiqueta} no es igual a P1 en ${COMMIT_P1.slice(0, 7)}`];
    }),
  );
}

/**
 * Lee cada Markdown de artículo del sitio.
 * @returns {{ nombre: string, texto: string }[]} los artículos, con su ruta relativa a src/content/articulos.
 */
function leerArticulos() {
  if (!existsSync(CARPETA_ARTICULOS)) {
    return [];
  }
  return readdirSync(CARPETA_ARTICULOS, { withFileTypes: true })
    .filter((entrada) => entrada.isDirectory())
    .flatMap(({ name: slug }) =>
      IDIOMAS_ARTICULO.map((idioma) => ({
        nombre: `${slug}/${idioma}.md`,
        texto: readFileSync(path.join(CARPETA_ARTICULOS, slug, `${idioma}.md`), "utf8"),
      })),
    );
}

/**
 * Devuelve la carpeta del clon de P1.
 * @returns {string} la ruta absoluta.
 * @throws {Error} si el clon no existe.
 */
function rutaDelClonP1() {
  const rutaP1 = path.resolve(RAIZ, process.env.GATE_P1_RUTA ?? RUTA_P1_POR_DEFECTO);
  if (!existsSync(rutaP1)) {
    throw new Error(`no existe el clon de P1 en ${rutaP1}`);
  }
  return rutaP1;
}

/**
 * Lee los artículos y compara sus fragmentos con P1, con una sola lectura por archivo.
 * @returns {string[]} los problemas, vacío si todos los fragmentos coinciden.
 * @throws {Error} si el clon de P1 no existe.
 */
export function comprobarFragmentos() {
  const rutaP1 = rutaDelClonP1();
  const leidos = new Map();
  const leerArchivo = (archivo) => {
    if (!leidos.has(archivo)) {
      leidos.set(archivo, leerDeP1(rutaP1, archivo));
    }
    return leidos.get(archivo);
  };
  return problemasDeFragmentos(leerArticulos(), leerArchivo);
}

/**
 * Lee los archivos de P1 y escribe p1.json, o con la comprobación solo compara.
 * @param {boolean} esComprobacion - true para comparar sin escribir.
 * @returns {boolean} true si p1.json quedó o ya estaba al día.
 * @throws {Error} si el clon de P1 no existe o una cita ya no está.
 */
export function sincronizarDatosP1(esComprobacion) {
  const rutaP1 = rutaDelClonP1();
  const archivos = Object.fromEntries([...LECTURAS_P1].map((archivo) => [archivo, leerDeP1(rutaP1, archivo)]));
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
    const problemas = comprobarFragmentos();
    if (problemas.length > 0) {
      console.error(`Fragmentos que no coinciden con P1:\n${problemas.join("\n")}`);
      process.exitCode = 1;
      return;
    }
    console.log("Los fragmentos de los artículos coinciden con P1");
  } catch (error) {
    console.error(`No se pudo generar p1.json: ${error.message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  main();
}
