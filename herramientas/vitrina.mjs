// Propósito : genera src/datos/vitrina.json con las cifras de los reportes por área, cada una con la línea del README de
//             su reporte en bi-report-gallery que la prueba, en un commit fijo, y copia la captura de cada reporte y
//             las de sus evidencias; con --comprobar solo compara, y exige además que cada cuadre coincida con su
//             cuadre-modelo.json (ADR 0020).
// Entradas  : el clon de bi-report-gallery en GATE_VITRINA_RUTA (en .env) o en ../vitrina-reportes, leído con git show
//             en COMMIT_VITRINA: de cada reporte, reportes/<slug>/README.md y qa/cuadre-modelo.json; además,
//             docs/img/<slug>-p1.png y las CAPTURAS_DE_EVIDENCIA.
// Salidas   : src/datos/vitrina.json y las capturas de src/assets/vitrina/, o con --comprobar un mensaje por diferencia y
//             código 1.
// Ejecución : npm run vitrina (escribe) o npm run vitrina:comprobar (solo lee); se puede repetir.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVO_ENTORNO = path.join(RAIZ, ".env");
export const RUTA_DATOS_VITRINA = path.join(RAIZ, "src", "datos", "vitrina.json");
const RUTA_CLON_POR_DEFECTO = path.join("..", "vitrina-reportes");
const ARGUMENTO_COMPROBAR = "--comprobar";
export const REPO_VITRINA = "https://github.com/jurgen0609/bi-report-gallery";
export const COMMIT_VITRINA = "351d2ec652cf68650923caba6c0e1f9e9d1457ee";
// El PNG de una captura pesa más que el tope por defecto de spawnSync (1 MiB).
const TOPE_DE_LECTURA_BYTES = 32 * 1024 * 1024;
// Cada reporte con ficha y el prefijo de sus cifras.
export const REPORTES = {
  "comercial-banca": "com",
  "desercion-educacion": "des",
  "finanzas-banca": "fin",
  "operaciones-mineria": "ope",
  "retencion-salud": "ret",
};
// Las capturas que acompañan una evidencia en lugar de la portada: el nombre de la copia y su archivo en la vitrina.
export const CAPTURAS_DE_EVIDENCIA = {
  "operaciones-mineria-linaje": "reportes/operaciones-mineria/qa/prod-linaje.png",
  "operaciones-mineria-pipeline": "reportes/operaciones-mineria/qa/prod-pipeline.png",
  "retencion-salud-pipeline": "reportes/retencion-salud/qa/prod-pipeline.png",
};

