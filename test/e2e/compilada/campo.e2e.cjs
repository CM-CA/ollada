"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../ayudas.cjs");

ejecutar("campo",async({b,base})=>{
  const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,
    viewport:{width:320,height:710},serviceWorkers:"allow"});
  p.setDefaultTimeout(11000);
  const api="**/api.open-meteo.com/**";
  const caida=r=>r.fulfill({status:503,headers:{"access-control-allow-origin":"*"},body:""});
  await p.route(api,caida);
  await p.goto(base+"#/hoy");
  await p.waitForSelector("[data-testid=sin-prevision]");
  const guardar=p.getByTestId("guardar-plan-diario");
  ok(await guardar.isVisible(),"Un fallo de la previsión no impide guardar el punto");
  if(!await guardar.isVisible()){await ctx.close();return;}
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  const sinRed=r=>r.abort("internetdisconnected");
  await p.route(api,sinRed);
  await p.reload();
  await p.waitForSelector("[data-testid=sin-prevision]");
  const fecha=p.locator(".sin-meteo [type=date]");
  await fecha.fill("");
  ok(!await guardar.isVisible(),"Si falta el día no se guarda por error la fecha de hoy");
  await fecha.fill("2026-11-20");
  await p.selectOption(".sin-meteo select","luna");
  ok(await p.getAttribute(".cabecera","data-cielo")==="noche" &&
    (await p.innerText("[data-testid=sin-prevision]")).includes("20 nov"),"La cabecera y la astronomía siguen la noche elegida");
  await p.click(".renombrar");
  await p.fill(".guardar-plan [name=lugar]","Mirador de Vigo");
  await guardar.click();
  const tarjeta=p.locator(".guardar-plan");
  const ruta=()=>tarjeta.locator(".ruta").getAttribute("href");
  const enlace=await ruta();
  ok(decodeURIComponent(enlace).includes(LUGAR.lat+","+LUGAR.lon) && (await tarjeta.innerText()).includes("Planificada"),
    "Sin conexión guarda las coordenadas y permite abrir la ruta");
  await p.click(".completar");
  await p.fill("dialog [name=notas]","Llevar trípode");
  await p.click("dialog [type=submit]");
  await p.waitForSelector(".guardar-plan .notas");
  ok((await tarjeta.innerText()).includes("Planificada"),"Preparar una nota no da por realizada la salida");
  await p.click(".marcar");
  await tarjeta.getByText("Realizada",{exact:true}).waitFor();
  ok(!await tarjeta.locator(".calendar").count() && await ruta()===enlace && p.url().endsWith("#/hoy"),
    "Puede terminar sin foto, conserva la ruta y deja de ofrecer avisos");
  await p.reload();
  await tarjeta.getByText("Realizada",{exact:true}).waitFor();
  ok(await fecha.inputValue()==="2026-11-20" && await p.inputValue(".sin-meteo select")==="luna",
    "Al recargar sin conexión se recuperan el día y la escena elegidos");
  await p.click(".completar");
  const bytes=await p.evaluate(()=>document.createElement("canvas").toDataURL("image/jpeg").split(",")[1]);
  await p.locator('dialog input[accept="image/*"]').first().setInputFiles({name:"foto.jpg",mimeType:"image/jpeg",buffer:Buffer.from(bytes,"base64")});
  await p.waitForSelector("dialog canvas");
  await p.click("dialog [type=submit]");
  await p.waitForSelector(".guardar-plan canvas");
  await p.unroute(api,caida);
  await p.unroute(api,sinRed);
  await ctx.setOffline(false);
  // Chromium puede conservar navigator.onLine tras recargar desde el service worker.
  await p.evaluate(()=>window.dispatchEvent(new Event("online")));
  await p.waitForSelector("#tab-luna[aria-selected=true]");
  await p.waitForSelector(".guardar-plan canvas");
  ok(await ruta()===enlace && await tarjeta.locator(".notas").innerText()==="Llevar trípode" &&
    await tarjeta.locator("h2").innerText()==="Mirador de Vigo","Vuelve la previsión y recupera la misma salida con foto, nombre y nota");
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Sin desbordamiento a 320 px");
  await p.click(".marca .diario");
  await p.waitForSelector(".registro .fila");
  ok(await p.locator(".registro .fila").count()===1 && (await p.innerText(".registro .fila")).includes("Realizada"),"Una sola ficha en el Diario");
  await p.click(".registro .fila");
  await p.waitForSelector(".agenda .ruta");
  ok(!await p.locator(".calendar").count() && !await p.locator(".prevision").count(),"Sin avisos ni previsión inventada en la ficha");
  await ctx.close();

  // La previsión recuperada solo se asocia a petición del usuario.
  const otra=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false});
  const q=otra.p;
  q.setDefaultTimeout(9000);
  await q.route(api,sinRed);
  await q.goto(base+"#/hoy");
  await q.selectOption(".sin-meteo select","amanecer");
  await q.fill(".sin-meteo [type=date]","2026-11-20");
  await q.getByTestId("guardar-plan-diario").click();
  await q.click(".marcar");
  await q.getByRole("button",{name:"Volver a planificada"}).click();
  await q.waitForSelector(".guardar-plan .calendar");
  await q.unroute(api,sinRed);
  await q.click("[data-accion=reintentar]");
  await q.waitForSelector("#tab-amanecer[aria-selected=true]");
  await q.getByRole("button",{name:"Añadir previsión"}).click();
  await q.waitForSelector(".guardar-plan .cita");
  ok(await q.getAttribute(".guardar-plan .ruta","href")===enlace &&
    !await q.locator(".guardar-plan .cambiar-hora").count(),"Asocia la previsión de amanecer y conserva el destino");
  await q.click(".completar");
  await q.click(".datos-toma summary");
  await q.fill("dialog [name=iso]","200");
  ok(await q.isChecked(".realizada input") && await q.isDisabled(".realizada input"),
    "Los datos reales no se pueden marcar por error como pendientes");
  await q.click("dialog [type=submit]");
  await q.waitForSelector(".guardar-plan .resumen-toma");
  ok(!await q.locator(".guardar-plan .marcar").count(),"Con una toma solo se puede rectificar desde el editor");
  await otra.ctx.close();
});
