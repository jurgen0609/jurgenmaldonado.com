// Propósito : prueba la geometría de los mini gráficos de las etapas de P1: que cada barra y cada rectángulo quepa
//             en su lienzo, que haya uno por dato y que el sufijo de cada unidad salga bien en cada idioma.
// Entradas  : src/components/graficos/geometria.mjs y src/i18n/cifras.mjs.
// Salidas   : el resultado de node --test; falla si un elemento se sale del lienzo o falta uno.
// Ejecución : npm test; solo lee, se puede repetir.

import assert from "node:assert/strict";
import { test } from "node:test";

import { geometriaBarras, geometriaEstrella } from "../src/components/graficos/geometria.mjs";
import { sufijoDeUnidad } from "../src/i18n/cifras.mjs";

/**
 * Comprueba que un rectángulo quede dentro de su lienzo.
 * @param {{ x: number, y: number, ancho: number, alto: number }} rectangulo - el rectángulo.
 * @param {{ ancho: number, alto: number }} lienzo - el lienzo.
 * @returns {void}
 */
function assertDentro(rectangulo, lienzo) {
  assert.ok(rectangulo.x >= 0 && rectangulo.y >= 0, `fuera por arriba o la izquierda: ${JSON.stringify(rectangulo)}`);
  assert.ok(
    rectangulo.x + rectangulo.ancho <= lienzo.ancho + 0.1,
    `fuera por la derecha: ${JSON.stringify(rectangulo)}`,
  );
  assert.ok(rectangulo.y + rectangulo.alto <= lienzo.alto + 0.1, `fuera por abajo: ${JSON.stringify(rectangulo)}`);
}

test("las barras caben en el lienzo, una por valor, y la mayor llega al tope", () => {
  const valores = [207, 8995, 7934, 5, 0];
  const lienzo = geometriaBarras(valores);
  assert.equal(lienzo.barras.length, valores.length);
  for (const barra of lienzo.barras) {
    assertDentro(barra, lienzo);
    assert.ok(barra.alto >= 1, "una barra de un mes con pocos casos se dibuja igual");
  }
  assert.equal(lienzo.barras[1].y, 0);
});

test("una serie vacía no se dibuja", () => {
  assert.throws(() => geometriaBarras([]), /no tiene valores/);
});

for (const [hechos, dimensiones] of [
  [2, 7],
  [1, 4],
  [3, 9],
]) {
  test(`la estrella de ${hechos} hechos y ${dimensiones} dimensiones cabe en el lienzo`, () => {
    const lienzo = geometriaEstrella(hechos, dimensiones);
    assert.equal(lienzo.hechos.length, hechos);
    assert.equal(lienzo.dimensiones.length, dimensiones);
    for (const rectangulo of [...lienzo.hechos, ...lienzo.dimensiones]) {
      assertDentro(rectangulo, lienzo);
    }
  });
}

test("más hechos de los que entran en el centro no se dibujan", () => {
  assert.throws(() => geometriaEstrella(4, 7), /el máximo es 3/);
});

test("el sufijo de cada unidad sale con el espacio de cada idioma", () => {
  assert.equal(sufijoDeUnidad("porcentaje", "en"), "%");
  assert.equal(sufijoDeUnidad("porcentaje", "es"), " %");
  assert.equal(sufijoDeUnidad("horas", "en"), " h");
  assert.throws(() => sufijoDeUnidad("dias", "es"), /Unidad inválida/);
});
