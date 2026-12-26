/*
 * Recorre la app en un idioma y devuelve el texto visible de cada pantalla: { nombre: texto }.
 * Lo usan la línea base del español (linea-base-texto.cjs y compilada/texto-es.e2e.cjs) y la prueba del inglés.
 *
 * Las partes que cambian de una compilación a otra (el nombre con hash del archivo de la app, el nombre de la caché) se sustituyen
 * por un marcador, y el selector de idioma se deja fuera: la línea base mide los textos que ya existían.
 *
 * El texto de los dibujos de las lecciones (SVG) se deja fuera salvo que se pida con `conDibujos: true`: en la línea base del español eran imágenes,
 * y su texto no era texto de la página (un lector de pantalla lee su texto alternativo, que sí cuenta). Sus textos los comprueban
 * `compilada/dibujos.e2e.cjs` y, en inglés, que no quede español en ellos, la prueba del inglés (que pide `conDibujos`).
 */
"use strict";
const { LUGAR, nuevaPagina, leerDatos } = require("./ayudas.cjs");

const MOVIL = { equipo: "movil", marca: "desconocida", objetivos: [], tripode: "no", nivel: "empiezo", respondidas: ["equipo", "marca", "objetivos", "tripode", "nivel"] };
const CAMARA = { equipo: "camara", marca: "canon", objetivos: ["tele"], tripode: "aveces", nivel: "defiendo", respondidas: ["equipo", "marca", "objetivos", "tripode", "nivel"] };

// Las barras y la franja son hileras de «█» (una por línea o seguidas): se dejan en un solo «█»
// La versión de la app (píldora y aviso legal) cambia con cada subida de versión y su commit y su fecha con cada commit: no son parte de la línea base
const normalizar = (t) => t.replace(/index-[\w-]+\.js/g, "index-HASH.js").replace(/ollada-[\w.-]+/g, "luz-y-foto-CACHE").replace(/(?:█\s*)+/g, "█\n")
  .replace(/\bv\d+\.\d+\.\d+[\w.-]*(?= · (?:Aviso legal|Legal notice))/g, "vN.N.N")
  .replace(/\b(Versión|Version) \d+\.\d+\.\d+[\w.-]*(?: \([0-9a-f]{7}, \d{4}-\d{2}-\d{2}\))?/g, "$1 N.N.N (HASH, DATE)");

async function texto(p, conDibujos = false) {
  await p.waitForTimeout(250);
  return normalizar(await p.evaluate((conDibujos) => {
    // Se ocultan un momento el selector de idioma y, si no se piden, los dibujos de las lecciones
    const ocultos = [...document.querySelectorAll(conDibujos ? ".selector-idioma" : ".selector-idioma, figure.dibujo svg")].map((e) => [e, e.style.display]);
    ocultos.forEach(([e]) => { e.style.display = "none"; });
    const t = document.body.innerText;
    ocultos.forEach(([e, antes]) => { e.style.display = antes; });
    return t;
  }, conDibujos));
}

