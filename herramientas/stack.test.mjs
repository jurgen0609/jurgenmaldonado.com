// Propósito : prueba los datos del stack del inicio y sus logos: que cada herramienta tenga logo o sigla, que cada
//             logo tenga su licencia y que el color de cada logo de una sola tinta contraste con el fondo del modo.
// Entradas  : src/datos/stack.json, src/assets/logos/ con fuentes.json, src/content/inicio.json y
//             diseno/tokens.json del repo.
// Salidas   : el resultado de node --test; falla si falta o sobra un logo, o si uno no alcanza 3:1.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import { paletasPorModo, razonContraste } from "./contraste.mjs";
import { RUTA_TOKENS } from "./tokens.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const CARPETA_LOGOS = path.join(RAIZ, "src", "assets", "logos");
const leerJson = (ruta) => JSON.parse(readFileSync(path.join(RAIZ, ruta), "utf8"));
const STACK = leerJson("src/datos/stack.json");
const FUENTES = leerJson("src/assets/logos/fuentes.json");
const INICIO = leerJson("src/content/inicio.json");
const PALETAS = paletasPorModo(JSON.parse(readFileSync(RUTA_TOKENS, "utf8")));
const HERRAMIENTAS = STACK.grupos.flatMap((grupo) => grupo.herramientas);
const IDIOMAS = ["en", "es"];
const MODOS = ["oscuro", "claro"];
// Un logo se dibuja sobre el panel del stack (superficie) y sobre las fichas de la vista completa (fondo).
const FONDOS_DEL_LOGO = ["fondo", "superficie"];
// WCAG 1.4.11: una marca gráfica que identifica algo pide 3:1 contra lo que la rodea.
const MINIMO_LOGO = 3;
const TOTAL_HERRAMIENTAS = 42;
const TOTAL_PRACTICAS = 9;
// Las fichas de herramientas del hero: las de siempre y las que se suman en pantalla ancha.
const TOTAL_DESTACADAS = 12;

/**
 * Lista los archivos de un logo: uno para los dos modos, o uno por modo.
 * @param {string} logo - el nombre base del logo en stack.json.
 * @returns {Record<string, string>} el archivo de cada modo.
 */
function archivosDelLogo(logo) {
  if (existsSync(path.join(CARPETA_LOGOS, `${logo}.svg`))) {
    return { oscuro: `${logo}.svg`, claro: `${logo}.svg` };
  }
  return { oscuro: `${logo}-oscuro.svg`, claro: `${logo}-claro.svg` };
}

test("el stack tiene las herramientas y prácticas del canvas", () => {
  assert.equal(HERRAMIENTAS.length, TOTAL_HERRAMIENTAS);
  assert.equal(STACK.practicas.length, TOTAL_PRACTICAS);
});

test("las destacadas del hero son 12 herramientas distintas del stack, cada una con logo", () => {
  const logosDelStack = HERRAMIENTAS.map((herramienta) => herramienta.logo).filter(Boolean);
  const destacadas = [...STACK.destacadas, ...STACK.destacadasEnPantallaAncha];
  assert.equal(destacadas.length, TOTAL_DESTACADAS);
  assert.equal(new Set(destacadas).size, TOTAL_DESTACADAS);
  for (const logo of destacadas) {
    assert.ok(logosDelStack.includes(logo), `${logo} no es el logo de una herramienta del stack`);
  }
});

test("cada grupo del stack tiene su nombre en los dos idiomas", () => {
  for (const idioma of IDIOMAS) {
    assert.deepEqual(STACK.grupos.map((grupo) => grupo.id).sort(), Object.keys(INICIO[idioma].stack.grupos).sort());
  }
});

test("cada herramienta lleva logo o sigla, no las dos, y su detalle en los dos idiomas", () => {
  for (const herramienta of HERRAMIENTAS) {
    assert.ok(Boolean(herramienta.logo) !== Boolean(herramienta.sigla), herramienta.nombre);
    for (const idioma of IDIOMAS) {
      assert.ok(herramienta.detalle[idioma], `${herramienta.nombre} sin detalle en ${idioma}`);
    }
  }
});

test("cada práctica tiene nombre y detalle en los dos idiomas", () => {
  for (const practica of STACK.practicas) {
    for (const idioma of IDIOMAS) {
      assert.ok(practica.nombre[idioma] && practica.detalle[idioma], practica.nombre.en);
    }
  }
});

test("los logos en disco son exactamente los que usa el stack, y cada uno tiene su fuente", () => {
  const usados = new Set(
    HERRAMIENTAS.filter((herramienta) => herramienta.logo).flatMap((herramienta) =>
      Object.values(archivosDelLogo(herramienta.logo)),
    ),
  );
  const enDisco = readdirSync(CARPETA_LOGOS).filter((archivo) => archivo.endsWith(".svg"));
  assert.deepEqual(enDisco.sort(), [...usados].sort());
  assert.deepEqual(Object.keys(FUENTES.logos).sort(), [...usados].sort());
  for (const fuente of Object.values(FUENTES.logos)) {
    assert.ok(fuente in FUENTES.fuentes, `fuente desconocida: ${fuente}`);
  }
});

test("un logo de una sola tinta contrasta 3:1 con el fondo de su modo", () => {
  for (const herramienta of HERRAMIENTAS.filter((elegida) => elegida.logo)) {
    for (const [modo, archivo] of Object.entries(archivosDelLogo(herramienta.logo))) {
      const color = readFileSync(path.join(CARPETA_LOGOS, archivo), "utf8").match(
        /^<svg fill="(#[0-9A-Fa-f]{6})"/,
      )?.[1];
      if (!color) {
        continue;
      }
      for (const fondo of FONDOS_DEL_LOGO) {
        const razon = razonContraste(color, PALETAS[modo][fondo]);
        assert.ok(razon >= MINIMO_LOGO, `${archivo} sobre ${fondo} en ${modo}: ${razon.toFixed(2)}`);
      }
    }
  }
});

test("los dos modos existen en la paleta", () => {
  assert.deepEqual(Object.keys(PALETAS).sort(), [...MODOS].sort());
});
