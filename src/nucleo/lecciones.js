// Lo que la pantalla Aprender lee de los datos (config.lecciones = { indice, porId }).

// La revisión de una lección (la fecha del último cambio que merece avisar, en `revision`) o «» si no tiene
const revisionDe = (l) => (typeof l.revision === "string" ? l.revision : "");

// La lista agrupada, con lo que se ve de cada lección en su fila.
export function listaDeLecciones(config) {
  const { indice, porId } = config.lecciones;
  return indice.grupos.map((g) => ({
    id: g.id, titulo: g.titulo, subtitulo: g.subtitulo,
    lecciones: g.lecciones.map((id) => {
      const l = porId[id];
      return { id, titulo: l.titulo, resumen: l.resumen, minutos: l.minutos, para: l.para, revision: revisionDe(l) };
    })
  }));
}

// Todas las lecciones, en el orden de la lista, con lo que hace falta para saber cuáles son nuevas o están actualizadas: { id, revision }
export function todasLasLecciones(config) {
  const { indice, porId } = config.lecciones;
  return indice.grupos.flatMap((g) => g.lecciones.map((id) => ({ id, revision: revisionDe(porId[id]) })));
}

// Una lección completa, o null si no existe. Solo cuentan las lecciones propias de `porId`: «constructor» o «__proto__» no son lecciones.
export function leccionPorId(config, id) {
  const { porId } = config.lecciones;
  return typeof id === "string" && Object.hasOwn(porId, id) ? porId[id] : null;
}

// «3 min» y «Para cámara», con los textos de lecciones.json
export const etiquetaMinutos = (config, n) => config.lecciones.indice.etiquetas.minutos.replace("{n}", n);
export const etiquetaPara = (config, para) => config.lecciones.indice.etiquetas.para[para];
