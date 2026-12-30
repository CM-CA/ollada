"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../ayudas.cjs");

ejecutar("seleccion-salida",async({b,base})=>{
  const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,viewport:{width:320,height:740}});
  p.setDefaultTimeout(9000);
  const cerrar=()=>p.waitForSelector("dialog[open]",{state:"detached"});
  const guardar=()=>p.click("dialog [type=submit]");
  await p.goto(base+"#/hoy");
  await p.getByTestId("guardar-plan-diario").click();
  await p.click(".completar");
  await p.fill("dialog textarea","Mirador norte");
  await guardar();
  await cerrar();
  await p.click(".marca .diario");
  await p.click(".registro .principal");
  await p.click(".cambiar-punto");
  await p.click(".destinos button");
  await p.selectOption("dialog [name=escena]","atardecer");
  await p.fill("dialog textarea","Mirador sur");
  const [mensaje]=await Promise.all([
    p.waitForEvent("dialog").then(async aviso=>{await aviso.dismiss();return aviso.message();}),
    guardar()
  ]);
  await p.waitForSelector("dialog [type=submit]:enabled");
  ok(mensaje.includes("por separado") && await p.inputValue("dialog textarea")==="Mirador sur",
    "Crear otra salida idéntica requiere confirmación y cancelar conserva el texto");
  p.once("dialog",d=>d.accept());
  await guardar();
  await cerrar();
  await p.click('nav a[href="#/hoy"]');
  const selector=".guardar-plan .elegir select";
  await p.waitForSelector(selector);
  ok(!await p.isVisible(".completar") && !await p.isVisible("[data-testid=guardar-plan-diario]") &&
    await p.locator(selector+" option").count()===3,"No abre ni sobrescribe una salida arbitrariamente");
  const opciones=await p.locator(selector+" option").allTextContents();
  const elegir=texto=>p.selectOption(selector,{index:opciones.findIndex(op=>op.includes(texto))});
  await elegir("sur");
  await p.click(".completar");
  await p.fill("dialog textarea","Mirador del sur");
  await guardar();
  await cerrar();
  ok(await p.innerText(".guardar-plan .notas")==="Mirador del sur","Edita la salida elegida por identificador");
  await elegir("norte");
  ok(await p.innerText(".guardar-plan .notas")==="Mirador norte","La otra salida conserva su nota");
  await p.evaluate(()=>localStorage.setItem("ollada:lugares",JSON.stringify([{lat:42.21,lon:-8.81,nombre:"Praia de Samil"}])));
  await p.click(".completar");
  await p.click("dialog .resumen");
  await p.click(".cambiar-punto");
  await p.locator(".destinos button").filter({hasText:"Samil"}).click();
  await guardar();
  await cerrar();
  await p.click(".marca .diario");
  await p.locator(".fila").filter({hasText:"Samil"}).click();
  const destino=new URL(await p.getAttribute(".agenda .ruta","href")).searchParams.get("destination");
  ok(destino==="42.21,-8.81" && await p.innerText(".notas")==="Mirador norte" && !await p.isVisible(".prevision"),
    "Cambiar a un favorito reemplaza la ruta y descarta la previsión ajena");
  await p.click("header .editar");
  await p.click("dialog .resumen");
  await p.click(".cambiar-punto");
  await p.click(".sin-punto");
  await p.fill("[name=lugar]","Sin ubicación");
  await guardar();
  await cerrar();
  ok(!await p.isVisible(".agenda .ruta") && !await p.locator(".punto-plan").count(),"Escribir otro lugar sin ruta quita las antiguas coordenadas");
  ok(!p.errores.length,"Sin errores "+p.errores.join(", "));
  await ctx.close();
});
