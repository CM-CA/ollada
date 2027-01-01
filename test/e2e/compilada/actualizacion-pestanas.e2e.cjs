// Una actualización no debe romper una segunda pestaña que sigue usando la app anterior.
"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { RAIZ, VIGO, PERFIL, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");
const copia = fs.mkdtempSync(path.join(os.tmpdir(), "ollada-pestanas-"));
fs.cpSync(path.join(RAIZ, "dist"), copia, { recursive: true });
const html = path.join(copia, "index.html");
const activos = (p) => p.evaluate(async () => (await caches.keys()).filter(k => k.startsWith("luz-y-foto-")));
const versionDe = (p) => p.evaluate(() => document.querySelector("meta[name=prueba-version]")?.content || "1");
const controlada = (p) => p.waitForFunction(() => !!navigator.serviceWorker.controller);
const aviso = "[data-testid=aviso-version]";
const actualizar = "[data-accion=actualizar]";

ejecutar("actualizacion-pestanas", async ({ b, base }) => {
  try {
    const { construirServiceWorker } = await import("../../../scripts/pwa.mjs");
    const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, permisos: false, serviceWorkers: "allow", lugar: { lat: VIGO.latitude, lon: VIGO.longitude, nombre: "Vigo, Galicia", origen: "busqueda" } });
    await p.goto(base); await p.waitForSelector("[data-tab]"); await controlada(p);
    await p.getByTestId("guardar-plan-diario").click();
    await p.click(".completar");
    await p.fill("dialog textarea", "Notas antes de actualizar");
    await p.click("dialog [type=submit]");
    await p.waitForSelector("dialog[open]", { state: "detached" });
    const otra = await ctx.newPage();
    await otra.goto(base + "#/diario"); await otra.waitForSelector(".registro"); await controlada(otra);
    await otra.click(".fila");
    await otra.click("header .editar");
    await otra.fill("dialog textarea", "Borrador durante la actualización");
    // Tercera pestaña: simula el botón de actualización de una versión anterior a la beta.
    const heredada = await ctx.newPage();
    await heredada.goto(base + "#/diario"); await heredada.waitForSelector(".registro"); await controlada(heredada);
    const recurso = fs.readdirSync(path.join(copia, "assets")).find(f => /^copiaDiario-.*\.js$/.test(f));
    ok(!!recurso, "existe el módulo diferido de copia del diario");
    const nuevo = "copiaDiario-ABCDEFGH.js";
    // Simula una compilación que cambia un módulo diferido y elimina su URL antigua.
    fs.renameSync(path.join(copia, "assets", recurso), path.join(copia, "assets", nuevo));
    for (const f of fs.readdirSync(path.join(copia, "assets")).filter(f => f.endsWith(".js"))) {
      const ruta = path.join(copia, "assets", f);
      fs.writeFileSync(ruta, fs.readFileSync(ruta, "utf8").replaceAll(recurso, nuevo));
    }
    fs.writeFileSync(html, fs.readFileSync(html, "utf8").replace("</title>", '</title><meta name="prueba-version" content="2">'));
    const nueva = construirServiceWorker(copia);
    fs.writeFileSync(path.join(copia, "sw.js"), nueva.texto);
    titulo("se activa una versión nueva mientras hay otra pestaña abierta");
    await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    await p.waitForSelector(aviso);
    await Promise.all([p.waitForEvent("load"), p.click(actualizar)]);
    await p.waitForSelector("[data-tab]"); await controlada(p);
    ok(await versionDe(p) === "2" && await versionDe(otra) === "1", "solo recarga la pestaña que lo solicita");
    await ctx.setOffline(true);
    const carga = await otra.evaluate(async url => {
      try { await import(url); return true; } catch { return false; }
    }, base + "assets/" + recurso);
    ok(carga, "la pestaña antigua puede importar el módulo que ya no existe en el servidor, sin conexión");
    await p.evaluate(()=>navigator.serviceWorker.controller.postMessage({tipo:"liberar-anteriores"}));
    ok((await activos(p)).length === 2, "conserva ambas cachés mientras hay una pestaña antigua");
    ok(await otra.inputValue("dialog textarea") === "Borrador durante la actualización", "no interrumpe una edición abierta");
    await otra.click("dialog .atras");
    await otra.waitForSelector("dialog[open]", { state: "detached" });
    ok(await otra.innerText(".notas") === "Notas antes de actualizar", "la salida confirmada sigue intacta");
    await otra.click(".registro header .atras");
    await otra.click(".copia summary");
    const descarga = otra.waitForEvent("download");
    await otra.click(".exportar");
    ok((await descarga).suggestedFilename().endsWith(".ollada"), "puede descargar la copia desde la pestaña antigua sin red");
    await otra.waitForSelector(aviso);
    await Promise.all([otra.waitForEvent("load"), otra.click(actualizar)]);
    await otra.waitForSelector(".registro");
    ok(await versionDe(otra) === "2", "la segunda pestaña puede actualizar cuando decida");
    await otra.click(".fila");
    await otra.click(".continuar-borrador");
    ok(await otra.inputValue("dialog textarea") === "Borrador durante la actualización", "recupera el borrador después de actualizar");
    await otra.close();
    ok(await versionDe(heredada) === "1", "una tercera pestaña no cambia sola");
    await Promise.all([heredada.waitForEvent("load"), heredada.evaluate(() => navigator.serviceWorker.controller.postMessage({tipo:"saltar-espera"}))]);
    await heredada.waitForSelector(".registro");
    ok(await versionDe(heredada) === "2", "el aviso de actualización anterior a la beta también permite recargar");
    await heredada.close();
    // Una caché ajena y otra que aparece después de activar el worker no se deben tocar.
    await p.evaluate(async()=>{
      await caches.open("blog-prueba");
      await caches.open("luz-y-foto-prueba-en-espera");
      window.sinRecargar=true;
    });
    await p.bringToFront();
    await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
    await p.waitForFunction(async version=>{
      const claves=await caches.keys();
      return claves.includes("luz-y-foto-"+version)&&claves.includes("luz-y-foto-prueba-en-espera")&&
        claves.filter(k=>k.startsWith("luz-y-foto-")).length===2;
    },nueva.version);
    ok(await p.evaluate(async()=>window.sinRecargar&&(await caches.keys()).includes("blog-prueba")),
      "libera la caché antigua al volver a la app, sin recargar ni borrar cachés ajenas o posteriores");
    ok(await versionDe(p)==="2","Se mantiene la versión activa sin conexión");
    await ctx.close();
  } finally { fs.rmSync(copia, { recursive: true, force: true }); }
}, { carpeta: copia, prefijo: "/ollada/", cacheControl: "no-store" });
