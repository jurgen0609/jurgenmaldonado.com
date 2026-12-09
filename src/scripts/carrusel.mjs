// Propósito : maneja el carrusel de reportes por área: las flechas, las teclas izquierda y derecha sobre la lista, el
//             filtro por nivel y el contador. Sin este script la lista se recorre con scroll.
// Entradas  : cada elemento con data-carrusel: su lista data-pista, sus botones data-paso y data-nivel, sus controles
//             data-control y el contador data-posicion y data-total.
// Salidas   : los controles visibles, data-activo en el carrusel y aria-disabled en la flecha del extremo.

const TECLAS_DE_PASO = { ArrowLeft: -1, ArrowRight: 1 };
// El scroll puede quedar en fracciones de píxel.
const TOLERANCIA = 1;

/**
 * Lista las tarjetas que el filtro deja a la vista.
 * @param {HTMLElement} pista - la lista del carrusel.
 * @returns {HTMLElement[]} las tarjetas visibles, en su orden.
 */
function visiblesDe(pista) {
  return /** @type {HTMLElement[]} */ ([...pista.children]).filter((tarjeta) => !tarjeta.hidden);
}

/**
 * Mide la posición de scroll que deja cada tarjeta visible al inicio de la lista.
 * @param {HTMLElement[]} tarjetas - las tarjetas visibles.
 * @returns {number[]} la posición de cada una respecto de la primera.
 */
function posicionesDe(tarjetas) {
  return tarjetas.map((tarjeta) => tarjeta.offsetLeft - tarjetas[0].offsetLeft);
}

/**
 * Lleva la lista a la tarjeta siguiente o a la anterior de la que está al inicio.
 * @param {HTMLElement} pista - la lista del carrusel.
 * @param {number} paso - 1 avanza y -1 retrocede.
 * @returns {void}
 */
function mover(pista, paso) {
  const tarjetas = visiblesDe(pista);
  const posiciones = posicionesDe(tarjetas);
  const destino =
    paso > 0
      ? posiciones.findIndex((posicion) => posicion > pista.scrollLeft + TOLERANCIA)
      : posiciones.findLastIndex((posicion) => posicion < pista.scrollLeft - TOLERANCIA);
  tarjetas[destino]?.scrollIntoView({ block: "nearest", inline: "start" });
}

/**
 * Apaga la flecha que ya no puede mover y escribe el contador según la posición de la lista.
 * @param {HTMLElement} carrusel - el elemento con data-carrusel.
 * @param {HTMLElement} pista - su lista.
 * @returns {void}
 */
function actualizar(carrusel, pista) {
  const maximo = pista.scrollWidth - pista.clientWidth;
  const alExtremo = { "-1": pista.scrollLeft <= TOLERANCIA, 1: pista.scrollLeft >= maximo - TOLERANCIA };
  for (const flecha of carrusel.querySelectorAll("button[data-paso]")) {
    flecha.setAttribute("aria-disabled", String(alExtremo[flecha.getAttribute("data-paso")]));
  }
  const tarjetas = visiblesDe(pista);
  const distancias = posicionesDe(tarjetas).map((posicion) => Math.abs(posicion - pista.scrollLeft));
  const posicion = carrusel.querySelector("[data-posicion]");
  const total = carrusel.querySelector("[data-total]");
  if (posicion && total) {
    posicion.textContent = String(distancias.indexOf(Math.min(...distancias)) + 1);
    total.textContent = String(tarjetas.length);
  }
}

/**
 * Deja a la vista las tarjetas de un nivel y vuelve la lista al inicio.
 * @param {HTMLElement} carrusel - el elemento con data-carrusel.
 * @param {HTMLElement} pista - su lista.
 * @param {HTMLElement} elegido - el botón del filtro, con su data-nivel; vacío muestra todos.
 * @returns {void}
 */
function filtrar(carrusel, pista, elegido) {
  const { nivel } = elegido.dataset;
  for (const boton of carrusel.querySelectorAll("button[data-nivel]")) {
    boton.setAttribute("aria-pressed", String(boton === elegido));
  }
  for (const tarjeta of /** @type {HTMLElement[]} */ ([...pista.children])) {
    tarjeta.hidden = Boolean(nivel) && tarjeta.dataset.nivel !== nivel;
  }
  pista.scrollTo({ left: 0, behavior: "instant" });
  actualizar(carrusel, pista);
}

/**
 * Mueve la lista con las flechas del teclado y deja pasar los atajos del navegador.
 * @param {KeyboardEvent} evento - la tecla pulsada sobre la lista o dentro de ella.
 * @param {HTMLElement} pista - la lista del carrusel.
 * @returns {void}
 */
function atenderTecla(evento, pista) {
  const conModificador = evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey;
  if (conModificador || !(evento.key in TECLAS_DE_PASO)) {
    return;
  }
  evento.preventDefault();
  mover(pista, TECLAS_DE_PASO[/** @type {keyof typeof TECLAS_DE_PASO} */ (evento.key)]);
}

/**
 * Muestra los controles de un carrusel y les conecta el clic, el teclado y el scroll.
 * @param {HTMLElement} carrusel - el elemento con data-carrusel.
 * @returns {void}
 */
function prepararCarrusel(carrusel) {
  const pista = carrusel.querySelector("[data-pista]");
  if (!(pista instanceof HTMLElement)) {
    return;
  }
  for (const control of carrusel.querySelectorAll("[data-control]")) {
    control.removeAttribute("hidden");
  }
  carrusel.dataset.activo = "";
  for (const flecha of /** @type {HTMLElement[]} */ ([...carrusel.querySelectorAll("button[data-paso]")])) {
    flecha.addEventListener("click", () => {
      if (flecha.getAttribute("aria-disabled") !== "true") {
        mover(pista, Number(flecha.dataset.paso));
      }
    });
  }
  for (const boton of /** @type {HTMLElement[]} */ ([...carrusel.querySelectorAll("button[data-nivel]")])) {
    boton.addEventListener("click", () => filtrar(carrusel, pista, boton));
  }
  pista.addEventListener("keydown", (evento) => atenderTecla(evento, pista));
  pista.addEventListener("scroll", () => actualizar(carrusel, pista), { passive: true });
  // También al cambiar el ancho: cambia cuántas tarjetas entran.
  new ResizeObserver(() => actualizar(carrusel, pista)).observe(pista);
}

for (const carrusel of document.querySelectorAll("[data-carrusel]")) {
  if (carrusel instanceof HTMLElement) {
    prepararCarrusel(carrusel);
  }
}
