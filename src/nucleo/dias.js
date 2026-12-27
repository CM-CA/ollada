import {DIAS_PLAN} from "./semana.js";
/*
 * Qué días o noches se pueden consultar en cada género, cómo se llaman y qué pestaña se abre primero.
 * Es la lógica de la pantalla «Hoy» (días, noches, pestaña por defecto y formato), separada de los componentes.
 * El tipo de lista depende del motor del género, no del género: un género nuevo que use un motor existente funciona sin tocar esto.
 */
import * as Astro from "./astro.js";
import { mayus, minus, plantilla } from "./formato.js";
import { locale } from "../idioma/index.js";

const HORA = 3600000;

// Noches (de la puesta de un día al amanecer del siguiente) que aún no han terminado
function nochesDe(prev, ahora) {
  const noches = [];
  for (let i = 0; i < prev.dias.length - 1; i++) {
    const inicio = prev.dias[i].puesta, fin = prev.dias[i + 1].amanecer;
    if (fin > ahora) noches.push({ fecha: prev.dias[i].fecha, inicio, fin });
  }
  return noches;
}

function listaDe(g, prev, ahora) {
  if (g.motor === "puntos-ventana") {
    return prev.dias.filter((d) => d[g.evento] + g.ventana.despuesMin * 60000 > ahora)
      .map((d) => ({ fecha: d.fecha, evento: d[g.evento], dia: d })).slice(0, DIAS_PLAN);
  }
  return nochesDe(prev, ahora).slice(0, DIAS_PLAN);
}

/*
 * El sol y la luna de un día («2026-11-19») en un lugar, con el día del calendario de allí: `prev` (la previsión preparada) da el
 * desfase horario del lugar. Sin `prev` (aún no hay previsión), con el del dispositivo.
 */
function diaDe(fecha, lat, lon, prev) {
  if (!prev || !Number.isFinite(prev.desfaseMs)) return Astro.calcularDia(new Date(fecha + "T12:00:00"), lat, lon);
  const mediodia = new Date(Date.parse(fecha + "T12:00:00Z") - prev.desfaseMs);
  return Astro.calcularDia(mediodia, lat, lon, prev.desfaseMs / 60000);
}

// Una noche se identifica con la fecha de su atardecer. Al menguar la Luna,
// el recorrido de la madrugada de ese mismo día puede haber terminado ya.
// Conservamos la fase al atardecer y buscamos la salida que pertenece a la noche.
export function lunaDeNoche(fecha, lat, lon, prev) {
  const {sol,luna} = diaDe(fecha,lat,lon,prev);
  if (!sol.puesta || luna.siempreVisible) return luna;
  if (luna.seSitua > sol.puesta || (luna.sale && !luna.seSitua)) return luna;
  const manana = new Date(Date.parse(fecha+"T12:00:00Z")+86400000).toISOString().slice(0,10);
  const siguiente = diaDe(manana,lat,lon,prev);
  const prox = siguiente.luna;
  if (prox.sale && (!siguiente.sol.amanecer || prox.sale < siguiente.sol.amanecer)) {
    const {sale,seSitua,azSale,azSeSitua,palabraSale,palabraSeSitua,alturaMaxima} = prox;
    return {...luna, sale,seSitua,azSale,azSeSitua,palabraSale,palabraSeSitua,alturaMaxima,
      saleAlDiaSiguiente:true, seSituaAlDiaSiguiente:!!seSitua, nuncaVisible:false};
  }
  return {...luna, sinTramo:true};
}

function lunaDe(item, lat, lon, prev) {
  return Number.isFinite(item.inicio) ? lunaDeNoche(item.fecha,lat,lon,prev) : diaDe(item.fecha, lat, lon, prev).luna;
}

/*
 * El resultado del semáforo para un día (atardecer) o una noche (luna) de la lista. Lo usan el panel grande y los
 * botones de día (cada uno lleva su semáforo), para que nunca puedan discrepar. Puede ser null si aún no hay previsión
 * para esa hora (solo en géneros de «puntos en una ventana»).
 *   S: el semáforo creado con la configuración; item: un elemento de `listaDe`; lat, lon, ahora: lugar e instante.
 */
function evaluarDia({ S, g, prev, item, lat, lon, ahora, luna }) {
  if (g.motor === "puntos-ventana") return S.evaluar(g.id, prev, { dia: item.dia });
  const fraccion = (luna ?? lunaDe(item, lat, lon, prev)).fraccion;
  const enCurso = item.inicio <= ahora; // una noche en curso se evalúa solo desde ahora
  return S.evaluar(g.id, prev, { inicio: item.inicio, fin: item.fin, lat, lon, fraccion, desde: enCurso ? ahora : undefined });
}

