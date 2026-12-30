// Lo que la pantalla Aprender lee de los datos (config.lecciones = { indice, porId }).

// La revisión de una lección (la fecha del último cambio que merece avisar, en `revision`) o «» si no tiene
const revisionDe = (l) => (typeof l.revision === "string" ? l.revision : "");

// Lo que se ve de una lección en su fila de la lista
const filaDe = (porId, id) => {
  const l = porId[id];
  return { id, titulo: l.titulo, resumen: l.resumen, minutos: l.minutos, para: l.para, revision: revisionDe(l) };
};

// La ruta de Aprender (lecciones.json → niveles): los niveles del perfil, en orden, y en cada uno sus lecciones en el orden de la ruta.
// Con el equipo de la persona («movil» o «camara», lo que respondió en Hoy) solo salen las que son para todos o para ese equipo (una rueda de
// modos no existe en un móvil); con cualquier otro valor, que es no saberlo, salen todas.
const sirveA = (equipo) => {
  const conocido = equipo === "movil" || equipo === "camara";
  return (fila) => !conocido || fila.para === "todos" || fila.para === equipo;
};
const nivelDe = (n, i) => ({ id: n.id, numero: i + 1, titulo: n.titulo });

export function rutaPorNiveles(config, equipo) {
  const { indice, porId } = config.lecciones;
  const sirve = sirveA(equipo);
  return indice.niveles.map((n, i) => ({ ...nivelDe(n, i), subtitulo: n.subtitulo, lecciones: n.lecciones.map((id) => filaDe(porId, id)).filter(sirve) }));
}

// El nivel por el que se empieza: el del perfil si se respondió y existe; si no, el primero (principiante)
export function nivelDeInicio(config, perfil) {
  const niveles = config.lecciones.indice.niveles;
  const respondido = !!perfil && Array.isArray(perfil.respondidas) && perfil.respondidas.includes("nivel");
  return respondido && niveles.some((n) => n.id === perfil.nivel) ? perfil.nivel : niveles[0].id;
}

// La portada avanza desde el nivel elegido. Las lecciones anteriores siguen disponibles
// para consulta, pero no hacen retroceder la recomendación al completar un nivel.
export function recomendacion(niveles, inicio, vista) {
  const desde = Math.max(0, niveles.findIndex(n => n.id === inicio));
  const ruta = niveles.slice(desde).filter(n => n.lecciones.length);
  if (!ruta.length) return null;
  for (const nivel of ruta) {
    const leccion = nivel.lecciones.find(l => !vista(l.id));
    if (leccion) {
      const empezado = nivel !== ruta[0] || nivel.lecciones.some(l => vista(l.id));
      return {nivel, leccion, accion: empezado ? "continuar" : "empezar"};
    }
  }
  return {nivel: ruta[0], leccion: ruta[0].lecciones[0], accion: "repasar"};
}

// «Siguiente»: la lección que va detrás en la ruta y sirve para el equipo de la persona, con su nivel y si es de otro nivel; null en la última
// (o con un id que no está en la ruta). Desde una lección de otro equipo, abierta con el buscador, también lleva a la siguiente que sí sirve.
export function siguienteEnRuta(config, id, equipo) {
  const { indice, porId } = config.lecciones;
  const sirve = sirveA(equipo);
  const pasos = indice.niveles.flatMap((n, i) => n.lecciones.map((x) => ({ id: x, nivel: nivelDe(n, i) })));
  const pos = pasos.findIndex((p) => p.id === id);
  if (pos < 0) return null;
  const sig = pasos.slice(pos + 1).find((p) => sirve(filaDe(porId, p.id)));
  return sig ? { ...filaDe(porId, sig.id), nivel: sig.nivel, cambiaNivel: sig.nivel.id !== pasos[pos].nivel.id } : null;
}

// Todas las lecciones, en el orden de la ruta, con lo que hace falta para saber cuáles son nuevas o están actualizadas: { id, revision }
export function todasLasLecciones(config) {
  const { indice, porId } = config.lecciones;
  return indice.niveles.flatMap((n) => n.lecciones.map((id) => ({ id, revision: revisionDe(porId[id]) })));
}

// Una lección completa, o null si no existe. Solo cuentan las lecciones propias de `porId`: «constructor» o «__proto__» no son lecciones.
export function leccionPorId(config, id) {
  const { porId } = config.lecciones;
  return typeof id === "string" && Object.hasOwn(porId, id) ? porId[id] : null;
}

// «3 min» y «Para cámara», con los textos de lecciones.json
export const etiquetaMinutos = (config, n) => config.lecciones.indice.etiquetas.minutos.replace("{n}", n);
export const etiquetaPara = (config, para) => config.lecciones.indice.etiquetas.para[para];

// Los textos con huecos («{n}», «{q}»): se rellenan con una función para que lo que escribe la persona («$&», «$1»…) no se interprete
const poner = (texto, huecos) => Object.entries(huecos).reduce((t, [k, v]) => t.replace("{" + k + "}", () => String(v)), texto);
// La consulta se repite en el mensaje, recortada si es larguísima (para que el mensaje no crezca ni desborde)
const MAX_ECO = 60;
export const textoSinResultados = (config, q) => poner(config.lecciones.indice.etiquetas.sinResultados, { q: q.length > MAX_ECO ? q.slice(0, MAX_ECO) + "…" : q });
export const textoProgreso = (config, n, total) => poner(config.lecciones.indice.etiquetas.progreso, { n, total });
export const textoResultados = (config, n) => poner(config.lecciones.indice.etiquetas.resultados, { n });
// «Nivel 2» y «Siguiente nivel: Medio»
export const textoNivel = (config, n) => poner(config.lecciones.indice.etiquetas.nivel, { n });
export const textoSiguienteNivel = (config, nivel) => poner(config.lecciones.indice.etiquetas.siguienteNivel, { nivel });

// El índice de apartados de una lección: sus subtítulos, en orden, con la posición de su bloque (para saltar a él) y sin las marcas del glosario.
// Con menos de tres apartados no hay índice: no hace falta para moverse por un texto corto.
export const APARTADOS_PARA_INDICE = 3;
export function indiceDeLeccion(leccion) {
  const bloques = leccion && Array.isArray(leccion.bloques) ? leccion.bloques : [];
  const apartados = bloques
    .map((b, bloque) => ({ b, bloque }))
    .filter(({ b }) => b && b.tipo === "subtitulo" && typeof b.texto === "string")
    .map(({ b, bloque }) => ({ bloque, texto: b.texto.replace(/\[\[[a-z0-9-]+\|([^\]]*)\]\]/g, "$1") }));
  return apartados.length >= APARTADOS_PARA_INDICE ? apartados : [];
}
