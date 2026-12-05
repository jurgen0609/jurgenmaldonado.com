// Propósito : da vida al panel del stack en el navegador: muestra las pestañas, las maneja con clic y teclado según
//             el patrón de pestañas de WAI-ARIA, mueve su indicador y hace que una luz tenue siga al puntero.
// Entradas  : el panel marcado con data-stack, con su lista data-pestanas y su indicador data-indicador.
// Salidas   : las pestañas visibles y funcionando; sin este script se ve la vista completa.

const TECLAS_DE_PASO = { ArrowRight: 1, ArrowLeft: -1 };

/**
 * Mueve el indicador bajo una pestaña, con transform para no recalcular el diseño.
 * @param {HTMLElement} indicador - la línea bajo la pestaña activa.
 * @param {HTMLElement} pestana - la pestaña activa.
 * @returns {void}
 */
function moverIndicador(indicador, pestana) {
  indicador.style.transform = `translateX(${pestana.offsetLeft}px) scaleX(${pestana.offsetWidth})`;
}

/**
 * Activa una pestaña: muestra su panel, oculta los demás y, si la activó el teclado, le da el foco.
 * @param {HTMLElement[]} pestanas - todas las pestañas del grupo.
 * @param {HTMLElement} elegida - la pestaña que se activa.
 * @param {HTMLElement} indicador - la línea bajo la pestaña activa.
 * @param {boolean} conFoco - true si la activó el teclado.
 * @returns {void}
 */
function activar(pestanas, elegida, indicador, conFoco) {
  for (const pestana of pestanas) {
    const esActiva = pestana === elegida;
    pestana.setAttribute("aria-selected", String(esActiva));
    pestana.tabIndex = esActiva ? 0 : -1;
    const panel = document.getElementById(pestana.getAttribute("aria-controls") ?? "");
    if (panel) {
      panel.hidden = !esActiva;
    }
  }
  moverIndicador(indicador, elegida);
  if (conFoco) {
    elegida.focus();
  }
}

/**
 * Calcula a qué pestaña lleva una tecla: flechas, Inicio y Fin.
 * @param {string} tecla - la tecla pulsada.
 * @param {number} actual - la posición de la pestaña con el foco.
 * @param {number} total - la cantidad de pestañas.
 * @returns {number | undefined} la posición destino, o undefined si la tecla no mueve.
 */
function destinoDeTecla(tecla, actual, total) {
  if (tecla in TECLAS_DE_PASO) {
    return (actual + TECLAS_DE_PASO[/** @type {keyof typeof TECLAS_DE_PASO} */ (tecla)] + total) % total;
  }
  if (tecla === "Home") {
    return 0;
  }
  return tecla === "End" ? total - 1 : undefined;
}

/**
 * Prepara las pestañas del panel: las muestra y les conecta el clic, el teclado y el indicador.
 * @param {HTMLElement} lista - el contenedor role=tablist.
 * @returns {void}
 */
function prepararPestanas(lista) {
  const pestanas = /** @type {HTMLElement[]} */ ([...lista.querySelectorAll('[role="tab"]')]);
  const indicador = lista.querySelector("[data-indicador]");
  if (pestanas.length === 0 || !(indicador instanceof HTMLElement)) {
    return;
  }
  lista.hidden = false;
  for (const [posicion, pestana] of pestanas.entries()) {
    pestana.addEventListener("click", () => activar(pestanas, pestana, indicador, false));
    pestana.addEventListener("keydown", (evento) => {
      const destino = destinoDeTecla(evento.key, posicion, pestanas.length);
      if (destino !== undefined) {
        evento.preventDefault();
        activar(pestanas, pestanas[destino], indicador, true);
      }
    });
  }
  // El indicador se mide en píxeles: al cargar la fuente o cambiar el ancho, se vuelve a medir.
  const medirActiva = () => {
    const activa = pestanas.find((pestana) => pestana.getAttribute("aria-selected") === "true");
    moverIndicador(indicador, activa ?? pestanas[0]);
  };
  medirActiva();
  new ResizeObserver(medirActiva).observe(lista);
}

/**
 * Hace que una luz tenue siga al puntero sobre el panel; solo con puntero fino y sin movimiento reducido.
 * @param {HTMLElement} panel - el panel del stack.
 * @returns {void}
 */
function seguirPuntero(panel) {
  const esPunteroFino = window.matchMedia("(pointer: fine)").matches;
  const esMovimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!esPunteroFino || esMovimientoReducido) {
    return;
  }
  panel.addEventListener("pointermove", (evento) => {
    const caja = panel.getBoundingClientRect();
    panel.style.setProperty("--luz-x", `${Math.round(evento.clientX - caja.left)}px`);
    panel.style.setProperty("--luz-y", `${Math.round(evento.clientY - caja.top)}px`);
    panel.dataset.luz = "encendida";
  });
  panel.addEventListener("pointerleave", () => {
    delete panel.dataset.luz;
  });
}

for (const panel of document.querySelectorAll("[data-stack]")) {
  if (panel instanceof HTMLElement) {
    const lista = panel.querySelector("[data-pestanas]");
    if (lista instanceof HTMLElement) {
      prepararPestanas(lista);
    }
    seguirPuntero(panel);
  }
}
