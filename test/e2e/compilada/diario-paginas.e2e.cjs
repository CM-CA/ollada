"use strict";
const fs = require("node:fs");
const { nuevaPagina, ejecutar, ok, PERFIL, LUGAR } = require("../ayudas.cjs");

ejecutar("diario-paginas", async ({b,base}) => {
  const {ctx,p}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,serviceWorkers:"allow",viewport:{width:320,height:740}});
  await p.goto(base+"#/diario"); await p.waitForSelector(".vacio");
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller, null, {timeout:30000});
  await p.evaluate(async()=>{
    const canvas=document.createElement("canvas");canvas.width=360;canvas.height=240;
    const imagen=await new Promise(r=>canvas.toBlob(r,"image/jpeg"));
    const db=await new Promise((r,j)=>{const a=indexedDB.open("ollada-diario");a.onsuccess=()=>r(a.result);a.onerror=()=>j(a.error)});
    const tx=db.transaction(["salidas","fotos"],"readwrite");
    for(let i=0;i<201;i++){
      const id=crypto.randomUUID(),fecha=new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10);
      tx.objectStore("salidas").add({id,creada:i,lugar:"Salida "+i,fecha,escena:"luna",hora:"21:30",notas:"Nota "+i,
        ajustes:"",equipo:"",objetivo:"",favorita:i%2===0,foto:true,miniatura:imagen,revision:crypto.randomUUID()});
      tx.objectStore("fotos").add(imagen,id);
    }
    await new Promise((r,j)=>{tx.oncomplete=r;tx.onabort=()=>j(tx.error)});db.close();
  });
  const filas=p.locator(".registro button.fila"), superior=p.locator(".inicio-lista"), selector=superior.locator("select");
  const esperar=async(n,primera)=>{
    await p.waitForFunction(({n,primera})=>{
      const f=[...document.querySelectorAll(".registro button.fila")];
      return f.length===n && f[0]?.querySelector("strong")?.textContent===primera;
    },{n,primera});
  };
  await p.reload();await esperar(100,"Salida 200");
  ok(await superior.innerText().then(s=>s.includes("1–100 de 201")),"Muestra el rango del diario completo");
  ok(await superior.locator(".anterior").isDisabled(),"No se puede retroceder desde la primera página");
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller, null, {timeout:30000});
  await ctx.setOffline(true);
  await superior.locator(".siguiente").click();await esperar(100,"Salida 100");
  ok(await p.evaluate(()=>document.activeElement?.matches(".inicio-lista select")),"Conserva un foco útil al avanzar");
  await p.locator(".paginar").last().locator(".siguiente").click();await esperar(1,"Salida 0");
  ok(await superior.locator(".siguiente").isDisabled(),"La última página contiene la salida más antigua");
  await filas.first().click();await p.waitForSelector("canvas.grande");
  await p.click(".registro header .atras");await esperar(1,"Salida 0");
  ok(await filas.first().evaluate(b=>document.activeElement===b),"Al volver conserva página y foco de la ficha");
  await p.click(".filtro");await esperar(100,"Salida 200");
  ok(await selector.inputValue()==="1","El filtro reinicia a la primera página");
  await selector.selectOption("2");await esperar(1,"Salida 0");
  await filas.first().click();await p.click("header .estrella");await p.waitForSelector('header .estrella[aria-pressed=false]');
  await p.click(".registro header .atras");await esperar(100,"Salida 200");
  ok(await superior.count()===0,"Al quitar una favorita deja de mostrar la página vacía");
  await p.click(".filtro");await esperar(100,"Salida 200");
  await selector.selectOption("3");await esperar(1,"Salida 0");
  await filas.first().click();await p.click(".registro .borrar");await p.click(".confirmar-borrado .eliminar");await esperar(100,"Salida 100");
  ok(await selector.inputValue()==="2","Eliminar la última salida ajusta la página visible");
  await filas.last().click();await p.click(".registro header .editar");await p.waitForSelector("dialog [name=fecha]");
  await p.fill("dialog [name=fecha]","2026-01-01");
  await p.click("dialog [type=submit]");await p.waitForSelector("dialog[open]",{state:"detached"});
  await p.click(".registro header .atras");await esperar(100,"Salida 1");
  ok(await selector.inputValue()==="1" && await filas.first().evaluate(b=>document.activeElement===b),"Tras cambiar la fecha vuelve a la página de la salida editada");
  await p.click(".copia summary");
  const [descarga]=await Promise.all([p.waitForEvent("download"),p.click(".exportar")]);
  const buf=fs.readFileSync(await descarga.path()),indice=JSON.parse(buf.subarray(4,4+buf.readUInt32BE(0)).toString("utf8"));
  ok(indice.salidas.length===200 && indice.salidas.some(s=>s.lugar==="Salida 200") && indice.salidas.some(s=>s.lugar==="Salida 1"),"La copia contiene todas las páginas y no la salida eliminada");
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Los controles no desbordan una pantalla de 320 px");
  ok(!p.errores.length,"Sin errores: "+p.errores.join("; "));
  await ctx.close();
});
