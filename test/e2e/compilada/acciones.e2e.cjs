"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../ayudas.cjs");

ejecutar("acciones",async({b,base})=>{
  const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,viewport:{width:360,height:760}});
  p.setDefaultTimeout(7500);
  await p.goto(base+"#/hoy");
  const diario=p.locator(".marca .diario");
  const guardar=p.getByTestId("guardar-plan-diario");
  for(const escena of ["atardecer","amanecer","luna"]){
    await p.click("#tab-"+escena);
    await p.waitForSelector("[data-testid=guardar-plan-diario]:enabled");
    await p.evaluate(async()=>{await document.fonts.ready;scrollTo(0,0)});
    const visible=await guardar.evaluate(el=>{
      const diario=document.querySelector(".marca .diario");
      const fondo=n=>getComputedStyle(n).backgroundColor;
      const boton=el.getBoundingClientRect();
      return diario.offsetHeight>=44 && diario.querySelector("span").offsetWidth>0 &&
        fondo(diario)!=="rgba(0, 0, 0, 0)" && fondo(diario)!==fondo(el) &&
        fondo(el)!==fondo(document.querySelector("#tabs [aria-selected=true]")) &&
        boton.height>=44 && boton.top>0 && boton.bottom<=document.querySelector("nav").getBoundingClientRect().top;
    });
    ok(visible,escena+" distingue Diario, selección y guardado sin desplazar a 360 × 760");
  }
  const nombre=p.locator(".guardar-plan input[name=lugar]");
  ok(!await nombre.count(),"Un lugar con nombre se guarda sin repetirlo");
  await p.click(".renombrar");
  await nombre.fill("Mirador de prueba");
  await p.click(".renombrar");
  await guardar.click();
  await p.click(".completar");
  const notas=p.locator("dialog textarea");
  await notas.fill("Pendiente de guardar");
  await p.clock.setSystemTime(new Date("2026-11-19T16:05:00+01:00"));
  await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await p.waitForFunction(()=>/Previsión de las 16:0\d/.test(document.querySelector("#estado").textContent));
  await p.waitForSelector(".completar");
  ok(await notas.inputValue()==="Pendiente de guardar","Actualizar la previsión conserva el editor y el borrador");
  await p.click("dialog [type=submit]");
  await p.waitForSelector(".guardar-plan .notas");
  ok(await p.innerText(".guardar-plan h2")==="Mirador de prueba","Cerrar el campo conserva el nombre editado");
  await p.setViewportSize({width:320,height:740});
  await p.addStyleTag({content:"html{font-size:200%!important}"});
  ok(await diario.evaluate(d=>d.getBoundingClientRect().right<=innerWidth && d.querySelector("span").offsetWidth>0),"El Diario mantiene su etiqueta con texto ampliado a 320 px");
  await diario.focus();
  await p.keyboard.press("Enter");
  await p.waitForSelector(".registro .fila");
  ok(await diario.getAttribute("aria-current")==="page" && await p.locator(".registro .fila").count()===1,"Se accede con teclado a la única salida guardada");
  ok(!p.errores.length,"Sin errores "+p.errores.join(", "));
  await ctx.close();
});
