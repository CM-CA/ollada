/*
 * Proveedor del nombre de la ciudad: OpenStreetMap (Nominatim), con las coordenadas redondeadas (~100 m).
 * Si se cambia de proveedor, solo hay que tocar este módulo.
 * Condiciones de uso: como máximo 1 petición por segundo y con identificación; ver docs/migracion-svelte.md.
 */
import { pedirJson } from "./http.js";
import { idioma } from "../idioma/index.js";

const redondear = (n, d) => Number(n.toFixed(d));

function urlNombre(lat, lon, calle = false) {
  const decimales = calle ? 4 : 3;
  const p = new URLSearchParams({
    format: "jsonv2", zoom: calle ? "17" : "10", addressdetails: "1", "accept-language": idioma,
    lat: String(redondear(lat, decimales)), lon: String(redondear(lon, decimales))
  });
  return "https://nominatim.openstreetmap.org/reverse?" + p;
}

// La respuesta viene de fuera: solo valen los textos (lo demás se ignora) y el nombre no pasa de NOMBRE_MAXIMO caracteres
const NOMBRE_MAXIMO = 120;
const texto = (x) => (typeof x === "string" && x.trim() !== "" ? x : "");

// Respuesta de Nominatim -> "Vigo, Galicia" (o null si no hay población)
function nombreDesdeRespuesta(json) {
  const a = json && json.address;
  if (!a || typeof a !== "object") return null;
  const ciudad = texto(a.city) || texto(a.town) || texto(a.village) || texto(a.municipality) || texto(a.hamlet) || texto(a.suburb) || texto(a.county);
  if (!ciudad) return null;
  const region = texto(a.state) || texto(a.region);
  return (region && region !== ciudad ? ciudad + ", " + region : ciudad).slice(0, NOMBRE_MAXIMO);
}

// Una consulta por acción del usuario. Compartir la cola y la caché con la consulta de ciudad.
let cola = Promise.resolve();
let proxima = 0;
const recientes = new Map();
function consultar(url) {
  if (recientes.has(url)) return recientes.get(url);
  const solicitud = cola.then(async () => {
    const espera = proxima - Date.now();
    if (espera > 0) await new Promise(resolve => setTimeout(resolve, espera));
    proxima = Date.now() + 1050;
    try {
      return await pedirJson(url, 5000);
    } catch {
      recientes.delete(url);
      return null;
    }
  });
  cola = solicitud;
  recientes.set(url, solicitud);
  if (recientes.size > 24) recientes.delete(recientes.keys().next().value);
  return solicitud;
}

async function nombreDeLugar(lat, lon) {
  return nombreDesdeRespuesta(await consultar(urlNombre(lat, lon)));
}

// Nunca se incluye el portal ni se presupone que una ciudad sea una calle.
export function calleDesdeRespuesta(json) {
  const a = json?.address;
  if (!a || typeof a !== "object") return null;
  const primero = claves => claves.map(k=>texto(a[k]).trim()).find(Boolean);
  const calle = primero(["road","pedestrian","square","footway","path","cycleway","neighbourhood","suburb"]);
  const ciudad = primero(["city","town","village","municipality","hamlet"]);
  return calle ? [...new Set([calle,ciudad].filter(Boolean))].join(", ").slice(0,NOMBRE_MAXIMO) : null;
}

export async function buscarCalle({lat,lon}) {
  return calleDesdeRespuesta(await consultar(urlNombre(lat, lon, true)));
}

export { urlNombre, nombreDesdeRespuesta, nombreDeLugar };
