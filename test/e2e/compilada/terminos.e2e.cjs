// Los términos del glosario y lo que llevan pegado. Un término es un botón, y al lado de un botón el navegador puede partir la línea
// aunque haya un signo pegado: a 390 px, en inglés, el punto de «RAW.» bajaba solo a la línea siguiente en «The Pro mode on your phone»,
// y en las recetas el paréntesis de «(more about aperture).» se quedaba solo al final de una línea. Aquí se recorren todas las lecciones
// y las recetas de Hoy (tres perfiles, con las tres pestañas), en cada idioma de data/, de 320 a 430 px de 2 en 2, y lo que va pegado a un
// término, delante o detrás, no se separa de él. Y con la letra al doble, a 320 px, ningún término ni lo que lleva pegado se sale de su párrafo.
//
// Ejecutar: node test/e2e/compilada/terminos.e2e.cjs   (antes: npm run build)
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
const LETRA_AL_DOBLE = "html { font-size: 200% !important; }";

// Cada término visible, con su caja (una por línea si se parte) y lo que lleva pegado: el último carácter del texto de delante y el primero
// del de detrás, dentro del mismo párrafo, si no son un espacio. Se busca el texto vecino en el orden del documento, sin mirar cómo está
// montado el HTML alrededor del botón; la definición abierta (.def) no cuenta.
const TERMINOS = () => {
  const caja = (r) => ({ top: r.top, bottom: r.bottom, left: r.left, right: r.right });
  const letra = (n, i) => { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); return caja(r.getBoundingClientRect()); };
  return [...document.querySelectorAll("button.termino")].filter((b) => b.getClientRects().length).map((b) => {
    const bloque = b.closest("p, li, h2") || b.parentElement;
    const w = document.createTreeWalker(bloque, NodeFilter.SHOW_TEXT), textos = [];
    while (w.nextNode()) if (w.currentNode.data && !b.contains(w.currentNode) && !w.currentNode.parentElement.closest(".def")) textos.push(w.currentNode);
    const previo = textos.filter((n) => b.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_PRECEDING).pop();
    const siguiente = textos.find((n) => b.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING);
    return {
      t: b.textContent,
      lineas: [...b.getClientRects()].map(caja),
      bloque: caja(bloque.getBoundingClientRect()),
      antes: previo && /\S$/.test(previo.data) ? { s: previo.data.slice(-1), caja: letra(previo, previo.data.length - 1) } : null,
      despues: siguiente && /^\S/.test(siguiente.data) ? { s: siguiente.data[0], caja: letra(siguiente, 0) } : null
    };
  });
};
const centro = (c) => (c.top + c.bottom) / 2;
// Lo pegado detrás tiene que ir en la última línea del término; lo de delante, en la primera
function separados(terminos) {
  const mal = [];
  for (const x of terminos) {
    if (x.despues && centro(x.despues.caja) > x.lineas[x.lineas.length - 1].bottom) mal.push("«" + x.despues.s + "» baja solo detrás de «" + x.t + "»");
    if (x.antes && centro(x.antes.caja) < x.lineas[0].top) mal.push("«" + x.antes.s + "» se queda solo delante de «" + x.t + "»");
  }
  return mal;
}
// Ni el término ni lo que lleva pegado pasan del borde derecho de su párrafo
const fuera = (terminos) => terminos.filter((x) => [...x.lineas, ...(x.antes ? [x.antes.caja] : []), ...(x.despues ? [x.despues.caja] : [])].some((c) => c.right > x.bloque.right + 0.5)).map((x) => "«" + x.t + "»");

// La lección se abre cambiando la dirección, sin recargar: se espera a que su título sustituya al de la anterior
async function abrirLeccion(p, base, l) {
  await p.goto(base + "#/aprender/" + l.id);
  await p.waitForFunction((t) => (document.querySelector("h1.apr-titulo") || {}).textContent === t, l.titulo);
  await p.waitForSelector("button.termino");
}
async function abrirReceta(p, genero) {
  await p.click("[data-tab=" + genero + "]");
  if (!(await p.$("#receta[open]"))) await p.click("#receta summary");
}
const resumen = (mal) => mal.length + " separados" + (mal.length ? ": " + [...new Set(mal)].slice(0, 8).join("; ") : "");

