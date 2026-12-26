import {test, expect} from "vitest";
import {intervaloMareas} from "../../src/nucleo/intervaloMareas.js";
test("la gráfica de Luna incluye la madrugada del 1 de enero en Galicia",()=>{
 const d=new Date(2026,11,31,12);
 const normal=intervaloMareas(d,false,"Europe/Madrid");
 const noche=intervaloMareas(d,true,"Europe/Madrid");
 const madrugada=Date.UTC(2027,0,1,1);
 expect(normal.incluye(madrugada)).toBe(false);
 expect(noche.incluye(madrugada)).toBe(true);
 expect(noche.hora(madrugada)).toBe(2);
 expect(noche.incluye(Date.UTC(2026,11,31,1))).toBe(false);
 expect(noche.incluye(Date.UTC(2027,0,1,11))).toBe(false);
});
test("el día local no duplica ni descarta horas por el cambio de horario",()=>{
 for(const [mes,dia,largo] of [[2,29,23],[9,25,25]]){
  const r=intervaloMareas(new Date(2026,mes,dia,12),false,"Europe/Madrid");
  const tiempos=Array.from({length:48},(_,i)=>Date.UTC(2026,mes,dia,i-12));
  expect(tiempos.filter(r.incluye)).toHaveLength(largo);
 }
});
