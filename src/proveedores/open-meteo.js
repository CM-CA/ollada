import {DIAS_PLAN} from "../nucleo/semana.js";
/*
 * Proveedor de la previsión: Open-Meteo (sin clave). Si se cambia de proveedor, solo hay que tocar este módulo.
 * Condiciones: la API gratuita es solo para uso no comercial; ver docs/migracion-svelte.md.
 */
import { pedirJson } from "./http.js";

// Si el servicio no contesta en este tiempo se abandona la petición: la pantalla explica que no responde (o enseña la previsión
// guardada) en vez de quedarse «Consultando la previsión…» para siempre. Más que los 8 s de los otros servicios: la respuesta es mayor.
const LIMITE_PREVISION_MS = 15000;

// La petición de la previsión: ayer + la semana y el amanecer siguiente, con las horas del lugar
function urlPrevision(lat, lon) {
  const p = new URLSearchParams({
    latitude: lat, longitude: lon,
    hourly: ["cloud_cover", "cloud_cover_low", "cloud_cover_mid", "cloud_cover_high", "visibility",
      "precipitation_probability", "precipitation", "weather_code", "wind_speed_10m"].join(","),
    daily: "sunrise,sunset", timezone: "auto", past_days: 1, forecast_days: DIAS_PLAN + 1
  });
  return "https://api.open-meteo.com/v1/forecast?" + p;
}

// Pide la previsión. Si la respuesta no es buena, el error lleva el estado HTTP («HTTP 500»); si no llega a tiempo, es un AbortError.
function pedirPrevision(lat, lon, senal) {
  return pedirJson(urlPrevision(lat, lon), LIMITE_PREVISION_MS, senal);
}

export { urlPrevision, pedirPrevision, LIMITE_PREVISION_MS };
