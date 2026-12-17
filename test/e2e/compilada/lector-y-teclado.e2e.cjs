// Lector de pantalla y teclado en lo principal (revisión de accesibilidad del 16 dic 2026, prioridad alta):
//  - al cambiar de pestaña o de día, el lector oye una frase corta («Atardecer, hoy: posible, pero incierto. 64 de 100 puntos.»),
//    no el panel entero: el panel ya no es una región que se anuncia sola;
//  - las pestañas funcionan como pestañas: las flechas, Inicio y Fin cambian de pestaña; solo la elegida es parada del tabulador,
//    y el panel se llama como su pestaña;
//  - los términos del glosario dicen si están abiertos y su definición se anuncia al abrirla.
//
// Ejecutar: node test/e2e/compilada/lector-y-teclado.e2e.cjs   (antes: npm run build)
"use strict";
const { LUGAR, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");

const PERFIL = { equipo: "camara", marca: "canon", objetivos: ["tele"], tripode: "aveces", nivel: "defiendo", respondidas: ["equipo", "marca", "objetivos", "tripode", "nivel"] };
const LECCION = "la-rueda-de-modos";

const aviso = (p) => p.evaluate(() => { const a = document.getElementById("aviso-panel"); return a ? a.textContent.trim() : ""; });
const elegida = (p) => p.evaluate(() => { const t = document.querySelector("[role=tab][aria-selected=true]"); return t && t.id; });
const enFoco = (p) => p.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.tagName) + (a.getAttribute("role") ? "[" + a.getAttribute("role") + "]" : "") + (a.closest("#dias") ? " en #dias" : "") : null; });
// Lo que tienen las regiones que se anuncian solas (aria-live o role status/alert/log) y no están ocultas
const regionesVivas = (p) => p.evaluate(() => [...document.querySelectorAll("[aria-live],[role=status],[role=alert],[role=log]")]
  .filter((e) => !e.closest("[hidden]") && e.getAttribute("aria-live") !== "off")
  .map((e) => ({ id: e.id || e.className, palabras: e.textContent.trim() ? e.textContent.trim().split(/\s+/).length : 0, dentroDelPanel: !!e.closest("#panel"), panel: e.id === "panel" || !!e.querySelector("#panel") })));

