/*
 * El buscador de Aprender: busca en las lecciones (título, resumen, idea clave y texto) y en el nombre de los términos del glosario.
 * Son funciones puras sobre los datos. Lo que escribe la persona solo se trata como texto: se normaliza y se compara con `includes`,
 * nunca se mete en una expresión regular ni se pinta como HTML.
 *
 * Una palabra de la consulta encuentra un texto si EMPIEZA alguna de sus palabras («iso» encuentra «ISO» y no «aviso») y todas las palabras
 * de la consulta tienen que encontrarlo. Sin tildes ni mayúsculas.
 */
import { partes } from "./recetas.js";

export const MIN_CARACTERES = 2;
const MAX_CONSULTA = 100; // lo que pasa de aquí se ignora: una consulta enorme no cuesta nada
// Lo que pesa dónde coincide una palabra, para ordenar: título > resumen > idea clave > texto
const PESOS = { titulo: 8, resumen: 4, idea: 3, texto: 1 };

/** Minúsculas, sin tildes, todo lo que no sea letra o número pasa a un espacio, y espacios recortados y colapsados. */
export function normalizar(texto) {
  if (typeof texto !== "string") return "";
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** El texto que se lee, sin las marcas de los términos del glosario ([[id|etiqueta]] queda en «etiqueta»). */
export function textoPlano(texto) {
  if (typeof texto !== "string") return "";
  return partes(texto).map((p) => (p.id ? p.etiqueta : p.texto)).join("");
}

// Los textos que se leen de una lección, sin marcas
function textosDe(leccion) {
  return (leccion.bloques || []).flatMap((b) => (Array.isArray(b.items) ? b.items : typeof b.texto === "string" ? [b.texto] : [])).map(textoPlano);
}

/** El índice de búsqueda: las lecciones, en el orden de la lista, con su texto normalizado, y los términos del glosario. */
export function crearIndice(config) {
  const { indice, porId } = config.lecciones;
  const lecciones = indice.grupos.flatMap((g) => g.lecciones).map((id) => {
    const l = porId[id];
    const idea = textoPlano(((l.bloques || []).find((b) => b.tipo === "idea") || {}).texto);
    return {
      id, titulo: l.titulo, resumen: l.resumen, idea, minutos: l.minutos, para: l.para, revision: typeof l.revision === "string" ? l.revision : "",
      // « » delante y detrás: una palabra empieza donde hay un espacio delante
      campos: {
        titulo: " " + normalizar(l.titulo) + " ", resumen: " " + normalizar(l.resumen) + " ",
        idea: " " + normalizar(idea) + " ", texto: " " + normalizar(textosDe(l).join(" ")) + " "
      }
    };
  });
  const terminos = Object.keys(config.glosario || {}).map((id) => ({
    id, termino: textoPlano(config.glosario[id].termino), texto: textoPlano(config.glosario[id].texto),
    clave: " " + normalizar(config.glosario[id].termino + " " + id) + " "
  }));
  return { lecciones, terminos };
}

const enCampo = (campo, palabra) => campo.includes(" " + palabra);

// Los datos de una lección tal como se ven en una fila de resultados (sin el texto normalizado)
const filaDe = ({ id, titulo, resumen, idea, minutos, para, revision }) => ({ id, titulo, resumen, idea, minutos, para, revision });

/** { activa, lecciones, terminos }. `activa` es false si la consulta tiene menos de MIN_CARACTERES letras o números: entonces no se busca. */
export function buscar(indice, consulta) {
  const q = normalizar(typeof consulta === "string" ? consulta.slice(0, MAX_CONSULTA) : "");
  if (q.length < MIN_CARACTERES) return { activa: false, lecciones: [], terminos: [] };
  const palabras = [...new Set(q.split(" "))];
  const terminos = indice.terminos.filter((t) => palabras.every((p) => enCampo(t.clave, p))).map(({ id, termino, texto }) => ({ id, termino, texto }));
  const puntuadas = [];
  indice.lecciones.forEach((l, orden) => {
    let puntos = 0;
    for (const p of palabras) {
      // la palabra suma lo que pesa el mejor campo donde aparece; si no aparece en ninguno, la lección no cuenta
      const mejor = Object.keys(PESOS).reduce((m, campo) => (enCampo(l.campos[campo], p) ? Math.max(m, PESOS[campo]) : m), 0);
      if (!mejor) return;
      puntos += mejor;
    }
    puntuadas.push({ l, puntos, orden });
  });
  puntuadas.sort((a, b) => b.puntos - a.puntos || a.orden - b.orden);
  return { activa: true, lecciones: puntuadas.map((x) => filaDe(x.l)), terminos };
}
