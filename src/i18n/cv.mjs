// Propósito : reúne las reglas y el formato del CV público (ADR 0011): qué hace inválido a cv.json más allá de su
//             esquema, qué dato del inicio respalda, cómo se escribe un periodo en cada idioma y cuántos años de
//             experiencia da el CV.
// Entradas  : el contenido de src/content/cv.json, ya leído; la usan el esquema de la colección, las páginas y las
//             pruebas.
// Salidas   : la lista SECCIONES_DE_RESPALDO y las funciones problemasDelCv, problemasDeRespaldo, formatearMes,
//             formatearPeriodo, formatearAnios, nombreDeCertificacion, textoDeEnlace y aniosDeExperiencia.

import { LOCALES_FECHA } from "./formato.mjs";

const SEPARADOR_DE_PERIODO = " – ";
const MESES_POR_ANIO = 12;
// Las secciones del CV que respaldan un dato de About; las certificaciones no tienen textos por idioma.
export const SECCIONES_DE_RESPALDO = /** @type {const} */ (["experiencia", "docencia", "certificaciones"]);

/**
 * Convierte un mes AAAA-MM en un número que se puede comparar y restar.
 * @param {string} mes - el mes, como AAAA-MM.
 * @returns {number} los meses contados desde el año 0.
 */
function mesComoNumero(mes) {
  const [anio, numeroMes] = mes.split("-").map(Number);
  return anio * MESES_POR_ANIO + numeroMes - 1;
}

/**
 * Revisa que los dos idiomas tengan un texto por cada entrada común, y la misma cantidad de logros por empleo.
 * @param {object} cv - el contenido de cv.json.
 * @returns {string[]} un mensaje por diferencia.
 */
function problemasDeParidad(cv) {
  const problemas = [];
  for (const idioma of ["en", "es"]) {
    for (const lista of ["experiencia", "docencia"]) {
      if (cv[idioma][lista].length !== cv.comun[lista].length) {
        problemas.push(
          `CV inválido en ${idioma}.${lista}: ${cv[idioma][lista].length} entradas para ${cv.comun[lista].length} comunes`,
        );
      }
    }
  }
  if (cv.en.habilidades.length !== cv.es.habilidades.length) {
    problemas.push("CV inválido en habilidades: en y es no tienen los mismos grupos");
  }
  cv.en.experiencia.forEach((empleo, posicion) => {
    const logrosEs = cv.es.experiencia[posicion]?.logros.length;
    if (empleo.logros.length !== logrosEs) {
      problemas.push(
        `CV inválido en experiencia ${posicion + 1}: ${empleo.logros.length} logros en en y ${logrosEs} en es`,
      );
    }
  });
  return problemas;
}

/**
 * Ordena un periodo por su fin: uno abierto va primero, como en todo CV.
 * @param {{ fin: string | null }} periodo - el periodo.
 * @returns {number} el fin como número, o infinito si sigue abierto.
 */
function finComoNumero({ fin }) {
  return fin === null ? Number.POSITIVE_INFINITY : mesComoNumero(fin);
}

/**
 * Revisa que cada periodo termine después de empezar y que la lista vaya del fin más reciente al más antiguo.
 * @param {{ id: string, inicio: string, fin: string | null }[]} periodos - los empleos o la docencia.
 * @param {string} lista - el nombre de la lista, para ubicar el mensaje.
 * @returns {string[]} un mensaje por fecha fuera de orden.
 */
function problemasDeFechas(periodos, lista) {
  const problemas = periodos
    .filter((periodo) => finComoNumero(periodo) < mesComoNumero(periodo.inicio))
    .map((periodo) => `CV inválido en ${lista} ${periodo.id}: termina (${periodo.fin}) antes de empezar`);
  periodos.slice(1).forEach((periodo, indice) => {
    const anterior = periodos[indice];
    if (finComoNumero(periodo) > finComoNumero(anterior)) {
      problemas.push(`CV inválido en ${lista} ${periodo.id}: termina después de ${anterior.id} y va debajo`);
    }
  });
  return problemas;
}

/**
 * Lista lo que hace inválido al CV aunque cumpla su esquema: idiomas desparejos o fechas fuera de orden.
 * @param {object} cv - el contenido de cv.json.
 * @returns {string[]} un mensaje por problema; vacío si el CV es válido.
 */
export function problemasDelCv(cv) {
  return [
    ...problemasDeParidad(cv),
    ...problemasDeFechas(cv.comun.experiencia, "experiencia"),
    ...problemasDeFechas(cv.comun.docencia, "docencia"),
  ];
}

/**
 * Junta los textos de un valor del CV, recorriendo sus listas y objetos.
 * @param {unknown} valor - una entrada del CV o una de sus partes.
 * @returns {string[]} cada texto y cada número, como texto.
 */
function textosDe(valor) {
  if (typeof valor === "string" || typeof valor === "number") {
    return [String(valor)];
  }
  if (valor && typeof valor === "object") {
    return Object.values(valor).flatMap(textosDe);
  }
  return [];
}

/**
 * Lista los datos de About que el CV no respalda: cada dato cita una entrada del CV, la cita está en esa entrada
 * (en lo común o en el idioma del dato) y cada número del dato está en la cita.
 * @param {{ cifra: string, respaldo: { seccion: string, id: string, cita: string } }[]} datos - los datos de About.
 * @param {object} cv - el contenido de cv.json.
 * @param {"en" | "es"} idioma - el idioma de los datos.
 * @returns {string[]} un mensaje por dato sin respaldo; vacío si el CV respalda todos.
 */
