// Propósito : declara el esquema de un reporte por área y arma lo que muestra su ficha en un idioma, con las cifras y
//             los enlaces al repo en el commit fijado, y sus datos estructurados (ADR 0020).
// Entradas  : un reporte de src/content/reportes/, como lo entrega la colección o como se lee del disco; la taxonomía de
//             src/content/capacidades.json; las cifras de src/datos/vitrina.json; los textos de src/i18n/textos.mjs.
// Salidas   : las funciones esquemaDeReporte, armarFicha y datosEstructuradosDeReporte.

import { z } from "astro/zod";

import CAPACIDADES from "../content/capacidades.json" with { type: "json" };
import DATOS_VITRINA from "../datos/vitrina.json" with { type: "json" };
import { cifraDeVitrina, formatearCifraVitrina, rellenar } from "./cifras.mjs";
import { referenciaPersona } from "./persona.mjs";
import { IDIOMAS, NIVELES, TEXTOS_FICHA } from "./textos.mjs";

// Una ficha muestra de 3 a 4 cifras, y cada evidencia lista de 3 a 4 desarrollos, como en los proyectos.
const MINIMO_CIFRAS = 3;
const MAXIMO_CIFRAS = 4;
const MINIMO_DESARROLLOS = 3;
const MAXIMO_DESARROLLOS = 4;
// La atribución enlaza su fuente pública en la mención que el texto hace de ella; sin otra, la mención es BCRPData.
const MENCION_DE_LA_FUENTE = "BCRPData";
const PATRON_ADR = /docs\/adr\/(\d{4})-/;
// Las listas que cada idioma escribe en el mismo orden y con el mismo largo que lo común.
const LISTAS_PARALELAS = ["cifras", "decisiones", "evidencias"];

const texto = z.string().min(1);
const estado = z.enum(["pasa", "frena"]);

/**
 * Arma el esquema de lo que no cambia con el idioma en un reporte.
 * @param {Function} image - el ayudante de Astro que resuelve una imagen relativa al JSON del reporte.
 * @returns el esquema.
 */
function esquemaComun(image) {
  return z
    .object({
      nivel: z.enum(Object.keys(NIVELES.es)),
      orden: z.number().int().positive(),
      reporte: z.url(),
      portada: image(),
      respuesta: z.object({ estado }).strict(),
      cifras: z
        .array(z.object({ id: texto, estado: estado.optional() }).strict())
        .min(MINIMO_CIFRAS)
        .max(MAXIMO_CIFRAS),
      cuadre: z.object({ cuadran: texto, total: texto }).strict(),
      decisiones: z.array(z.object({ adr: z.string().regex(/^\d{4}$/), archivo: texto }).strict()).min(1),
      pruebas: z.object({ cuadre: texto, gate: texto, servicio: texto, spec: texto }).strict(),
      atribucion: z.object({ fuente: z.url().optional(), mencion: texto.optional() }).strict(),
      evidencias: z
        .array(
          z
            .object({
              capacidad: z.enum(CAPACIDADES.map((capacidad) => capacidad.id)),
              adrs: z.array(texto),
              codigo: z.array(texto),
              grafico: z.enum(["captura", "cuadre"]),
            })
            .strict(),
        )
        .min(1),
    })
    .strict();
}

const textosDelReporte = z
  .object({
    tituloPagina: texto,
    descripcion: texto,
    nombre: texto,
    area: texto,
    bajada: texto,
    pregunta: texto,
    si: texto,
    respuesta: texto,
    corte: texto,
    meta: z.object({ audiencia: texto, area: texto, sector: texto }).strict(),
    demo: z
      .object({
        titulo: texto,
        texto,
        boton: texto,
        aviso: texto,
        cargando: texto,
        tituloReporte: texto,
        altCaptura: texto,
        pie: texto,
      })
      .strict(),
    // El contexto de una cifra puede ir vacío.
    cifras: z.array(z.object({ etiqueta: texto, contexto: z.string() }).strict()),
    decisiones: z.array(texto),
    verificacion: z.object({ texto }).strict(),
    atribucion: texto,
    evidencias: z.array(
      z.object({ desarrollos: z.array(texto).min(MINIMO_DESARROLLOS).max(MAXIMO_DESARROLLOS) }).strict(),
    ),
  })
  .strict();

