// Propósito : abre un navegador headless (Edge o Chrome) con un perfil fijo y lo controla por CDP, para las
//             herramientas que imprimen o dibujan desde el sitio: el PDF del CV y las tarjetas para redes.
// Entradas  : NAVEGADOR_HEADLESS en el entorno (el .env que carga cada herramienta), la ruta del ejecutable.
// Salidas   : las funciones navegadorDelEntorno, abrirNavegador y esperar; escribe solo en su perfil,
//             que conserva entre corridas.

import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const VARIABLE_NAVEGADOR = "NAVEGADOR_HEADLESS";
const INTENTOS_CONEXION = 50;
const PAUSA_CONEXION_MS = 200;
const PLAZO_CIERRE_MS = 5000;
// Un perfil nuevo por corrida suma un intento fallido de inicio de sesión en Windows: con 10 en 10 minutos, la cuenta
// queda bloqueada.
const CARPETA_PERFILES = path.join(process.env.LOCALAPPDATA ?? tmpdir(), "edge-headless");

/**
 * Espera un tiempo.
 * @param {number} milisegundos - cuánto esperar.
 * @returns {Promise<void>} se resuelve al terminar.
 */
export function esperar(milisegundos) {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

/**
 * Lee del entorno la ruta del navegador headless.
 * @returns {string} la ruta del ejecutable.
 * @throws {Error} si la variable falta o apunta a un archivo que no existe.
 */
export function navegadorDelEntorno() {
  const navegador = process.env[VARIABLE_NAVEGADOR];
  if (!navegador || !existsSync(navegador)) {
    throw new Error(`${VARIABLE_NAVEGADOR} inválida en .env: ${navegador ?? "(vacía)"}`);
  }
  return navegador;
}

/**
 * Se conecta por CDP a la página de un navegador y devuelve cómo enviarle comandos y esperar eventos.
 * @param {string} urlSocket - el webSocketDebuggerUrl de la página.
 * @returns {Promise<{ enviar: Function, evento: Function, cerrar: Function }>} el cliente.
 */
async function conectarCdp(urlSocket) {
  const socket = new WebSocket(urlSocket);
  await new Promise((resolver) => socket.addEventListener("open", resolver, { once: true }));
  const pendientes = new Map();
  const oyentes = new Set();
  let siguienteId = 0;
  socket.addEventListener("message", ({ data }) => {
    const mensaje = JSON.parse(data);
    const pendiente = pendientes.get(mensaje.id);
    if (pendiente) {
      pendientes.delete(mensaje.id);
      if (mensaje.error) {
        pendiente.rechazar(new Error(mensaje.error.message));
      } else {
        pendiente.resolver(mensaje.result);
      }
      return;
    }
    oyentes.forEach((oyente) => oyente(mensaje));
  });
  const enviar = (metodo, parametros = {}) =>
    new Promise((resolver, rechazar) => {
      siguienteId += 1;
      pendientes.set(siguienteId, { resolver, rechazar });
      socket.send(JSON.stringify({ id: siguienteId, method: metodo, params: parametros }));
    });
  const evento = (metodo) =>
    new Promise((resolver) => {
      const oyente = (mensaje) => {
        if (mensaje.method === metodo) {
          oyentes.delete(oyente);
          resolver(mensaje.params);
        }
      };
      oyentes.add(oyente);
    });
  return { enviar, evento, cerrar: () => socket.close() };
}

/**
 * Abre el navegador headless con el perfil fijo de la herramienta y se conecta a su primera página.
 * @param {string} navegador - la ruta del ejecutable de Edge o Chrome.
 * @param {string} herramienta - el nombre de la herramienta, que da nombre a su perfil; no admite dos corridas a la vez.
 * @returns {Promise<{ cliente: object, cerrar: Function }>} el cliente CDP y la función que cierra todo.
 * @throws {Error} si el navegador no abre la depuración remota a tiempo.
 */
export async function abrirNavegador(navegador, herramienta) {
  const perfil = path.join(CARPETA_PERFILES, `sitio-${herramienta}`);
  const archivoPuerto = path.join(perfil, "DevToolsActivePort");
  mkdirSync(perfil, { recursive: true });
  // El puerto de la corrida anterior ya no responde.
  rmSync(archivoPuerto, { force: true });
  const banderas = ["--headless=new", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${perfil}`];
  const proceso = spawn(navegador, [...banderas, "about:blank"], { stdio: "ignore" });
  let pagina;
  for (let intento = 0; intento < INTENTOS_CONEXION && !pagina; intento += 1) {
    await esperar(PAUSA_CONEXION_MS);
    if (existsSync(archivoPuerto)) {
      const [puerto] = readFileSync(archivoPuerto, "utf8").split("\n");
      const objetivos = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json();
      pagina = objetivos.find((objetivo) => objetivo.type === "page");
    }
  }
  if (!pagina) {
    proceso.kill();
    throw new Error(`No se pudo abrir ${navegador}: no expuso la depuración remota a tiempo`);
  }
  const cliente = await conectarCdp(pagina.webSocketDebuggerUrl);
  // El perfil se conserva: sin esto podría imprimir una versión anterior de la página.
  await cliente.enviar("Network.enable");
  await cliente.enviar("Network.setCacheDisabled", { cacheDisabled: true });
  return {
    cliente,
    // Con un cierre forzado el perfil no se guarda y la corrida siguiente cuenta como un perfil nuevo.
    cerrar: async () => {
      const salida = once(proceso, "exit");
      cliente.enviar("Browser.close");
      const plazo = setTimeout(() => proceso.kill(), PLAZO_CIERRE_MS);
      await salida;
      clearTimeout(plazo);
      cliente.cerrar();
    },
  };
}
