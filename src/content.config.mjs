// Propósito : declara las colecciones de contenido del sitio y su esquema: si a un idioma le falta un campo o una
//             lista no tiene el largo esperado, el build falla.
// Entradas  : src/content/inicio.json, con una entrada por idioma (en y es); src/content/capacidades.json, la
//             taxonomía de capacidades; src/content/proyectos/*.json, un archivo por proyecto con sus datos comunes,
//             su evidencia por capacidad y sus textos en los dos idiomas; src/content/cv.json, el CV público, y
//             src/content/metodo.json, el método de How I work (ADR 0011); src/content/articulos/<slug>/{en,es}.md,
//             un artículo por carpeta con un Markdown por idioma (ADR 0012); src/content/reportes/*.json, un archivo
//             por reporte de la vitrina con ficha (ADR 0020).
// Salidas   : la colección inicio, una entrada por idioma; la colección capacidades, una entrada por capacidad; la
//             colección proyectos, una entrada por proyecto; las colecciones cv y metodo, una entrada cada una; la
//             colección articulos, una entrada por artículo e idioma; la colección reportes, una entrada por reporte.

import { readdirSync } from "node:fs";

import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";

import CAPACIDADES from "./content/capacidades.json" with { type: "json" };
import { problemasDelCaso } from "./i18n/caso.mjs";
import { problemasDelCv, SECCIONES_DE_RESPALDO } from "./i18n/cv.mjs";
import { NOMBRES_DE_ICONOS } from "./i18n/iconos.mjs";
import { problemasDelMetodo } from "./i18n/metodo.mjs";
import { ORIGEN_DE_DATOS, VITRINA_COMUN, VITRINA_TEXTOS } from "./i18n/muro.mjs";
import { esquemaDeReporte } from "./i18n/reportes.mjs";
import { NIVELES } from "./i18n/textos.mjs";

// Los pasos del método en la tarjeta del hero, las cifras de la franja de trayectoria y los datos de About.
const PASOS_DE_LA_TARJETA = 5;
const CIFRAS_DE_TRAYECTORIA = 4;
const DATOS_DE_SOBRE_MI = 5;
const RESULTADOS_EN_EMPRESAS = 3;
// Los desarrollos que la tarjeta de una capacidad lista por proyecto (ADR 0018).
const MINIMO_DESARROLLOS = 3;
const MAXIMO_DESARROLLOS = 4;
// Los mini gráficos que acompañan la prueba de una capacidad en el inicio.
const GRAFICOS = ["barras", "reglas", "estrella", "captura", "gate"];

const texto = z.string().min(1);

const capa = z.object({ etapa: texto, nombre: texto, tecnologia: texto, descripcion: texto });

const icono = z.enum(NOMBRES_DE_ICONOS);
// Un dato de About cita la entrada del CV que lo respalda; herramientas/cv.test.mjs comprueba que la cita esté ahí.
const dato = z.object({
  cifra: texto,
  detalle: texto,
  icono,
  respaldo: z.object({ seccion: z.enum(SECCIONES_DE_RESPALDO), id: texto, cita: texto }).strict(),
});
// Una cifra de la trayectoria se escribe prefijo, valor y unidad («+7 años»); el valor cuenta al entrar en pantalla.
const cifraDeTrayectoria = z.object({
  prefijo: texto.optional(),
  valor: z.number().int().positive(),
  unidad: texto.optional(),
  detalle: texto,
});