// La fila es el texto que identifica la línea del README; la muestra, el número tal como está escrito en ella.
const CIFRAS = [
  { id: "comSemanaReal", unidad: "millones", fila: "| Desembolsos de la semana, vs una meta de", muestra: "348" },
  { id: "comSemanaMeta", unidad: "millones", fila: "| Desembolsos de la semana, vs una meta de", muestra: "397" },
  { id: "comSemanaPct", unidad: "porcentaje", fila: "| Desembolsos de la semana, vs una meta de", muestra: "87.5" },
  { id: "comSemanaFalta", unidad: "millones", fila: "| Lo que faltó para la meta de la semana", muestra: "49.9" },
  { id: "comLimaCentroFalta", unidad: "millones", fila: "| Zonas a las que más les faltó", muestra: "20.5" },
  { id: "comCentroFalta", unidad: "millones", fila: "| Zonas a las que más les faltó", muestra: "15.1" },
  { id: "comMesReal", unidad: "millones", fila: "| Setiembre de 2026, vs una meta de", muestra: "1,660" },
  { id: "comMesMeta", unidad: "millones", fila: "| Setiembre de 2026, vs una meta de", muestra: "1,749" },
  { id: "comMesPct", unidad: "porcentaje", fila: "| Setiembre de 2026, vs una meta de", muestra: "94.9" },
  { id: "comAprobacion", unidad: "porcentaje", fila: "| Tasa de aprobación de las solicitudes", muestra: "60.1" },
  {
    id: "comAprobacionAnterior",
    unidad: "porcentaje",
    fila: "| Tasa de aprobación de las solicitudes",
    muestra: "66.8",
  },
  { id: "comCuadreCuadran", unidad: "conteo", fila: "[37,820 de 37,820 cifras]", muestra: "37,820" },
  { id: "comCuadreTotal", unidad: "conteo", fila: "[37,820 de 37,820 cifras]", muestra: "37,820" },
  { id: "desLlamar", unidad: "conteo", fila: "| Alumnos a llamar esta semana", muestra: "133" },
  { id: "desAlumnos", unidad: "conteo", fila: "| Alumnos a llamar esta semana", muestra: "885" },
  {
    id: "desPocasUnidades",
    unidad: "conteo",
    fila: "| Alumnos de la lista con pocas unidades aprobadas",
    muestra: "124",
  },
  { id: "desEncontrados", unidad: "conteo", fila: "| Abandonos que encuentra la lista con", muestra: "126" },
  { id: "desAbandonos", unidad: "conteo", fila: "| Abandonos que encuentra la lista con", muestra: "284" },
  { id: "desRegla", unidad: "conteo", fila: "| Abandonos que encuentra la lista con", muestra: "115" },
  { id: "desCuadreCuadran", unidad: "conteo", fila: "[9,746 de 9,746 cifras]", muestra: "9,746" },
  { id: "desCuadreTotal", unidad: "conteo", fila: "[9,746 de 9,746 cifras]", muestra: "9,746" },
  {
    id: "finUtilidadReal",
    unidad: "millones",
    fila: "| Utilidad neta, enero a setiembre: real |",
    muestra: "1,238",
  },
  {
    id: "finUtilidadPlan",
    unidad: "millones",
    fila: "| Utilidad neta, enero a setiembre: plan |",
    muestra: "1,190",
  },
  { id: "finBrecha", unidad: "millones", conSigno: true, fila: "| Brecha contra el plan |", muestra: "+47.6" },
  { id: "finBrechaPct", unidad: "porcentaje", conSigno: true, fila: "| Brecha contra el plan |", muestra: "+4.0" },
  // La misma brecha, citada sin signo: la frase de la ficha ya dice «sobre el plan».
  { id: "finSobrePlan", unidad: "millones", fila: "**La historia del dato:** el banco gana", muestra: "47.6" },
  { id: "finSinTasa", unidad: "millones", fila: "**La historia del dato:** el banco gana", muestra: "79.2" },
  { id: "finForecast", unidad: "millones", fila: "| Proyección de cierre del año", muestra: "1,677" },
  { id: "finPlanAnual", unidad: "millones", fila: "| Proyección de cierre del año", muestra: "1,620" },
  { id: "finCuadreCuadran", unidad: "conteo", fila: "[3,336 de 3,336 cifras]", muestra: "3,336" },
  { id: "finCuadreTotal", unidad: "conteo", fila: "[3,336 de 3,336 cifras]", muestra: "3,336" },
  { id: "opeToneladasReal", unidad: "toneladas", fila: "| Toneladas reales al corte |", muestra: "42,450" },
  { id: "opePlanCorte", unidad: "toneladas", fila: "| Plan al corte,", muestra: "44,800" },
  { id: "opePlanTurno", unidad: "toneladas", fila: "| Plan al corte,", muestra: "76,800" },
  { id: "opeDesvio", unidad: "toneladas", conSigno: true, fila: "| Desvío vs el plan,", muestra: "−2,350" },
  { id: "opeDesvioPct", unidad: "porcentaje", conSigno: true, fila: "| Desvío vs el plan,", muestra: "−5.2" },
  // El mismo desvío citado sin signo, y lo que pierde la pala que más resta: el título ya dice «faltan».
  { id: "opeFaltan", unidad: "toneladas", fila: "| Desvío vs el plan,", muestra: "2,350" },
  { id: "opePalaDesvio", unidad: "toneladas", fila: "| Desvío vs el plan,", muestra: "1,435" },
  { id: "opeRitmo", unidad: "toneladasHora", fila: "| Ritmo requerido para cerrar en plan", muestra: "6,870" },
  { id: "opeHorasRestantes", unidad: "conteo", fila: "| Ritmo requerido para cerrar en plan", muestra: "5" },
  { id: "opeDisponibilidad", unidad: "porcentaje", fila: "| Disponibilidad física", muestra: "95.8" },
  { id: "opeUso", unidad: "porcentaje", fila: "| Disponibilidad física", muestra: "92.9" },
  { id: "opeAcciones", unidad: "conteo", fila: "| Avisos por prioridad |", muestra: "4" },
  { id: "opeCuadreCuadran", unidad: "conteo", fila: "[12,804 de 12,804 cifras]", muestra: "12,804" },
  { id: "opeCuadreTotal", unidad: "conteo", fila: "[12,804 de 12,804 cifras]", muestra: "12,804" },
  { id: "retSalidas", unidad: "conteo", fila: "| Salidas, vs 129 un año antes", muestra: "154" },
  { id: "retSalidasAntes", unidad: "conteo", fila: "| Salidas, vs 129 un año antes", muestra: "129" },
  { id: "retSalidasMas", unidad: "conteo", fila: "| Salidas, vs 129 un año antes", muestra: "25" },
  { id: "retRotacion", unidad: "porcentaje", fila: "| Rotación, vs un tope de", muestra: "17.2" },
  { id: "retTope", unidad: "porcentaje", fila: "| Rotación, vs un tope de", muestra: "15" },
  { id: "retMedicinaMas", unidad: "conteo", fila: "| Servicio donde más subieron las salidas", muestra: "15" },
  { id: "retSiguen", unidad: "conteo", fila: "| Ingresos que siguen a los 12 meses", muestra: "72" },
  { id: "retSiguenAntes", unidad: "conteo", fila: "| Ingresos que siguen a los 12 meses", muestra: "78" },
  { id: "retDias", unidad: "conteo", fila: "| Días para cubrir una plaza", muestra: "52.1" },
  { id: "retDiasEstandar", unidad: "conteo", fila: "| Días para cubrir una plaza", muestra: "45" },
  { id: "retContratos", unidad: "conteo", fila: "| Contratos que vencen en 90 días", muestra: "60" },
  { id: "retCuentas", unidad: "conteo", fila: "La seguridad por servicio se probó con", muestra: "13" },
  { id: "retCuadreCuadran", unidad: "conteo", fila: "[18,605 de 18,605 cifras]", muestra: "18,605" },
  { id: "retCuadreTotal", unidad: "conteo", fila: "[18,605 de 18,605 cifras]", muestra: "18,605" },
];

