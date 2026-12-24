// Propósito : prueba el contenido del inicio y de los proyectos: que cada cifra de P1 coincida con su evidencia, que
//             las series cuadren con esas cifras, que cada marcador y cada cifra de un proyecto exista en P1 o en P3 y
//             que los textos no escriban una de esas cifras a mano. La evidencia de P3 la prueba datos-p3.test.mjs.
// Entradas  : src/datos/p1.json, src/datos/p3.json, src/content/inicio.json y src/content/proyectos/*.json del repo.
// Salidas   : el resultado de node --test; falla si una cifra no coincide con su evidencia.
// Ejecución : npm test; solo lee, se puede repetir. La comparación con el repo de P1 la hace el gate local.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { armarBarras } from "../src/i18n/barras.mjs";
import { cifraDeProyecto, formatearCifra, rellenar, sufijoDeUnidad, vistaDeCifra } from "../src/i18n/cifras.mjs";
import { COMMIT_P1, COMMIT_R8, RUTA_DATOS_P1, numeroDeMuestra } from "./datos-p1.mjs";
import { RUTA_DATOS_P3 } from "./datos-p3.mjs";

const DATOS_P1 = JSON.parse(readFileSync(RUTA_DATOS_P1, "utf8"));
const CIFRAS = Object.entries(DATOS_P1.cifras);
const DATOS_P3 = JSON.parse(readFileSync(RUTA_DATOS_P3, "utf8"));
const IDS_DE_PROYECTO = [...Object.keys(DATOS_P1.cifras), ...Object.keys(DATOS_P3.cifras)];
const INICIO = JSON.parse(readFileSync(new URL("../src/content/inicio.json", import.meta.url), "utf8"));
const CARPETA_PROYECTOS = new URL("../src/content/proyectos/", import.meta.url);
const PROYECTOS = readdirSync(CARPETA_PROYECTOS)
  .filter((archivo) => archivo.endsWith(".json"))
  .map((archivo) => ({
    nombre: archivo,
    ...JSON.parse(readFileSync(new URL(archivo, CARPETA_PROYECTOS), "utf8")),
  }));
// Todo contenido con textos en los dos idiomas: el inicio y cada proyecto.
const CONTENIDOS = [{ nombre: "inicio.json", en: INICIO.en, es: INICIO.es }, ...PROYECTOS];
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Calcula el valor que una evidencia prueba, según su forma.
 * @param {object} evidencia - la evidencia de una cifra en p1.json.
 * @param {number} valor - el valor publicado, para saber si se redondeó hacia abajo.
 * @returns {number} el valor que la evidencia sostiene.
 */
function valorDeEvidencia(evidencia, valor) {
  if ("muestra" in evidencia) {
    return numeroDeMuestra(evidencia.muestra, evidencia.formato);
  }
  if ("conteo" in evidencia) {
    return evidencia.conteo;
  }
  if ("sumandos" in evidencia) {
    return evidencia.sumandos.reduce((total, sumando) => total + sumando, 0);
  }
  return Number.isInteger(valor) ? Math.floor(evidencia.crudo) : evidencia.crudo;
}

test("p1.json sale del commit fijado de P1", () => {
  assert.equal(DATOS_P1.origen.commit, COMMIT_P1);
});

test("solo el total de ADR y las cifras del reporte reconstruido se leen en otro commit de P1", () => {
  const conCommitPropio = Object.entries(DATOS_P1.cifras)
    .filter(([, { evidencia }]) => evidencia.commit)
    .map(([id, { evidencia }]) => [id, evidencia.commit]);
  assert.deepEqual(conCommitPropio, [
    ["pctSlaMayo", COMMIT_R8],
    ["backlogCierre", COMMIT_R8],
    ["pctSlaSinCambio", COMMIT_R8],
    ["pctSlaConCambio", COMMIT_R8],
    ["pctConCambio", COMMIT_R8],
    ["pctEsperaUsuario", COMMIT_R8],
    ["adrs", COMMIT_R8],
  ]);
});

for (const [id, { valor, evidencia }] of CIFRAS) {
  test(`la cifra ${id} coincide con su evidencia en P1`, () => {
    assert.equal(typeof valor, "number");
    if ("cita" in evidencia) {
      assert.ok(evidencia.cita.includes(evidencia.muestra), `la muestra no está en la cita de ${id}`);
    }
    assert.equal(valorDeEvidencia(evidencia, valor), valor);
  });
}

test("el % en SLA del inicio y el de la cifra de control son K1 sobre dos poblaciones de resueltos", () => {
  const { pctSla, enSlaPeriodo, resueltosPeriodo, pctSlaControl, enSlaResueltosLog, incidentesResueltosLog } =
    DATOS_P1.cifras;
  // pctSla: los resueltos de marzo a mayo de 2016; pctSlaControl: los resueltos de todo el log. Un decimal.
  const redondear = (parte, total) => Math.round((parte.valor / total.valor) * 1000) / 10;
  assert.equal(redondear(enSlaPeriodo, resueltosPeriodo), pctSla.valor);
  assert.equal(redondear(enSlaResueltosLog, incidentesResueltosLog), pctSlaControl.valor);
});

