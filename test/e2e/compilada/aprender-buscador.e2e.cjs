// Aprender como buscador: la ruta en tres niveles (según el equipo del perfil, con el contador de vistas de cada nivel) y el campo de búsqueda
// (lecciones con su idea clave y términos del glosario). Se comprueba con la versión compilada: los contadores, lo que sale con cada perfil, los
// resultados, el mensaje sin resultados, que lo que se escribe nunca se pinta como HTML, que Enter no recarga, Borrar, que la consulta sigue al volver de una lección, que
// se ve bien a 320 px en claro y oscuro y que todo está en inglés con el teléfono en inglés.
//
// Ejecutar: node test/e2e/compilada/aprender-buscador.e2e.cjs   (antes: npm run build)
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, LUGAR, nuevaPagina, ok, titulo, ejecutar, leerDatos, esperarAprender, tocarLeccion } = require("../ayudas.cjs");

if (!fs.existsSync(path.join(RAIZ, "dist", "index.html"))) {
  console.log("FALLA: no hay dist/. Compila antes con: npm run build");
  process.exit(1);
}

const INDICE = leerDatos("es", "lecciones.json");
const LECCION = (id) => leerDatos("es", "lecciones", id + ".json");
const PERFIL_CAMARA = { equipo: "camara", marca: "canon", objetivos: [], tripode: "no", nivel: "empiezo", respondidas: ["equipo", "marca", "objetivos", "tripode", "nivel"] };
const PERFIL_MOVIL = { equipo: "movil", marca: "desconocida", objetivos: [], tripode: "no", nivel: "empiezo", respondidas: ["equipo", "tripode", "nivel"] };
// Respondió otras cosas pero no el equipo (o se saltó todo): no se sabe, salen todas
const PERFIL_SIN_EQUIPO = { equipo: "movil", marca: "desconocida", objetivos: [], tripode: "no", nivel: "empiezo", respondidas: ["nivel"] };
const PERFIL_VACIO = { equipo: "movil", marca: "desconocida", objetivos: [], tripode: "no", nivel: "empiezo", respondidas: [] };

const CAMPO = "#buscar-aprender";
// La ruta: los tres niveles; al buscar se van y salen los resultados
const RUTA = "details.nivel";
const LISTA = (nivel) => "ol.lecciones[data-lista='" + nivel + "']";
const RESULTADOS = "ol.lecciones[data-lista='resultados']";
const filas = (p, sel) => p.$$eval(sel + " li a", (as) => as.map((a) => ({ id: a.getAttribute("href").replace("#/aprender/", ""), t: a.querySelector(".lec-t").textContent.trim(), r: a.querySelector(".lec-r").textContent.replace(/\s+/g, " ").trim(), etq: (a.querySelector(".lec-etq") || { textContent: "" }).textContent.trim() })));
const ids = async (p, sel) => (await filas(p, sel)).map((f) => f.id);
const progreso = async (p, nivel) => (await p.locator("[data-testid=progreso-" + nivel + "]").textContent()).replace(/\s+/g, " ").trim();
const conRuta = async (p) => (await p.locator(RUTA).count()) === 3;
const estado = (p) => p.locator("[data-testid=resultados-estado]").innerText();
const buscar = async (p, texto) => { await p.fill(CAMPO, texto); await p.waitForSelector(texto.trim().length >= 2 ? "[data-testid=resultados-estado]" : RUTA + " > summary"); };
const sinDesborde = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const abrir = async (b, base, perfil, o = {}) => {
  const r = await nuevaPagina(b, { perfil, lugar: LUGAR, ...o });
  await r.p.goto(base + "#/aprender"); await esperarAprender(r.p);
  return r;
};