/**
 * Convierte la muestra de una cita al número que dice: coma de miles, punto decimal y signo menos U+2212.
 * @param {string} muestra - el número tal como está escrito en el README.
 * @returns {number} el número.
 * @throws {Error} si la muestra no es un número.
 */
export function numeroDeMuestra(muestra) {
  const numero = Number(muestra.replaceAll(",", "").replace("−", "-"));
  if (Number.isNaN(numero)) {
    throw new Error(`Muestra inválida en la cita: ${muestra}`);
  }
  return numero;
}

/**
 * Calcula la huella sha256 de un archivo.
 * @param {Buffer} bytes - el contenido.
 * @returns {string} la huella en hexadecimal.
 */
export function huellaDe(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

/**
 * Arma una cifra con su evidencia a partir de las líneas del README de su reporte.
 * @param {object} definicion - una entrada de CIFRAS.
 * @param {{ archivo: string, lineas: string[] }} readme - el README del reporte: su ruta en la vitrina y sus líneas.
 * @returns {object} el valor, la unidad, el signo y la evidencia (archivo, línea, cita y muestra).
 * @throws {Error} si la fila o la muestra ya no están en el README.
 */
function armarCifra({ id, unidad, conSigno, fila, muestra }, { archivo, lineas }) {
  const indice = lineas.findIndex((linea) => linea.includes(fila));
  if (indice < 0 || !lineas[indice].includes(muestra)) {
    throw new Error(`Cita inválida en ${archivo} para ${id}: «${muestra}» ya no está en la fila «${fila}»`);
  }
  const evidencia = { archivo, linea: indice + 1, cita: lineas[indice], muestra };
  return { valor: numeroDeMuestra(muestra), unidad, ...(conSigno && { conSigno }), evidencia };
}

/**
 * Arma el contenido de vitrina.json: el origen, la huella de cada captura y las cifras con su evidencia.
 * @param {(archivo: string) => string} leerTexto - lee un archivo de texto de la vitrina en el commit fijado.
 * @param {(archivo: string) => Buffer} leerBinario - lee un binario de la vitrina en el commit fijado.
 * @returns {string} el JSON con dos espacios de sangría y salto de línea final.
 */
export function generarDatos(leerTexto, leerBinario) {
  const readmes = Object.entries(REPORTES).map(([slug, prefijo]) => {
    const archivo = `reportes/${slug}/README.md`;
    return { prefijo, archivo, lineas: leerTexto(archivo).split("\n") };
  });
  const copias = [
    ...Object.keys(REPORTES).map((slug) => [slug, `docs/img/${slug}-p1.png`, `${slug}-p1.png`]),
    ...Object.entries(CAPTURAS_DE_EVIDENCIA).map(([nombre, origen]) => [nombre, origen, `${nombre}.png`]),
  ];
  const capturas = Object.fromEntries(
    copias.map(([nombre, origen, copia]) => {
      const destino = `src/assets/vitrina/${copia}`;
      return [nombre, { origen, destino, sha256: huellaDe(leerBinario(origen)) }];
    }),
  );
  const cifras = Object.fromEntries(
    CIFRAS.map((definicion) => {
      const readme = readmes.find(({ prefijo }) => definicion.id.startsWith(prefijo));
      return [definicion.id, armarCifra(definicion, readme)];
    }),
  );
  const contenido = { origen: { repo: REPO_VITRINA, commit: COMMIT_VITRINA }, capturas, cifras };
  return `${JSON.stringify(contenido, null, 2)}\n`;
}

/**
 * Compara la copia versionada consigo misma: cada valor con su muestra y su cita, y cada captura copiada con su huella.
 * No necesita el clon de la vitrina, así que corre también en el CI.
 * @param {{ capturas: object, cifras: object }} datos - el contenido de vitrina.json.
 * @param {(destino: string) => Buffer} leerCopia - lee una captura copiada, por su ruta en el sitio.
 * @returns {string[]} un mensaje por diferencia.
 */
export function problemasDeCopia(datos, leerCopia) {
  const cifras = Object.entries(datos.cifras).flatMap(([id, { valor, evidencia }]) => {
    const esCoherente = evidencia.cita.includes(evidencia.muestra) && numeroDeMuestra(evidencia.muestra) === valor;
    return esCoherente ? [] : [`${id}: el valor ${valor} no coincide con su muestra «${evidencia.muestra}»`];
  });
  const capturas = Object.values(datos.capturas).flatMap(({ destino, sha256 }) =>
    huellaDe(leerCopia(destino)) === sha256 ? [] : [`${destino}: no coincide con la captura de la vitrina`],
  );
  return [...cifras, ...capturas];
}

/**
 * Compara el cuadre que publica cada ficha con el cuadre-modelo.json de su reporte.
 * @param {{ cifras: object }} datos - el contenido de vitrina.json.
 * @param {(archivo: string) => string} leerTexto - lee un archivo de la vitrina en el commit fijado.
 * @returns {string[]} un mensaje por reporte cuyo cuadre no coincide.
 */
export function problemasDeCuadre(datos, leerTexto) {
  return Object.entries(REPORTES).flatMap(([slug, prefijo]) => {
    const archivo = `reportes/${slug}/qa/cuadre-modelo.json`;
    const { cifras } = JSON.parse(leerTexto(archivo));
    const medido = { cuadran: cifras.filter((cifra) => cifra.cuadra === true).length, total: cifras.length };
    const publicado = {
      cuadran: datos.cifras[`${prefijo}CuadreCuadran`].valor,
      total: datos.cifras[`${prefijo}CuadreTotal`].valor,
    };
    const coincide = medido.cuadran === publicado.cuadran && medido.total === publicado.total;
    return coincide
      ? []
      : [`${archivo}: ${medido.cuadran} de ${medido.total}, se publica ${publicado.cuadran} de ${publicado.total}`];
  });
}

/**
 * Arma los lectores de la vitrina en el commit fijado, sin depender de la rama abierta en el clon.
 * @returns {{ leerTexto: (archivo: string) => string, leerBinario: (archivo: string) => Buffer }} los lectores.
 * @throws {Error} si el clon no existe, o al leer, si git no encuentra el commit o el archivo.
 */
function lectoresDelClon() {
  const clon = path.resolve(RAIZ, process.env.GATE_VITRINA_RUTA ?? RUTA_CLON_POR_DEFECTO);
  if (!existsSync(clon)) {
    throw new Error(`no existe el clon de bi-report-gallery en ${clon}`);
  }
  const leerBinario = (archivo) => {
    const salida = spawnSync("git", ["-C", clon, "show", `${COMMIT_VITRINA}:${archivo}`], {
      maxBuffer: TOPE_DE_LECTURA_BYTES,
    });
    if (salida.error || salida.status !== 0) {
      const causa = salida.error?.message ?? salida.stderr.toString("utf8");
      throw new Error(`No se pudo leer ${archivo} de la vitrina en ${COMMIT_VITRINA}: ${causa}`);
    }
    return salida.stdout;
  };
  const leerTexto = (archivo) => leerBinario(archivo).toString("utf8").replace(/\r\n/g, "\n");
  return { leerTexto, leerBinario };
}

/**
 * Escribe vitrina.json y las capturas desde la vitrina, o con la comprobación solo compara.
 * @param {boolean} esComprobacion - true para comparar sin escribir.
 * @returns {string[]} los problemas, vacío si la copia quedó o ya estaba al día.
 * @throws {Error} si el clon no existe o una cita ya no está.
 */
export function sincronizarVitrina(esComprobacion) {
  const { leerTexto, leerBinario } = lectoresDelClon();
  const esperado = generarDatos(leerTexto, leerBinario);
  const datos = JSON.parse(esperado);
  if (!esComprobacion) {
    writeFileSync(RUTA_DATOS_VITRINA, esperado, "utf8");
    for (const { origen, destino } of Object.values(datos.capturas)) {
      mkdirSync(path.dirname(path.join(RAIZ, destino)), { recursive: true });
      writeFileSync(path.join(RAIZ, destino), leerBinario(origen));
    }
  }
  const esIgual = readFileSync(RUTA_DATOS_VITRINA, "utf8").replace(/\r\n/g, "\n") === esperado;
  return [
    ...(esIgual ? [] : ["vitrina.json no coincide con la vitrina: correr npm run vitrina"]),
    ...problemasDeCopia(datos, (destino) => readFileSync(path.join(RAIZ, destino))),
    ...problemasDeCuadre(datos, leerTexto),
  ];
}

function main() {
  if (existsSync(ARCHIVO_ENTORNO)) {
    process.loadEnvFile(ARCHIVO_ENTORNO);
  }
  const esComprobacion = process.argv.includes(ARGUMENTO_COMPROBAR);
  try {
    const problemas = sincronizarVitrina(esComprobacion);
    if (problemas.length > 0) {
      console.error(problemas.join("\n"));
      process.exitCode = 1;
      return;
    }
    console.log(esComprobacion ? "vitrina.json coincide con la vitrina" : "Generado src/datos/vitrina.json");
  } catch (error) {
    console.error(`No se pudo generar vitrina.json: ${error.message}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  main();
}
