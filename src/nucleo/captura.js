// Los ajustes se siguen guardando en el formato que leen las versiones anteriores.
const patrones = {
  focal: /^([\d.,]+)\s*mm$/i,
  apertura: /^f\/([\d.,]+)$/i,
  tiempo: /^([\d.,]+(?:\/\d+)?)\s*s$/i,
  iso: /^ISO\s*(\d+)$/i
};

export function separarAjustes(texto = "") {
  const partes = { focal:"", apertura:"", tiempo:"", iso:"" };
  if (!texto.trim()) return partes;
  for (const fragmento of texto.split("·")) {
    const clave = Object.keys(patrones).find(k=>patrones[k].test(fragmento.trim()));
    // No intentar adivinar los valores de una anotación libre del diario.
    if (!clave || partes[clave]) return null;
    const valor = patrones[clave].exec(fragmento.trim())[1];
    if (!valorValido(clave,valor)) return null;
    partes[clave] = valor;
  }
  return partes;
}

export function valorValido(clave, valor) {
  if (!valor) return true;
  const formato = clave === "tiempo" ? /^(?:\d+(?:[.,]\d+)?|\d+\/[1-9]\d*)$/ :
    clave === "iso" ? /^\d+$/ : /^\d+(?:[.,]\d+)?$/;
  return formato.test(valor) && Number(valor.split("/")[0].replace(",",".")) > 0;
}

export function reunirAjustes({focal,apertura,tiempo,iso}) {
  return [focal && focal+" mm", apertura && "f/"+apertura,
    tiempo && tiempo+" s", iso && "ISO "+iso].filter(Boolean).join(" · ");
}

export function tipoEquipo(modelo = "") {
  const nombre = modelo.trim();
  if (/^(m[oó]vil|phone|mobile|smartphone|celular)$/i.test(nombre) ||
      /\b(iphone|ipad|redmi|xiaomi|pixel|huawei|honor|oppo|oneplus|galaxy|poco|motorola|vivo|sm-[a-z]\d)/i.test(nombre)) return "movil";
  if (/^(c[aá]mara|camera|canon|nikon|fujifilm|olympus|pentax|leica|sony (?:ilce|dsc|ilme|slt)|lumix)\b/i.test(nombre)) return "camara";
  return "";
}

export function modeloReal(nombre = "") {
  return /^(c[aá]mara|camera|m[oó]vil|phone|mobile|smartphone|celular)$/i.test(nombre.trim()) ? "" : nombre;
}

// Las versiones anteriores rellenaban el equipo al crear un plan.
export function soloEquipoPrevisto(salida) {
  return !!salida.plan && salida.plan.equipo == null && salida.estado === "planificada" &&
    !salida.foto && !salida.ajustes && !salida.hora && !salida.objetivo;
}

// Guardar el origen de cada valor permite corregir, por ejemplo, solo el ISO.
// Una foto nueva puede rellenar lo demás sin arrastrar datos de la anterior.
export function combinarAjustes(anotados, leidos, reemplazar = false) {
  const partes = separarAjustes(anotados);
  const foto = separarAjustes(leidos);
  if (!partes || !foto) {
    const usar = reemplazar || !anotados;
    return {texto:usar ? leidos : anotados, origen:usar ? leidos : ""};
  }
  for (const k of Object.keys(foto)) {
    if (partes[k] && !reemplazar) foto[k] = "";
    if (foto[k]) partes[k] = foto[k];
  }
  return {texto:reunirAjustes(partes), origen:reunirAjustes(foto)};
}

export function revisarAjustes(texto, origen, anterior = "") {
  const partes = separarAjustes(texto);
  const foto = separarAjustes(origen);
  const antes = separarAjustes(anterior);
  if (!partes || !foto || !antes) {
    return texto === origen ? {manual:anterior, deFoto:origen} : {manual:texto, deFoto:""};
  }
  for (const k of Object.keys(foto)) {
    if (foto[k] && partes[k] === foto[k]) partes[k] = antes[k];
    else foto[k] = "";
  }
  return {manual:reunirAjustes(partes),deFoto:reunirAjustes(foto)};
}
