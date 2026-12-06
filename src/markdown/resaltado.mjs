// Propósito : define el resaltado de los fragmentos de código de los artículos (ADR 0012): un tema de Shiki cuyos
//             colores son los tokens del sistema B, y un transformador que cambia cada estilo en línea por una clase,
//             para que el HTML no lleve style y el modo claro y el oscuro salgan de tokens.css.
// Entradas  : los nombres de las variables de color de src/styles/tokens.css.
// Salidas   : la constante TEMA_CODIGO, el transformador TRANSFORMADOR_CLASES y la función claseDeEstilo.

const VARIABLE_FONDO = "--color-realce";
const VARIABLE_TEXTO = "--color-tinta";
// Un token de color se pinta con la clase tono-<variable sin el prefijo --color->, definida en Articulo.astro.
const PREFIJO_VARIABLE = "--color-";
const PREFIJO_CLASE = "tono-";
const PATRON_COLOR = /^color:var\(--color-([a-z-]+)\)$/;
export const CLASE_BLOQUE = "codigo";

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
 * Suma una clase a un nodo hast, conservando las que ya tenga.
 * @param {{ properties: Record<string, unknown> }} nodo - el nodo.
 * @param {string} clase - la clase que se suma.
 */
function sumarClase(nodo, clase) {
  const actuales = nodo.properties.class;
  const lista = Array.isArray(actuales) ? actuales : String(actuales ?? "").split(" ");
  nodo.properties.class = [...lista.filter(Boolean), clase].join(" ");
}

// El bloque pierde su estilo (fondo, color y desborde los pone el CSS) y cada token cambia su color por una clase.
export const TRANSFORMADOR_CLASES = {
  name: "clases-del-sistema-b",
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
