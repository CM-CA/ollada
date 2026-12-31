/*
 * La previsión de la pantalla Hoy: pedirla, ponerla en pantalla, enseñar la guardada cuando no hay red y reintentar al volver la conexión.
 */
import { config, S } from "../datos.js";
import * as Guardada from "../../nucleo/previsionGuardada.js";
import { hm, otraHora, fechaEnZona } from "../../nucleo/formato.js";
import { indiceDeFecha } from "../../nucleo/comparacion.js";
import { prepararVista } from "../../nucleo/dias.js";
import { pedirPrevision } from "../../proveedores/open-meteo.js";
import { motivoDelFallo } from "../../nucleo/falloPrevision.js";
import { t } from "../../idioma/index.js";
import { hoy, repintar } from "./estado.svelte.js";

// Qué se le dice a quien no pudo tener la previsión, según el motivo (src/nucleo/falloPrevision.js; los textos están en los diccionarios)
const CLAVES_FALLO = { sinRed: "estado.error.sinRed", tiempo: "estado.error.tiempo", servicio: "estado.error.servicio", datos: "estado.error.datos" };

// El estado dice de qué lugar es la hora solo si no es la del teléfono («Previsión de las 15:00, hora de Vigo»; ver otraHora)
const CLAVES_ESTADO = { prevision: ["estado.prevision", "estado.previsionOtraZona"], guardada: ["estado.guardada", "estado.guardadaOtraZona"] };
function claveYLugar(tipo, datos, instante) {
  const lugar = otraHora({ desfaseS: datos.utc_offset_seconds, instante, nombre: hoy.lugar && hoy.lugar.nombre, zona: datos.timezone });
  return lugar ? [CLAVES_ESTADO[tipo][1], { lugar }] : [CLAVES_ESTADO[tipo][0], {}];
}

let controlActual = null;
let fechaElegida = null;
const fechaActiva = () => hoy.listas?.[hoy.pestana]?.[hoy.indice]?.fecha;
let consulta = 0;      // para descartar la respuesta de una consulta si mientras tanto se pidió otra (otro lugar, reintento)
let ultima = null;     // última previsión recibida en esta sesión: { lat, lon, datos, guardadaEn }
let mostrada = null;   // cuándo se recibió la previsión que se está viendo

// Pone en pantalla una previsión (la recién recibida o la guardada). Lanza un error si los datos no se pueden leer.
function mostrar(datos, lat, lon) {
  const fecha = fechaActiva() ?? fechaElegida;
  const v = prepararVista({ config, S, datos, lat, lon, ahora: Date.now(), pestanaElegida: hoy.pestanaElegida, pestana: hoy.pestana });
  if (v.pestana === hoy.pestana) v.indice = indiceDeFecha(v.listas[v.pestana], fecha, v.indice);
  hoy.prev = v.prev; hoy.lat = lat; hoy.lon = lon; hoy.ahora = v.ahora;
  hoy.listas = v.listas; hoy.pestana = v.pestana; hoy.indice = v.indice;
  return v;
}

// `conservarVista`: al reintentar, lo que ya se ve se queda mientras se consulta
export async function consultar(lat, lon, { conservarVista = false } = {}) {
  const mia = ++consulta;
  // Conservar la elección al buscar otro lugar, incluso si se cancela una petición intermedia.
  if(hoy.listas) fechaElegida = hoy.pestanaElegida ? fechaActiva() : null;
  controlActual?.abort();
  const control = new AbortController();
  controlActual = control;
  hoy.consultando = true;
  hoy.estado = t("estado.consultando");
  if (!conservarVista) { hoy.vistaLista = false; hoy.listas = null; hoy.prev = null; hoy.sinConexion = null; hoy.sinPrevision = null; }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    hoy.consultando = false;
    sinPrevisionNueva(lat, lon, { motivo: "sinRed" });
    return;
  }
  let datos;
  try {
    datos = await pedirPrevision(lat, lon, control.signal);
  } catch (e) {
    if (mia !== consulta) return;
    hoy.consultando = false;
    sinPrevisionNueva(lat, lon, motivoDelFallo(e, typeof navigator === "undefined" ? true : navigator.onLine));
    return;
  }
  if (mia !== consulta) return; // mientras tanto se pidió otra
  try {
    const v = mostrar(datos, lat, lon);
    ultima = { lat, lon, datos, guardadaEn: v.ahora };
    mostrada = v.ahora;
    Guardada.guardar(ultima);
    hoy.sinConexion = null; hoy.sinPrevision = null;
    const [clave, extra] = claveYLugar("prevision", datos, v.ahora);
    hoy.estado = t(clave, { hora: hm(v.ahora, datos.timezone), ...extra });
    hoy.consultando = false;
    repintar();
  } catch (e) {
    hoy.consultando = false;
    sinPrevisionNueva(lat, lon, { motivo: "datos" }); // ha llegado algo que no se puede leer
  }
}

// No se pudo tener la previsión (sin red, servicio caído o colgado, respuesta rara): si hay una guardada de este lugar y
// no es muy vieja, se enseña con un aviso; si no, se explica el motivo (`fallo`, de motivoDelFallo) y se enseña lo que no
// necesita red, el sol y la luna (src/componentes/SinPrevision.svelte).
function sinPrevisionNueva(lat, lon, fallo) {
  const ahora = Date.now();
  const guardada = ultima && Guardada.sirve(ultima, lat, lon, ahora) ? ultima : Guardada.cargar(lat, lon, ahora);
  try {
    if (!guardada) throw new Error("sin previsión guardada");
    const yaSeVe = mostrada === guardada.guardadaEn && hoy.lat === lat && hoy.lon === lon && hoy.listas;
    const mismoDia = yaSeVe && fechaEnZona(hoy.ahora, guardada.datos.timezone) === fechaEnZona(ahora, guardada.datos.timezone);
    mostrar(guardada.datos, lat, lon);
    mostrada = guardada.guardadaEn;
    hoy.sinConexion = Guardada.cuando(guardada.guardadaEn, ahora, guardada.datos.timezone);
    hoy.sinPrevision = null;
    const [clave, extra] = claveYLugar("guardada", guardada.datos, ahora);
    hoy.estado = t(clave, { cuando: hoy.sinConexion.cuando, ...extra });
    if (!mismoDia) repintar(); else hoy.vistaLista = true;
  } catch (e) {
    hoy.sinConexion = null;
    hoy.vistaLista = false;
    hoy.listas = null;
    hoy.prev = null;
    hoy.sinPrevision = {...fallo, fecha:fechaElegida};
    hoy.estado = t(CLAVES_FALLO[fallo.motivo] || CLAVES_FALLO.sinRed, { codigo: fallo.codigo });
  }
}

export function reintentar() { if (hoy.lugar && !hoy.consultando) consultar(hoy.lugar.lat, hoy.lugar.lon, { conservarVista: true }); }

// Al volver la conexión, o al volver a la app, se pide otra previsión si se estaba enseñando la guardada o si la que se ve ya es vieja
// (una app instalada se queda en segundo plano horas o días; sin esto enseñaría la luna y el atardecer del día en que se abrió)
let escuchando = false;
function reintentarSiHaceFalta() { if (hoy.sinConexion || hoy.sinPrevision || Guardada.haceFaltaRefrescar(mostrada, Date.now())) reintentar(); }
export function escucharConexion() {
  if (escuchando) return;
  escuchando = true;
  window.addEventListener("online", reintentarSiHaceFalta);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reintentarSiHaceFalta(); });
}
