// La pantalla Aprender: la barra de abajo (cinco secciones), la ruta de lecciones en tres niveles y cada lección. Se comprueba que la barra no tapa
// el final de Hoy, que se llega a las lecciones y se vuelve (también con el botón «atrás»), que Hoy conserva su estado al volver (sin pedir la
// previsión otra vez), que una lección que no existe lo dice, que «Siguiente» lleva por la ruta y que todo se ve bien en 320, 360 y 390 px, en
// claro y oscuro, con letra normal y ancha.
//
// Ejecutar: node test/e2e/compilada/aprender.e2e.cjs   (antes: npm run build)
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, LUGAR, PERFIL, nuevaPagina, ok, titulo, ejecutar, esperarAprender, tocarLeccion } = require("../ayudas.cjs");

const dist = path.join(RAIZ, "dist");
if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.log("FALLA: no hay dist/. Compila antes con: npm run build");
  process.exit(1);
}

const PERFIL_MOVIL = { equipo: "movil", marca: "desconocida", objetivos: [], tripode: "no", nivel: "empiezo", respondidas: ["equipo", "tripode", "nivel"] };
// Sin responder el equipo: la ruta trae las 25
const PERFIL_SIN_EQUIPO = { equipo: "movil", marca: "desconocida", objetivos: [], tripode: "no", nivel: "empiezo", respondidas: ["nivel"] };
const LETRA_ANCHA = "* { font-family: 'DejaVu Sans', sans-serif !important; }";
const INDICE = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "es", "lecciones.json"), "utf8"));
const IDS = INDICE.niveles.flatMap((n) => n.lecciones);
const TOTAL = IDS.length;
// Lo que debe verse de cada lección sale de sus datos: el título y la etiqueta «Para cámara» / «Para móvil» según `para`
const LECCIONES = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "es", "lecciones", id + ".json"), "utf8"))]));
const TITULOS = Object.fromEntries(IDS.map((id) => [id, LECCIONES[id].titulo]));
const PARA = Object.fromEntries(IDS.map((id) => [id, INDICE.etiquetas.para[LECCIONES[id].para]]));
// Que los datos de ejemplo no se hayan vaciado: estas lecciones tienen que estar, con su título y su etiqueta
const ESPERADAS = { "la-rueda-de-modos": ["Modos: apertura, tiempo e ISO", "Para cámara"], "el-manual-de-verdad": ["El modo manual", "Para cámara"], "edicion-basica": ["Editar tus fotos", "Para todos"], "toca-para-enfocar-y-exponer": ["El móvil: tocar, luz baja y zoom", "Para móvil"], "lo-basico-de-la-composicion": ["Composición", "Para todos"], "luz-dura-y-luz-suave": ["La luz: dura, suave, dorada y azul", "Para todos"], "contraluz-y-siluetas": ["Luz difícil: contraluz, siluetas y flash", "Para todos"], "raw-y-jpeg": ["RAW y color", "Para todos"], "modos-de-medicion": ["Medir la luz y comprobarla", "Para cámara"], "modos-de-enfoque": ["Enfocar: automático y a mano", "Para cámara"], "distancias-focales": ["Objetivos, parasol y filtro UV", "Para todos"], "atardecer-y-amanecer": ["Atardecer y amanecer", "Para todos"], "fotografiar-la-luna": ["La luna", "Para todos"], "fotografia-nocturna": ["Noche y larga exposición", "Para todos"], "astrofotografia": ["Estrellas", "Para todos"], "fotografia-de-paisaje": ["Paisaje y viajes", "Para todos"], "fotografia-urbana": ["Ciudad y arquitectura", "Para todos"], "fotografia-de-retrato": ["Retrato y familia", "Para todos"], "fotografia-de-mascotas": ["Mascotas, fauna y deporte", "Para todos"], "fotografia-macro": ["Macro", "Para todos"], "fotografia-de-comida": ["Comida", "Para todos"], "distancia-altura-y-formato": ["El encuadre: distancia, altura y formato", "Para todos"], "composicion-avanzada": ["Composición avanzada: capas, espacio, color y formas", "Para todos"], "la-luz-como-herramienta": ["La luz como herramienta: dirección y sombras", "Para todos"], "tu-mirada": ["Tu mirada: series y estilo propio", "Para todos"] };

const activo = (p) => p.evaluate(() => [...document.querySelectorAll("nav.nav-inferior a")].filter((a) => a.getAttribute("aria-current") === "page").map((a) => a.textContent.trim()));
const hash = (p) => p.evaluate(() => location.hash);