test("las reglas de la serie cuadran con las cifras de calidad", () => {
  const { reglas } = DATOS_P1.series;
  assert.equal(reglas.length, DATOS_P1.cifras.reglas.valor);
  assert.equal(reglas.filter((regla) => regla.avisa).length, DATOS_P1.cifras.reglasAvisa.valor);
});

test("el tiempo en cola más el de espera da el tiempo que no es trabajo", () => {
  const { pctCola, pctEspera, pctNoTrabajo } = DATOS_P1.cifras;
  // Las tres cifras vienen con un decimal: la suma se redondea a un decimal para evitar el error de coma flotante.
  const suma = Math.round((pctCola.valor + pctEspera.valor) * 10) / 10;
  assert.equal(suma, pctNoTrabajo.valor);
});

test("las capas del gate de la serie cuadran con la cifra y todas están en OK", () => {
  const { capasGate } = DATOS_P1.series;
  assert.equal(capasGate.length, DATOS_P1.cifras.capasGate.valor);
  assert.deepEqual(
    capasGate.filter((capa) => capa.veredicto !== "OK"),
    [],
  );
});

test("la serie mensual de incidentes no está vacía y viene en orden", () => {
  const meses = DATOS_P1.series.abiertosPorMes.map((fila) => fila.mes);
  assert.ok(meses.length > 0);
  assert.deepEqual(meses, [...meses].sort());
});

/**
 * Reduce un valor del contenido a su forma: las claves de cada objeto y el largo de cada lista, sin los textos.
 * @param {unknown} valor - un nodo del contenido.
 * @returns {unknown} la forma del nodo.
 */
function formaDe(valor) {
  if (Array.isArray(valor)) {
    return valor.map(formaDe);
  }
  if (valor && typeof valor === "object") {
    return Object.fromEntries(Object.entries(valor).map(([clave, hijo]) => [clave, formaDe(hijo)]));
  }
  return typeof valor;
}

/**
 * Lista los textos del contenido con su ruta, para comparar los dos idiomas campo a campo.
 * @param {unknown} valor - un nodo del contenido.
 * @param {string} ruta - la ruta del nodo.
 * @returns {[string, string][]} pares de ruta y texto.
 */
function listarTextos(valor, ruta = "") {
  if (typeof valor === "string") {
    return [[ruta, valor]];
  }
  if (valor && typeof valor === "object") {
    return Object.entries(valor).flatMap(([clave, hijo]) => listarTextos(hijo, `${ruta}.${clave}`));
  }
  return [];
}

const marcadoresDe = (texto) => [...texto.matchAll(/\{(\w+)\}/g)].map((coincidencia) => coincidencia[1]).sort();

test("el inicio y cada proyecto tienen la misma forma en inglés y en español", () => {
  assert.deepEqual(Object.keys(INICIO).sort(), ["en", "es"]);
  assert.ok(PROYECTOS.length > 0, "la colección proyectos no tiene archivos");
  for (const { nombre, en, es } of CONTENIDOS) {
    assert.deepEqual(formaDe(es), formaDe(en), `forma distinta entre idiomas en ${nombre}`);
  }
});

test("ningún id de cifra se repite entre P1 y P3", () => {
  assert.equal(new Set(IDS_DE_PROYECTO).size, IDS_DE_PROYECTO.length);
});

test("cada texto lleva los mismos marcadores en los dos idiomas, y cada marcador es una cifra de un proyecto", () => {
  for (const { nombre, en, es } of CONTENIDOS) {
    const textosEs = new Map(listarTextos(es));
    for (const [ruta, textoEn] of listarTextos(en)) {
      const donde = `${nombre}${ruta}`;
      assert.deepEqual(marcadoresDe(textosEs.get(ruta)), marcadoresDe(textoEn), `marcadores distintos en ${donde}`);
      for (const id of marcadoresDe(textoEn)) {
        assert.ok(IDS_DE_PROYECTO.includes(id), `{${id}} no es una cifra de un proyecto, en ${donde}`);
      }
    }
  }
});

test("cada cifra, cada total y cada barra de un proyecto es una cifra de un proyecto", () => {
  for (const { nombre, comun } of PROYECTOS) {
    const barras = comun.hallazgos?.filas.flatMap((hallazgo) => hallazgo.barras) ?? [];
    const ids = [...comun.cifras, ...barras].flatMap((cifra) => [cifra.id, ...(cifra.total ? [cifra.total] : [])]);
    for (const id of ids) {
      assert.ok(IDS_DE_PROYECTO.includes(id), `${id} no es una cifra de un proyecto, en ${nombre}`);
    }
  }
});

