/*
 * Validación de las lecciones de Aprender: el índice (lecciones.json: grupos y etiquetas) y cada lección (bloques, términos, dibujos citados,
 * minutos y el tope de palabras).
 */
import { DIBUJOS } from "../../dibujos/index.js";
import { FOTOS } from "../../fotos/index.js";
import { esNumero, esTexto, esObjeto } from "./base.js";
import { revisarTerminos, contarPalabras } from "./terminos.js";
import { REVISION } from "../novedades.js";

const PARA_LECCION = ["camara", "movil", "todos"];
const BLOQUES_LECCION = ["subtitulo", "parrafo", "lista", "idea", "dibujo", "foto", "simulador", "pruebalo"];

// Los simuladores que sabe dibujar la app (src/componentes/Simulador.svelte) y los textos que cada uno necesita
export const SIMULADORES = ["exposicion"];
const LUCES_SIMULADOR = ["sol", "nublado", "interior"];
const RESULTADOS_SIMULADOR = ["muyOscura", "oscura", "bien", "clara", "muyClara"];
const CON_PASOS_SIMULADOR = ["muyOscura", "muyClara"]; // dicen cuántos pasos de luz: llevan el hueco {n}
const TRES_NIVELES_SIMULADOR = ["fondo", "movimiento", "grano"];

// Lo que se lee cómodo: unas 125 palabras por minuto. Una lección buena se lee en 10 minutos como máximo (1250 palabras): pasar de ahí avisa.
// El tope de verdad es 1750: es el margen para trabajar una lección sin que la validación pare, y si pasa de ahí se parte en dos.
export const PALABRAS_POR_MINUTO = 125;
export const PALABRAS_RECOMENDADAS_LECCION = 1250;
export const PALABRAS_MAX_LECCION = 1750;
export const MINUTOS_MAX_LECCION = Math.ceil(PALABRAS_MAX_LECCION / PALABRAS_POR_MINUTO);

// Las palabras que se leen en una lección: los textos y los elementos de las listas (no el alt ni el pie de un dibujo o una foto, ni el simulador).
// Un término [[id|texto]] cuenta como su texto.
const BLOQUES_DE_TEXTO = ["subtitulo", "parrafo", "idea", "pruebalo"];
export const palabrasDeLeccion = (l) => (Array.isArray(l.bloques) ? l.bloques : []).reduce((n, b) => {
  if (!esObjeto(b)) return n;
  const textos = b.tipo === "lista" ? (Array.isArray(b.items) ? b.items : []) : BLOQUES_DE_TEXTO.includes(b.tipo) ? [b.texto] : [];
  return n + textos.filter(esTexto).reduce((m, t) => m + contarPalabras(t), 0);
}, 0);

// Los minutos que dice una lección según sus palabras: hasta 250, 2; hasta 450, 3 (las lecciones cortas de siempre); después, a 125 por minuto.
export const minutosDeLectura = (palabras) => (palabras <= 250 ? 2 : palabras <= 450 ? 3 : Math.ceil(palabras / PALABRAS_POR_MINUTO));

// Las lecciones que pasan de lo recomendado (sin llegar al tope): avisos, no errores. Va sobre datos que pueden estar mal formados, así que no falla.
export function avisosDeLecciones(config) {
  const L = config && config.lecciones;
  if (!esObjeto(L) || !esObjeto(L.indice) || !Array.isArray(L.indice.grupos) || !esObjeto(L.porId)) return [];
  return L.indice.grupos.flatMap((g) => (esObjeto(g) && Array.isArray(g.lecciones) ? g.lecciones : []))
    .filter((id) => esObjeto(L.porId[id]))
    .map((id) => [id, palabrasDeLeccion(L.porId[id])])
    .filter(([, p]) => p > PALABRAS_RECOMENDADAS_LECCION)
    .map(([id, p]) => "lecciones/" + id + ": tiene " + p + " palabras y lo recomendado es " + PALABRAS_RECOMENDADAS_LECCION + " como máximo (unos " + PALABRAS_RECOMENDADAS_LECCION / PALABRAS_POR_MINUTO + " minutos de lectura)");
}

