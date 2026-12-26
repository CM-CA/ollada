import {it,expect} from "vitest";
import {mejorDia,cambio,horaCercana,indiceDeFecha} from "../../src/nucleo/comparacion.js";
it("cada fecha usa sus propias horas",()=>{
  const horas=[{t:0,total:48},{t:86400000,total:29}];
  expect(cambio(horaCercana(horas,86400000).total,horaCercana(horas,0).total)).toBe(-19);
  expect(horaCercana(horas,7200000)).toBeNull();
});
it("no confunde cero con un dato ausente",()=>{
  expect(cambio(0,0)).toBe(0);
  expect(cambio(10,0)).toBe(10);
  expect(cambio(null,2)).toBeNull();
  expect(cambio(8.1,8.4)).toBe(0);
});
it("mantiene la fecha al caducar la primera ventana",()=>{
  const lista=[{fecha:'2026-12-24'},{fecha:'2026-12-25'}];
  expect(indiceDeFecha(lista,'2026-12-24',1)).toBe(0);
  expect(indiceDeFecha(lista,'2026-12-25',0)).toBe(1);
  expect(indiceDeFecha(lista,'2026-12-23',0)).toBe(0);
});
const dia=(r={},hora=2)=>({hora,r:{nivel:'verde',...r}});
it('descarta vetos, tormentas, horarios pasados y datos insuficientes',()=>{
  expect(mejorDia([dia({motivoVeto:'lluvia'}),dia({tormenta:true}),dia({},1),dia({sinUtiles:true}),dia({nivel:'rojo'}),{r:null}],1)).toBe(-1);
});
it('prioriza el nivel, después la puntuación y conserva el primer empate',()=>{
  expect(mejorDia([dia({nivel:'ambar',total:90}),dia({total:71}),dia({total:75}),dia({total:75})],1)).toBe(2);
});
it('a igual nivel nocturno prefiere menos nubes',()=>{
  expect(mejorDia([dia({nubes:50}),dia({nubes:10})],1)).toBe(1);
});
