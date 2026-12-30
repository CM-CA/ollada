"use strict";
const exposicion = async p => (await Promise.all(["focal","apertura","tiempo","iso"].map(k=>p.inputValue("dialog [name="+k+"]")))).join("|");
const fs = require("node:fs/promises");
const { nuevaPagina, ejecutar, ok, PERFIL, LUGAR } = require("../ayudas.cjs");

// Segmento APP1 de prueba con fecha, Canon EOS 600D, EF-S 18-55, 35 mm, f/8, 1/125 s e ISO 200.
async function fotoExif(p) {
  const segmento = Buffer.from("/+EA2EV4aWYAAE1NACoAAAAIAAMBDwACAAAABgAAADIBEAACAAAADwAAADiHaQAEAAAAAQAAAEgAAAAAQ2Fub24AQ2Fub24gRU9TIDYwMEQAAAAGgpoABQAAAAEAAACWgp0ABQAAAAEAAACeiCcAAwAAAAEAyAAAkAMAAgAAABQAAACmkgoABQAAAAEAAAC6pDQAAgAAAA0AAADCAAAAAAAAAAEAAAB9AAAACAAAAAEyMDI2OjExOjE5IDE4OjA4OjU5AAAAACMAAAABRUYtUyAxOC01NW1tAAA=", "base64");
  const base64 = await p.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    return canvas.toDataURL("image/jpeg").split(",")[1];
  });
  const jpeg = Buffer.from(base64, "base64");
  return {name:"toma.jpg", mimeType:"image/jpeg", buffer:Buffer.concat([jpeg.subarray(0,2),segmento,jpeg.subarray(2)])};
}

