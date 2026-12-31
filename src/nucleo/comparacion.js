import { horario, margenInicial } from "./agenda.js";

export function horaCercana(horas,evento) {
  let mejor=null, margen=1800000;
  for(const hora of horas){
    const distancia=Math.abs(hora.t-evento);
    if(distancia<=margen){mejor=hora;margen=distancia;}
  }
  return mejor;
}

export function cambio(a,b){
  return Number.isFinite(a)&&Number.isFinite(b)?Math.round(a)-Math.round(b):null;
}

export function indiceDeFecha(lista,fecha,defecto){
  const i=fecha?lista?.findIndex(x=>x.fecha===fecha):-1;
  return i>=0?i:defecto;
}

export function mejorDia(dias, ahora) {
  let elegido = -1, max = -Infinity;
  dias.forEach(({r,hora},i)=>{
    if (!r || r.tormenta || r.motivoVeto || r.sinUtiles || !(hora>ahora)) return;
    if (!['verde','ambar'].includes(r.nivel)) return;
    const valor = (r.nivel==='verde'?200:0) + (r.total ?? (100-(r.nubes??100)));
    if (valor>max) { max=valor; elegido=i; }
  });
  return elegido;
}

// Se refiere al plan seleccionado, nunca a la sugerencia de otro día.
export function llegadaSugerida(r, instante, ahora, margen=margenInicial) {
  if (!r || r.tormenta || r.motivoVeto || r.sinUtiles || !["verde","ambar"].includes(r.nivel)) return null;
  const llegada = horario(instante,margen,0,0)?.inicio;
  return Number.isFinite(llegada) && llegada>ahora ? llegada : null;
}

// En caso de duda mostrar el factor que más puntos ha restado.
// Los avisos y vetos tienen prioridad sobre la explicación de la nota.
export function resumenSalida(r) {
  if (!r || r.tormenta || r.motivoVeto || r.avisos?.length || r.nivel!=="ambar") return r?.resumen;
  const limite = r.factores?.reduce((peor,f)=>f.max-f.puntos>peor.max-peor.puntos?f:peor,{max:0,puntos:0});
  return limite?.frase || r.resumen;
}
