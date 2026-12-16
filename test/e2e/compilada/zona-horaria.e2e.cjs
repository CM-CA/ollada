// Las horas son las del lugar elegido, no las del teléfono. El teléfono está en Nueva York y el lugar es Vigo: la pantalla debe
// decir lo mismo que con el teléfono en Madrid (la puesta a las 18:10, la luna sale a las 15:10…), y el cielo ser el de la tarde de Vigo.
//
// Ejecutar: node test/e2e/compilada/zona-horaria.e2e.cjs   (antes: npm run build)
"use strict";
const { LUGAR, nuevaPagina, simulada, ok, titulo, ejecutar } = require("../ayudas.cjs");

const PERFIL = { equipo: "camara", marca: "canon", objetivos: ["tele"], tripode: "aveces", nivel: "defiendo", respondidas: ["equipo", "marca", "objetivos", "tripode", "nivel"] };
const texto = async (p, sel) => (await p.locator(sel).first().innerText()).replace(/\s+/g, " ").trim();

// Lo que se ve en Hoy con un teléfono en `zona`: el estado, la luz de hoy, la luna, el cielo de la cabecera y los días
async function verHoy(b, base, zona) {
  const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, zona });
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  const r = { estado: await texto(p, "#estado"), luz: await texto(p, ".luz-de-hoy .horas"), dias: await texto(p, ".dias"), cielo: await p.locator("header.cabecera img.cielo").first().getAttribute("src") };
  await p.locator("[role=tab]").last().click(); await p.waitForSelector("dl.sale");
  r.luna = await texto(p, "dl.sale");
  r.noche = await texto(p, "#panel");
  r.errores = p.errores;
  await ctx.close();
  return r;
}

ejecutar("zona-horaria", async ({ b, base }) => {
  const madrid = await verHoy(b, base, "Europe/Madrid");
  const nuevaYork = await verHoy(b, base, "America/New_York");

  titulo("con el teléfono en Madrid (la referencia)");
  ok(/Previsión de las 15:00 · Europe\/Madrid/.test(madrid.estado), "estado: " + madrid.estado);
  ok(/17:27 .*18:10 .*18:40/.test(madrid.luz), "luz de hoy: " + madrid.luz);

  titulo("con el teléfono en Nueva York, el mismo lugar se ve igual");
  ok(nuevaYork.estado === madrid.estado, "estado: «" + nuevaYork.estado + "» (en Madrid: «" + madrid.estado + "»)");
  ok(nuevaYork.luz === madrid.luz, "luz de hoy: «" + nuevaYork.luz + "» (en Madrid: «" + madrid.luz + "»)");
  ok(nuevaYork.dias === madrid.dias, "días: «" + nuevaYork.dias + "»");
  ok(nuevaYork.luna === madrid.luna, "luna: «" + nuevaYork.luna + "» (en Madrid: «" + madrid.luna + "»)");
  ok(nuevaYork.noche === madrid.noche, "todo el panel de la noche (brújula, mejor hora, horas con la luna alta) es igual"
    + (nuevaYork.noche === madrid.noche ? "" : ":\n  NY: " + nuevaYork.noche.slice(0, 300) + "\n  MAD: " + madrid.noche.slice(0, 300)));
  ok(nuevaYork.cielo === madrid.cielo, "cielo de la cabecera: " + nuevaYork.cielo);
  ok(nuevaYork.errores.length === 0, "sin errores: " + nuevaYork.errores.join(";"));
});
