// La app solo descarga los datos del idioma que se ve: en español pide el módulo de datos del español y no el del inglés, y al revés.
// Para el uso sin conexión, el service worker guarda los dos (los dos están en la lista de archivos de dist/sw.js).
//
// Ejecutar: node test/e2e/compilada/idioma-activo.e2e.cjs   (antes: npm run build)
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, LUGAR, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");

const dist = path.join(RAIZ, "dist");
if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.log("FALLA: no hay dist/. Compila antes con: npm run build");
  process.exit(1);
}

// Los módulos de datos de cada idioma salen en dist/assets/ como es-<huella>.js y en-<huella>.js (los generan src/datos/es.js y en.js)
const esModuloDe = (idioma) => (url) => new RegExp("/assets/" + idioma + "-[\\w-]+\\.js$").test(new URL(url).pathname);

ejecutar("idioma-activo", async ({ b, base }) => {
  titulo("Cada idioma descarga solo sus datos");
  for (const [locale, propio, ajeno] of [["es-ES", "es", "en"], ["en-US", "en", "es"]]) {
    const { ctx, p } = await nuevaPagina(b, { perfil: require("../ayudas.cjs").PERFIL, lugar: LUGAR, locale });
    const pedidos = [];
    p.on("request", (q) => pedidos.push(q.url()));
    await p.goto(base);
    await p.waitForSelector(".veredicto");
    ok((await p.evaluate(() => document.documentElement.lang)) === propio, locale + ": la página está en «" + propio + "»");
    ok(pedidos.some(esModuloDe(propio)), locale + ": pide el módulo de datos «" + propio + "» (" + pedidos.filter(esModuloDe(propio)).length + ")");
    ok(!pedidos.some(esModuloDe(ajeno)), locale + ": no pide el módulo de datos «" + ajeno + "»" + (pedidos.some(esModuloDe(ajeno)) ? " (lo pidió)" : ""));
    ok(p.errores.length === 0, locale + ": sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("El service worker guarda los datos de los dos idiomas (uso sin conexión)");
  const sw = fs.readFileSync(path.join(dist, "sw.js"), "utf8");
  ["es", "en"].forEach((idioma) => ok(new RegExp('"assets/' + idioma + '-[\\w-]+\\.js"').test(sw), "dist/sw.js lista el módulo de datos «" + idioma + "»"));
});
