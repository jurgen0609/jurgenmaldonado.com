// Propósito : calcula en el build la geometría de los mini gráficos de las etapas de P1, para dibujarlos como SVG
//             sin JavaScript en el navegador: las barras de incidentes por mes y el esquema en estrella.
// Entradas  : las series y cifras de src/datos/p1.json que les pasa cada componente.
// Salidas   : las funciones geometriaBarras y geometriaEstrella.

// Lienzo de los mini gráficos, en unidades del viewBox; el ancho es el de la columna de prueba.
export const ANCHO_GRAFICO = 208;
const ALTO_BARRAS = 56;
const SEPARACION_BARRAS = 4;
// La barra de un mes con muy pocos casos se dibuja igual, para que el mes no parezca vacío.
const ALTO_MINIMO_BARRA = 1;
export const ALTO_ESTRELLA = 72;
const CENTRO_ESTRELLA = { x: ANCHO_GRAFICO / 2, y: ALTO_ESTRELLA / 2 };
// Cada hecho es un poco más chico que el anterior, apilado bajo el principal.
const HECHO_PRINCIPAL = { ancho: 56, alto: 20, y: 26 };
const REDUCCION_HECHO = { ancho: 16, alto: 6 };
const SEPARACION_HECHOS = 4;
const MAXIMO_HECHOS = 3;
const DIMENSION_LATERAL = { ancho: 24, alto: 12, margen: 8 };
const DIMENSION_SUPERIOR = { ancho: 24, alto: 8 };
const BORDE_DIMENSIONES = 4;

/**
 * Redondea a un decimal, para que el SVG no cargue decimales que no se ven.
 * @param {number} valor - la coordenada.
 * @returns {number} la coordenada con un decimal como máximo.
 */
function redondear(valor) {
  return Math.round(valor * 10) / 10;
}

/**
 * Calcula las barras de una serie: el mismo ancho para todas y la altura proporcional al máximo.
 * @param {number[]} valores - un valor por barra, en orden.
 * @returns {{ ancho: number, alto: number, barras: { x: number, y: number, ancho: number, alto: number }[] }}
 *   el lienzo y una barra por valor.
 * @throws {Error} si la serie está vacía.
 */
export function geometriaBarras(valores) {
  if (valores.length === 0) {
    throw new Error("Serie inválida en geometriaBarras: no tiene valores");
  }
  const maximo = Math.max(...valores);
  const anchoBarra = (ANCHO_GRAFICO - SEPARACION_BARRAS * (valores.length - 1)) / valores.length;
  const barras = valores.map((valor, orden) => {
    const alto = Math.max(ALTO_MINIMO_BARRA, (valor / maximo) * ALTO_BARRAS);
    return {
      x: redondear(orden * (anchoBarra + SEPARACION_BARRAS)),
      y: redondear(ALTO_BARRAS - alto),
      ancho: redondear(anchoBarra),
      alto: redondear(alto),
    };
  });
  return { ancho: ANCHO_GRAFICO, alto: ALTO_BARRAS, barras };
}

/**
 * Reparte posiciones verticales parejas para las dimensiones de un lado.
 * @param {number} cantidad - las dimensiones de ese lado.
 * @returns {number[]} la coordenada y de cada una.
 */
function alturasDeLado(cantidad) {
  const recorrido = ALTO_ESTRELLA - DIMENSION_LATERAL.alto - 2 * BORDE_DIMENSIONES;
  if (cantidad === 1) {
    return [CENTRO_ESTRELLA.y - DIMENSION_LATERAL.alto / 2];
  }
  return Array.from({ length: cantidad }, (_, orden) => BORDE_DIMENSIONES + (orden * recorrido) / (cantidad - 1));
}

/**
 * Calcula un esquema en estrella: los hechos apilados al centro y las dimensiones a los lados, unidas al centro.
 * Con una cantidad impar de dimensiones, la que sobra va arriba.
 * @param {number} hechos - la cantidad de tablas de hechos.
 * @param {number} dimensiones - la cantidad de dimensiones.
 * @returns {{ ancho: number, alto: number, centro: { x: number, y: number },
 *   hechos: { x: number, y: number, ancho: number, alto: number }[],
 *   dimensiones: { x: number, y: number, ancho: number, alto: number, destino: { x: number, y: number } }[] }}
 *   el lienzo, el centro de las líneas y los rectángulos.
 * @throws {Error} si los hechos no entran en el centro.
 */
export function geometriaEstrella(hechos, dimensiones) {
  if (hechos < 1 || hechos > MAXIMO_HECHOS) {
    throw new Error(`Cantidad de hechos inválida en geometriaEstrella: ${hechos}, el máximo es ${MAXIMO_HECHOS}`);
  }
  const tamanos = Array.from({ length: hechos }, (_, orden) => ({
    ancho: HECHO_PRINCIPAL.ancho - orden * REDUCCION_HECHO.ancho,
    alto: HECHO_PRINCIPAL.alto - orden * REDUCCION_HECHO.alto,
  }));
  // Si la pila no entra desde la altura del hecho principal, sube lo justo para que entre en el lienzo.
  const altoPila = tamanos.reduce((total, tamano) => total + tamano.alto, 0) + SEPARACION_HECHOS * (hechos - 1);
  let y = Math.min(HECHO_PRINCIPAL.y, ALTO_ESTRELLA - altoPila);
  const rectangulosHechos = tamanos.map(({ ancho, alto }) => {
    const rectangulo = { x: CENTRO_ESTRELLA.x - ancho / 2, y, ancho, alto };
    y += alto + SEPARACION_HECHOS;
    return rectangulo;
  });
  const hayDeArriba = dimensiones % 2 === 1;
  const porLado = (dimensiones - Number(hayDeArriba)) / 2;
  const lateral = (x, yDimension) => ({
    x,
    y: redondear(yDimension),
    ancho: DIMENSION_LATERAL.ancho,
    alto: DIMENSION_LATERAL.alto,
    destino: { x: x + DIMENSION_LATERAL.ancho / 2, y: redondear(yDimension + DIMENSION_LATERAL.alto / 2) },
  });
  const xDerecha = ANCHO_GRAFICO - DIMENSION_LATERAL.margen - DIMENSION_LATERAL.ancho;
  const rectangulosDimensiones = [
    ...alturasDeLado(porLado).map((yDimension) => lateral(DIMENSION_LATERAL.margen, yDimension)),
    ...alturasDeLado(porLado).map((yDimension) => lateral(xDerecha, yDimension)),
  ];
  if (hayDeArriba) {
    rectangulosDimensiones.push({
      x: CENTRO_ESTRELLA.x - DIMENSION_SUPERIOR.ancho / 2,
      y: 0,
      ancho: DIMENSION_SUPERIOR.ancho,
      alto: DIMENSION_SUPERIOR.alto,
      destino: { x: CENTRO_ESTRELLA.x, y: DIMENSION_SUPERIOR.alto / 2 },
    });
  }
  return {
    ancho: ANCHO_GRAFICO,
    alto: ALTO_ESTRELLA,
    centro: CENTRO_ESTRELLA,
    hechos: rectangulosHechos,
    dimensiones: rectangulosDimensiones,
  };
}
