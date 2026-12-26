// La primera visita: mientras no hay previsión (no se ha elegido lugar, o no hay red) no salen las pestañas Amanecer, Atardecer y
// Luna, que no tendrían nada debajo. Salen en cuanto llega la previsión. Y la cabecera no enseña el nombre técnico de la zona
// («Europe/Madrid»): solo nombra el lugar («hora de Vigo») cuando su hora no es la del teléfono.
//
// Ejecutar: node test/e2e/compilada/primera-visita.e2e.cjs   (antes: npm run build)
"use strict";
const { LUGAR, PERFIL, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");

const estado = async (p) => (await p.locator("#estado").innerText()).trim();

ejecutar("primera-visita", async ({ b, base }) => {
  titulo("sin lugar todavía: no hay pestañas; al elegir uno, salen");
  let { ctx, p } = await nuevaPagina(b, { permisos: false });
  await p.goto(base + "#/hoy");
  await p.waitForSelector("#ciudad", { state: "visible" });
  await p.waitForTimeout(500);
  ok(await p.locator("#tabs").count() === 0, "sin previsión no hay pestañas (" + await p.locator("#tabs").count() + ")");
  await p.fill("#ciudad", "Vigo");
  await p.press("#ciudad", "Enter");
  await p.click("#selector li button[data-i='0']");
  await p.click("[data-asis=saltar-todo]");
  await p.waitForSelector(".veredicto");
  ok(await p.locator("#tabs [role=tab]").count() === 3, "con la previsión salen las tres pestañas");
  await ctx.close();

  titulo("sin red y sin nada guardado: tampoco hay pestañas (está el sol y la luna)");
  ({ ctx, p } = await nuevaPagina(b, { permisos: false, perfil: PERFIL, lugar: LUGAR }));
  await p.route("**/api.open-meteo.com/**", (r) => r.abort("internetdisconnected"));
  await p.goto(base + "#/hoy"); await p.waitForSelector("[data-testid=sin-prevision]");
  ok(await p.locator("#tabs").count() === 0, "sin pestañas");
  await ctx.close();

  titulo("la cabecera: sin «Europe/Madrid»; «hora de Vigo» solo si la hora del teléfono es otra");
  ({ ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR }));
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  ok(await estado(p) === "Previsión de las 15:00", "teléfono en Madrid: «" + await estado(p) + "»");
  await ctx.close();
  ({ ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, zona: "America/New_York" }));
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  ok(await estado(p) === "Previsión de las 15:00, hora de Vigo", "teléfono en Nueva York: «" + await estado(p) + "»");
  await ctx.close();
  ({ ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, zona: "America/New_York", locale: "en-US" }));
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  ok(await estado(p) === "Forecast from 03:00 PM, Vigo time", "en inglés: «" + await estado(p) + "»");
  await ctx.close();
});