ejecutar("diario", async ({ b, base }) => {
  const { ctx, p } = await nuevaPagina(b, {
    lugar: LUGAR, perfil: PERFIL, permisos: false, viewport: { width: 360, height: 800 }, serviceWorkers: "allow"
  });
  p.setDefaultTimeout(9000);
  await p.goto(base);
  await p.waitForSelector(".veredicto");
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.click(".marca .diario");
  await p.click(".registro .principal");
  await p.waitForSelector("dialog[open]");
  ok(await p.inputValue("[name=lugar]") === LUGAR.nombre, "Conserva el lugar planificado");
  ok(await p.inputValue("[name=fecha]") === "2026-11-19", "Conserva el día de la previsión");
  ok(!await p.locator("dialog [name=equipo],dialog [name=objetivo]").count(), "El editor no pide modelo ni objetivo");
  ok(await exposicion(p) === "|||", "Las sugerencias no se dan por utilizadas");
  await p.click(".prevista summary");
  const plan = await p.innerText("dialog .prevision");
  await p.click(".datos-toma summary");
  ok(plan.includes("Canon") && plan.includes("Nubes") && plan.includes("18:"), "Incluye tiempo y hora del evento");
  await ctx.setOffline(true);
  await p.fill("dialog [name=iso]", "640");
  const selector = p.locator('dialog[open] input[accept="image/*"]');
  const [elegir] = await Promise.all([p.waitForEvent("filechooser"), selector.click()]);
  const jpeg = await fotoExif(p);
  await elegir.setFiles({...jpeg, name:"sin-tipo", mimeType:"application/octet-stream"});
  await p.waitForSelector("dialog canvas");
  ok(await p.inputValue("[name=hora]") === "18:08", "Lee la hora sin conexión");
  ok(await exposicion(p) === "35|8|1/125|640", "Completa los ajustes sin sustituir el ISO manual");

  await p.getByText("Usar los datos de la foto").click();
  ok(await exposicion(p) === "35|8|1/125|200", "Permite aplicar los datos de la foto");
  await p.click("dialog .estrella");
  await p.fill("[name=notas]", "Se abrieron las nubes");
  await p.click("dialog [type=submit]");
  await p.waitForSelector(".registro .borrar");
  const equipo = await p.innerText(".registro .resumen-toma");
  ok(equipo.includes("Canon EOS 600D") && equipo.includes("EF-S 18-55mm"), "Conserva modelo y objetivo de la foto sin conexión");
  await p.reload();
  await p.waitForSelector(".fila");
  ok(await p.isVisible(".fila .marcada"), "Conserva la favorita sin conexión");
  await p.click(".filtro");
  await p.click(".copia summary");
  const descarga = p.waitForEvent("download");
  await p.click(".exportar");
  const fichero = await descarga;
  const copia = await fs.readFile(await fichero.path());
  ok(fichero.suggestedFilename().endsWith(".ollada") && copia.length > 1000, "Copia con foto");
  const indice = JSON.parse(copia.subarray(4,4+copia.readUInt32BE(0)).toString("utf8"));
  const planGuardado = indice.salidas[0].plan;
  ok(planGuardado.equipo.includes("Canon") && planGuardado.objetivo && indice.salidas[0].dispositivo === "camara" && indice.salidas[0].fechaToma === "2026-11-19", "La copia distingue el equipo del plan y la toma real");
  ok(planGuardado?.punto?.lat === LUGAR.lat && planGuardado?.punto?.lon === LUGAR.lon &&
     planGuardado?.zona === "Europe/Madrid" && planGuardado?.instante === Date.parse("2026-11-19T17:10:00Z"),
    "La copia conserva el punto, la zona y el instante del plan independientemente de la hora EXIF");
  const restaurar = buffer => p.locator(".copia input[type=file]").setInputFiles({name:"copia.ollada",mimeType:"application/octet-stream",buffer});
  await p.click(".fila");
  await p.waitForFunction(() => document.querySelector(".registro canvas")?.width > 300);
  ok(await p.innerText(".notas") === "Se abrieron las nubes" && await p.innerText(".prevision") === plan,
    "Conserva la foto, las notas y el pronóstico original al recargar");
  ok(!(await p.innerText(".registro")).includes("¿Acertó"), "No pide valorar la previsión");
  await p.click("header .estrella");
  await p.waitForSelector('header .estrella[aria-pressed=false]');
  await p.click(".registro header .atras");
  ok(await p.locator(".fila").count() === 0, "El filtro oculta las que no son favoritas");
  await p.click(".filtro");
  await p.click(".fila");
  await p.click("header .editar");
  await p.click(".ayuda-foto summary");
  ok(await p.getAttribute(".ayuda-foto a", "href") === "/ollada/#/diario", "La alternativa abre el diario en la ruta publicada");
  await p.locator(".ayuda-foto input").setInputFiles({name:"roto.jpg", mimeType:"image/jpeg", buffer:Buffer.from("x")});
  await p.waitForSelector(".foto-diario [role=alert]");
  ok(await p.isVisible("dialog[open] canvas"), "Un archivo incorrecto conserva la imagen anterior");
  await p.getByRole("button", {name:"Quitar foto"}).click();
  ok(!await p.isVisible("dialog[open] canvas"), "Se puede quitar la foto del borrador");
  await p.click("dialog .atras");
  ok(await p.isVisible(".registro canvas"), "Cancelar conserva la foto original");
  await p.click("header .editar");
  await p.click("dialog .resumen");
  await p.fill("[name=fecha]", "2026-11-20");
  ok(await p.isVisible("dialog[open] [role=status]") && !await p.isVisible("dialog .prevision"), "Otro día desvincula la previsión");
  await p.fill("[name=fecha]", "2026-11-19");
  await p.fill("[name=notas]", "Volver al amanecer");
  await p.click("dialog [type=submit]");
  await p.waitForSelector("dialog[open]", { state: "detached" });
  ok(await p.innerText(".notas") === "Volver al amanecer", "Edita sin duplicar la salida");
  await p.click(".registro .borrar");
  await p.click(".confirmar-borrado button:first-child");
  ok(await p.isVisible(".registro canvas"), "Cancelar el borrado conserva la foto");
  await p.click(".registro .borrar");
  await p.click(".confirmar-borrado .eliminar");
  await p.waitForSelector(".vacio");
  await p.click(".copia summary");
  await restaurar(copia.subarray(0,copia.length-10));
  await p.getByText(/No se pudo restaurar/).waitFor();
  ok(await p.isVisible(".vacio"), "Una copia truncada no deja entradas incompletas");
  await restaurar(copia);
  await p.waitForSelector(".confirmar-copia");
  ok(await p.isVisible(".vacio"), "La vista previa de la copia antigua no escribe nada");
  await p.click(".confirmar-copia");
  await p.waitForSelector(".fila .marcada");
  await restaurar(copia);
  await p.getByText(/Ya tienes todas/).waitFor();
  ok(await p.locator(".fila").count() === 1, "Restaurar dos veces no crea duplicados");
  await p.click(".fila");
  await p.waitForFunction(() => document.querySelector(".registro canvas")?.width === 480);
  ok(await p.innerText(".notas") === "Se abrieron las nubes" && await p.innerText(".prevision") === plan,
    "Recupera el contenido de la copia sin conexión");
  ok(!p.errores.length, "Sin errores de navegador: " + p.errores.join(", "));
  await ctx.close();

  const { p: planificar, ctx: tercero } = await nuevaPagina(b, {
    lugar: LUGAR, perfil: PERFIL, permisos: false, viewport: { width: 360, height: 800 }
  });
  planificar.setDefaultTimeout(9000);
  await planificar.goto(base + "#/hoy");
  await planificar.waitForSelector(".veredicto");
  await planificar.getByTestId("guardar-plan-diario").click();
  await planificar.waitForSelector(".guardar-plan .completar");
  ok(planificar.url().endsWith("#/hoy") && await planificar.isVisible(".guardar-plan .agenda .ruta"), "Guarda y ofrece la ruta sin salir de Planificar");
  await planificar.click(".marca .diario");
  await planificar.waitForSelector(".registro .fila");
  ok((await planificar.innerText(".fila")).includes("Planificada"), "Guarda la previsión desde Planificar sin necesitar foto");
  await planificar.click(".fila");
  await planificar.click(".punto-plan summary");
  const punto = await planificar.innerText(".punto-plan");
  ok(punto.includes("42.232800, -8.722600") && punto.includes("Europe/Madrid") &&
    await planificar.getAttribute(".punto-plan time","datetime") === "2026-11-19T17:10:00.000Z",
    "El detalle conserva la hora y el punto elegidos desde Planificar");
  const ruta=new URL(await planificar.getAttribute(".agenda .ruta","href"));
  ok(ruta.searchParams.get("destination")==="42.2328,-8.7226" && !ruta.searchParams.has("origin"),"Maps usa solo el destino del plan");
  await planificar.click(".calendar summary");
  const calendario=async()=>new URL(await planificar.getAttribute(".calendar .crear","href")).searchParams;
  const evento=await calendario();
  ok(evento.get("dates")==="20261119T164000Z/20261119T174000Z" && !evento.get("location").includes("42.2328"),"Calendar propone llegar media hora antes sin compartir las coordenadas");
  await planificar.locator(".calendar input[type=checkbox]").first().check();
  ok((await calendario()).get("location")==="42.2328,-8.7226","Comparte coordenadas solo al marcarlas");
  const [agenda]=await Promise.all([planificar.waitForEvent("download"),planificar.click(".calendar button")]);
  const ics=await fs.readFile(await agenda.path(),"utf8");
  ok(ics.includes("TRIGGER:-PT60M") && ics.includes("TRIGGER:-PT30M"),"El archivo contiene dos recordatorios");
  await planificar.click("header .editar");
  await planificar.click(".ayuda-foto summary");
  const [alternativo] = await Promise.all([planificar.waitForEvent("filechooser"), planificar.click(".ayuda-foto input")]);
  await alternativo.setFiles(jpeg);
  await planificar.waitForSelector("dialog[open] canvas");
  await planificar.click("dialog[open] [type=submit]");
  await planificar.getByText(/Realizada/).waitFor();
  await planificar.reload();
  await planificar.waitForSelector(".fila canvas");
  ok(await planificar.locator(".fila").count() === 1 && (await planificar.innerText(".fila")).includes("Realizada"),
     "La foto completa la salida sin duplicarla");
  await planificar.click(".fila");
  await planificar.waitForFunction(() => document.querySelector(".registro canvas")?.width === 480);
  ok(await planificar.isVisible(".prevision") && !planificar.errores.length, "Conserva la foto y la previsión al reabrir");
  await tercero.close();

  const { p: en, ctx: otro } = await nuevaPagina(b, { locale: "en-US", zona:"America/New_York", permisos: false, viewport: { width: 320, height: 700 } });
  en.setDefaultTimeout(7500);
  await en.goto(base + "#/diario");
  await en.click(".registro .principal");
  await en.fill("[name=lugar]", "Bouzas");
  ok((await en.innerText("dialog[open]")).includes("No linked forecast"), "Permite anotar sin planificar en inglés");
  ok(await en.$eval("dialog[open]", d => d.scrollWidth <= d.clientWidth), "El formulario cabe en 320 px");
  await en.click("dialog [type=submit]");
  await en.waitForSelector(".registro .borrar");
  ok(await en.innerText("h1") === "Bouzas" && !en.errores.length, "Guarda sin ubicación previa, equipo ni foto");
  await en.click("header .estrella");
  await en.waitForSelector('header .estrella[aria-pressed=true]');
  await en.click(".registro header .atras");
  await en.click(".copia summary");
  await en.locator(".copia input[type=file]").setInputFiles({name:"copia.ollada",mimeType:"application/octet-stream",buffer:copia});
  await en.click(".confirmar-copia");
  await en.getByText(/Outings added/).waitFor();
  ok(await en.locator(".fila .marcada").count() === 2, "En otro navegador conserva las favoritas con y sin foto");
  await en.getByText("Vigo, Galicia").click();
  await en.waitForFunction(() => document.querySelector(".registro canvas")?.width === 480);
  ok((await en.innerText(".registro")).includes("EF-S 18-55mm") && !en.errores.length, "Recupera foto y objetivo en el segundo navegador");
  await en.click(".punto-plan summary");
  ok((await en.innerText(".punto-plan")).includes("Europe/Madrid") &&
    (await en.innerText(".punto-plan time")).includes("6:10") &&
    await en.getAttribute(".punto-plan time","datetime") === "2026-11-19T17:10:00.000Z",
    "Al restaurar desde Nueva York sigue mostrando la hora de Vigo");
  await otro.close();
});