async function recorrer({ b, base, locale = "es-ES", viewport, conDibujos = false }) {
  const salida = {};
  const ab = async (opciones) => {
    const { ctx, p } = await nuevaPagina(b, Object.assign({ locale, viewport }, opciones));
    return { ctx, p };
  };

  // Hoy: cada pestaña con cada perfil, con receta, datos de la previsión, «Cómo se calcula» e instalador abiertos, y un segundo día
  for (const [nombrePerfil, perfil] of [["movil", MOVIL], ["camara", CAMARA]]) {
    const { ctx, p } = await ab({ perfil, lugar: LUGAR });
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    await p.click(".marca .abrir");
    await p.click("#instalar summary");
    salida["ajustes/" + nombrePerfil] = await texto(p, conDibujos);
    await p.keyboard.press("Escape");
    for (const g of ["amanecer", "atardecer", "luna"]) {
      await p.click("[data-tab=" + g + "]");
      for (const s of ["#receta summary", "#datos summary", "#reglas summary", ".informacion summary"]) if (await p.locator(s).count()) { const d = p.locator(s.replace(" summary", "")); if (!(await d.getAttribute("open") !== null)) await p.click(s); }
      await p.waitForTimeout(400);
      salida["hoy/" + nombrePerfil + "/" + g] = await texto(p, conDibujos);
      if (await p.locator("#dias button[data-i='1']").count()) { await p.click("#dias button[data-i='1']"); salida["hoy/" + nombrePerfil + "/" + g + "/dia2"] = await texto(p, conDibujos); }
      const termino = p.locator("#receta .termino").first();
      if (await termino.count()) { await termino.click(); salida["hoy/" + nombrePerfil + "/" + g + "/termino"] = await texto(p, conDibujos); }
    }
    await ctx.close();
  }

  // Asistente: bienvenida y cada pregunta (se elige la primera opción de cada una)
  {
    const { ctx, p } = await ab({ lugar: LUGAR });
    await p.goto(base + "#/hoy"); await p.waitForSelector("#asistente:not([hidden])");
    salida["asistente/bienvenida"] = await texto(p, conDibujos);
    await p.click("[data-asis=empezar]");
    for (let i = 0; i < 10; i++) {
      if (!await p.isVisible("#asistente")) break;
      salida["asistente/pregunta" + (i + 1)] = await texto(p, conDibujos);
      if (await p.isVisible("[data-asis=guardar]")) { await p.click("[data-asis=guardar]"); break; }
      if (await p.isVisible("#asistente [data-op]")) await p.click(i === 0 ? "[data-op=camara]" : "[data-op]"); // la primera pregunta se contesta «con una cámara», que abre todas las demás
      await p.click("[data-asis=siguiente]");
    }
    await ctx.close();
  }

  // Selector de lugar con sugerencias
  {
    const { ctx, p } = await ab({ perfil: MOVIL, lugar: LUGAR });
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    await p.click("#cambiar"); await p.waitForSelector("#selector:not([hidden])");
    salida["selector/abierto"] = await texto(p, conDibujos);
    await p.fill("#ciudad", "Vigo"); await p.keyboard.press("Enter"); await p.waitForSelector("#resultados li");
    salida["selector/resultados"] = await texto(p, conDibujos);
    await p.fill("#ciudad", "Qwerty"); await p.keyboard.press("Enter"); await p.waitForFunction(() => document.querySelector("#resultados li") === null);
    salida["selector/sin-resultados"] = await texto(p, conDibujos);
    await ctx.close();
  }

  // Sin conexión, con la previsión guardada
  {
    const { ctx, p } = await ab({ perfil: MOVIL, lugar: LUGAR });
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    await p.route("**/api.open-meteo.com/**", (r) => r.abort());
    await p.reload(); await p.waitForSelector("[data-testid=aviso-sin-conexion]");
    salida["sin-conexion"] = await texto(p, conDibujos);
    await ctx.close();
  }

  // Aprender y cada lección (con su primer término del glosario abierto)
  {
    const { ctx, p } = await ab({ perfil: MOVIL, lugar: LUGAR });
    await p.goto(base + "#/aprender"); await p.waitForSelector("details.nivel > summary");
    salida["aprender"] = await texto(p, conDibujos);
    // Todas las lecciones, en el orden de la ruta: el perfil es de móvil y su ruta no trae las de cámara, que se abren desde el buscador
    const ids = leerDatos("es", "lecciones.json").niveles.flatMap((n) => n.lecciones);
    for (const id of ids) {
      await p.goto(base + "#/aprender/" + id); await p.waitForSelector(".bloque-parrafo, .bloque-lista");
      salida["leccion/" + id] = await texto(p, conDibujos);
      const t = p.locator(".termino").first();
      if (await t.count()) { await t.click(); salida["leccion/" + id + "/termino"] = await texto(p, conDibujos); }
    }
    await ctx.close();
  }

  // Aviso legal (con los textos de licencia de lo de dentro cerrados)
  {
    const { ctx, p } = await ab({ perfil: MOVIL, lugar: LUGAR });
    await p.goto(base + "#/aviso-legal"); await p.waitForSelector(".aviso");
    salida["aviso-legal"] = await texto(p, conDibujos);
    await ctx.close();
  }
  return salida;
}

module.exports = { recorrer, MOVIL, CAMARA, LUGAR };
