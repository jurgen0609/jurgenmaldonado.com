// Propósito : define el resaltado de los fragmentos de código de los artículos (ADR 0012): un tema de Shiki cuyos
//             colores son los tokens del sistema B; un transformador que cambia cada estilo en línea por una clase, para
//             que el HTML no lleve style y el modo claro y el oscuro salgan de tokens.css; y el pie de cada fragmento,
//             con el enlace permanente a sus líneas en P1, en el commit fijado.
// Entradas  : los nombres de las variables de color de src/styles/tokens.css; el repo y el commit de P1 de
//             src/datos/p1.json; el atributo fuente="ruta#Lx-Ly" de cada bloque de código.
// Salidas   : la constante TEMA_CODIGO, el transformador TRANSFORMADOR_CLASES y las funciones claseDeEstilo, leerFuente
//             y permalinkDeFuente.

import DATOS_P1 from "../datos/p1.json" with { type: "json" };

const VARIABLE_FONDO = "--color-realce";
const VARIABLE_TEXTO = "--color-tinta";
// Un token de color se pinta con la clase tono-<variable sin el prefijo --color->, definida en Articulo.astro.
const PREFIJO_VARIABLE = "--color-";
const PREFIJO_CLASE = "tono-";
const PATRON_COLOR = /^color:var\(--color-([a-z-]+)\)$/;
export const CLASE_BLOQUE = "codigo";
const CLASE_FRAGMENTO = "fragmento";
// El atributo del bloque que nombra sus líneas en P1, con el ancla de GitHub: fuente="ingesta/x.py#L10-L24".
const PATRON_FUENTE = /^fuente="([\w./-]+)#L(\d+)-L(\d+)"$/;

const color = (nombre) => `var(${PREFIJO_VARIABLE}${nombre})`;

// Pocas categorías, todas con contraste medido en herramientas/contraste.mjs: lo demás sale con la tinta del texto.
export const TEMA_CODIGO = {
  name: "sistema-b",
  type: "dark",
  colors: { "editor.foreground": `var(${VARIABLE_TEXTO})`, "editor.background": `var(${VARIABLE_FONDO})` },
  tokenColors: [
    { scope: ["comment", "string.quoted.docstring"], settings: { foreground: color("tinta-tenue") } },
    { scope: ["string", "markup.inline"], settings: { foreground: color("codigo-cadena") } },
    {
      scope: ["keyword", "storage.type", "storage.modifier", "keyword.operator.logical", "keyword.other"],
      settings: { foreground: color("codigo-clave") },
    },
    {
      scope: ["constant.numeric", "constant.language", "support.type", "support.function.builtin"],
      settings: { foreground: color("codigo-constante") },
    },
  ],
};

/**
 * Convierte el estilo en línea de un token en su clase.
 * @param {string} estilo - el valor del atributo style que Shiki pone en el token.
 * @returns {string} la clase tono-<color>.
 * @throws {Error} si el estilo no es solo un color de los tokens: perderlo en silencio cambiaría el resaltado.
 */
export function claseDeEstilo(estilo) {
  const coincidencia = PATRON_COLOR.exec(estilo.replaceAll(/\s|;$/g, ""));
  if (!coincidencia) {
    throw new Error(`Estilo inválido en un token de Shiki: ${estilo}; el tema solo usa colores de los tokens`);
  }
  return `${PREFIJO_CLASE}${coincidencia[1]}`;
}

/**
 * Lee la fuente de un bloque de código: la ruta en el repo del proyecto y su rango de líneas.
 * @param {string | undefined} meta - lo que sigue al lenguaje en la línea que abre el bloque.
 * @returns {{ ruta: string, desde: number, hasta: number } | null} la fuente, o null si el bloque no la declara
 *   con la forma fuente="ruta#Lx-Ly" o el rango está invertido.
 */
export function leerFuente(meta) {
  const coincidencia = PATRON_FUENTE.exec((meta ?? "").trim());
  if (!coincidencia) {
    return null;
  }
  const [, ruta, desde, hasta] = coincidencia;
  const fuente = { ruta, desde: Number(desde), hasta: Number(hasta) };
  return fuente.desde >= 1 && fuente.desde <= fuente.hasta ? fuente : null;
}

/**
 * Arma el enlace permanente a las líneas de una fuente en P1, en el commit del que salen las cifras.
 * @param {{ ruta: string, desde: number, hasta: number }} fuente - la fuente del bloque.
 * @returns {string} la URL de GitHub con el commit y el ancla de las líneas.
 */
export function permalinkDeFuente({ ruta, desde, hasta }) {
  return `${DATOS_P1.origen.repo}/blob/${DATOS_P1.origen.commit}/${ruta}#L${desde}-L${hasta}`;
}

/**
 * Arma un elemento hast.
 * @param {string} etiqueta - el nombre del elemento.
 * @param {Record<string, unknown>} propiedades - sus atributos.
 * @param {object[]} hijos - sus nodos hijos.
 * @returns {object} el elemento.
 */
function elemento(etiqueta, propiedades, hijos) {
  return { type: "element", tagName: etiqueta, properties: propiedades, children: hijos };
}

/**
 * Suma una clase a un nodo hast, conservando las que ya tenga.
 * @param {{ properties: Record<string, unknown> }} nodo - el nodo.
 * @param {string} clase - la clase que se suma.
 */
function sumarClase(nodo, clase) {
  const actuales = nodo.properties.class;
  const lista = Array.isArray(actuales) ? actuales : String(actuales ?? "").split(" ");
  nodo.properties.class = [...lista.filter(Boolean), clase].join(" ");
}

// El bloque pierde su estilo (fondo, color y desborde los pone el CSS), cada token cambia su color por una clase y,
// si declara su fuente, el bloque va en un figure con el enlace a sus líneas en P1 como pie. Un bloque sin fuente
// sale igual, sin pie: la prueba de los artículos exige la fuente en cada uno.
export const TRANSFORMADOR_CLASES = {
  name: "clases-del-sistema-b",
  root(raiz) {
    const fuente = leerFuente(this.options.meta?.__raw);
    if (!fuente) {
      return raiz;
    }
    const enlace = elemento("a", { href: permalinkDeFuente(fuente) }, [
      { type: "text", value: `${fuente.ruta}#L${fuente.desde}-L${fuente.hasta}` },
    ]);
    const figura = elemento("figure", { class: CLASE_FRAGMENTO }, [
      ...raiz.children,
      elemento("figcaption", {}, [enlace]),
    ]);
    return { ...raiz, children: [figura] };
  },
  pre(nodo) {
    delete nodo.properties.style;
    sumarClase(nodo, CLASE_BLOQUE);
  },
  span(nodo) {
    const estilo = nodo.properties.style;
    if (typeof estilo !== "string") {
      return;
    }
    delete nodo.properties.style;
    const clase = claseDeEstilo(estilo);
    if (clase !== `${PREFIJO_CLASE}tinta`) {
      sumarClase(nodo, clase);
    }
  },
};
