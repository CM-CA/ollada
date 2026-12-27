"use strict";
const fs = require("node:fs/promises");
const { nuevaPagina, ejecutar, ok, PERFIL, LUGAR } = require("../ayudas.cjs");

ejecutar("copia-ajustes",async({b,base})=>{
  const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL});
  p.setDefaultTimeout(9000);
  await p.goto(base+"#/diario");
  await p.waitForSelector(".vacio");
  await p.evaluate(l=>{
    localStorage.setItem("ollada:lugares",JSON.stringify([l,l]));
    localStorage.setItem("ollada:detalle",JSON.stringify({canon:{modelo:"EOS 600D"}}));
  },LUGAR);
  await p.click(".copia summary");
  ok(await p.isDisabled(".exportar"),"Sin salidas, el usuario decide si exportar otros datos");
  for(const casilla of await p.locator(".copia [type=checkbox]").all()) await casilla.check();
  const [descarga]=await Promise.all([p.waitForEvent("download"),p.click(".exportar")]);
  const buffer=await fs.readFile(await descarga.path());
  const indice=JSON.parse(buffer.subarray(4).toString());
  ok(indice.lugares.length===1 && !indice.lugares[0].origen && indice.equipo.detalle.modelo==="EOS 600D","Exporta favoritos únicos sin origen y el detalle del equipo");
  await p.evaluate(()=>{
    for(const clave of ["luz-y-foto:perfil","ollada:detalle","ollada:lugares"])localStorage.removeItem(clave);
  });
  const revisar=()=>p.locator(".copia [type=file]").setInputFiles({name:"datos.ollada",mimeType:"application/octet-stream",buffer});
  await revisar();
  await p.waitForSelector(".confirmar-copia");
  ok((await p.innerText(".revision")).includes("EOS 600D"),"La revisión incluye el perfil entrante");
  await p.click(".revision button:first-child");
  ok(!await p.evaluate(()=>localStorage.getItem("ollada:lugares")),"Cancelar no modifica los favoritos");
  await revisar();
  await p.click(".confirmar-copia");
  await p.getByText(/Copia restaurada/).waitFor();
  ok(await p.evaluate(()=>JSON.parse(localStorage.getItem("ollada:detalle")).canon.modelo==="EOS 600D"),"Restaura el modelo");
  await p.evaluate(()=>{
    const perfil=JSON.parse(localStorage.getItem("luz-y-foto:perfil"));
    localStorage.setItem("luz-y-foto:perfil",JSON.stringify({...perfil,marca:"nikon"}));
  });
  await revisar();
  await p.getByText(/Ya tienes todas/).waitFor();
  ok(await p.evaluate(()=>JSON.parse(localStorage.getItem("ollada:lugares")).length===1 &&
    JSON.parse(localStorage.getItem("luz-y-foto:perfil")).marca==="nikon"),"No duplica lugares ni sustituye un perfil configurado");
  ok(!p.errores.length,"Sin errores al recuperar la copia");
  await ctx.close();
});
