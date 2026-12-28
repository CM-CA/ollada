"use strict";
const {nuevaPagina,ejecutar,PERFIL,LUGAR,ok}=require("../ayudas.cjs");

// Archivo de prueba con etiquetas EXIF de un móvil, sin GPS.
async function imagen(p,conDatos) {
  const cuerpo=Buffer.from(await p.evaluate(()=>document.createElement("canvas").toDataURL("image/jpeg").split(",")[1]),"base64");
  const segmento=Buffer.from("/+EA2EV4aWYAAE1NACoAAAAIAAMBDwACAAAABgAAADIBEAACAAAADwAAADiHaQAEAAAAAQAAAEgAAAAAQ2Fub24AQ2Fub24gRU9TIDYwMEQAAAAGgpoABQAAAAEAAACWgp0ABQAAAAEAAACeiCcAAwAAAAEAyAAAkAMAAgAAABQAAACmkgoABQAAAAEAAAC6pDQAAgAAAA0AAADCAAAAAAAAAAEAAAB9AAAACAAAAAEyMDI2OjExOjE5IDE4OjA4OjU5AAAAACMAAAABRUYtUyAxOC01NW1tAAA=","base64");
  segmento.write("Apple",segmento.indexOf("Canon"));
  segmento.write("iPhone 14 Pro\0",segmento.indexOf("Canon EOS"));
  segmento.write("Main Camera\0",segmento.indexOf("EF-S"));
  segmento.writeUInt32BE(18,10+158);
  segmento.writeUInt32BE(10,10+162);
  segmento.writeUInt32BE(7,10+186);
  return {name:"imagen.jpg", mimeType:"image/jpeg",buffer:conDatos?Buffer.concat([cuerpo.subarray(0,2),segmento,cuerpo.subarray(2)]):cuerpo};
}
ejecutar("salida-movil",async({b,base})=>{
  const perfil={...PERFIL,equipo:"movil",marca:"desconocida",objetivos:[]};
  const lugar={...LUGAR,nombre:"42.23, -8.72",lat:42.2328123};
  const {p,ctx}=await nuevaPagina(b,{lugar,perfil,permisos:false,viewport:{width:320,height:710}});
  p.setDefaultTimeout(7500);
  let consulta;
  await p.route("**/nominatim.openstreetmap.org/**",r=>{
    consulta=new URL(r.request().url()).searchParams;
    return r.fulfill({json:{address:{road:"Rúa de Venezuela",city:"Vigo",house_number:"23"}},headers:{"access-control-allow-origin":"*"}});
  });
  await p.goto(base+"#/hoy");
  const campo=".guardar-plan input[name=lugar]";
  await p.waitForSelector(campo);
  ok(!consulta && !await p.inputValue(campo),"Un pin no usa las coordenadas como nombre ni busca la calle sin permiso");
  await p.getByText("Buscar calle",{exact:true}).click();
  await p.waitForFunction(()=>document.querySelector(".guardar-plan input").value==="Rúa de Venezuela, Vigo");
  ok(consulta.get("lat")==="42.2328" && consulta.get("zoom")==="17","Consulta el punto redondeado y omite el portal");
  await p.getByTestId("guardar-plan-diario").click();
  await p.click(".completar");
  ok(await p.inputValue("dialog [name=equipo]")==="Móvil" && !await p.locator("dialog [name=objetivo]").count(),"No mezcla los ejemplos de réflex con el móvil");
  await p.click("dialog .resumen");
  await p.fill("dialog [name=lugar]","Mirador de prueba");
  await p.click("dialog .resumen");
  await p.fill("dialog [name=notas]","Última luz");
  const foto=p.locator('dialog input[accept="image/*"]');
  await foto.setInputFiles(await imagen(p,true));
  await p.waitForSelector(".exif");
  const ajustes="7 mm · f/1.8 · 1/125 s · ISO 200";
  ok(await p.inputValue("dialog [name=ajustes]")===ajustes && await p.inputValue("dialog [name=equipo]")==="Apple iPhone 14 Pro","La imagen completa modelo, apertura, focal, velocidad e ISO");
  await foto.setInputFiles(await imagen(p,false));
  await p.getByText(/No se pudieron leer/).waitFor();
  ok(!await p.inputValue("dialog [name=ajustes]"),"Una copia sin etiquetas no hereda los ajustes de otra toma");
  await foto.setInputFiles(await imagen(p,true));
  await p.waitForSelector(".exif");
  ok(await p.$eval("dialog[open]",d=>d.scrollWidth<=d.clientWidth),"Edición sin desplazamiento lateral a 320 px");
  await p.click("dialog [type=submit]");
  await p.getByText(/Realizada/).waitFor();
  ok(p.url().endsWith("#/hoy") && (await p.innerText(".guardar-plan")).includes(ajustes),"La salida terminada se ve en Planificar");
  await p.click(".marca .diario");
  await p.click(".registro .fila");
  const ruta=new URL(await p.getAttribute(".agenda .ruta","href"));
  ok(await p.innerText("h1")==="Mirador de prueba" && await p.isVisible(".prevision") &&
    ruta.searchParams.get("destination")==="42.2328123,-8.7226","Renombrar conserva las coordenadas exactas, la ruta y la previsión");
  await p.click("header .editar");
  await foto.setInputFiles(await imagen(p,false));
  await p.getByText(/No se pudieron leer/).waitFor();
  ok(!await p.inputValue("dialog [name=ajustes]") && !await p.inputValue("dialog [name=equipo]"),"Tampoco se arrastran ajustes de una foto previamente guardada");
  await p.click("dialog .atras");
  ok((await p.innerText(".registro")).includes(ajustes),"Cancelar conserva la toma original");
  ok(!p.errores.length,"Sin errores de navegador "+p.errores.join(", "));
  await ctx.close();
});
