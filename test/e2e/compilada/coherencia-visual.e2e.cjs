"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../ayudas.cjs");

ejecutar("coherencia-visual",async({b,base})=>{
  for (const locale of ["es-ES","en-US"]) {
    const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,locale,permisos:false,viewport:{width:320,height:760}});
    await p.goto(base+"#/hoy");
    await p.waitForSelector(".veredicto");
    const estilo=()=>p.evaluate(()=>{
      const body=getComputedStyle(document.body), nav=getComputedStyle(document.querySelector(".nav-inferior"));
      return [body.backgroundColor,body.getPropertyValue("--acento"),body.getPropertyValue("--display"),nav.backgroundColor,nav.paddingBlockStart];
    });
    const sol=await estilo();
    await p.click("#tab-luna");
    await p.waitForSelector(".ficha-luna");
    ok(JSON.stringify(await estilo())===JSON.stringify(sol),locale+" · la escena no cambia el tema, la marca ni la navegación");
    for (const escala of [100,150,200]) {
      await p.evaluate(n=>document.documentElement.style.setProperty("font-size",n+"%","important"),escala);
      await p.evaluate(()=>document.fonts.ready);
      const datos=await p.evaluate(()=>{
        const nav=document.querySelector(".nav-inferior");
        return {ancho:nav.scrollWidth,alto:nav.clientHeight,
          enlaces:[...nav.querySelectorAll("a")].map(a=>{const r=a.getBoundingClientRect();return {w:r.width,h:r.height,letra:parseFloat(getComputedStyle(a).fontSize)}})};
      });
      ok(datos.ancho<=320 && datos.enlaces.every(a=>a.w>=44 && a.h>=44 && a.letra>=13*escala/100),
         locale+" · cinco destinos legibles al "+escala+" %");
    }
    await p.evaluate(()=>document.documentElement.style.removeProperty("font-size"));
    await p.click("nav a[href='#/herramientas']");
    await p.click(".pagina button.abrir");
    await p.waitForSelector(".choices button[aria-pressed=true]");
    ok(await p.evaluate(()=>{
      const a=document.querySelector(".choices button[aria-pressed=true]");
      const b=document.querySelector(".choices button[aria-pressed=false]");
      return b && getComputedStyle(a).backgroundColor!==getComputedStyle(b).backgroundColor && getComputedStyle(a).fontWeight>=700;
    }),locale+" · la focal seleccionada se distingue por el fondo");
    await p.click("nav a[href='#/equipo']");
    await p.waitForSelector(".gear .editar");
    ok(await p.locator(".gear .editar").evaluate(el=>el.getBoundingClientRect().top>=0 && el.getBoundingClientRect().bottom<=document.querySelector(".nav-inferior").getBoundingClientRect().top),
      locale+" · editar equipo accesible al abrir");
    await ctx.close();
  }
});