/**
 * Arma el esquema de un reporte: lo común y los textos de los dos idiomas. Falla si falta un idioma o un campo, o si
 * una lista de un idioma no tiene el largo de la común.
 * @param {Function} image - el ayudante de Astro que resuelve una imagen relativa al JSON del reporte.
 * @returns el esquema de un reporte.
 */
export function esquemaDeReporte(image) {
  return z
    .object({ comun: esquemaComun(image), en: textosDelReporte, es: textosDelReporte })
    .strict()
    .superRefine((datos, contexto) => {
      for (const idioma of IDIOMAS) {
        for (const lista of LISTAS_PARALELAS) {
          if (datos[idioma][lista].length !== datos.comun[lista].length) {
            const message = `Lista inválida en ${idioma}.${lista}: no tiene el largo de comun.${lista}`;
            contexto.addIssue({ code: "custom", message });
          }
        }
      }
    });
}

/**
 * Arma el enlace permanente a un archivo de bi-report-gallery en el commit del que salen las cifras.
 * @param {string} ruta - la ruta relativa a la raíz del repo, con su ancla si la lleva.
 * @returns {string} la URL en GitHub.
 */
function urlEnLaVitrina(ruta) {
  const { repo, commit } = DATOS_VITRINA.origen;
  return `${repo}/blob/${commit}/${ruta}`;
}

/**
 * Parte la atribución en la mención de su fuente, para enlazarla.
 * @param {string} atribucion - el texto de la atribución.
 * @param {string} [fuente] - la URL de la fuente pública, si el reporte tiene una.
 * @param {string} [mencion] - el texto que se enlaza; sin él, BCRPData.
 * @returns {{ antes: string, mencion: string, despues: string, url: string | undefined }} las partes; sin fuente, todo el
 *   texto va en antes.
 * @throws {Error} si el reporte declara una fuente y el texto no la menciona.
 */
function partirAtribucion(atribucion, fuente, mencion = MENCION_DE_LA_FUENTE) {
  if (!fuente) {
    return { antes: atribucion, mencion: "", despues: "", url: undefined };
  }
  const posicion = atribucion.indexOf(mencion);
  if (posicion < 0) {
    throw new Error(`Atribución inválida en el reporte: no menciona ${mencion}`);
  }
  return {
    antes: atribucion.slice(0, posicion),
    mencion,
    despues: atribucion.slice(posicion + mencion.length),
    url: fuente,
  };
}

/**
 * Arma los enlaces a las pruebas de un reporte; la que es un ADR lleva su número en el nombre.
 * @param {Record<string, string>} pruebas - la ruta de cada prueba en el repo.
 * @param {Record<string, string>} nombres - el nombre de cada prueba en un idioma.
 * @returns {{ nombre: string, url: string }[]} los enlaces, en el orden de los nombres.
 */
function enlacesDePruebas(pruebas, nombres) {
  return Object.entries(nombres).map(([clave, nombre]) => {
    const adr = PATRON_ADR.exec(pruebas[clave])?.[1];
    return { nombre: adr ? `${nombre} (ADR ${adr})` : nombre, url: urlEnLaVitrina(pruebas[clave]) };
  });
}

/**
 * @typedef {object} Enlace un enlace con su nombre.
 * @property {string} nombre - el texto del enlace.
 * @property {string} url - su destino.
 */

/**
 * @typedef {object} CifraDeFicha una cifra de la ficha con su fuente.
 * @property {string} id - la clave en vitrina.json.
 * @property {"pasa" | "frena" | undefined} estado - el color del contexto.
 * @property {string} etiqueta - qué mide.
 * @property {string} valor - la cifra con su unidad.
 * @property {string} contexto - la línea bajo el valor, que puede ir vacía.
 * @property {string} fuente - la línea del README de la que sale.
 * @property {string} url - el enlace a esa línea.
 */

