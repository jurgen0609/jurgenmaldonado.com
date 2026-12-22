// Propósito : prueba la copia del CV oficial (ADR 0019): que una sin perder los textos del sitio, quite el contacto,
//             falle con un contacto distinto, conserve la verificación y detecte un desfase.
// Entradas  : CV de ejemplo armados en la prueba, en una carpeta temporal.
// Salidas   : el resultado de node --test.
// Ejecución : npm test; no toca el repo ni la fuente oficial, se puede repetir.

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import { sincronizarCv, unirCv } from "./copiar-cv.mjs";

const ENLACES = {
  correo: "contacto@example.com",
  perfilLinkedin: "https://www.linkedin.com/in/persona/",
  perfilGithub: "https://github.com/persona",
  sitio: "https://example.com",
};

const PUBLICO = {
  comun: {
    actualizado: "2026-12",
    contacto: {
      correo: "contacto@example.com",
      linkedin: "linkedin.com/in/persona",
      github: "github.com/persona",
      web: "example.com",
    },
    certificaciones: [{ id: "una" }, { id: "dos" }, { id: "nueva" }],
  },
  en: { resumen: "New summary." },
  es: { resumen: "Resumen nuevo." },
};

const propios = { pagina: { titulo: "CV" }, etiquetas: { resumen: "Resumen" }, sobreMi: { datos: [] } };
const ACTUAL = {
  comun: {
    certificaciones: [
      { id: "una", verificacion: "https://example.com/una" },
      { id: "dos", nombreEn: "Two" },
    ],
  },
  en: { resumen: "Old summary.", ...propios },
  es: { resumen: "Resumen viejo.", ...propios },
};

test("unirCv toma los textos de la fuente y conserva los propios del sitio", () => {
  const unido = unirCv(PUBLICO, ACTUAL, ENLACES);
  assert.deepEqual(Object.keys(unido), ["comun", "en", "es"]);
  assert.deepEqual(unido.es, { resumen: "Resumen nuevo.", ...propios });
});

test("unirCv quita el contacto y conserva la verificación y el nombre en inglés por id", () => {
  const { comun } = unirCv(PUBLICO, ACTUAL, ENLACES);
  assert.equal(comun.contacto, undefined);
  assert.deepEqual(comun.certificaciones, [
    { id: "una", verificacion: "https://example.com/una" },
    { id: "dos", nombreEn: "Two" },
    { id: "nueva" },
  ]);
});

test("unirCv falla con un contacto distinto o con un dato que el sitio no publica", () => {
  for (const cambio of [{ correo: "otro@example.com" }, { web: "otro.com" }, { telefono: "1" }]) {
    const publico = structuredClone(PUBLICO);
    Object.assign(publico.comun.contacto, cambio);
    assert.throws(() => unirCv(publico, ACTUAL, ENLACES), new RegExp(Object.keys(cambio)[0]));
  }
});

test("unirCv falla si al CV del sitio le falta un texto propio", () => {
  const actual = structuredClone(ACTUAL);
  delete actual.en.sobreMi;
  assert.throws(() => unirCv(PUBLICO, actual, ENLACES), /en: falta sobreMi/);
});

test("--comprobar detecta el desfase y deja de detectarlo después de copiar", async () => {
  const carpeta = mkdtempSync(path.join(tmpdir(), "copiar-cv-"));
  const fuente = path.join(carpeta, "publico.json");
  const destino = path.join(carpeta, "cv.json");
  writeFileSync(fuente, JSON.stringify(PUBLICO));
  writeFileSync(destino, JSON.stringify(ACTUAL));
  const opciones = { fuente, destino, enlaces: ENLACES };
  try {
    assert.equal(await sincronizarCv({ ...opciones, esComprobacion: true }), false);
    await sincronizarCv({ ...opciones, esComprobacion: false });
    assert.equal(await sincronizarCv({ ...opciones, esComprobacion: true }), true);
    assert.match(readFileSync(destino, "utf8"), /Resumen nuevo/);
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
});
