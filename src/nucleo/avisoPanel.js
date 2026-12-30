/*
 * Lo que oye quien usa un lector de pantalla al cambiar de pestaña o de día: una frase corta con el resultado
 * («Atardecer, hoy: posible, pero incierto. 64 de 100 puntos.»), en vez del panel entero, que se lee bajando por él.
 * Los datos son los mismos que pinta el panel: el semáforo de evaluarDia() y, de noche, la mejor hora y sus nubes.
 */
import { t, locale } from "../idioma/index.js";
import { etiquetaDia } from "./dias.js";
import { hm, pct, minus } from "./formato.js";

export function avisoPanel({ g, item, r, prev, ahora, planSalida }) {
  if (!g || !item || !r) return "";
  const base = { genero: g.nombre, dia: etiquetaDia(g, item, prev, ahora, { enFrase: true }), veredicto: minus(r.titulo) };
  // Igual que el panel: los puntos si los hay (atardecer, amanecer); de noche, la mejor hora solo si hay luna y horas útiles
  if (Number.isFinite(r.total)) return t("aviso.panelConDato", { ...base, dato: t("puntos.nota", { total: r.total }) });
  if (planSalida?.escena==="luna" && planSalida.zona && Number.isFinite(planSalida.instante) &&
      (planSalida.horaElegida || planSalida.instante!==r.mejorHora)) {
    const fecha = new Date(planSalida.instante).toLocaleDateString(locale,{day:"numeric",month:"long",timeZone:planSalida.zona});
    const hora = hm(planSalida.instante,planSalida.zona);
    return t("aviso.panelConDato", {...base,dato:t("aviso.horaElegida",{fecha,hora})});
  }
  if (r.nivel !== "ninguno" && !r.sinUtiles && Number.isFinite(r.mejorHora)) {
    return t("aviso.panelConDato", { ...base, dato: t("aviso.mejorHora", { hora: hm(r.mejorHora, prev?.zona), nubes: pct(r.nubes) }) });
  }
  return t("aviso.panel", base);
}
