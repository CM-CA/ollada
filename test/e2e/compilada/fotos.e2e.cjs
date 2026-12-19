// Las fotos de las lecciones (src/fotos/): en cada idioma de data/ y a 320, 360 y 390 px (y en los dos temas), cada foto se descarga, se ve entera
// sin desbordar la página, conserva su proporción y lleva su texto alternativo y su pie; la CSP (img-src 'self') no la bloquea; el service worker
// las guarda con el resto de la app y, sin conexión, las lecciones siguen mostrándolas.
//
// Ejecutar: node test/e2e/compilada/fotos.e2e.cjs   (antes: npm run build)
// Con E2E_CAPTURAS=carpeta guarda una captura de cada foto (idioma, lección y ancho) para mirarlas.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, VIGO, LUGAR, nuevaPagina, ok, titulo, ejecutar, leerDatos, sinEspaciosFijos } = require("../ayudas.cjs");

if (!fs.existsSync(path.join(RAIZ, "dist", "sw.js"))) {
  console.log("FALLA: no hay dist/. Compila antes con: npm run build");
  process.exit(1);
}
const IDIOMAS = fs.readdirSync(path.join(RAIZ, "data"), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
const LOCALE = { es: "es-ES", en: "en-US" };
const PREFIJO = "/ollada/";
const CAPTURAS = process.env.E2E_CAPTURAS ? path.resolve(process.env.E2E_CAPTURAS) : null;
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true });

// Las medidas de cada foto salen de src/fotos/index.js (un módulo ES: se lee como texto para no mezclar formatos)
const FOTOS = Function("return {" + fs.readFileSync(path.join(RAIZ, "src", "fotos", "index.js"), "utf8").split("export const FOTOS = {")[1].split("};")[0] + "}")();
// Las lecciones de un idioma que llevan fotos: [id de la lección, bloques «foto» en orden]
const conFotos = (idioma) => leerDatos(idioma, "lecciones.json").niveles.flatMap((n) => n.lecciones)
  .map((id) => [id, leerDatos(idioma, "lecciones", id + ".json").bloques.filter((b) => b.tipo === "foto")]).filter(([, f]) => f.length);

// Espera a que cada foto de la lección esté descargada (son lazy: se lleva cada una a la pantalla)
async function cargarFotos(p, n) {
  for (let k = 0; k < n; k++) {
    const img = p.locator("figure.foto img").nth(k);
    await img.scrollIntoViewIfNeeded();
    await p.waitForFunction((k) => { const i = document.querySelectorAll("figure.foto img")[k]; return i && i.complete && i.naturalWidth > 0; }, k, { timeout: 10000 });
  }
}

