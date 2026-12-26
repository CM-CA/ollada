import {it,expect} from "vitest";
import {focalesDe,cuenta} from "../../src/nucleo/optica.js";
import {analizarRuta,herramientas} from "../../src/nucleo/rutas.js";
it("adaptar los botones a los dos objetivos sin inventar focales",()=>{
  expect(focalesDe({equipo:"camara",objetivos:["kit","tele"]},{kit:"18-55",tele:"70-300"})).toEqual([18,35,50,55,70,100,200,300]);
});
it("un objetivo fijo no duplica el botón",()=>{
  expect(focalesDe({equipo:"camara",objetivos:["kit"]},{kit:"35"})).toEqual([35]);
});
it("cuenta atrás sin valores negativos",()=>{
  expect([0.3,61,3601,-1].map(cuenta)).toEqual(["00:01","01:01","01:00:01","00:00"]);
});
it("enlaces a las tres herramientas y rechazo de rutas desconocidas",()=>{
  for(const id of herramientas)expect(analizarRuta("herramientas/"+id)).toEqual({pantalla:"herramientas",id});
  expect(analizarRuta("herramientas/mareas").pantalla).toBe("desconocida");
});

import {rangosDe,pasosNDGuardados,etiquetaND,focalRecomendada,anguloHorizontal,encuadreRelativo} from "../../src/nucleo/optica.js";
const camara={equipo:"camara",objetivos:["kit","tele","angular","otro"]};
const detalle={kit:"18-55",tele:"55-250",angular:"10-18",otro:"50",accesorios:[0],nd:6};
it("integra todos los objetivos registrados, sin inventar focales",()=>{
  expect(rangosDe(camara,detalle).map(r=>r.texto)).toEqual(["18-55","55-250","10-18","50"]);
  expect(focalesDe(camara,detalle)).toEqual([10,18,35,50,55,100,200,250]);
  expect(rangosDe({...camara,objetivos:["angular","otro"]},{angular:"",otro:"55-18"})).toEqual([]);
  expect(rangosDe({equipo:"movil"},detalle)).toEqual([]);
});
it("solo usa una densidad ND realmente guardada",()=>{
  expect(pasosNDGuardados(detalle)).toBe(6);
  expect(pasosNDGuardados({...detalle,accesorios:[]})).toBeNull();
  expect(pasosNDGuardados({...detalle,nd:null})).toBeNull();
  expect(pasosNDGuardados({...detalle,nd:"x1000"})).toBe("x1000");
  expect(pasosNDGuardados({...detalle,nd:99})).toBeNull();
  expect(etiquetaND(6)).toBe("ND64 · 6 EV");
});
it("planificación selecciona focal conforme a la lente elegida para hoy",()=>{
  expect(focalRecomendada({...camara,lente:"tele"},detalle,"luna").focal).toBe(250);
  expect(focalRecomendada({...camara,lente:"angular"},detalle,"luna").focal).toBe(10);
  expect(focalRecomendada({...camara,objetivos:["otro"],lente:"angular"},detalle,"atardecer").focal).toBe(50);
  expect(focalRecomendada({equipo:"movil"},detalle,"atardecer")).toBeNull();
});
it("el encuadre relativo y el ángulo disminuyen al aumentar la focal",()=>{
  expect(anguloHorizontal(50,2)).toBeCloseTo(39.6,1);
  expect(anguloHorizontal(50,1)).toBeLessThan(anguloHorizontal(50,2));
  expect(anguloHorizontal(250,1)).toBeLessThan(anguloHorizontal(50,1));
  expect(encuadreRelativo(18,18)).toEqual([0,0,360,200]);
  expect(encuadreRelativo(36,18)).toEqual([90,50,180,100]);
});