// La cabecera, los días, el panel y el diario consultan los mismos datos.
// Cada previsión tiene su propia memoria, incluidas las horas sin resultado.
export function crearConsultaDias({ S, prev, lat, lon, ahora }) {
  const dias = new WeakMap();
  return (g, item) => {
    if (!prev || !g || !item) return null;
    const guardado = dias.get(item);
    if (guardado?.genero === g) return guardado;
    const luna = g.motor === "mejor-hora-nocturna" ? lunaDe(item, lat, lon, prev) : null;
    const resultado = evaluarDia({ S, g, prev, item, lat, lon, ahora, luna });
    const detalle = { genero:g, luna, resultado };
    dias.set(item, detalle);
    return detalle;
  };
}

function fechaLugar(ms, prev) { return new Date(ms + prev.desfaseMs).toISOString().slice(0, 10); }
// La hora (0 a 23) en el lugar; sin previsión, la del dispositivo
function horaLugar(ms, prev) { return prev && Number.isFinite(prev.desfaseMs) ? new Date(ms + prev.desfaseMs).getUTCHours() : new Date(ms).getHours(); }

// Con `enFrase` es para ir dentro de una frase (el aviso del lector de pantalla): «hoy», «mañana», «sábado»; en inglés
// «today», «tomorrow», pero «Saturday», porque los días de la semana se escriben como los da el idioma.
function etiquetaDia(g, x, prev, ahora, { enFrase = false } = {}) {
  const e = g.etiquetasDia, hoy = fechaLugar(ahora, prev), manana = fechaLugar(ahora + 24 * HORA, prev);
  const relativa = (texto) => (enFrase ? minus(texto) : texto);
  if (g.motor === "mejor-hora-nocturna" && x.inicio <= ahora && e.ahora) return relativa(e.ahora);
  const nombre = new Date(x.fecha + "T12:00:00").toLocaleDateString(locale, { weekday: "long" });
  const dia = enFrase ? nombre : mayus(nombre);
  return x.fecha === hoy ? relativa(plantilla(e.hoy, { dia })) : x.fecha === manana ? relativa(plantilla(e.manana, { dia })) : plantilla(e.otro, { dia });
}

// El día del mes de un botón de día («22»), sin cero a la izquierda. Una noche lleva el de la tarde en que empieza.
function numeroDia(x) { return Number(x.fecha.slice(8, 10)); }

// La pestaña que se abre sola según la hora, con tres franjas (los minutos están en generos.json):
//   1. Noche: desde `nocheDespuesPuestaMin` después de la puesta hasta `amanecerAntesMin` antes de la salida del sol siguiente.
//      En latitudes de noches cortas esa franja puede quedar vacía: entonces nunca se abre la pestaña nocturna.
//   2. Amanecer: desde `amanecerAntesMin` antes hasta `amanecerDespuesMin` después de la salida del sol.
//   3. El resto del día, la normal (`porDefecto`).
// `indice` es config.indice (generos.json).
function pestanaPorDefecto(indice, prev, ahora) {
  const MIN = 60000;
  const n = nochesDe(prev, ahora)[0];
  const deNoche = n && ahora >= n.inicio + indice.nocheDespuesPuestaMin * MIN && ahora < n.fin - indice.amanecerAntesMin * MIN;
  if (deNoche) return indice.porDefectoDeNoche;
  const deAmanecer = prev.dias.some((d) => ahora >= d.amanecer - indice.amanecerAntesMin * MIN && ahora < d.amanecer + indice.amanecerDespuesMin * MIN);
  return deAmanecer ? indice.porDefectoDeAmanecer : indice.porDefecto;
}

/*
 * Lo que la pantalla necesita justo después de recibir la previsión: la previsión preparada, la lista de días de cada
 * género, la pestaña que se muestra y el día que se abre primero.
 *   datos: respuesta de Open-Meteo; ahora: instante en ms; pestanaElegida: si el usuario ya eligió pestaña (entonces se respeta `pestana`).
 */
function prepararVista({ config, S, datos, lat, lon, ahora, pestanaElegida, pestana }) {
  const prev = S.prepararPrevision(datos);
  const listas = Object.fromEntries(config.indice.orden.map((id) => [id, listaDe(config.generos[id], prev, ahora)]));
  const pestanaFinal = pestanaElegida ? pestana : pestanaPorDefecto(config.indice, prev, ahora);
  let indice = 0;
  // Si la noche en curso ya no tiene luna alta, se empieza por la siguiente
  const g = config.generos[pestanaFinal];
  if (g.motor === "mejor-hora-nocturna") {
    const n = listas[g.id][0];
    if (n && n.inicio <= ahora) {
      const r = evaluarDia({ S, g, prev, item: n, lat, lon, ahora });
      if (r.nivel === "ninguno" && listas[g.id].length > 1) indice = 1;
    }
  }
  return { prev, listas, pestana: pestanaFinal, indice, ahora };
}

export { nochesDe, listaDe, evaluarDia, fechaLugar, horaLugar, etiquetaDia, numeroDia, diaDe, lunaDe, pestanaPorDefecto, prepararVista };