function validarLeccion(l, id, glosario, errores) {
  const d = "lecciones/" + id;
  if (l.id !== id) errores.push(d + ".id: debe ser «" + id + "» (como el nombre del archivo)");
  ["titulo", "resumen"].forEach((k) => { if (!esTexto(l[k])) errores.push(d + "." + k + ": falta el texto"); });
  if (!esNumero(l.minutos) || !Number.isInteger(l.minutos) || l.minutos < 1 || l.minutos > MINUTOS_MAX_LECCION) errores.push(d + ".minutos: debe ser un número entero de 1 a " + MINUTOS_MAX_LECCION);
  if (!PARA_LECCION.includes(l.para)) errores.push(d + ".para: debe ser uno de " + PARA_LECCION.join(", "));
  // La revisión es opcional: la fecha del último cambio que merece avisar en Aprender («Actualizada»); igual en todos los idiomas
  if (Object.hasOwn(l, "revision") && !(typeof l.revision === "string" && REVISION.test(l.revision))) errores.push(d + ".revision: debe ser una fecha AAAA-MM-DD (con -N detrás si hay dos cambios el mismo día) o no estar");
  if (!Array.isArray(l.bloques) || !l.bloques.length) { errores.push(d + ".bloques: debe haber al menos uno"); return; }
  const texto = (t, donde) => {
    if (!esTexto(t)) { errores.push(donde + ": falta el texto"); return; }
    revisarTerminos(t, donde, glosario, errores);
  };
  l.bloques.forEach((b, i) => {
    const a = d + ".bloques[" + i + "]";
    if (!esObjeto(b) || !BLOQUES_LECCION.includes(b.tipo)) {
      errores.push(a + ".tipo: el tipo «" + (esObjeto(b) ? b.tipo : b) + "» no existe (valen " + BLOQUES_LECCION.join(", ") + ")");
      return;
    }
    if (b.tipo === "lista") {
      if (!Array.isArray(b.items) || !b.items.length) errores.push(a + ".items: debe haber al menos un elemento");
      else b.items.forEach((t, j) => texto(t, a + ".items[" + j + "]"));
    } else if (b.tipo === "dibujo") {
      if (!/^[a-z0-9-]+$/.test(b.id || "")) errores.push(a + ".id: falta (solo letras minúsculas, números y guiones)");
      else if (!DIBUJOS[b.id]) errores.push(a + ".id: el dibujo «" + b.id + "» no existe (hay " + Object.keys(DIBUJOS).join(", ") + ")");
      ["alt", "pie"].forEach((k) => { if (!esTexto(b[k])) errores.push(a + "." + k + ": falta el texto"); });
    } else if (b.tipo === "foto") {
      if (!/^[a-z0-9-]+$/.test(b.id || "")) errores.push(a + ".id: falta (solo letras minúsculas, números y guiones)");
      else if (!Object.hasOwn(FOTOS, b.id)) errores.push(a + ".id: la foto «" + b.id + "» no existe (hay " + Object.keys(FOTOS).join(", ") + ")");
      ["alt", "pie"].forEach((k) => { if (!esTexto(b[k])) errores.push(a + "." + k + ": falta el texto"); });
    } else if (b.tipo === "simulador") {
      validarSimulador(b, a, errores);
    } else {
      texto(b.texto, a + ".texto");
    }
  });
  const palabras = palabrasDeLeccion(l);
  if (palabras > PALABRAS_MAX_LECCION) errores.push(d + ": tiene " + palabras + " palabras y el máximo es " + PALABRAS_MAX_LECCION + " (si pasa, se parte en dos lecciones)");
}

// Un bloque «simulador»: el id del simulador, la alternativa y el pie, y todos los textos de sus controles y de su lectura
function validarSimulador(b, a, errores) {
  if (!SIMULADORES.includes(b.id)) errores.push(a + ".id: el simulador «" + b.id + "» no existe (hay " + SIMULADORES.join(", ") + ")");
  ["alt", "pie"].forEach((k) => { if (!esTexto(b[k])) errores.push(a + "." + k + ": falta el texto"); });
  const t = esObjeto(b.textos) ? b.textos : {};
  if (!esObjeto(b.textos)) errores.push(a + ".textos: faltan los textos del simulador");
  const t_ = a + ".textos";
  ["luz", "apertura", "tiempo", "iso", "reiniciar"].forEach((k) => { if (!esTexto(t[k])) errores.push(t_ + "." + k + ": falta el texto"); });
  LUCES_SIMULADOR.forEach((k) => { if (!esTexto((t.luces || {})[k])) errores.push(t_ + ".luces." + k + ": falta el texto"); });
  RESULTADOS_SIMULADOR.forEach((k) => {
    const r = (t.resultado || {})[k];
    if (!esTexto(r)) errores.push(t_ + ".resultado." + k + ": falta el texto");
    else if (CON_PASOS_SIMULADOR.includes(k) && !r.includes("{n}")) errores.push(t_ + ".resultado." + k + ": debe llevar el hueco {n}");
  });
  TRES_NIVELES_SIMULADOR.forEach((k) => {
    const v = t[k];
    if (!Array.isArray(v) || v.length !== 3) { errores.push(t_ + "." + k + ": deben ser 3 textos (de menos a más)"); return; }
    v.forEach((x, j) => { if (!esTexto(x)) errores.push(t_ + "." + k + "[" + j + "]: falta el texto"); });
  });
}