test("cada hallazgo de un proyecto tiene una etiqueta por barra en los dos idiomas", () => {
  for (const { nombre, comun, en, es } of PROYECTOS) {
    comun.hallazgos?.filas.forEach((hallazgo, posicion) => {
      for (const textos of [en, es]) {
        assert.equal(
          textos.hallazgos.filas[posicion].etiquetas.length,
          hallazgo.barras.length,
          `${nombre}, ${posicion}`,
        );
      }
    });
  }
});

test("ninguna cifra de P1 de dos o más dígitos está escrita a mano en el contenido", () => {
  const cifrasLargas = CIFRAS.map(([, { valor }]) => valor).filter(
    (valor) => String(valor).replace(".", "").length > 1,
  );
  // Una cifra a mano puede venir con el formato del sitio o con el de es-ES, que escribe P1.
  const formas = cifrasLargas.flatMap((valor) => [
    formatearCifra(valor, "es"),
    new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 }).format(valor),
  ]);
  // Los datos de About salen del CV, con su respaldo, y los prueba cv.test.mjs: «20 dashboards» no es el total de ADR.
  const textos = CONTENIDOS.flatMap(({ nombre, en, es }) =>
    [...listarTextos(en), ...listarTextos(es)]
      .filter(([ruta]) => !ruta.includes(".sobreMi.datos."))
      .map(([ruta, texto]) => [`${nombre}${ruta}`, texto]),
  );
  for (const [ruta, texto] of textos) {
    for (const forma of formas) {
      // Un porcentaje como «el 10 % más lento» describe un percentil, no una cifra de P1.
      const patron = new RegExp(`(^|[^\\d.,])${escaparRegex(forma)}(?!\\d|\\s?%)`);
      assert.ok(!patron.test(texto), `${forma} a mano en ${ruta}`);
    }
  }
});

test("ninguna cifra de P3 de dos o más dígitos está escrita a mano en su caso", () => {
  const formas = Object.keys(DATOS_P3.cifras)
    .map(cifraDeProyecto)
    .filter(({ valor }) => String(valor).replace(".", "").length > 1)
    .map(({ valor, decimales }) => formatearCifra(valor, "es", decimales));
  const { en, es } = PROYECTOS.find((proyecto) => proyecto.nombre === "itsm-data-agent.json");
  for (const [ruta, texto] of [...listarTextos(en), ...listarTextos(es)]) {
    for (const forma of formas) {
      const patron = new RegExp(`(^|[^\\d.,{}\\w])${escaparRegex(forma)}(?!\\d|\\s?%)`);
      assert.ok(!patron.test(texto), `${forma} a mano en itsm-data-agent.json${ruta}`);
    }
  }
});

test("una cifra de P3 conserva los decimales de su fuente al rellenar, igual en los dos idiomas", () => {
  for (const idioma of ["en", "es"]) {
    assert.equal(rellenar("{p3CostoPregunta} USD", idioma), "0.00060 USD");
    assert.equal(rellenar("{p3CostoTotal}", idioma), "0.0357");
  }
  assert.equal(vistaDeCifra({ id: "p3Aciertos", total: "p3Preguntas" }, "es").sufijo, " de 60");
  assert.equal(vistaDeCifra({ id: "p3Aciertos", total: "p3Preguntas" }, "en").sufijo, " of 60");
});

test("las cifras salen con el estándar en los dos idiomas", () => {
  for (const idioma of ["en", "es"]) {
    assert.equal(formatearCifra(141712, idioma), "141,712");
  }
  assert.equal(formatearCifra(66.2, "es"), "66.2");
  assert.equal(formatearCifra(1901, "es"), "1,901");
  assert.equal(formatearCifra(-2350, "es"), "\u22122,350");
  assert.equal(rellenar("{eventos} eventos", "es"), "141,712 eventos");
  assert.throws(() => formatearCifra(1, "pt"), /Idioma inválido/);
});

test("las barras de un hallazgo se miden sobre su escala", () => {
  const porcentaje = armarBarras({ tipo: "barras", escala: "porcentaje", barras: [{ id: "pctSla" }] }, ["a"], "en");
  assert.equal(porcentaje[0].ancho, `${DATOS_P1.cifras.pctSla.valor.toFixed(2)}%`);
  const maximo = armarBarras(
    { tipo: "barras", escala: "maximo", barras: [{ id: "medianaHoras", unidad: "horas" }, { id: "mediaHoras" }] },
    ["a", "b"],
    "es",
  );
  assert.equal(maximo[1].ancho, "100.00%");
  assert.equal(
    maximo[0].texto,
    `${formatearCifra(DATOS_P1.cifras.medianaHoras.valor, "es")}${sufijoDeUnidad("horas", "es")}`,
  );
});
