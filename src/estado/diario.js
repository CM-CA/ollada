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
import { ajustesDeToma } from "../nucleo/toma.js";

export function equipoDelPerfil() {
  const perfil = hoy.perfil || cargarPerfil(config.perfil);
  if (!perfil.respondidas.includes("equipo")) return {tipo:"", modelo:""};
  if (perfil.equipo !== "camara") return {tipo:"movil", modelo:txt("Móvil","Phone")};
  const detalle = equipo(perfil);
  return {tipo:"camara", modelo:nombreCamara(config,perfil,detalle).slice(0,100)};
}

export function fechaLocal() {
  const ahora = new Date();
  return new Date(+ahora - ahora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Una elección del mapa solo es válida para el destino, zona y noche de origen.
export function seleccionLunar() {
  const m = hoy.horaMapa;
  if (!m || hoy.pestana!=="luna" || m.fecha!==itemActual()?.fecha ||
      m.lat!==hoy.lugar?.lat || m.lon!==hoy.lugar?.lon || !m.zona || m.zona!==hoy.prev?.zona) return null;
  return m;
}

export function nuevaSalida() {
  const perfil = hoy.perfil || cargarPerfil(config.perfil);
  const detalle = equipo(perfil);
  const lugar = hoy.lugar || cargarLugar();
  const camara = perfil.equipo === "camara";
  const item = hoy.vistaLista && hoy.prev && !hoy.consultando ? itemActual() : null;
  const escena = item && ["atardecer","amanecer","luna"].includes(hoy.pestana) ? hoy.pestana : "otra";
  const salida = {
    id: crypto.randomUUID(), creada: Date.now(), fecha: item?.fecha || fechaLocal(), escena,
    lugar: lugar?.nombre || "", notas: "", ajustes: "", favorita: false, hora: "", objetivo: "", foto: false,
    equipo:"",
    plan: null
  };
  if (!item || escena === "otra") return salida;
  const r = resultadoActual();
  if (!r) return salida;
  const luna = escena === "luna";
  const elegida = seleccionLunar()?.hora;
  const instante = luna ? (elegida ?? r.mejorHora) : item.evento;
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
    ...(elegida!=null ? {horaElegida:true} : {}),
    equipo:equipoDelPerfil().modelo,
    objetivo:toma ? toma.rango.texto.replace("-","–")+" mm" : "",
    fecha: salida.fecha, escena, lugar: salida.lugar, titulo: r.titulo, guardada: !!hoy.sinConexion,
    hora,
    nubes: meteo?.total, lluvia: meteo?.prob, viento: meteo?.viento,
    sugerencia: toma ? [toma.focal+" mm","f/"+toma.apertura,"1/"+toma.velocidad+" s","ISO "+toma.iso].join(" · ") : ""
  };
  return salida;
}

// Sin servicio, el mapa sigue teniendo prioridad sobre la última elección de esta pestaña.
export function diaDeCampo() {
  const dia = hoy.planMapa?.dia ?? hoy.sinPrevision?.fecha ?? fechaLocal();
  return /^\d{4}-\d{2}-\d{2}$/.test(dia) && dia >= "1900-01-01" &&
    Number.isFinite(Date.parse(dia)) && new Date(dia).toISOString().startsWith(dia) ? dia : "";
}
export function escenaDeCampo() {
  const plan = hoy.planMapa;
  if (plan?.escena) return plan.escena;
  if (plan?.lunar || (!plan && hoy.pestana==="luna")) return "luna";
  return hoy.pestana==="amanecer" ? "amanecer" : "atardecer";
}

const claveCampo = "ollada:sin-prevision";
export function recordarSeleccion(dia,escena) {
  try {
    const {lat,lon} = hoy.lugar;
    sessionStorage.setItem(claveCampo,JSON.stringify({lat,lon,hoy:fechaLocal(),dia,escena}));
  } catch { /* La selección sigue en memoria. */ }
}
export function recuperarSeleccion() {
  try {
    const dato = JSON.parse(sessionStorage.getItem(claveCampo));
    if (dato?.lat===hoy.lugar.lat && dato.lon===hoy.lugar.lon && dato.hoy===fechaLocal() &&
        dato.dia && ["luna","amanecer","atardecer"].includes(dato.escena)) {
      return {dia:dato.dia,escena:dato.escena,lunar:dato.escena==="luna"};
    }
  } catch { /* Sesión no disponible. */ }
  return null;
}

// El destino existe aunque no se conozcan la zona horaria, la hora ni el tiempo.
export function salidaSinPrevision(fecha,escena) {
  if (!hoy.lugar || !fecha) return null;
  const {punto} = referenciaPlan({punto:hoy.lugar});
  return {...nuevaSalida(),fecha,escena,punto,plan:null};
}

export function planDisponible() {
  return !!(hoy.vistaLista && hoy.prev && !hoy.consultando && itemActual() &&
    ["amanecer", "atardecer", "luna"].includes(hoy.pestana) && resultadoActual());
}

export function soloCoordenadas(nombre) {
  return /^\s*[+-]?\d+(?:\.\d+)?\s*,\s*[+-]?\d+(?:\.\d+)?\s*$/.test(nombre);
}
