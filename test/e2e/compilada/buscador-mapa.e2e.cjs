"use strict";
const { PERFIL, nuevaPagina, ok, ejecutar } = require("../ayudas.cjs");

ejecutar("buscador-mapa", async ({b,base})=>{
  const lugar={lat:42.336,lon:-7.864,nombre:"Ourense, Galicia",origen:"busqueda"};
  for(const width of [320,390]){
    const {p,ctx}=await nuevaPagina(b,{lugar,perfil:PERFIL,permisos:false,viewport:{width,height:800}});
    p.setDefaultTimeout(5000);
    await p.route("https://tile.openstreetmap.org/**",r=>r.fulfill({
      contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'
    }));
    await p.goto(base+"#/mapa?modo=luna");
    await p.waitForSelector(".mapa-lunar");
    await p.evaluate(()=>document.fonts.ready);
    const buscar=p.locator(".busca .ubicacion");
    const barra=await p.locator(".busca").elementHandle();
    const arriba=await barra.evaluate(el=>el.getBoundingClientRect().top+scrollY);
    const estable=async paso=>{
      const bien=await barra.evaluate((el,inicio)=>{
        const caja=el.getBoundingClientRect();
        return el.isConnected && document.querySelectorAll(".busca").length===1 &&
          Math.abs(caja.top+scrollY-inicio)<1 &&
          caja.bottom<=document.querySelector(".mapa").getBoundingClientRect().top &&
          document.documentElement.scrollWidth<=innerWidth;
      },arriba);
      ok(bien,width+" px · la misma barra sigue sobre el mapa "+paso);
    };
    await estable("al entrar");
    await buscar.click();
    await p.waitForSelector("#ciudad");
    await estable("al abrir");
    await buscar.click();
    await p.waitForSelector("#ciudad",{state:"hidden"});
    await estable("al cerrar");
    await p.click(".subtitulo");
    await p.fill("#ciudad","Vigo");
    await p.press("#ciudad","Enter");
    await p.waitForSelector("#resultados button");
    await estable("con resultados");
    await p.locator("#resultados button").first().click();
    await p.waitForSelector("#ciudad",{state:"hidden"});
    ok((await p.innerText(".subtitulo")).includes("Vigo"),"El mapa cambia al lugar elegido");
    await estable("al elegir ciudad");
    await p.click(".busca button:last-child");
    await estable("al consultar favoritos");
    ok(!p.errores.length,"Sin errores de navegador");
    await ctx.close();
  }
});
