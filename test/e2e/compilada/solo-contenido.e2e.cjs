// «Hay una versión nueva» solo cuando cambia la APP, no cuando solo cambian las lecciones. Se sirve una COPIA de dist/ para poder «publicar»
// versiones en mitad de la prueba: una que solo cambia contenido (el JavaScript, pero con la misma huella de la app, como pasa al subir una
// lección) y otra que cambia la app. Ver src/nucleo/actualizacion.js y scripts/pwa.mjs (huellaApp).
// (Que «Actualizar» pasa de verdad a la versión nueva y limpia la anterior se prueba en sin-conexion.e2e.cjs.)
//
// Antes: npm run build
// Ejecutar: node test/e2e/compilada/solo-contenido.e2e.cjs
"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { RAIZ, VIGO, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");

const dist = path.join(RAIZ, "dist");
if (!fs.existsSync(path.join(dist, "sw.js"))) {
  console.log("FALLA: no hay dist/sw.js. Compila antes con: npm run build");
  process.exit(1);
}
const copia = fs.mkdtempSync(path.join(os.tmpdir(), "luz-contenido-"));
fs.cpSync(dist, copia, { recursive: true });

const conServiceWorker = { perfil: require("../ayudas.cjs").PERFIL, permisos: false, serviceWorkers: "allow", lugar: { lat: VIGO.latitude, lon: VIGO.longitude, nombre: "Vigo, Galicia", origen: "busqueda" } };
const controlada = (p) => p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 });
const hayEsperando = (p) => p.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration()).waiting, null, { timeout: 10000 });
const cachesDe = (p) => p.evaluate(() => caches.keys());
const publicar = (texto) => fs.writeFileSync(path.join(copia, "sw.js"), texto);
const buscarVersionNueva = (p) => p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));

ejecutar("solo-contenido", async ({ b, base }) => {
  const { construirServiceWorker } = await import("../../../scripts/pwa.mjs");
  const swInicial = fs.readFileSync(path.join(copia, "sw.js"), "utf8");
  const huellaApp = swInicial.match(/const APP = "([0-9a-f]{12})";/)[1];
  const jsPrincipal = fs.readdirSync(path.join(copia, "assets")).find((f) => /^index-.*\.js$/.test(f));

  titulo("la compilación lleva la huella de la app en el service worker y dentro de la app, y no es la huella de todos los archivos");
  ok(fs.readFileSync(path.join(copia, "assets", jsPrincipal), "utf8").includes(huellaApp), "la huella " + huellaApp + " está dentro del JavaScript de la app");
  ok(huellaApp !== swInicial.match(/const VERSION = "([0-9a-f]{12})";/)[1], "y no es la versión (que cambia con cualquier archivo)");

  const { ctx, p } = await nuevaPagina(b, conServiceWorker);
  p.on("dialog", (d) => d.dismiss());
  await p.goto(base); await p.waitForSelector("[data-tab]");
  await controlada(p);

  titulo("se publica solo contenido (cambia el JavaScript de las lecciones, no la app): no avisa y la versión nueva queda esperando");
  fs.appendFileSync(path.join(copia, "assets", jsPrincipal), "\n/* una lección nueva */\n");
  const soloContenido = construirServiceWorker(copia, huellaApp);
  ok(soloContenido.app === huellaApp, "misma huella de la app");
  publicar(soloContenido.texto);
  await buscarVersionNueva(p);
  await hayEsperando(p);
  await p.waitForTimeout(1500); // de sobra para que la app le pregunte y le conteste
  ok(await p.locator("[data-testid=aviso-version]").count() === 0, "no sale «Hay una versión nueva»");
  ok((await cachesDe(p)).length === 2, "pero la versión nueva ya está guardada aparte: " + (await cachesDe(p)).join(", "));
  await p.reload(); await p.waitForSelector("[data-tab]");
  await p.waitForTimeout(1500);
  ok(await p.locator("[data-testid=aviso-version]").count() === 0, "recargar la página tampoco avisa");
  ok(await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting), "y la versión nueva sigue esperando su turno (entra sola al abrir la app otra vez)");
  ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));

  titulo("después se publica un cambio de la app: ahora sí avisa, aunque hubiera una versión de contenido esperando");
  const html = path.join(copia, "index.html");
  fs.writeFileSync(html, fs.readFileSync(html, "utf8").replace("</title>", '</title><meta name="prueba-version" content="2">'));
  const cambioDeApp = construirServiceWorker(copia, "ffffffffffff");
  publicar(cambioDeApp.texto);
  await buscarVersionNueva(p);
  await p.waitForSelector("[data-testid=aviso-version]", { timeout: 10000 });
  ok(/Hay una versión nueva/.test(await p.locator("[data-testid=aviso-version]").innerText()), "aparece el aviso");
  await Promise.all([p.waitForEvent("load"), p.click("[data-accion=actualizar]")]);
  await p.waitForSelector("[data-tab]"); await controlada(p);
  // (la marca va en la página porque la app cambia el título en cada pantalla)
  const version = await p.evaluate(() => document.querySelector("meta[name=prueba-version]")?.content);
  ok(version === "2", "«Actualizar» lleva a la última versión: «" + version + "»");
  await ctx.close();

  titulo("ante la duda se avisa: si el service worker nuevo no contesta a la pregunta, sale el aviso (pasados unos segundos)");
  {
    const { ctx: ctx2, p: p2 } = await nuevaPagina(b, conServiceWorker);
    p2.on("dialog", (d) => d.dismiss());
    await p2.goto(base); await p2.waitForSelector("[data-tab]"); await controlada(p2);
    const huellaActual = fs.readFileSync(path.join(copia, "sw.js"), "utf8").match(/const APP = "([0-9a-f]{12})";/)[1];
    // La app de esta página lleva la huella del primer build; este service worker es de «otra» y además mudo
    fs.appendFileSync(path.join(copia, "assets", jsPrincipal), "\n/* otro cambio */\n");
    const mudo = construirServiceWorker(copia, huellaActual).texto.replace('else if (tipo === "version")', 'else if (false)');
    ok(mudo.includes("else if (false)"), "(el service worker de prueba no contesta)");
    publicar(mudo);
    await buscarVersionNueva(p2);
    await p2.waitForSelector("[data-testid=aviso-version]", { timeout: 12000 });
    ok(true, "sin respuesta, avisa");
    await ctx2.close();
  }

  fs.rmSync(copia, { recursive: true, force: true });
}, { carpeta: copia, prefijo: "/ollada/", cacheControl: "max-age=600" });
