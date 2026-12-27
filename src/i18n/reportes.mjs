// Propósito : declara el esquema de un reporte por área y arma lo que muestra su ficha en un idioma, con las cifras de
//             la vitrina y el enlace al repo, y sus datos estructurados (ADR 0020).
// Entradas  : un reporte de src/content/reportes/, como lo entrega la colección o como se lee del disco; la taxonomía de
//             src/content/capacidades.json; las cifras de src/datos/vitrina.json; los textos de src/i18n/textos.mjs.
// Salidas   : ESQUEMAS_DE_BLOQUES, ESQUEMA_RECORTES y las funciones estilosDeRecortes, armarBloques, esquemaDeReporte, armarFicha y datosEstructuradosDeReporte.

import { z } from "astro/zod";

import CAPACIDADES from "../content/capacidades.json" with { type: "json" };
import DATOS_VITRINA from "../datos/vitrina.json" with { type: "json" };
import { formatearCifraVitrina, rellenar } from "./cifras.mjs";
import { ORIGEN_DE_DATOS, VITRINA_COMUN, VITRINA_TEXTOS } from "./muro.mjs";
import { referenciaPersona } from "./persona.mjs";
import { IDIOMAS, NIVELES, TEXTOS_FICHA } from "./textos.mjs";

// Una ficha muestra de 3 a 4 cifras, y cada evidencia lista de 3 a 4 desarrollos, como en los proyectos.
const MINIMO_CIFRAS = 3;
const MAXIMO_CIFRAS = 4;
const MINIMO_DESARROLLOS = 3;
const MAXIMO_DESARROLLOS = 4;
// La atribución enlaza su fuente pública en la mención que el texto hace de ella; sin otra, la mención es BCRPData.
const MENCION_DE_LA_FUENTE = "BCRPData";
// Las listas que cada idioma escribe en el mismo orden y con el mismo largo que lo común.
const LISTAS_PARALELAS = ["cifras", "evidencias"];
// La ficha explica en tres puntos cómo ayuda el reporte.
const PUNTOS_DE_AYUDA = 3;

const texto = z.string().min(1);
const estado = z.enum(["pasa", "frena"]);

// Los bloques que explican un proyecto, iguales en las fichas de reportes y en las páginas de proyecto.
export const ESQUEMAS_DE_BLOQUES = {
  problema: z.object({ titulo: texto, parrafos: z.array(texto).min(1) }).strict(),
  ayuda: z
    .object({
      titulo: texto,
      puntos: z.array(z.object({ titulo: texto, texto }).strict()).length(PUNTOS_DE_AYUDA),
    })
    .strict(),
  hice: z.object({ parrafos: z.array(texto).min(1), herramientas: texto }).strict(),
  practicas: z.array(z.object({ parte: texto, texto }).strict()).min(1),
};

/**
 * Arma los bloques que explican un proyecto, con sus cifras resueltas.
 * @param {{ problema: { titulo: string, parrafos: string[] },
 *   ayuda: { titulo: string, puntos: { titulo: string, texto: string }[] },
 *   hice: { parrafos: string[], herramientas: string }, practicas?: { parte: string, texto: string }[] }} propios - los
 *   textos del idioma.
 * @param {"en" | "es"} idioma - el idioma de la página.
 * @returns {{ problema: { titulo: string, parrafos: string[] },
 *   ayuda: { titulo: string, puntos: { titulo: string, texto: string }[] },
 *   hice: { parrafos: string[], herramientas: string },
 *   practicas: { parte: string, texto: string }[] }} los bloques; practicas va vacía si el proyecto no las declara.
 */
export function armarBloques(propios, idioma) {
  const completar = (valor) => rellenar(valor, idioma);
  return {
    problema: { titulo: propios.problema.titulo, parrafos: propios.problema.parrafos.map(completar) },
    ayuda: {
      titulo: propios.ayuda.titulo,
      puntos: propios.ayuda.puntos.map((punto) => ({ titulo: punto.titulo, texto: completar(punto.texto) })),
    },
    hice: { parrafos: propios.hice.parrafos.map(completar), herramientas: propios.hice.herramientas },
    practicas: (propios.practicas ?? []).map(({ parte, texto: valor }) => ({ parte, texto: completar(valor) })),
  };
}

