// La versión COMPILADA es una app instalable (PWA): manifiesto e iconos correctos bajo /ollada/.
// (El service worker y el uso sin conexión se prueban en sin-conexion.e2e.cjs.)
//
// Antes: npm run build
// Ejecutar: node test/e2e/compilada/pwa.e2e.cjs
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");

const dist = path.join(RAIZ, "dist");
if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.log("FALLA: no hay dist/. Compila antes con: npm run build");
  process.exit(1);
}

// Ancho y alto de un PNG, leídos de su cabecera
const medidasPng = (bytes) => ({ ancho: bytes.readUInt32BE(16), alto: bytes.readUInt32BE(20) });

ejecutar("pwa", async ({ b, base }) => {
  const { ctx, p } = await nuevaPagina(b, { permisos: false });
  await p.goto(base); await p.waitForSelector("header.cabecera"); // sin lugar no hay pestañas: basta con que la app esté montada

  titulo("el manifiesto está enlazado y es válido");
  const enlace = await p.locator("link[rel=manifest]").getAttribute("href");
  ok(enlace === "/ollada/manifest.webmanifest", "enlace bajo la ruta base: " + enlace);
  const respuesta = await ctx.request.get(new URL(enlace, base).href);
  ok(respuesta.status() === 200, "responde 200");
  const m = await respuesta.json();
  ok(m.name === "Ollada" && m.short_name === "Ollada", "nombre: " + m.name + " / " + m.short_name);
  ok(m.lang === "es" && m.display === "standalone", "idioma «" + m.lang + "» y se abre como app (" + m.display + ")");
  const raiz = new URL(base).pathname;
  ok(new URL(m.start_url, new URL(enlace, base)).pathname === raiz, "start_url vuelve a la app: " + m.start_url);
  ok(new URL(m.scope, new URL(enlace, base)).pathname === raiz, "scope es la carpeta de la app: " + m.scope);
  ok(/^#[0-9a-f]{6}$/i.test(m.theme_color) && /^#[0-9a-f]{6}$/i.test(m.background_color), "colores de barra y de arranque: " + m.theme_color + " / " + m.background_color);
  ok(m.theme_color === "#0c1320" && m.background_color === "#1f2740", "la barra coincide con el tema de Ollada y el arranque el azul noche del icono (test/e2e/compilada/arranque.e2e.cjs): " + m.theme_color + " / " + m.background_color);

  titulo("iconos: existen, son PNG del tamaño que dicen y hay uno «maskable»");
  const iconos = m.icons.filter((i) => i.type === "image/png");
  const aporta = (tam, proposito) => iconos.some((i) => i.sizes === tam && i.purpose === proposito);
  ok(aporta("192x192", "any") && aporta("512x512", "any"), "192 y 512 px normales");
  ok(aporta("512x512", "maskable"), "512 px «maskable» (se adapta a la forma que use el móvil)");
  for (const i of iconos) {
    const r = await ctx.request.get(new URL(i.src, new URL(enlace, base)).href);
    const cuerpo = await r.body();
    const { ancho, alto } = medidasPng(cuerpo);
    ok(r.status() === 200 && r.headers()["content-type"] === "image/png" && i.sizes === ancho + "x" + alto, i.src + " (" + i.purpose + "): " + ancho + "×" + alto);
  }

  titulo("icono de la pantalla de inicio de iOS y color de la barra");
  const apple = await p.locator("link[rel=apple-touch-icon]").getAttribute("href");
  const ra = await ctx.request.get(new URL(apple, base).href);
  const medidas = medidasPng(await ra.body());
  ok(ra.status() === 200 && medidas.ancho === 180 && medidas.alto === 180, "apple-touch-icon 180×180: " + apple);
  const colores = await p.locator("meta[name=theme-color]").evaluateAll((e) => e.map((x) => x.media + " " + x.content));
  ok(colores.length === 2 && colores.some((c) => /light/.test(c)) && colores.some((c) => /dark/.test(c)), "theme-color claro y oscuro: " + colores.join(" | "));
  ok(colores.some((c) => /light.* #0c1320$/.test(c)) && colores.some((c) => /dark.* #0c1320$/.test(c)), "y son los fondos claro (#0c1320) y oscuro (#0c1320) de la web: " + colores.join(" | "));

  titulo("los iconos llevan la paleta de la app (fondo azul noche, ojo y visor azul claro, iris naranja)");
  const pixeles = await p.evaluate(async (urls) => {
    const leer = async (url, x, y) => {
      const imagen = new Image();
      await new Promise((resolver, rechazar) => { imagen.onload = resolver; imagen.onerror = rechazar; imagen.src = url; });
      const lienzo = document.createElement("canvas"); lienzo.width = imagen.width; lienzo.height = imagen.height;
      const c = lienzo.getContext("2d"); c.drawImage(imagen, 0, 0);
      return [...c.getImageData(x, y, 1, 1).data];
    };
    // En el de 192 px el dibujo se amplía por 3: el fondo, arriba en el centro; el trazo del párpado de arriba, en (96, 57); el iris, a la derecha del centro y fuera del anillo oscuro, en (119, 96)
    return { fondo: await leer(urls.icono, 96, 8), ojo: await leer(urls.icono, 96, 57), iris: await leer(urls.icono, 119, 96) };
  }, { icono: new URL("icon-192.png", base).href });
  const cerca = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 2);
  ok(cerca(pixeles.fondo.slice(0, 3), [0x1f, 0x27, 0x40]), "icon-192.png: fondo #1f2740 (" + pixeles.fondo.join(",") + ")");
  ok(cerca(pixeles.ojo.slice(0, 3), [0x7f, 0x9b, 0xe0]), "icon-192.png: ojo y visor #7f9be0 (" + pixeles.ojo.join(",") + ")");
  ok(cerca(pixeles.iris.slice(0, 3), [0xee, 0x7d, 0x2f]), "icon-192.png: iris #ee7d2f (" + pixeles.iris.join(",") + ")");
  const favicon = await (await ctx.request.get(new URL("favicon.svg", base).href)).text();
  ok(/#1f2740/i.test(favicon) && /#ee7d2f/i.test(favicon) && /#7f9be0/i.test(favicon) && !/#1d2b44|#f5a623|#8fb4ff/i.test(favicon), "favicon.svg con los mismos colores");

  titulo("la cabecera comparte el ojo de la app instalada");
  const marca = p.getByRole("link", { name: "Ollada", exact: true });
  const ojo = marca.locator("img");
  const urlOjo = new URL("favicon.svg", base).href;
  ok(m.icons.some(i => i.type === "image/svg+xml" && new URL(i.src, respuesta.url()).href === urlOjo), "el manifiesto incluye el ojo en SVG");
  ok(await ojo.evaluate(async img => { await img.decode(); return img.currentSrc; }) === urlOjo, "el ojo de la cabecera carga desde la ruta de Ollada");
  ok(await ojo.isVisible() && await ojo.getAttribute("alt") === "", "el icono se ve y el lector de pantalla anuncia Ollada una sola vez");

  titulo("presupuesto de peso: fuentes e imágenes caben en 150 000 bytes y todas están en la lista de archivos del service worker (los dibujos de las lecciones son SVG dentro del JavaScript y no cuentan aquí; las fotos de las lecciones, de src/fotos/, tienen su propio tope en test/nucleo/fotos.test.js y tampoco)");
  const archivos = [];
  const recorrer = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const ruta = path.join(dir, e.name); if (e.isDirectory()) recorrer(ruta); else if (/\.(woff2|webp)$/.test(e.name)) archivos.push(ruta); } };
  recorrer(dist);
  // Las fotos de las lecciones salen en dist/assets/ con su huella («fuente-quemada-BdvMy6Ie.webp»): se cuentan aparte, con su propio tope
  const fotosDeLeccion = fs.readdirSync(path.join(__dirname, "..", "..", "..", "src", "fotos")).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5));
  const esFotoDeLeccion = (ruta) => fotosDeLeccion.some((id) => new RegExp("^" + id + "-[A-Za-z0-9_-]+\\.webp$").test(path.basename(ruta)));
  const propios = archivos.filter((a) => !esFotoDeLeccion(a));
  // Aprender usa la portada de la lección. No se debe descargar además la antigua imagen de curso.
  const esperadas = ["faro", "noche", "plan", "luna", "sol",
    ...["canon", "nikon", "sony"].flatMap(marca => ["camara", "kit-18-55", "tele-70-300"].map(tipo => marca + "-" + tipo))];
  const nombre = archivo => path.basename(archivo).replace(/-[a-zA-Z0-9_-]{8}\.webp$/, "");
  const portadas = propios.filter(a => esperadas.includes(nombre(a)));
  const faltan = esperadas.filter(id => !portadas.some(a => nombre(a) === id));
  ok(!faltan.length && portadas.length === esperadas.length, "Portadas y fotos de equipo sin duplicados. Faltan " + (faltan.join(", ") || "0"));
  ok(!propios.some(a => nombre(a) === "curso"), "Aprender reutiliza las fotos de las lecciones");
  const pesoPortadas = portadas.reduce((sum, a) => sum + fs.statSync(a).size, 0);
  ok(pesoPortadas < 750000, portadas.length + " portadas y fotos del equipo en WebP, menos de 750 kB: " + pesoPortadas);
  const total = propios.filter(a => !portadas.includes(a)).reduce((suma, a) => suma + fs.statSync(a).size, 0);
  ok(archivos.length - propios.length === fotosDeLeccion.length, fotosDeLeccion.length + " fotos de lecciones, contadas aparte (" + (archivos.length - propios.length) + " en dist/)");
  ok(propios.length - portadas.length >= 18 && total < 150000, propios.length + " archivos .woff2 y .webp, " + total + " bytes (límite 150 000)");
  const sw = fs.readFileSync(path.join(dist, "sw.js"), "utf8");
  const lista = JSON.parse(/const ARCHIVOS = (\[[\s\S]*?\]);/.exec(sw)[1]);
  const sinCachear = archivos.map((a) => path.relative(dist, a).split(path.sep).join("/")).filter((a) => !lista.includes(a));
  ok(sinCachear.length === 0, "todos van en la caché del service worker (" + (sinCachear.length ? "faltan: " + sinCachear.join(", ") : lista.length + " archivos en la lista") + ")");
  ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
  await ctx.close();
}, { carpeta: dist, prefijo: "/ollada/" });
