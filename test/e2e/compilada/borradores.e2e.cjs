"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../ayudas.cjs");

ejecutar("borradores",async({b,base})=>{
  const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,viewport:{width:320,height:740}});
  p.setDefaultTimeout(7500);
  const cerrar=()=>p.waitForSelector("dialog[open]",{state:"detached"});
  const continuar=()=>p.click(".borradores .continuar-borrador");
  const notas="dialog textarea";
  // La cabecera de Planificar también usa .fila. Esperar a la fila del Diario
  // evita comprobar el DOM de la pantalla anterior mientras cambia la ruta.
  const filaDiario=".registro button.fila";
  await p.goto(base+"#/hoy");
  await p.getByTestId("guardar-plan-diario").click();
  await p.click(".completar");
  await p.fill(notas,"Original");
  await p.click("dialog [type=submit]");
  await cerrar();
  await p.click(".completar");
  await p.click(".datos-toma summary");
  await p.fill("dialog [name=focal]","250");
  await p.getByRole("button",{name:"Móvil",exact:true}).click();
  await p.fill("dialog [name=iso]","640");
  await p.fill(notas,"A medio escribir");
  for (const minuto of [29,31]) {
    await p.clock.setSystemTime(new Date("2026-11-19T15:"+minuto+":00+01:00"));
    await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
    if(minuto===31) await p.waitForFunction(()=>document.querySelector("#estado")?.textContent.includes("15:31"));
    ok(await p.inputValue(notas)==="A medio escribir","El editor conserva el texto a los "+minuto+" min");
  }
  await p.click("dialog .atras");
  await cerrar();
  ok(await p.innerText(".guardar-plan .notas")==="Original","Volver no modifica la salida guardada");
  await p.waitForSelector(".continuar-borrador");
  ok(await p.isVisible(".continuar-borrador"),"La flecha permite retomar la edición");
  await p.click(".guardar-plan .marcar");
  await p.waitForSelector(".guardar-plan [role=alert]");
  ok((await p.innerText(".guardar-plan")).includes("Planificada"),"Completar no invalida el borrador pendiente");
  await p.reload();
  await p.waitForSelector(".completar");
  await p.waitForSelector(".continuar-borrador");
  ok(await p.isVisible(".continuar-borrador"),"El borrador sobrevive a una recarga");
  await continuar();
  ok(await p.inputValue(notas)==="A medio escribir" && await p.inputValue("dialog [name=iso]")==="640","Recupera notas y ajustes");
  await p.getByRole("button",{name:"Cámara",exact:true}).click();
  ok(await p.inputValue("dialog [name=focal]")==="250","Conserva también los ajustes del otro dispositivo");
  await p.click("dialog [type=submit]");
  await cerrar();
  await p.click(".marca .diario");
  await p.waitForSelector(filaDiario);
  const borradoresGuardados = await p.evaluate(() => new Promise((resolve,reject) => {
    const apertura=indexedDB.open("ollada-borradores",1);
    apertura.onerror=()=>reject(apertura.error);
    apertura.onsuccess=()=>{
      const db=apertura.result;
      const tx=db.transaction("datos","readonly");
      const cuenta=tx.objectStore("datos").count();
      tx.oncomplete=()=>{db.close();resolve(cuenta.result);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  }));
  ok(borradoresGuardados===0 && !await p.locator(".continuar-borrador").count() && await p.locator(filaDiario).count()===1,"Guardar retira el borrador sin duplicar la salida");
  await p.click(filaDiario);
  ok(await p.innerText(".notas")==="A medio escribir","El diario refleja los cambios confirmados");
  await p.click("header .editar");
  await p.fill(notas,"Cambios desde el Diario");
  await p.goBack();
  await p.waitForSelector(".completar");
  await p.click(".marca .diario");
  await continuar();
  ok(await p.inputValue(notas)==="Cambios desde el Diario","Atrás del navegador no pierde la nota");
  await p.keyboard.press("Escape");
  await cerrar();
  await p.click(".descartar-borrador");
  await p.click(".confirmar-descarte");
  // Continuar desaparece al pedir confirmación, antes de que termine el borrado.
  await p.waitForSelector(".borradores",{state:"detached"});
  await p.reload();
  await p.click(filaDiario);
  ok(await p.innerText(".notas")==="A medio escribir" && !await p.isVisible(".continuar-borrador"),"Descartar deja intacta la última versión confirmada");
  ok(!p.errores.length,"Sin errores "+p.errores.join(", "));
  await ctx.close();
});
