import { idioma } from "../idioma/index.js";
import { getPosition, getMoonPosition, getMoonIllumination } from "suncalc";

export const txt = (es, en) => idioma === 'en' ? en : es;
export function leer(k, base) {
  try { return JSON.parse(localStorage.getItem('ollada:'+k)) ?? base; } catch { return base; }
}
export function guardar(k,v) {
  try { localStorage.setItem('ollada:'+k,JSON.stringify(v)); return true; } catch { return false; }
}
export const sensores = ['APS-C 1.5×','APS-C 1.6×','Full frame','Micro 4/3'];
export const factores = [1.5,1.6,1,2];
export function equipo(p) {
  const d=leer('detalle', {});
  return {modelo:'',sensor:p.marca==='canon'?1:0,kit:'18-55',tele:'70-300',accesorios:[],...d[p.marca]};
}
export function hiperfocal(f,n,crop) {
  return (f*f/(n*(0.03/crop))+f)/1000;
}
export function celeste(inicio,lat,lon) {
  // Centro galáctico J2000, estimación de planificación, sin refracción.
  const rad=Math.PI/180, dec=-29*rad, phi=lat*rad;
  const horas=[];
  for(let i=0;i<96;i++){
    const fecha=new Date(+inicio+i*900000);
    const h=(280.46061837+360.98564736629*(+fecha/86400000-10957.5)+lon-266.42)*rad;
    const altura=Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(h))/rad;
    if(altura<0 || getPosition(fecha,lat,lon).altitude>-18) continue;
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