/**
 * Arma el esquema de lo que no cambia con el idioma en un reporte.
 * @param {Function} image - el ayudante de Astro que resuelve una imagen relativa al JSON del reporte.
 * @returns el esquema.
 */
function esquemaComun(image) {
  return z
    .object({
      nivel: z.enum(Object.keys(NIVELES.es)),
      origenDatos: ORIGEN_DE_DATOS,
      vitrina: VITRINA_COMUN,
      orden: z.number().int().positive(),
      reporte: z.url(),
      portada: image(),
      recortes: ESQUEMA_RECORTES,
      respuesta: z.object({ estado }).strict(),
      cifras: z
        .array(z.object({ id: texto, estado: estado.optional() }).strict())
        .min(MINIMO_CIFRAS)
        .max(MAXIMO_CIFRAS),
      atribucion: z.object({ fuente: z.url().optional(), mencion: texto.optional() }).strict(),
      evidencias: z
        .array(
          z
            .object({
              capacidad: z.enum(CAPACIDADES.map((capacidad) => capacidad.id)),
              adrs: z.array(texto),
              codigo: z.array(texto),
              grafico: z.literal("captura"),
              // Sin captura propia, la evidencia muestra la portada del reporte.
              captura: image().optional(),
            })
            .strict(),
        )
        .min(1),
    })
    .strict();
}

const zonaDeCaptura = z
  .object({
    x: z.number().int().nonnegative(),
    y: z.number().int().nonnegative(),
    ancho: z.number().int().positive(),
    alto: z.number().int().positive(),
  })
  .strict();

// Las dos zonas de la portada que se leen en celular, en píxeles de la imagen.
export const ESQUEMA_RECORTES = z.array(zonaDeCaptura).length(2);

/**
 * Arma el estilo de cada recorte de una captura: su zona y el ancho de la imagen completa, como propiedades CSS.
 * @param {{ x: number, y: number, ancho: number, alto: number }[]} recortes - las zonas, en píxeles de la imagen.
 * @param {number} total - el ancho de la imagen.
 * @returns {string[]} el valor del atributo style de cada recorte.
 */
export function estilosDeRecortes(recortes, total) {
  return recortes.map(
    ({ x, y, ancho, alto }) => `--x: ${x}; --y: ${y}; --ancho: ${ancho}; --alto: ${alto}; --total: ${total}`,
  );
}

const textosDelReporte = z
  .object({
    tituloPagina: texto,
    descripcion: texto,
    vitrina: VITRINA_TEXTOS,
    nombre: texto,
    area: texto,
    lema: texto,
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
    problema: ESQUEMAS_DE_BLOQUES.problema,
    ayuda: ESQUEMAS_DE_BLOQUES.ayuda,
    hice: ESQUEMAS_DE_BLOQUES.hice,
    // Solo las llevan los proyectos en su versión final.
    practicas: ESQUEMAS_DE_BLOQUES.practicas.optional(),
    atribucion: texto,
    evidencias: z.array(
      z
        .object({
          desarrollos: z.array(texto).min(MINIMO_DESARROLLOS).max(MAXIMO_DESARROLLOS),
          altCaptura: texto.optional(),
        })
        .strict(),
    ),
  })
  .strict();