ejecutar("aprender", async ({ b, base }) => {
  titulo("A: la barra de abajo en Hoy, sin tapar el final de la página");
  {
    const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    const enlaces = await p.evaluate(() => [...document.querySelectorAll("nav.nav-inferior a")].map((a) => ({ texto: a.textContent.trim(), href: a.getAttribute("href") })));
    ok(enlaces.map(a => a.href).join() === "#/hoy,#/mapa,#/equipo,#/herramientas,#/aprender" && enlaces.map(a => a.texto).join() === "Planificar,Mapa,Equipo,Herramientas,Aprender", "cinco secciones en orden");
    ok((await activo(p)).join() === "Planificar", "Hoy es el activo (" + (await activo(p)) + ")");
    await p.click(".informacion summary");
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const r = await p.evaluate(() => ({ pie: document.querySelector(".pie").getBoundingClientRect().bottom, barra: document.querySelector("nav.nav-inferior").getBoundingClientRect().top }));
    ok(r.pie <= r.barra + 0.5, "al llegar al final, el pie queda por encima de la barra (" + Math.round(r.pie) + " y " + Math.round(r.barra) + ")");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("B: la ruta: se llega desde la barra; tres niveles en orden, el tuyo abierto y con «Tu nivel», los demás plegados con su contador");
  {
    // PERFIL es de cámara y de nivel medio
    const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    await p.click("nav.nav-inferior a[href='#/aprender']");
    await esperarAprender(p);
    ok(await hash(p) === "#/aprender", "la dirección es #/aprender (" + await hash(p) + ")");
    ok(await p.locator("details.nivel[open]").count() === 0, "niveles plegados inicialmente");
    const inicio = await p.evaluate(() => [document.activeElement.tagName, window.scrollY]);
    await p.click("details.nivel[data-nivel=defiendo] summary");
    const l = await p.evaluate(() => ({
      h1: document.querySelector("h1").textContent.trim(),
      niveles: [...document.querySelectorAll("details.nivel")].map((d) => ({
        id: d.dataset.nivel, abierto: d.open, num: d.querySelector(".nivel-num").textContent.trim(), t: d.querySelector(".nivel-t").textContent.trim(),
        sub: d.querySelector(".nivel-sub").textContent.trim(), tuyo: !!d.querySelector(".nivel-tuyo"), progreso: d.querySelector(".nivel-progreso").textContent.replace(/\s+/g, " ").trim(),
        lista: (d.querySelector("ol.lecciones") || { dataset: {} }).dataset.lista, filas: d.querySelectorAll("ol.lecciones li a").length
      })),
      // Dentro de un nivel plegado las lecciones están en la página pero no se pintan (checkVisibility lo sabe; el tamaño, no)
      visibles: [...document.querySelectorAll("ol.lecciones li a")].filter((a) => a.checkVisibility()).map((a) => a.getAttribute("href").replace("#/aprender/", "")),
      primera: (() => { const a = document.querySelector("details.nivel[open] ol.lecciones li a"); return { href: a.getAttribute("href"), t: a.querySelector(".lec-t").textContent.trim(), min: a.querySelector(".lec-min").textContent.trim(), r: a.querySelector(".lec-r").textContent.trim() }; })(),
      sinGrupos: !document.querySelector("[data-grupo]") && !document.body.innerText.includes("Empieza aquí"),
      foco: document.activeElement && document.activeElement.tagName, scroll: window.scrollY
    }));
    ok(l.h1 === "Aprender", "el título es «Aprender» (" + l.h1 + ")");
    const esperados = INDICE.niveles.map((n, i) => [n.id, "Nivel " + (i + 1), n.titulo, n.subtitulo, n.id]);
    ok(JSON.stringify(l.niveles.map((n) => [n.id, n.num, n.t, n.sub, n.lista])) === JSON.stringify(esperados), "los tres niveles, en orden, con su número, título y subtítulo: " + l.niveles.map((n) => n.num + " " + n.t).join(" | "));
    ok(l.niveles.map((n) => n.abierto).join() === "false,true,false", "solo va abierto el nivel del perfil, Medio (" + l.niveles.map((n) => n.abierto).join() + ")");
    ok(l.niveles.filter((n) => n.tuyo).map((n) => n.id).join() === "defiendo", "«Tu nivel» solo en el suyo");
    // Con cámara no salen las del móvil (El móvil y El modo Pro del móvil): 5, 11 y 10 lecciones, y cada contador empieza en 0
    ok(l.niveles.map((n) => n.filas).join() === "5,12,12", "con cámara, 5, 12 y 12 lecciones (" + l.niveles.map((n) => n.filas).join() + ")");
    ok(l.niveles.map((n) => n.progreso).join("|") === "0 de 5 vistas|0 de 12 vistas|0 de 12 vistas", "los contadores: " + l.niveles.map((n) => n.progreso).join(" | "));
    ok(l.visibles.join() === INDICE.niveles[1].lecciones.join(), "solo se ven las del nivel abierto (" + l.visibles.length + ")");
    ok(l.primera.href === "#/aprender/la-rueda-de-modos" && l.primera.t === TITULOS["la-rueda-de-modos"] && l.primera.min === LECCIONES["la-rueda-de-modos"].minutos + "\u00a0min" && l.primera.r.length > 0, "la primera fila del nivel abierto: " + JSON.stringify(l.primera));
    ok(l.sinGrupos, "ya no hay «Empieza aquí» ni grupos por temas");
    ok(inicio[0] === "H1" && inicio[1] === 0, "el foco va al título y la ventana está arriba (" + l.foco + ", " + l.scroll + ")");
    ok((await activo(p)).join() === "Aprender", "Aprender pasa a ser el activo (" + (await activo(p)) + ")");
    // Tocar un nivel plegado lo abre y enseña sus lecciones
    await p.click("details.nivel[data-nivel='controlo'] > summary");
    ok(await p.evaluate(() => document.querySelector("details.nivel[data-nivel='controlo']").open), "tocar «Experto» lo abre");
    ok(await p.locator("ol.lecciones[data-lista='controlo'] a[href='#/aprender/tu-mirada']").isVisible(), "y se ven sus lecciones");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("C: una lección: contenido, términos tocables, volver y el botón «atrás»");
  {
    const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    await p.click("nav.nav-inferior a[href='#/aprender']"); await esperarAprender(p);
    await p.click("details.nivel[data-nivel=defiendo] summary");
    await p.click("details.nivel[open] ol.lecciones li a");
    await p.waitForSelector(".leccion-meta");
    ok(await hash(p) === "#/aprender/la-rueda-de-modos", "la dirección es la de la lección (" + await hash(p) + ")");
    const l = await p.evaluate(() => ({
      h1: document.querySelector("h1").textContent.trim(), meta: document.querySelector(".leccion-meta").textContent.replace(/\s+/g, " ").trim(),
      tipos: [...document.querySelectorAll("[class*='bloque-']")].map((e) => [...e.classList].find((c) => c.startsWith("bloque-"))),
      idea: (document.querySelector(".bloque-idea") || { textContent: "" }).textContent, pruebalo: (document.querySelector(".bloque-pruebalo") || { textContent: "" }).textContent,
      foco: document.activeElement && document.activeElement.tagName, scroll: window.scrollY
    }));
    ok(l.h1 === TITULOS["la-rueda-de-modos"], "el título es «" + TITULOS["la-rueda-de-modos"] + "» (" + l.h1 + ")");
    ok(l.meta === LECCIONES["la-rueda-de-modos"].minutos + " min · Para cámara", "la línea de datos: «" + l.meta + "»");
    ok(l.tipos.includes("bloque-idea") && l.tipos.includes("bloque-parrafo") && l.tipos.includes("bloque-lista") && l.tipos.includes("bloque-subtitulo") && l.tipos.includes("bloque-pruebalo"), "un elemento por tipo de bloque (" + l.tipos.join(",") + ")");
    // La idea clave se ve con su texto (las marcas [[id|texto]] del glosario, sin los corchetes)
    const idea = LECCIONES["la-rueda-de-modos"].bloques.find((b) => b.tipo === "idea").texto.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, "$1");
    ok(l.idea.includes(idea), "el bloque idea lleva la idea clave de la lección («" + l.idea.slice(0, 60) + "…»)");
    ok(/Pruébalo hoy/.test(l.pruebalo), "el bloque de práctica lleva «Pruébalo hoy»");
    ok(l.foco === "H1" && l.scroll === 0, "el foco va al título y la ventana está arriba (" + l.foco + ", " + l.scroll + ")");
    ok((await activo(p)).join() === "Aprender", "dentro de una lección, Aprender sigue activo (" + (await activo(p)) + ")");

    const termino = p.locator(".cuerpo button.termino, .pagina button.termino").first();
    await termino.click();
    const abierto = await p.evaluate(() => { const d = document.querySelector(".def"); return d ? d.textContent.trim() : null; });
    ok(abierto && abierto.length > 20, "tocar un término abre su definición: «" + (abierto || "").slice(0, 50) + "…»");
    await termino.click();
    ok(await p.locator(".def").count() === 0, "tocarlo otra vez la cierra");

    // El botón «atrás» del navegador: de la lección a la lista y de la lista a Hoy
    await p.goBack(); await esperarAprender(p);
    ok(await hash(p) === "#/aprender", "«atrás» desde la lección vuelve a la lista (" + await hash(p) + ")");
    await p.goBack(); await p.waitForSelector(".veredicto");
    ok(await hash(p) === "#/hoy", "y «atrás» otra vez vuelve a Hoy (" + await hash(p) + ")");
    // Y el enlace «← Aprender» de la lección lleva a la lista
    await p.goForward(); await p.goForward(); await p.waitForSelector(".leccion-meta");
    await p.click("a.volver"); await esperarAprender(p);
    ok(await hash(p) === "#/aprender", "«← Aprender» vuelve a la lista (" + await hash(p) + ")");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("D: Hoy conserva su estado al volver de Aprender (y no pide la previsión otra vez)");
  {
    const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    await p.click("[data-tab=luna]");
    ok(await p.getAttribute("[data-tab=luna]", "aria-selected") === "true", "la pestaña «Noche» está elegida");
    const antes = p.llamadas.forecast;
    ok(antes === 1, "hasta aquí, una sola petición de la previsión (" + antes + ")");
    await p.click("nav.nav-inferior a[href='#/aprender']"); await esperarAprender(p);
    await p.click("nav.nav-inferior a[href='#/hoy']"); await p.waitForSelector(".veredicto");
    ok(await p.getAttribute("[data-tab=luna]", "aria-selected") === "true", "al volver, la pestaña sigue siendo «Noche»");
    ok(p.llamadas.forecast === 1, "y la previsión no se ha vuelto a pedir (" + p.llamadas.forecast + ")");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("E: una lección que no existe lo dice y ofrece volver");
  {
    const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
    await p.goto(base + "#/aprender/no-existe");
    await p.waitForSelector("text=No encuentro esa lección");
    const enlace = await p.evaluate(() => { const a = document.querySelector(".pagina a[href='#/aprender']"); return a ? a.textContent.trim() : null; });
    ok(enlace, "hay un enlace a Aprender (" + enlace + ")");
    await p.click(".pagina a[href='#/aprender']");
    await esperarAprender(p);
    ok(await hash(p) === "#/aprender", "y lleva a la lista (" + await hash(p) + ")");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("G: el dibujo de la lección se pinta en la página, tiene texto alternativo y toma los colores del tema");
  for (const [esquema, tema, tinta, fondo] of [["light", "claro", "rgb(246, 246, 251)", "rgb(22, 30, 46)"], ["dark", "oscuro", "rgb(246, 246, 251)", "rgb(22, 30, 46)"]]) {
    const { ctx, p } = await nuevaPagina(b, { colorScheme: esquema, perfil: PERFIL, lugar: LUGAR });
    await p.goto(base + "#/aprender/la-rueda-de-modos"); await p.waitForSelector("figure.dibujo svg");
    const d = await p.evaluate(() => {
      // El dibujo de los modos, que lleva pie (la leyenda de los cuadros); el de la exposición, el primero, va sin pie
      const f = [...document.querySelectorAll("figure.dibujo")].find((x) => x.querySelector("figcaption")), s = f.querySelector("svg"), caja = s.getBoundingClientRect();
      return { imagenes: f.querySelectorAll("img").length, nombre: f.querySelector("[role=img]").getAttribute("aria-label"), textos: s.querySelectorAll("text").length,
        tinta: getComputedStyle(s.querySelector("text")).fill, fondo: getComputedStyle(s.querySelector("rect")).fill, pie: f.querySelector("figcaption").textContent.trim(),
        ancho: caja.width, alto: caja.height, viewBox: s.getAttribute("viewBox") };
    });
    ok(d.imagenes === 0 && d.textos >= 8, tema + ": es un SVG con texto en la página, no una imagen (" + d.textos + " textos)");
    ok(d.nombre.length > 20, tema + ": su nombre accesible es el texto alternativo («" + d.nombre.slice(0, 40) + "…»)");
    ok(d.tinta === tinta && d.fondo === fondo, tema + ": tinta " + d.tinta + " y fondo " + d.fondo + " del tema");
    ok(d.pie === "Cuadro lleno: lo eliges tú. Vacío: lo elige la cámara.", tema + ": con su pie");
    ok(d.ancho > 200 && d.viewBox === "0 0 358 196" && Math.abs(d.alto / d.ancho - 196 / 358) < 0.01, tema + ": se ve con un tamaño razonable y sus proporciones (" + Math.round(d.ancho) + " × " + Math.round(d.alto) + " px)");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("H: sin conexión, la lección y su dibujo se abren desde la caché (el dibujo va dentro de la app)");
  {
    const { ctx, p } = await nuevaPagina(b, { permisos: false, serviceWorkers: "allow", perfil: PERFIL, lugar: LUGAR });
    await p.goto(base); await p.waitForSelector("[data-tab]");
    await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 });
    await ctx.setOffline(true);
    await p.route("**/api.open-meteo.com/**", (r) => r.abort("internetdisconnected"));
    await p.goto(base + "#/aprender/la-rueda-de-modos");
    await p.reload(); await p.waitForSelector("figure.dibujo svg");
    const ancho = await p.evaluate(() => document.querySelector("figure.dibujo svg").getBoundingClientRect().width);
    ok(ancho > 0, "recargando la lección sin red, el dibujo se pinta (" + Math.round(ancho) + " px)");
    ok(await p.locator("h1.apr-titulo").innerText() === TITULOS["la-rueda-de-modos"], "y la lección también");
    await ctx.close();
  }

  titulo("H2: sin conexión, con móvil: el enlace de la receta abre su lección y su dibujo");
  {
    const { ctx, p } = await nuevaPagina(b, { permisos: false, serviceWorkers: "allow", perfil: PERFIL_MOVIL, lugar: LUGAR });
    await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
    await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 });
    await ctx.setOffline(true);
    await p.route("**/api.open-meteo.com/**", (r) => r.abort("internetdisconnected"));
    for (const [pestana, id] of [["atardecer", "toca-para-enfocar-y-exponer"], ["luna", "toca-para-enfocar-y-exponer"]]) {
      await p.goto(base + "#/hoy"); await p.reload(); await p.waitForSelector("[data-tab=" + pestana + "]");
      await p.click("[data-tab=" + pestana + "]");
      if (pestana === "luna") await p.click("#dias button[data-i='0']");
      await p.waitForSelector("#receta");
      if (await p.locator("#receta").getAttribute("open") === null) await p.click("#receta summary");
      await p.click("#receta a.aprende-por-que"); await p.waitForSelector("figure.dibujo svg");
      const ancho = await p.evaluate(() => document.querySelector("figure.dibujo svg").getBoundingClientRect().width);
      ok(await hash(p) === "#/aprender/" + id && ancho > 0, "sin red, desde la receta de " + pestana + " se abre «" + id + "» con su dibujo (" + ancho + " px)");
    }
    const propios = p.errores.filter((e) => !/ERR_INTERNET_DISCONNECTED/.test(e)); // la previsión cortada a propósito da ese aviso
    ok(propios.length === 0, "sin más errores: " + propios.join(";"));
    await ctx.close();
  }

  titulo("I: las lecciones: cada una se abre desde la ruta, con su título y su dibujo (o su foto, en las de PRO), sin desbordar a 320 px");
  {
    ok(Object.keys(ESPERADAS).every((id) => IDS.includes(id) && TITULOS[id] === ESPERADAS[id][0] && PARA[id] === ESPERADAS[id][1]), "el índice trae las lecciones esperadas, con su título y para quién son (" + IDS.join(", ") + ")");
    // Sin responder el equipo, la ruta trae las 25
    const { ctx, p } = await nuevaPagina(b, { viewport: { width: 320, height: 800 }, perfil: PERFIL_SIN_EQUIPO, lugar: LUGAR });
    await p.goto(base + "#/aprender"); await esperarAprender(p);
    const filas = await p.evaluate(() => [...document.querySelectorAll("ol.lecciones li a")].map((a) => a.querySelector(".lec-t").textContent.trim()));
    ok(JSON.stringify(filas) === JSON.stringify(IDS.map((id) => TITULOS[id])), "la ruta las muestra todas, en orden: " + filas.join(" | "));
    for (const id of IDS) {
      await p.goto(base + "#/aprender"); await esperarAprender(p);
      await tocarLeccion(p, id);
      await p.waitForSelector(".leccion-meta");
      if (id === "filtros-nd") {
        const calcular = p.locator("a.primaria[href='#/herramientas/nd']");
        ok(await calcular.isVisible() && (await calcular.innerText()).includes("ND"), "enlace a la calculadora ND");
        ok((await p.innerText("h1")) === TITULOS[id] && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "lección ND en 320 px");
        await calcular.click();
        await p.waitForSelector("output");
        ok((await p.innerText("output")).includes("8,192"), "la lección abre la herramienta de exposición ND");
        continue;
      }
      await p.waitForSelector("figure.dibujo svg, figure.foto img", { state: "attached" });
      // La imagen principal es la primera figura: un dibujo (su svg y su nombre accesible) o, en las de PRO, una foto (su img y su alt)
      const r = await p.evaluate(() => {
        const f = document.querySelector("figure.dibujo, figure.foto"), dibujo = f.classList.contains("dibujo");
        return {
          h1: document.querySelector("h1").textContent.trim(), ancho: f.querySelector(dibujo ? "svg" : "img").getBoundingClientRect().width,
          alt: dibujo ? f.querySelector("[role=img]").getAttribute("aria-label") : f.querySelector("img").getAttribute("alt"), pagina: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          meta: document.querySelector(".leccion-meta").textContent.trim()
        };
      });
      ok(r.h1 === TITULOS[id], id + ": el título es «" + r.h1 + "»");
      ok(r.ancho > 0 && r.alt.length > 20, id + ": su dibujo o su foto carga y tiene texto alternativo");
      ok(r.pagina <= 0, id + ": no desborda a 320 px");
      ok(r.meta.endsWith(" · " + PARA[id]), id + ": «" + r.meta + "» (debe acabar en «" + PARA[id] + "»)");
      // Cada término tocable de la lección abre su definición (y tocarlo otra vez la cierra)
      const nTerminos = await p.locator("button.termino").count();
      let abren = 0;
      for (let i = 0; i < nTerminos; i++) {
        const t = p.locator("button.termino").nth(i);
        await t.click();
        const def = await p.evaluate(() => { const d = document.querySelector(".def"); return d ? d.textContent.trim() : ""; });
        if (def.length > 20) abren++;
        await t.click();
      }
      ok(abren === nTerminos, id + ": sus " + nTerminos + " términos abren su definición (" + abren + ")");
    }
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("J: la receta enlaza a su lección («Aprende por qué estos ajustes»)");
  {
    // La receta abierta de la pestaña que se pide, con el enlace que lleva (o null si no hay)
    const enlaceDe = async (p, pestana) => {
      await p.click("[data-tab=" + pestana + "]");
      if (pestana === "luna") await p.click("#dias button[data-i='0']");
      await p.waitForSelector("#receta, .invitacion");
      if (await p.locator("#receta").count() && !(await p.locator("#receta").getAttribute("open") !== null)) await p.click("#receta summary");
      return p.evaluate(() => { const a = document.querySelector("#receta a.aprende-por-que"); return a ? { href: a.getAttribute("href"), texto: a.textContent.replace(/\s+/g, " ").trim() } : null; });
    };
    {
      const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
      await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
      // La receta de cámara enlaza a la lección de su escena: amanecer y atardecer, a «Atardecer y amanecer»; la luna, a «La luna»
      const SOL = "atardecer-y-amanecer", LUNA = "fotografiar-la-luna";
      const a = await enlaceDe(p, "atardecer");
      ok(a && a.href === "#/aprender/" + SOL && a.texto.includes("Aprende por qué estos ajustes") && a.texto.includes(TITULOS[SOL] + " · " + LECCIONES[SOL].minutos + " min"), "Atardecer con cámara: el enlace a «" + TITULOS[SOL] + "» (" + JSON.stringify(a) + ")");
      const orden = await p.evaluate(() => { const l = document.querySelector("#receta a.aprende-por-que"), ol = document.querySelector("#receta .toma"); return !!(ol.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING); });
      ok(orden, "va después de los pasos");
      const luna = await enlaceDe(p, "luna");
      ok(luna && luna.href === "#/aprender/" + LUNA && luna.texto.includes(TITULOS[LUNA] + " · " + LECCIONES[LUNA].minutos + " min"), "Noche con trípode «a veces» (hoy sin él): el enlace a «" + TITULOS[LUNA] + "» (" + JSON.stringify(luna) + ")");
      await p.click("[data-tripode=si]");
      const manual = await p.evaluate(() => { const a = document.querySelector("#receta a.aprende-por-que"); return a ? a.getAttribute("href") : null; });
      ok(manual === "#/aprender/" + LUNA, "al decir que hoy sí llevas trípode, la receta pasa a modo M y el enlace sigue en «" + TITULOS[LUNA] + "» (" + manual + ")");
      await p.click("#receta a.aprende-por-que");
      await p.waitForSelector(".leccion-meta");
      ok(await hash(p) === "#/aprender/" + LUNA && await p.locator("h1").innerText() === TITULOS[LUNA], "al pulsarlo se abre esa lección (" + await hash(p) + ")");
      ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
      await ctx.close();
    }
    {
      const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
      await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
      await enlaceDe(p, "amanecer");
      await p.click("#receta a.aprende-por-que"); await p.waitForSelector(".leccion-meta");
      ok(await hash(p) === "#/aprender/atardecer-y-amanecer" && await p.locator("h1").innerText() === TITULOS["atardecer-y-amanecer"], "el enlace de la receta de Amanecer abre «" + TITULOS["atardecer-y-amanecer"] + "»");
      await ctx.close();
    }
    {
      // En nivel experto, la receta de cámara va en M: el atardecer y el amanecer enlazan a «El modo manual»; la luna sigue en «La luna» (tanda 8)
      const MANUAL = "el-manual-de-verdad";
      const { ctx, p } = await nuevaPagina(b, { perfil: { ...PERFIL, nivel: "controlo" }, lugar: LUGAR });
      await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
      for (const pestana of ["atardecer", "amanecer"]) {
        const a = await enlaceDe(p, pestana);
        ok(a && a.href === "#/aprender/" + MANUAL && a.texto.includes(TITULOS[MANUAL] + " · " + LECCIONES[MANUAL].minutos + " min"), pestana + ", experto con cámara: el enlace a «" + TITULOS[MANUAL] + "» (" + JSON.stringify(a) + ")");
      }
      const luna = await enlaceDe(p, "luna");
      ok(luna && luna.href === "#/aprender/fotografiar-la-luna", "la luna, experto con cámara: el enlace sigue en «" + TITULOS["fotografiar-la-luna"] + "» (" + JSON.stringify(luna) + ")");
      await enlaceDe(p, "atardecer");
      await p.click("#receta a.aprende-por-que"); await p.waitForSelector(".leccion-meta");
      ok(await hash(p) === "#/aprender/" + MANUAL && await p.locator("h1").innerText() === TITULOS[MANUAL], "al pulsarlo se abre «" + TITULOS[MANUAL] + "» (" + await hash(p) + ")");
      ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
      await ctx.close();
    }
    {
      const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL_MOVIL, lugar: LUGAR });
      await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
      // Los minutos, los de la lección en sus datos (cambian si se reescribe)
      const DESTINO = { amanecer: ["toca-para-enfocar-y-exponer", "El móvil: tocar, luz baja y zoom", LECCIONES["toca-para-enfocar-y-exponer"].minutos], atardecer: ["toca-para-enfocar-y-exponer", "El móvil: tocar, luz baja y zoom", LECCIONES["toca-para-enfocar-y-exponer"].minutos], luna: ["toca-para-enfocar-y-exponer", "El móvil: tocar, luz baja y zoom", LECCIONES["toca-para-enfocar-y-exponer"].minutos] };
      for (const pestana of ["amanecer", "atardecer", "luna"]) {
        const a = await enlaceDe(p, pestana);
        const [id, titulo, minutos] = DESTINO[pestana];
        ok(a && a.href === "#/aprender/" + id && a.texto.includes("Aprende por qué estos ajustes") && a.texto.includes(titulo + " · " + minutos + " min"), "con móvil, en " + pestana + ": el enlace a «" + titulo + "» (" + JSON.stringify(a) + ")");
      }
      await p.click("#receta a.aprende-por-que"); await p.waitForSelector(".leccion-meta");
      ok(await hash(p) === "#/aprender/toca-para-enfocar-y-exponer" && (await p.locator(".leccion-meta").innerText()).endsWith("Para móvil"), "el enlace de la receta de móvil abre su lección (" + await hash(p) + ")");
      await ctx.close();
    }
    for (const [esquema, ancho] of [["dark", 320], ["light", 320], ["dark", 390]]) {
      const { ctx, p } = await nuevaPagina(b, { viewport: { width: ancho, height: 900 }, colorScheme: esquema, perfil: PERFIL, lugar: LUGAR });
      await p.goto(base + "#/hoy"); await p.waitForSelector(".veredicto");
      await enlaceDe(p, "atardecer");
      await p.addStyleTag({ content: LETRA_ANCHA });
      const r = await p.evaluate(() => { const a = document.querySelector("#receta a.aprende-por-que").getBoundingClientRect(), borde = document.documentElement.clientWidth; return { derecha: a.right, borde, alto: a.height, pagina: document.documentElement.scrollWidth - borde }; });
      ok(r.derecha <= r.borde + 0.5 && r.pagina <= 0 && r.alto >= 44, esquema + ", " + ancho + " px, letra ancha: el enlace cabe (" + Math.round(r.derecha) + " de " + r.borde + ", alto " + Math.round(r.alto) + ")");
      await ctx.close();
    }
  }

  titulo("K: el índice de apartados: sale con tres o más, lleva a cada subtítulo, es tocable y no cambia la dirección");
  {
    const { ctx, p } = await nuevaPagina(b, { viewport: { width: 360, height: 800 }, perfil: PERFIL, lugar: LUGAR });
    await p.goto(base + "#/aprender/modos-de-medicion"); await p.waitForSelector(".leccion-meta");
    const l = await p.evaluate(() => ({
      navs: document.querySelectorAll("nav.indice-leccion").length,
      etiqueta: (document.querySelector("nav.indice-leccion") || { getAttribute: () => "" }).getAttribute("aria-label"),
      botones: [...document.querySelectorAll("nav.indice-leccion button")].map((x) => x.textContent.trim()),
      subtitulos: [...document.querySelectorAll("h2.bloque-subtitulo")].map((h) => h.textContent.trim()),
      trasLaMeta: !!document.querySelector(".fotoTitulo:has(.apr-meta) ~ nav.indice-leccion"),
      bajo: Math.min(...[...document.querySelectorAll("nav.indice-leccion button")].map((x) => x.getBoundingClientRect().height))
    }));
    ok(l.navs === 1 && l.etiqueta === "En esta lección", "hay un índice, con su nombre accesible (" + l.navs + ", «" + l.etiqueta + "»)");
    ok(l.botones.length >= 5 && l.botones.join("|") === l.subtitulos.join("|"), "un botón por cada subtítulo, en su orden: " + l.botones.join(" | "));
    ok(l.trasLaMeta, "va después de la portada con los minutos");
    ok(l.bajo >= 44, "cada botón se toca bien (" + Math.round(l.bajo) + " px de alto)");
    const ultimo = l.botones.length - 1;
    await p.locator("nav.indice-leccion button").nth(ultimo).click();
    await p.waitForFunction((t) => { const h = document.activeElement; return !!h && h.tagName === "H2" && h.textContent.trim() === t; }, l.subtitulos[ultimo]);
    await p.waitForFunction(() => { const y = window.scrollY; if (window.__y === y) return true; window.__y = y; return false; }, null, { polling: 120 });
    const pos = await p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { top: r.top, alto: window.innerHeight, y: window.scrollY, hash: location.hash }; });
    ok(pos.y > 0 && pos.top >= -1 && pos.top < pos.alto, "al pulsar el último, su subtítulo queda a la vista y con el foco (a " + Math.round(pos.top) + " px del borde, " + Math.round(pos.y) + " px de scroll)");
    ok(pos.hash === "#/aprender/modos-de-medicion", "la dirección no cambia (" + pos.hash + ")");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }
  {
    // Sin tres apartados no hay índice: se comprueba con los datos, con la primera lección que tenga menos
    const corta = IDS.find((id) => LECCIONES[id].bloques.filter((x) => x.tipo === "subtitulo").length < 3);
    if (corta) {
      const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
      await p.goto(base + "#/aprender/" + corta); await p.waitForSelector(".leccion-meta");
      ok(await p.locator("nav.indice-leccion").count() === 0, corta + ": con menos de tres apartados, sin índice");
      await ctx.close();
    } else console.log("   (todas las lecciones tienen tres apartados o más: no hay una corta que probar)");
  }

  titulo("M: «Siguiente» al final de la lección: la siguiente de la ruta, también al cambiar de nivel, según tu equipo, y el final de la ruta");
  {
    const siguiente = (p) => p.evaluate(() => {
      const a = document.querySelector("a.siguiente");
      return a ? { href: a.getAttribute("href"), rotulo: a.querySelector(".sig-rotulo").textContent.trim(), t: a.querySelector(".sig-t").textContent.trim(), min: a.querySelector(".sig-min").textContent.trim(), alto: a.getBoundingClientRect().height } : null;
    });
    const abrirLeccion = async (p, id) => { await p.goto(base + "#/aprender/" + id); await p.waitForSelector(".leccion-meta"); };
    // Con cámara (PERFIL)
    let { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR });
    await abrirLeccion(p, "atardecer-y-amanecer");
    let s = await siguiente(p);
    ok(s && s.href === "#/aprender/fotografia-de-retrato" && s.rotulo === "Siguiente" && s.t === "Retrato y familia" && s.min === "3\u00a0min", "Atardecer: «Siguiente», Retrato y familia: " + JSON.stringify(s));
    ok(s && s.alto >= 44, "se toca bien (" + (s && s.alto) + " px)");
    ok(!(await p.evaluate(() => document.querySelector(".pagina").innerText.includes("Para seguir"))), "ya no lleva el párrafo «Para seguir»");
    // Tocarla abre la siguiente arriba, con el foco en su título y su nombre en la pestaña
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await p.click("a.siguiente");
    await p.waitForFunction(() => document.querySelector("h1").textContent.trim() === "Retrato y familia");
    const tras = await p.evaluate(() => ({ hash: location.hash, scroll: window.scrollY, foco: document.activeElement && document.activeElement.tagName, titulo: document.title }));
    ok(tras.hash === "#/aprender/fotografia-de-retrato" && tras.scroll === 0 && tras.foco === "H1" && tras.titulo.startsWith("Retrato y familia"), "abre Retrato y familia, arriba y con el foco en el título: " + JSON.stringify(tras));
    await abrirLeccion(p, "luz-dura-y-luz-suave");
    ok((await siguiente(p)).href === "#/aprender/atardecer-y-amanecer", "con cámara, La luz lleva a Atardecer (se salta El móvil)");
    await abrirLeccion(p, "fotografia-de-paisaje");
    s = await siguiente(p);
    ok(s && s.href === "#/aprender/la-rueda-de-modos" && s.rotulo === "Siguiente nivel: Medio", "al acabar un nivel: «Siguiente nivel: Medio», Modos: " + JSON.stringify(s));
    await abrirLeccion(p, "tu-mirada");
    ok(await siguiente(p) === null, "en la última de la ruta no hay «Siguiente»");
    ok((await p.locator("[data-testid=fin-ruta]").innerText()).trim() === INDICE.etiquetas.finRuta, "y dice que se ha llegado al final de la ruta");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
    // Con móvil se salta las de cámara, también desde una de cámara abierta con el buscador
    ({ ctx, p } = await nuevaPagina(b, { perfil: PERFIL_MOVIL, lugar: LUGAR }));
    await abrirLeccion(p, "luz-dura-y-luz-suave");
    ok((await siguiente(p)).href === "#/aprender/toca-para-enfocar-y-exponer", "con móvil, La luz lleva a El móvil");
    await abrirLeccion(p, "fotografia-de-paisaje");
    s = await siguiente(p);
    ok(s && s.href === "#/aprender/distancias-focales" && s.rotulo === "Siguiente nivel: Medio", "con móvil, el nivel medio empieza en Objetivos: " + JSON.stringify(s));
    await abrirLeccion(p, "la-rueda-de-modos");
    ok((await siguiente(p)).href === "#/aprender/distancias-focales", "desde Modos (de cámara), la siguiente que sirve con móvil");
    ok(p.errores.length === 0, "sin errores: " + p.errores.join(";"));
    await ctx.close();
  }

  titulo("F: medidas: 320, 360 y 390 px, claro y oscuro, letra normal y ancha");
  for (const esquema of ["light", "dark"]) {
    for (const [nombreLetra, css] of [["la del sistema", null], ["una letra ancha", LETRA_ANCHA]]) {
      for (const ancho of [320, 360, 390]) {
        const { ctx, p } = await nuevaPagina(b, { viewport: { width: ancho, height: 900 }, colorScheme: esquema, perfil: PERFIL, lugar: LUGAR });
        for (const destino of ["#/hoy", "#/aprender", ...IDS.map((id) => "#/aprender/" + id)]) {
          await p.goto(base + destino);
          if (destino.startsWith("#/aprender/")) {
            await p.waitForFunction(t => document.querySelector("h1.apr-titulo")?.textContent === t, TITULOS[destino.split("/").pop()]);
          } else await p.waitForSelector(destino === "#/hoy" ? ".veredicto" : "details.nivel > summary");
          if (css && destino === "#/hoy") await p.addStyleTag({ content: css });
          const r = await p.evaluate(() => {
            const borde = document.documentElement.clientWidth, main = document.querySelector("main");
            const fuera = [...main.querySelectorAll("*")].filter((e) => { const x = e.getBoundingClientRect(); return x.width > 0 && x.right > borde + 0.5; }).length;
            return {
              pagina: document.documentElement.scrollWidth - borde, fuera,
              barra: [...document.querySelectorAll("nav.nav-inferior a")].map((a) => a.getBoundingClientRect().height)
            };
          });
          ok(r.pagina <= 0 && r.fuera === 0 && r.barra.length === 5 && r.barra.every((h) => h >= 44),
            esquema + ", " + nombreLetra + ", " + ancho + " px, " + destino + (r.pagina > 0 ? " (desborda " + r.pagina + ")" : "") + (r.fuera ? " (" + r.fuera + " elementos se salen)" : "") + (r.barra.every((h) => h >= 44) ? "" : " (barra baja: " + r.barra + ")"));
          ok(p.errores.length === 0, "  sin errores: " + p.errores.join(";"));
        }
        await ctx.close();
      }
    }
  }
}, undefined);
