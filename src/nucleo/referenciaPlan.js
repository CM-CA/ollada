// El punto de la foto y el instante del fenómeno pertenecen al plan.
// No toman la posición en directo del mapa ni la hora EXIF de una foto posterior.
import { fechaEnZona, hm } from "./formato.js";

function zonaValida(zona) {
  if (typeof zona !== "string" || !zona || zona.length > 100) return false;
  try {
    new Intl.DateTimeFormat("es", {timeZone: zona});
    return true;
  } catch { return false; }
}

// Los tres campos son opcionales para poder leer copias anteriores, noches
// sin hora recomendada y previsiones que no indican una zona reconocible.
export function referenciaPlan({ punto, instante, zona }, { desdeCopia = false } = {}) {
  const datos = {};
  if (punto != null) {
    const { lat, lon } = punto;
    if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180)
      throw new RangeError("Punto fotográfico no válido");
    datos.punto = {lat, lon};
  }
  if (instante != null) {
    if (!Number.isSafeInteger(instante) || !Number.isFinite(+new Date(instante)))
      throw new RangeError("Instante no válido");
    datos.instante = instante;
  }
  if (zona != null) {
    if (zonaValida(zona)) datos.zona = zona;
    else if (desdeCopia) throw new RangeError("Zona horaria no válida");
  }
  return datos;
}

// En una salida lunar, la fecha de la toma puede ser la madrugada siguiente.
export function coincide(plan, salida) {
  if (!plan || plan.escena !== salida.escena || plan.lugar.trim() !== salida.lugar.trim()) return false;
  return plan.fecha === salida.fecha || (plan.escena === "luna" && plan.instante != null && !!plan.zona &&
    fechaEnZona(plan.instante, plan.zona) === salida.fecha &&
    Date.parse(salida.fecha) - Date.parse(plan.fecha) === 86400000);
}

export function horaDelPlan(plan) {
  if (plan.instante == null || !plan.zona) return plan.hora;
  const dia = fechaEnZona(plan.instante, plan.zona);
  return hm(plan.instante, plan.zona) + (dia > plan.fecha ? " (+1)" : "");
}
