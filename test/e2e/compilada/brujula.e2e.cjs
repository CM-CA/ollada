// Sensores simulados. La única brújula interactiva pertenece al mapa lunar.
"use strict";
const { LUGAR, PERFIL, nuevaPagina, ok, ejecutar } = require("../ayudas.cjs");

// ---- El sensor simulado ----
// Cuenta las escuchas de los eventos de orientación (para ver que no queda ninguna colgada) y deja elegir qué contesta el permiso del iPhone.
const SENSOR = () => {
  const lista = [];
  const es = (t) => t === "deviceorientation" || t === "deviceorientationabsolute";
  const alta = EventTarget.prototype.addEventListener, baja = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (t, f, ...r) { if (this === window && es(t) && !lista.some((x) => x[0] === t && x[1] === f)) lista.push([t, f]); return alta.call(this, t, f, ...r); };
  EventTarget.prototype.removeEventListener = function (t, f, ...r) { if (this === window && es(t)) { const i = lista.findIndex((x) => x[0] === t && x[1] === f); if (i >= 0) lista.splice(i, 1); } return baja.call(this, t, f, ...r); };
  window.__escuchas = () => lista.length;
  // Safari del iPhone: pide permiso con un toque y no tiene el rumbo absoluto. Chrome de Android: según la versión, no pide permiso
  // (sin la función) o lo pide y lo concede (`chrome: true`). El Chromium de las pruebas trae la función y contesta "denied": se sustituye.
  const pide = async () => { if (window.__permiso === "error") throw new Error("no"); return window.__permiso || "granted"; };
  if (window.__iphone) { DeviceOrientationEvent.requestPermission = pide; try { delete window.ondeviceorientationabsolute; delete Window.prototype.ondeviceorientationabsolute; } catch (e) {} }
  else if (window.__chrome) DeviceOrientationEvent.requestPermission = pide;
  else delete DeviceOrientationEvent.requestPermission;
};
const conSensor = async (p, { iphone = false, chrome = false, permiso = "granted" } = {}) => {
  await p.addInitScript(({ iphone, chrome, permiso }) => { window.__iphone = iphone; window.__chrome = chrome; window.__permiso = permiso; }, { iphone, chrome, permiso });
  await p.addInitScript(SENSOR);
};
// Una lectura: Android (rumbo de la cámara trasera con el móvil de pie: alpha = 360 − rumbo) o iPhone (webkitCompassHeading)
const android = (p, rumbo) => p.evaluate((r) => { const e = new Event("deviceorientationabsolute"); Object.assign(e, { absolute: true, alpha: (360 - r) % 360, beta: 90, gamma: 0 }); window.dispatchEvent(e); }, rumbo);
const iphone = (p, rumbo) => p.evaluate((r) => { const e = new Event("deviceorientation"); Object.assign(e, { webkitCompassHeading: r, alpha: 0, beta: 90, gamma: 0 }); window.dispatchEvent(e); }, rumbo);
const vacia = (p, tipo = "deviceorientationabsolute") => p.evaluate((t) => { const e = new Event(t); Object.assign(e, { absolute: true, alpha: null, beta: null, gamma: null }); window.dispatchEvent(e); }, tipo);
const escuchas = (p) => p.evaluate(() => window.__escuchas());
ejecutar("brujula",async({b,base})=>{
  for(const ancho of [320,390,768]){
    const {p,ctx}=await nuevaPagina(b,{lugar:LUGAR,perfil:PERFIL,viewport:{width:ancho,height:850}});
    p.setDefaultTimeout(6000);
    const ios=ancho===320;
    await conSensor(p,{iphone:ios,chrome:ancho===768});
    const lectura=ios?iphone:android;
    await p.route("**/tile.openstreetmap.org/**",r=>r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'}));
    await p.goto(base+"#/hoy");
    await p.waitForSelector(".veredicto");
    ok(await p.isVisible(".direccion-sol") && !await p.isVisible("#brujulaMovil"),"El Sol conserva el rumbo en texto");
    await p.click("#tab-luna");
    await p.waitForSelector(".hora-foto");
    const hora=(await p.innerText(".hora-foto strong")).slice(0,5);
    const az=Number((await p.locator(".sale dd").first().innerText()).match(/(\d+)°/)[1]);
    ok(!await p.isVisible("#brujulaMovil") && !await escuchas(p),"Planificar sin sensor");
    await p.click(".ir-luna");
    await p.waitForSelector(".guia");
    const seleccion=".horas button[aria-pressed=true]";
    ok((await p.innerText(seleccion)).startsWith(hora) && (await p.innerText(".guia output")).includes(az+"°"),"Mapa recupera hora y dirección");
    ok(!await escuchas(p),"El mapa espera un toque");
    await p.click("#brujulaMovil");
    await vacia(p,ios?"deviceorientation":"deviceorientationabsolute");
    ok(!await p.isVisible(".guia.activa") && await escuchas(p)===1,"Ignora lectura vacía");
    await lectura(p,(az+348)%360);
    await p.waitForSelector(".guia.activa");
    ok((await p.innerText(".giro")).includes("12° a la derecha"),"Indicación derecha");
    await lectura(p,az+12);
    ok((await p.innerText(".giro")).includes("12° a la izquierda"),"Indicación izquierda");
    await lectura(p,az);
    await lectura(p,az+0.9);
    ok(await p.isVisible(".giro.alineada") && (await p.innerText(".guia b"))===az+"°","Alineación y filtro de ruido");
    await p.locator(".horas button").last().click();
    ok(!await p.isVisible(".giro.alineada") && await escuchas(p)===1,"Al cambiar la hora recalcula el giro sin duplicar sensores");
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector(".guia").scrollWidth<=document.querySelector(".guia").clientWidth),"Cabe a "+ancho+" px");
    await p.click("#brujulaMovil");
    ok(!await escuchas(p),"Apagar elimina la escucha");
    if(ios){
      for(const permiso of ["denied","error"]){
        await p.evaluate(x=>window.__permiso=x,permiso);
        await p.click("#brujulaMovil");
        await p.waitForSelector(".guia [role=status]");
        ok(!await escuchas(p) && (await p.innerText(".guia output")).includes("Altura"),"Sin permiso conserva los grados");
      }
      await p.evaluate(()=>window.__permiso="granted");
    }else if(ancho===390){
      await p.click("#brujulaMovil");
      await p.waitForSelector(".guia [role=status]");
      ok(!await escuchas(p),"Sin lecturas abandona la escucha");
    }
    await p.click("#brujulaMovil");
    await lectura(p,10);
    await p.evaluate(()=>{
      Object.defineProperty(document,"hidden",{configurable:true,value:true});
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    ok(!await escuchas(p),"Ocultar la app detiene el sensor");
    await p.click("#brujulaMovil");
    await p.click(".modo");
    ok(!await escuchas(p) && !await p.isVisible(".guia"),"Desactivar Luna apaga la brújula");
    await p.click(".modo");
    await p.click("#brujulaMovil");
    await p.click(".ficha .primaria");
    await p.waitForSelector(".plan-lunar");
    ok(!await escuchas(p) && !p.errores.length,"Salir del mapa libera la escucha sin errores");
    await ctx.close();
  }
});
