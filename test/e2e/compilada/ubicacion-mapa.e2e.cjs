"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { LUGAR, PERFIL, nuevaPagina, ok, ejecutar } = require("../ayudas.cjs");

async function mapa(b,base,lugar){
  const {p,ctx}=await nuevaPagina(b,{lugar,perfil:PERFIL,permisos:false,viewport:{width:320,height:740}});
  p.setDefaultTimeout(12000);
  const imagen=fs.readFileSync(path.join(__dirname,"../../../public/icon-192.png"));
  await p.route("https://tile.openstreetmap.org/**", r=>r.fulfill({contentType:"image/png",body:imagen}));
  await p.addInitScript(()=>{
    window.gpsTest={lecturas:[],cierres:[],peticiones:0};
    navigator.geolocation.getCurrentPosition=()=>window.gpsTest.peticiones++;
    navigator.geolocation.watchPosition=(bien,mal)=>window.gpsTest.lecturas.push({bien,mal})-1;
    navigator.geolocation.clearWatch=id=>window.gpsTest.cierres.push(id);
  });
  await p.goto(base+"#/mapa");
  await p.waitForSelector(".gps");
  return {p,ctx};
}

ejecutar("ubicacion-mapa",async({b,base})=>{
  const {p,ctx}=await mapa(b,base,LUGAR);
  const gps = p.getByRole("button",{name:"Mi ubicación",exact:true});
  const emitir=(id,lat,accuracy=20)=>p.evaluate(([id,latitude,accuracy])=>{
    window.gpsTest.lecturas[id].bien({coords:{latitude,longitude:-8.7226,accuracy}});
  },[id,lat,accuracy]);
  const radio=()=>p.$eval(".precision",el=>Number(el.getAttribute("r")));
  const objetivo=()=>p.evaluate(()=>localStorage.getItem("luz-y-foto:lugar"));
  const guardar=await objetivo();
  await p.waitForSelector(".ficha h2");
  ok(await p.evaluate(()=>!window.gpsTest.lecturas.length),"Sin seguimiento al abrir el mapa");
  await gps.click();
  await p.waitForFunction(()=>window.gpsTest.lecturas.length===1);
  await emitir(0,42.2330);
  await p.waitForSelector(".punto-azul");
  ok((await p.innerText(".seguimiento")).includes("±20 m"),"Muestra la precisión");
  const r=await radio();
  ok(await p.isDisabled(".zoom button:first-child"),"La lectura de 20 m en Vigo alcanza el zoom máximo");
  await p.click(".zoom button:last-child");
  await p.waitForFunction(r=>Math.abs(Number(document.querySelector(".precision").getAttribute("r"))-r/2)<.001,r);
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Los controles caben en 320 px");
  const posicion=()=>p.getAttribute(".posicion g","transform");
  const centrado=await posicion();
  await emitir(0,42.2331,10);
  await p.getByText(/±10 m/).waitFor();
  ok(await posicion()===centrado && Math.abs(await radio()-r/4)<.01,"El punto sigue al usuario y respeta el zoom manual");
  await p.click(".centrar");
  const anterior=await posicion();
  await emitir(0,42.2336);
  await p.waitForFunction(t=>document.querySelector(".posicion g").getAttribute("transform")!==t,anterior);
  ok(!await p.isVisible(".centrar"),"Volver al punto deja de mover el mapa, aunque el usuario se desplace");
  await gps.click();
  ok(await posicion()===centrado && await p.evaluate(()=>window.gpsTest.lecturas.length===1),"Centrar de nuevo reutiliza el seguimiento");
  ok(await objetivo()===guardar && (await p.innerText(".ficha h2")).includes("Vigo") &&
    p.llamadas.forecast===1 && p.llamadas.nominatim===0,"El GPS no cambia el lugar ni pide una previsión o un nombre por cada lectura");

  await p.evaluate(()=>{
    Object.defineProperty(document,"hidden",{configurable:true,value:true});
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p.waitForFunction(()=>window.gpsTest.cierres.includes(0));
  await emitir(0,42.23);
  ok(!await p.isVisible(".punto-azul"),"Al ocultar la app se libera el GPS y se descartan respuestas tardías");
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event("visibilitychange"));});
  await p.waitForFunction(()=>window.gpsTest.lecturas.length===2);
  await emitir(1,42.2330);
  await p.click(".seguimiento button");
  await p.waitForFunction(()=>window.gpsTest.cierres.includes(1));
  await gps.click();
  await p.waitForFunction(()=>window.gpsTest.lecturas.length===3);
  await p.evaluate(()=>window.gpsTest.lecturas[2].mal({code:1}));
  await p.waitForSelector(".error-gps");
  ok(!await p.isVisible(".seguimiento") && await objetivo()===guardar,"Denegar permiso conserva el plan y permite reintentar");
  await gps.click();
  await p.waitForFunction(()=>window.gpsTest.lecturas.length===4);
  await emitir(3,42.2330);
  await p.click(".ficha .primaria");
  await p.waitForFunction(()=>window.gpsTest.cierres.includes(3));
  ok((await p.innerText("#nombreLugar")).includes("Vigo") && !p.errores.length,"Planificar conserva el punto y detiene el seguimiento. "+p.errores.join(", "));
  await ctx.close();

  const {p:limpia,ctx:otro}=await mapa(b,base,undefined);
  await limpia.click(".gps");
  await limpia.waitForFunction(()=>!!window.gpsTest.lecturas.length);
  await limpia.evaluate(()=>window.gpsTest.lecturas[0].bien({coords:{latitude:42,longitude:-8,accuracy:30}}));
  await limpia.waitForSelector(".punto-azul");
  ok(await limpia.evaluate(()=>!localStorage.getItem("luz-y-foto:lugar") && !window.gpsTest.peticiones) &&
    !await limpia.isVisible(".pin") && !limpia.errores.length,"Sin lugar previo se puede ver la posición sin crear un plan. "+limpia.errores.join(", "));
  await otro.close();
});