ejecutar("aprender-buscador", async ({ b, base }) => {
  // Las lecciones de un nivel que salen con un equipo: con móvil o cámara, las que son para todos o para ese equipo; sin saberlo, todas
  const paraEquipo = (equipo, nivel) => nivel.lecciones.filter((id) => !equipo || ["todos", equipo].includes(LECCION(id).para));

  titulo("A: la ruta según el equipo: cada nivel con sus lecciones, en orden, y su contador");
  {
    const caso = async (nombre, perfil, equipo, cuantas) => {
      const { ctx, p } = await abrir(b, base, perfil);
      for (const n of INDICE.niveles) {
        const esperadas = paraEquipo(equipo, n);
        const got = await ids(p, LISTA(n.id));
        ok(got.join() === esperadas.join(), nombre + ", " + n.titulo + ": " + got.join(", "));
        ok((await progreso(p, n.id)) === "0 de " + esperadas.length + " vistas", nombre + ", " + n.titulo + ": contador «" + (await progreso(p, n.id)) + "»");
      }
      ok(INDICE.niveles.map((n) => paraEquipo(equipo, n).length).join() === cuantas, nombre + ": " + cuantas + " lecciones por nivel");
      ok(p.errores.length === 0, nombre + ": sin errores " + p.errores.join(";"));
      await ctx.close();
    };
    await caso("cámara", PERFIL_CAMARA, "camara", "5,12,12");
    await caso("móvil", PERFIL_MOVIL, "movil", "6,9,10");
    await caso("sin responder el equipo", PERFIL_SIN_EQUIPO, null, "6,12,13");
    await caso("sin perfil", PERFIL_VACIO, null, "6,12,13");
    await caso("nunca abrió la app", undefined, null, "6,12,13");
  }

  titulo("B: marcar una lección como vista sube el contador de su nivel, también tras recargar, y la fila se marca; con móvil, una de cámara no cuenta");
  {
    const { ctx, p } = await abrir(b, base, PERFIL_CAMARA);
    const medio = paraEquipo("camara", INDICE.niveles[1]).length;
    ok((await progreso(p, "defiendo")) === "0 de " + medio + " vistas", "al empezar: «" + (await progreso(p, "defiendo")) + "»");
    // Modos es del nivel medio, que para un principiante va plegado: se abre el nivel y se toca
    await tocarLeccion(p, "la-rueda-de-modos");
    await p.waitForSelector("[data-accion=marcar-vista]");
    await p.click("[data-accion=marcar-vista]");
    await p.click("a.volver"); await esperarAprender(p);
    ok((await progreso(p, "defiendo")) === "1 de " + medio + " vistas", "tras marcarla: «" + (await progreso(p, "defiendo")) + "»");
    ok((await progreso(p, "empiezo")) === "0 de " + paraEquipo("camara", INDICE.niveles[0]).length + " vistas", "los otros niveles no cambian");
    const fila = (await filas(p, LISTA("defiendo")))[0];
    ok(fila.id === "la-rueda-de-modos" && /Vista/.test(fila.etq), "la fila lleva «Vista»: " + JSON.stringify(fila));
    await p.reload(); await esperarAprender(p);
    ok((await progreso(p, "defiendo")) === "1 de " + medio + " vistas", "al recargar sigue: «" + (await progreso(p, "defiendo")) + "»");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }
  {
    // Con móvil, Modos (de cámara) no está en la ruta: abierta con el buscador y marcada como vista, no cuenta en su nivel
    const { ctx, p } = await abrir(b, base, PERFIL_MOVIL);
    await p.goto(base + "#/aprender/la-rueda-de-modos"); await p.waitForSelector("[data-accion=marcar-vista]");
    await p.click("[data-accion=marcar-vista]");
    await p.click("a.volver"); await esperarAprender(p);
    ok((await progreso(p, "defiendo")) === "0 de " + paraEquipo("movil", INDICE.niveles[1]).length + " vistas", "con móvil, una de cámara vista no cuenta: «" + (await progreso(p, "defiendo")) + "»");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("C: buscar: el campo, los resultados con la idea clave, el glosario y el orden");
  {
    const { ctx, p } = await abrir(b, base, PERFIL_CAMARA);
    ok(await p.getByRole("searchbox", { name: "Buscar" }).count() === 1, "un campo de búsqueda con nombre «Buscar»");
    ok((await p.getAttribute(CAMPO, "placeholder")) === INDICE.etiquetas.buscarAyuda, "con el ejemplo de lo que se puede buscar");
    ok(await p.locator("[role=search]").count() === 1, "dentro de una región de búsqueda");
    ok(await conRuta(p) && await p.locator("[data-testid=resultados-estado]").count() === 0, "sin escribir, se ve la ruta");

    await buscar(p, "iso");
    ok(await p.locator(RUTA).count() === 0, "al buscar, la ruta desaparece");
    const t = await p.locator("[data-testid=resultados-glosario]").innerText();
    ok(/ISO/.test(t) && /sensibilidad a la luz/.test(t), "sale el término ISO con su definición: «" + t.replace(/\s+/g, " ").slice(0, 70) + "…»");
    const r = await filas(p, RESULTADOS);
    ok(r.length > 5 && r.every((f) => /^Idea clave: .{10,}/.test(f.r)), r.length + " lecciones, cada una con su idea clave (" + (r[0] && r[0].r.slice(0, 60)) + "…)");
    ok(!r.some((f) => /\[\[|\]\]/.test(f.r)), "la idea clave sin marcas de términos");
    ok((await estado(p)) === "Lecciones: " + r.length, "el estado dice cuántas: «" + (await estado(p)) + "»");
    ok(await p.locator("[data-testid=resultados-estado][role=status]").count() === 1, "el estado es una región «status» (se lee al cambiar)");

    await buscar(p, "histograma");
    ok((await ids(p, RESULTADOS))[0] === "modos-de-medicion", "«histograma»: primero la que lo lleva en el resumen");
    await buscar(p, "NIÑOS");
    ok((await ids(p, RESULTADOS))[0] === "fotografia-de-retrato", "«NIÑOS» (mayúsculas y eñe): primero «Retrato y familia»");
    await buscar(p, "ninos");
    ok((await ids(p, RESULTADOS))[0] === "fotografia-de-retrato", "«ninos» (sin eñe): la misma");
    await buscar(p, "modo av");
    ok(/Modo Av/.test(await p.locator("[data-testid=resultados-glosario]").innerText()), "«modo av» encuentra el término «Modo Av / A»");
    await buscar(p, "luz dura");
    ok((await ids(p, RESULTADOS))[0] === "luz-dura-y-luz-suave", "dos palabras: «luz dura»");

    await p.fill(CAMPO, "a");
    ok(await conRuta(p) && await p.locator("[data-testid=resultados-estado]").count() === 0, "con una sola letra no se busca: vuelve la ruta");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("D: sin resultados, y lo que se escribe nunca se pinta como HTML");
  {
    const { ctx, p } = await abrir(b, base, PERFIL_CAMARA);
    await buscar(p, "zzzzqqqq");
    const m = await estado(p);
    ok(m === "No hay nada sobre «zzzzqqqq». Prueba con otra palabra, por ejemplo ISO, enfoque o contraluz.", "el mensaje: «" + m + "»");
    ok(await p.locator(RESULTADOS).count() === 0 && await p.locator("[data-testid=resultados-glosario]").count() === 0, "sin filas ni glosario");
    for (const hostil of ["<img src=x onerror=window.__xss=1>", "$& $1", "<script>window.__xss=1</script>", "[[iso|ISO]]", "zzzz{n} {q}", "a".repeat(3000)]) {
      await p.fill(CAMPO, hostil);
      await p.waitForTimeout(150); // «$& $1» solo tiene una letra o número: no es búsqueda y no sale el estado
      const dato = await p.evaluate(() => ({
        xss: window.__xss, imgs: [...document.querySelectorAll(".pagina img, .pagina script")].filter(e => e.tagName !== "IMG" || !e.src.startsWith(location.origin + "/ollada/assets/") || e.hasAttribute("onerror")).length,
        estado: (document.querySelector("[data-testid=resultados-estado]") || { textContent: "" }).textContent
      }));
      ok(dato.xss === undefined && dato.imgs === 0, "«" + hostil.slice(0, 22) + "…» no se ejecuta ni crea elementos");
      if (hostil === "zzzz{n} {q}") ok(dato.estado.includes("«zzzz{n} {q}»"), "los huecos del mensaje no se rellenan dos veces: «" + dato.estado.slice(0, 50) + "»");
      if (hostil === "<img src=x onerror=window.__xss=1>") ok(dato.estado.includes("«<img src=x onerror=window.__xss=1>»"), "se enseña tal cual, como texto");
      if (hostil.startsWith("aaaa")) ok(dato.estado.length < 200, "el mensaje no crece con la consulta (" + dato.estado.length + " caracteres)");
      ok(await sinDesborde(p) <= 0, "sin desborde horizontal con «" + hostil.slice(0, 12) + "…»");
    }
    await p.fill(CAMPO, "$&");
    await p.waitForTimeout(150);
    ok(await p.locator("[data-testid=resultados-estado]").count() === 0 && await conRuta(p), "«$&» solo son signos: no es una búsqueda y sigue la ruta");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("E: Intro no recarga, Borrar vuelve a la ruta y la consulta sigue al volver de una lección");
  {
    const { ctx, p } = await abrir(b, base, PERFIL_CAMARA);
    await p.evaluate(() => { window.__marca = 1; });
    await buscar(p, "iso");
    await p.press(CAMPO, "Enter");
    ok(await p.evaluate(() => window.__marca === 1 && location.hash === "#/aprender"), "Intro no recarga la página");
    ok(await p.evaluate(() => document.activeElement !== document.querySelector("#buscar-aprender")), "Intro cierra el teclado (el campo pierde el foco)");
    ok(await p.locator(RESULTADOS).count() === 1, "y los resultados siguen");
    const primera = (await ids(p, RESULTADOS))[0];

    await p.click(RESULTADOS + " li a");
    await p.waitForSelector(".leccion-meta");
    ok(await p.evaluate(() => location.hash) === "#/aprender/" + primera, "un resultado abre su lección");
    await p.click("a.volver"); await p.waitForSelector(RESULTADOS);
    ok(await p.inputValue(CAMPO) === "iso" && await p.locator(RESULTADOS).count() === 1, "al volver, la consulta y los resultados siguen");

    ok(await p.locator(".borrar-busqueda").count() === 1, "con texto hay botón «Borrar la búsqueda»");
    ok((await p.getAttribute(".borrar-busqueda", "aria-label")) === "Borrar la búsqueda", "con su nombre");
    const caja = await p.locator(".borrar-busqueda").boundingBox();
    ok(caja.width >= 44 && caja.height >= 44, "de 44 px o más (" + Math.round(caja.width) + "×" + Math.round(caja.height) + ")");
    await p.click(".borrar-busqueda");
    ok(await p.inputValue(CAMPO) === "" && await conRuta(p), "Borrar vacía el campo y vuelve la ruta");
    ok(await p.evaluate(() => document.activeElement === document.querySelector("#buscar-aprender")), "y el foco queda en el campo");
    ok(await p.locator(".borrar-busqueda").count() === 0, "sin texto, el botón no está");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("F: a 320 px, en claro y oscuro: sin desbordes, con el campo y las filas a su tamaño");
  for (const esquema of ["light", "dark"]) {
    const { ctx, p } = await abrir(b, base, PERFIL_CAMARA, { viewport: { width: 320, height: 700 }, colorScheme: esquema });
    ok(await sinDesborde(p) <= 0, esquema + ": la lista sin desborde");
    await buscar(p, "iso");
    const c = await p.evaluate(() => { const r = document.querySelector("#buscar-aprender").getBoundingClientRect(); return { izq: r.left, der: r.right, alto: r.height, ancho: innerWidth }; });
    ok(c.izq >= 0 && c.der <= c.ancho && c.alto >= 44, esquema + ": el campo cabe y mide " + Math.round(c.alto) + " px de alto");
    ok(await sinDesborde(p) <= 0, esquema + ": los resultados sin desborde");
    const filasAlto = await p.$$eval(RESULTADOS + " li a", (as) => as.map((a) => a.getBoundingClientRect().height));
    ok(filasAlto.every((h) => h >= 44), esquema + ": todas las filas de 44 px o más");
    const color = await p.evaluate(() => { const i = getComputedStyle(document.querySelector("#buscar-aprender")); return { fondo: i.backgroundColor, texto: i.color }; });
    ok(color.fondo !== color.texto, esquema + ": el texto del campo no se confunde con su fondo (" + color.texto + " sobre " + color.fondo + ")");
    ok(p.errores.length === 0, esquema + ": sin errores " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("G: en inglés, todo en inglés");
  {
    const { ctx, p } = await abrir(b, base, PERFIL_CAMARA, { locale: "en-US" });
    const t = await p.locator(".pagina").innerText();
    // (innerText trae el texto como se ve: «LEVEL 1» va en mayúsculas)
    ok(/Level 1/i.test(t) && /Beginner/.test(t) && /Your level/.test(t) && new RegExp("0 of " + paraEquipo("camara", INDICE.niveles[0]).length + " seen").test(t), "el nivel, «Your level» y el contador en inglés");
    ok(await p.getByRole("searchbox", { name: "Search" }).count() === 1, "el campo se llama «Search»");
    await buscar(p, "iso");
    ok(/^Lessons: \d+$/.test(await estado(p)), "estado: «" + (await estado(p)) + "»");
    ok(/Glossary/.test(await p.locator(".pagina").innerText()), "«Glossary»");
    ok(/^Key idea: /.test((await filas(p, RESULTADOS))[0].r), "«Key idea:» en las filas");
    await buscar(p, "zzzzqqqq");
    ok((await estado(p)).startsWith("Nothing about “zzzzqqqq”."), "sin resultados: «" + (await estado(p)) + "»");
    // (el selector de idioma se llama «Español» en todos los idiomas)
    ok(!/[¿¡áéíóúñ]/i.test((await p.locator(".pagina").innerText()).replace(/Español/g, "")), "ni una letra del español");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }
});
