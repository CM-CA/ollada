// Sin previsión y sin nada guardado (la primera visita sin red, el servicio caído o colgado): la pantalla explica el motivo con
// palabras (no «Failed to fetch»), deja reintentar y enseña lo que no necesita red, el sol y la luna, que se calculan en el móvil.
//
// Ejecutar: node test/e2e/compilada/sin-prevision.e2e.cjs   (antes: npm run build)
"use strict";
const { LUGAR, nuevaPagina, ok, titulo, ejecutar, simulada } = require("../ayudas.cjs");

const API = "**/api.open-meteo.com/**";
const BLOQUE = "[data-testid=sin-prevision]";
const texto = async (p, sel) => (await p.locator(sel).first().innerText()).replace(/\s+/g, " ").trim();
const estado = (p) => texto(p, "#estado");
const esperarEstado = (p, re) => p.waitForFunction((fuente) => new RegExp(fuente).test(document.getElementById("estado").innerText), re.source, { timeout: 20000 });

ejecutar("sin-prevision", async ({ b, base }) => {
  titulo("primera visita sin red: motivo en palabras, sol y luna, y reintentar");
  let { ctx, p } = await nuevaPagina(b, { permisos: false, perfil: require("../ayudas.cjs").PERFIL, lugar: LUGAR });
  await p.route(API, (r) => r.abort("internetdisconnected"));
  await p.goto(base + "#/hoy");
  await esperarEstado(p, /no hay conexión/);
  const e = await estado(p);
  ok(/No se ha podido cargar la previsión/.test(e) && !/Failed to fetch|fetch/i.test(e), "el estado lo dice con palabras: " + e);
  await p.waitForSelector(BLOQUE);
  const bloque = await texto(p, BLOQUE);
  // El 19 de noviembre de 2026 en Vigo: amanecer hacia las 8:3x y puesta a las 18:10 (la misma que da el panel con previsión)
  ok(/Amanecer 08:3\d/.test(bloque), "da el amanecer: " + bloque);
  ok(/Puesta de sol 18:10/.test(bloque), "da la puesta, la misma que con previsión: " + bloque);
  ok(/Hora dorada \d\d:\d\d/.test(bloque) && /hora azul \d\d:\d\d/i.test(bloque), "y la hora dorada y la azul");
  ok(/Gibosa creciente/.test(bloque) && /iluminada/.test(bloque), "da la fase de la luna: " + bloque);
  ok(/Sale \d\d:\d\d/.test(bloque) && /Se pone \d\d:\d\d/.test(bloque), "y cuándo sale y se pone");
  ok(await p.locator(".veredicto").count() === 0, "no inventa un semáforo");
  ok(await p.locator(BLOQUE + " button[data-accion=reintentar]").count() === 1, "tiene botón de reintentar");

  // Vuelve la red: reintentar trae la previsión y el bloque desaparece
  await p.unroute(API);
  await p.route(API, (r) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(simulada()) }));
  await p.click(BLOQUE + " button[data-accion=reintentar]");
  await p.waitForSelector(".veredicto");
  ok(await p.locator(BLOQUE).count() === 0, "con la previsión ya no está el bloque");
  ok(/Previsión de las/.test(await estado(p)), "y el estado es el normal: " + await estado(p));
  ok(p.errores.every((x) => /net::ERR_INTERNET_DISCONNECTED/.test(x)), "sin errores propios: " + p.errores.join(";"));
  await ctx.close();

  titulo("el servicio responde con un error: se dice cuál");
  ({ ctx, p } = await nuevaPagina(b, { permisos: false, perfil: require("../ayudas.cjs").PERFIL, lugar: LUGAR }));
  await p.route(API, (r) => r.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "fallo" }));
  await p.goto(base + "#/hoy");
  await esperarEstado(p, /ha fallado/);
  ok(/HTTP 500/.test(await estado(p)), "estado: " + await estado(p));
  ok(await p.locator(BLOQUE).count() === 1, "y enseña el sol y la luna igualmente");
  await ctx.close();

  titulo("el servicio no contesta: a los 15 s se abandona y se explica");
  ({ ctx, p } = await nuevaPagina(b, { permisos: false, perfil: require("../ayudas.cjs").PERFIL, lugar: LUGAR }));
  await p.route(API, () => { /* no contesta nunca */ });
  await p.goto(base + "#/hoy");
  await p.clock.runFor(10000);
  ok(/Consultando/.test(await estado(p)), "a los 10 s aún espera: " + await estado(p));
  await p.clock.runFor(6000);
  await esperarEstado(p, /no contesta/);
  ok(await p.locator(BLOQUE).count() === 1, "pasado el límite: " + await estado(p));
  await ctx.close();

  titulo("en inglés");
  ({ ctx, p } = await nuevaPagina(b, { permisos: false, perfil: require("../ayudas.cjs").PERFIL, lugar: LUGAR, locale: "en-US" }));
  await p.route(API, (r) => r.abort("internetdisconnected"));
  await p.goto(base + "#/hoy");
  await esperarEstado(p, /no connection/);
  await p.waitForSelector(BLOQUE);
  ok(/Sunset \d\d:\d\d [AP]M|Sunset \d\d:\d\d/.test(await texto(p, BLOQUE)), "bloque en inglés: " + await texto(p, BLOQUE));
  await ctx.close();
});