const inicio = defineCollection({
  loader: file("src/content/inicio.json"),
  schema: z.object({
    resumen: z.object({
      ubicacion: texto,
      // El saludo va antes del nombre de pila, que el hero pinta con el acento.
      saludo: texto,
      titular: texto,
      parrafo: texto,
      accionPrincipal: texto,
      accionCv: texto,
      altFoto: texto,
      tituloHerramientas: texto,
    }),
    // La tarjeta del hero: el método de punta a punta, sin el código de una herramienta.
    metodo: z.object({
      titulo: texto,
      pasos: z.array(z.object({ paso: texto, regla: texto })).length(PASOS_DE_LA_TARJETA),
      cierre: texto,
    }),
    trayectoria: z.object({
      etiqueta: texto,
      cifras: z.array(cifraDeTrayectoria).length(CIFRAS_DE_TRAYECTORIA),
      nota: texto,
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
    // Solo los textos de las secciones: las tarjetas se arman desde las colecciones capacidades y proyectos.
    capacidades: z.object({ seccion: texto, titulo: texto, introduccion: texto, verEn: texto }),
    resultados: z.object({
      titulo: texto,
      datos: z.array(dato.omit({ icono: true })).length(RESULTADOS_EN_EMPRESAS),
    }),
    proyectos: z.object({ titulo: texto, introduccion: texto, verProyecto: texto }),
    // La sección de artículos (ADR 0012): las entradas se arman desde la colección articulos.
    articulos: z.object({ seccion: texto, titulo: texto, introduccion: texto }),
    // La sección About lleva a Sobre mí, How I work y el CV (ADR 0011); sus rutas viven en textos.mjs.
    sobreMi: z.object({
      seccion: texto,
      titulo: texto,
      parrafo: texto,
      datos: z.array(dato).length(DATOS_DE_SOBRE_MI),
      enlaces: z.object({ sobreMi: texto, comoTrabajo: texto, cv: texto }),
    }),
    contacto: z.object({ pregunta: texto, invitacion: texto }),
  }),
});

// La página de un proyecto: cuatro cifras en el encabezado, seis preguntas, cinco documentos enlazados y los
// bloques de su tipo (ADR 0022): los hallazgos de un reporte con su demo, o la evaluación, la respuesta anotada y el
// video de un agente.
const CIFRAS_DEL_CASO = 4;
const PREGUNTAS_DEL_REPORTE = 6;
const HALLAZGOS = 4;
const DOCUMENTOS = 4;
const UNIDADES = ["porcentaje", "horas", "usd"];
// Los gráficos de un hallazgo: barras sueltas sobre una escala, o una barra apilada con el resto de la escala.
const TIPOS_DE_HALLAZGO = ["barras", "apilada"];
const ESCALAS = ["porcentaje", "maximo"];

// Con total, la cifra se escribe «60 de 60».
const cifraDelCaso = z.object({ id: texto, unidad: z.enum(UNIDADES).optional(), total: texto.optional() });
// El conjunto de datos que alimenta la evaluación y la respuesta anotada: hoy solo P3 las tiene.
const FUENTE_DEL_BLOQUE = z.literal("p3");
// Una herramienta del stack del inicio, por su nombre, o una propia del caso con su sigla.
const herramientaDelCaso = z.union([texto, z.object({ nombre: texto, sigla: texto }).strict()]);

// Lo que no cambia con el idioma: qué cifras, qué bloques y qué archivos del repo se enlazan.
const comunDelCaso = z.object({
  clave: texto,
  origenDatos: ORIGEN_DE_DATOS,
  vitrina: VITRINA_COMUN,
  repo: z.url(),
  cifras: z.array(cifraDelCaso).length(CIFRAS_DEL_CASO),
  evaluacion: FUENTE_DEL_BLOQUE.optional(),
  respuesta: FUENTE_DEL_BLOQUE.optional(),
  // La ruta del video dentro del sitio, servido por el mismo origen.
  video: z.string().startsWith("/").optional(),
  // Sin stack propio, el caso muestra las herramientas del inicio que marcan P1.
  stack: z.object({ herramientas: z.array(herramientaDelCaso).min(1), practicas: z.array(texto).min(1) }).optional(),
  documentos: z.array(texto).length(DOCUMENTOS),
});

const hallazgoDelCaso = z.object({
  tipo: z.enum(TIPOS_DE_HALLAZGO),
  escala: z.enum(ESCALAS),
  barras: z.array(cifraDelCaso).min(1),
});

const textosDelCaso = z.object({
  // El nombre con que las demás páginas se refieren al proyecto, y su tarjeta en la vitrina del inicio.
  nombreCorto: texto,
  vitrina: VITRINA_TEXTOS,
  tituloPagina: texto,
  descripcion: texto,
  volver: texto,
  nombre: texto,
  pregunta: texto,
  resumen: texto,
  cifras: z.array(texto).length(CIFRAS_DEL_CASO),
  acciones: z.object({ reporte: texto.optional(), video: texto.optional(), codigo: texto }),
  problema: z.object({ titulo: texto, texto }),
  preguntas: z.object({
    titulo: texto,
    columnas: z.object({ pregunta: texto, pagina: texto }),
    filas: z.array(z.object({ pregunta: texto, pagina: texto })).length(PREGUNTAS_DEL_REPORTE),
  }),
  hallazgos: z
    .object({
      titulo: texto,
      introduccion: texto,
      filas: z.array(z.object({ titulo: texto, texto, etiquetas: z.array(texto).min(1) })).length(HALLAZGOS),
      etiquetaResto: texto,
      altFlujo: texto,
      pieFlujo: texto,
    })
    .optional(),
  demo: z
    .object({
      titulo: texto,
      texto,
      boton: texto,
      aviso: texto,
      cargando: texto,
      tituloReporte: texto,
      altCaptura: texto,
    })
    .optional(),
  evaluacion: z
    .object({
      titulo: texto,
      introduccion: texto,
      // Con [fecha], [modelo] y [esfuerzo], que salen de la corrida en p3.json.
      corrida: texto,
      columnas: z.object({ grupo: texto, aciertos: texto, umbral: texto }),
      grupos: z.array(texto).min(1),
      informe: texto,
    })
    .optional(),
  respuesta: z
    .object({
      titulo: texto,
      introduccion: texto,
      nota: texto,
      etiqueta: texto,
      columnas: z.object({ linea: texto, quien: texto }),
      filas: z.array(z.object({ linea: texto, quien: texto })).min(1),
    })
    .optional(),
  video: z.object({ titulo: texto, texto, alt: texto, descarga: texto }).optional(),
  stack: z.object({ titulo: texto, practicas: texto }),
  documentacion: z.object({ titulo: texto, nota: texto, enlaces: z.array(texto).length(DOCUMENTOS) }),
});

// La taxonomía de capacidades (ADR 0010): el nombre es el mismo en los dos idiomas; la descripción, no.
const capacidades = defineCollection({
  loader: file("src/content/capacidades.json"),
  schema: z
    .object({
      id: texto,
      orden: z.number().int().positive(),
      nombre: texto,
      icono,
      en: z.object({ descripcion: texto }).strict(),
      es: z.object({ descripcion: texto }).strict(),
    })
    .strict(),
});

const ID_CAPACIDADES = CAPACIDADES.map((capacidad) => capacidad.id);

/**
 * Arma el esquema de lo que no cambia con el idioma en la evidencia de una capacidad: su capacidad, sus ADR y su
 * código en el repo del proyecto, y el gráfico o la captura que la acompañan. Es estricto: una clave que no está acá
 * (un «nivel» o un porcentaje de dominio) hace fallar el build, porque el nivel se demuestra, no se declara.
 * @param {Function} image - el ayudante de Astro que resuelve una imagen relativa al JSON del proyecto.
 * @returns el esquema de una evidencia.
 */
function esquemaEvidencia(image) {
  return z
    .object({
      capacidad: z.enum(ID_CAPACIDADES),
      adrs: z.array(texto),
      codigo: z.array(texto),
      grafico: z.enum(GRAFICOS).optional(),
      captura: image().optional(),
    })
    .strict()
    .refine((evidencia) => evidencia.adrs.length + evidencia.codigo.length > 0, {
      message: "Evidencia inválida: necesita al menos un ADR o un archivo de código que la pruebe",
    });
}

const textosDeEvidencia = z
  .object({
    desarrollos: z.array(texto).min(MINIMO_DESARROLLOS).max(MAXIMO_DESARROLLOS),
    construido: texto,
    decision: texto,
    alternativa: texto,
    detalle: texto,
    pruebaCifra: texto,
    pruebaTexto: texto,
    etiquetaGrafico: texto.optional(),
    captura: z.object({ alt: texto, pie: texto }).optional(),
  })
  .strict();

/**
 * Arma el esquema de un proyecto con el ayudante de imágenes de Astro, que resuelve la portada y las capturas.
 * @param {{ image: Function }} ayudantes - los ayudantes que Astro entrega al esquema.
 * @returns el esquema de un proyecto.
 */
function esquemaDeProyecto({ image }) {
  const comun = comunDelCaso.extend({
    // Con nivel, el proyecto entra al carrusel de reportes por área (ADR 0020).
    nivel: z.enum(Object.keys(NIVELES.es)).optional(),
    reporte: z.url().optional(),
    portada: image(),
    hallazgos: z.object({ captura: image(), filas: z.array(hallazgoDelCaso).length(HALLAZGOS) }).optional(),
    atribucion: z.object({ datos: z.url(), licencia: z.url() }),
    evidencias: z.array(esquemaEvidencia(image)).min(1),
  });
  const textos = textosDelCaso.extend({
    // El área y el tema del proyecto, que encabezan su bloque en la tarjeta de cada capacidad.
    area: texto,
    arquitectura: z.object({ titulo: texto, capas: z.array(capa).min(1) }),
    capacidades: z.object({
      titulo: texto,
      introduccion: texto,
      etiquetas: z.object({ decision: texto, alternativa: texto, prueba: texto, adrs: texto, codigo: texto }),
    }),
    evidencias: z.array(textosDeEvidencia).min(1),
    atribucion: z.object({ prefijo: texto, titulo: texto, autoria: texto, licencia: texto, cambios: texto }),
  });
  return z.object({ comun, en: textos, es: textos }).superRefine((datos, contexto) => {
    for (const mensaje of problemasDelCaso(datos)) {
      contexto.addIssue({ code: "custom", message: mensaje });
    }
  });
}

// Un archivo por proyecto, con los textos de los dos idiomas: si falta un idioma o un campo, el build falla.
const proyectos = defineCollection({
  loader: glob({ pattern: "*.json", base: "src/content/proyectos" }),
  schema: esquemaDeProyecto,
});

// El CV público (ADR 0011): un mes se escribe AAAA-MM y un periodo abierto lleva fin null.
const MES = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mes inválido: se escribe AAAA-MM");
const ANIO = z.number().int().min(1900);

const periodo = { inicio: MES, fin: MES.nullable() };

const comunDelCv = z
  .object({
    actualizado: MES,
    experiencia: z
      .array(
        z
          .object({
            id: texto,
            // null en un trabajo independiente: el nombre lo pone cada idioma (etiquetas.independiente).
            empleador: texto.nullable(),
            ...periodo,
            equipo: z.number().int().positive().optional(),
            esPractica: z.boolean().optional(),
          })
          .strict(),
      )
      .min(1),
    docencia: z.array(z.object({ id: texto, institucion: texto, ...periodo }).strict()).min(1),
    educacion: z.object({ institucion: texto, inicio: ANIO, fin: ANIO }).strict(),
    certificaciones: z
      .array(
        z
          .object({
            id: texto,
            nombre: texto,
            emisor: texto,
            // Propios del sitio: la traducción de un nombre en español y el enlace que verifica la certificación.
            nombreEn: texto.optional(),
            verificacion: z.url().optional(),
          })
          .strict(),
      )
      .min(1),
  })
  .strict();

const textosDelCv = z
  .object({
    titulo: texto,
    ubicacion: texto,
    resumen: texto,
    habilidades: z.array(z.object({ grupo: texto, detalle: texto }).strict()).min(1),
    experiencia: z.array(z.object({ rol: texto, contexto: texto.optional(), logros: z.array(texto) }).strict()).min(1),
    docencia: z.array(z.object({ rol: texto, detalle: texto.optional() }).strict()).min(1),
    educacion: z.object({ titulo: texto, idiomas: z.array(texto).min(1) }).strict(),
    pagina: z.object({ tituloPagina: texto, descripcion: texto }).strict(),
    etiquetas: z
      .object({
        resumen: texto,
        habilidades: texto,
        experiencia: texto,
        docencia: texto,
        educacion: texto,
        certificaciones: texto,
        vigente: texto,
        independiente: texto,
        // Con {n} donde va la cantidad de personas.
        equipo: texto.includes("{n}"),
        descargar: texto,
        actualizado: texto,
      })
      .strict(),
    sobreMi: z
      .object({
        tituloPagina: texto,
        descripcion: texto,
        titulo: texto,
        historia: z.array(texto).min(1),
        trayectoria: texto,
        docencia: texto,
        certificaciones: texto,
        verificar: texto,
        enlaces: z.object({ cv: texto, comoTrabajo: texto }).strict(),
      })
      .strict(),
  })
  .strict();

const cv = defineCollection({
  loader: glob({ pattern: "cv.json", base: "src/content" }),
  schema: z
    .object({ comun: comunDelCv, en: textosDelCv, es: textosDelCv })
    .strict()
    .superRefine((datos, contexto) => {
      for (const mensaje of problemasDelCv(datos)) {
        contexto.addIssue({ code: "custom", message: mensaje });
      }
    }),
});

// El método de How I work: 5 pasos, cada uno con su evidencia en un repo público.
const PASOS_DEL_METODO = 5;

const comunDelMetodo = z
  .object({
    pasos: z.array(z.object({ id: texto, evidencias: z.array(z.url()).min(1) }).strict()).length(PASOS_DEL_METODO),
  })
  .strict();

const apartadoDelMetodo = z.object({ titulo: texto, texto }).strict();

const textosDelMetodo = z
  .object({
    tituloPagina: texto,
    descripcion: texto,
    titulo: texto,
    introduccion: texto,
    etiquetaEvidencia: texto,
    pasos: z
      .array(z.object({ titulo: texto, texto, evidencias: z.array(texto).min(1) }).strict())
      .length(PASOS_DEL_METODO),
    herramientas: apartadoDelMetodo,
    ia: apartadoDelMetodo,
  })
  .strict();

const metodo = defineCollection({
  loader: glob({ pattern: "metodo.json", base: "src/content" }),
  schema: z
    .object({ comun: comunDelMetodo, en: textosDelMetodo, es: textosDelMetodo })
    .strict()
    .superRefine((datos, contexto) => {
      for (const mensaje of problemasDelMetodo(datos)) {
        contexto.addIssue({ code: "custom", message: mensaje });
      }
    }),
});

// Un artículo por carpeta, con un Markdown por idioma (ADR 0012). El esquema es estricto: una clave que no está acá
// rompe el build. La paridad entre los dos idiomas la prueba herramientas/articulos.test.mjs.
const CARPETA_PROYECTOS = "src/content/proyectos";
const ID_PROYECTOS = readdirSync(CARPETA_PROYECTOS)
  .filter((archivo) => archivo.endsWith(".json"))
  .map((archivo) => archivo.replace(/\.json$/, ""));
const FECHA = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "Fecha inválida: se escribe AAAA-MM-DD");
// El título es también el title de la página: más de 70 caracteres se corta en los buscadores (html-validate).
const TITULO_DE_ARTICULO = 70;
const RUTA_EN_EL_REPO = z.string().regex(/^[\w./-]+$/, "Ruta inválida: relativa a la raíz del repo del proyecto");

const articulos = defineCollection({
  loader: glob({ pattern: "*/{en,es}.md", base: "src/content/articulos" }),
  schema: z
    .object({
      titulo: texto.max(TITULO_DE_ARTICULO),
      entradilla: texto,
      fecha: FECHA,
      orden: z.number().int().positive(),
      capacidad: z.enum(ID_CAPACIDADES),
      proyecto: z.enum(ID_PROYECTOS),
      adrs: z.array(RUTA_EN_EL_REPO).min(1),
      codigo: z.array(RUTA_EN_EL_REPO).min(1),
    })
    .strict(),
});

// Un archivo por reporte de la vitrina con ficha, con el nombre de su carpeta en bi-report-gallery (ADR 0020).
const reportes = defineCollection({
  loader: glob({ pattern: "*.json", base: "src/content/reportes" }),
  schema: ({ image }) => esquemaDeReporte(image),
});

export const collections = { inicio, capacidades, proyectos, cv, metodo, articulos, reportes };
