import { indiceDeFecha } from "../../nucleo/comparacion.js";
/*
 * El estado de la pantalla Hoy (`hoy`) y lo más básico que se hace con él: qué pestaña y qué día están elegidos y volver a dibujar el panel.
 * Los demás archivos de esta carpeta (previsión, lugar, equipo) escriben en este mismo objeto.
 */
import { config, S } from "../datos.js";
import { crearConsultaDias } from "../../nucleo/dias.js";
import { hm } from "../../nucleo/formato.js";

export const hoy = $state({
  // lugar
  planMapa: null, horaMapa: null, lugar: null, nombreLugar: "", selectorAbierto: false, mensajeLugar: "", resultados: [],
  // previsión
  estado: "", vistaLista: false, pintado: 0, prev: null, lat: 0, lon: 0, ahora: 0, listas: null, pestana: null, indice: 0, pestanaElegida: false,
  // consultando: hay una petición en curso. sinConexion: no se pudo actualizar y se enseña la previsión guardada ({ cuando, hace }).
  // sinPrevision: no se pudo pedir y no hay ninguna guardada que sirva ({ motivo, codigo? }, ver src/nucleo/falloPrevision.js)
  consultando: false, sinConexion: null, sinPrevision: null,
  // perfil y receta
  perfil: null, asistente: null, equipoAviso: "", tripodeHoy: null, tomas: {}, recetaAbierta: false,
  // los datos de la previsión del panel («Ver los datos de la previsión»): plegados de entrada; abiertos, siguen así al cambiar de día o pestaña
  datosAbiertos: false
});

export const generoActual = () => (hoy.pestana ? config.generos[hoy.pestana] : null);
export const listaActual = () => { const g = generoActual(); return g && hoy.listas ? hoy.listas[g.id] : []; };
export const indiceActual = () => (hoy.indice >= listaActual().length ? 0 : hoy.indice);
export const itemActual = () => listaActual()[indiceActual()];

// El semáforo de un día de la lista con el lugar, la previsión y la hora de Hoy (null si todavía no hay previsión).
// Lo usan los botones de los días y los paneles; resultadoActual() es el del día elegido (la cabecera elige con él el cielo).
// Cambiar el lugar, la previsión o la hora invalida también las noches en curso.
const consultarDia = $derived(crearConsultaDias({ S, prev:hoy.prev, lat:hoy.lat, lon:hoy.lon, ahora:hoy.ahora }));
export const resultadoDe = (g, item) => consultarDia(g, item)?.resultado ?? null;
export const lunaActual = () => consultarDia(generoActual(), itemActual())?.luna;
export const resultadoActual = () => resultadoDe(generoActual(), itemActual());

// «19:05» en la hora del lugar elegido (la zona de la previsión). Acepta milisegundos o una fecha; sin hora, «—».
export const hmLugar = (x) => hm(x instanceof Date ? x.getTime() : x, hoy.prev?.zona);

// `vistaLista` dice si el panel se ve; `pintado` sube cada vez que el panel se dibuja de nuevo desde cero
// (cambio de pestaña, de día, de equipo o previsión nueva), igual que hacía hoy.html, y
// así se cierran las definiciones del glosario que estuvieran abiertas.
export function repintar() { hoy.vistaLista = true; hoy.pintado++; }

export function elegirPestana(id) {
  if (!hoy.listas) return;
  const fecha = itemActual()?.fecha;
  hoy.pestana = id; hoy.pestanaElegida = true; hoy.indice = indiceDeFecha(listaActual(),fecha,0);
  repintar();
}

export function elegirDia(i) {
  if (!listaActual()[i]) return;
  hoy.indice = i;
  hoy.pestanaElegida = true;
  repintar();
}