ejecutar("fotos", async ({ b, base }) => {
  const sw = fs.readFileSync(path.join(RAIZ, "dist", "sw.js"), "utf8");
  const archivos = JSON.parse(sw.match(/const ARCHIVOS = (\[[\s\S]*?\]);/)[1]);
  titulo("compilación: cada foto sale en dist/assets/ y el service worker la guarda");
  for (const id of Object.keys(FOTOS)) {
    const f = archivos.filter((a) => new RegExp("^assets/" + id + "-[A-Za-z0-9_-]+\\.webp$").test(a));
    ok(f.length === 1 && fs.existsSync(path.join(RAIZ, "dist", f[0])), id + ": un archivo con su huella en dist/ y en la lista del service worker (" + f.join(",") + ")");
  }

  for (const idioma of IDIOMAS) {
    const lecciones = conFotos(idioma);
    ok(lecciones.length === 7, idioma + ": siete lecciones con fotos, las dos de la fuente, las cuatro de PRO y Macro (" + lecciones.map(([id]) => id).join(", ") + ")");
    for (const [esquema, tema, anchos] of [["light", "claro", [320, 360, 390]], ["dark", "oscuro", [360]]]) {
      for (const ancho of anchos) {
        titulo(idioma + ", tema " + tema + ", " + ancho + " px: las fotos se ven enteras, sin desbordar y con su texto");
        const { ctx, p } = await nuevaPagina(b, { locale: LOCALE[idioma] || idioma, colorScheme: esquema, viewport: { width: ancho, height: 800 }, lugar: LUGAR });
        for (const [id, fotos] of lecciones) {
          await p.goto(base + "#/aprender/" + id); await p.waitForSelector("figure.foto img", { state: "attached" });
          await cargarFotos(p, fotos.length);
          const r = await p.evaluate(() => ({
            pagina: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            figuras: [...document.querySelectorAll("figure.foto")].map((f) => {
              const i = f.querySelector("img"), c = i.getBoundingClientRect();
              return { alt: i.getAttribute("alt"), ancho: i.naturalWidth, alto: i.naturalHeight, w: c.width, h: c.height, izq: c.left, der: c.right,
                pie: f.querySelector("figcaption") && f.querySelector("figcaption").textContent.trim(), dibujo: f.classList.contains("dibujo") || !!f.querySelector("svg"),
                atributos: [i.getAttribute("width"), i.getAttribute("height")].join("x"), lazy: i.loading };
            })
          }));
          ok(r.figuras.length === fotos.length, id + ": " + fotos.length + " fotos en la lección (" + r.figuras.length + ")");
          ok(r.pagina <= 0, id + ": la página no desborda en horizontal (" + r.pagina + " px de más)");
          fotos.forEach((bloque, k) => {
            const f = r.figuras[k], m = FOTOS[bloque.id], nombre = id + " · " + bloque.id;
            ok(f.ancho === m.ancho && f.alto === m.alto, nombre + ": se descarga entera (" + f.ancho + "x" + f.alto + ", anotada " + m.ancho + "x" + m.alto + ")");
            ok(f.izq >= 0 && f.der <= ancho && f.w > ancho * 0.6, nombre + ": cabe en " + ancho + " px (de " + Math.round(f.izq) + " a " + Math.round(f.der) + ", " + Math.round(f.w) + " de ancho)");
            ok(Math.abs(f.h / f.w - m.alto / m.ancho) < 0.01, nombre + ": conserva su proporción (" + (f.h / f.w).toFixed(3) + " frente a " + (m.alto / m.ancho).toFixed(3) + ")");
            ok(sinEspaciosFijos(f.alt) === bloque.alt && sinEspaciosFijos(f.pie) === bloque.pie, nombre + ": lleva el texto alternativo y el pie de su bloque");
            ok(f.atributos === m.ancho + "x" + m.alto && f.lazy === "lazy", nombre + ": con sus medidas en la etiqueta (la página no salta) y carga diferida");
            ok(!f.dibujo, nombre + ": no es un dibujo (no cuenta en la prueba de dibujos)");
          });
          if (CAPTURAS) await p.locator("figure.foto").first().screenshot({ path: path.join(CAPTURAS, "foto-" + idioma + "-" + id + "-" + ancho + "-" + tema + ".png") });
        }
        ok(p.errores.length === 0, "sin errores ni bloqueos de la CSP: " + p.errores.join(";"));
        await ctx.close();
      }
    }
  }

  titulo("en una ventana de PC (1366 × 768): las fotos caben en el 80 % del alto, con su proporción y centradas");
  {
    // Las verticales (la flor, la gaviota) y la serie, casi cuadrada, medían más que la pantalla y había que bajar para verlas enteras (tanda 8)
    const ALTO = 768;
    const { ctx, p } = await nuevaPagina(b, { viewport: { width: 1366, height: ALTO }, lugar: LUGAR });
    for (const [id, fotos] of conFotos("es")) {
      await p.goto(base + "#/aprender/" + id); await p.waitForSelector("figure.foto img", { state: "attached" });
      await cargarFotos(p, fotos.length);
      const figuras = await p.evaluate(() => [...document.querySelectorAll("figure.foto")].map((f) => {
        const c = f.querySelector("img").getBoundingClientRect(), m = f.getBoundingClientRect();
        return { w: c.width, h: c.height, izq: c.left - m.left, der: m.right - c.right };
      }));
      fotos.forEach((bloque, k) => {
        const f = figuras[k], m = FOTOS[bloque.id], nombre = id + " · " + bloque.id;
        ok(f.h <= ALTO * 0.8 + 1, nombre + ": cabe en el 80 % del alto (" + Math.round(f.h) + " px de " + ALTO + ")");
        ok(Math.abs(f.h / f.w - m.alto / m.ancho) < 0.01, nombre + ": conserva su proporción (" + (f.h / f.w).toFixed(3) + " frente a " + (m.alto / m.ancho).toFixed(3) + ")");
        ok(Math.abs(f.izq - f.der) <= 2, nombre + ": centrada (" + Math.round(f.izq) + " y " + Math.round(f.der) + " px a los lados)");
      });
    }
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("sin conexión: tras la primera carga, las lecciones con fotos las siguen mostrando");
  const { ctx, p } = await nuevaPagina(b, { permisos: false, serviceWorkers: "allow", lugar: { lat: VIGO.latitude, lon: VIGO.longitude, nombre: "Vigo, Galicia", origen: "busqueda" } });
  await p.goto(base + "#/aprender/fotografia-urbana"); await p.waitForSelector("figure.foto img", { state: "attached" });
  await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 });
  const guardadas = await p.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((q) => new URL(q.url).pathname)))).flat());
  for (const id of Object.keys(FOTOS)) ok(guardadas.some((a) => new RegExp("^" + PREFIJO + "assets/" + id + "-[A-Za-z0-9_-]+\\.webp$").test(a)), id + ": está en la caché del service worker");
  await ctx.setOffline(true);
  for (const [id, fotos] of conFotos("es")) {
    await p.goto(base + "#/aprender/" + id); await p.reload(); await p.waitForSelector("figure.foto img", { state: "attached" });
    await cargarFotos(p, fotos.length);
    const medidas = await p.evaluate(() => [...document.querySelectorAll("figure.foto img")].map((i) => i.naturalWidth));
    ok(medidas.length === fotos.length && medidas.every((w) => w > 0), id + ": sin red, las " + fotos.length + " fotos se muestran (" + medidas.join(",") + " px)");
  }
  await ctx.setOffline(false);
  ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
  await ctx.close();
});
