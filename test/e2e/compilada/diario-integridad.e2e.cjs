"use strict";
const fs = require("node:fs/promises");
const {createHash} = require("node:crypto");
const {performance} = require("node:perf_hooks");
const {nuevaPagina,ejecutar,ok,PERFIL,LUGAR}=require("../ayudas.cjs");

// Caso habitual de CI y escala ampliable para la auditoría manual. Nunca usa
// almacenamiento real del usuario. Identidad de todas las fotos por SHA-256.
const total=Number(process.env.OLLADA_INTEGRIDAD_TOTAL || 1201);
if(!Number.isSafeInteger(total)||total<201||total>5000) throw Error("Escala no válida");
const hash=b=>createHash("sha256").update(b).digest("hex");
function leerCopia(buffer){
  const n=buffer.readUInt32BE(0);
  const {salidas}=JSON.parse(buffer.subarray(4,4+n).toString("utf8"));
  let offset=4+n;
  const filas=salidas.map(s=>{
    const foto=s.bytes?hash(buffer.subarray(offset,offset+s.bytes)):null;
    offset+=s.bytes;
    return {s,foto};
  });
  if(offset!==buffer.length)throw Error("Longitud incorrecta");
  return filas;
}
ejecutar("diario-integridad",async({b,base})=>{
  const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,permisos:false,
    viewport:{width:360,height:800},serviceWorkers:"allow"});
  p.setDefaultTimeout(120000);
  await p.goto(base+"#/diario");await p.waitForSelector(".vacio");
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const referencia=await p.evaluate(async total=>{
    const abrir=()=>new Promise((r,j)=>{const a=indexedDB.open("ollada-diario",1);a.onsuccess=()=>r(a.result);a.onerror=()=>j(a.error)});
    const db=await abrir(), canvas=document.createElement("canvas");
    canvas.width=640;canvas.height=480;const c=canvas.getContext("2d");
    const crear=()=>new Promise(r=>canvas.toBlob(r,"image/jpeg",.85));
    const registros=[];
    for(let i=0;i<total;i++){
      const id="00000000-0000-4000-8000-"+String(i).padStart(12,"0");
      const conFoto=i%3!==0;
      const fecha=new Date(Date.UTC(2025,0,1+i%730)).toISOString().slice(0,10);
      let foto=null,huella=null;
      if(conFoto){
        const g=c.createLinearGradient(0,0,640,480);
        g.addColorStop(0,"#"+((i*2654435761)>>>8).toString(16).padStart(6,"0"));g.addColorStop(1,"#112233");
        c.fillStyle=g;c.fillRect(0,0,640,480);
        c.fillStyle="white";c.font="48px sans-serif";c.fillText(String(i),30,90);
        foto=await crear();
        huella=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await foto.arrayBuffer())),x=>x.toString(16).padStart(2,"0")).join("");
      }
      const s={id,creada:i,lugar:"Salida "+i,fecha,hora:"21:30",escena:["luna","amanecer","atardecer"][i%3],
        equipo:"Canon",objetivo:"55–250 mm",ajustes:"55 mm · f/8",notas:"Nota "+i+" · "+"á".repeat(2500),
        favorita:i%10===0,foto:conFoto,plan:null,dispositivo:i%2?"camara":"movil"};
      registros.push({s,foto,huella});
    }
    const tx=db.transaction(["salidas","fotos"],"readwrite");
    for(const {s,foto} of registros){
      tx.objectStore("salidas").add({...s,revision:crypto.randomUUID(),...(foto?{miniatura:foto}:{})});
      if(foto)tx.objectStore("fotos").add(foto,s.id);
    }
    await new Promise((r,j)=>{tx.oncomplete=r;tx.onabort=()=>j(tx.error)});db.close();
    return registros.map(({s,huella})=>({s,foto:huella}));
  },total);
  const fotos=referencia.filter(x=>x.foto).length;
  await ctx.setOffline(true);
  const filas=p.locator(".registro button.fila"), selector=p.locator(".inicio-lista select");
  let t=performance.now();
  await p.reload();await p.waitForFunction(()=>document.querySelectorAll(".registro button.fila").length===100);
  const carga=Math.round(performance.now()-t);
  const ultima=Math.ceil(total/100);
  t=performance.now();
  await selector.selectOption(String(ultima));
  await p.waitForFunction(({n,ultima})=>document.querySelectorAll(".registro button.fila").length===n && document.querySelector(".inicio-lista select")?.value===String(ultima),{n:total-(ultima-1)*100,ultima});
  const cambioPagina=Math.round(performance.now()-t);
  await p.click(".filtro");
  await p.waitForFunction(n=>document.querySelectorAll(".registro button.fila").length===n,Math.min(100,Math.ceil(total/10)));
  await p.click(".filtro");
  await p.waitForFunction(()=>document.querySelectorAll(".registro button.fila").length===100);
  await p.click(".copia summary");
  const exportar=async()=>{
    const [d]=await Promise.all([p.waitForEvent("download"),p.click(".exportar")]);
    await p.getByText(/Copia preparada/).waitFor();
    const ruta=await d.path();return {ruta,buffer:await fs.readFile(ruta)};
  };
  t=performance.now();const original=await exportar();const exportacion=Math.round(performance.now()-t);
  const contenido=leerCopia(original.buffer);
  const normalizar=({s,foto})=>({s:Object.fromEntries(Object.entries(s).filter(([k])=>k!=="bytes").sort(([a],[b])=>a.localeCompare(b))),foto});
  const iguales=(a,b)=>a.length===b.length&&a.every((x,i)=>JSON.stringify(normalizar(x))===JSON.stringify(normalizar(b[i])));
  ok(iguales(contenido,referencia),"Copia íntegra: "+total+" fichas, "+fotos+" fotos (SHA-256 individual) y todas las notas y favoritos");
  const cuenta=()=>p.evaluate(async()=>{
    const db=await new Promise((r,j)=>{const a=indexedDB.open("ollada-diario",1);a.onsuccess=()=>r(a.result);a.onerror=()=>j(a.error)});
    const tx=db.transaction(["salidas","fotos"]),s=tx.objectStore("salidas").getAllKeys(),f=tx.objectStore("fotos").getAllKeys();
    await new Promise((r,j)=>{tx.oncomplete=r;tx.onabort=()=>j(tx.error)});db.close();
    return {s:s.result,f:f.result};
  });
  // Simular recuperación conservando una ficha preexistente, con una nota local
  // que una restauración no puede sobreescribir.
  await p.evaluate(async id=>{
    const db=await new Promise((r,j)=>{const a=indexedDB.open("ollada-diario",1);a.onsuccess=()=>r(a.result);a.onerror=()=>j(a.error)});
    const tx=db.transaction(["salidas","fotos"],"readwrite"),s=tx.objectStore("salidas");
    const leer=s.get(id);leer.onsuccess=()=>{s.clear();s.add({...leer.result,notas:"Nota local que debe sobrevivir"});};
    tx.objectStore("fotos").clear();
    await new Promise((r,j)=>{tx.oncomplete=r;tx.onabort=()=>j(tx.error)});db.close();
  },referencia[0].s.id);
  await p.reload();await filas.first().waitFor();await p.click(".copia summary");
  const elegir=()=>p.locator(".copia [type=file]").setInputFiles(original.ruta);
  await elegir();await p.waitForSelector(".confirmar-copia");
  ok((await cuenta()).s.length===1,"Revisar la copia no altera la ficha existente");
  // Forzar aborto tras la penúltima foto; comprueba que incluso el trabajo
  // acumulado en una transacción larga no deja registros parciales.
  await p.evaluate(fotos=>{
    const real=IDBObjectStore.prototype.add;window.addOriginal=real;let n=0;
    IDBObjectStore.prototype.add=function(...args){
      const req=real.apply(this,args);
      if(this.name==="fotos"&&this.transaction.db.name==="ollada-diario"&&++n===fotos-1){
        const tx=this.transaction;req.addEventListener("success",()=>tx.abort(),{once:true});
      }
      return req;
    };
  },fotos);
  await p.click(".confirmar-copia");await p.getByText(/No se pudo completar la restauración/).waitFor();
  let ids=await cuenta();
  ok(ids.s.length===1&&ids.s[0]===referencia[0].s.id&&ids.f.length===0,"Aborto tardío: no deja salidas parciales ni fotos huérfanas");
  await p.evaluate(()=>{IDBObjectStore.prototype.add=window.addOriginal});
  t=performance.now();
  await elegir();await p.waitForSelector(".confirmar-copia");
  const revision=Math.round(performance.now()-t);t=performance.now();
  await p.click(".confirmar-copia");await p.getByText(/Copia restaurada/).waitFor();
  const restauracion=Math.round(performance.now()-t);
  ids=await cuenta();
  ok(ids.s.join()===referencia.map(x=>x.s.id).join()&&ids.f.join()===referencia.filter(x=>x.foto).map(x=>x.s.id).join(),"Todas las claves restauradas, sin huérfanas");
  const recuperada=leerCopia((await exportar()).buffer);
  referencia[0].s.notas="Nota local que debe sobrevivir";
  ok(iguales(recuperada,referencia),"Reexportación idéntica en todos los campos y hashes, conserva la edición local");
  await elegir();await p.getByText(/Ya tienes todas/).waitFor();
  ok((await cuenta()).s.length===total,"Una segunda restauración no duplica salidas");
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Sin desbordamiento en 360 px");
  ok(!p.errores.length,"Sin errores del navegador: "+p.errores.join("; "));
  console.log(JSON.stringify({total,fotos,bytes:original.buffer.length,cargaMs:carga,cambioPaginaMs:cambioPagina,exportacionMs:exportacion,revisionMs:revision,restauracionMs:restauracion}));
  await ctx.close();
});
