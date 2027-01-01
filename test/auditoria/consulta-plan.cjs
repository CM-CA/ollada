"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../e2e/ayudas.cjs");
ejecutar("auditoria-consulta-plan",async({b,base})=>{
 const {ctx,p}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false});
 const cdp=await ctx.newCDPSession(p);
 await p.addInitScript(()=>{
  window.medidas=[];
  const original=IDBObjectStore.prototype.openCursor;
  IDBObjectStore.prototype.openCursor=function(...args){
   const q=original.apply(this,args);
   if(this.name==="salidas"&&this.transaction.db.name==="ollada-diario"){
    const inicio=performance.now();let filas=0;
    q.addEventListener("success",()=>{if(q.result)filas++;else window.medidas.push({filas,ms:Math.round(performance.now()-inicio)});});
   }return q;
  };
 });
 await p.goto(base+"#/diario");await p.waitForSelector(".vacio");
 let anterior=0;
 for(const n of [100,500,1000,5000]){
  await p.evaluate(async({n,anterior})=>{
   const d=await new Promise((res,rej)=>{const a=indexedDB.open("ollada-diario");a.onsuccess=()=>res(a.result);a.onerror=()=>rej(a.error)});
   const t=d.transaction("salidas","readwrite"),s=t.objectStore("salidas");
   for(let i=anterior;i<n;i++)s.add({id:crypto.randomUUID(),creada:i,lugar:"Prueba "+i,fecha:"2025-01-01",escena:"luna",notas:"",equipo:"",objetivo:"",ajustes:"",foto:false,favorita:false,punto:{lat:42.2+i/100000,lon:-8.7}});
   await new Promise((r,j)=>{t.oncomplete=r;t.onabort=()=>j(t.error)});d.close();
  },{n,anterior});anterior=n;
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
  await p.evaluate(()=>{window.medidas=[];location.hash="#/hoy";});
  await p.waitForSelector("[data-testid=guardar-plan-diario]:enabled",{timeout:45000});
  await p.waitForFunction(()=>window.medidas.length>0,null,{timeout:45000});
  const m=await p.evaluate(()=>window.medidas.at(-1));console.log(JSON.stringify({n,...m}));
  ok(m.filas===n,"La consulta recorre "+n+" fichas");
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:1});
  await p.goto(base+"#/diario");await p.waitForFunction(n=>document.querySelectorAll(".registro button.fila").length===n,n,{timeout:45000});
 }
 await ctx.close();
});
