"use strict";
const fs=require("node:fs");
const path=require("node:path");
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../e2e/ayudas.cjs");
ejecutar("auditoria-rendimiento", async({b,base})=>{
 const {ctx,p}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,viewport:{width:360,height:800}});
 p.setDefaultTimeout(45000);
 const cdp=await ctx.newCDPSession(p);
 await cdp.send("Performance.enable");
 await p.goto(base+"#/diario");await p.waitForSelector(".vacio");
 await p.addInitScript(()=>{
  window.lecturas=0;
  const original=window.createImageBitmap;
  window.createImageBitmap=(...args)=>{window.lecturas++;return original(...args);};
 });
 let anterior=0;
 const resultados=[];
 const paginado=process.argv[2]==="paginado";
 for(const n of [100,500,1000]){
  const tamanos=await p.evaluate(async({n,anterior})=>{
   const crear=async(w,h)=>{
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const c=canvas.getContext("2d"),im=c.createImageData(w,h);
    let s=99;
    for(let i=0;i<im.data.length;i+=4){s=(Math.imul(s,1664525)+1013904223)|0;let x=(i/4)%w,y=Math.floor(i/4/w);let v=Math.min(255,Math.round(100+65*Math.sin(x/49)+50*Math.cos(y/67)+(s>>>28)));im.data[i]=v;im.data[i+1]=Math.min(255,v+18);im.data[i+2]=v;im.data[i+3]=255;}
    c.putImageData(im,0,0);
    return new Promise(r=>canvas.toBlob(r,"image/jpeg",.84));
   };
   const miniatura=await crear(360,240),foto=await crear(1440,960);
   const db=await new Promise((res,rej)=>{const a=indexedDB.open("ollada-diario");a.onsuccess=()=>res(a.result);a.onerror=()=>rej(a.error)});
   const tx=db.transaction(["salidas","fotos"],"readwrite");
   for(let i=anterior;i<n;i++){
    const id=crypto.randomUUID();
    const fecha=new Date(Date.UTC(2025,0,1+i%730)).toISOString().slice(0,10);
    tx.objectStore("salidas").add({id,creada:i,lugar:"Prueba "+i,escena:"luna",fecha,hora:"21:30",notas:"Salida de prueba sin datos personales",ajustes:"55 mm · f/8",objetivo:"18–55 mm",equipo:"Canon",favorita:i%10===0,foto:true,miniatura,punto:{lat:42.2+i/100000,lon:-8.7},revision:crypto.randomUUID()});
    tx.objectStore("fotos").add(foto,id);
   }
   await new Promise((res,rej)=>{tx.oncomplete=res;tx.onabort=()=>rej(tx.error)});db.close();
   return {miniatura:miniatura.size,foto:foto.size};
  },{n,anterior});anterior=n;
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
  const t=Date.now();await p.reload();await p.waitForFunction(n=>document.querySelectorAll(".registro button.fila").length===n,paginado?Math.min(n,100):n);await p.waitForFunction(()=>document.querySelector(".registro button.fila canvas")?.width===360);
  const carga=Date.now()-t;
  // Opcional: comparar memoria retenida tras GC explícita, no el pico de carga.
  if(process.env.OLLADA_AUDIT_GC==="1") await cdp.send("HeapProfiler.collectGarbage");
  const metricas=Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(x=>[x.name,x.value]));
  const inicial=await p.evaluate(()=>({lecturas:window.lecturas,nodos:document.querySelectorAll("*").length,lienzos:[...document.querySelectorAll(".registro button.fila canvas")].filter(c=>c.width===360).length}));
  const tf=Date.now();if(paginado&&n>100) await p.locator(".inicio-lista select").selectOption(String(Math.ceil(n/100)));await p.locator(".registro button.fila").last().scrollIntoViewIfNeeded();await p.waitForFunction(()=>[...document.querySelectorAll(".registro button.fila canvas")].at(-1)?.width===360);
  const desplazamiento=Date.now()-tf;
  await p.locator(".registro button.fila").last().click();await p.waitForFunction(()=>document.querySelector(".registro canvas.grande")?.width===1440);
  const correcto=await p.locator(".registro .notas").innerText()==="Salida de prueba sin datos personales";
  await p.click(".registro header .atras");await p.waitForFunction(n=>document.querySelectorAll(".registro button.fila").length===n,paginado?Math.min(n,100):n);
  const tp=Date.now();await p.goto(base+"#/hoy");await p.waitForSelector("[data-testid=guardar-plan-diario]:enabled");const planMs=Date.now()-tp;await p.goto(base+"#/diario");await p.waitForFunction(n=>document.querySelectorAll(".registro button.fila").length===n,paginado?Math.min(n,100):n);
  const r={n,tamanos,cargaMs:carga,desplazamientoMs:desplazamiento,planMs,...inicial,heapMiB:Math.round(metricas.JSHeapUsedSize/1048576*10)/10,detalleCorrecto:correcto};resultados.push(r);console.log(JSON.stringify(r));ok(correcto,"Foto y notas correctas con "+n+" salidas");
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:1});
 }
 const informe=JSON.stringify({resultados,errores:p.errores},null,2);
 if(process.env.OLLADA_AUDIT_OUTPUT) fs.writeFileSync(process.env.OLLADA_AUDIT_OUTPUT,informe);
 ok(!p.errores.length,"Sin errores: "+p.errores.join("; "));
 await ctx.close();
}, {carpeta:path.resolve(process.argv[3] || path.resolve(__dirname,"../../dist"))});
