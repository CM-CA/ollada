// Un número y su unidad no se separan al partir las líneas. Pasaba en las recetas («Mínimo 1/320» al final de una línea y «s» al
// principio de la siguiente), en las lecciones («a 2 / m») y en los datos de la previsión de Hoy («nubes bajas (51 / %)», «Lluvia (0,0 /
// mm/h)»). Aquí se recorren, en cada idioma de data/ y de 320 a 430 px de 2 en 2: Hoy con tres perfiles y las tres pestañas, con la
// receta, los datos y «Cómo se calcula» abiertos; todas las lecciones; Aprender con los niveles abiertos, y el aviso legal.
//
// Ejecutar: node test/e2e/compilada/unidades.e2e.cjs   (antes: npm run build)
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, LUGAR, PERFIL, nuevaPagina, ok, titulo, ejecutar } = require("../ayudas.cjs");

const dist = path.join(RAIZ, "dist");
if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.log("FALLA: no hay dist/. Compila antes con: npm run build");
  process.exit(1);
}

const ANCHOS = Array.from({ length: 56 }, (_, i) => 320 + i * 2);
// Todos los idiomas de data/, cada uno con el teléfono que lo pide
const IDIOMAS = fs.readdirSync(path.join(RAIZ, "data"), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort().reverse()
  .map((id) => ({ id, locale: { es: "es-ES", en: "en-US" }[id] || id }));
const PERFILES = {
  "cámara, nivel medio": PERFIL,
  "cámara, nivel experto": { ...PERFIL, nivel: "controlo" },
  "móvil": { equipo: "movil", marca: "desconocida", objetivos: [], tripode: "no", nivel: "empiezo", respondidas: ["equipo", "tripode", "nivel"] }
};

// Cada número con su unidad que se ve en la pantalla, con un espacio normal o uno que no se parte en medio, y cuáles se separan: la unidad
// cae en una línea más abajo que la última cifra. El número y la unidad pueden ir en nodos distintos («<b>51</b> %»), pero en el mismo bloque.
const MEDIR = () => {
  const BLOQUE = "p, li, td, th, h1, h2, h3, h4, dd, dt, figcaption, label, button, summary, div";
  const nodos = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let todo = "";
  while (w.nextNode()) {
    const n = w.currentNode;
    if (!n.data || !n.parentElement.getClientRects().length || n.parentElement.closest("script, style, svg")) continue;
    nodos.push({ n, desde: todo.length }); todo += n.data;
  }
  const donde = (i) => { let k = nodos.length - 1; while (k > 0 && nodos[k].desde > i) k--; return { n: nodos[k].n, o: i - nodos[k].desde }; };
  const caja = (x) => { const r = document.createRange(); r.setStart(x.n, x.o); r.setEnd(x.n, x.o + 1); return r.getBoundingClientRect(); };
  let pares = 0;
  const separados = [];
  for (const m of todo.matchAll(/(\d)[ \u00a0\u202f]+(mm\/h|km\/h|ms|mm|cm|km|min|EV|s|m|h|K|%|°)(?![\p{L}\d])/gu)) {
    const cifra = donde(m.index), unidad = donde(m.index + m[0].length - m[2].length);
    if (cifra.n.parentElement.closest(BLOQUE) !== unidad.n.parentElement.closest(BLOQUE)) continue;
    pares++;
    const a = caja(cifra), b = caja(unidad);
    if ((b.top + b.bottom) / 2 > a.bottom) separados.push(todo.slice(Math.max(0, m.index - 14), m.index + m[0].length).replace(/\s+/g, " ").trim());
  }
  return { pares, separados };
};

// Mide a todos los anchos y junta lo que se separa, con los anchos a los que pasa
async function barrer(p) {
  const separados = {};
  let pares = 0;
  for (const ancho of ANCHOS) {
    await p.setViewportSize({ width: ancho, height: 900 });
    const r = await p.evaluate(MEDIR);
    pares = Math.max(pares, r.pares);
    for (const s of r.separados) (separados["«" + s + "»"] = separados["«" + s + "»"] || []).push(ancho);
  }
  const lista = Object.entries(separados).map(([s, anchos]) => s + " a " + anchos[0] + (anchos.length > 1 ? "–" + anchos[anchos.length - 1] : "") + " px");
  return { pares, lista };
}
const resumen = (r) => r.pares + " números con unidad" + (r.lista.length ? "; se separan " + r.lista.length + ": " + r.lista.slice(0, 6).join("; ") : "");

const abrirTodo = async (p) => { await p.evaluate(() => document.querySelectorAll("details:not([open]) > summary").forEach((s) => s.click())); await p.waitForTimeout(100); };

ejecutar("unidades", async ({ b, base }) => {
  for (const idioma of IDIOMAS) {
    titulo(idioma.id + ": en Hoy (tres perfiles, tres pestañas, todo abierto), de 320 a 430 px, el número no se separa de su unidad");
    let enHoy = 0;
    for (const [nombre, perfil] of Object.entries(PERFILES)) {
      const { ctx, p } = await nuevaPagina(b, { perfil, lugar: LUGAR, locale: idioma.locale });
      await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
      for (const genero of ["amanecer", "atardecer", "luna"]) {
        await p.click("[data-tab=" + genero + "]");
        await abrirTodo(p);
        const r = await barrer(p);
        enHoy += r.pares;
        ok(r.lista.length === 0, nombre + ", «" + genero + "»: " + resumen(r));
      }
      ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
      await ctx.close();
    }
    ok(enHoy > 30, idioma.id + ": en Hoy se miden " + enHoy + " números con unidad");

    titulo(idioma.id + ": en las lecciones, en Aprender y en el aviso legal, de 320 a 430 px, el número no se separa de su unidad");
    const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, locale: idioma.locale });
    const carpeta = path.join(RAIZ, "data", idioma.id, "lecciones");
    let enLecciones = 0;
    const malas = [];
    for (const f of fs.readdirSync(carpeta).sort()) {
      const l = JSON.parse(fs.readFileSync(path.join(carpeta, f), "utf8"));
      await p.goto(base + "#/aprender/" + l.id);
      await p.waitForFunction((t) => (document.querySelector("h1.apr-titulo") || {}).textContent === t, l.titulo);
      const r = await barrer(p);
      enLecciones += r.pares;
      if (r.lista.length) malas.push(l.id + " (" + r.lista.slice(0, 3).join("; ") + ")");
    }
    ok(enLecciones > 50, idioma.id + ": se miden " + enLecciones + " números con unidad en las lecciones");
    ok(malas.length === 0, "en las lecciones no se separa ninguno" + (malas.length ? "; se separan en " + malas.length + ": " + malas.join(" | ") : ""));
    for (const ruta of ["#/aprender", "#/aviso-legal"]) {
      await p.goto(base + ruta); await p.waitForSelector("h1"); await abrirTodo(p);
      const r = await barrer(p);
      ok(r.lista.length === 0, ruta + ": " + resumen(r));
    }
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }
}, { carpeta: dist, prefijo: "/ollada/" });
