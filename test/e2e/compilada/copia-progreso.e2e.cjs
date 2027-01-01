"use strict";
const fs = require("node:fs/promises");
const {nuevaPagina,ejecutar,ok,PERFIL,LUGAR}=require("../ayudas.cjs");

ejecutar("copia-progreso",async({b,base})=>{
  const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,viewport:{width:320,height:740},serviceWorkers:"allow"});
  p.setDefaultTimeout(45000);
  await p.goto(base+"#/diario");await p.waitForSelector(".vacio");
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const total=201;
  // Únicamente datos sintéticos, en un navegador de prueba aislado.
  await p.evaluate(async total=>{
    const lienzo=document.createElement("canvas");lienzo.width=640;lienzo.height=480;
    const c=lienzo.getContext("2d");const g=c.createLinearGradient(0,0,640,480);
    g.addColorStop(0,"#aabbcc");g.addColorStop(1,"#112233");c.fillStyle=g;c.fillRect(0,0,640,480);
    const foto=await new Promise(r=>lienzo.toBlob(r,"image/jpeg"));
    const db=await new Promise((r,j)=>{const a=indexedDB.open("ollada-diario");a.onsuccess=()=>r(a.result);a.onerror=()=>j(a.error)});
    const tx=db.transaction(["salidas","fotos"],"readwrite");
    for(let i=0;i<total;i++){
      const id="00000000-0000-4000-8000-"+String(i).padStart(12,"0");
      tx.objectStore("salidas").add({id,creada:i,lugar:"Prueba "+i,fecha:"2026-01-01",escena:"luna",hora:"21:30",
        equipo:"Canon",objetivo:"",ajustes:"",notas:"Nota "+i,foto:true,favorita:i%2===0,miniatura:foto,revision:crypto.randomUUID()});
      tx.objectStore("fotos").add(foto,id);
    }
    await new Promise((r,j)=>{tx.oncomplete=r;tx.onabort=()=>j(tx.error)});db.close();
  },total);
  await p.reload();await p.waitForSelector(".fila");
  await p.evaluate(()=>{
    window.fases=new Set();window.progresos=[];
    new MutationObserver(()=>{
      const zona=document.querySelector(".progreso-copia");
      if(zona){
        window.fases.add(zona.querySelector("strong").textContent);
        const barra=zona.querySelector("progress");
        window.progresos.push({max:barra.max,valor:barra.value,determinado:barra.hasAttribute("value")});
      }
    }).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
    const original=IDBObjectStore.prototype.getAll;
    IDBObjectStore.prototype.getAll=function(...args){
      if(this.name==="fotos"&&this.transaction.db.name==="ollada-diario")throw Error("La copia no debe leer todas las fotos de golpe");
      return original.apply(this,args);
    };
  });
  await ctx.setOffline(true);
  await p.click(".copia summary");
  const [descarga]=await Promise.all([p.waitForEvent("download"),p.click(".exportar")]);
  await p.getByText(/Copia preparada/).waitFor();
  const archivo=await fs.readFile(await descarga.path()),longitud=archivo.readUInt32BE(0);
  const indice=JSON.parse(archivo.subarray(4,4+longitud).toString("utf8"));
  ok(indice.salidas.length===total&&indice.salidas.every(s=>s.foto&&s.bytes>0)&&
    indice.salidas.reduce((a,s)=>a+s.bytes,4+longitud)===archivo.length,"Exporta todas las fotos sin getAll del almacén de imágenes");
  ok(await p.evaluate(()=>window.fases.has("Recogiendo salidas y fotos")&&window.progresos.some(s=>s.determinado&&s.max===201)),
    "Muestra progreso real de exportación");
  const limpiar=()=>p.evaluate(async()=>{
    const db=await new Promise(r=>{const a=indexedDB.open("ollada-diario");a.onsuccess=()=>r(a.result)});
    const tx=db.transaction(["salidas","fotos"],"readwrite");
    tx.objectStore("salidas").clear();tx.objectStore("fotos").clear();
    await new Promise((r,j)=>{tx.oncomplete=r;tx.onabort=()=>j(tx.error)});db.close();
  });
  const cuenta=()=>p.evaluate(async()=>{
    const db=await new Promise(r=>{const a=indexedDB.open("ollada-diario");a.onsuccess=()=>r(a.result)});
    const tx=db.transaction(["salidas","fotos"]),s=tx.objectStore("salidas").count(),f=tx.objectStore("fotos").count();
    await new Promise(r=>{tx.oncomplete=r});db.close();return [s.result,f.result];
  });
  await limpiar();await p.reload();await p.waitForSelector(".vacio");await p.click(".copia summary");
  const elegir=buffer=>p.locator(".copia [type=file]").setInputFiles({name:"prueba.ollada",mimeType:"application/octet-stream",buffer});
  await elegir(archivo.subarray(0,archivo.length-1));
  await p.getByText(/No se pudo restaurar/).waitFor();
  ok((await cuenta()).join()==="0,0","Una copia truncada no restaura nada");
  await p.evaluate(()=>{
    window.fases=new Set();window.progresos=[];
    new MutationObserver(()=>{
      const zona=document.querySelector(".progreso-copia");
      if(zona){
        window.fases.add(zona.querySelector("strong").textContent);
        const barra=zona.querySelector("progress");window.progresos.push([barra.value,barra.max]);
      }
    }).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
  });
  await elegir(archivo);await p.waitForSelector(".confirmar-copia");
  ok((await cuenta()).join()==="0,0","La revisión de 201 fotos no escribe antes de confirmar");
  ok(await p.evaluate(()=>window.fases.has("Comprobando la copia")&&window.fases.has("Preparando miniaturas")),"Muestra las fases de comprobación y miniaturas");
  await p.click(".revision button:first-child");
  ok((await cuenta()).join()==="0,0","Cancelar la revisión no altera el diario");
  await elegir(archivo);await p.waitForSelector(".confirmar-copia");
  // Forzar un fallo después de varias escrituras: la transacción debe revertirlas todas.
  await p.evaluate(()=>{
    const real=IDBObjectStore.prototype.add;let i=0;
    window.addOriginal=real;
    IDBObjectStore.prototype.add=function(...args){
      const solicitud=real.apply(this,args);
      if(this.name==="fotos"&&this.transaction.db.name==="ollada-diario"&&++i===7){
        const tx=this.transaction;solicitud.addEventListener("success",()=>tx.abort(),{once:true});
      }
      return solicitud;
    };
  });
  await p.click(".confirmar-copia");await p.getByText(/No se pudo completar la restauración/).waitFor();
  ok((await cuenta()).join()==="0,0","Un fallo en la séptima foto revierte todas las altas, sin huérfanas");
  await p.evaluate(()=>{
    const real=window.addOriginal;
    let pendientes=0;window.maxPendientes=0;
    IDBObjectStore.prototype.add=function(...args){
      const solicitud=real.apply(this,args);
      if(this.transaction.db.name==="ollada-diario"){
        window.maxPendientes=Math.max(window.maxPendientes,++pendientes);
        solicitud.addEventListener("success",()=>pendientes--,{once:true});
      }
      return solicitud;
    };
  });
  await elegir(archivo);await p.waitForSelector(".confirmar-copia");await p.click(".confirmar-copia");
  await p.getByText(/Copia restaurada/).waitFor();
  ok((await cuenta()).join()===total+","+total,"Restauración completa de 201 salidas y 201 fotos");
  const maxPendientes=await p.evaluate(()=>window.maxPendientes);
  ok(maxPendientes===2,"Máximo de dos peticiones de escritura simultáneas: "+maxPendientes);
  ok(await p.evaluate(()=>window.fases.has("Guardando salidas")&&window.progresos.some(([v,m])=>m===201&&v>0)),
    "Muestra progreso de escritura antes de confirmar la transacción");
  await elegir(archivo);await p.getByText(/Ya tienes todas/).waitFor();
  ok((await cuenta()).join()===total+","+total,"Repetir la copia no duplica datos");
  await p.locator(".fila").first().click();await p.waitForFunction(()=>document.querySelector("canvas.grande")?.width===640);
  ok(await p.locator(".notas").innerText()==="Nota 200","Conserva una foto y sus notas");
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Sin desbordamiento en 320 px");
  ok(!p.errores.length,"Sin errores: "+p.errores.join("; "));
  await ctx.close();
});
