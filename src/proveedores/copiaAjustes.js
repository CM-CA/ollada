import { leer, guardar, equipo, normalizarDetalle } from "../nucleo/salida.js";
import * as Perfil from "../nucleo/perfil.js";

// Solo se exportan los tres datos del favorito. Nunca se copia la ubicación en directo.
function favoritos(lista,actuales=[]){
  if(!Array.isArray(lista)) throw new Error("Favoritos no válidos");
  const clave=p=>p.lat+","+p.lon;
  const vistos=new Set(actuales.map(clave));
  const nuevos=[];
  for(const p of lista){
    if(!Number.isFinite(p?.lat)||!Number.isFinite(p?.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180||
      typeof p.nombre!=="string"||!p.nombre.trim()||p.nombre.length>120) throw new Error("Lugar no válido");
    if(vistos.has(clave(p))) continue;
    vistos.add(clave(p));
    nuevos.push({lat:p.lat,lon:p.lon,nombre:p.nombre.trim()});
  }
  return nuevos;
}

export function extrasCopia(def,conLugares,conEquipo){
  const extras={};
  if(conLugares) extras.lugares=favoritos(leer("lugares",[]));
  if(conEquipo){
    const perfil=Perfil.cargar(def);
    if(Perfil.estaConfigurado(perfil)) extras.equipo={perfil,detalle:equipo(perfil)};
  }
  return extras;
}

export function pendientes(def,datos){
  const lugares=favoritos(datos.lugares??[],leer("lugares",[]));
  const conservar=!!datos.equipo && Perfil.estaConfigurado(Perfil.cargar(def));
  let equipo=null;
  if(datos.equipo && !conservar){
    const perfil=Perfil.normalizar(def,datos.equipo.perfil);
    if(!Perfil.estaConfigurado(perfil)) throw new Error("Equipo no válido");
    equipo={perfil,detalle:normalizarDetalle(perfil.marca,datos.equipo.detalle)};
  }
  return {nuevas:datos.nuevas,lugares,equipo,conservar};
}

export function guardarExtras(def,datos){
  // Otra pestaña puede haber guardado datos durante la revisión.
  const {lugares,equipo}=pendientes(def,datos);
  let completo=!lugares.length || guardar("lugares",[...leer("lugares",[]),...lugares]);
  if(!equipo) return {completo};
  const {perfil,detalle}=equipo;
  const detalles=leer("detalle",{});
  if(!guardar("detalle",{...detalles,[perfil.marca]:detalle}) || !Perfil.guardar(perfil)){
    guardar("detalle",detalles);
    return {completo:false};
  }
  return {completo,equipo:perfil};
}
