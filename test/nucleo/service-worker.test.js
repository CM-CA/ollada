// Pruebas del generador del service worker (scripts/pwa.mjs): lista de archivos y versión.
// El comportamiento del service worker en el navegador se prueba en test/e2e/compilada/sin-conexion.e2e.cjs.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { it } from "vitest";
import { construirServiceWorker } from "../../scripts/pwa.mjs";

function carpetaDePrueba(archivos) {
  const c = fs.mkdtempSync(path.join(os.tmpdir(), "sw-"));
  for (const [nombre, contenido] of Object.entries(archivos)) {
    fs.mkdirSync(path.dirname(path.join(c, nombre)), { recursive: true });
    fs.writeFileSync(path.join(c, nombre), contenido);
  }
  return c;
}
const base = { "index.html": "<html>", "assets/app-1.js": "uno", "assets/app-1.css": "css", "icon.png": "png" };

it("la lista incluye todo dist/ en orden, salvo el propio sw.js y los mapas de depuración", () => {
  const c = carpetaDePrueba({ ...base, "sw.js": "viejo", "assets/app-1.js.map": "{}" });
  const { archivos } = construirServiceWorker(c);
  assert.deepEqual(archivos, ["assets/app-1.css", "assets/app-1.js", "icon.png", "index.html"]);
});

it("el texto resultante es JavaScript válido con la lista y la versión puestas", () => {
  const c = carpetaDePrueba(base);
  const { texto, version, archivos } = construirServiceWorker(c);
  assert.match(version, /^[0-9a-f]{12}$/);
  assert.ok(!texto.includes("__VERSION__") && !texto.includes("__ARCHIVOS__"), "no quedan marcadores sin rellenar");
  // Se ejecuta con un «self» falso solo para leer las constantes
  const oyentes = {};
  const contexto = { self: { location: new URL("https://x.test/app/sw.js"), addEventListener: (n, f) => { oyentes[n] = f; } }, caches: {}, URL, Request };
  vm.runInNewContext(texto + "\n;globalThis.__salida = { VERSION, ARCHIVOS, CACHE, PAGINA };", contexto);
  assert.deepEqual(JSON.parse(JSON.stringify(contexto.__salida.ARCHIVOS)), archivos); // JSON: la lista viene de otro contexto de ejecución
  assert.equal(contexto.__salida.VERSION, version);
  assert.equal(contexto.__salida.CACHE, "luz-y-foto-" + version);
  assert.equal(contexto.__salida.PAGINA, "https://x.test/app/index.html", "la página de la app es la que está junto al service worker");
  assert.deepEqual(Object.keys(oyentes).sort(), ["activate", "fetch", "install", "message"]);
});

it("la versión es la misma con el mismo contenido y cambia con cualquier cambio", () => {
  const v = (extra) => construirServiceWorker(carpetaDePrueba({ ...base, ...extra })).version;
  assert.equal(v({}), v({}), "mismo contenido, misma versión (no depende de la carpeta ni de la hora)");
  assert.notEqual(v({}), v({ "icon.png": "otro png" }), "cambia el contenido de un archivo que conserva el nombre");
  assert.notEqual(v({}), v({ "assets/nuevo.js": "x" }), "se añade un archivo");
  const sinIcono = { ...base }; delete sinIcono["icon.png"];
  assert.notEqual(v({}), construirServiceWorker(carpetaDePrueba(sinIcono)).version, "se quita un archivo");
});

it("la huella de la app es la que se indica (o, si no se indica, la versión) y la plantilla la lleva puesta", () => {
  const c = carpetaDePrueba(base);
  const sinApp = construirServiceWorker(c);
  assert.equal(sinApp.app, sinApp.version, "sin huella de la app, todo cambio cuenta como cambio de la app (ante la duda, se avisa)");
  const conApp = construirServiceWorker(c, "abc123abc123");
  assert.equal(conApp.app, "abc123abc123");
  assert.equal(conApp.version, sinApp.version, "la versión de los archivos no depende de ella");
  assert.ok(!conApp.texto.includes("__APP__"), "no quedan marcadores sin rellenar");
  const contexto = { self: { location: new URL("https://x.test/app/sw.js"), addEventListener() {} }, caches: {}, URL, Request };
  vm.runInNewContext(conApp.texto + "\n;globalThis.__salida = { APP };", contexto);
  assert.equal(contexto.__salida.APP, "abc123abc123");
});

// El service worker con un «self» falso: devuelve los oyentes que registra y un `self.skipWaiting` que cuenta las llamadas
function service(app) {
  const oyentes = {}; const llamadas = { saltar: 0 };
  const yo = { location: new URL("https://x.test/app/sw.js"), addEventListener: (n, f) => { oyentes[n] = f; }, skipWaiting: () => { llamadas.saltar++; } };
  vm.runInNewContext(construirServiceWorker(carpetaDePrueba(base), app).texto, { self: yo, caches: {}, URL, Request });
  return { oyentes, llamadas };
}