ejecutar("lector-y-teclado", async ({ b, base }) => {
  const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");

  titulo("al cambiar de pestaña o de día se anuncia una frase corta, no el panel entero");
  ok(await p.$eval("#panel", (e) => !e.hasAttribute("aria-live") && !e.closest("[aria-live]")), "el panel no es una región que se anuncie sola");
  ok(!(await regionesVivas(p)).some((r) => r.panel), "ninguna región que se anuncia contiene el panel: " + JSON.stringify(await regionesVivas(p)));
  const caja = await p.evaluate(() => { const a = document.getElementById("aviso-panel"); if (!a) return null; const r = a.getBoundingClientRect(); return { rol: a.getAttribute("role"), w: r.width, h: r.height }; });
  ok(caja && caja.rol === "status", "hay un aviso con role=status (" + JSON.stringify(caja) + ")");
  ok(caja && caja.w <= 1 && caja.h <= 1, "y no se ve: es solo para el lector (" + JSON.stringify(caja) + ")");
  ok(await aviso(p) === "Atardecer, hoy: posible, pero incierto. 64 de 100 puntos.", "al abrir: «" + await aviso(p) + "»");
  await p.click("#tab-amanecer");
  ok(await aviso(p) === "Amanecer, mañana: poco probable. 33 de 100 puntos.", "al tocar Amanecer: «" + await aviso(p) + "»");
  await p.click("#dias button[data-i='1']");
  ok(await aviso(p) === "Amanecer, sábado: poco probable. 33 de 100 puntos.", "al tocar el sábado: «" + await aviso(p) + "»");
  await p.click("#tab-luna");
  ok(await aviso(p) === "Noche, hoy: poco probable. Mejor hora, las 19:00, con nubes al 83 %.", "al tocar Noche: «" + await aviso(p) + "»");
  ok((await aviso(p)).split(/\s+/).length <= 15, "es corta (" + (await aviso(p)).split(/\s+/).length + " palabras)");

  titulo("las pestañas, con el teclado");
  await p.click("#tab-atardecer");
  const tabs = await p.$$eval("[role=tab]", (ts) => ts.map((t) => ({ id: t.id, tabindex: t.getAttribute("tabindex"), controla: t.getAttribute("aria-controls"), elegida: t.getAttribute("aria-selected") === "true" })));
  ok(tabs.every((t) => t.controla === "panel"), "cada pestaña dice que controla el panel (aria-controls): " + JSON.stringify(tabs));
  ok(tabs.filter((t) => t.tabindex === "0").length === 1 && tabs.find((t) => t.tabindex === "0").elegida && tabs.filter((t) => !t.elegida).every((t) => t.tabindex === "-1"),
    "solo la pestaña elegida es parada del tabulador: " + JSON.stringify(tabs));
  ok(await p.$eval("#panel", (e) => e.getAttribute("aria-labelledby")) === "tab-atardecer", "el panel se llama como su pestaña (aria-labelledby)");
  ok(await p.getByRole("tabpanel", { name: "Atardecer" }).count() === 1, "el lector lo llama «Atardecer»");
  await p.focus("#tab-atardecer");
  await p.keyboard.press("ArrowRight");
  ok(await elegida(p) === "tab-luna" && await enFoco(p) === "tab-luna[tab]", "→ pasa a Noche y la elige (" + await elegida(p) + ", foco " + await enFoco(p) + ")");
  ok(await p.getByRole("tabpanel", { name: "Noche" }).count() === 1, "y el panel pasa a llamarse «Noche»");
  ok(await aviso(p) === "Noche, hoy: poco probable. Mejor hora, las 19:00, con nubes al 83 %.", "y se anuncia su frase");
  await p.keyboard.press("ArrowRight");
  ok(await elegida(p) === "tab-amanecer" && await enFoco(p) === "tab-amanecer[tab]", "→ desde la última vuelve a la primera (" + await elegida(p) + ")");
  await p.keyboard.press("ArrowLeft");
  ok(await elegida(p) === "tab-luna" && await enFoco(p) === "tab-luna[tab]", "← desde la primera va a la última (" + await elegida(p) + ")");
  await p.keyboard.press("Home");
  ok(await elegida(p) === "tab-amanecer" && await enFoco(p) === "tab-amanecer[tab]", "Inicio va a la primera (" + await elegida(p) + ")");
  await p.keyboard.press("End");
  ok(await elegida(p) === "tab-luna" && await enFoco(p) === "tab-luna[tab]", "Fin va a la última (" + await elegida(p) + ")");
  await p.keyboard.press("Tab");
  ok(/en #dias$/.test(await enFoco(p) || ""), "el tabulador sale de las pestañas y va al primer día, sin pasar por las otras pestañas (" + await enFoco(p) + ")");
  await p.keyboard.press("Shift+Tab");
  ok(await enFoco(p) === "tab-luna[tab]", "y con mayúsculas + tabulador vuelve a la pestaña elegida (" + await enFoco(p) + ")");
  await p.keyboard.press("Enter");
  ok(await elegida(p) === "tab-luna", "Intro en la pestaña elegida no cambia nada");

  titulo("los términos del glosario dicen si están abiertos y su definición se anuncia (en una lección)");
  await p.goto(base + "#/aprender/" + LECCION); await p.waitForSelector("button.termino");
  const ids = await p.$$eval("[id]", (es) => es.map((e) => e.id));
  ok(new Set(ids).size === ids.length, "no hay identificadores repetidos en la página (" + ids.length + ")");
  const estados = await p.$$eval("button.termino", (bs) => bs.map((t) => ({ exp: t.getAttribute("aria-expanded"), controla: t.getAttribute("aria-controls"), existe: !!document.getElementById(t.getAttribute("aria-controls") || "-") })));
  ok(estados.length > 2 && estados.every((e) => e.exp === "false" && e.existe), "cada término dice que está cerrado y qué controla: " + JSON.stringify(estados.slice(0, 3)));
  const terminos = p.locator("button.termino");
  const primero = terminos.nth(0), segundo = terminos.nth(1);
  const zona = await primero.getAttribute("aria-controls");
  ok(await segundo.getAttribute("aria-controls") === zona, "dos términos del mismo párrafo controlan la misma definición");
  await primero.click();
  const abierta = await p.evaluate((id) => { const z = document.getElementById(id); const d = z && z.querySelector(".def"); return { vivo: z && z.getAttribute("aria-live"), texto: d ? d.textContent.trim() : "" }; }, zona);
  ok(await primero.getAttribute("aria-expanded") === "true", "al tocarlo dice que está abierto");
  ok(abierta.vivo === "polite" && /^Apertura/.test(abierta.texto), "la definición sale en una zona que se anuncia: " + JSON.stringify(abierta).slice(0, 120));
  await segundo.click();
  ok(await primero.getAttribute("aria-expanded") === "false" && await segundo.getAttribute("aria-expanded") === "true", "al tocar otro, el primero se cierra y el otro se abre");
  await segundo.click();
  ok(await segundo.getAttribute("aria-expanded") === "false" && await p.evaluate((id) => document.getElementById(id).textContent.trim(), zona) === "", "al tocarlo otra vez se cierra y no queda nada que anunciar");

  titulo("también en la receta de Hoy, que ya no está dentro de una región que se anuncia");
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  await p.click("#receta summary");
  const t = p.locator("#receta button.termino").first();
  ok(await t.getAttribute("aria-expanded") === "false", "el término de la receta dice que está cerrado");
  await t.click();
  const enReceta = await p.evaluate(() => { const d = document.querySelector("#receta .def"); const z = d && d.closest("[aria-live]"); return z ? { id: z.id, vivo: z.getAttribute("aria-live"), esPanel: z.id === "panel" } : null; });
  ok(await t.getAttribute("aria-expanded") === "true" && enReceta && enReceta.vivo === "polite" && !enReceta.esPanel && enReceta.id === await t.getAttribute("aria-controls"),
    "al abrirlo, su definición se anuncia en su propia zona: " + JSON.stringify(enReceta));
  ok(p.errores.length === 0, "sin errores: " + p.errores.join(" ; "));
  await ctx.close();

  titulo("en inglés, la frase con sus palabras");
  const { ctx: c2, p: q } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, locale: "en-US" });
  await q.goto(base + "#/hoy"); await q.waitForSelector(".veredicto");
  ok(await aviso(q) === "Sunset, today: possible, but uncertain. 64 out of 100 points.", "al abrir: «" + await aviso(q) + "»");
  await q.click("#tab-luna");
  ok(await aviso(q) === "Night, today: unlikely. Best time, 07:00 PM, with 83% cloud cover.", "al tocar Night: «" + await aviso(q) + "»");
  ok(await q.getByRole("tabpanel", { name: "Night" }).count() === 1, "el panel se llama «Night»");
  ok(q.errores.length === 0, "sin errores: " + q.errores.join(" ; "));
  await c2.close();
});
