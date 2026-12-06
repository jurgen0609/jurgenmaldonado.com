// Propósito : reúne la regla del método de How I work (ADR 0011) que su esquema no expresa: cada idioma nombra cada
//             evidencia y cada toolkit de la parte común, en el mismo orden.
// Entradas  : el contenido de src/content/metodo.json, ya leído; la usan el esquema de la colección y las pruebas.
// Salidas   : la función problemasDelMetodo.

/**
 * Lista lo que hace inválido al método aunque cumpla su esquema: un idioma con más o menos etiquetas de evidencia
 * que enlaces tiene el paso, o con más o menos toolkits que la parte común.
 * @param {object} metodo - el contenido de metodo.json.
 * @returns {string[]} un mensaje por diferencia; vacío si el método es válido.
 */
export function problemasDelMetodo(metodo) {
  const problemas = [];
  for (const idioma of ["en", "es"]) {
    metodo.comun.pasos.forEach((paso, posicion) => {
      const etiquetas = metodo[idioma].pasos[posicion]?.evidencias.length;
      if (etiquetas !== paso.evidencias.length) {
        problemas.push(
          `Método inválido en ${idioma}, paso ${paso.id}: ${etiquetas} etiquetas para ${paso.evidencias.length} enlaces`,
        );
      }
    });
    const filas = metodo[idioma].toolkits.filas.length;
    if (filas !== metodo.comun.toolkits.length) {
      problemas.push(
        `Método inválido en ${idioma}.toolkits: ${filas} filas para ${metodo.comun.toolkits.length} toolkits`,
      );
    }
  }
  return problemas;
}
