// Seguridad con entradas hostiles. La app recibe datos de cuatro sitios que no controla: el almacenamiento del navegador (que comparte todo
// cm-ca.github.io), la dirección de la página (#/…), lo que escribe quien la usa y las respuestas de Open-Meteo y Nominatim. Aquí se les da lo peor
// que pueden traer y se comprueba que la app: sigue viva (sin excepciones ni pantalla en blanco, ni siquiera tras recargar con el almacenamiento
// envenenado), no ejecuta ni inserta HTML ajeno (un texto con etiquetas se ve como texto), no contamina `Object.prototype`, no habla con nadie
// fuera de la lista y no manda a ningún sitio más de lo que debe (coordenadas redondeadas, parámetros fijos, nada en cookies).
//
// Ejecutar: node test/e2e/compilada/seguridad-entradas.e2e.cjs   (antes: npm run build)
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, LUGAR, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");

const dist = path.join(RAIZ, "dist");
if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.log("FALLA: no hay dist/. Compila antes con: npm run build");
  process.exit(1);
}

const PERFIL = { equipo: "camara", marca: "canon", objetivos: ["tele"], tripode: "aveces", nivel: "defiendo", respondidas: ["equipo", "marca", "objetivos", "tripode", "nivel"] };
const AHORA = new Date("2026-11-19T15:00:00+01:00").getTime();
const CORS = { "access-control-allow-origin": "*" };
// Un texto con todo lo que suele colarse: cierra comillas y etiquetas, abre un script y un manejador, y se cuela en un enlace
const VENENO = "\"'><img src=x onerror=\"window.__pwn=1\"><script>window.__pwn=1</script><svg onload=\"window.__pwn=1\"></svg>";

// ¿Se coló algo? Un script ejecutado, un elemento hecho con el texto envenenado, un manejador en línea o un enlace «javascript:»
const rastros = (p) => p.evaluate(() => ({
  ejecutado: window.__pwn === 1,
  elementos: document.querySelectorAll("img[src='x'], svg[onload], [onerror], [onload], [onclick], a[href^='javascript:'], #app script, body > script:not([src])").length,
  prototipo: Object.prototype.polluted !== undefined || ({}).polluted !== undefined
}));
const viva = (p) => p.evaluate(() => ({ hijos: document.querySelector("#app").children.length, texto: document.body.innerText.trim().length }));
const sinRastros = async (p, que) => {
  const r = await rastros(p);
  ok(!r.ejecutado && r.elementos === 0 && !r.prototipo, que + ": no se ejecuta ni se inserta nada ajeno, ni se contamina el prototipo (" + JSON.stringify(r) + ")");
};

// Una página con el almacenamiento ya envenenado (textos tal cual, sin pasar por JSON.stringify) y sus excepciones anotadas aparte de los
// errores de consola (un 500 simulado hace que el navegador escriba un error en la consola, y eso no es una excepción de la app)
async function conAlmacen(b, crudo, opciones = {}) {
  const { ctx, p } = await nuevaPagina(b, opciones);
  p.excepciones = [];
  p.on("pageerror", (e) => p.excepciones.push(e.message));
  await p.addInitScript((c) => {
    try { Object.keys(c).forEach((k) => { if (!sessionStorage.getItem("sembrado")) localStorage.setItem(k, c[k]); }); sessionStorage.setItem("sembrado", "1"); } catch (e) { /* nada */ }
  }, crudo);
  return { ctx, p };
}