export function validarLecciones(config, errores) {
  const L = config.lecciones;
  if (!esObjeto(L) || !esObjeto(L.indice)) { errores.push("lecciones.json: falta o no es un objeto"); return; }
  const ix = L.indice;
  ["titulo", "subtitulo"].forEach((k) => { if (!esTexto(ix[k])) errores.push("lecciones.json." + k + ": falta el texto"); });
  const et = ix.etiquetas || {};
  ["ideaClave", "pruebalo", "volver", "noExiste", "aprendePorQue", "nueva", "actualizada", "vista", "marcarVista", "quitarVista", "hayNovedades", "buscar", "buscarAyuda", "borrarBusqueda", "glosario", "resultados", "sinResultados", "progreso", "indice"].forEach((k) => { if (!esTexto(et[k])) errores.push("lecciones.json.etiquetas." + k + ": falta el texto"); });
  if (!esTexto(et.minutos) || !et.minutos.includes("{n}")) errores.push("lecciones.json.etiquetas.minutos: falta el texto (debe llevar el hueco {n})");
  // Los textos del buscador y del contador llevan huecos que la pantalla rellena
  [["resultados", ["{n}"]], ["sinResultados", ["{q}"]], ["progreso", ["{n}", "{total}"]]].forEach(([k, huecos]) => {
    if (esTexto(et[k])) huecos.forEach((h) => { if (!et[k].includes(h)) errores.push("lecciones.json.etiquetas." + k + ": debe llevar el hueco " + h); });
  });
  PARA_LECCION.forEach((k) => { if (!esTexto((et.para || {})[k])) errores.push("lecciones.json.etiquetas.para." + k + ": falta el texto"); });
  if (!Array.isArray(ix.grupos) || !ix.grupos.length) { errores.push("lecciones.json.grupos: debe haber al menos un grupo"); return; }
  const vistas = new Set();
  ix.grupos.forEach((g, i) => {
    const a = "lecciones.json.grupos[" + i + "]";
    if (!esObjeto(g)) { errores.push(a + ": debe ser un objeto"); return; }
    ["id", "titulo", "subtitulo"].forEach((k) => { if (!esTexto(g[k])) errores.push(a + "." + k + ": falta el texto"); });
    if (!Array.isArray(g.lecciones) || !g.lecciones.length) { errores.push(a + ".lecciones: debe haber al menos una"); return; }
    g.lecciones.forEach((id) => {
      if (vistas.has(id)) errores.push(a + ".lecciones: «" + id + "» está repetida");
      vistas.add(id);
      const l = (L.porId || {})[id];
      if (!esObjeto(l)) { errores.push(a + ".lecciones: la lección «" + id + "» no tiene archivo en data/lecciones/"); return; }
      validarLeccion(l, id, config.glosario || {}, errores);
    });
  });
  validarEmpieza(ix.empieza, vistas, errores);
}

// «Empieza aquí»: título, subtítulo y lecciones que ya están en algún grupo (y sin repetir)
function validarEmpieza(e, enGrupos, errores) {
  if (!esObjeto(e)) { errores.push("lecciones.json.empieza: falta (título, subtítulo y lecciones)"); return; }
  ["titulo", "subtitulo"].forEach((k) => { if (!esTexto(e[k])) errores.push("lecciones.json.empieza." + k + ": falta el texto"); });
  if (!Array.isArray(e.lecciones) || !e.lecciones.length) { errores.push("lecciones.json.empieza.lecciones: debe haber al menos una"); return; }
  const propias = new Set();
  e.lecciones.forEach((id) => {
    if (propias.has(id)) errores.push("lecciones.json.empieza.lecciones: «" + id + "» está repetida");
    propias.add(id);
    if (!enGrupos.has(id)) errores.push("lecciones.json.empieza.lecciones: la lección «" + id + "» no está en ningún grupo");
  });
}

