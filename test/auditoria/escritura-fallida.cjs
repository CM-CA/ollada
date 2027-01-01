// Inyección de fallo de transacción; no equivale a agotar la cuota física.
"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../e2e/ayudas.cjs");
ejecutar("auditoria-escritura-fallida",async({b,base})=>{
 const {ctx,p}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false});
 await p.goto(base+"#/hoy");await p.getByTestId("guardar-plan-diario").click();await p.click(".completar");
 await p.fill("dialog textarea","Guardado antes de agotar cuota");await p.click("dialog [type=submit]");await p.waitForSelector("dialog[open]",{state:"detached"});
 await p.click(".completar");
 const jpeg=await p.evaluate(()=>{let c=document.createElement("canvas");c.width=1440;c.height=960;let x=c.getContext("2d");x.fillStyle="#aabbcc";x.fillRect(0,0,c.width,c.height);return c.toDataURL("image/jpeg").split(",")[1];});
 await p.evaluate(()=>{
   const real=IDBObjectStore.prototype.put; window.ponerOriginal=real;
   IDBObjectStore.prototype.put=function(...args){
     const peticion=real.apply(this,args);
     if(this.transaction.db.name==="ollada-diario"&&this.name==="salidas"){
       const tx=this.transaction;peticion.addEventListener("success",()=>tx.abort(),{once:true});
     }
     return peticion;
   };
 });
 await p.fill("dialog textarea","Cambio que no debe sustituir al original");
 await p.locator('dialog input[accept="image/*"]').setInputFiles({name:"foto.jpg",mimeType:"image/jpeg",buffer:Buffer.from(jpeg,"base64")});
 await p.waitForSelector("dialog canvas");
 await p.click("dialog [type=submit]");
 await p.getByText("No se pudo guardar. Comprueba el espacio disponible.",{exact:true}).waitFor({timeout:5000});
 ok(await p.isVisible("dialog[open]"),"La app avisa y mantiene el editor abierto al fallar una transacción de escritura");
 const db=await p.evaluate(async()=>{
  const d=await new Promise((res,rej)=>{const a=indexedDB.open("ollada-diario");a.onsuccess=()=>res(a.result);a.onerror=()=>rej(a.error)});
  const t=d.transaction(["salidas","fotos"],"readonly"),a=t.objectStore("salidas").getAll(),f=t.objectStore("fotos").count();
  await new Promise((r,j)=>{t.oncomplete=r;t.onabort=()=>j(t.error)});d.close();
  return {salidas:a.result.length,notas:a.result[0]?.notas,fotos:f.result};
 });
 ok(db.salidas===1&&db.notas==="Guardado antes de agotar cuota"&&db.fotos===0,"La salida anterior queda intacta y no hay fotos huérfanas");
 await p.evaluate(()=>{IDBObjectStore.prototype.put=window.ponerOriginal;});
 await p.click("dialog [type=submit]");await p.waitForSelector("dialog[open]",{state:"detached"});
 ok(await p.innerText(".guardar-plan .notas")==="Cambio que no debe sustituir al original","Tras retirar la inyección de fallo se guarda sin repetir la salida");
 await ctx.close();
});
