// Accesibilidad (revisión del 16 dic 2026, prioridades media y baja):
//  - el título de la pestaña del navegador dice en qué pantalla estás;
//  - la letra crece si la persona agranda la letra de su navegador (tamaños en rem, no en px) y nada desborda: tampoco, con la letra al
//    doble, ninguna lección ni el aviso legal, en español ni en inglés;
//  - los títulos no saltan niveles (H1 → H2 → H3) y el veredicto es un título;
//  - los dibujos de las lecciones se anuncian una vez, con su texto alternativo (el SVG de dentro va oculto al lector);
//  - los plegables «Cómo se calcula» e «Instalar la app» son cómodos de tocar (44 px);
//  - los botones «Español» y «English» llevan su idioma;
//  - al volver a Hoy desde otra pantalla, el foco va al título, como en Aprender y en las lecciones.
//
// Ejecutar: node test/e2e/compilada/accesibilidad.e2e.cjs   (antes: npm run build)
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, LUGAR, PERFIL, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");

const LECCION = "la-rueda-de-modos";

// Los títulos visibles de la página, en orden, y los saltos de nivel (de H1 a H3, de H2 a H4…)
const SALTOS = () => {
  const hs = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].filter((h) => h.getBoundingClientRect().height && !h.closest("[hidden]"));
  const saltos = [];
  let antes = 0;
  hs.forEach((h) => { const n = Number(h.tagName[1]); if (antes && n > antes + 1) saltos.push("H" + antes + " → " + h.tagName + " «" + h.innerText.trim().slice(0, 30) + "»"); antes = n; });
  return { lista: hs.map((h) => h.tagName + " " + h.innerText.trim().slice(0, 20)), saltos, primero: hs[0] ? hs[0].tagName : null };
};

