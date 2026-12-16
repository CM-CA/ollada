/*
 * Última previsión recibida, guardada en el dispositivo para poder enseñarla cuando no hay conexión.
 *
 * Solo se guarda UNA (la del último lugar consultado) y solo vale para ese mismo lugar y mientras no sea muy
 * vieja: la previsión que se pide cubre desde ayer hasta dentro de 4 días, así que pasados dos días ya no
 * cubriría lo que hay que enseñar y es mejor decir que no se pudo cargar que enseñar días ya pasados.
 * El almacén es opcional (por defecto, el localStorage del navegador); sirve para las pruebas.
 */
import { distanciaKm } from "./lugar.js";
import { hm, fechaEnZona } from "./formato.js";
import { locale, t } from "../idioma/index.js";

const CLAVE = "luz-y-foto:prevision";
const EDAD_MAXIMA_MS = 48 * 3600000;
const RADIO_KM = 2; // el GPS no da dos veces exactamente el mismo punto
const REFRESCO_MS = 30 * 60000; // al volver a la app, una previsión con más edad que esta se vuelve a pedir

const esNumero = (n) => typeof n === "number" && Number.isFinite(n);

// ¿Tiene la forma de una respuesta de previsión que la app sabe leer?
const parecePrevision = (d) => !!d && typeof d === "object" && !!d.hourly && Array.isArray(d.hourly.time) && !!d.daily && Array.isArray(d.daily.sunrise) && Array.isArray(d.daily.sunset);

// ¿Sirve este registro {lat, lon, datos, guardadaEn} para enseñarlo en `lat`, `lon` a la hora `ahora`?
function sirve(registro, lat, lon, ahora) {
  if (!registro || typeof registro !== "object") return false;
  if (!esNumero(registro.lat) || !esNumero(registro.lon) || !esNumero(registro.guardadaEn) || !parecePrevision(registro.datos)) return false;
  const edad = ahora - registro.guardadaEn;
  if (edad < 0 || edad > EDAD_MAXIMA_MS) return false; // del futuro (reloj cambiado) o demasiado vieja
  return distanciaKm(registro, { lat, lon }) <= RADIO_KM;
}

function guardar(registro, almacen) {
  try { (almacen || globalThis.localStorage).setItem(CLAVE, JSON.stringify(registro)); return true; } catch (e) { return false; /* sin espacio o sin almacenamiento */ }
}

// Devuelve el registro guardado si sirve para este lugar y este momento; si no, null
function cargar(lat, lon, ahora, almacen) {
  try {
    const registro = JSON.parse((almacen || globalThis.localStorage).getItem(CLAVE));
    return sirve(registro, lat, lon, ahora) ? registro : null;
  } catch (e) { return null; }
}

const medianoche = (ms) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

// Al volver a la app (estaba en segundo plano, a veces días), ¿hay que pedir otra previsión? `mostradaEn`: cuándo se recibió la que se ve.
// Sí si no hay ninguna que ver, si tiene 30 min o más, si es de otro día del dispositivo o si es «del futuro» (reloj cambiado).
function haceFaltaRefrescar(mostradaEn, ahora) {
  if (!esNumero(mostradaEn)) return true;
  if (!esNumero(ahora)) return false;
  const edad = ahora - mostradaEn;
  return edad < 0 || edad >= REFRESCO_MS || medianoche(mostradaEn) !== medianoche(ahora);
}

// Cuándo se guardó y hace cuánto, en palabras: { cuando: "hoy a las 14:32", hace: "hace 3 h" } (o «today at 14:32», «3 h ago»).
// `zona`: la zona horaria del lugar de la previsión (la hora y el «hoy» o «ayer» son los de allí); sin ella, los del dispositivo.
function cuando(guardadaEn, ahora, zona) {
  const diaDelCalendario = (ms) => Date.parse(fechaEnZona(ms, zona) + "T00:00:00Z");
  const dias = Math.round((diaDelCalendario(ahora) - diaDelCalendario(guardadaEn)) / 86400000);
  const fecha = () => { try { return new Date(guardadaEn).toLocaleDateString(locale, { day: "numeric", month: "long", ...(zona ? { timeZone: zona } : {}) }); } catch (e) { return new Date(guardadaEn).toLocaleDateString(locale, { day: "numeric", month: "long" }); } };
  const dia = dias <= 0 ? t("guardada.hoy") : dias === 1 ? t("guardada.ayer") : t("guardada.el", { fecha: fecha() });
  const ms = Math.max(0, ahora - guardadaEn), min = Math.floor(ms / 60000), h = Math.floor(ms / 3600000), dd = Math.floor(ms / 86400000);
  const hace = min < 1 ? t("guardada.momento") : min < 60 ? t("guardada.min", { n: min }) : h < 24 ? t("guardada.horas", { n: h }) : dd === 1 ? t("guardada.dia") : t("guardada.dias", { n: dd });
  return { cuando: t("guardada.cuando", { dia, hora: hm(guardadaEn, zona) }), hace };
}

export { CLAVE, EDAD_MAXIMA_MS, RADIO_KM, REFRESCO_MS, sirve, guardar, cargar, cuando, haceFaltaRefrescar };
