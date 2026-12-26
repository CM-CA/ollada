/* Asistente de equipo: las respuestas son un borrador hasta pulsar Guardar. */
import * as Perfil from "../../nucleo/perfil.js";
import { config } from "../datos.js";
import { hoy, repintar } from "./estado.svelte.js";
import { equipo, leer, guardar, txt } from "../../nucleo/salida.js";
import { validarFocal, TIPOS_OBJETIVO, pasosNDGuardados } from "../../nucleo/optica.js";

export const resumenEquipo = () => (hoy.perfil ? Perfil.resumen(config.perfil, hoy.perfil) : "");

export function abrirAsistente(conBienvenida) {
  const perfil = $state.snapshot(hoy.perfil);
  hoy.equipoAviso = '';
  hoy.asistente = { paso: conBienvenida ? -1 : 0, conBienvenida: !!conBienvenida, perfil, detalle: equipo(perfil) };
}

export function pasosEquipo(perfil) {
  return perfil.equipo === 'camara'
    ? ['equipo','marca','camara','objetivos','tripode','accesorios','nivel','guardar']
    : ['equipo','tripode','accesorios','nivel','guardar'];
}

export function elegirOpcion(id) {
  const a = hoy.asistente;
  if (!a) return;
  const campo = pasosEquipo(a.perfil)[a.paso];
  const q = config.perfil.preguntas.find(x=>x.id===campo);
  if (!q) return;
  const anterior = a.perfil;
  const valor = q.multiple ? (anterior[campo].includes(id)?anterior[campo].filter(x=>x!==id):[...anterior[campo],id]) : id;
  a.perfil = Perfil.responder(config.perfil, anterior, campo, valor);
  if (anterior.marca !== a.perfil.marca || anterior.equipo !== a.perfil.equipo) a.detalle = equipo(a.perfil);
}

export function focalesValidas(a) {
  return a.perfil.equipo !== 'camara' || TIPOS_OBJETIVO.every(k=>!a.perfil.objetivos.includes(k)||(['angular','otro'].includes(k)&&!a.detalle[k])||validarFocal(a.detalle[k]));
}

function cerrarAsistente(guardarCambios) {
  const a = hoy.asistente;
  if (guardarCambios) {
    if (!focalesValidas(a)) return;
    const perfil = $state.snapshot(a.perfil);
    const detalle = $state.snapshot(a.detalle);
    for(const k of TIPOS_OBJETIVO) if(perfil.objetivos.includes(k)) detalle[k]=validarFocal(detalle[k])||'';
    detalle.nd=pasosNDGuardados(detalle);
    // Guardar también los detalles de la marca sin modificar otras marcas.
    const detalleOk = guardar('detalle',{...leer('detalle',{}),[perfil.marca]:detalle});
    const perfilOk = Perfil.guardar(perfil);
    hoy.perfil = perfil;
    // Cambiar la mochila en Planificar nunca reescribe el perfil guardado.
    hoy.tomas = {};
    hoy.tripodeHoy = null;
    hoy.equipoAviso = detalleOk && perfilOk ? txt('Equipo guardado en este dispositivo','Gear saved on this device') : txt('No se pudo guardar todo el equipo en este dispositivo','Could not save all gear on this device');
    if (hoy.listas) repintar();
  }
  hoy.asistente = null;
}

export function accionAsistente(que) {
  const a = hoy.asistente;
  if (!a) return;
  if (que === 'empezar') a.paso = 0;
  else if (que === 'saltar-todo') { Perfil.guardar($state.snapshot(hoy.perfil)); cerrarAsistente(false); }
  else if (que === 'cancelar') cerrarAsistente(false);
  else if (que === 'guardar') cerrarAsistente(true);
  else if (que === 'siguiente') {
    if (pasosEquipo(a.perfil)[a.paso]==='objetivos'&&!focalesValidas(a)) return;
    const campo=pasosEquipo(a.perfil)[a.paso];
    if(config.perfil.preguntas.some(q=>q.id===campo)) a.perfil=Perfil.responder(config.perfil,a.perfil,campo,a.perfil[campo]);
    a.paso=Math.min(a.paso+1,pasosEquipo(a.perfil).length-1);
  } else if (que === 'atras') a.paso=Math.max(a.conBienvenida?-1:0,a.paso-1);
}

export function elegirTripode(valor) {
  hoy.tripodeHoy = valor;
  hoy.recetaAbierta = true;
}

export function elegirObjetivo(valor, genero) {
  hoy.tomas[genero] = {...hoy.tomas[genero], objetivo:valor};
  hoy.recetaAbierta = true;
}

export function elegirEncuadre(genero,destino) {
  hoy.tomas[genero] = {...hoy.tomas[genero], destino};
}
