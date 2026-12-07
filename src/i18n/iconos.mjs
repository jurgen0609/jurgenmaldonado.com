// Propósito : reúne los íconos de trazo del sitio, dibujados en una grilla de 24 por 24, y los entrega por su nombre.
// Entradas  : ninguna; los nombres los usan inicio.json (datos de About), capacidades.json y el contacto.
// Salidas   : la lista NOMBRES_DE_ICONOS, que valida el esquema de las colecciones, y la función trazoDeIcono.

// El trazo de cada ícono como atributo d de un path: un ícono nuevo se suma aquí y queda disponible en el esquema.
const ICONOS = {
  equipo: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6",
  globo:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z",
  medalla: "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 13.9L7 22l5-3 5 3-1.5-8.1",
  pizarra: "M3 4h18v12H3zM8 20h8M12 16v4",
  reloj: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2",
  ingesta: "M12 3v12M7 10l5 5 5-5M4 21h16",
  escudo: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  estrella: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v6M12 15v6M3 12h6M15 12h6",
  barras: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  rama: "M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9",
  libro: "M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z",
  chispa: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16v4M17 18h4",
  github:
    "M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21",
  linkedin:
    "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z",
  correo: "M3 5h18v14H3zM3 6l9 7 9-7",
};

export const NOMBRES_DE_ICONOS = /** @type {[string, ...string[]]} */ (Object.keys(ICONOS));

/**
 * Devuelve el trazo de un ícono por su nombre.
 * @param {string} nombre - el nombre del ícono, uno de NOMBRES_DE_ICONOS.
 * @returns {string} el atributo d del path del ícono.
 * @throws {Error} si el sitio no tiene un ícono con ese nombre.
 */
export function trazoDeIcono(nombre) {
  if (!Object.hasOwn(ICONOS, nombre)) {
    throw new Error(`Ícono inválido: ${nombre}`);
  }
  return ICONOS[/** @type {keyof typeof ICONOS} */ (nombre)];
}
