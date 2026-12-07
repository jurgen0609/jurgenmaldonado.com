// Propósito : prueba los datos estructurados de la persona: la referencia por @id, el inicio y Sobre mí.
// Entradas  : las funciones de src/i18n/persona.mjs y los perfiles de src/i18n/textos.mjs.
// Salidas   : el resultado de node --test.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  NOMBRE_PERSONA,
  datosEstructuradosDeSobreMi,
  datosEstructuradosDelInicio,
  referenciaPersona,
} from "../src/i18n/persona.mjs";
import { ENLACES } from "../src/i18n/textos.mjs";

const SITIO = "https://ejemplo.test/";
const SITIO_EN = "https://ejemplo.test/en/";
const ID_PERSONA = "https://ejemplo.test/#persona";
const IMAGEN = "https://ejemplo.test/_astro/jurgen.png";

test("la referencia a la persona tiene el mismo @id desde el inicio de cualquier idioma", () => {
  assert.deepEqual(referenciaPersona(SITIO), {
    "@type": "Person",
    "@id": ID_PERSONA,
    name: NOMBRE_PERSONA,
    url: SITIO,
  });
  assert.equal(referenciaPersona(SITIO_EN)["@id"], ID_PERSONA);
  assert.equal(referenciaPersona(SITIO_EN).url, SITIO_EN);
});

test("el inicio publica el sitio, editado por la persona, y la persona completa en su idioma", () => {
  const datos = JSON.parse(datosEstructuradosDelInicio({ idioma: "es", sitio: SITIO, imagen: IMAGEN }));
  const [sitio, persona] = datos["@graph"];
  assert.equal(sitio["@type"], "WebSite");
  assert.equal(sitio["@id"], "https://ejemplo.test/#sitio");
  assert.equal(sitio.url, SITIO);
  assert.deepEqual(sitio.inLanguage, ["es", "en"]);
  assert.deepEqual(sitio.publisher, { "@id": ID_PERSONA });
  assert.equal(persona["@id"], ID_PERSONA);
  assert.equal(persona.jobTitle, "Consultor senior de BI y datos");
  assert.equal(persona.image, IMAGEN);
  assert.equal(persona.address.addressLocality, "Lima");
  assert.deepEqual(persona.sameAs, [ENLACES.perfilLinkedin, ENLACES.perfilGithub]);
});

test("Sobre mí es una ProfilePage con la persona completa como entidad principal", () => {
  const url = "https://ejemplo.test/about/";
  const datos = JSON.parse(datosEstructuradosDeSobreMi({ idioma: "en", url, sitio: SITIO, imagen: IMAGEN }));
  assert.equal(datos["@type"], "ProfilePage");
  assert.equal(datos.url, url);
  assert.equal(datos.inLanguage, "en");
  assert.equal(datos.mainEntity["@id"], ID_PERSONA);
  assert.equal(datos.mainEntity.jobTitle, "Senior BI and data consultant");
  assert.equal(datos.mainEntity.image, IMAGEN);
});

test("un idioma que no existe corta los datos de la persona", () => {
  assert.throws(() => datosEstructuradosDelInicio({ idioma: "pt", sitio: SITIO, imagen: IMAGEN }), /Idioma inválido/);
});
