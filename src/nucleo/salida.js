import { idioma } from "../idioma/index.js";
import { getPosition, getMoonPosition, getMoonIllumination } from "suncalc";

export const txt = (es, en) => idioma === 'en' ? en : es;
// En modo privado o con el almacenamiento bloqueado, conservamos los cambios de esta sesión.
const enMemoria=new Map();
export function leer(k, base) {
  try {
    if(enMemoria.has(k))return JSON.parse(enMemoria.get(k));
    return JSON.parse(localStorage.getItem('ollada:'+k)) ?? base;
  } catch { return base; }
}
export function guardar(k,v) {
  let valor;
  try { valor=JSON.stringify(v); } catch { return false; }
  try {
    localStorage.setItem('ollada:'+k,valor); enMemoria.delete(k); return true;
  } catch {
    enMemoria.set(k,valor); return false;
  }
}
export const sensores = ['APS-C 1.5×','APS-C 1.6×','Full frame','Micro 4/3'];
export const factores = [1.5,1.6,1,2];
import { validarFocal, pasosNDGuardados } from "./optica.js";
export function normalizarDetalle(marca, valor) {
  const d=valor&&typeof valor==='object'&&!Array.isArray(valor)?valor:{};
  const limpio={
    modelo:typeof d.modelo==='string'?d.modelo.slice(0,44):'',
    sensor:Number.isInteger(d.sensor)&&d.sensor>=0&&d.sensor<factores.length?d.sensor:marca==='canon'?1:0,
    kit:validarFocal(d.kit)||'18-55',tele:validarFocal(d.tele)||'70-300',
    angular:validarFocal(d.angular)||'',otro:validarFocal(d.otro)||'',
    accesorios:Array.isArray(d.accesorios)?[...new Set(d.accesorios.filter(i=>Number.isInteger(i)&&i>=0&&i<=3))]:[],
    nd:null
  };
  limpio.nd=pasosNDGuardados({...limpio,nd:d.nd});
  return limpio;
}
export function equipo(p) {
  const d=leer('detalle', {});
  return normalizarDetalle(p?.marca,d?.[p?.marca]);
}
export function hiperfocal(f,n,crop) {
  return (f*f/(n*(0.03/crop))+f)/1000;
}
export function celeste(inicio,lat,lon,minAltura=0) {
  // Centro galáctico J2000, estimación de planificación, sin refracción.
  const rad=Math.PI/180, dec=-29*rad, phi=lat*rad;
  const horas=[];
  for(let i=0;i<96;i++){
    const fecha=new Date(+inicio+i*900000);
    const h=(280.46061837+360.98564736629*(+fecha/86400000-10957.5)+lon-266.42)*rad;
    const altura=Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(h))/rad;
    if(altura<minAltura || getPosition(fecha,lat,lon).altitude>-18) continue;
    const az=(540+Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))/rad)%360;
    const luna=getMoonIllumination(fecha).fraction;
    const penalizacion=Math.max(0,getMoonPosition(fecha,lat,lon).altitude)*luna;
    horas.push({fecha,altura,az,luna,puntos:altura-penalizacion});
  }
  return horas.sort((a,b)=>b.puntos-a.puntos)[0];
}
export function extremos(valores) {
  return valores.flatMap((v,i)=>{
    const a=valores[i-1], b=valores[i+1];
    if(![a,v,b].every(Number.isFinite))return [];
    if(v>a&&v>=b)return [{i,v,alta:true}];
    if(v<a&&v<=b)return [{i,v,alta:false}];
    return [];
  });
}
