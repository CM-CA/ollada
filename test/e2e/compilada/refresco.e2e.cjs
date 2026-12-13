// Al volver a la app tras un rato (o tras días, si se quedó abierta en segundo plano) se pide otra previsión: antes se quedaba con la
// del viernes y enseñaba, por ejemplo, la luna de hace dos noches. Solo existe en la versión compilada.
//
// Antes: npm run build
// Ejecutar: node test/e2e/compilada/refresco.e2e.cjs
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
const A = "**/api.open-meteo.com/**";
const aviso = "[data-testid=aviso-sin-conexion]";
const estado = (p) => p.locator("#estado").innerText();
const en = (p, iso) => p.clock.setSystemTime(new Date(iso));
// Lo que hace el navegador al volver a la app (o al dejarla): cambia la visibilidad y avisa. `veces`: avisos seguidos.
const cambiarVisibilidad = (p, valor, veces = 1) => p.evaluate(([v, n]) => {
  Object.defineProperty(document, "visibilityState", { value: v, configurable: true });
  for (let i = 0; i < n; i++) document.dispatchEvent(new Event("visibilitychange"));
}, [valor, veces]);
const esperar = (p, ms = 400) => p.waitForTimeout(ms);

ejecutar("refresco", async ({ b, base }) => {
  const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR }); // 19 de noviembre de 2026, 15:00
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");

  titulo("recién abierta: una sola petición");
  ok(p.llamadas.forecast === 1, "peticiones: " + p.llamadas.forecast);
  ok(/^Previsión de las 15:0\d · /.test(await estado(p)), "estado: " + await estado(p));

  titulo("vuelve a los 20 minutos: la previsión aún vale y no se pide otra");
  await en(p, "2026-11-19T15:20:00+01:00"); await cambiarVisibilidad(p, "visible"); await esperar(p);
  ok(p.llamadas.forecast === 1, "peticiones: " + p.llamadas.forecast);
  ok(/Previsión de las 15:0\d/.test(await estado(p)), "estado: " + await estado(p));

  titulo("vuelve a la hora y cinco: se pide otra y se ve la hora nueva");
  await en(p, "2026-11-19T16:05:00+01:00"); await cambiarVisibilidad(p, "visible");
  await p.waitForFunction(() => /Previsión de las 16:0\d/.test(document.querySelector("#estado").textContent), null, { timeout: 5000 }).catch(() => {});
  ok(p.llamadas.forecast === 2, "peticiones: " + p.llamadas.forecast);
  ok(/^Previsión de las 16:0\d · /.test(await estado(p)), "estado: " + await estado(p));
  ok(await p.locator(".veredicto").isVisible(), "el panel sigue a la vista");

  titulo("al dejar la app (pasa a segundo plano) no se pide nada");
  await en(p, "2026-11-19T19:00:00+01:00"); await cambiarVisibilidad(p, "hidden"); await esperar(p);
  ok(p.llamadas.forecast === 2, "peticiones: " + p.llamadas.forecast);

  titulo("se queda abierta dos días y se vuelve a ella, con varios avisos seguidos: una sola petición y el día de hoy");
  const antes = await p.locator(".dias button").first().innerText();
  await en(p, "2026-11-21T12:00:00+01:00"); await cambiarVisibilidad(p, "visible", 3);
  await p.waitForFunction(() => /Previsión de las 12:0\d/.test(document.querySelector("#estado").textContent), null, { timeout: 5000 }).catch(() => {});
  ok(p.llamadas.forecast === 3, "peticiones: " + p.llamadas.forecast + " (tres avisos seguidos, una petición)");
  ok(/^Previsión de las 12:0\d · /.test(await estado(p)), "estado: " + await estado(p));
  const despues = await p.locator(".dias button").first().innerText();
  ok(/21/.test(despues) && !/21/.test(antes), "el primer día pasa de «" + antes.replace(/\s+/g, " ") + "» a «" + despues.replace(/\s+/g, " ") + "»");

  titulo("vuelve sin red: se queda la previsión que había, con su aviso");
  await p.route(A, (r) => r.abort("internetdisconnected"));
  await en(p, "2026-11-21T13:30:00+01:00"); await cambiarVisibilidad(p, "visible");
  await p.waitForSelector(aviso, { timeout: 5000 }).catch(() => {});
  ok(p.llamadas.forecast === 3 && await p.locator(aviso).isVisible(), "aviso de previsión guardada");
  ok(await p.locator(".veredicto").isVisible(), "el panel sigue a la vista");

  // Sin red el navegador anota él mismo la petición abortada; eso no es un fallo de la app
  const errores = p.errores.filter((e) => !/ERR_INTERNET_DISCONNECTED/.test(e));
  ok(errores.length === 0, "sin errores en consola: " + errores.join(" | "));
  await ctx.close();
});