export function problemasDeRespaldo(datos, cv, idioma) {
  return datos.flatMap(({ cifra, respaldo: { seccion, id, cita } }) => {
    const donde = `Dato inválido en ${idioma}, «${cifra}»`;
    const posicion = (cv.comun[seccion] ?? []).findIndex((entrada) => entrada.id === id);
    if (posicion < 0) {
      return [`${donde}: no hay ${id} en ${seccion} del CV`];
    }
    const textos = textosDe([cv.comun[seccion][posicion], cv[idioma][seccion]?.[posicion]]);
    if (!textos.some((texto) => texto.includes(cita))) {
      return [`${donde}: la cita no está en ${seccion} ${id}`];
    }
    // Se comparan números enteros, no fragmentos: el 4 de «4 analistas» no lo respalda el 2024 de una fecha.
    const numerosDeLaCita = new Set(cita.match(/\d+/g) ?? []);
    return (cifra.match(/\d+/g) ?? [])
      .filter((numero) => !numerosDeLaCita.has(numero))
      .map((numero) => `${donde}: ${numero} no está en la cita`);
  });
}

/**
 * Escribe un mes en un idioma, con el mes abreviado: Nov 2024 o nov. 2024.
 * @param {string} mes - el mes, como AAAA-MM.
 * @param {string} idioma - en o es.
 * @returns {string} el mes listo para publicar.
 * @throws {Error} si el idioma no tiene locale.
 */
export function formatearMes(mes, idioma) {
  const locale = LOCALES_FECHA[/** @type {keyof typeof LOCALES_FECHA} */ (idioma)];
  if (!locale) {
    throw new Error(`Idioma inválido en formatearMes: ${idioma}`);
  }
  const [anio, numeroMes] = mes.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, numeroMes - 1, 1));
  return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" }).format(fecha);
}

/**
 * Escribe un periodo en un idioma: Nov 2024 – Oct 2026, o con la palabra de un periodo abierto al final.
 * @param {{ inicio: string, fin: string | null }} periodo - el inicio y el fin, null si sigue abierto.
 * @param {string} idioma - en o es.
 * @param {string} vigente - la palabra de un periodo abierto en ese idioma (Present, actualidad).
 * @returns {string} el periodo listo para publicar.
 */
export function formatearPeriodo({ inicio, fin }, idioma, vigente) {
  const final = fin === null ? vigente : formatearMes(fin, idioma);
  return `${formatearMes(inicio, idioma)}${SEPARADOR_DE_PERIODO}${final}`;
}

/**
 * Escribe un periodo solo con sus años, como lo resume Sobre mí: 2024 – 2026, 2022 si empieza y termina el mismo
 * año, o 2023 – Present si sigue abierto.
 * @param {{ inicio: string, fin: string | null }} periodo - el inicio y el fin, null si sigue abierto.
 * @param {string} vigente - la palabra de un periodo abierto en el idioma de la página.
 * @returns {string} los años listos para publicar.
 */
export function formatearAnios({ inicio, fin }, vigente) {
  const [anioInicio] = inicio.split("-");
  const anioFin = fin === null ? vigente : fin.split("-")[0];
  return anioInicio === anioFin ? anioInicio : `${anioInicio}${SEPARADOR_DE_PERIODO}${anioFin}`;
}

/**
 * Escribe el nombre de una certificación: el oficial, precedido en inglés por su traducción si la tiene.
 * @param {{ nombre: string, nombreEn?: string }} certificacion - una entrada de comun.certificaciones.
 * @param {string} idioma - en o es.
 * @returns {string} el nombre listo para publicar, como Advanced Excel (Excel Avanzado).
 */
export function nombreDeCertificacion({ nombre, nombreEn }, idioma) {
  return idioma === "en" && nombreEn ? `${nombreEn} (${nombre})` : nombre;
}

/**
 * Escribe una URL como se lee en un CV impreso: sin protocolo, sin www y sin la barra final.
 * @param {string} url - la URL completa.
 * @returns {string} el texto del enlace, como linkedin.com/in/jurgenmaldonado.
 */
export function textoDeEnlace(url) {
  return url.replace(/^https?:\/\/(?:www\.)?/, "").replace(/\/$/, "");
}

/**
 * Cuenta los años completos de experiencia: desde el primer empleo que no es práctica hasta el fin del último, o
 * hasta el mes dado si un empleo sigue abierto.
 * @param {{ inicio: string, fin: string | null, esPractica?: boolean }[]} experiencia - los empleos de cv.json.
 * @param {string} mesActual - el mes de referencia para un empleo abierto, como AAAA-MM.
 * @returns {number} los años completos.
 */
export function aniosDeExperiencia(experiencia, mesActual) {
  const empleos = experiencia.filter((empleo) => !empleo.esPractica);
  const primero = Math.min(...empleos.map((empleo) => mesComoNumero(empleo.inicio)));
  const ultimo = Math.max(...empleos.map((empleo) => mesComoNumero(empleo.fin ?? mesActual)));
  // El mes de fin cuenta entero: de nov. 2024 a oct. 2026 son 24 meses.
  return Math.floor((ultimo - primero + 1) / MESES_POR_ANIO);
}