ejecutar("accesibilidad", async ({ b, base }) => {
  const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });

  titulo("el título de la pestaña del navegador dice la pantalla");
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  ok(await p.title() === "Ollada", "Hoy: «" + await p.title() + "»");
  await p.goto(base + "#/aprender"); await p.waitForTimeout(300);
  ok(await p.title() === "Aprender · Ollada", "Aprender: «" + await p.title() + "»");
  await p.goto(base + "#/aprender/" + LECCION); await p.waitForTimeout(300);
  ok(await p.title() === "Modos: apertura, tiempo e ISO · Ollada", "lección: «" + await p.title() + "»");
  await p.goto(base + "#/aviso-legal"); await p.waitForTimeout(300);
  ok(await p.title() === "Aviso legal · Ollada", "aviso legal: «" + await p.title() + "»");
  await p.goto(base + "#/nada"); await p.waitForTimeout(300);
  ok(/· Ollada$/.test(await p.title()) && await p.title() !== "Ollada", "pantalla que no existe: «" + await p.title() + "»");

  titulo("al volver a Hoy desde otra pantalla, el foco va al título");
  await p.goto(base + "#/aprender/" + LECCION); await p.waitForTimeout(400);
  await p.focus("nav.nav-inferior a[href='#/hoy']"); await p.keyboard.press("Enter");
  await p.waitForSelector(".veredicto"); await p.waitForTimeout(300);
  const foco = await p.evaluate(() => { const e = document.activeElement; return e.tagName + " «" + e.innerText.trim() + "»"; });
  ok(foco === "H1 «Planificar»", "foco en " + foco);

  titulo("los títulos no saltan niveles");
  await p.click("[data-tab=atardecer]");
  for (const s of ["#receta summary", "#datos summary", "#reglas summary"]) await p.click(s);
  let h = await p.evaluate(SALTOS);
  ok(h.saltos.length === 0, "Hoy (con receta, datos y «Cómo se calcula» abiertos): " + (h.saltos.join("; ") || "sin saltos"));
  ok(await p.locator(".veredicto h2").count() === 1, "el veredicto es un título (H2)");
  await p.click("[data-tab=luna]"); await p.waitForTimeout(200);
  h = await p.evaluate(SALTOS);
  ok(h.saltos.length === 0, "Noche: " + (h.saltos.join("; ") || "sin saltos"));
  for (const r of ["#/aprender", "#/aprender/" + LECCION, "#/aviso-legal"]) {
    await p.goto(base + r); await p.waitForTimeout(400);
    h = await p.evaluate(SALTOS);
    ok(h.primero === "H1" && h.saltos.length === 0, r + ": " + (h.saltos.join("; ") || "sin saltos"));
  }

  titulo("los dibujos se anuncian una vez, con su texto alternativo");
  await p.goto(base + "#/aprender/" + LECCION); await p.waitForTimeout(500);
  const dibujos = await p.evaluate(() => [...document.querySelectorAll(".dibujo-svg")].map((d) => ({ etiqueta: !!d.getAttribute("aria-label"), svgOculto: d.querySelector("svg") && d.querySelector("svg").getAttribute("aria-hidden") === "true" })));
  ok(dibujos.length >= 2 && dibujos.every((d) => d.etiqueta && d.svgOculto), "cada dibujo: texto alternativo y el SVG de dentro oculto (" + JSON.stringify(dibujos) + ")");
  const arbol = await p.locator("main").ariaSnapshot();
  const sinNombre = arbol.split("\n").filter((l) => /^\s*- img\s*(:|$)/.test(l));
  ok(sinNombre.length === 0, "ninguna imagen sin nombre en el árbol de accesibilidad" + (sinNombre.length ? ": " + sinNombre.join(" ; ") : ""));

  titulo("los plegables de abajo son cómodos de tocar, y el idioma de cada botón de idioma");
  await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
  await p.click(".marca .abrir");
  const altos = await p.evaluate(() => ["#reglas summary", "#instalar summary"].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().height)));
  await p.keyboard.press("Escape");
  ok(altos.every((a) => a >= 44), "«Cómo se calcula» e «Instalar la app»: " + altos.join(" y ") + " px de alto");
  const idiomas = await p.evaluate(() => [...document.querySelectorAll("[data-idioma]")].map((x) => x.getAttribute("data-idioma") + "=" + x.getAttribute("lang")));
  ok(idiomas.join(",") === "es=es,en=en", "botones de idioma: " + idiomas.join(", "));
  await ctx.close();

  titulo("la letra crece con la letra del navegador (al 200 %) y nada desborda");
  for (const ancho of [320, 390]) {
    const { ctx: c, p: q } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, viewport: { width: ancho, height: 800 } });
    await q.goto(base + "#/hoy"); await q.waitForSelector(".veredicto");
    const SEL = ["#estado", ".veredicto p", ".luz-de-hoy .horas b", "#receta summary", "nav.nav-inferior a", "button[role=tab]", ".dias button"];
    const medir = () => q.evaluate((sel) => sel.map((s) => { const e = document.querySelector(s); return e ? parseFloat(getComputedStyle(e).fontSize) : 0; }), SEL);
    const antes = await medir();
    // Como cuando alguien pone la letra del navegador al doble: la base de 16 px pasa a 32
    await q.addStyleTag({ content: "html { font-size: 200% !important; }" }); await q.waitForTimeout(300);
    const despues = await medir();
    // Casi todo crece al doble; lo que tiene un tamaño que se adapta al ancho de la pantalla (las pestañas, el título del veredicto)
    // crece hasta su mínimo, que también se dobla: al menos un 50 %
    const noCrecen = SEL.filter((s, i) => !(despues[i] >= antes[i] * 1.5));
    ok(noCrecen.length === 0, ancho + " px: el texto crece (" + SEL.map((s, i) => (despues[i] / antes[i]).toFixed(2) + "×").join(", ") + ")" + (noCrecen.length ? "; no crece: " + noCrecen.join(", ") : ""));
    // Nada se pisa ni se corta: el nombre de la app y la pastilla del lugar no se solapan, y los nombres de los días se leen enteros
    const choques = await q.evaluate(() => {
      // Lo que ocupa el texto del título (puede salirse de su caja), no la caja
      const r = document.createRange(); r.selectNodeContents(document.querySelector("header.cabecera h1"));
      const h = r.getBoundingClientRect(), l = document.querySelector("#cambiar").getBoundingClientRect();
      const solapan = h.right > l.left + 1 && h.bottom > l.top + 1 && l.bottom > h.top + 1;
      const cortados = [...document.querySelectorAll(".dias .etq")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.innerText);
      const cabe = document.querySelector("header.cabecera").scrollHeight <= document.querySelector("header.cabecera").clientHeight + 1;
      return { solapan, cortados, cabe };
    });
    ok(!choques.solapan, ancho + " px: el nombre de la app y la pastilla del lugar no se pisan");
    ok(choques.cortados.length === 0, ancho + " px: los nombres de los días se leen enteros" + (choques.cortados.length ? " (cortados: " + choques.cortados.join(", ") + ")" : ""));
    ok(choques.cabe, ancho + " px: lo escrito en la cabecera no queda cortado");
    // Con todo abierto (receta, datos de la previsión, «Cómo se calcula»), que es lo más ancho
    for (const sel of ["#receta summary", "#datos summary", "#reglas summary"]) await q.click(sel);
    await q.waitForTimeout(200);
    for (const r of ["#/hoy", "#/aprender", "#/aprender/" + LECCION]) {
      if (r !== "#/hoy") { await q.goto(base + r); await q.addStyleTag({ content: "html { font-size: 200% !important; }" }); await q.waitForTimeout(400); }
      const desborda = await q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      ok(desborda <= 0, ancho + " px, " + r + ": no desborda en horizontal (" + desborda + " px)");
    }
    await c.close();
  }

  // Con la letra al doble, una palabra larga de un título («Composición», «arquitectura», «Landscape») no cabía en la línea y se salía por
  // la derecha; en el aviso legal, la firma de las fotos («(@un.vigues.con.camara),»). Ahora se parten antes que salirse.
  titulo("con la letra al doble, ninguna lección ni el aviso legal se salen por los lados, en español ni en inglés");
  const DOBLE = "html { font-size: 200% !important; }";
  for (const [idioma, locale] of [["es", "es-ES"], ["en", "en-US"]]) {
    const carpeta = path.join(RAIZ, "data", idioma, "lecciones");
    const lecciones = fs.readdirSync(carpeta).sort().map((f) => JSON.parse(fs.readFileSync(path.join(carpeta, f), "utf8")));
    for (const ancho of [320, 390]) {
      const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, locale, viewport: { width: ancho, height: 800 } });
      const salen = [];
      const medir = async (nombre) => {
        await p.addStyleTag({ content: DOBLE });
        const d = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (d > 0) salen.push(nombre + " (" + d + " px)");
        await p.evaluate((css) => document.querySelectorAll("style").forEach((s) => { if (s.textContent === css) s.remove(); }), DOBLE);
      };
      for (const l of lecciones) {
        await p.goto(base + "#/aprender/" + l.id);
        await p.waitForFunction((t) => (document.querySelector("h1.apr-titulo") || {}).textContent === t, l.titulo);
        await medir(l.id);
      }
      await p.goto(base + "#/aviso-legal"); await p.waitForSelector("h1");
      await p.evaluate(() => document.querySelectorAll("details:not([open]) > summary").forEach((s) => s.click()));
      await medir("aviso legal");
      ok(salen.length === 0, idioma + ", " + ancho + " px: las " + lecciones.length + " lecciones y el aviso legal" + (salen.length ? " (se salen: " + salen.join(", ") + ")" : ""));
      await ctx.close();
    }
  }
});
