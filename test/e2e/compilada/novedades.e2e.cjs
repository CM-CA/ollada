// Las lecciones nuevas, actualizadas y vistas: las etiquetas de la lista de Aprender, el punto de la barra de abajo y el botón «Marcar como vista»
// dentro de la lección. El estado de partida se escribe en el almacenamiento antes de abrir la app (así se simula «llega una lección» o «una
// lección cambia» sin tocar los datos): la lección no está entre las conocidas = nueva; conocida con otra revisión = actualizada.
//
// Ejecutar: node test/e2e/compilada/novedades.e2e.cjs   (antes: npm run build)
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, LUGAR, nuevaPagina, ok, titulo, ejecutar, esperarAprender, tocarLeccion } = require("../ayudas.cjs");

if (!fs.existsSync(path.join(RAIZ, "dist", "index.html"))) {
  console.log("FALLA: no hay dist/. Compila antes con: npm run build");
  process.exit(1);
}

const CLAVE = "luz-y-foto:lecciones";
const INDICE = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "es", "lecciones.json"), "utf8"));
const IDS = INDICE.niveles.flatMap((n) => n.lecciones);
const NUEVA = "fotografia-macro", ACTUALIZADA = "la-rueda-de-modos", VISTA = "raw-y-jpeg", OTRA = "fotografia-urbana";
// La revisión de cada lección tal como está en los datos («» si no tiene): así la prueba no depende de qué lecciones se hayan revisado
const REVISION = (id) => JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "es", "lecciones", id + ".json"), "utf8")).revision || "";
// Todas conocidas (con la revisión de ahora), salvo la nueva; la actualizada se conoció con otra revisión; una ya vista
const partida = () => {
  const abiertas = {};
  IDS.filter((id) => id !== NUEVA).forEach((id) => { abiertas[id] = REVISION(id); });
  abiertas[ACTUALIZADA] = "2026-01-01";
  return JSON.stringify({ abiertas, vistas: { [VISTA]: REVISION(VISTA) } });
};

async function conEstado(b, valor, opciones = {}) {
  const { ctx, p } = await nuevaPagina(b, Object.assign({ lugar: LUGAR, perfil: { ...require("../ayudas.cjs").PERFIL, respondidas: [] } }, opciones));
  if (valor !== undefined) await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [CLAVE, valor]);
  return { ctx, p };
}
const guardado = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), CLAVE);
const marcas = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll("ol.lecciones li a")].map((a) => [a.getAttribute("href").replace("#/aprender/", ""), (a.querySelector(".lec-etq") || {}).dataset ? a.querySelector(".lec-etq").dataset.etiqueta : null])));
const punto = (p) => p.locator("[data-testid=punto-novedades]").count();
// La marca de novedades de cada nivel de la ruta (en su cabecera, que se ve aunque esté plegado): «nueva», «actualizada» o null
const marcasDeNiveles = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll("details.nivel")].map((d) => [d.dataset.nivel, (d.querySelector("summary .lec-etq") || { dataset: {} }).dataset.etiqueta || null])));
const sinDesbordar = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

