"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok,leerDatos}=require("../ayudas.cjs");

ejecutar("mapa-aprender",async({b,base})=>{
  for (const [width,height] of [[320,710],[360,760],[390,844]]) {
    const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,viewport:{width,height}});
    p.setDefaultTimeout(7500);
    await p.route("**/tile.openstreetmap.org/**",r=>r.fulfill({
      contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'
    }));
    const visible=selector=>p.locator(selector).evaluate(async el=>{
      await document.fonts.ready;
      const r=el.getBoundingClientRect();
      return scrollY===0 && r.height>=44 && r.top>0 && r.bottom<=document.querySelector("nav.nav-inferior").getBoundingClientRect().top &&
        r.right<=innerWidth && r.left>=0 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    await p.goto(base+"#/mapa");
    await p.waitForSelector(".ficha .primaria");
    ok(await visible(".ficha .primaria"),width+" px · planificar sin desplazar el mapa");
    await p.click(".modo");
    await p.waitForSelector(".horas button");
    ok(await visible(".ficha .primaria") && await visible(".fecha-mapa"),width+" px · fecha y acción lunar visibles antes de la brújula");
    await p.selectOption(".fecha-mapa",{index:1});
    const dia=await p.innerText(".calendario span");
    await p.click(".ficha .primaria");
    await p.waitForSelector(".dia-lunar strong");
    ok(dia.includes("20") && (await p.innerText(".dia-lunar strong")).includes("20"),"Conserva la noche elegida en Planificar");
    await p.click("nav a[href='#/aprender']");
    await p.waitForSelector(".continuar");
    ok(await visible(".iniciar") && await p.innerText(".iniciar")==="Empezar" &&
      (await p.innerText(".avance")).includes("Medio") && (await p.innerText(".duracion")).includes("6"),width+" px · nivel, tiempo y acción de inicio visibles");
    await p.click(".iniciar");
    const fondo=selector=>p.locator(selector).evaluate(el=>getComputedStyle(el).backgroundColor);
    const principal=await fondo("[data-accion=marcar-vista]");
    ok(principal!==await fondo(".siguiente"),"Destaca marcar la lección antes de avanzar");
    await p.click("[data-accion=marcar-vista]");
    await p.waitForSelector("[data-testid=leccion-vista]");
    ok(principal===await fondo(".siguiente") && principal!==await fondo("[data-accion=marcar-vista]"),"Siguiente toma el relevo una vez marcada");
    await p.click(".volver");
    await p.waitForSelector(".continuar");
    ok(await p.innerText(".iniciar")==="Continuar" && await p.getAttribute(".continuar","href")==="#/aprender/modos-de-medicion","Retoma la primera lección pendiente del nivel");
    await p.addStyleTag({content:"html{font-size:200%!important}"});
    ok(await p.locator(".iniciar").evaluate(el=>el.scrollWidth<=el.clientWidth && document.documentElement.scrollWidth<=innerWidth),"El botón admite texto ampliado");
    ok(!p.errores.length,"Sin errores "+p.errores.join(", "));
    await ctx.close();
  }

  const niveles=leerDatos("es","lecciones.json").niveles;
  const abiertas=Object.fromEntries(niveles.flatMap(n=>n.lecciones).map(id=>[id,leerDatos("es","lecciones",id+".json").revision || ""]));
  for (const [tramos,accion,id] of [[1,"Continuar","el-manual-de-verdad"],[2,"Repasar","la-rueda-de-modos"]]) {
    const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false});
    const vistas=Object.fromEntries(niveles.slice(1,1+tramos).flatMap(n=>n.lecciones).map(id=>[id,abiertas[id]]));
    await p.addInitScript(datos=>localStorage.setItem("luz-y-foto:lecciones",JSON.stringify(datos)),{abiertas,vistas});
    await p.goto(base+"#/aprender");
    await p.waitForSelector(".continuar");
    ok(await p.innerText(".iniciar")===accion && await p.getAttribute(".continuar","href")==="#/aprender/"+id,accion+" desde Medio aunque queden lecciones de Principiante");
    await ctx.close();
  }
});
