import {getMoonPosition} from 'suncalc';
import {lunaDeNoche,fechaLugar} from './dias.js';
import {destinoMapa} from './planMapa.js';

export function trayectoria(fecha,lat,lon,prev){
  const {dia} = destinoMapa(fecha,true);
  const luna = lunaDeNoche(dia,lat,lon,prev);
  if(luna.sinTramo) return [];
  const conZona=Number.isFinite(prev?.desfaseMs);
  const medianoche=new Date(fecha);
  medianoche.setHours(0,0,0,0);
  if(conZona)medianoche.setTime(Date.parse(dia+"T00:00:00Z")-prev.desfaseMs);
  const inicio=luna.sale || medianoche;
  if(!luna.sale && (luna.nuncaVisible || getMoonPosition(inicio,lat,lon).altitude<0))return [];
  const limite=new Date(medianoche);
  if(conZona)limite.setTime(+medianoche+86400000);
  else limite.setDate(limite.getDate()+1);
  if(luna.saleAlDiaSiguiente)limite.setTime(+limite+86400000);
  const fin=luna.seSitua || limite;
  const puntos=[];
  function agregar(t,tipo){
    const hora=new Date(t);
    const {azimuth,altitude}=getMoonPosition(hora,lat,lon);
    const a=azimuth*Math.PI/180;
    puntos.push({hora,tipo,azimuth,altitude,x:80*Math.sin(a),y:-80*Math.cos(a),
      siguiente:conZona ? fechaLugar(+hora,prev)!==dia : hora.toDateString()!==fecha.toDateString()});
  }
  for(let t=+inicio;t<+fin;t+=3*3600000)
    agregar(t,t===+inicio&&luna.sale?'sale':'paso');
  if(luna.seSitua)agregar(fin,'puesta');
  return puntos;
}
