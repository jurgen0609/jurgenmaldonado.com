// Propósito : carga el reporte de P1 al clic, en el mismo marco de su captura, para que la página no traiga nada de
//             Microsoft hasta que se pide.
// Entradas  : los marcos con data-demo (y data-titulo y data-cargando) y el enlace al reporte que contienen.
// Salidas   : un solo iframe por marco y data-estado en el marco: cargando hasta su evento load, listo después.
//             Bajo el ancho mínimo, con una tecla modificadora o sin este script, el enlace abre el reporte.

// Bajo este ancho el reporte embebido no se lee: el enlace lo abre a pantalla completa.
const ANCHO_MINIMO = "(min-width: 760px)";

/**
 * Dice si el clic pide abrir el enlace de otra forma (otra pestaña, otra ventana o descargar).
 * @param {MouseEvent} evento - el clic.
 * @returns {boolean} verdadero si hay que dejar actuar al enlace.
 */
function esClicEspecial(evento) {
  return evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey;
}

/**
 * Cambia la captura del marco por el reporte embebido y lleva el foco al reporte.
 * @param {HTMLElement} marco - el marco con data-demo.
 * @param {HTMLAnchorElement} enlace - el enlace al reporte dentro del marco.
 * @returns {void}
 */
function cargarReporte(marco, enlace) {
  const estado = marco.querySelector(".estado");
  const reporte = document.createElement("iframe");
  reporte.src = enlace.href;
  reporte.title = marco.dataset.titulo ?? "";
  reporte.allowFullscreen = true;
  marco.dataset.estado = "cargando";
  if (estado) {
    estado.textContent = marco.dataset.cargando ?? "";
  }
  // La captura queda debajo mientras carga, fuera del orden de tabulación: el alto del marco no cambia.
  enlace.tabIndex = -1;
  enlace.setAttribute("aria-hidden", "true");
  reporte.addEventListener(
    "load",
    () => {
      marco.dataset.estado = "listo";
      enlace.remove();
      if (estado) {
        estado.textContent = "";
      }
    },
    { once: true },
  );
  marco.append(reporte);
  reporte.focus();
}

for (const marco of document.querySelectorAll("[data-demo]")) {
  const enlace = marco.querySelector("a");
  if (!(marco instanceof HTMLElement) || !(enlace instanceof HTMLAnchorElement)) {
    continue;
  }
  const alHacerClic = (evento) => {
    if (esClicEspecial(evento) || !window.matchMedia(ANCHO_MINIMO).matches) {
      return;
    }
    evento.preventDefault();
    enlace.removeEventListener("click", alHacerClic);
    cargarReporte(marco, enlace);
  };
  enlace.addEventListener("click", alHacerClic);
}