ejecutar("terminos", async ({ b, base }) => {
  for (const idioma of IDIOMAS) {
    // Las lecciones que tienen términos (las de la mirada no llevan ninguno)
    const carpeta = path.join(RAIZ, "data", idioma.id, "lecciones");
    const lecciones = fs.readdirSync(carpeta).sort().map((f) => JSON.parse(fs.readFileSync(path.join(carpeta, f), "utf8"))).filter((l) => JSON.stringify(l).includes("[["));

    titulo(idioma.id + ": en las " + lecciones.length + " lecciones con términos, de 320 a 430 px, lo pegado a un término no se separa de él");
    {
      const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, locale: idioma.locale });
      let conPegado = 0;
      for (const l of lecciones) {
        await abrirLeccion(p, base, l);
        const mal = [];
        for (const ancho of ANCHOS) {
          await p.setViewportSize({ width: ancho, height: 900 });
          const terminos = await p.evaluate(TERMINOS);
          if (ancho === ANCHOS[0]) conPegado += terminos.filter((x) => x.antes || x.despues).length;
          mal.push(...separados(terminos).map((m) => ancho + " px: " + m));
        }
        ok(mal.length === 0, l.id + ": " + resumen(mal));
      }
      ok(conPegado >= 20, idioma.id + ": " + conPegado + " términos con algo pegado en las lecciones, cada uno medido a " + ANCHOS.length + " anchos");
      ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
      await ctx.close();
    }

    titulo(idioma.id + ": en las recetas de Hoy (tres perfiles, tres pestañas), de 320 a 430 px, lo pegado a un término no se separa de él");
    for (const [nombre, perfil] of Object.entries(PERFILES)) {
      const { ctx, p } = await nuevaPagina(b, { perfil, lugar: LUGAR, locale: idioma.locale });
      await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
      for (const genero of ["amanecer", "atardecer", "luna"]) {
        await abrirReceta(p, genero);
        const mal = [];
        let conPegado = 0;
        for (const ancho of ANCHOS) {
          await p.setViewportSize({ width: ancho, height: 900 });
          const terminos = await p.evaluate(TERMINOS);
          conPegado = Math.max(conPegado, terminos.filter((x) => x.antes || x.despues).length);
          mal.push(...separados(terminos).map((m) => ancho + " px: " + m));
        }
        ok(mal.length === 0, nombre + ", «" + genero + "» (" + conPegado + " términos con algo pegado): " + resumen(mal));
      }
      ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
      await ctx.close();
    }

    titulo(idioma.id + ": con la letra al doble, a 320 px, ningún término ni lo que lleva pegado se sale de su párrafo");
    {
      const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, locale: idioma.locale, viewport: { width: 320, height: 900 } });
      const salen = [];
      for (const l of lecciones) {
        await abrirLeccion(p, base, l);
        await p.addStyleTag({ content: LETRA_AL_DOBLE });
        salen.push(...fuera(await p.evaluate(TERMINOS)).map((t) => l.id + ": " + t));
      }
      ok(salen.length === 0, "las " + lecciones.length + " lecciones con términos" + (salen.length ? " (se salen: " + salen.join(", ") + ")" : ""));
      await ctx.close();
    }
    for (const [nombre, perfil] of Object.entries(PERFILES)) {
      const { ctx, p } = await nuevaPagina(b, { perfil, lugar: LUGAR, locale: idioma.locale, viewport: { width: 320, height: 900 } });
      await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
      await p.addStyleTag({ content: LETRA_AL_DOBLE });
      const salen = [];
      for (const genero of ["amanecer", "atardecer", "luna"]) {
        await abrirReceta(p, genero);
        salen.push(...fuera(await p.evaluate(TERMINOS)).map((t) => genero + ": " + t));
      }
      ok(salen.length === 0, "las recetas, " + nombre + (salen.length ? " (se salen: " + salen.join(", ") + ")" : ""));
      await ctx.close();
    }
  }
}, { carpeta: dist, prefijo: "/ollada/" });
