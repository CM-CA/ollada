"use strict";
const fs = require("node:fs/promises");
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../ayudas.cjs");

ejecutar("horario-salida",async({b,base})=>{
  const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,
    zona:"America/New_York",viewport:{width:360,height:760}});
  p.setDefaultTimeout(11000);
  await p.route("**/tile.openstreetmap.org/**",r=>r.fulfill({
    contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'
  }));
  const campo=".calendar input[type=number]";
  const calendario=async()=>new URL(await p.getAttribute(".calendar .crear","href")).searchParams;
  const guardar=()=>p.getByTestId("guardar-plan-diario").click();
  const elegir=async()=>{
    await p.waitForFunction(()=>document.querySelector(".lunar small")?.textContent.includes("local"));
    await p.locator(".horas button").filter({hasText:"00:10"}).click();
  };
  await p.goto(base+"#/mapa?modo=luna");
  await elegir();
  ok((await p.innerText(".ficha .primaria")).includes("00:10") && await p.isVisible(".recomendada"),
    "El mapa distingue elegir la madrugada y aceptar la recomendación");
  await p.click(".ficha .primaria");
  await p.waitForSelector(".hora-foto");
  ok((await p.innerText(".hora-foto")).includes("00:10") && (await p.textContent("#aviso-panel")).includes("00:10"),
    "La ficha y el lector de pantalla usan la hora de Vigo aunque el móvil esté en otra zona");
  await guardar();
  await p.click(".calendar summary");
  ok((await p.innerText(".llegada")).includes("23:40"),"La llegada inicial es el día anterior");
  await p.fill(campo,"45");
  const google=await calendario();
  const fechas=google.get("dates");
  ok(google.get("ctz")==="Europe/Madrid" && fechas==="20261119T222500Z/20261119T234000Z" && (await p.innerText(".llegada")).includes("23:25"),
    "La llegada a las 23:25 del 19 y la foto a las 00:10 del 20 se exportan en UTC");
  await p.click(".marca .diario");
  await p.click(".fila");
  await p.click(".calendar summary");
  ok(await p.inputValue(campo)==="45" && (await calendario()).get("dates")===fechas &&
    (await p.innerText(".llegada")).includes("23:25"),"El Diario conserva hora, día y margen de la ficha");
  const [evento]=await Promise.all([p.waitForEvent("download"),p.click(".calendar button")]);
  const ics=await fs.readFile(await evento.path(),"utf8");
  const [inicio,fin]=fechas.split("/");
  ok(ics.includes("DTSTART:"+inicio) && ics.includes("DTEND:"+fin),"El archivo y Google Calendar coinciden");
  // Simular que la pestaña se recarga antes de abrir la base de datos.
  await p.evaluate(()=>{
    const abrir=indexedDB.open.bind(indexedDB);
    indexedDB.open=(nombre,...args)=>nombre==="ollada-diario" ? {} : abrir(nombre,...args);
  });
  await p.fill(campo,"0");
  await p.reload();
  await p.click(".fila");
  await p.click(".calendar summary");
  ok(await p.inputValue(campo)==="0" && (await p.innerText(".llegada")).includes("00:10"),
    "Cero minutos es una elección válida que sobrevive a recargar");
  await p.click('nav a[href="#/hoy"]');
  await p.click("#tab-luna");
  await p.waitForSelector(".completar");
  ok((await p.innerText(".hora-foto")).includes("00:10"),"La selección guardada tiene prioridad sobre la previsión");
  await p.click(".ir-luna");
  await elegir();
  await p.click(".recomendada");
  await p.waitForSelector(".cambiar-hora");
  ok((await p.innerText(".hora-foto")).includes("00:10"),"Explorar no sobrescribe la ficha");
  await p.click(".cambiar-hora");
  await p.waitForFunction(()=>document.querySelector(".hora-foto")?.innerText.includes("19:00"));
  ok((await p.innerText(".llegada")).includes("19:00"),"Aceptar la hora recomendada conserva el margen de la salida");
  await p.click("#tab-atardecer");
  await p.waitForSelector(".llegada");
  ok((await p.innerText(".llegada")).includes("17:40"),"Otra escena usa su propio margen");
  await guardar();
  await p.click(".calendar summary");
  ok((await p.innerText(".resumen-agenda")).includes("17:40") && await p.inputValue(campo)==="30",
    "El atardecer coincide antes y después de guardar");
  ok(!p.errores.length,"Sin errores de navegador "+p.errores.join(", "));
  await ctx.close();
});