/**
 * @typedef {object} VistaDeFicha lo que muestra la ficha de un reporte en un idioma.
 * @property {typeof TEXTOS_FICHA.es} textos - los textos que no dependen del reporte.
 * @property {string} respuesta - la respuesta a la pregunta, con sus cifras.
 * @property {string} nota - dónde se responde y el corte de los datos.
 * @property {{ etiqueta: string, valor: string }[]} meta - la audiencia, el nivel, el área y el sector.
 * @property {string} notaCifras - el corte y de dónde sale cada cifra.
 * @property {CifraDeFicha[]} cifras - las cifras con su fuente.
 * @property {(Enlace & { texto: string })[]} decisiones - cada decisión con su ADR.
 * @property {string} cuadre - las cifras de control que cuadran, sobre el total.
 * @property {Enlace[]} pruebas - cómo se verificó.
 * @property {{ antes: string, mencion: string, despues: string, url: string | undefined }} atribucion - la atribución.
 * @property {string} repo - el repo de los reportes.
 */

/**
 * Arma lo que muestra la ficha de un reporte en un idioma, en el orden de la página.
 * @param {{ comun: object, en: object, es: object }} reporte - el reporte validado por esquemaDeReporte.
 * @param {"en" | "es"} idioma - el idioma de la ficha.
 * @returns {VistaDeFicha} la ficha.
 * @throws {Error} si el idioma no está en IDIOMAS o una cifra no existe en vitrina.json.
 */
export function armarFicha(reporte, idioma) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en armarFicha: ${idioma}`);
  }
  const { comun } = reporte;
  const propios = reporte[idioma];
  const textos = TEXTOS_FICHA[idioma];
  const [cuadran, total] = [comun.cuadre.cuadran, comun.cuadre.total].map((id) => formatearCifraVitrina(id, idioma));
  return {
    textos,
    respuesta: rellenar(propios.respuesta, idioma),
    nota: `${textos.notaRespuesta} ${propios.corte}`,
    meta: [
      { etiqueta: textos.meta.audiencia, valor: propios.meta.audiencia },
      { etiqueta: textos.meta.nivel, valor: NIVELES[idioma][comun.nivel] },
      { etiqueta: textos.meta.area, valor: propios.meta.area },
      { etiqueta: textos.meta.sector, valor: propios.meta.sector },
    ],
    notaCifras: `${propios.corte} ${textos.cifrasNota}`,
    cifras: comun.cifras.map((cifra, posicion) => {
      const { linea } = cifraDeVitrina(cifra.id).evidencia;
      return {
        id: cifra.id,
        estado: cifra.estado,
        etiqueta: propios.cifras[posicion].etiqueta,
        valor: formatearCifraVitrina(cifra.id, idioma),
        contexto: rellenar(propios.cifras[posicion].contexto, idioma),
        fuente: textos.fuente.replace("{n}", String(linea)),
        url: urlEnLaVitrina(`README.md#L${linea}`),
      };
    }),
    decisiones: comun.decisiones.map((decision, posicion) => ({
      texto: propios.decisiones[posicion],
      nombre: `ADR ${decision.adr}`,
      url: urlEnLaVitrina(decision.archivo),
    })),
    cuadre: textos.cuadreCifra.replace("{cuadran}", cuadran).replace("{total}", total),
    pruebas: enlacesDePruebas(comun.pruebas, textos.pruebas),
    atribucion: partirAtribucion(propios.atribucion, comun.atribucion.fuente, comun.atribucion.mencion),
    repo: DATOS_VITRINA.origen.repo,
  };
}

/**
 * Arma los datos estructurados de la ficha de un reporte (schema.org CreativeWork), listos para un script
 * application/ld+json.
 * @param {{ nombre: string, descripcion: string, idioma: string, url: string, sitio: string }} pagina - el nombre y la
 *   descripción del reporte, el idioma y las URL absolutas de la ficha y del sitio.
 * @returns {string} el JSON, con «<» escapado para que el texto no pueda cerrar el script.
 */
export function datosEstructuradosDeReporte({ nombre, descripcion, idioma, url, sitio }) {
  const datos = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: nombre,
    description: descripcion,
    inLanguage: idioma,
    url,
    author: referenciaPersona(sitio),
  };
  return JSON.stringify(datos).replaceAll("<", "\\u003c");
}
