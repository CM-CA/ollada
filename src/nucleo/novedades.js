/*
 * Qué lecciones de Aprender son nuevas, cuáles se han actualizado y cuáles ha marcado la persona como vistas. Son funciones puras
 * (el almacén se pasa de fuera): lo guardado es solo del dispositivo y no sale de él.
 *
 * El estado es { abiertas, vistas }, dos objetos de «id de lección → revisión»:
 *  - abiertas: las lecciones que ya conoce (la primera vez, todas las que existen) y con qué revisión las conoció.
 *  - vistas: las que marcó con el botón «Marcar como vista» y con qué revisión.
 * Una lección es NUEVA si no está en `abiertas`; ACTUALIZADA si está pero su revisión de ahora es otra; y se enseña como VISTA solo si
 * la revisión con la que se marcó sigue siendo la de ahora. «Abrirla» la deja como conocida con la revisión de ahora.
 * La revisión (`revision` en el archivo de la lección) la pone quien edita cuando el cambio es de verdad; «» si no tiene.
 */
export const CLAVE_LECCIONES = "luz-y-foto:lecciones";
// «2026-12-01», o «2026-12-01-2» si hay dos cambios el mismo día
export const REVISION = /^[0-9]{4}-[0-9]{2}-[0-9]{2}(-[0-9]{1,2})?$/;
const ID = /^[a-z0-9-]{1,80}$/;

const revisionDe = (l) => (l && typeof l.revision === "string" && REVISION.test(l.revision) ? l.revision : "");
const idDe = (l) => (l && typeof l.id === "string" && ID.test(l.id) ? l.id : null);
const tiene = (o, k) => Object.hasOwn(o, k);
const esObjetoPlano = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/** El estado de quien abre la app por primera vez: todo lo que existe ya es conocido y nada está visto. */
export function estadoInicial(lecciones) {
  const abiertas = {};
  (Array.isArray(lecciones) ? lecciones : []).forEach((l) => { const id = idDe(l); if (id) abiertas[id] = revisionDe(l); });
  return { abiertas, vistas: {} };
}

// Se queda con lo que vale: ids de lecciones que existen y revisiones con forma de revisión (o vacías). Null si no tiene la forma de un estado.
function limpiar(crudo, lecciones) {
  if (!esObjetoPlano(crudo) || !esObjetoPlano(crudo.abiertas)) return null;
  const ids = new Set((Array.isArray(lecciones) ? lecciones : []).map(idDe).filter(Boolean));
  const valida = (v) => typeof v === "string" && (v === "" || REVISION.test(v));
  const filtrar = (o) => {
    const salida = {};
    if (!esObjetoPlano(o)) return salida;
    Object.keys(o).forEach((k) => { if (ids.has(k) && valida(o[k])) salida[k] = o[k]; });
    return salida;
  };
  const abiertas = filtrar(crudo.abiertas);
  // Un estado de verdad conoce al menos una lección que existe: si no queda ninguna, estaba roto y es como un primer uso
  // (si no, todas las lecciones saldrían como nuevas de golpe)
  if (ids.size && !Object.keys(abiertas).length) return null;
  return { abiertas, vistas: filtrar(crudo.vistas) };
}

function almacenPorDefecto() {
  try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (e) { return null; }
}

/**
 * Lo guardado, limpio. Sin nada, roto o con otra forma es un primer uso: se parte de `estadoInicial` y se guarda (si se puede), para que
 * las lecciones que lleguen después sí salgan como nuevas.
 */
export function leerEstado(almacen, lecciones) {
  const a = almacen === undefined ? almacenPorDefecto() : almacen;
  let estado = null;
  try {
    const texto = a ? a.getItem(CLAVE_LECCIONES) : null;
    if (typeof texto === "string" && texto) estado = limpiar(JSON.parse(texto), lecciones);
  } catch (e) { estado = null; }
  if (estado) return estado;
  const inicial = estadoInicial(lecciones);
  guardarEstado(inicial, a);
  return inicial;
}

/** Guarda el estado. Devuelve false si no hay almacenamiento o falla (la sesión sigue igual, solo que no queda nada). */
export function guardarEstado(estado, almacen) {
  try {
    const a = almacen === undefined ? almacenPorDefecto() : almacen;
    if (!a) return false;
    a.setItem(CLAVE_LECCIONES, JSON.stringify({ abiertas: estado.abiertas, vistas: estado.vistas }));
    return true;
  } catch (e) { return false; }
}

/** «nueva» (no estaba entre las conocidas), «actualizada» (conocida, con otra revisión) o null. */
export function etiquetaDe(estado, leccion) {
  const id = idDe(leccion);
  if (!id || !tiene(estado.abiertas, id)) return id ? "nueva" : null;
  return estado.abiertas[id] === revisionDe(leccion) ? null : "actualizada";
}

/** Si la persona la marcó como vista y la lección no ha cambiado desde entonces. */
export function estaVista(estado, leccion) {
  const id = idDe(leccion);
  return !!id && tiene(estado.vistas, id) && estado.vistas[id] === revisionDe(leccion);
}

/** Abrir una lección: pasa a ser conocida con su revisión de ahora (se quita «nueva» o «actualizada»). Devuelve un estado nuevo. */
export function abrir(estado, leccion) {
  const id = idDe(leccion);
  if (!id) return estado;
  return { abiertas: { ...estado.abiertas, [id]: revisionDe(leccion) }, vistas: estado.vistas };
}

/** Marcar o quitar la marca de vista. Marcar cuenta también como abrirla. Devuelve un estado nuevo. */
export function marcarVista(estado, leccion, vista) {
  const id = idDe(leccion);
  if (!id) return estado;
  const vistas = { ...estado.vistas };
  if (vista) vistas[id] = revisionDe(leccion); else delete vistas[id];
  return { abiertas: { ...estado.abiertas, [id]: revisionDe(leccion) }, vistas };
}

/** Si alguna lección es nueva o está actualizada sin abrir (lo que enciende el punto de la barra). */
export function hayNovedades(estado, lecciones) {
  return (Array.isArray(lecciones) ? lecciones : []).some((l) => etiquetaDe(estado, l) !== null);
}
