// Propósito : declara las colecciones de contenido del sitio y su esquema: si a un idioma le falta un campo o una
//             lista no tiene el largo esperado, el build falla.
// Entradas  : src/content/inicio.json, con una entrada por idioma (en y es).
// Salidas   : la colección inicio, una entrada por idioma, que leen los componentes del inicio.

import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { z } from "astro/zod";

// Las capas de la arquitectura de P1 y las etapas de la tabla: fuente, ingesta, bronze, silver, gold y reporte.
const CAPAS_P1 = 6;
const ETAPAS = 5;
const DATOS_DEL_RESUMEN = 3;
const GRAFICOS = ["barras", "reglas", "estrella", "captura", "gate"];

const texto = z.string().min(1);

const capa = z.object({ etapa: texto, nombre: texto, tecnologia: texto, descripcion: texto });

const etapa = z.object({
  nombre: texto,
  tecnico: texto,
  negocio: texto,
  pruebaCifra: texto,
  pruebaTexto: texto,
  grafico: z.enum(GRAFICOS),
  etiquetaGrafico: texto,
});

const dato = z.object({ valor: z.number().optional(), cifra: texto, detalle: texto });

const inicio = defineCollection({
  loader: file("src/content/inicio.json"),
  schema: z.object({
    resumen: z.object({
      ubicacion: texto,
      titular: texto,
      parrafo: texto,
      datos: z.array(dato).length(DATOS_DEL_RESUMEN),
      accionPrincipal: texto,
      accionSecundaria: texto,
    }),
    stack: z.object({
      titulo: texto,
      herramientas: texto,
      practicas: texto,
      leyendaP1: texto,
      tituloP1: texto,
      etiquetaPestanas: texto,
      todo: texto,
      grupos: z.object({ plataformas: texto, pipelines: texto, bi: texto, ingenieria: texto }),
      tituloPracticas: texto,
      notaLogos: texto,
    }),
    proyecto: z.object({
      seccion: texto,
      nombre: texto,
      pregunta: texto,
      detalleSla: texto,
      detalleMediana: texto,
      leerCaso: texto,
      tableroVivo: texto,
      codigo: texto,
      altCaptura: texto,
      fuenteDatos: z.object({ prefijo: texto, titulo: texto, autoria: texto, licencia: texto, cambios: texto }),
    }),
    arquitectura: z.object({ titulo: texto, capas: z.array(capa).length(CAPAS_P1) }),
    etapas: z.object({
      titulo: texto,
      columnas: z.object({ etapa: texto, tecnico: texto, negocio: texto, prueba: texto }),
      filas: z.array(etapa).length(ETAPAS),
    }),
    contacto: z.object({ pregunta: texto }),
  }),
});

export const collections = { inicio };
