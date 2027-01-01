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
  await p.addInitScript(()=>{
    window.lotes=[];window.fichas=0;
    const getAll=IDBObjectStore.prototype.getAll, get=IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.getAll=function(rango,cantidad){
      if(this.name==="salidas"&&this.transaction.db.name==="ollada-diario"){
        if(!cantidad||cantidad>100)throw Error("Lectura masiva del diario");
        window.lotes.push(cantidad);
      }
      return getAll.apply(this,arguments);
    };
    IDBObjectStore.prototype.get=function(...args){
      if(this.name==="salidas"&&this.transaction.db.name==="ollada-diario")window.fichas++;
      return get.apply(this,args);
    };
  });
  await p.reload();await esperar(100,"Salida 200");
  ok(await p.evaluate(()=>window.lotes.length===3&&window.lotes.every(n=>n===100)&&window.fichas===100),
    "La apertura recorre 201 salidas en lotes acotados y selecciona 100 para la página");
  ok(await superior.innerText().then(s=>s.includes("1–100 de 201")),"Muestra el rango del diario completo");
  ok(await superior.locator(".anterior").isDisabled(),"No se puede retroceder desde la primera página");
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller, null, {timeout:30000});
  await ctx.setOffline(true);
  await superior.locator(".siguiente").click();await esperar(100,"Salida 100");
  await p.waitForFunction(()=>document.activeElement?.matches(".inicio-lista select"));
  ok(await p.evaluate(()=>window.lotes.length===3&&window.fichas===200),
    "Cambiar de página solo recupera las 100 fichas elegidas, sin recorrer el catálogo");
  ok(await p.evaluate(()=>document.activeElement?.matches(".inicio-lista select")),"Conserva un foco útil al avanzar");
  await p.locator(".paginar").last().locator(".siguiente").click();await esperar(1,"Salida 0");
  ok(await superior.locator(".siguiente").isDisabled(),"La última página contiene la salida más antigua");
  await filas.first().click();await p.waitForSelector("canvas.grande");
  await p.click(".registro header .atras");await esperar(1,"Salida 0");
  await p.waitForFunction(()=>document.activeElement===document.querySelector(".registro button.fila"));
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
  await p.waitForFunction(()=>document.activeElement===document.querySelector(".registro button.fila"));
  ok(await selector.inputValue()==="1" && await filas.first().evaluate(b=>document.activeElement===b),"Tras cambiar la fecha vuelve a la página de la salida editada");
  await p.click(".copia summary");
  const [descarga]=await Promise.all([p.waitForEvent("download"),p.click(".exportar")]);
  const buf=fs.readFileSync(await descarga.path()),indice=JSON.parse(buf.subarray(4,4+buf.readUInt32BE(0)).toString("utf8"));
  ok(indice.salidas.length===200 && indice.salidas.some(s=>s.lugar==="Salida 200") && indice.salidas.some(s=>s.lugar==="Salida 1"),"La copia contiene todas las páginas y no la salida eliminada");
  await filas.first().click();await p.waitForFunction(()=>document.querySelector("canvas.grande")?.width===360);
  ok(await p.locator(".notas").innerText()==="Nota 1","Después de editar conserva foto y notas completas");
  ok(await p.evaluate(async()=>{
    // Una pestaña con el código anterior aún puede abrir explícitamente v1.
    const db=await new Promise((r,j)=>{const a=indexedDB.open("ollada-diario",1);a.onerror=()=>j(a.error);a.onsuccess=()=>r(a.result)});
    const version=db.version;db.close();return version===1;
  }),"El esquema v1 sigue siendo accesible desde versiones anteriores");
  await p.click(".registro header .atras");await esperar(100,"Salida 1");
  const antigua=indice.salidas.find(s=>s.lugar==="Salida 2");
  const lotesAntes=await p.evaluate(()=>window.lotes.length);
  await p.evaluate(async id=>{
    const db=await new Promise((r,j)=>{const a=indexedDB.open("ollada-diario",1);a.onerror=()=>j(a.error);a.onsuccess=()=>r(a.result)});
    const tx=db.transaction("salidas","readwrite"),almacen=tx.objectStore("salidas");
    const leer=almacen.get(id);
    leer.onsuccess=()=>almacen.put({...leer.result,fecha:"2027-01-01",revision:crypto.randomUUID()});
    await new Promise((r,j)=>{tx.oncomplete=r;tx.onabort=()=>j(tx.error)});db.close();
  },antigua.id);
  await selector.selectOption("2");
  await p.waitForFunction(()=>document.querySelector(".inicio-lista select")?.value==="2"&&document.querySelectorAll(".fila").length===100);
  ok(await p.evaluate(n=>window.lotes.length>n,lotesAntes),"Una edición realizada fuera de la página obliga a refrescar el catálogo");
  await selector.selectOption("1");await esperar(100,"Salida 2");
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Los controles no desbordan una pantalla de 320 px");
  ok(!p.errores.length,"Sin errores: "+p.errores.join("; "));
  await ctx.close();
});
