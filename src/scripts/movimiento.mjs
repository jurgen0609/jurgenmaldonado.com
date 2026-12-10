// Propósito : da el movimiento que depende de la pantalla: revela una vez cada bloque marcado con data-revelar al
//             entrar en pantalla y hace contar las cifras marcadas con data-cuenta hasta su valor.
// Entradas  : los elementos con data-revelar y con data-cuenta (y data-idioma, y data-decimales si la cifra tiene más
//             decimales que su número); la preferencia de movimiento.
// Salidas   : data-movimiento en la raíz y data-visible en cada bloque que entró. Sin este script, o con movimiento
//             reducido, no se marca nada y la página queda en su estado final.

import { decimalesDe, formatearCifra } from "../i18n/formato.mjs";

// Un bloque se revela cuando asoma una quinta parte, sin esperar al borde exacto de la pantalla.
const UMBRAL_VISIBLE = 0.2;
const MARGEN_VISIBLE = "0px 0px -8% 0px";
const DURACION_CUENTA = 1800;

/**
 * Curva de salida cúbica: arranca rápido y se posa en el valor final.
 * @param {number} avance - de 0 a 1.
 * @returns {number} el avance suavizado, de 0 a 1.
 */
function suavizar(avance) {
  return 1 - (1 - avance) ** 3;
}

/**
 * Devuelve los decimales con que se escribe una cifra: los que declara su fuente o los de su número.
 * @param {HTMLElement} cifra - el elemento con data-cuenta.
 * @returns {number} la cantidad de decimales.
 */
function decimalesDeLaCifra(cifra) {
  const declarados = cifra.dataset.decimales;
  return declarados === undefined ? decimalesDe(Number(cifra.dataset.cuenta)) : Number(declarados);
}

/**
 * Hace contar una cifra desde 0 hasta su valor, con el formato de su idioma y su ancho final fijo.
 * @param {HTMLElement} cifra - el elemento con data-cuenta y data-idioma.
 * @returns {void}
 */
function contar(cifra) {
  const valor = Number(cifra.dataset.cuenta);
  const idioma = cifra.dataset.idioma ?? "en";
  const decimales = decimalesDeLaCifra(cifra);
  const inicio = performance.now();
  const avanzar = (ahora = inicio) => {
    const avance = Math.min(1, (ahora - inicio) / DURACION_CUENTA);
    cifra.textContent = formatearCifra(valor * suavizar(avance), idioma, decimales);
    if (avance < 1) {
      requestAnimationFrame(avanzar);
    }
  };
  avanzar();
}

/**
 * Prepara una cifra para contar: fija su ancho final, para que el texto de al lado no se mueva, y la pone en 0.
 * @param {HTMLElement} cifra - el elemento con data-cuenta.
 * @returns {void}
 */
function prepararCifra(cifra) {
  cifra.style.display = "inline-block";
  cifra.style.minWidth = `${cifra.getBoundingClientRect().width}px`;
  cifra.textContent = formatearCifra(0, cifra.dataset.idioma ?? "en", decimalesDeLaCifra(cifra));
}

const esMovimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!esMovimientoReducido && "IntersectionObserver" in window) {
  document.documentElement.dataset.movimiento = "activo";
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (!entrada.isIntersecting || !(entrada.target instanceof HTMLElement)) {
          continue;
        }
        observador.unobserve(entrada.target);
        if (entrada.target.dataset.cuenta === undefined) {
          entrada.target.dataset.visible = "";
        } else {
          contar(entrada.target);
        }
      }
    },
    { threshold: UMBRAL_VISIBLE, rootMargin: MARGEN_VISIBLE },
  );
  for (const bloque of document.querySelectorAll("[data-revelar]")) {
    observador.observe(bloque);
  }
  for (const cifra of document.querySelectorAll("[data-cuenta]")) {
    if (cifra instanceof HTMLElement) {
      prepararCifra(cifra);
      observador.observe(cifra);
    }
  }
}
