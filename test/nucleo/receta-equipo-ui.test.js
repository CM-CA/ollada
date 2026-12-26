import {test, expect, vi, afterEach} from "vitest";
import {render} from "svelte/server";
import Receta from "../../src/componentes/Receta.svelte";
import {hoy} from "../../src/estado/hoy.svelte.js";
vi.mock("../../src/estado/hoy.svelte.js",()=>({hoy:{},abrirAsistente:()=>{},elegirTripode:()=>{},elegirObjetivo:()=>{},resumenEquipo:()=>"Canon"}));
vi.mock("../../src/estado/datos.js",async()=>({config:(await import("../../scripts/datos-de-disco.mjs")).cargarDeDisco()}));
afterEach(()=>vi.unstubAllGlobals());
test("la receta personalizada usa la focal elegida y el recorte real",()=>{
  hoy.perfil={equipo:"camara",marca:"canon",objetivos:["kit","tele"],tripode:"no",nivel:"defiendo",respondidas:["equipo","marca","objetivos","tripode","nivel"]};
  hoy.tomas={luna:{objetivo:"tele"},atardecer:{objetivo:"kit"}};
  hoy.tripodeHoy="no";
  hoy.recetaAbierta=true;
  vi.stubGlobal("localStorage",{getItem:()=>JSON.stringify({canon:{modelo:"EOS 600D",sensor:1,kit:"18-55",tele:"55-250",accesorios:[0],nd:6}})});
  const luna=render(Receta,{props:{g:{id:"luna"},nivel:"verde"}}).body;
  expect(luna).toContain("Para tu equipo");
  expect(luna).toContain("250 mm");
  expect(luna).toContain("400 mm");
  expect(luna).toContain("1/400 s");
  expect(luna).not.toContain("ND64");
  const puesta=render(Receta,{props:{g:{id:"atardecer"},nivel:"verde"}}).body;
  expect(puesta).toContain("18 mm");
  expect(puesta).toContain("29 mm");
  expect(puesta).toContain("ND64");
});
test("el cambio a pulso actualiza la receta y la lección de Nikon con los mismos valores",async()=>{
  const {default:Practica}=await import("../../src/componentes/PracticaEquipo.svelte");
  hoy.perfil={equipo:"camara",marca:"nikon",objetivos:["kit","tele"],tripode:"si",nivel:"defiendo",respondidas:["equipo","marca","objetivos","tripode","nivel"]};
  hoy.tomas={};
  hoy.tripodeHoy="no";
  hoy.recetaAbierta=true;
  vi.stubGlobal("localStorage",{getItem:()=>JSON.stringify({nikon:{modelo:"D3500",sensor:0,kit:"18-55",tele:"70-300"}})});
  const receta=()=>render(Receta,{props:{g:{id:"luna"},nivel:"verde",imagenLuna:"fase-hoy.webp"}}).body;
  const leccion=()=>render(Practica,{props:{id:"fotografiar-la-luna",perfil:hoy.perfil}}).body;
  const a=receta();
  expect(a).toContain('href="fase-hoy.webp"');
  expect(a).toContain("Modo A");
  expect(a).not.toContain("Modo Av");
  for (const vista of [a,leccion()]) {
    expect(vista).toContain("Nikon D3500");
    expect(vista).toMatch(/1\/500\ss/);
    expect(vista).toContain("11,1\u00a0%");
  }
  hoy.tripodeHoy="si";
  for (const vista of [receta(),leccion()]) expect(vista).toMatch(/1\/250\ss/);
  hoy.tomas.luna={objetivo:"kit"};
  const kit=receta();
  expect(kit).toContain("Probar");
  expect(kit).toContain("quedará pequeña");
  expect(kit).toContain("55 mm");
  expect(kit).not.toContain("11,1\u00a0%");
});
test("el modo y la explicación se adaptan al nivel en una misma escena",()=>{
  hoy.tomas={};
  hoy.tripodeHoy="no";
  hoy.recetaAbierta=true;
  for(const [nivel,modo,pista] of [["empiezo","A+","automático"],["defiendo","Av","Fija apertura"],["controlo","M","histograma RGB"]]) {
    hoy.perfil={equipo:"camara",marca:"canon",objetivos:["kit"],tripode:"no",nivel,respondidas:["equipo","nivel"]};
    const html=render(Receta,{props:{g:{id:"amanecer"},nivel:"verde"}}).body;
    expect(html).toContain("Modo "+modo);
    expect(html).toContain(pista);
    expect(html).toContain("Nunca mires al sol");
  }
});
