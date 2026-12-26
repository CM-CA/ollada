import {test,expect} from 'vitest';
import {listaDe} from '../../src/nucleo/dias.js';
import {semanaMapa} from '../../src/nucleo/semana.js';
import {urlPrevision} from '../../src/proveedores/open-meteo.js';
import {destinoMapa,resolverPlan} from '../../src/nucleo/planMapa.js';
const inicio=Date.UTC(2026,11,28),hora=3600000;
const dias=Array.from({length:9},(_,i)=>{
 const t=inicio+(i-1)*24*hora;
 return {fecha:new Date(t).toISOString().slice(0,10),amanecer:t+8*hora,puesta:t+18*hora};
});
test('la petición incluye el amanecer posterior a la séptima noche',()=>{
 expect(new URL(urlPrevision(42,-8)).searchParams.get('forecast_days')).toBe('8');
});
for(const tipo of ['amanecer','puesta','luna']){
 for(const h of [3,12,22])test(tipo+' a las '+h+' h: ida y vuelta de las siete fechas',()=>{
  const g={motor:tipo==='luna'?'mejor-hora-nocturna':'puntos-ventana',evento:tipo,ventana:{despuesMin:30}};
  const lista=listaDe(g,{dias},inicio+h*hora);
  expect(lista).toHaveLength(7);
  lista.forEach((x,i)=>{
   const hoy=new Date(2026,11,28,12);
   const semana=semanaMapa(lista[0].fecha,x.fecha,hoy);
   expect(semana.dia).toBe(semana.dias[i]);
   hoy.setDate(hoy.getDate()+semana.dia);
   const plan=destinoMapa(hoy,tipo==='luna');
   expect(resolverPlan(plan,{[tipo]:lista},tipo).indice).toBe(i);
   expect(plan.dia).toBe(x.fecha);
  });
 });
}
test('con datos parciales no se inventan noches',()=>{
 expect(listaDe({motor:'mejor-hora-nocturna'},{dias:dias.slice(1,4)},inicio)).toHaveLength(2);
});
