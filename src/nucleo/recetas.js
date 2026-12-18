/*
 * Recetas: elige la variante que corresponde al equipo del usuario y devuelve los pasos con el
 * nivel de explicación que le toca. El contenido está en data/recetas/ y data/glosario.json.
 *
 * Marcas en los textos:
 *   {Av}, {Tv}, {Auto}  nombre del modo según la marca (Canon: Av/Tv/A+; Nikon: A/S/AUTO; Sony: A/S/AUTO)
 *   [[id|texto]]        término del glosario, tocable en la pantalla
 *
 * Cada variante puede llevar `leccion`: el id de la lección de data/lecciones/ que explica por qué esos ajustes.
 * Cada variante lleva `si`: condiciones sobre el perfil. Se prueban en orden y gana la primera que
 * se cumple. Un valor de texto debe coincidir; si el campo del perfil es una lista (objetivos),
 * basta con que la contenga. Además del perfil, `si` puede preguntar por `lente` («angular» o «tele», ver perfil.efectivo).
 *
 * El nivel del usuario decide el modo: principiante = automático, medio = Av/Tv, experto = M. Por eso un paso puede llevar `niveles`
 * (los niveles en los que se muestra; sin él, se muestra en todos) y cada paso tiene un texto para cada uno de esos niveles.
 * Una variante puede llevar `buscar`: qué buscar hoy con ese objetivo (paisaje con un angular, detalles con un tele).
 */
const TERMINO = /\[\[([a-z0-9-]+)\|([^\]]*)\]\]/g;

function cumple(si, perfil) {
  return Object.keys(si).every((k) => {
    const v = perfil[k];
    return Array.isArray(v) ? v.includes(si[k]) : v === si[k];
  });
}

// Trocea un texto en {texto} y {id, etiqueta}, para que la pantalla no tenga que interpretar HTML
function partes(texto) {
  const salida = [];
  let desde = 0, m;
  TERMINO.lastIndex = 0;
  while ((m = TERMINO.exec(texto))) {
    if (m.index > desde) salida.push({ texto: texto.slice(desde, m.index) });
    salida.push({ id: m[1], etiqueta: m[2] });
    desde = m.index + m[0].length;
  }
  if (desde < texto.length) salida.push({ texto: texto.slice(desde) });
  return salida;
}

// Para la pantalla: como partes(), pero lo que va pegado a un término, sin espacio en medio, pasa al término: delante, en «antes» (un
// paréntesis que abre…), y detrás, en «despues» (el punto, la coma, los dos puntos, el paréntesis que cierra…). El término es un botón,
// y al lado de un botón el navegador puede partir la línea aunque haya un signo pegado, que se quedaría solo; así la pantalla los pone
// juntos. Entre dos términos, lo pegado va con el primero.
function partesConPegado(texto) {
  const salida = partes(texto).map((p) => (p.id ? { ...p, antes: "", despues: "" } : { ...p }));
  salida.forEach((p, i) => {
    if (!p.id) return;
    const previo = salida[i - 1], siguiente = salida[i + 1];
    if (previo && !previo.id) {
      p.antes = previo.texto.match(/\S*$/)[0];
      previo.texto = previo.texto.slice(0, previo.texto.length - p.antes.length);
    }
    if (siguiente && !siguiente.id) {
      p.despues = siguiente.texto.match(/^\S*/)[0];
      siguiente.texto = siguiente.texto.slice(p.despues.length);
    }
  });
  return salida.filter((p) => p.id || p.texto);
}

function terminosDe(texto) {
  const ids = [];
  let m;
  TERMINO.lastIndex = 0;
  while ((m = TERMINO.exec(texto))) ids.push(m[1]);
  return ids;
}

// config: datos cargados; perfil: ya «efectivo» (con el trípode de hoy resuelto);
// semaforo: "verde" | "ambar" | "rojo" | otro valor (sin consejo). Devuelve null si no hay receta.
function construir(config, generoId, perfil, semaforo) {
  const receta = config.recetas[generoId];
  if (!receta) return null;
  const variante = receta.variantes.find((v) => cumple(v.si, perfil));
  if (!variante) return null;

  const modos = config.perfil.marcas[perfil.marca] || config.perfil.marcas.desconocida;
  const poner = (t) => t.replace(/\{(Av|Tv|Auto)\}/g, (_, k) => modos[k]);
  const comun = config.recetas.comun;
  const soloCamara = comun.soloCamara || [];

  return {
    id: variante.id,
    titulo: variante.titulo,
    pasos: variante.pasos
      .filter((p) => !p.niveles || p.niveles.includes(perfil.nivel))
      .map((p) => ({ titulo: p.titulo, texto: poner(p[perfil.nivel] || p.empiezo) })),
    buscar: variante.buscar ? poner(variante.buscar) : null,
    nota: variante.nota ? poner(variante.nota) : null,
    // La lección a la que enlaza la receta («Aprende por qué estos ajustes»): la de su nivel, si la variante tiene una (leccionPorNivel), o la suya
    leccion: (variante.leccionPorNivel && variante.leccionPorNivel[perfil.nivel]) || variante.leccion || null,
    avisos: (receta.avisos || [])
      .filter((id) => perfil.equipo === "camara" || !soloCamara.includes(id))
      .map((id) => poner(comun.avisos[id])),
    segunSemaforo: (receta.segunSemaforo && receta.segunSemaforo[semaforo]) ? poner(receta.segunSemaforo[semaforo]) : null
  };
}

export { cumple, partes, partesConPegado, terminosDe, construir };
