/*
 * Formato de números, horas y textos para la pantalla, a la manera del idioma (`locale`: «es-ES», o la variante inglesa del teléfono).
 * Las horas se escriben en la zona horaria que se indique (la del lugar elegido, `prev.zona`); sin zona, en la del dispositivo.
 */
import { locale, t } from "../idioma/index.js";

// Una zona que el navegador no conoce no rompe nada: se usa la del dispositivo
function conZona(zona, formatear) {
  if (zona) { try { return formatear({ timeZone: zona }); } catch (e) { /* zona desconocida */ } }
  return formatear({});
}
const hm = (ms, zona) => ms == null ? "—" : conZona(zona, (z) => new Date(ms).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", ...z }));
/*
 * ¿Hay que decir de qué lugar es la hora? Si el lugar tiene la misma hora que el teléfono en ese instante (se compara el desfase, no el
 * nombre de la zona: París y Madrid tienen la misma), no: devuelve null. Si no, el nombre corto del lugar («Vigo» de «Vigo, Galicia»)
 * para escribir «hora de Vigo»; si aún no tiene nombre, la zona («America/New_York»).
 *   desfaseS: el desfase del lugar en segundos (utc_offset_seconds de la previsión); instante: ms; nombre y zona: del lugar.
 */
function otraHora({ desfaseS, instante, nombre, zona }) {
  if ((desfaseS || 0) === -new Date(instante).getTimezoneOffset() * 60) return null;
  return (nombre ? String(nombre).split(",")[0].trim() : "") || zona || null;
}

// El día del calendario («2026-11-19») de un instante en una zona horaria (sin zona, la del dispositivo)
const fechaEnZona = (ms, zona) => conZona(zona, (z) => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", ...z }).format(ms));
const pct = (v) => v == null ? "—" : t("formato.pct", { n: Math.round(v) });
// Un número con `cifras` decimales, con la coma o el punto del idioma («0,0» en español, «0.0» en inglés)
const decimal = (v, cifras) => v == null ? "—" : Number(v).toLocaleString(locale, { minimumFractionDigits: cifras, maximumFractionDigits: cifras });
// Guion que no se parte al final de línea («nor-noreste» no queda cortado)
const unida = (p) => (p || "").replace(/-/g, "‑");
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// La primera letra en minúscula, para meter una etiqueta o un título dentro de una frase («Poco probable» → «… poco probable»)
const minus = (t) => t.charAt(0).toLowerCase() + t.slice(1);
// Rellena los {huecos} de un texto con sus valores; un hueco sin valor sale como «—»
const plantilla = (texto, valores) => texto.replace(/\{(\w+)\}/g, (_, k) => (k in valores ? valores[k] : "—"));

/*
 * Igual que plantilla(), pero devuelve trozos {texto, negrita} en vez de un texto,
 * para pintarlos sin HTML. `negrita` lista las claves que van en negrita.
 */
function trozosDePlantilla(texto, valores, negrita = []) {
  const trozos = [];
  const re = /\{(\w+)\}/g;
  let desde = 0, m;
  while ((m = re.exec(texto))) {
    if (m.index > desde) trozos.push({ texto: texto.slice(desde, m.index) });
    trozos.push({ texto: String(m[1] in valores ? valores[m[1]] : "—"), negrita: negrita.includes(m[1]) });
    desde = m.index + m[0].length;
  }
  if (desde < texto.length) trozos.push({ texto: texto.slice(desde) });
  return trozos;
}

export { conZona, hm, fechaEnZona, otraHora, pct, decimal, unida, mayus, minus, plantilla, trozosDePlantilla };
