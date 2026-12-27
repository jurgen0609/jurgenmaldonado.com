// Propósito : arma la vitrina única de proyectos del inicio, con los reportes y los proyectos al mismo nivel, y declara
//             el esquema de los datos que cada uno aporta a ella.
// Entradas  : los proyectos, cada uno con su id, y los reportes, cada uno con su slug, como los entrega
//             src/i18n/contenido.mjs; el idioma; las cifras, por marcador.
// Salidas   : los esquemas ORIGEN_DE_DATOS, VITRINA_COMUN y VITRINA_TEXTOS, y la función armarMuro.

import { z } from "astro/zod";

import { rellenar } from "./cifras.mjs";
import { IDIOMAS, rutasDeProyecto } from "./textos.mjs";

const texto = z.string().min(1);

// De dónde salen los datos: de ejemplo o de una fuente pública real.
export const ORIGEN_DE_DATOS = z.enum(["ejemplo", "publico"]);

export const VITRINA_COMUN = z
  .object({
    orden: z.number().int().positive(),
    color: z.string().regex(/^#[0-9a-f]{6}$/, "Color inválido: se escribe #rrggbb"),
    // El ancho de la tarjeta en la cuadrícula de 12 columnas.
    tamano: z.enum(["a", "b", "c"]),
  })
  .strict();

export const VITRINA_TEXTOS = z
  .object({
    area: texto,
    hallazgo: texto,
    nombre: texto,
    // Sin captura, la tarjeta muestra una pregunta y su respuesta.
    chat: z.object({ pregunta: texto, respuesta: texto, detalle: texto, comprueba: texto }).strict().optional(),
  })
  .strict();

/**
 * Arma la tarjeta de la vitrina de un proyecto o de un reporte.
 * @param {string} id - el id del proyecto o el slug del reporte.
 * @param {{ comun: object, en: object, es: object }} fuente - el proyecto o el reporte.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns la tarjeta, con sus cifras resueltas.
 */
function armarPieza(id, fuente, idioma) {
  const { comun } = fuente;
  const { area, hallazgo, nombre, chat } = fuente[idioma].vitrina;
  return {
    id,
    ...comun.vitrina,
    url: rutasDeProyecto(id)[idioma],
    origen: comun.origenDatos,
    area,
    hallazgo: rellenar(hallazgo, idioma),
    nombre,
    chat: chat && { ...chat, respuesta: rellenar(chat.respuesta, idioma), detalle: rellenar(chat.detalle, idioma) },
    portada: comun.portada,
    alt: fuente[idioma].demo?.altCaptura ?? nombre,
  };
}

/**
 * Arma la vitrina en un idioma, en el orden declarado.
 * @param {{ id: string, comun: object, en: object, es: object }[]} proyectos - los proyectos del sitio.
 * @param {{ slug: string, comun: object, en: object, es: object }[]} reportes - los reportes con ficha.
 * @param {"en" | "es"} idioma - el idioma de la vista.
 * @returns las tarjetas.
 * @throws {Error} si el idioma no está en IDIOMAS.
 */
export function armarMuro(proyectos, reportes, idioma) {
  if (!IDIOMAS.includes(idioma)) {
    throw new Error(`Idioma inválido en armarMuro: ${idioma}`);
  }
  return [
    ...proyectos.map((proyecto) => armarPieza(proyecto.id, proyecto, idioma)),
    ...reportes.map((reporte) => armarPieza(reporte.slug, reporte, idioma)),
  ].sort((uno, otro) => uno.orden - otro.orden);
}
