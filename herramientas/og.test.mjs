// Propósito : prueba el armado de las tarjetas para redes y su huella, sin navegador.
// Entradas  : las funciones de herramientas/og.mjs, src/content/inicio.json y las fuentes de node_modules.
// Salidas   : el resultado de node --test.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import { armarTarjeta, escaparHtml, huellaDe, tarjetasDelSitio } from "./og.mjs";
import { MEDIDAS_OG } from "../src/i18n/textos.mjs";

const INICIO = JSON.parse(readFileSync(path.join(import.meta.dirname, "..", "src", "content", "inicio.json"), "utf8"));
const INSUMOS = {
  idioma: "es",
  ubicacion: "Analista, Lima",
  titular: 'Datos <que> cuadran & "cierran"',
  nombre: "Persona de prueba",
  dominio: "ejemplo.test",
  tokens: ":root{--color-fondo:#000}",
  fuentes: [{ familia: "Familia", pesos: "100 900", base64: "AAAA" }],
};

test("el texto de la tarjeta escapa los caracteres especiales del HTML", () => {
  assert.equal(escaparHtml('a & b < c > d "e"'), "a &amp; b &lt; c &gt; d &quot;e&quot;");
});

test("la tarjeta lleva su idioma, sus textos escapados, los tokens y cada fuente en línea", () => {
  const html = armarTarjeta(INSUMOS);
  assert.ok(html.includes('<html lang="es">'));
  assert.ok(html.includes("<h1>Datos &lt;que&gt; cuadran &amp; &quot;cierran&quot;</h1>"));
  assert.ok(html.includes(">Analista, Lima<"));
  assert.ok(html.includes(">Persona de prueba<"));
  assert.ok(html.includes(">ejemplo.test<"));
  assert.ok(html.includes(":root{--color-fondo:#000}"));
  assert.ok(html.includes('font-family:"Familia";src:url(data:font/woff2;base64,AAAA) format("woff2")'));
  assert.ok(html.includes(`width:${MEDIDAS_OG.ancho}px;height:${MEDIDAS_OG.alto}px`));
});

test("la huella es estable con los mismos insumos y cambia con cualquier texto", () => {
  const tarjetas = { en: armarTarjeta({ ...INSUMOS, idioma: "en" }), es: armarTarjeta(INSUMOS) };
  assert.equal(huellaDe(tarjetas), huellaDe({ es: tarjetas.es, en: tarjetas.en }));
  const otroTitular = { ...tarjetas, es: armarTarjeta({ ...INSUMOS, titular: "Otro titular" }) };
  assert.notEqual(huellaDe(otroTitular), huellaDe(tarjetas));
});

test("las tarjetas del sitio repiten el rol y el titular del inicio, con el dominio del sitio", () => {
  const tarjetas = tarjetasDelSitio();
  assert.deepEqual(Object.keys(tarjetas).sort(), ["en", "es"]);
  for (const [idioma, html] of Object.entries(tarjetas)) {
    const { ubicacion, titular } = INICIO[idioma].resumen;
    assert.ok(html.includes(`<h1>${escaparHtml(titular)}</h1>`), `falta el titular de ${idioma}`);
    assert.ok(html.includes(`>${escaparHtml(ubicacion)}<`), `falta el rol de ${idioma}`);
    assert.ok(html.includes(">jurgenmaldonado.com<"), `falta el dominio en ${idioma}`);
    assert.ok(!html.includes("\r"), `la tarjeta de ${idioma} lleva fin de línea de Windows`);
  }
});
