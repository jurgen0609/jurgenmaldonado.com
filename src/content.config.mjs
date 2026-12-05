// Propósito : declara las colecciones de contenido del sitio y su esquema: si a un idioma le falta un campo o una
//             lista no tiene el largo esperado, el build falla.
// Entradas  : src/content/inicio.json, con una entrada por idioma (en y es); src/content/proyectos/*.json, un
//             archivo por proyecto con sus datos comunes y sus textos en los dos idiomas.
// Salidas   : la colección inicio, una entrada por idioma; la colección proyectos, una entrada por proyecto.

import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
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

// La página de un proyecto: cuatro cifras en el encabezado, seis preguntas del reporte, cuatro hallazgos, tres
// decisiones destacadas y cinco documentos enlazados.
const CIFRAS_DEL_CASO = 4;
const PREGUNTAS_DEL_REPORTE = 6;
const HALLAZGOS = 4;
const DECISIONES_DESTACADAS = 3;
const DOCUMENTOS = 5;
const PRACTICAS_DE_INGENIERIA = 5;
const UNIDADES = ["porcentaje", "horas"];
// Los gráficos de un hallazgo: barras sueltas sobre una escala, o una barra apilada con el resto de la escala.
const TIPOS_DE_HALLAZGO = ["barras", "apilada"];
const ESCALAS = ["porcentaje", "maximo"];

const cifraDelCaso = z.object({ id: texto, unidad: z.enum(UNIDADES).optional() });

// Lo que no cambia con el idioma: qué cifras, qué gráficos y qué archivos de P1 se enlazan.
const comunDelCaso = z.object({
  clave: texto,
  repo: z.url(),
  cifras: z.array(cifraDelCaso).length(CIFRAS_DEL_CASO),
  hallazgos: z
    .array(
      z.object({
        tipo: z.enum(TIPOS_DE_HALLAZGO),
        escala: z.enum(ESCALAS),
        barras: z.array(cifraDelCaso).min(1),
      }),
    )
    .length(HALLAZGOS),
  decisiones: z.array(z.object({ adrs: z.array(texto).min(1) })).length(DECISIONES_DESTACADAS),
  documentos: z.array(texto).length(DOCUMENTOS),
});

const textosDelCaso = z.object({
  tituloPagina: texto,
  descripcion: texto,
  volver: texto,
  nombre: texto,
  pregunta: texto,
  resumen: texto,
  cifras: z.array(texto).length(CIFRAS_DEL_CASO),
  acciones: z.object({ reporte: texto, codigo: texto }),
  problema: z.object({ titulo: texto, texto }),
  preguntas: z.object({
    titulo: texto,
    columnas: z.object({ pregunta: texto, pagina: texto }),
    filas: z.array(z.object({ pregunta: texto, pagina: texto })).length(PREGUNTAS_DEL_REPORTE),
  }),
  hallazgos: z.object({
    titulo: texto,
    introduccion: texto,
    filas: z.array(z.object({ titulo: texto, texto, etiquetas: z.array(texto).min(1) })).length(HALLAZGOS),
    etiquetaResto: texto,
    altFlujo: texto,
    pieFlujo: texto,
  }),
  demo: z.object({
    titulo: texto,
    texto,
    boton: texto,
    aviso: texto,
    cargando: texto,
    tituloReporte: texto,
    altCaptura: texto,
  }),
  decisiones: z.object({
    titulo: texto,
    etiquetaAdrs: texto,
    filas: z.array(z.object({ titulo: texto, texto })).length(DECISIONES_DESTACADAS),
    altCalidad: texto,
    pieCalidad: texto,
  }),
  ingenieria: z.object({ titulo: texto, filas: z.array(texto).length(PRACTICAS_DE_INGENIERIA) }),
  stack: z.object({ titulo: texto, practicas: texto }),
  documentacion: z.object({ titulo: texto, nota: texto, enlaces: z.array(texto).length(DOCUMENTOS) }),
});

// Un archivo por proyecto, con los textos de los dos idiomas: si falta un idioma o un campo, el build falla.
const proyectos = defineCollection({
  loader: glob({ pattern: "*.json", base: "src/content/proyectos" }),
  schema: z.object({ comun: comunDelCaso, en: textosDelCaso, es: textosDelCaso }),
});

export const collections = { inicio, proyectos };