ejecutar("novedades", async ({ b, base }) => {
  titulo("A: primer uso (nada guardado): todas las lecciones cuentan como conocidas, sin etiquetas ni punto, y queda guardado");
  {
    const { ctx, p } = await conEstado(b);
    await p.goto(base + "#/aprender"); await esperarAprender(p);
    const m = await marcas(p);
    ok(Object.keys(m).length === IDS.length && Object.values(m).every((v) => v === null), "ninguna lección con etiqueta (" + IDS.length + ")");
    ok(await punto(p) === 0, "sin punto en la barra");
    const g = await guardado(p);
    ok(g && Object.keys(g.abiertas).length === IDS.length && Object.keys(g.vistas).length === 0, "el primer uso queda guardado, con todas las lecciones conocidas y ninguna vista");
    ok((await p.locator("nav.nav-inferior a[href='#/aprender']").innerText()).trim() === "Aprender" && await p.locator("nav.nav-inferior a[href='#/aprender']").getAttribute("aria-label") === null, "la barra no cambia: el enlace sigue llamándose «Aprender»");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("B: una nueva, una actualizada y una vista: etiquetas en la lista y punto en la barra (también en Hoy)");
  {
    const { ctx, p } = await conEstado(b, partida());
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    ok(await punto(p) === 1, "en Hoy hay punto en la barra");
    const nombre = await p.locator("nav.nav-inferior a[href='#/aprender']").getAttribute("aria-label");
    ok(nombre === "Aprender, lecciones nuevas o actualizadas", "el enlace lo dice para quien no ve el punto: «" + nombre + "»");
    ok((await p.locator("nav.nav-inferior a[href='#/aprender']").innerText()).trim() === "Aprender", "y el texto visible sigue siendo «Aprender»");
    await p.click("nav.nav-inferior a[href='#/aprender']"); await esperarAprender(p);
    const m = await marcas(p);
    ok(m[NUEVA] === "nueva" && m[ACTUALIZADA] === "actualizada" && m[VISTA] === "vista", "nueva, actualizada y vista donde toca: " + JSON.stringify([m[NUEVA], m[ACTUALIZADA], m[VISTA]]));
    ok(Object.values(m).filter(Boolean).length === 3, "y solo esas tres");
    const textos = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".lec-etq")].map((e) => [e.dataset.etiqueta, e.textContent.replace(/\s+/g, " ").trim()])));
    ok(textos.nueva === "Nueva" && textos.actualizada === "Actualizada" && textos.vista === "✓Vista", "con sus textos: " + JSON.stringify(textos));
    // (la fila está en un nivel plegado: su texto se lee aunque no se pinte)
    const fila = (await p.locator("a[href='#/aprender/" + NUEVA + "'] .lec-t").textContent()).trim();
    ok(fila === "Macro", "el título de la fila no lleva la etiqueta dentro: «" + fila + "»");
    // Las dos están en el nivel medio, que va plegado (sin perfil se empieza en principiante): su cabecera avisa
    let mn = await marcasDeNiveles(p);
    ok(mn.defiendo === "nueva" && mn.empiezo === null && mn.controlo === null, "la cabecera del nivel medio dice «Nueva» (y las otras nada): " + JSON.stringify(mn));
    ok(await p.locator("details.nivel[data-nivel='defiendo'] > summary .lec-etq").isVisible(), "y se ve con el nivel plegado");

    titulo("B2: abrir una lección nueva o actualizada quita su etiqueta; con la última, desaparece el punto");
    await tocarLeccion(p, ACTUALIZADA); await p.waitForSelector("[data-accion=marcar-vista]");
    ok(await punto(p) === 1, "en la lección sigue el punto (queda otra por abrir)");
    await p.click(".volver"); await esperarAprender(p);
    let m2 = await marcas(p);
    ok(m2[ACTUALIZADA] === null && m2[NUEVA] === "nueva" && m2[VISTA] === "vista", "la actualizada ya no lleva etiqueta; la nueva sí");
    ok((await marcasDeNiveles(p)).defiendo === "nueva", "el nivel medio sigue diciendo «Nueva»");
    await tocarLeccion(p, NUEVA); await p.waitForSelector("[data-accion=marcar-vista]");
    ok(await punto(p) === 0, "al abrir la última nueva, sin punto");
    await p.click(".volver"); await esperarAprender(p);
    m2 = await marcas(p);
    ok(Object.entries(m2).every(([id, v]) => (id === VISTA ? v === "vista" : v === null)), "solo queda «Vista» en la lista");
    mn = await marcasDeNiveles(p);
    ok(Object.values(mn).every((v) => v === null), "y ningún nivel avisa ya: " + JSON.stringify(mn));
    await p.reload(); await esperarAprender(p);
    ok(Object.entries(await marcas(p)).every(([id, v]) => (id === VISTA ? v === "vista" : v === null)) && await punto(p) === 0, "recargando, todo igual");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("C: el botón «Marcar como vista» está dentro de la lección y se conserva");
  {
    const { ctx, p } = await conEstado(b);
    await p.goto(base + "#/aprender/" + OTRA); await p.waitForSelector("[data-accion=marcar-vista]");
    const boton = p.locator("[data-accion=marcar-vista]");
    ok(await boton.count() === 1 && (await boton.innerText()).trim() === "Marcar como vista", "al final de la lección: «Marcar como vista»");
    ok(await p.locator("[data-testid=leccion-vista]").count() === 0, "y sin «Vista» todavía");
    const caja = await boton.boundingBox();
    ok(caja.height >= 44, "el botón mide al menos 44 px de alto (" + Math.round(caja.height) + ")");
    const despues = await p.evaluate(() => { const b = document.querySelector("[data-accion=marcar-vista]").getBoundingClientRect(); const u = [...document.querySelectorAll(".bloque-parrafo, .bloque-lista, .bloque-idea, .bloque-pruebalo, .bloque-foto, .bloque-dibujo")].pop().getBoundingClientRect(); return b.top >= u.bottom; });
    ok(despues, "va después del último bloque de la lección");
    await boton.click();
    ok((await boton.innerText()).trim() === "Quitar de vistas" && /Vista/.test(await p.locator("[data-testid=leccion-vista]").innerText()), "marcada: aparece «✓ Vista» y el botón pasa a «Quitar de vistas»");
    ok((await guardado(p)).vistas[OTRA] === REVISION(OTRA), "queda guardada, con su revisión");
    await p.goto(base + "#/aprender"); await esperarAprender(p);
    ok((await marcas(p))[OTRA] === "vista", "la lista la enseña como vista");
    await p.reload(); await esperarAprender(p);
    ok((await marcas(p))[OTRA] === "vista", "y recargando la app también");
    await p.goto(base + "#/aprender/" + OTRA); await p.waitForSelector("[data-accion=marcar-vista]");
    await p.locator("[data-accion=marcar-vista]").click();
    ok(await p.locator("[data-testid=leccion-vista]").count() === 0 && (await p.locator("[data-accion=marcar-vista]").innerText()).trim() === "Marcar como vista", "«Quitar de vistas» la quita");
    await p.goto(base + "#/aprender"); await esperarAprender(p);
    ok((await marcas(p))[OTRA] === null, "y la lista ya no la enseña como vista");
    // Una lección que no existe no tiene botón
    await p.goto(base + "#/aprender/no-existe"); await p.waitForSelector("h1");
    ok(await p.locator("[data-accion=marcar-vista]").count() === 0, "una lección que no existe no tiene botón");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("D: lo guardado, roto o hostil, no estropea nada");
  for (const crudo of ["no es json", "null", "[]", "{\"abiertas\":5}", JSON.stringify({ abiertas: { "__proto__": "", constructor: "x", [NUEVA]: "<img src=x onerror=alert(1)>" }, vistas: { [VISTA]: ["a"], fantasma: "" } }), "{".repeat(5000)]) {
    const { ctx, p } = await conEstado(b, crudo);
    await p.goto(base + "#/aprender"); await esperarAprender(p);
    const m = await marcas(p);
    const ET = Object.values(m).filter(Boolean);
    ok(Object.keys(m).length === IDS.length && p.errores.length === 0, "carga la lista sin errores con " + JSON.stringify(crudo).slice(0, 40));
    ok(ET.length === 0 && await p.evaluate(() => !document.body.innerHTML.includes("onerror")), "y no inventa etiquetas ni deja pasar texto ajeno: " + JSON.stringify(ET));
    await ctx.close();
  }
  {
    // Sin almacenamiento (privado o bloqueado): la app funciona y el botón marca durante la sesión
    const { ctx, p } = await conEstado(b);
    await p.addInitScript(() => { Object.defineProperty(window, "localStorage", { get() { throw new Error("bloqueado"); } }); });
    await p.goto(base + "#/aprender/" + OTRA); await p.waitForSelector("h1");
    await p.locator("[data-accion=marcar-vista]").click();
    ok(await p.locator("[data-testid=leccion-vista]").count() === 1, "sin almacenamiento, el botón marca durante la sesión");
    ok(p.errores.every((e) => /bloqueado/.test(e)), "y no rompe nada que dependa de las lecciones: " + p.errores.slice(0, 2).join(";"));
    await ctx.close();
  }

  titulo("E: en inglés, con sus textos");
  {
    const { ctx, p } = await conEstado(b, partida(), { locale: "en-US" });
    await p.goto(base + "#/aprender"); await esperarAprender(p);
    const textos = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".lec-etq")].map((e) => [e.dataset.etiqueta, e.textContent.replace(/\s+/g, " ").trim()])));
    ok(textos.nueva === "New" && textos.actualizada === "Updated" && textos.vista === "✓Seen", "etiquetas: " + JSON.stringify(textos));
    ok(await p.locator("nav.nav-inferior a[href='#/aprender']").getAttribute("aria-label") === "Learn, new or updated lessons", "el enlace: «" + await p.locator("nav.nav-inferior a[href='#/aprender']").getAttribute("aria-label") + "»");
    await p.goto(base + "#/aprender/" + VISTA); await p.waitForSelector("[data-accion=marcar-vista]");
    ok((await p.locator("[data-accion=marcar-vista]").innerText()).trim() === "Unmark as seen", "botón de una lección ya vista: «Unmark as seen»");
    await p.goto(base + "#/aprender/" + OTRA); await p.waitForSelector("[data-accion=marcar-vista]");
    ok((await p.locator("[data-accion=marcar-vista]").innerText()).trim() === "Mark as seen", "botón: «Mark as seen»");
    await ctx.close();
  }

  titulo("F: se ve bien en 320 px, en claro y oscuro, con letra ancha");
  for (const esquema of ["light", "dark"]) {
    const { ctx, p } = await conEstado(b, partida(), { viewport: { width: 320, height: 700 }, colorScheme: esquema });
    await p.goto(base + "#/aprender"); await esperarAprender(p);
    await p.addStyleTag({ content: "* { font-family: 'DejaVu Sans', sans-serif !important; }" });
    ok(await sinDesbordar(p), esquema + ": la lista no se sale de la pantalla");
    // Una lección de «Empieza aquí» sale también en su grupo: pueden verse más de tres etiquetas, de tres clases
    const cajas = await p.evaluate(() => [...document.querySelectorAll(".lec-etq")].map((e) => { const r = e.getBoundingClientRect(); return { tipo: e.dataset.etiqueta, cabe: r.left >= 0 && r.right <= window.innerWidth }; }));
    ok(new Set(cajas.map((c) => c.tipo)).size === 3 && cajas.every((c) => c.cabe), esquema + ": las tres clases de etiqueta caben (" + cajas.length + " a la vista)");
    const colores = await p.evaluate(() => { const e = document.querySelector(".lec-nueva"); const s = getComputedStyle(e); return [s.backgroundColor, s.color]; });
    ok(colores[0] !== colores[1], esquema + ": «Nueva» tiene el fondo y el texto de distinto color (" + colores.join(" / ") + ")");
    const dot = await p.locator("[data-testid=punto-novedades]").boundingBox();
    ok(dot && dot.x >= 0 && dot.x + dot.width <= 320 && dot.y >= 0, esquema + ": el punto de la barra se ve entero");
    await p.goto(base + "#/aprender/" + VISTA); await p.waitForSelector("[data-accion=marcar-vista]");
    ok(await sinDesbordar(p), esquema + ": la lección con «Vista» y el botón no se sale de la pantalla");
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const libre = await p.evaluate(() => document.querySelector("[data-accion=marcar-vista]").getBoundingClientRect().bottom <= document.querySelector("nav.nav-inferior").getBoundingClientRect().top + 0.5);
    ok(libre, esquema + ": al final de la lección, la barra de abajo no tapa el botón");
    await ctx.close();
  }
});
