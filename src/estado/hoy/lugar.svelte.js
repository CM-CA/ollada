/*
 * El lugar de la pantalla Hoy: el selector (escribir, buscar, elegir de la lista), la ubicación del móvil (GPS) y guardar el lugar elegido.
 * Elegir un lugar pide su previsión (prevision.svelte.js).
 */
import * as Lugar from "../../nucleo/lugar.js";
import { nombreDeLugar } from "../../proveedores/nominatim.js";
import { buscarCiudad } from "../../proveedores/geocodificacion.js";
import { crearSugeridor } from "../../nucleo/sugerencias.js";
import { posicionGps } from "../../proveedores/gps.js";
import { t } from "../../idioma/index.js";
import { hoy } from "./estado.svelte.js";
import { consultar } from "./prevision.svelte.js";

// Qué se le dice a quien no se pudo ubicar, según el motivo (los textos están en los diccionarios)
const CLAVES_GPS = { denegado: "gps.denegado", "no-disponible": "gps.noDisponible", tiempo: "gps.tiempo" };

let peticion = 0; // para descartar el nombre de un lugar si mientras tanto se eligió otro

let gps = 0;
let peticionCiudad = null;
function cancelarBusqueda() {
  peticionCiudad?.abort();
  peticionCiudad = null;
  sugeridor.cancelar();
}

const mensajeInicial = () => t("selector.mensajeInicial");
// Las sugerencias mientras se escribe llenan la misma lista que la búsqueda con Intro o con la lupa
const sugeridor = crearSugeridor({
  buscar: buscarCiudad,
  alVaciar: () => { hoy.resultados = []; hoy.mensajeLugar = mensajeInicial(); },
  alRecibir: (resultados) => { hoy.resultados = resultados; hoy.mensajeLugar = resultados.length ? t("selector.eligeLugar") : mensajeInicial(); }
});
export function escribirCiudad(texto) {
  gps++;
  cancelarBusqueda();
  hoy.resultados = [];
  hoy.mensajeLugar = mensajeInicial();
  sugeridor.escribir(texto);
}

function abrirSelector(mensaje) { hoy.selectorAbierto = true; hoy.mensajeLugar = mensaje || ""; }
export function cerrarSelector() { gps++; cancelarBusqueda(); hoy.selectorAbierto = false; hoy.resultados = []; hoy.mensajeLugar = ""; }
export function alternarSelector() { if (hoy.selectorAbierto) cerrarSelector(); else abrirSelector(mensajeInicial()); }

export async function fijarLugar(lat, lon, nombre, origen) {
  cerrarSelector();
  const mia = ++peticion;
  hoy.planMapa = null;
  hoy.horaMapa = null;
  hoy.lugar = { lat, lon, nombre: nombre || null, origen };
  hoy.nombreLugar = nombre || t("lugar.tuUbicacion");
  consultar(lat, lon);
  if (nombre) { Lugar.guardar($state.snapshot(hoy.lugar)); return; }
  const texto = await nombreDeLugar(lat, lon);
  if (mia !== peticion) return; // mientras tanto se eligió otro lugar
  hoy.lugar.nombre = texto || Lugar.coordenadas(lat, lon);
  hoy.nombreLugar = hoy.lugar.nombre;
  Lugar.guardar($state.snapshot(hoy.lugar));
}

export function renombrarActual(nombre) {
  ++peticion; // Ignorar las respuestas de geocodificación pendientes.
  return Lugar.actualizarNombre(hoy, nombre);
}

// Al activar el punto azul se descarta cualquier selección GPS anterior aún en curso.
export function cancelarGpsPendiente() {
  gps++;
  if (!hoy.lugar) hoy.estado = hoy.nombreLugar = t("lugar.elige");
}

export async function usarGps(silencioso) {
  cancelarBusqueda();
  hoy.resultados = [];
  const turno = ++gps;
  if (!silencioso) hoy.mensajeLugar = t("lugar.buscando");
  try {
    const p = await posicionGps();
    if (turno !== gps) return;
    fijarLugar(p.lat, p.lon, null, "gps");
  } catch (e) {
    if (turno === gps && !silencioso) {
      if (!hoy.lugar) { hoy.nombreLugar = t("lugar.elige"); hoy.estado = ""; }
      abrirSelector(t(CLAVES_GPS[e.codigo] || CLAVES_GPS["no-disponible"]));
    }
  }
}

// Si ya hay permiso, se comprueba en segundo plano si te has movido de ciudad
export async function refrescarGps(guardado) {
  const turno = ++gps;
  try {
    if (!navigator.permissions) return;
    const permiso = await navigator.permissions.query({ name: "geolocation" });
    if (turno !== gps || permiso.state !== "granted") return;
    const p = await posicionGps();
    if (turno === gps && Lugar.distanciaKm(guardado, p) > 5) fijarLugar(p.lat, p.lon, null, "gps");
  } catch (e) { /* sin ubicación: se queda el lugar guardado */ }
}

export async function buscar(texto) {
  gps++;
  cancelarBusqueda();
  hoy.resultados = [];
  const q = texto.trim();
  if (q.length < 2) { hoy.mensajeLugar = t("selector.minimoLetras"); return; }
  hoy.mensajeLugar = t("selector.buscando");
  const control = new AbortController();
  peticionCiudad = control;
  try {
    const resultados = await buscarCiudad(q, control.signal);
    if (control.signal.aborted) return;
    hoy.resultados = resultados;
    if (!hoy.resultados.length) { hoy.mensajeLugar = t("selector.noEncontrado"); return; }
    hoy.mensajeLugar = t("selector.eligeLugar");
  } catch (e) {
    if (control.signal.aborted) return;
    hoy.mensajeLugar = t("selector.errorBusqueda");
  } finally {
    if (peticionCiudad === control) peticionCiudad = null;
  }
}

export function elegirResultado(i) {
  const x = hoy.resultados[i];
  if (!x) return;
  const { lat, lon, texto } = x;
  fijarLugar(lat, lon, texto, "busqueda");
}
