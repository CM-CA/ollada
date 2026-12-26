"use strict";
const path = require("node:path");
const { nuevaPagina, ejecutar, ok, PERFIL, LUGAR, RAIZ } = require("../ayudas.cjs");

ejecutar("diario", async ({ b, base }) => {
  const { ctx, p } = await nuevaPagina(b, {
    lugar: LUGAR, perfil: PERFIL, permisos: false, viewport: { width: 360, height: 800 }, serviceWorkers: "allow"
  });
  p.setDefaultTimeout(9000);
  await p.goto(base);
  await p.waitForSelector(".veredicto");
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.click(".marca .diario");
  await p.click(".registro .principal");
  await p.waitForSelector("dialog[open]");
  ok(await p.inputValue("[name=lugar]") === LUGAR.nombre, "Conserva el lugar planificado");
  ok(await p.inputValue("[name=fecha]") === "2026-11-19", "Conserva el día de la previsión");
  ok((await p.inputValue("[name=equipo]")).includes("Canon"), "Recupera el equipo");
  ok(await p.inputValue("[name=ajustes]") === "", "Las sugerencias no se dan por utilizadas");
  const plan = await p.innerText("dialog .prevision");
  ok(plan.includes("Nubes") && plan.includes("18:"), "Incluye tiempo y hora del evento");
  await p.locator("dialog [type=file]").setInputFiles(path.join(RAIZ, "src/portadas/faro.webp"));
  await p.waitForSelector("dialog canvas");
  await p.click("dialog[open] [aria-pressed]:first-child");
  await p.fill("[name=notas]", "Se abrieron las nubes");
  await p.click("dialog [type=submit]");
  await p.waitForSelector(".registro .borrar");
  await ctx.setOffline(true);
  await p.reload();
  await p.waitForSelector(".fila");
  ok((await p.innerText(".fila")).includes("Acertó"), "La valoración se conserva sin conexión");
  await p.click(".fila");
  await p.waitForFunction(() => document.querySelector(".registro canvas")?.width > 300);
  ok(await p.innerText(".notas") === "Se abrieron las nubes" && await p.innerText(".prevision") === plan,
    "Conserva la foto, las notas y el pronóstico original al recargar");
  await p.click("header .editar");
  await p.click("dialog .opcionesDiario button:last-child");
  await p.click("dialog .atras");
  ok(await p.isVisible(".registro canvas"), "Cancelar conserva la foto original");
  await p.click("header .editar");
  await p.fill("[name=fecha]", "2026-11-20");
  ok(await p.isVisible("dialog[open] [role=status]") && !await p.isVisible("dialog .prevision"), "Otro día desvincula la previsión");
  await p.fill("[name=fecha]", "2026-11-19");
  await p.fill("[name=notas]", "Volver al amanecer");
  await p.click("dialog [type=submit]");
  await p.waitForSelector("dialog[open]", { state: "detached" });
  ok(await p.innerText(".notas") === "Volver al amanecer", "Edita sin duplicar la salida");
  p.once("dialog", d => d.accept());
  await p.click(".registro .borrar");
  await p.waitForSelector(".vacio");
  ok(!p.errores.length, "Sin errores de navegador: " + p.errores.join(", "));
  await ctx.close();

  const { p: en, ctx: otro } = await nuevaPagina(b, { locale: "en-US", permisos: false, viewport: { width: 320, height: 700 } });
  en.setDefaultTimeout(7500);
  await en.goto(base + "#/diario");
  await en.click(".registro .principal");
  await en.fill("[name=lugar]", "Bouzas");
  ok((await en.innerText("dialog[open]")).includes("No linked forecast"), "Permite anotar sin planificar en inglés");
  ok(await en.$eval("dialog[open]", d => d.scrollWidth <= d.clientWidth), "El formulario cabe en 320 px");
  await en.click("dialog [type=submit]");
  await en.waitForSelector(".registro .borrar");
  ok(await en.innerText("h1") === "Bouzas" && !en.errores.length, "Guarda sin ubicación previa, equipo ni foto");
  await otro.close();
});
