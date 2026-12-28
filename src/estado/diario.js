// Cada entrada guarda solo los datos que se veían al planificar, sin volver a pedir el GPS ni la previsión.
import { hoy, itemActual, resultadoActual, lunaActual, hmLugar } from "./hoy.svelte.js";
import { config } from "./datos.js";
import { cargar as cargarLugar, coordenadas } from "../nucleo/lugar.js";
import { cargar as cargarPerfil } from "../nucleo/perfil.js";
import { guardarPlanUnico } from "../proveedores/diario.js";
import { equipo, txt } from "../nucleo/salida.js";
import { nombreCamara } from "../nucleo/consejosToma.js";
import { horaCercana } from "../nucleo/comparacion.js";
import { fechaLugar } from "../nucleo/dias.js";
import { referenciaPlan, horaDelPlan } from "../nucleo/referenciaPlan.js";
import { ajustesDeToma } from "../nucleo/toma.js";

export function nuevaSalida() {
  const ahora = new Date();
  const local = new Date(+ahora - ahora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const perfil = hoy.perfil || cargarPerfil(config.perfil);
  const detalle = equipo(perfil);
  const lugar = hoy.lugar || cargarLugar();
  const camara = perfil.equipo === "camara";
  const item = hoy.vistaLista && hoy.prev && !hoy.consultando ? itemActual() : null;
  const escena = item && ["atardecer","amanecer","luna"].includes(hoy.pestana) ? hoy.pestana : "otra";
  const salida = {
    id: crypto.randomUUID(), creada: Date.now(), fecha: item?.fecha || local, escena,
    lugar: lugar?.nombre || "", notas: "", ajustes: "", favorita: false, hora: "", objetivo: "", foto: false,
    equipo: !perfil.respondidas.includes("equipo") ? "" :
      camara ? nombreCamara(config,perfil,detalle) : txt("Móvil","Phone"),
    plan: null
  };
  if (!item || escena === "otra") return salida;
  const r = resultadoActual();
  if (!r) return salida;
  const luna = escena === "luna";
  const instante = luna ? r.mejorHora : item.evento;
  const meteo = instante ? horaCercana(hoy.prev.horas, instante) : null;
  const iluminacion = luna ? lunaActual().fraccion : 1;
  const toma = camara ? ajustesDeToma(perfil,detalle,escena,hoy,iluminacion) : null;
  const referencia = referenciaPlan({
    punto: lugar, instante: instante == null ? null : +instante,
    zona: hoy.prev.zona
  });
  // Las versiones anteriores de Ollada solo entienden la hora en texto.
  const hora = referencia.zona && referencia.instante != null
    ? horaDelPlan({...referencia, fecha:item.fecha})
    : instante ? hmLugar(instante) + (fechaLugar(+instante,hoy.prev) > item.fecha ? " (+1)" : "") : "";
  salida.plan = {
    ...referencia,
    fecha: salida.fecha, escena, lugar: salida.lugar, titulo: r.titulo, guardada: !!hoy.sinConexion,
    hora,
    nubes: meteo?.total, lluvia: meteo?.prob, viento: meteo?.viento,
    sugerencia: toma ? [toma.focal+" mm","f/"+toma.apertura,"1/"+toma.velocidad+" s","ISO "+toma.iso].join(" · ") : ""
  };
  return salida;
}

// El aviso se consume una sola vez, al pasar de Planificar al diario.
let guardada = null;
export function anunciarGuardado(resultado) {
  guardada = resultado;
}
export function consumirAvisoGuardado() {
  const pendiente = guardada;
  guardada = null;
  return pendiente;
}

export function planDisponible() {
  return !!(hoy.vistaLista && hoy.prev && !hoy.consultando && itemActual() &&
    ["amanecer", "atardecer", "luna"].includes(hoy.pestana) && resultadoActual());
}

export async function guardarPlan() {
  const salida = nuevaSalida();
  if (!salida.plan) throw new Error("Plan no disponible");
  salida.lugar = (salida.lugar.trim() || hoy.nombreLugar.trim() || coordenadas(hoy.lat, hoy.lon)).slice(0,120).trim();
  salida.plan.lugar = salida.lugar;
  salida.estado = "planificada";
  return guardarPlanUnico(salida);
}
