/*
 * Proveedor de la búsqueda de ciudades por nombre: geocodificación de Open-Meteo (sin clave).
 * Si se cambia de proveedor, solo hay que tocar este módulo.
 */
import { pedirJson } from "./http.js";
import { idioma } from "../idioma/index.js";

// Lo escrito en el buscador (y lo que llega de la red) tiene un tamaño razonable para el nombre de una ciudad
const BUSQUEDA_MAXIMA = 100;
const TEXTO_MAXIMO = 120;
const RESULTADOS_MAXIMOS = 10;
const cadena = (x) => (typeof x === "string" ? x.trim().slice(0, TEXTO_MAXIMO) : "");
const coordenadaValida = (n, limite) => Number.isFinite(n) && Math.abs(n) <= limite;

function urlBusqueda(texto) {
  const p = new URLSearchParams({ name: String(texto).trim().slice(0, BUSQUEDA_MAXIMA), count: "6", language: idioma, format: "json" });
  return "https://geocoding-api.open-meteo.com/v1/search?" + p;
}

// Respuesta de la búsqueda de Open-Meteo -> lista de { nombre, detalle, texto, lat, lon }
// Viene de fuera: solo valen los textos y las coordenadas reales, cada texto con un máximo de caracteres y no más de RESULTADOS_MAXIMOS.
function resultadosDesdeRespuesta(json) {
  const crudos = json && Array.isArray(json.results) ? json.results.slice(0, RESULTADOS_MAXIMOS) : [];
  const vistos = new Set();
  return crudos.map((r) => {
    if (!r || typeof r !== "object") return null;
    const nombre = cadena(r.name), admin1 = cadena(r.admin1), admin2 = cadena(r.admin2), pais = cadena(r.country);
    const detalle = [admin2, admin1, pais].filter((x, i, a) => x && a.indexOf(x) === i && x !== nombre).join(", ").slice(0, TEXTO_MAXIMO);
    const texto = detalle ? nombre + ", " + [admin1, pais].filter((x) => x && x !== nombre).join(", ") : nombre;
    return { nombre, detalle, texto: texto.slice(0, TEXTO_MAXIMO), lat: r.latitude, lon: r.longitude };
  }).filter((x) => {
    if (!x || !x.nombre || !coordenadaValida(x.lat, 90) || !coordenadaValida(x.lon, 180)) return false;
    const k = x.nombre + "|" + x.detalle;
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

// `senal` (opcional): una AbortSignal para cancelar la búsqueda si ya no hace falta
async function buscarCiudad(texto, senal) {
  return resultadosDesdeRespuesta(await pedirJson(urlBusqueda(texto), undefined, senal));
}

export { urlBusqueda, resultadosDesdeRespuesta, buscarCiudad };
