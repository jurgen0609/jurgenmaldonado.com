// Propósito : arma la vista de los artículos (ADR 0012): las rutas de cada artículo y de su índice en los dos
//             idiomas, los pares por slug en el orden declarado, el tiempo de lectura, el anterior y el siguiente, y la
//             paridad estructural entre el inglés y el español de un mismo artículo.
// Entradas  : las entradas de la colección articulos, como las entrega Astro (id «<slug>/<idioma>», data y body), o el
//             texto de dos archivos Markdown en las pruebas; la persona de src/i18n/persona.mjs, para author.
// Salidas   : las constantes RUTAS_INDICE_ARTICULOS y CAMPOS_COMUNES_ARTICULO, y las funciones rutasDeArticulo,
//             textosDeArticulos, formatearFecha, partirIdArticulo, minutosDeLectura, armarArticulos, vecinosDe,
//             prosaDe, estructuraDe, problemasDeParidad y datosEstructurados. Los textos de interfaz de los artículos
//             viven acá.

import { referenciaPersona } from "./persona.mjs";
import { IDIOMAS } from "./textos.mjs";

// La carpeta se traduce y el slug no: un artículo tiene un solo nombre en los dos idiomas (ADR 0012).
const CARPETAS_ARTICULOS = { en: "/en/writing/", es: "/articulos/" };
/** @type {Record<string, string>} */
export const RUTAS_INDICE_ARTICULOS = { ...CARPETAS_ARTICULOS };
// El frontmatter que no cambia con el idioma: el par tiene que declararlo igual.
export const CAMPOS_COMUNES_ARTICULO = ["fecha", "orden", "capacidad", "proyecto", "adrs", "codigo"];
// Ritmo de lectura de prosa técnica en inglés; el español usa el mismo para que el par diga lo mismo.
const PALABRAS_POR_MINUTO = 220;
const PATRON_ID = /^([a-z0-9-]+)\/(en|es)$/;
const PATRON_TITULO = /^(#{1,6})\s/;
const PATRON_CERCO = /^```(\S*)\s*(.*)$/;
const PATRON_MARCADOR = /\{(\w+)\}/g;
const PATRON_ENLACE_EXTERNO = /\]\((https?:\/\/[^)\s]+)\)/g;
const PATRON_CODIGO_EN_LINEA = /`[^`]*`/g;
const PATRON_PALABRA = /[\p{L}\p{N}]+/gu;

/**
 * Devuelve la ruta de un artículo en cada idioma.
 * @param {string} slug - el slug del artículo, la carpeta de sus dos archivos.
 * @returns {Record<string, string>} la ruta por idioma.
 */
export function rutasDeArticulo(slug) {
  return Object.fromEntries(IDIOMAS.map((codigo) => [codigo, `${CARPETAS_ARTICULOS[codigo]}${slug}/`]));
}

/**
 * Parte el id de una entrada de la colección en su slug y su idioma.
 * @param {string} id - el id que da el loader, «<slug>/<idioma>».
 * @returns {{ slug: string, idioma: string }} el slug y el idioma.
 * @throws {Error} si el id no tiene esa forma: el archivo no se llama en.md o es.md.
 */
export function partirIdArticulo(id) {
  const coincidencia = PATRON_ID.exec(id);
  if (!coincidencia) {
    throw new Error(`Artículo inválido: ${id}; cada artículo es una carpeta con en.md y es.md`);
  }
  return { slug: coincidencia[1], idioma: coincidencia[2] };
}

/**
 * Separa un cuerpo Markdown en su prosa y sus bloques de código.
 * @param {string} cuerpo - el Markdown sin frontmatter.
 * @returns {{ prosa: string[], titulos: number[], bloques: { lenguaje: string, meta: string, codigo: string }[] }}
 *   las líneas de prosa, el nivel de cada título y cada bloque con su contenido.
 * @throws {Error} si un bloque de código no se cierra.
 */
function separarCuerpo(cuerpo) {
  const prosa = [];
  const titulos = [];
  const bloques = [];
  let abierto = null;
  for (const linea of cuerpo.replace(/\r\n/g, "\n").split("\n")) {
    const cerco = PATRON_CERCO.exec(linea);
    if (abierto) {
      if (cerco && cerco[1] === "" && cerco[2] === "") {
        bloques.push({ ...abierto, codigo: abierto.lineas.join("\n") });
        abierto = null;
      } else {
        abierto.lineas.push(linea);
      }
    } else if (cerco) {
      abierto = { lenguaje: cerco[1], meta: cerco[2], lineas: [] };
    } else {
      prosa.push(linea);
      const titulo = PATRON_TITULO.exec(linea);
      if (titulo) {
        titulos.push(titulo[1].length);
      }
    }
  }
  if (abierto) {
    throw new Error(`Bloque de código sin cerrar: \`\`\`${abierto.lenguaje} ${abierto.meta}`);
  }
  return { prosa, titulos, bloques: bloques.map(({ lenguaje, meta, codigo }) => ({ lenguaje, meta, codigo })) };
}

/**
 * Calcula los minutos de lectura de un artículo: las palabras de la prosa, sin los bloques de código.
 * @param {string} cuerpo - el Markdown sin frontmatter.
 * @returns {number} los minutos, redondeados hacia arriba y 1 como mínimo.
 */
export function minutosDeLectura(cuerpo) {
  const palabras = separarCuerpo(cuerpo).prosa.join(" ").match(PATRON_PALABRA)?.length;
  return Math.max(1, Math.ceil((palabras ?? 0) / PALABRAS_POR_MINUTO));
}

/**
 * Devuelve la prosa de un cuerpo Markdown: sin los bloques de código ni el código en línea.
 * @param {string} cuerpo - el Markdown sin frontmatter.
 * @returns {string} la prosa, con sus enlaces.
 */
export function prosaDe(cuerpo) {
  return separarCuerpo(cuerpo).prosa.join("\n").replace(PATRON_CODIGO_EN_LINEA, "");
}

/**
 * Reduce un cuerpo Markdown a la estructura que el par tiene que compartir: el nivel de cada título, cada bloque de
 * código con su fuente y su contenido, los marcadores de la prosa y los enlaces externos.
 * @param {string} cuerpo - el Markdown sin frontmatter.
 * @returns {{ titulos: number[], bloques: object[], marcadores: string[], enlaces: string[] }} la estructura; los
 *   marcadores y los enlaces, ordenados, porque la traducción puede cambiar el orden de la frase.
 */
export function estructuraDe(cuerpo) {
  const { titulos, bloques } = separarCuerpo(cuerpo);
  const texto = prosaDe(cuerpo);
  return {
    titulos,
    bloques,
    marcadores: [...texto.matchAll(PATRON_MARCADOR)].map((coincidencia) => coincidencia[1]).sort(),
    enlaces: [...texto.matchAll(PATRON_ENLACE_EXTERNO)].map((coincidencia) => coincidencia[1]).sort(),
  };
}

/**
 * Compara el inglés y el español de un artículo: el frontmatter común y la estructura del cuerpo.
 * @param {{ data: Record<string, unknown>, body: string }} en - el artículo en inglés.
 * @param {{ data: Record<string, unknown>, body: string }} es - el mismo artículo en español.
 * @returns {string[]} un mensaje por diferencia; vacío si el par es paralelo.
 */
export function problemasDeParidad(en, es) {
  const problemas = [];
  for (const campo of CAMPOS_COMUNES_ARTICULO) {
    if (JSON.stringify(en.data[campo]) !== JSON.stringify(es.data[campo])) {
      problemas.push(`el campo ${campo} difiere entre idiomas`);
    }
  }
  const estructuraEn = estructuraDe(en.body);
  const estructuraEs = estructuraDe(es.body);
  for (const parte of ["titulos", "bloques", "marcadores", "enlaces"]) {
    if (JSON.stringify(estructuraEn[parte]) !== JSON.stringify(estructuraEs[parte])) {
      problemas.push(`los ${parte} difieren entre idiomas`);
    }
  }
  return problemas;
}

/**
 * Junta las entradas de la colección en artículos de un idioma, en el orden declarado, y exige que cada slug tenga
 * sus dos idiomas y que ningún orden se repita.
 * @param {{ id: string, data: { orden: number }, body?: string }[]} entradas - las entradas de la colección.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns {{ slug: string, entrada: object, rutas: Record<string, string>, minutos: number }[]} los artículos del
 *   idioma, cada uno con sus rutas y sus minutos de lectura.
 * @throws {Error} si el idioma no está en IDIOMAS, si a un slug le falta un idioma o si dos artículos comparten orden.
 */
export function armarArticulos(entradas, idioma) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en armarArticulos: ${idioma}`);
  }
  const porSlug = new Map();
  for (const entrada of entradas) {
    const { slug, idioma: codigo } = partirIdArticulo(entrada.id);
    porSlug.set(slug, { ...porSlug.get(slug), [codigo]: entrada });
  }
  const articulos = [...porSlug].map(([slug, idiomas]) => {
    const faltan = IDIOMAS.filter((codigo) => !idiomas[codigo]);
    if (faltan.length > 0) {
      throw new Error(`Artículo inválido: a ${slug} le falta ${faltan.join(" y ")}.md`);
    }
    const entrada = idiomas[idioma];
    return { slug, entrada, rutas: rutasDeArticulo(slug), minutos: minutosDeLectura(entrada.body ?? "") };
  });
  const ordenes = articulos.map((articulo) => articulo.entrada.data.orden);
  if (new Set(ordenes).size !== ordenes.length) {
    throw new Error(`Orden inválido en la colección articulos: dos artículos comparten orden (${ordenes.join(", ")})`);
  }
  return articulos.sort((uno, otro) => uno.entrada.data.orden - otro.entrada.data.orden);
}

/**
 * Devuelve el artículo anterior y el siguiente de uno, en el orden de la lista.
 * @template T
 * @param {(T & { slug: string })[]} articulos - los artículos en orden.
 * @param {string} slug - el slug del artículo.
 * @returns {{ anterior: T | null, siguiente: T | null }} sus vecinos; null en los extremos.
 * @throws {Error} si el slug no está en la lista.
 */
export function vecinosDe(articulos, slug) {
  const posicion = articulos.findIndex((articulo) => articulo.slug === slug);
  if (posicion < 0) {
    throw new Error(`Artículo inválido en vecinosDe: ${slug}`);
  }
  return { anterior: articulos[posicion - 1] ?? null, siguiente: articulos[posicion + 1] ?? null };
}

// Los textos de interfaz de los artículos; {n} es la cantidad de minutos y {capacidad}, su nombre.
const TEXTOS_ARTICULOS = {
  en: {
    tituloIndice: "Writing",
    tituloPaginaIndice: "Writing: Jurgen Maldonado",
    descripcionIndice:
      "Decisions from my data projects, one per article: what I chose, what I ruled out and how it is proven, with the code that backs each claim.",
    introduccionIndice:
      "Each article takes one decision from a project of mine, the alternative I ruled out and how it is proven. Every figure comes from the project's repository, and every code fragment is the code at a fixed commit.",
    minutos: "{n} min read",
    proyecto: "From the project",
    paraSeguir: "Read the code",
    adrs: "Decision records",
    codigo: "Code",
    bloqueCaso: "The {capacidad} block in the case study",
    anterior: "Previous",
    siguiente: "Next",
    todos: "All articles",
    navegacion: "More articles",
  },
  es: {
    tituloIndice: "Artículos",
    tituloPaginaIndice: "Artículos: Jurgen Maldonado",
    descripcionIndice:
      "Decisiones de mis proyectos de datos, una por artículo: qué elegí, qué descarté y cómo se prueba, con el código que respalda cada afirmación.",
    introduccionIndice:
      "Cada artículo toma una decisión de un proyecto mío, la alternativa que descarté y cómo se prueba. Cada cifra sale del repositorio del proyecto y cada fragmento de código es el código en un commit fijo.",
    minutos: "{n} min de lectura",
    proyecto: "Del proyecto",
    paraSeguir: "Para seguir",
    adrs: "Registros de decisión",
    codigo: "Código",
    bloqueCaso: "El bloque {capacidad} en el caso",
    anterior: "Anterior",
    siguiente: "Siguiente",
    todos: "Todos los artículos",
    navegacion: "Más artículos",
  },
};
const LOCALES_FECHA = { en: "en-US", es: "es-ES" };

/**
 * Arma los datos estructurados de un artículo (schema.org Article), listos para un script application/ld+json.
 * @param {{ titulo: string, entradilla: string, fecha: string, idioma: string, url: string, sitio: string }} articulo -
 *   los textos ya rellenados, la fecha AAAA-MM-DD, el idioma y las URL absolutas del artículo y del sitio.
 * @returns {string} el JSON, con «<» escapado para que el texto no pueda cerrar el script.
 */
export function datosEstructurados({ titulo, entradilla, fecha, idioma, url, sitio }) {
  const datos = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: titulo,
    description: entradilla,
    datePublished: fecha,
    inLanguage: idioma,
    mainEntityOfPage: url,
    author: referenciaPersona(sitio),
  };
  return JSON.stringify(datos).replaceAll("<", "\\u003c");
}

/**
 * Devuelve los textos de interfaz de los artículos en un idioma.
 * @param {string} idioma - en o es.
 * @returns {typeof TEXTOS_ARTICULOS.en} los textos.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function textosDeArticulos(idioma) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en textosDeArticulos: ${idioma}`);
  }
  return TEXTOS_ARTICULOS[/** @type {"en" | "es"} */ (idioma)];
}

/**
 * Escribe la fecha de un artículo con el formato largo del idioma.
 * @param {string} fecha - la fecha AAAA-MM-DD del frontmatter.
 * @param {string} idioma - en o es.
 * @returns {string} la fecha, como «December 6, 2026» o «6 de diciembre de 2026».
 * @throws {Error} si el idioma no tiene formato de fecha.
 */
export function formatearFecha(fecha, idioma) {
  const locale = LOCALES_FECHA[/** @type {"en" | "es"} */ (idioma)];
  if (!locale) {
    throw new Error(`Idioma inválido en formatearFecha: ${idioma}`);
  }
  // La fecha del frontmatter es un día, sin hora: se lee y se escribe en UTC para que la zona no la mueva.
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${fecha}T00:00:00Z`));
}
