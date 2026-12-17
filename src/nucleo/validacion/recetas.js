/*
 * Validación de las recetas (recetas/comun.json y una por género) y del glosario que citan: pasos por nivel, variantes según el perfil,
 * avisos y enlaces a lecciones.
 */
import { esTexto, esObjeto } from "./base.js";
import { NIVELES_USUARIO } from "./perfil.js";
import { revisarTerminos } from "./terminos.js";

// Lo que el perfil de hoy añade para elegir variante: el objetivo que se lleva (ver perfil.efectivo)
const LENTES = ["angular", "tele"];

export function validarRecetas(config, errores) {
  const r = config.recetas || {};
  const c = r.comun;
  if (!esObjeto(c)) { errores.push("recetas/comun.json: falta o no es un objeto"); return; }
  const avisos = c.avisos || {};
  const gl = config.glosario || {};
  Object.keys(gl).forEach((k) => { if (!esTexto(gl[k].termino) || !esTexto(gl[k].texto)) errores.push("glosario." + k + ": faltan «termino» y «texto»"); });
  const revisar = (texto, donde) => revisarTerminos(texto, donde, gl, errores);
  // Las lecciones a las que puede enlazar una receta: las del índice (su estructura la comprueba validarLecciones)
  const niveles = ((config.lecciones || {}).indice || {}).niveles;
  const leccionesDelIndice = Array.isArray(niveles) ? niveles.flatMap((n) => (esObjeto(n) && Array.isArray(n.lecciones) ? n.lecciones : [])) : [];
  Object.keys(avisos).forEach((k) => { if (!esTexto(avisos[k])) errores.push("recetas/comun.avisos." + k + ": falta el texto"); else revisar(avisos[k], "recetas/comun.avisos." + k); });
  (c.soloCamara || []).forEach((k) => { if (!esTexto(avisos[k])) errores.push("recetas/comun.soloCamara: «" + k + "» no es un aviso de recetas/comun.json"); });
  ["pregunta", "si", "no"].forEach((k) => { if (!esTexto((c.tripodeHoy || {})[k])) errores.push("recetas/comun.tripodeHoy." + k + ": falta el texto"); });
  ["pregunta", "angular", "tele"].forEach((k) => { if (!esTexto((c.objetivoHoy || {})[k])) errores.push("recetas/comun.objetivoHoy." + k + ": falta el texto"); });
  ["pasos", "nota", "avisos", "segunSemaforo", "buscar"].forEach((k) => { if (!esTexto((c.titulos || {})[k])) errores.push("recetas/comun.titulos." + k + ": falta el texto"); });

  ((config.indice || {}).orden || []).forEach((id) => {
    const g = r[id];
    const d = "recetas/" + id;
    if (!esObjeto(g)) { errores.push(d + ".json: el género «" + id + "» no tiene receta en data/recetas/"); return; }
    (g.avisos || []).forEach((a) => { if (!esTexto(avisos[a])) errores.push(d + ".avisos: «" + a + "» no existe en recetas/comun.json"); });
    ["verde", "ambar", "rojo"].forEach((k) => { if (!esTexto((g.segunSemaforo || {})[k])) errores.push(d + ".segunSemaforo." + k + ": falta el texto"); });
    if (!Array.isArray(g.variantes) || !g.variantes.length) { errores.push(d + ".variantes: debe haber al menos una"); return; }
    const ultima = g.variantes[g.variantes.length - 1];
    g.variantes.forEach((v, i) => {
      const a = d + ".variantes[" + i + "]";
      if (!esTexto(v.id)) errores.push(a + ".id: falta");
      if (!esTexto(v.titulo)) errores.push(a + ".titulo: falta el texto");
      if (!esObjeto(v.si)) errores.push(a + ".si: falta (condiciones sobre el perfil)");
      else {
        if ("lente" in v.si && !LENTES.includes(v.si.lente)) errores.push(a + ".si.lente: debe ser " + LENTES.join(" o "));
        if ("nivel" in v.si && !NIVELES_USUARIO.includes(v.si.nivel)) errores.push(a + ".si.nivel: debe ser uno de estos: " + NIVELES_USUARIO.join(", "));
      }
      if (!Array.isArray(v.pasos) || !v.pasos.length) { errores.push(a + ".pasos: debe haber al menos uno"); return; }
      v.pasos.forEach((p, j) => {
        const b = a + ".pasos[" + j + "]";
        if (!esTexto(p.titulo)) errores.push(b + ".titulo: falta el texto");
        // Un paso con «niveles» solo se muestra en esos niveles y solo lleva su texto; sin «niveles», se muestra en los tres
        let niveles = NIVELES_USUARIO;
        if (p.niveles !== undefined) {
          if (!Array.isArray(p.niveles) || !p.niveles.length || p.niveles.some((n) => !NIVELES_USUARIO.includes(n))) {
            errores.push(b + ".niveles: debe ser una lista con alguno de estos niveles: " + NIVELES_USUARIO.join(", "));
          } else niveles = p.niveles;
        }
        NIVELES_USUARIO.forEach((n) => {
          if (niveles.includes(n)) {
            if (!esTexto(p[n])) errores.push(b + "." + n + ": falta el texto para este nivel");
            else revisar(p[n], b + "." + n);
          } else if (p[n] !== undefined) errores.push(b + "." + n + ": este paso no se muestra en ese nivel (mira «niveles»), sobra el texto");
        });
      });
      // Cada nivel tiene que ver algún paso: el usuario elige nivel en el perfil y no puede quedarse sin receta
      NIVELES_USUARIO.forEach((n) => {
        if (!v.pasos.some((p) => !Array.isArray(p.niveles) || p.niveles.includes(n))) errores.push(a + ".pasos: ningún paso para el nivel «" + n + "»");
      });
      if (v.buscar !== undefined) { if (!esTexto(v.buscar)) errores.push(a + ".buscar: debe ser un texto"); else revisar(v.buscar, a + ".buscar"); }
      if (v.nota !== undefined) { if (!esTexto(v.nota)) errores.push(a + ".nota: debe ser un texto"); else revisar(v.nota, a + ".nota"); }
      if (v.leccion !== undefined && !(esTexto(v.leccion) && leccionesDelIndice.includes(v.leccion))) {
        errores.push(a + ".leccion: «" + v.leccion + "» no es una lección de lecciones.json (la receta enlaza a una lección con su id)");
      }
      // En algunos niveles, la receta enlaza a otra lección: { nivel: id }. La lección tiene que servir al equipo de la variante
      // (en experto, la de cámara de atardecer y amanecer va a «El modo manual», que es solo para cámara)
      if (v.leccionPorNivel !== undefined) {
        if (!esObjeto(v.leccionPorNivel)) errores.push(a + ".leccionPorNivel: debe ser un objeto { nivel: id de lección }");
        else Object.entries(v.leccionPorNivel).forEach(([n, id]) => {
          const donde = a + ".leccionPorNivel." + n;
          if (!NIVELES_USUARIO.includes(n)) return errores.push(donde + ": no es un nivel (debe ser uno de estos: " + NIVELES_USUARIO.join(", ") + ")");
          if (!(esTexto(id) && leccionesDelIndice.includes(id))) return errores.push(donde + ": «" + id + "» no es una lección de lecciones.json");
          const para = (((config.lecciones || {}).porId || {})[id] || {}).para, movil = esObjeto(v.si) && v.si.equipo === "movil";
          if ((movil && para === "camara") || (!movil && para === "movil")) errores.push(donde + ": «" + id + "» no es para " + (movil ? "móvil" : "cámara") + ", el equipo de esta variante");
        });
      }
    });
    // Las variantes se prueban en orden: la última debe valer para una cámara o un móvil cualquiera
    if (esObjeto(ultima) && esObjeto(ultima.si) && ultima.si.equipo !== "camara") {
      errores.push(d + ".variantes: la última debe ser la general de cámara (si: {equipo: camara}) para que siempre haya receta");
    }
    if (!g.variantes.some((v) => esObjeto(v.si) && v.si.equipo === "movil" && Object.keys(v.si).length === 1)) {
      errores.push(d + ".variantes: falta una variante para móvil (si: {equipo: movil})");
    }
  });
}
