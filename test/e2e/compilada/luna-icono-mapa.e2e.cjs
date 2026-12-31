"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../ayudas.cjs");

ejecutar("luna-icono-mapa",async({b,base})=>{
  const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,viewport:{width:960,height:540}});
  let peticiones=0;
  await p.route("**/assets/luna-*.webp",r=>{peticiones++;return r.abort("failed")});
  await p.route("**/tile.openstreetmap.org/**",r=>r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'}));
  await p.goto(base+"#/mapa?modo=luna");
  await p.waitForSelector(".orbita");
  await p.waitForSelector(".horas button");
  const luna=p.locator(".orbita .disco-lunar");
  ok(await luna.isVisible() && !await p.locator(".orbita image").count(),"El extremo de la flecha dibuja la Luna aunque no carguen los archivos WebP");
  if(!await luna.isVisible()){await ctx.close();return;}
  const direccion=()=>p.getAttribute(".orbita g","transform");
  const antes=await direccion();
  await p.locator(".horas button").nth(1).click();
  ok(await direccion()!==antes && await luna.isVisible(),"El icono sigue el rumbo al elegir otra hora");
  await p.selectOption(".fecha-mapa",{index:2});
  ok(await luna.isVisible() && peticiones===0,"La fase del mapa no solicita ninguna imagen externa");
  await p.click(".modo");
  ok(!await luna.count(),"Solo se muestra con Luna seleccionada");
  await p.click(".modo");
  ok(await luna.isVisible(),"Se recupera al volver a Luna");
  await ctx.close();
});
