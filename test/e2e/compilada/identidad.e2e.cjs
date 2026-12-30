"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../ayudas.cjs");

const fichas = p=>p.evaluate(async()=>{
  const db = await new Promise(resolve=>{
    const abrir = indexedDB.open("ollada-diario");
    abrir.onsuccess = ()=>resolve(abrir.result);
  });
  const peticion = db.transaction("salidas").objectStore("salidas").getAll();
  db.close();
  return new Promise(resolve=>{ peticion.onsuccess=()=>resolve(peticion.result); });
});

ejecutar("identidad",async({b,base})=>{
  for (const caso of ["fecha","equipo"]) {
    const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,viewport:{width:320,height:760}});
    p.setDefaultTimeout(9000);
    const guardar=async()=>{
      await p.click("dialog [type=submit]");
      await p.waitForSelector("dialog[open]",{state:"detached"});
    };
    await p.goto(base+"#/hoy");
    if (caso==="equipo") await p.click("#tab-luna");
    await p.getByTestId("guardar-plan-diario").click();
    await p.click(".completar");
    await p.fill("dialog textarea","Primera nota");
    await guardar();
    const [original]=await fichas(p);
    if (caso==="equipo") {
      await p.evaluate(()=>{
        const k="luz-y-foto:perfil",v=JSON.parse(localStorage.getItem(k));
        v.objetivos=["kit"];
        localStorage.setItem(k,JSON.stringify(v));
      });
      await p.reload();
      await p.click("#tab-luna");
      await p.waitForSelector(".completar,[data-testid=guardar-plan-diario]:enabled");
      if (await p.getByTestId("guardar-plan-diario").isVisible()) {
        await p.getByTestId("guardar-plan-diario").click();
        await p.waitForSelector(".completar");
      }
      const lista=await fichas(p);
      ok(lista.length===1 && lista[0].id===original.id && lista[0].revision===original.revision &&
        await p.innerText(".guardar-plan .notas")==="Primera nota","Otro objetivo recupera la misma salida lunar sin reescribirla");
    } else {
      await p.click(".marca .diario");
      await p.click(".fila");
      const ruta=await p.getAttribute(".agenda .ruta","href");
      await p.click("header .editar");
      await p.click("dialog .resumen");
      await p.fill("dialog [name=fecha]","2026-11-20");
      p.once("dialog", d=>d.accept());
      await guardar();
      const lista=await fichas(p);
      ok(lista.length===1 && lista[0].id===original.id && lista[0].fecha==="2026-11-20" &&
        await p.innerText(".notas")==="Primera nota","Mover la fecha conserva identificador y notas");
      ok(await p.isVisible(".agenda .ruta") && await p.getAttribute(".agenda .ruta","href")===ruta,"Conserva el destino exacto");
      ok((await p.innerText(".registro .meta")).includes("Planificada"),"Mantiene el estado");
      await p.click(".calendar summary");
      ok(!lista[0].plan && !await p.isVisible(".prevision") && !await p.isVisible(".calendar .crear") &&
        await p.inputValue(".calendar [type=date]")==="2026-11-20","El calendario no propone la hora del día anterior");
      await p.click('nav a[href="#/hoy"]');
      await p.click('#dias [data-i="1"]');
      await p.waitForSelector(".guardar-plan .notas");
      ok(await p.getAttribute(".guardar-plan .agenda .ruta","href")===ruta &&
        await p.innerText(".guardar-plan .notas")==="Primera nota","Planificar encuentra la ficha por su nueva fecha sin previsión antigua");
    }
    ok(!p.errores.length,"Sin errores de navegador "+p.errores.join(", "));
    await ctx.close();
  }
});
