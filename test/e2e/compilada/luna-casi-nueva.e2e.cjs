// Luna casi nueva (menos del 12 % iluminada): la pestaña Noche dice «Sin luna esta noche» y no enseña lo que no sirve para una luna que no se
// ve (la brújula, la receta y el consejo de «luna fina»); en su lugar enlaza a la lección de las estrellas. Con más luna todo sigue donde estaba.
//
// Ejecutar: node test/e2e/compilada/luna-casi-nueva.e2e.cjs   (antes: npm run build)
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, LUGAR, simulada, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");

const dist = path.join(RAIZ, "dist");
if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.log("FALLA: no hay dist/. Compila antes con: npm run build");
  process.exit(1);
}

const PERFIL = { equipo: "camara", marca: "canon", objetivos: ["tele"], tripode: "aveces", nivel: "defiendo", respondidas: ["equipo", "marca", "objetivos", "tripode", "nivel"] };

// La previsión simulada (17-21 de nov) corrida 24 días, a diciembre, y con el cielo despejado: así el 11 de diciembre hay luna del 6 %
// y el 13 la del 17 %
const DIAS = 24;
const aDiciembre = () => {
  const mover = (txt) => { const d = new Date(txt.slice(0, 10) + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + DIAS); return d.toISOString().slice(0, 10) + txt.slice(10); };
  const d = simulada();
  for (const k of Object.keys(d.hourly)) if (/cloud|precip|rain|prob/.test(k)) d.hourly[k] = d.hourly[k].map(() => 0);
  d.hourly.visibility = d.hourly.visibility.map(() => 40000);
  d.hourly.time = d.hourly.time.map(mover);
  d.daily.time = d.daily.time.map(mover);
  for (const k of Object.keys(d.daily)) if (k !== "time" && typeof d.daily[k][0] === "string") d.daily[k] = d.daily[k].map(mover);
  return d;
};

const abrirNoche = async (b, base, fecha) => {
  const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, fecha });
  await p.route("**/api.open-meteo.com/**", (r) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(aDiciembre()) }));
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  await p.click("[data-tab=luna]"); await p.waitForSelector(".luna-cab");
  return { ctx, p };
};
const hay = (p, selector) => p.locator(selector).count().then((n) => n > 0);
const texto = (p, selector) => p.locator(selector).first().innerText().then((t) => t.replace(/\s+/g, " ").trim());

ejecutar("luna-casi-nueva", async ({ b, base }) => {
  titulo("A: viernes 11 de diciembre, 18:15 (luna creciente del 6 %): sin luna esta noche");
  {
    const { ctx, p } = await abrirNoche(b, base, "2026-12-11T18:15:00+01:00");
    const veredicto = await texto(p, ".veredicto");
    ok(/sin luna esta noche/i.test(veredicto) && /casi nueva/.test(veredicto), "el veredicto dice «Sin luna esta noche» y «casi nueva»: " + veredicto);
    ok(/Creciente/.test(await texto(p, ".luna-nombre")) && /6 %/.test(await texto(p, ".luna-detalle")), "la luna de la cabecera sigue ahí, con su fase y su porcentaje: " + await texto(p, ".luna-cab p"));
    ok(!(await hay(p, "#panel .brujula-bloque")), "no hay brújula");
    ok(!(await hay(p, "#receta")) && !(await hay(p, "details.receta")), "no hay receta");
    ok(!(await hay(p, "#panel .consejo")), "no hay consejo de fase («buena para una luna fina…»)");
    ok(await hay(p, "#sinLuna"), "hay un enlace a una lección");
    ok((await p.locator("#sinLuna").getAttribute("href")) === "#/aprender/fotografia-nocturna", "el enlace va a Noche y larga exposición: " + await p.locator("#sinLuna").getAttribute("href"));
    ok(/Esta noche, mejor las estrellas/.test(await texto(p, "#sinLuna")) && /Noche y larga exposición/.test(await texto(p, "#sinLuna")), "el enlace dice qué es: " + await texto(p, "#sinLuna"));
    ok(/Sale/.test(await texto(p, "dl.sale")), "la hora de salida y de puesta se siguen viendo");
    await p.click("#sinLuna"); await p.waitForSelector("h1, h2");
    ok(/#\/aprender\/fotografia-nocturna$/.test(p.url()), "al pulsarlo se abre la lección: " + p.url());
    ok(p.errores.length === 0, "sin errores en consola: " + p.errores.join(" | "));
    await ctx.close();
  }

  titulo("B: domingo 13 de diciembre, 12:34 (luna creciente del 17 %): todo como siempre");
  {
    const { ctx, p } = await abrirNoche(b, base, "2026-12-13T12:34:00+01:00");
    const veredicto = await texto(p, ".veredicto");
    ok(!/sin luna esta noche/i.test(veredicto) && !/casi nueva/.test(veredicto), "tiene semáforo: " + veredicto);
    ok(await hay(p, "#panel .brujula-bloque"), "hay brújula");
    ok(await hay(p, "details.receta"), "hay receta");
    ok(await hay(p, "#panel .consejo"), "hay consejo de fase");
    ok(!(await hay(p, "#sinLuna")), "no hay enlace a las estrellas");
    ok(p.errores.length === 0, "sin errores en consola: " + p.errores.join(" | "));
    await ctx.close();
  }
});