/**
 * Arma el esquema de un reporte: lo común y los textos de los dos idiomas. Falla si falta un idioma o un campo, si una
 * lista de un idioma no tiene el largo de la común o si la captura de una evidencia va sin su texto alternativo.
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
        if (datos[idioma].practicas?.length !== datos.es.practicas?.length) {
          const message = `Lista inválida en ${idioma}.practicas: no tiene el largo de es.practicas`;
          contexto.addIssue({ code: "custom", message });
        }
        datos.comun.evidencias.forEach(({ capacidad, captura }, posicion) => {
          const altCaptura = datos[idioma].evidencias[posicion]?.altCaptura;
          if (Boolean(captura) !== Boolean(altCaptura)) {
            const message = `Evidencia inválida en ${idioma}, ${capacidad}: captura y altCaptura van juntas`;
            contexto.addIssue({ code: "custom", message });
          }
        });
      }
    });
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
 * @typedef {object} CifraDeFicha una cifra de la ficha.
 * @property {string} id - la clave en vitrina.json.
 * @property {"pasa" | "frena" | undefined} estado - el color del contexto.
 * @property {string} etiqueta - qué mide.
 * @property {string} valor - la cifra con su unidad.
 * @property {string} contexto - la línea bajo el valor, que puede ir vacía.
 */

/**
 * @typedef {object} VistaDeFicha lo que muestra la ficha de un reporte en un idioma.
 * @property {typeof TEXTOS_FICHA.es} textos - los textos que no dependen del reporte.
 * @property {string} respuesta - la respuesta a la pregunta, con sus cifras.
 * @property {{ etiqueta: string, valor: string }[]} meta - el nivel, el área y el sector.
 * @property {CifraDeFicha[]} cifras - las cifras que acompañan al reporte.
 * @property {{ titulo: string, parrafos: string[] }} problema - qué problema resuelve.
 * @property {{ titulo: string, puntos: { titulo: string, texto: string }[] }} ayuda - cómo ayuda a decidir.
 * @property {{ parrafos: string[], herramientas: string }} hice - qué se hizo y con qué.
 * @property {{ parte: string, texto: string }[]} practicas - las buenas prácticas; vacía si el proyecto no las declara.
 * @property {{ imagen: import("astro").ImageMetadata, texto: string }[]} capturas - las capturas propias de las evidencias, en su orden.
 * @property {{ antes: string, mencion: string, despues: string, url: string | undefined }} atribucion - la atribución.
 * @property {string} repo - la carpeta del reporte en su repo.
 */

/**
 * Arma lo que muestra la ficha de un reporte en un idioma, en el orden de la página.
 * @param {{ comun: object, en: object, es: object }} reporte - el reporte validado por esquemaDeReporte.
 * @param {"en" | "es"} idioma - el idioma de la ficha.
 * @param {string} slug - el slug del reporte, que es el nombre de su carpeta en el repo.
 * @returns {VistaDeFicha} la ficha.
 * @throws {Error} si el idioma no está en IDIOMAS o una cifra no existe en vitrina.json.
 */
export function armarFicha(reporte, idioma, slug) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en armarFicha: ${idioma}`);
  }
  const { comun } = reporte;
  const propios = reporte[idioma];
  const textos = TEXTOS_FICHA[idioma];
  return {
    textos,
    respuesta: rellenar(propios.respuesta, idioma),
    meta: [
      { etiqueta: textos.meta.nivel, valor: NIVELES[idioma][comun.nivel] },
      { etiqueta: textos.meta.area, valor: propios.meta.area },
      { etiqueta: textos.meta.sector, valor: propios.meta.sector },
    ],
    cifras: comun.cifras.map((cifra, posicion) => ({
      id: cifra.id,
      estado: cifra.estado,
      etiqueta: propios.cifras[posicion].etiqueta,
      valor: formatearCifraVitrina(cifra.id, idioma),
      contexto: rellenar(propios.cifras[posicion].contexto, idioma),
    })),
    ...armarBloques(propios, idioma),
    capturas: comun.evidencias.flatMap(({ captura }, posicion) =>
      captura ? [{ imagen: captura, texto: propios.evidencias[posicion].altCaptura }] : [],
    ),
    atribucion: partirAtribucion(propios.atribucion, comun.atribucion.fuente, comun.atribucion.mencion),
    repo: `${DATOS_VITRINA.origen.repo}/tree/main/reportes/${slug}`,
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
