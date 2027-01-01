import { margenValido } from "../nucleo/agenda.js";
import { coincide, referenciaPlan } from "../nucleo/referenciaPlan.js";
import { instantanea, incorporar, miniaturaDeCopia, listarIds } from "./diario.js";

// Cuatro bytes de longitud, índice JSON en UTF-8 y los JPEG seguidos.
// Blob.slice permite leer una sola foto a la vez sin convertirlas a base64.
const formato = "ollada-diario-1";
const limiteIndice = 32 * 1024 * 1024;
function comprobar(condicion) {
  if (!condicion) throw new Error("Copia de diario no válida");
}
function cadena(valor, max) {
  comprobar(typeof valor === "string" && valor.length <= max);
  return valor;
}
function validar(s) {
  comprobar(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(cadena(s.id,36)));
  comprobar(Number.isSafeInteger(s.creada) && s.creada >= 0);
  comprobar(["amanecer","atardecer","luna","otra"].includes(s.escena));
  comprobar(cadena(s.lugar,120).trim());
  comprobar(/^\d{4}-\d\d-\d\d$/.test(cadena(s.fecha,10)) && s.fecha >= "1900-01-01" &&
    new Date(s.fecha).toISOString().startsWith(s.fecha));
  comprobar(!s.hora || /^([01]\d|2[0-3]):[0-5]\d$/.test(cadena(s.hora,5)));
  comprobar(typeof s.foto === "boolean" && typeof s.favorita === "boolean");
  const fila = {
    id:s.id, creada:s.creada, lugar:s.lugar, fecha:s.fecha, hora:s.hora || "", escena:s.escena,
    equipo:cadena(s.equipo,100), objetivo:cadena(s.objetivo,100), ajustes:cadena(s.ajustes,150),
    notas:cadena(s.notas,4000), favorita:s.favorita, foto:s.foto, plan:null
  };
  if (s.dispositivo === "camara" || s.dispositivo === "movil") fila.dispositivo = s.dispositivo;
  if (s.fechaToma) {
    const dia = cadena(s.fechaToma,10);
    comprobar(/^\d{4}-\d\d-\d\d$/.test(dia) && dia >= "1900-01-01" &&
      Number.isFinite(Date.parse(dia)) && new Date(dia).toISOString().startsWith(dia));
    fila.fechaToma = dia;
  }
  if (s.foto && s.ajustesFoto) fila.ajustesFoto = cadena(s.ajustesFoto,150);
  if (s.foto && Array.isArray(s.deFoto)) {
    const campos = ["equipo","objetivo","hora","ajustes","fechaToma","dispositivo"].filter(k=>fila[k] && s.deFoto.includes(k));
    if (campos.length) fila.deFoto = campos;
  }
  if (s.estado === "planificada" || s.estado === "realizada") fila.estado = s.estado;
  if (s.margen != null) {
    comprobar(margenValido(s.margen));
    fila.margen = s.margen;
  }
  if (s.punto != null) {
    comprobar(s.plan == null);
    fila.punto = referenciaPlan({punto:s.punto}, {desdeCopia:true}).punto;
  }
  if (s.plan != null) {
    const p = s.plan;
    const referencia = referenciaPlan(p, {desdeCopia:true});
    comprobar(typeof p.lugar === "string" && /^\d{4}-\d\d-\d\d$/.test(cadena(p.fecha,10)) &&
      new Date(p.fecha).toISOString().startsWith(p.fecha) && coincide({...p,...referencia},fila));
    fila.plan = {
      ...referencia,
      lugar:fila.lugar, fecha:p.fecha, escena:fila.escena,
      titulo:cadena(p.titulo,500), hora:cadena(p.hora,32), sugerencia:cadena(p.sugerencia,200),
      guardada:p.guardada === true
    };
    if (p.horaElegida === true && fila.escena==="luna" && referencia.instante!=null && referencia.zona)
      fila.plan.horaElegida = true;
    for (const clave of ["equipo","objetivo"]) {
      if (p[clave] != null) fila.plan[clave] = cadena(p[clave],100);
    }
    for (const clave of ["nubes","lluvia","viento"]) {
      comprobar(p[clave] == null || Number.isFinite(p[clave]));
      fila.plan[clave] = p[clave] ?? null;
    }
  }
  return fila;
}

export async function descargarCopia(extras={}, progreso = () => {}) {
  const fotos = [];
  const salidas = [];
  await instantanea((fila, foto) => {
    const datos = validar({hora:"", objetivo:"", favorita:false, ...fila});
    if (fila.foto) {
      comprobar(foto?.size);
      fotos.push(foto);
    }
    salidas.push({...datos, bytes:fila.foto ? foto.size : 0});
  }, (hechas,total) => progreso("exportar",hechas,total));
  progreso("archivo");
  const indice = new TextEncoder().encode(JSON.stringify({formato, salidas,...extras}));
  comprobar(indice.length <= limiteIndice && (salidas.length || extras.lugares?.length || extras.equipo));
  const tamano = new DataView(new ArrayBuffer(4));
  tamano.setUint32(0, indice.length);
  const url = URL.createObjectURL(new Blob([tamano, indice, ...fotos], {type:"application/octet-stream"}));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = "Diario-Ollada-" + new Date().toISOString().slice(0,10) + ".ollada";
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function revisarCopia(archivo, progreso = () => {}) {
  const longitud = new DataView(await archivo.slice(0,4).arrayBuffer()).getUint32(0);
  let inicio = 4 + longitud;
  comprobar(longitud > 0 && longitud <= limiteIndice && inicio <= archivo.size);
  const copia = JSON.parse(await archivo.slice(4,inicio).text());
  comprobar(copia.formato === formato && Array.isArray(copia.salidas) && (copia.salidas.length || copia.lugares?.length || copia.equipo));
  const existentes = new Set(await listarIds());
  const leidas = new Set();
  const nuevas = [];
  let hechas = 0;
  progreso("validar",0,copia.salidas.length);
  for (const s of copia.salidas) {
    const fila = validar(s);
    comprobar(!leidas.has(fila.id));
    leidas.add(fila.id);
    comprobar(Number.isSafeInteger(s.bytes) && s.bytes >= 0 && s.bytes <= 25*1024*1024 &&
      fila.foto === (s.bytes > 0) && inicio + s.bytes <= archivo.size);
    if (!existentes.has(fila.id)) {
      nuevas.push(fila.foto ? {fila, foto:archivo.slice(inicio, inicio + s.bytes, "image/jpeg")} : {fila});
    }
    inicio += s.bytes;
    progreso("validar",++hechas,copia.salidas.length);
    // Devolver el control a la interfaz incluso en copias sin fotos.
    if (hechas % 100 === 0) await new Promise(r=>setTimeout(r,0));
  }
  comprobar(inicio === archivo.size);
  // No decodificar imágenes hasta comprobar el índice COMPLETO y su longitud.
  // Se prepara una sola miniatura a la vez; las fotos son vistas del archivo.
  const conFoto = nuevas.filter(n=>n.foto);
  progreso("miniaturas",0,conFoto.length);
  hechas = 0;
  for (const {fila,foto} of conFoto) {
    fila.miniatura = await miniaturaDeCopia(foto);
    progreso("miniaturas",++hechas,conFoto.length);
  }
  return {nuevas,lugares:copia.lugares,equipo:copia.equipo};
}

export async function restaurarCopia(archivo) {
  const {nuevas}=await revisarCopia(archivo);
  if (nuevas.length) await incorporar(nuevas);
  return nuevas.length;
}
