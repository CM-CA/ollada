import {test, expect} from "vitest";
import {ajustesDeToma,encuadre} from "../../src/nucleo/toma.js";
import {normalizarDetalle} from "../../src/nucleo/salida.js";
import {composicion,diametroLunar} from "../../src/nucleo/consejosToma.js";

const p=Object.freeze({equipo:"camara",marca:"canon",objetivos:["kit","angular","tele","otro"],tripode:"no",nivel:"defiendo"});
const d=Object.freeze(normalizarDetalle("canon",{kit:"18-55",tele:"55-250",angular:"10-18",otro:"35",sensor:1}));
const sesion=(genero,destino,objetivo)=>({tomas:{[genero]:{destino,objetivo}}});
test("la misma bolsa da encuadres diferentes sin cambiar el perfil",()=>{
  expect(ajustesDeToma(p,d,"amanecer")).toMatchObject({focal:10,equivalente:16,apertura:8,modo:"Av",rango:{id:"angular"}});
  expect(ajustesDeToma(p,d,"luna")).toMatchObject({focal:250,equivalente:400,velocidad:400,iso:160,rango:{id:"tele"}});
  expect(ajustesDeToma(p,d,"atardecer",sesion("atardecer","detalle"))).toMatchObject({focal:250,rango:{id:"tele"}});
  expect(ajustesDeToma(p,d,"atardecer",sesion("atardecer","paisaje","kit")).focal).toBe(18);
  expect(ajustesDeToma(p,d,"luna",sesion("luna","disco","otro")).focal).toBe(35);
  expect(ajustesDeToma(p,d,"luna",sesion("amanecer","paisaje","kit")).focal).toBe(250);
});
test("con el 18–55 mm la Luna no se confunde con un paisaje a 18 mm",()=>{
  const perfil={...p,objetivos:["kit"]};
  const disco=ajustesDeToma(perfil,d,"luna");
  expect(disco.focal).toBe(55);
  expect(disco.porcentaje).toBeCloseTo(2.15,2);
  expect(disco.limitado).toBe(true);
  expect(diametroLunar(disco)).toContain("2,2\u00a0%");
  expect(composicion(disco)).toContain("silueta");
  const paisaje=ajustesDeToma(perfil,d,"luna",sesion("luna","entorno"));
  expect(paisaje.focal).toBe(34);
  expect(paisaje.limitado).toBe(false);
  expect(paisaje.porcentaje).toBeLessThan(disco.porcentaje);
});
test("una elección manual no se sustituye aunque haya alternativas",()=>{
  const corto=ajustesDeToma(p,d,"luna",sesion("luna","disco","kit"));
  expect(corto).toMatchObject({focal:55,limitado:true,automatico:false,sugerido:{id:"tele"}});
  const largo=ajustesDeToma(p,d,"amanecer",sesion("amanecer","paisaje","tele"));
  expect(largo).toMatchObject({focal:55,limitado:true,rango:{id:"tele"},sugerido:{id:"angular"}});
});
test("el apoyo, el sensor y la fase influyen en la velocidad y sensibilidad",()=>{
  const nikon={...p,marca:"nikon",tripode:"si",nivel:"controlo"}, dx={...d,sensor:0,tele:"70-300"};
  const fija=ajustesDeToma(nikon,dx,"luna");
  expect(fija).toMatchObject({velocidad:250,iso:100,equivalente:450,limitado:false,modo:"M"});
  expect(fija.porcentaje).toBeCloseTo(11.09,1);
  const aPulso=ajustesDeToma(nikon,dx,"luna",{tripodeHoy:"no"});
  expect(aPulso).toMatchObject({velocidad:500,iso:200,tripode:false});
  const menguante=ajustesDeToma(nikon,dx,"luna",{},.18);
  expect(menguante.velocidad).toBeGreaterThanOrEqual(125);
  expect(menguante.iso).toBeGreaterThan(fija.iso);
  expect(ajustesDeToma(nikon,{...dx,sensor:2},"luna",{tripodeHoy:"no"})).toMatchObject({velocidad:320,equivalente:300,limitado:true});
  expect(ajustesDeToma(nikon,dx,"atardecer")).toMatchObject({apertura:11,velocidad:15,iso:100});
  expect(ajustesDeToma(nikon,dx,"atardecer",{tripodeHoy:"no"})).toMatchObject({apertura:8,velocidad:30});
});
test("no se atribuyen al móvil ni a un objetivo desconocido datos de cámara",()=>{
  expect(encuadre({...p,equipo:"movil"},d,"luna")).toBeNull();
  expect(encuadre({...p,objetivos:["otro"]},{...d,otro:""},"luna")).toBeNull();
  expect(encuadre(null,d,"atardecer")).toBeNull();
  expect(encuadre(p,d,"luna",{objetivo:"no-existe"}).automatico).toBe(true);
});
test("no hay focal fuera de rango con fijos, zoom corto y tele largo",()=>{
  for (const sensor of [0,1,2,3]) for (const otro of ["1","20-22","105","1800-2000"]) {
    for(const [genero,destino] of [["atardecer","detalle"],["amanecer","paisaje"],["luna","entorno"],["luna","disco"]]) {
      const t=ajustesDeToma({...p,objetivos:["otro"]},{...d,sensor,otro},genero,sesion(genero,destino));
      expect(t.focal).toBeGreaterThanOrEqual(t.rango.min);
      expect(t.focal).toBeLessThanOrEqual(t.rango.max);
      expect(t.velocidad).toBeGreaterThanOrEqual(t.recorte*t.focal);
      expect(t.iso).toBeGreaterThanOrEqual(100);
    }
  }
});
