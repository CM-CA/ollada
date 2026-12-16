// Los datos de la previsión («Qué pesa en la nota», «Capas de nubes» y las horas) van plegados en «Ver los datos de la previsión»:
// la pantalla Hoy empieza por la decisión y la receta, y quien quiere los números los tiene a un toque. No se quita nada.
// Si se abren, siguen abiertos al cambiar de día o de pestaña (como la receta).
//
// Ejecutar: node test/e2e/compilada/datos-plegados.e2e.cjs   (antes: npm run build)
"use strict";
const { LUGAR, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");

const PERFIL = { equipo: "camara", marca: "canon", objetivos: ["tele"], tripode: "aveces", nivel: "defiendo", respondidas: ["equipo", "marca", "objetivos", "tripode", "nivel"] };
const visible = (p, texto) => p.locator("#panel h3", { hasText: texto }).first().isVisible().catch(() => false);
const pestana = (p, i) => p.locator("[role=tab]").nth(i).click();

ejecutar("datos-plegados", async ({ b, base }) => {
  titulo("Atardecer: los datos empiezan plegados y se abren con un toque");
  let { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  await pestana(p, 1); await p.waitForTimeout(200);
  const plegable = p.locator("#panel details#datos");
  ok(await plegable.count() === 1, "hay un plegable de datos en el panel");
  ok(await plegable.evaluate((d) => !d.open).catch(() => false), "empieza cerrado");
  ok((await p.locator("#panel details#datos > summary").innerText().catch(() => "")).trim() === "Ver los datos de la previsión", "se llama «Ver los datos de la previsión»");
  ok(await p.locator(".veredicto").isVisible() && await p.locator("details.receta").isVisible(), "la decisión y la receta se ven");
  ok(!(await visible(p, "Qué pesa en la nota")) && !(await visible(p, "Horas analizadas")), "las tablas no se ven");
  await p.locator("#panel details#datos > summary").click().catch(() => {});
  ok(await visible(p, "Qué pesa en la nota") && await visible(p, "Capas de nubes") && await visible(p, "Horas analizadas"), "al abrirlo se ven las tres partes");
  await p.locator(".dias button").nth(1).click(); await p.waitForTimeout(200);
  ok(await visible(p, "Qué pesa en la nota"), "siguen abiertos al cambiar de día");
  await pestana(p, 2); await p.waitForTimeout(200);
  ok(await visible(p, "Horas con la luna alta"), "y al pasar a Noche");
  await ctx.close();

  titulo("Noche: también plegados de entrada");
  ({ ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR }));
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  await pestana(p, 2); await p.waitForTimeout(200);
  ok(await p.locator("#panel details#datos").count() === 1 && !(await visible(p, "Horas con la luna alta")), "las horas con la luna alta no se ven");
  ok(await p.locator(".luna-cab").isVisible(), "la fase, la salida y la puesta de la luna sí");
  ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
  await ctx.close();

  titulo("en inglés");
  ({ ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, locale: "en-US" }));
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  await pestana(p, 1); await p.waitForTimeout(200);
  ok((await p.locator("#panel details#datos > summary").innerText().catch(() => "")).trim() === "See the forecast data", "«See the forecast data»");
  await ctx.close();
});
