// Los límites del objetivo son reales, no equivalentes a formato completo.
export const TIPOS_OBJETIVO = ["kit","tele","angular","otro"];
export function rangosDe(perfil, detalle) {
  if (perfil?.equipo !== "camara") return [];
  return TIPOS_OBJETIVO.flatMap(id=>{
    if (!perfil.objetivos?.includes(id)) return [];
    const dato=validarFocal(detalle?.[id]);
    if (!dato) return [];
    const valores=dato.split("-").map(Number);
    return [{id,min:valores[0],max:valores.at(-1),texto:dato}];
  });
}
export function focalesDe(perfil, detalle) {
  const puntos = rangosDe(perfil,detalle).flatMap(({min,max})=>[min,...[35,50,100,200].filter(n=>n>min&&n<max),max]);
  return puntos.length ? [...new Set(puntos)].sort((a,b)=>a-b) : [18,35,55,200,300];
}

export function pasosNDGuardados(detalle) {
  const n=detalle?.nd;
  return detalle?.accesorios?.includes(0)&&(n==="x1000"||(Number.isInteger(n)&&n>=1&&n<=20))?n:null;
}
export function etiquetaND(n) {
  if(n==="x1000")return "ND1000 · ×1000";
  return Number.isInteger(n)&&n>=1&&n<=20?"ND"+2**n+" · "+n+" EV":"";
}
export function focalRecomendada(perfil,detalle) {
  const rangos=rangosDe(perfil,detalle);
  if(!rangos.length)return null;
  const tele=perfil.lente==="tele";
  const candidatos=rangos.filter(r=>tele?r.id==="tele":r.id!=="tele");
  const disponibles=candidatos.length?candidatos:rangos;
  const focal=tele?Math.max(...disponibles.map(r=>r.max)):Math.min(...disponibles.map(r=>r.min));
  const rango=disponibles.find(r=>tele?r.max===focal:r.min===focal);
  return {focal,rango,tele};
}
export function anguloHorizontal(focal, sensor) {
  const ancho=[23.6,22.3,36,17.3][sensor];
  return focal>0&&ancho?2*Math.atan(ancho/(2*focal))*180/Math.PI:null;
}
export function encuadreRelativo(focal, referencia) {
  if(!(focal>0&&referencia>0))return [0,0,360,200];
  const escala=Math.min(1,referencia/focal), ancho=360*escala, alto=200*escala;
  return [180-ancho/2,100-alto/2,ancho,alto];
}

export function cuenta(segundos) {
  const n = Math.max(0, Math.ceil(segundos));
  return [Math.floor(n/3600), Math.floor(n/60)%60, n%60]
    .slice(n>=3600 ? 0 : 1).map(x=>String(x).padStart(2,"0")).join(":");
}

export function validarFocal(texto) {
  const limpio=String(texto??'').trim().replace(/\s*[-–—]\s*/g,'-');
  if(!/^\d{1,4}(-\d{1,4})?$/.test(limpio))return null;
  const rango=limpio.split('-').map(Number);
  return rango[0]>0 && rango.at(-1)<=2000 && rango[0]<=rango.at(-1)?rango.join('-'):null;
}

// Tiempos nominales habituales en tercios de paso, en segundos.
export const fracciones=[8000,6400,5000,4000,3200,2500,2000,1600,1250,1000,800,640,500,400,320,250,200,160,125,100,80,60,50,40,30,25,20,15,13,10,8,6,5,4,3];
export const segundos=[0.4,0.5,0.6,0.8,1,1.3,1.6,2,2.5,3.2,4,5,6,8,10,13,15,20,25,30];
const tiempos=[...fracciones.map(v=>1/v),...segundos];
export function denominadorPulso(focal, recorte) {
  const objetivo=focal*recorte;
  return objetivo>0?fracciones.filter(v=>v>=objetivo).at(-1)??Math.ceil(objetivo):null;
}

export function estrellas(focal,recorte){
  if(!(focal>0&&recorte>0))return null;
  const limite=300/(focal*recorte);
  return {limite,ajuste:tiempos.filter(t=>t<=limite).at(-1)};
}

export function conFiltro(base,pasos){
  return base*(pasos==='x1000'?1000:2**pasos);
}