ejecutar("seguridad-entradas", async ({ b, base }) => {
  // ---------------------------------------------------------------------------------------------------------------------------------------
  titulo("0. Control: el detector de rastros ve lo que tiene que ver (si no, todas las pruebas «sin rastros» valdrían de poco)");
  {
    const { ctx, p } = await conAlmacen(b, {});
    await p.goto(base + "#/hoy");
    await p.waitForSelector(".veredicto");
    ok(!(await rastros(p)).ejecutado && (await rastros(p)).elementos === 0, "una página limpia no da rastros");
    await p.evaluate((veneno) => { document.querySelector("#app").insertAdjacentHTML("beforeend", veneno); }, VENENO);
    await p.waitForTimeout(300);
    const r = await rastros(p);
    ok(r.elementos > 0, "con el texto envenenado insertado como HTML se ven los elementos colados (" + JSON.stringify(r) + ")");
    ok(!r.ejecutado, "y aun así la política de seguridad (CSP) impide que el manejador y el script en línea se ejecuten");
    await p.evaluate(() => { window.__pwn = 1; });
    ok((await rastros(p)).ejecutado, "una ejecución ajena (window.__pwn) se detecta");
    await p.evaluate(() => { Object.prototype.polluted = 1; });
    ok((await rastros(p)).prototipo, "una contaminación del prototipo se detecta");
    await ctx.close();
  }

  // ---------------------------------------------------------------------------------------------------------------------------------------
  titulo("1. Almacenamiento envenenado: la app arranca, no ejecuta nada ajeno y se recupera");
  const peso = (n, f) => Array.from({ length: n }, f);
  const casos = [
    ["lugar con HTML en el nombre", { "luz-y-foto:lugar": JSON.stringify({ lat: 42.23, lon: -8.72, nombre: VENENO, origen: "busqueda" }), "luz-y-foto:perfil": JSON.stringify(PERFIL) }],
    ["lugar con nombre gigante (5 MB)", { "luz-y-foto:lugar": JSON.stringify({ lat: 42.23, lon: -8.72, nombre: "x".repeat(5e6), origen: "gps" }) }],
    ["lugar con coordenadas fuera de rango", { "luz-y-foto:lugar": JSON.stringify({ lat: 1e308, lon: -1e308, nombre: "Ninguna" }) }],
    ["lugar con coordenadas como texto", { "luz-y-foto:lugar": JSON.stringify({ lat: "42.2", lon: "-8.7", nombre: "Texto" }) }],
    ["lugar con __proto__", { "luz-y-foto:lugar": "{\"__proto__\":{\"polluted\":1},\"lat\":42.2,\"lon\":-8.7,\"nombre\":\"Vigo\",\"constructor\":{\"prototype\":{\"polluted\":1}}}" }],
    ["lugar que no es un objeto", { "luz-y-foto:lugar": "\"cadena\"" }],
    ["lugar que no es JSON", { "luz-y-foto:lugar": "{{{<script>window.__pwn=1</script>" }],
    ["perfil con __proto__ y listas enormes", { "luz-y-foto:perfil": "{\"__proto__\":{\"polluted\":1},\"constructor\":{\"prototype\":{\"polluted\":1}},\"equipo\":\"camara\",\"objetivos\":" + JSON.stringify(peso(2e5, (_, i) => (i % 2 ? "tele" : VENENO))) + ",\"respondidas\":" + JSON.stringify(peso(2e5, () => "equipo")) + "}" }],
    ["perfil con valores de otro tipo", { "luz-y-foto:perfil": JSON.stringify({ equipo: { toString: 1 }, marca: [VENENO], objetivos: "tele", tripode: 5, nivel: null, respondidas: "equipo" }) }],
    ["perfil que es una lista", { "luz-y-foto:perfil": "[1,2,3]" }],
    ["previsión guardada con forma de previsión pero con basura", { "luz-y-foto:lugar": JSON.stringify(LUGAR), "luz-y-foto:perfil": JSON.stringify(PERFIL), "luz-y-foto:prevision": JSON.stringify({ lat: LUGAR.lat, lon: LUGAR.lon, guardadaEn: AHORA - 3600000, datos: { hourly: { time: peso(1e5, () => VENENO), cloud_cover: [{}, null, "x", VENENO] }, daily: { sunrise: [VENENO, {}, 5], sunset: [null, [], VENENO] } } }) }],
    ["previsión guardada con listas gigantes", { "luz-y-foto:lugar": JSON.stringify(LUGAR), "luz-y-foto:prevision": JSON.stringify({ lat: LUGAR.lat, lon: LUGAR.lon, guardadaEn: AHORA - 3600000, datos: { hourly: { time: peso(5e5, () => "2026-11-19T15:00") }, daily: { sunrise: peso(5e5, () => "2026-11-19T08:00"), sunset: peso(5e5, () => "2026-11-19T17:30") } } }) }],
    ["idioma con HTML", { "luz-y-foto:idioma": VENENO }],
    ["todo a la vez", { "luz-y-foto:lugar": VENENO, "luz-y-foto:perfil": VENENO, "luz-y-foto:prevision": VENENO, "luz-y-foto:idioma": VENENO }]
  ];
  for (const [nombre, crudo] of casos) {
    for (const sinRed of [false, true]) {
      const { ctx, p } = await conAlmacen(b, crudo);
      if (sinRed) await p.route("**/api.open-meteo.com/**", (r) => r.abort());
      const inicio = Date.now();
      await p.goto(base + "#/hoy");
      await p.waitForTimeout(1200);
      const v = await viva(p);
      const demora = Date.now() - inicio;
      const etiqueta = nombre + (sinRed ? " (sin red)" : "");
      ok(p.excepciones.length === 0, etiqueta + ": sin excepciones (" + p.excepciones.slice(0, 2).join(" ; ") + ")");
      ok(v.hijos > 0 && v.texto > 40, etiqueta + ": la pantalla se pinta (" + JSON.stringify(v) + ")");
      ok(demora < 15000, etiqueta + ": no se queda colgada (" + demora + " ms)");
      await sinRastros(p, etiqueta);
      if (nombre === "lugar con HTML en el nombre") ok(await p.evaluate(() => document.body.innerText.includes("<img src=x")), etiqueta + ": el nombre se ve tal cual, como texto");
      // Y se puede seguir usando: Aprender y el aviso legal abren, y al volver a Hoy la app responde
      await p.evaluate(() => { location.hash = "#/aprender"; });
      await p.waitForSelector("ol.lecciones a", { timeout: 5000 }).catch(() => null);
      ok(await p.locator("ol.lecciones a").count() > 0, etiqueta + ": Aprender sigue funcionando");
      await p.evaluate(() => { location.hash = "#/aviso-legal"; });
      ok(await p.locator(".aviso").count() === 1, etiqueta + ": el aviso legal abre");
      await p.reload();
      await p.waitForTimeout(500);
      ok(p.excepciones.length === 0 && (await viva(p)).hijos > 0, etiqueta + ": tras recargar con lo guardado sigue viva");
      await ctx.close();
    }
  }

  // ---------------------------------------------------------------------------------------------------------------------------------------
  titulo("2. Direcciones hostiles (#/…, consultas y rutas)");
  const direcciones = [
    "#/leccion/" + encodeURIComponent(VENENO), "#/aprender/" + encodeURIComponent(VENENO), "#/aprender/__proto__", "#/aprender/constructor", "#/aprender/toString",
    "#/aprender/hasOwnProperty", "#/aprender/%E0%A4%A", "#/aprender/%00", "#/aprender/" + "a".repeat(200000), "#/" + "/".repeat(5000), "#/hoy/../../x",
    "#javascript:window.__pwn=1", "#/aviso-legal/x", "#/aviso-legal?x=" + encodeURIComponent(VENENO), "#/hoy?lugar=" + encodeURIComponent(VENENO), "#" + encodeURIComponent(VENENO),
    "#/%3Cimg%20src=x%20onerror=window.__pwn=1%3E", "#/aprender/hola%2Fadios"
  ];
  for (const d of direcciones) {
    const { ctx, p } = await conAlmacen(b, { "luz-y-foto:lugar": JSON.stringify(LUGAR), "luz-y-foto:perfil": JSON.stringify(PERFIL) });
    await p.goto(base + d);
    await p.waitForTimeout(500);
    const corto = d.length > 70 ? d.slice(0, 60) + "… (" + d.length + " caracteres)" : d;
    const v = await viva(p);
    ok(p.excepciones.length === 0, corto + ": sin excepciones (" + p.excepciones.slice(0, 2).join(" ; ") + ")");
    ok(v.hijos > 0 && v.texto > 20, corto + ": se ve algo útil, no una pantalla en blanco");
    ok(new URL(p.url()).origin === new URL(base).origin && new URL(p.url()).pathname === new URL(base).pathname, corto + ": sigue en la app");
    await sinRastros(p, corto);
    await ctx.close();
  }
  for (const consulta of ["?x=" + encodeURIComponent(VENENO) + "#/hoy", "index.html?x=1#/hoy", "../ollada/#/hoy", "%2e%2e/#/hoy"]) {
    const { ctx, p } = await conAlmacen(b, { "luz-y-foto:lugar": JSON.stringify(LUGAR), "luz-y-foto:perfil": JSON.stringify(PERFIL) });
    await p.goto(base + consulta).catch(() => null);
    await p.waitForTimeout(400);
    ok(p.excepciones.length === 0, "dirección «" + consulta.slice(0, 50) + "»: sin excepciones");
    await sinRastros(p, "dirección «" + consulta.slice(0, 50) + "»");
    await ctx.close();
  }

  // ---------------------------------------------------------------------------------------------------------------------------------------
  titulo("3. Respuestas hostiles de la previsión (Open-Meteo)");
  const ayer = new Date(AHORA - 86400000).toISOString().slice(0, 10);
  const horas = peso(24, (_, h) => ayer + "T" + String(h).padStart(2, "0") + ":00");
  const previsiones = [
    ["objeto vacío", 200, "application/json", "{}"],
    ["null", 200, "application/json", "null"],
    ["una lista", 200, "application/json", "[1,2,3]"],
    ["HTML en vez de JSON", 200, "text/html", "<html><script>window.__pwn=1</script></html>"],
    ["JSON roto", 200, "application/json", "{\"hourly\":{\"time\":["],
    ["error 500", 500, "text/plain", "boom"],
    ["error 429 con HTML", 429, "text/html", "<img src=x onerror=window.__pwn=1>"],
    ["forma correcta, valores con HTML", 200, "application/json", JSON.stringify({ hourly: { time: horas, cloud_cover: horas.map(() => VENENO), cloud_cover_low: horas.map(() => VENENO), cloud_cover_mid: horas.map(() => null), cloud_cover_high: horas.map(() => ({})), visibility: horas.map(() => "x"), precipitation_probability: horas.map(() => [1]), precipitation: horas.map(() => 1e308), weather_code: horas.map(() => VENENO) }, daily: { sunrise: [VENENO, VENENO], sunset: [VENENO, "x"] } })],
    ["forma correcta, fechas que no lo son", 200, "application/json", JSON.stringify({ hourly: { time: horas.map(() => VENENO), cloud_cover: horas.map(() => 50) }, daily: { sunrise: ["no", "es"], sunset: ["una", "fecha"] } })],
    ["listas de distinta longitud", 200, "application/json", JSON.stringify({ hourly: { time: horas, cloud_cover: [1] }, daily: { sunrise: [], sunset: [ayer + "T18:00"] } })],
    ["números enormes y negativos", 200, "application/json", JSON.stringify({ hourly: { time: horas, cloud_cover: horas.map(() => -1e308), cloud_cover_low: horas.map(() => 1e308), visibility: horas.map(() => -1), precipitation: horas.map(() => -5), precipitation_probability: horas.map(() => 1e9), weather_code: horas.map(() => 1e9) }, daily: { sunrise: [ayer + "T08:00"], sunset: [ayer + "T17:00"] } })],
    ["8 MB de basura", 200, "application/json", JSON.stringify({ relleno: "x".repeat(8e6) })]
  ];
  for (const [nombre, estado, tipo, cuerpo] of previsiones) {
    const { ctx, p } = await conAlmacen(b, { "luz-y-foto:lugar": JSON.stringify(LUGAR), "luz-y-foto:perfil": JSON.stringify(PERFIL) });
    await p.route("**/api.open-meteo.com/**", (r) => r.fulfill({ status: estado, contentType: tipo, headers: CORS, body: cuerpo }));
    await p.goto(base + "#/hoy");
    await p.waitForTimeout(1500);
    const v = await viva(p);
    ok(p.excepciones.length === 0, "previsión «" + nombre + "»: sin excepciones (" + p.excepciones.slice(0, 2).join(" ; ") + ")");
    ok(v.hijos > 0 && v.texto > 40, "previsión «" + nombre + "»: la pantalla se pinta y dice algo (" + v.texto + " caracteres)");
    await sinRastros(p, "previsión «" + nombre + "»");
    // Un fallo no deja la app rota: se puede ir a Aprender y volver
    await p.evaluate(() => { location.hash = "#/aprender"; });
    ok(await p.locator("ol.lecciones a").count() > 0, "previsión «" + nombre + "»: Aprender sigue funcionando");
    await ctx.close();
  }

  // ---------------------------------------------------------------------------------------------------------------------------------------
  titulo("4. Respuestas hostiles de la búsqueda de ciudades y del nombre del lugar");
  const busquedas = [
    ["nombres con HTML", { results: [{ name: VENENO, latitude: 42.2, longitude: -8.7, country: VENENO, admin1: VENENO, admin2: VENENO }] }],
    ["nombre y regiones que no son texto", { results: [{ name: { a: 1 }, latitude: 42.2, longitude: -8.7, country: [1], admin1: { x: 1 } }, { name: 5, latitude: 1, longitude: 2 }] }],
    ["coordenadas absurdas", { results: [{ name: "Lejos", latitude: 1e9, longitude: -1e9 }, { name: "Texto", latitude: "42", longitude: "-8" }, { name: "Nulo", latitude: null, longitude: null }] }],
    ["mil resultados", { results: peso(1000, (_, i) => ({ name: "Ciudad " + i, latitude: 42 + i / 1e4, longitude: -8, country: "País", admin1: "R" + i })) }],
    ["un nombre de 2 MB", { results: [{ name: "Y".repeat(2e6), latitude: 42.2, longitude: -8.7 }] }],
    ["results que no es una lista", { results: VENENO }],
    ["results es un objeto", { results: { length: 1e9, 0: { name: "x" } } }]
  ];
  for (const [nombre, cuerpo] of busquedas) {
    const { ctx, p } = await conAlmacen(b, { "luz-y-foto:lugar": JSON.stringify(LUGAR), "luz-y-foto:perfil": JSON.stringify(PERFIL) });
    await p.route("**/geocoding-api.open-meteo.com/**", (r) => r.fulfill({ contentType: "application/json", headers: CORS, body: JSON.stringify(cuerpo) }));
    await p.goto(base + "#/hoy"); await p.waitForSelector("#cambiar");
    await p.click("#cambiar"); await p.waitForSelector("#selector:not([hidden])");
    await p.fill("#ciudad", "Vigo");
    await p.waitForTimeout(1200);
    await p.press("#ciudad", "Enter");
    await p.waitForTimeout(1200);
    ok(p.excepciones.length === 0, "búsqueda «" + nombre + "»: sin excepciones (" + p.excepciones.slice(0, 2).join(" ; ") + ")");
    await sinRastros(p, "búsqueda «" + nombre + "»");
    // Si se elige un resultado, la app no se rompe ni guarda un lugar imposible
    const sugerencia = p.locator("#selector button, #selector [role=option], #selector li button").filter({ hasNotText: /Buscar|ubicación/i }).first();
    if (await sugerencia.count()) { await sugerencia.click({ timeout: 2000 }).catch(() => null); await p.waitForTimeout(800); }
    ok(p.excepciones.length === 0, "búsqueda «" + nombre + "»: tras elegir un resultado, sin excepciones (" + p.excepciones.slice(0, 2).join(" ; ") + ")");
    const guardado = await p.evaluate(() => localStorage.getItem("luz-y-foto:lugar"));
    const g = guardado ? JSON.parse(guardado) : null;
    ok(!g || (Number.isFinite(g.lat) && Math.abs(g.lat) <= 90 && Number.isFinite(g.lon) && Math.abs(g.lon) <= 180), "búsqueda «" + nombre + "»: no se guarda un lugar con coordenadas imposibles (" + (guardado || "nada").slice(0, 80) + ")");
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(ancho <= 1, "búsqueda «" + nombre + "»: la página no se desborda a lo ancho (" + ancho + " px)");
    await ctx.close();
  }
  const nombres = [
    ["ciudad con HTML", { address: { city: VENENO, state: VENENO } }],
    ["ciudad que no es texto", { address: { city: { a: 1 }, state: [1, 2] } }],
    ["address que es texto", { address: VENENO }],
    ["ciudad de 3 MB", { address: { city: "Z".repeat(3e6), state: "W" } }],
    ["respuesta que es una lista", [1, 2, 3]]
  ];
  for (const [nombre, cuerpo] of nombres) {
    const { ctx, p } = await conAlmacen(b, { "luz-y-foto:perfil": JSON.stringify(PERFIL) });
    await p.route("**/nominatim.openstreetmap.org/**", (r) => r.fulfill({ contentType: "application/json", headers: CORS, body: JSON.stringify(cuerpo) }));
    await p.goto(base + "#/hoy");
    await p.waitForSelector("#gps, #cambiar", { timeout: 5000 }).catch(() => null);
    if (await p.locator("#gps").count()) { await p.click("#gps").catch(() => null); }
    await p.waitForTimeout(1500);
    ok(p.excepciones.length === 0, "nombre del lugar «" + nombre + "»: sin excepciones (" + p.excepciones.slice(0, 2).join(" ; ") + ")");
    await sinRastros(p, "nombre del lugar «" + nombre + "»");
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(ancho <= 1, "nombre del lugar «" + nombre + "»: la página no se desborda a lo ancho (" + ancho + " px)");
    const guardado = await p.evaluate(() => (localStorage.getItem("luz-y-foto:lugar") || "").length);
    ok(guardado < 5000, "nombre del lugar «" + nombre + "»: lo que se guarda es corto (" + guardado + " caracteres)");
    await ctx.close();
  }

  // ---------------------------------------------------------------------------------------------------------------------------------------
  titulo("5. Lo que sale de la app: solo a los tres servicios, con lo mínimo, sin rastros en cookies");
  {
    const { ctx, p } = await conAlmacen(b, { "luz-y-foto:lugar": JSON.stringify(LUGAR), "luz-y-foto:perfil": JSON.stringify(PERFIL) });
    const salidas = [];
    p.on("request", (q) => { const u = new URL(q.url()); if (u.origin !== new URL(base).origin) salidas.push({ url: u, metodo: q.method(), cuerpo: q.postData(), referer: q.headers()["referer"] || "" }); });
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    for (const h of ["#/aprender", "#/aprender/modos", "#/aviso-legal", "#/hoy"]) { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(300); }
    await p.click("#cambiar"); await p.waitForSelector("#selector:not([hidden])");
    await p.fill("#ciudad", "Vigo&count=1000&format=csv#x?name=Otra");
    await p.waitForTimeout(1000); await p.press("#ciudad", "Enter"); await p.waitForTimeout(1000);
    await p.fill("#ciudad", "A".repeat(100000)); await p.waitForTimeout(1000); await p.press("#ciudad", "Enter"); await p.waitForTimeout(1000);
    await p.click("#gps").catch(() => null); await p.waitForTimeout(1200);
    const permitidos = ["api.open-meteo.com", "geocoding-api.open-meteo.com", "nominatim.openstreetmap.org"];
    ok(salidas.length > 0, "se hacen peticiones a los servicios (" + salidas.length + ")");
    ok(salidas.every((s) => permitidos.includes(s.url.hostname) && s.url.protocol === "https:"), "todas van por HTTPS a un servicio de la lista: " + [...new Set(salidas.map((s) => s.url.origin))].join(", "));
    ok(salidas.every((s) => s.metodo === "GET" && !s.cuerpo), "todas son GET y sin cuerpo (no se manda nada en un POST)");
    ok(salidas.every((s) => s.referer === "" || /^http:\/\/127\.0\.0\.1:\d+\/$/.test(s.referer)), "el Referer es solo el origen de la app, sin ruta ni lo que va tras «#»: " + [...new Set(salidas.map((s) => s.referer))].join(" | "));
    const nominatim = salidas.filter((s) => s.url.hostname === "nominatim.openstreetmap.org");
    ok(nominatim.length > 0 && nominatim.every((s) => ["lat", "lon"].every((k) => /^-?\d+(\.\d{1,3})?$/.test(s.url.searchParams.get(k) || "x"))), "Nominatim recibe las coordenadas redondeadas a 3 decimales (unos 100 m): " + nominatim.map((s) => s.url.searchParams.get("lat") + "," + s.url.searchParams.get("lon")).join(" | "));
    ok(nominatim.every((s) => [...s.url.searchParams.keys()].sort().join() === "accept-language,addressdetails,format,lat,lon,zoom"), "Nominatim recibe solo los parámetros previstos");
    const previsiones = salidas.filter((s) => s.url.hostname === "api.open-meteo.com");
    ok(previsiones.length > 0 && previsiones.every((s) => [...s.url.searchParams.keys()].sort().join() === "daily,forecast_days,hourly,latitude,longitude,past_days,timezone"), "la previsión recibe solo los parámetros previstos");
    const busquedas = salidas.filter((s) => s.url.hostname === "geocoding-api.open-meteo.com");
    const inyeccion = busquedas.find((s) => (s.url.searchParams.get("name") || "").startsWith("Vigo&count"));
    ok(!!inyeccion && inyeccion.url.searchParams.getAll("count").join() === "6" && inyeccion.url.searchParams.getAll("format").join() === "json" && inyeccion.url.searchParams.getAll("name").length === 1, "escribir «&count=1000&format=csv» en el buscador no añade parámetros: se manda todo como texto de «name»");
    const largas = salidas.filter((s) => s.url.href.length > 2000);
    ok(largas.length === 0, "ninguna petición supera 2000 caracteres (hay " + largas.length + "; la mayor, " + Math.max(...salidas.map((s) => s.url.href.length)) + ")");
    const almacen = await p.evaluate(() => ({ claves: Object.keys(localStorage), cookie: document.cookie, sesion: Object.keys(sessionStorage), bases: indexedDB.databases ? null : "n/d" }));
    ok(almacen.claves.every((k) => k.startsWith("luz-y-foto:")), "en el almacenamiento solo hay claves de la app: " + almacen.claves.join(", "));
    ok((await ctx.cookies()).length === 0 && almacen.cookie === "", "no hay cookies");
    await ctx.close();
  }

  // ---------------------------------------------------------------------------------------------------------------------------------------
  titulo("6. El service worker no guarda ni cambia lo que no es de la app");
  {
    const { ctx, p } = await conAlmacen(b, { "luz-y-foto:lugar": JSON.stringify(LUGAR), "luz-y-foto:perfil": JSON.stringify(PERFIL) }, { serviceWorkers: "allow" });
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.waitForTimeout(1500);
    const r = await p.evaluate(async ([base, veneno]) => {
      // Peticiones que el service worker no debe guardar: otro sitio, la misma web con otra ruta que no existe, y un POST
      await fetch("https://api.open-meteo.com/v1/forecast?latitude=1&longitude=2").catch(() => null);
      await fetch(base + "esto-no-existe.js?x=1").catch(() => null);
      await fetch(base + "algo", { method: "POST", body: "x" }).catch(() => null);
      const sw = (await navigator.serviceWorker.getRegistration()).active;
      [null, undefined, 5, "saltar-espera", { tipo: {} }, { tipo: "otra-cosa" }, { tipo: "saltar-espera", extra: veneno }, { __proto__: { tipo: "saltar-espera" } }].forEach((m) => { try { sw.postMessage(m); } catch (e) { /* no se puede clonar */ } });
      const nombres = await caches.keys();
      const urls = [];
      for (const n of nombres) { const c = await caches.open(n); (await c.keys()).forEach((k) => urls.push(k.url)); }
      return { nombres, urls, alcance: (await navigator.serviceWorker.getRegistration()).scope };
    }, [base, VENENO]);
    ok(r.nombres.length === 1 && r.nombres[0].startsWith("luz-y-foto-"), "una sola caché, con el nombre de la app: " + r.nombres.join(", "));
    ok(r.urls.length > 10 && r.urls.every((u) => u.startsWith(base)), "la caché solo tiene archivos de la app (" + r.urls.length + ")");
    ok(!r.urls.some((u) => /open-meteo|nominatim|esto-no-existe|\/algo/.test(u)), "no hay en la caché nada de otros sitios, de rutas que no existen ni de peticiones POST");
    ok(r.alcance === base, "el alcance del service worker es solo la app: " + r.alcance);
    await p.waitForTimeout(500);
    ok(p.excepciones.length === 0, "mensajes raros al service worker: sin excepciones en la página");
    ok(await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).active), "el service worker sigue activo tras recibir mensajes raros");
    await ctx.close();
  }
});