it("el mensaje «version» se contesta por el canal que llega con la huella de la app, y no hace nada más", () => {
  const { oyentes, llamadas } = service("abc123abc123");
  const respuestas = [];
  oyentes.message({ data: { tipo: "version" }, ports: [{ postMessage: (m) => respuestas.push(m) }] });
  assert.deepEqual(JSON.parse(JSON.stringify(respuestas)), [{ app: "abc123abc123" }]); // JSON: los objetos vienen de otro contexto de ejecución
  assert.equal(llamadas.saltar, 0, "preguntar la versión no activa el service worker");
});

it("mensajes raros no revientan el service worker ni lo activan", () => {
  const { oyentes, llamadas } = service("abc123abc123");
  const respuestas = [];
  const puerto = { postMessage: (m) => respuestas.push(m) };
  [undefined, { data: null }, { data: 5 }, { data: { tipo: {} } }, { data: { tipo: "otra" }, ports: [puerto] }, { data: { tipo: "version" } }, { data: { tipo: "version" }, ports: [] }, { data: { tipo: "version" }, ports: [null] }]
    .forEach((e) => assert.doesNotThrow(() => oyentes.message(e || { data: undefined })));
  assert.deepEqual(respuestas, []);
  assert.equal(llamadas.saltar, 0);
  oyentes.message({ data: { tipo: "saltar-espera" } });
  assert.equal(llamadas.saltar, 1, "«saltar-espera» sigue activándolo");
});

// Simula las APIs del worker sin navegador para verificar que la versión completa
// se sirve sin red y que una instalación parcial no destruye la anterior.
function simularWorker({ fallo = false } = {}) {
  const { texto, version, archivos } = construirServiceWorker(carpetaDePrueba(base));
  const oyentes = {}, almacenes = new Map([["luz-y-foto-anterior", new Map()], ["otra-app", new Map()]]);
  const origen = "https://x.test/app/";
  const nombre = "luz-y-foto-" + version;
  const registro = { red: 0, control: 0 };
  const caches = {
    keys: async () => [...almacenes.keys()],
    delete: async k => almacenes.delete(k),
    open: async k => {
      if (!almacenes.has(k)) almacenes.set(k, new Map());
      const m = almacenes.get(k);
      return {
        addAll: async peticiones => {
          for (const q of peticiones) { if (fallo && q.url.endsWith("icon.png")) throw Error("sin red"); m.set(q.url, "guardado:" + q.url); }
        },
        match: async q => m.get(typeof q === "string" ? q : q.url)
      };
    }
  };
  const self = { location: new URL(origen+"sw.js"), addEventListener: (n,f) => {oyentes[n]=f;}, clients: {claim: async () => {registro.control++;}} };
  vm.runInNewContext(texto, { self, URL, caches, Request: class { constructor(a) { this.url = new URL(a,origen).href; } }, fetch: async () => { registro.red++; throw Error("sin internet"); } });
  const emitir = (nombre, request) => {
    let resultado;
    oyentes[nombre]({ request, waitUntil:p=>{resultado=p;}, respondWith:p=>{resultado=p;} });
    return resultado;
  };
  return { emitir, almacenes, nombre, archivos, registro, origen };
}

it("instala todos los recursos, conserva cachés ajenas y abre la aplicación y sus archivos sin red", async () => {
  const { emitir, almacenes, nombre, archivos, registro, origen } = simularWorker();
  await emitir("install");
  assert.equal(almacenes.get(nombre).size, archivos.length);
  await emitir("activate");
  assert.equal(registro.control, 1);
  assert.deepEqual([...almacenes.keys()].sort(), [nombre,"otra-app"].sort());
  assert.equal(await emitir("fetch",{method:"GET",url:origen+"?desde=icono",mode:"navigate"}),"guardado:"+origen+"index.html");
  assert.equal(await emitir("fetch",{method:"GET",url:origen+"assets/app-1.js",mode:"cors"}),"guardado:"+origen+"assets/app-1.js");
  assert.equal(emitir("fetch",{method:"GET",url:"https://api.open-meteo.com/v1/forecast",mode:"cors"}),undefined);
  assert.equal(registro.red,0);
});

it("si la descarga de la nueva versión falla, elimina solo la caché incompleta y conserva la anterior", async () => {
  const { emitir, almacenes, nombre } = simularWorker({fallo:true});
  await assert.rejects(emitir("install"), /sin red/);
  assert.equal(almacenes.has(nombre),false);
  assert.equal(almacenes.has("luz-y-foto-anterior"),true);
});
