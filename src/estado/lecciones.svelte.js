/*
 * El estado de las lecciones para la pantalla: cuáles son nuevas o están actualizadas y cuáles ha marcado la persona como vistas.
 * La lógica está en src/nucleo/novedades.js; aquí solo se guarda en pantalla (reactivo) y en el dispositivo. Se lee al abrir la app:
 * la primera vez, todas las lecciones que hay cuentan como conocidas.
 */
import { config } from "./datos.js";
import { todasLasLecciones } from "../nucleo/lecciones.js";
import { leerEstado, guardarEstado, etiquetaDe, estaVista, abrir, marcarVista, hayNovedades } from "../nucleo/novedades.js";

const lecciones = todasLasLecciones(config);
const porId = new Map(lecciones.map((l) => [l.id, l]));

let estado = $state(leerEstado(undefined, lecciones));

const poner = (nuevo) => { estado = nuevo; guardarEstado(nuevo, undefined); };

/** «nueva», «actualizada» o null */
export const etiquetaDeLeccion = (id) => (porId.has(id) ? etiquetaDe(estado, porId.get(id)) : null);
/** Si la persona la marcó como vista (y no ha cambiado desde entonces) */
export const leccionVista = (id) => porId.has(id) && estaVista(estado, porId.get(id));
/** Si hay alguna lección nueva o actualizada sin abrir: enciende el punto de la barra */
export const hayLeccionesNuevas = () => hayNovedades(estado, lecciones);
/** Al abrir una lección deja de ser nueva o actualizada */
export function abrirLeccion(id) {
  if (!porId.has(id) || etiquetaDe(estado, porId.get(id)) === null) return;
  poner(abrir(estado, porId.get(id)));
}
/** El botón de la lección: marca o quita la marca de vista */
export function cambiarVista(id) {
  if (!porId.has(id)) return;
  const l = porId.get(id);
  poner(marcarVista(estado, l, !estaVista(estado, l)));
}
