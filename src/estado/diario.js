// Cada entrada guarda solo los datos que se veían al planificar, sin volver a pedir el GPS ni la previsión.
import { hoy, itemActual, resultadoActual, lunaActual, hmLugar } from "./hoy.svelte.js";
import { config } from "./datos.js";
import { cargar as cargarLugar } from "../nucleo/lugar.js";
import { cargar as cargarPerfil } from "../nucleo/perfil.js";
import { equipo, txt } from "../nucleo/salida.js";
import { nombreCamara } from "../nucleo/consejosToma.js";
import { horaCercana } from "../nucleo/comparacion.js";
import { fechaLugar } from "../nucleo/dias.js";
import { referenciaPlan, horaDelPlan } from "../nucleo/referenciaPlan.js";
import { rangosDe } from "../nucleo/optica.js";
import { ajustesDeToma } from "../nucleo/toma.js";

export function equipoDelPerfil() {
  const perfil = hoy.perfil || cargarPerfil(config.perfil);
  if (!perfil.respondidas.includes("equipo")) return {tipo:"", modelo:"", objetivos:[]};
  if (perfil.equipo !== "camara") return {tipo:"movil", modelo:txt("Móvil","Phone"), objetivos:[]};
  const detalle = equipo(perfil);
  return {tipo:"camara", modelo:nombreCamara(config,perfil,detalle).slice(0,100),
    objetivos:rangosDe(perfil,detalle).map(r=>r.texto.replace("-","–")+" mm")};
}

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
    equipo:"",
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
    equipo:equipoDelPerfil().modelo,
    objetivo:toma ? toma.rango.texto.replace("-","–")+" mm" : "",
    fecha: salida.fecha, escena, lugar: salida.lugar, titulo: r.titulo, guardada: !!hoy.sinConexion,
    hora,
    nubes: meteo?.total, lluvia: meteo?.prob, viento: meteo?.viento,
    sugerencia: toma ? [toma.focal+" mm","f/"+toma.apertura,"1/"+toma.velocidad+" s","ISO "+toma.iso].join(" · ") : ""
  };
  return salida;
}

export function planDisponible() {
  return !!(hoy.vistaLista && hoy.prev && !hoy.consultando && itemActual() &&
    ["amanecer", "atardecer", "luna"].includes(hoy.pestana) && resultadoActual());
}

export function soloCoordenadas(nombre) {
  return /^\s*[+-]?\d+(?:\.\d+)?\s*,\s*[+-]?\d+(?:\.\d+)?\s*$/.test(nombre);
}
