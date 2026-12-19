// Pruebas de la validación de las lecciones (estructura, bloques, la ruta por niveles, minutos, fotos y dibujos). Se ejecutan con: npm test (o npx vitest run). Las ayudas comunes están en ayudas-datos.js.
import assert from "node:assert/strict";
import { cargarDeDisco as cargarDatos, carpetaDeIdioma, idiomasDeDatos } from "../../scripts/datos-de-disco.mjs";
import * as Datos from "../../src/nucleo/validacion/index.js";
import { minutosDeLectura, palabrasDeLeccion } from "../../src/nucleo/validacion/lecciones.js";
import { datosIncluidos } from "../../src/datos-incluidos.js";
import { conUnidadesJuntas } from "../../src/nucleo/unidades.js";
import { DIBUJOS } from "../../src/dibujos/index.js";
import { FOTOS } from "../../src/fotos/index.js";
import { prueba, errores, contiene } from "./ayudas-datos.js";

/* ---------- Las lecciones (Aprender) ---------- */
const LECCION = "la-rueda-de-modos";

const palabrasDe = (n) => Array.from({ length: n }, (_, i) => "palabra" + i).join(" ");

const bloquesDe = (c) => c.lecciones.porId[LECCION].bloques;
// Mete un bloque en la lección de prueba antes de su «Pruébalo hoy», para que siga la plantilla (el «Pruébalo hoy» es lo último)
const meter = (c, b) => { const bl = bloquesDe(c); bl.splice(bl.findIndex((x) => x.tipo === "pruebalo"), 0, b); };

const FOTO = Object.keys(FOTOS)[0];

// Las fotos de las lecciones, todas del autor: los dos pares de una misma fuente de Vigo, de noche, con el mismo encuadre (se comparan a simple vista), las de
// las cuatro lecciones de PRO y la flor de Macro (17 dic 2026)
const FOTOS_DE_LECCION = {
  "fotografia-urbana": ["fuente-quemada", "fuente-protegida"], // «Si te sale así»: +1 y -1, mismo tiempo e ISO
  "fotografia-nocturna": ["fuente-agua-congelada", "fuente-agua-en-velo"], // 1/125 s y 1 s
  "fotografia-macro": ["flor-franja-nitida"], // «Muy poca zona nítida»: la flor, de frente, cabe entera en la franja
  "distancia-altura-y-formato": ["gaviota-horizontal", "gaviota-vertical"],
  "composicion-avanzada": ["ria-capas", "isla-espacio"],
  "la-luz-como-herramienta": ["muralla-luz-lateral", "mirador-contraluz"],
  "tu-mirada": ["ria-serie"]
};

/* ---------- El simulador de exposición: un tipo de bloque con su propio texto ---------- */
const bloqueSimulador = (c) => c.lecciones.porId["la-rueda-de-modos"].bloques.find((b) => b.tipo === "simulador");

prueba("lecciones: los datos reales son válidos y están en la carga", async () => {
  const c = cargarDatos();
  assert.deepEqual(Datos.validar(c), []);
  assert.ok(c.lecciones.indice.niveles[1].lecciones.includes(LECCION));
  // Las lecciones de la carga son las de data/, con el número y su unidad juntos (ver unidades.test.js)
  assert.deepEqual((await datosIncluidos()).lecciones, conUnidadesJuntas(c.lecciones));
});

prueba("lecciones: falta el índice", () => {
  assert.ok(contiene(errores((c) => { delete c.lecciones; }), "lecciones.json"));
});

prueba("lecciones: una del índice sin archivo", () => {
  assert.ok(contiene(errores((c) => { c.lecciones.indice.niveles[0].lecciones.push("fantasma"); }), "fantasma"));
});

prueba("lecciones: bloque desconocido, sin texto o dibujo sin alt", () => {
  assert.ok(contiene(errores((c) => { meter(c, { tipo: "video" }); }), "«video»"));
  assert.ok(contiene(errores((c) => { meter(c, { tipo: "parrafo" }); }), ".texto"));
  assert.ok(contiene(errores((c) => { meter(c, { tipo: "dibujo", id: "modos", pie: "Un pie" }); }), ".alt"));
  assert.ok(contiene(errores((c) => { meter(c, { tipo: "lista", items: [] }); }), ".items"));
});

prueba("lecciones: una foto debe existir en src/fotos/ y llevar su texto alternativo y su pie", () => {
  assert.ok(contiene(errores((c) => { meter(c, { tipo: "foto", id: "inventada", alt: "a", pie: "p" }); }), "la foto «inventada» no existe"));
  assert.ok(contiene(errores((c) => { meter(c, { tipo: "foto", pie: "p", alt: "a" }); }), ".id"));
  assert.ok(contiene(errores((c) => { meter(c, { tipo: "foto", id: FOTO, pie: "p" }); }), ".alt"));
  assert.ok(contiene(errores((c) => { meter(c, { tipo: "foto", id: FOTO, alt: "a" }); }), ".pie"));
  assert.deepEqual(errores((c) => { meter(c, { tipo: "foto", id: FOTO, alt: "a", pie: "p" }); }), []);
  // El alt y el pie de una foto no cuentan para el límite de palabras
  assert.ok(!contiene(errores((c) => { meter(c, { tipo: "foto", id: FOTO, alt: palabrasDe(500), pie: palabrasDe(100) }); }), "palabras"));
});

prueba("lecciones: las que llevan fotos tienen las suyas, en orden, con su texto alternativo y su pie, en español y en inglés", () => {
  for (const idioma of idiomasDeDatos()) {
    for (const [id, esperadas] of Object.entries(FOTOS_DE_LECCION)) {
      const fotos = cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId[id].bloques.filter((b) => b.tipo === "foto");
      assert.deepEqual(fotos.map((b) => b.id), esperadas, idioma + " " + id);
      fotos.forEach((b) => { assert.ok(FOTOS[b.id], idioma + ": " + b.id); assert.ok(b.alt.length > 60 && b.pie.length > 40, idioma + ": " + b.id + " lleva alt y pie de verdad"); });
    }
  }
});

prueba("lecciones: «Si te sale así» de Ciudad y arquitectura va antes de las dos fotos y las explica con las cifras de cada una", () => {
  for (const idioma of idiomasDeDatos()) {
    const b = cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId["fotografia-urbana"].bloques;
    const i = b.findIndex((x) => x.tipo === "foto");
    assert.equal(b[i - 1].tipo, "subtitulo", idioma + ": un subtítulo justo antes de la primera foto");
    assert.equal(b[i + 1].tipo, "foto", idioma + ": las dos fotos van seguidas");
    assert.ok(/\+1/.test(b[i].pie) && /-1/.test(b[i + 1].pie), idioma + ": el pie de cada foto dice su compensación");
    assert.ok(/1[,.]6 s/.test(b[i].pie) && /ISO 400/.test(b[i + 1].pie), idioma + ": y el tiempo y el ISO, que son los mismos");
  }
});

prueba("lecciones: términos del glosario", () => {
  const poner = (texto) => (c) => { meter(c, { tipo: "parrafo", texto }); };
  assert.ok(contiene(errores(poner("Mira [[no-existe|algo]]")), "«no-existe»"));
  assert.ok(contiene(errores(poner("Mira [[apertura]]")), "mal escrito"));
  assert.deepEqual(errores(poner("Mira la [[apertura|apertura]]")), []);
});

prueba("lecciones: límites de palabras, minutos y público", () => {
  assert.ok(contiene(errores((c) => { meter(c, { tipo: "parrafo", texto: palabrasDe(1751) }); }), "palabras"));
  // El alt y el pie de un dibujo no cuentan para el límite
  assert.ok(!contiene(errores((c) => { meter(c, { tipo: "dibujo", id: "x", alt: palabrasDe(500), pie: palabrasDe(100) }); }), "palabras"));
  assert.ok(contiene(errores((c) => { c.lecciones.porId[LECCION].minutos = 0; }), "minutos"));
  assert.ok(contiene(errores((c) => { c.lecciones.porId[LECCION].minutos = 30; }), "minutos"));
  assert.ok(contiene(errores((c) => { c.lecciones.porId[LECCION].para = "tablet"; }), ".para"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas.noExiste = ""; }), "etiquetas.noExiste"));
});

// Una lección con la plantilla de la ruta (17 dic 2026): una idea clave antes del primer apartado y un solo «Pruébalo hoy», que es lo último
// (desde la tanda 6, «Siguiente» sustituye al párrafo «Para seguir»). Su `nivel` es el del nivel de la ruta en el que está: la de prueba, en el medio.
const conPlantilla = (c, cambiar) => {
  const l = c.lecciones.porId[LECCION];
  l.nivel = "defiendo";
  l.bloques = [
    { tipo: "dibujo", id: "modos", alt: "Un dibujo" },
    { tipo: "idea", texto: "La idea clave." },
    { tipo: "subtitulo", texto: "Qué es" }, { tipo: "parrafo", texto: "Un párrafo." },
    { tipo: "subtitulo", texto: "Cómo se hace" }, { tipo: "lista", items: ["Un paso.", "Otro paso."] },
    { tipo: "subtitulo", texto: "Con el móvil" }, { tipo: "parrafo", texto: "Otro párrafo." },
    { tipo: "pruebalo", texto: "Haz una foto." }
  ];
  if (cambiar) cambiar(l);
};

prueba("lecciones: el nivel es obligatorio y es el del nivel de la ruta en el que está la lección", () => {
  assert.deepEqual(errores((c) => conPlantilla(c)), []);
  ["empiezo", "controlo"].forEach((n) => assert.ok(contiene(errores((c) => conPlantilla(c, (l) => { l.nivel = n; })), "lecciones/la-rueda-de-modos.nivel: debe ser «defiendo»"), n));
  ["experto", "", 1, null].forEach((n) => assert.ok(contiene(errores((c) => conPlantilla(c, (l) => { l.nivel = n; })), ".nivel"), JSON.stringify(n)));
  assert.ok(contiene(errores((c) => conPlantilla(c, (l) => { delete l.nivel; })), ".nivel"), "sin nivel no vale: todas siguen la ruta");
});

prueba("lecciones: la lección sigue la plantilla: una sola idea clave, antes del primer apartado", () => {
  const otraIdea = (l) => { l.bloques.splice(4, 0, { tipo: "idea", texto: "Otra idea." }); };
  assert.ok(contiene(errores((c) => conPlantilla(c, otraIdea)), "una sola idea clave"));
  const sinIdea = (l) => { l.bloques = l.bloques.filter((b) => b.tipo !== "idea"); };
  assert.ok(contiene(errores((c) => conPlantilla(c, sinIdea)), "una sola idea clave"));
  const ideaTarde = (l) => { const [idea] = l.bloques.splice(1, 1); l.bloques.splice(3, 0, idea); };
  assert.ok(contiene(errores((c) => conPlantilla(c, ideaTarde)), "antes del primer apartado"));
});

prueba("lecciones: un solo «Pruébalo hoy», y es lo último (ni siquiera el antiguo «Para seguir» va detrás)", () => {
  const otroPruebalo = (l) => { l.bloques.splice(4, 0, { tipo: "pruebalo", texto: "Otra práctica." }); };
  assert.ok(contiene(errores((c) => conPlantilla(c, otroPruebalo)), "un solo «Pruébalo hoy»"));
  const sinPruebalo = (l) => { l.bloques = l.bloques.filter((b) => b.tipo !== "pruebalo"); };
  assert.ok(contiene(errores((c) => conPlantilla(c, sinPruebalo)), "un solo «Pruébalo hoy»"));
  const algoDetras = (l) => { l.bloques.push({ tipo: "lista", items: ["Algo más."] }); };
  assert.ok(contiene(errores((c) => conPlantilla(c, algoDetras)), "al final"));
  const paraSeguir = (l) => { l.bloques.push({ tipo: "parrafo", texto: "Para seguir: «Composición»." }); };
  assert.ok(contiene(errores((c) => conPlantilla(c, paraSeguir)), "al final"));
});

prueba("lecciones: el pie de un dibujo es opcional (si el dibujo ya lo dice todo), pero si está lleva texto", () => {
  const pie = (p) => (c) => { const d = c.lecciones.porId[LECCION].bloques.find((b) => b.tipo === "dibujo"); if (p === undefined) delete d.pie; else d.pie = p; };
  assert.deepEqual(errores(pie(undefined)), []);
  ["", "   ", 3].forEach((p) => assert.ok(contiene(errores(pie(p)), ".pie"), JSON.stringify(p)));
});

prueba("lecciones: la revisión es opcional y, si está, una fecha (con -N si hay dos el mismo día); las etiquetas de novedades son obligatorias", () => {
  const poner = (r) => (c) => { c.lecciones.porId[LECCION].revision = r; };
  ["2026-12-01", "2026-12-01-2"].forEach((r) => assert.deepEqual(errores(poner(r)), [], r));
  assert.deepEqual(errores((c) => { delete c.lecciones.porId[LECCION].revision; }), []);
  ["ayer", "", "2026-12-1", 5, null, ["2026-12-01"]].forEach((r) => assert.ok(contiene(errores(poner(r)), ".revision"), JSON.stringify(r)));
  ["nueva", "actualizada", "vista", "marcarVista", "quitarVista", "hayNovedades"].forEach((k) => {
    assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas[k] = ""; }), "etiquetas." + k), k);
  });
});

prueba("lecciones: la primera lección enseña lo que cuesta cada ajuste y cómo se llaman Av y Tv en otras cámaras, sin nombrar marcas", () => {
  const l = cargarDatos().lecciones.porId[LECCION];
  const idea = l.bloques.find((b) => b.tipo === "idea");
  assert.ok(idea && /apertura/.test(idea.texto) && /fondo/.test(idea.texto) && /tiempo/.test(idea.texto) && /movimiento/.test(idea.texto) && /ISO/.test(idea.texto) && /grano/.test(idea.texto),
    "la idea clave dice qué cambia cada ajuste");
  assert.ok(l.bloques.some((b) => b.tipo === "pruebalo"), "tiene un «Pruébalo hoy»");
  const texto = JSON.stringify(l.bloques);
  assert.ok(texto.includes("A en algunas cámaras") && texto.includes("S en algunas cámaras"), "dice que en algunas cámaras Av y Tv se llaman A y S");
  assert.ok(!/Nikon|Sony|Canon/.test(texto), "sin nombrar marcas: el nombre de cada marca lo pone la receta");
});

prueba("lecciones: cada dibujo citado existe en src/dibujos/ y tiene sus textos", () => {
  const c = cargarDatos();
  const citados = Object.values(c.lecciones.porId).flatMap((l) => l.bloques.filter((b) => b.tipo === "dibujo").map((b) => b.id));
  assert.ok(citados.length > 0, "alguna lección cita un dibujo");
  citados.forEach((id) => {
    assert.ok(DIBUJOS[id], "falta el dibujo «" + id + "» en src/dibujos/");
    assert.ok(c.dibujos[id], "faltan sus textos en data/es/dibujos.json");
  });
  // El dibujo de los modos lleva su pie: es la leyenda de los cuadros, que el dibujo no dice
  const primero = c.lecciones.porId["la-rueda-de-modos"].bloques.find((b) => b.id === "modos");
  assert.equal(primero.tipo, "dibujo");
  assert.equal(primero.alt, "Lo que eliges tú en cada modo: en Auto, nada; en P, el ISO; en Tv, el tiempo y el ISO; en Av, la apertura y el ISO; en M, los tres.");
  assert.equal(primero.pie, "Cuadro lleno: lo eliges tú. Vacío: lo elige la cámara.");
});

prueba("dibujos: se validan los textos de cada dibujo y que la lección cite un dibujo que existe", () => {
  assert.ok(contiene(errores((c) => { delete c.dibujos; }), "dibujos.json: falta"));
  assert.ok(contiene(errores((c) => { delete c.dibujos.zoom; }), "dibujos.json.zoom: faltan los textos"));
  assert.ok(contiene(errores((c) => { delete c.dibujos.modos.filas; }), "dibujos.json.modos.filas: debe ser una lista de 3"));
  assert.ok(contiene(errores((c) => { c.dibujos.modos.modos.pop(); }), "dibujos.json.modos.modos: debe ser una lista de 5"));
  assert.ok(contiene(errores((c) => { c.dibujos.modos.extra = "x"; }), "dibujos.json.modos.extra: este dibujo no usa esa clave"));
  assert.ok(contiene(errores((c) => { c.dibujos.parasol.sin = "  "; }), "dibujos.json.parasol.sin: falta el texto"));
  assert.ok(contiene(errores((c) => { c.dibujos.paisaje.lineas[1] = ""; }), "dibujos.json.paisaje.lineas[1]: falta el texto"));
  assert.ok(contiene(errores((c) => { c.dibujos.inventado = {}; }), "«inventado» no es un dibujo que exista"));
  assert.ok(contiene(errores((c) => { c.lecciones.porId["la-rueda-de-modos"].bloques[0].id = "inventado"; }), "el dibujo «inventado» no existe"));
});

prueba("lecciones: el nivel medio empieza por los ajustes de cámara, en orden (modos, medir la luz, enfocar y objetivos), y el manual abre el experto", () => {
  const n = cargarDatos().lecciones.indice.niveles;
  assert.deepEqual(n[1].lecciones.slice(0, 4), ["la-rueda-de-modos", "modos-de-medicion", "modos-de-enfoque", "distancias-focales"]);
  assert.equal(n[2].lecciones[0], "el-manual-de-verdad");
});

prueba("simulador: la lección lleva un bloque «simulador» con todos sus textos, en los dos idiomas", () => {
  for (const idioma of idiomasDeDatos()) {
    const b = bloqueSimulador(cargarDatos(carpetaDeIdioma(idioma)));
    assert.ok(b, idioma + ": falta el bloque simulador");
    assert.equal(b.id, "exposicion");
    ["alt", "pie"].forEach((k) => assert.ok(typeof b[k] === "string" && b[k].trim(), idioma + ": falta " + k));
    const t = b.textos;
    ["luz", "apertura", "tiempo", "iso", "reiniciar"].forEach((k) => assert.ok(typeof t[k] === "string" && t[k].trim(), idioma + ": falta textos." + k));
    assert.deepEqual(Object.keys(t.luces), ["sol", "nublado", "interior"]);
    assert.deepEqual(Object.keys(t.resultado), ["muyOscura", "oscura", "bien", "clara", "muyClara"]);
    assert.ok(t.resultado.muyOscura.includes("{n}") && t.resultado.muyClara.includes("{n}"), idioma + ": los niveles extremos dicen cuántos pasos");
    ["fondo", "movimiento", "grano"].forEach((k) => assert.ok(Array.isArray(t[k]) && t[k].length === 3 && t[k].every((x) => x.trim()), idioma + ": " + k + " son tres textos"));
  }
});

prueba("simulador: se valida el bloque (id, textos, niveles y alternativa)", () => {
  const cambiar = (f) => errores((c) => f(bloqueSimulador(c)));
  assert.deepEqual(errores(() => {}), []);
  assert.ok(contiene(cambiar((b) => { b.id = "inventado"; }), "el simulador «inventado» no existe"));
  assert.ok(contiene(cambiar((b) => { delete b.alt; }), ".alt: falta el texto"));
  assert.ok(contiene(cambiar((b) => { delete b.textos.reiniciar; }), "textos.reiniciar: falta el texto"));
  assert.ok(contiene(cambiar((b) => { b.textos.luces.sol = ""; }), "textos.luces.sol: falta el texto"));
  assert.ok(contiene(cambiar((b) => { delete b.textos.resultado.bien; }), "textos.resultado.bien: falta el texto"));
  assert.ok(contiene(cambiar((b) => { b.textos.resultado.muyClara = "Sale quemada"; }), "textos.resultado.muyClara: debe llevar el hueco {n}"));
  assert.ok(contiene(cambiar((b) => { b.textos.fondo.pop(); }), "textos.fondo: deben ser 3 textos"));
  assert.ok(contiene(cambiar((b) => { b.textos.grano[1] = " "; }), "textos.grano[1]: falta el texto"));
});

prueba("lecciones: la ruta tiene los tres niveles del perfil, en orden, con las 30 lecciones una sola vez, y lecciones.json ya no tiene grupos ni «Empieza aquí»", () => {
  for (const idioma of idiomasDeDatos()) {
    const { indice, porId } = cargarDatos(carpetaDeIdioma(idioma)).lecciones;
    assert.deepEqual(indice.niveles.map((n) => n.id), ["empiezo", "defiendo", "controlo"], idioma);
    assert.deepEqual(indice.niveles.map((n) => n.lecciones.length), [6, 11, 13], idioma);
    // Las 30: las 16 de la unión del 14 dic, La luna, El modo manual, Editar tus fotos, Comida y Estrellas (que se separaron de otras) y las cuatro
    // nuevas de PRO, todas del 17 dic, en la ruta de principiante a PRO; las tres de la tanda 9 (18 dic): el modo Pro, el HDR y el polarizador; y las
    // dos de la tanda 10 (18 dic): la hiperfocal y el flash fuera de la cámara
    const ids = indice.niveles.flatMap((n) => n.lecciones);
    assert.equal(ids.length, 30, idioma);
    assert.equal(new Set(ids).size, 30, idioma);
    indice.niveles.forEach((n) => n.lecciones.forEach((id) => assert.equal(porId[id].nivel, n.id, idioma + ": " + id)));
    assert.ok(!Object.hasOwn(indice, "grupos") && !Object.hasOwn(indice, "empieza"), idioma + ": sin grupos ni «Empieza aquí»");
  }
  // Las dos lecciones solo para móvil: El móvil, en el nivel principiante, y El modo Pro del móvil, en el experto (tanda 9)
  const { indice, porId } = cargarDatos().lecciones;
  assert.deepEqual(indice.niveles.flatMap((n) => n.lecciones).filter((id) => porId[id].para === "movil"), ["toca-para-enfocar-y-exponer", "modo-pro-del-movil"]);
  assert.ok(indice.niveles[0].lecciones.includes("toca-para-enfocar-y-exponer"));
  assert.ok(indice.niveles[2].lecciones.includes("modo-pro-del-movil"));
  // Las de Experto solo para cámara: El modo manual y las dos de la tanda 10, la hiperfocal y el flash fuera de la cámara
  assert.deepEqual(indice.niveles[2].lecciones.filter((id) => porId[id].para === "camara"), ["el-manual-de-verdad", "hiperfocal-y-apilado", "flash-fuera-de-la-camara"]);
});

// El criterio de los minutos (minutosDeLectura): hasta 250 palabras de texto, 2 minutos; hasta 450, 3; más, a 125 palabras por minuto
prueba("lecciones: los minutos de cada una siguen sus palabras (hasta 250, 2 min; hasta 450, 3; más, 125 por minuto) y son los mismos en todos los idiomas", () => {
  const es = cargarDatos().lecciones.porId;
  Object.values(es).forEach((l) => {
    assert.equal(l.minutos, minutosDeLectura(palabrasDeLeccion(l)), l.id + ": " + palabrasDeLeccion(l) + " palabras y dice " + l.minutos + " min");
  });
  idiomasDeDatos().forEach((idioma) => {
    const otro = cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId;
    Object.keys(es).forEach((id) => assert.equal(otro[id].minutos, es[id].minutos, idioma + "/" + id));
  });
});

prueba("lecciones: los niveles de la ruta y las etiquetas del buscador y de la ruta, validados", () => {
  const n = (c) => c.lecciones.indice.niveles;
  assert.ok(contiene(errores((c) => { delete c.lecciones.indice.niveles; }), "lecciones.json.niveles"));
  assert.ok(contiene(errores((c) => { n(c).pop(); }), "lecciones.json.niveles: deben ser los 3 niveles del perfil"));
  assert.ok(contiene(errores((c) => { n(c).reverse(); }), "lecciones.json.niveles[0].id: debe ser «empiezo»"));
  assert.ok(contiene(errores((c) => { n(c)[0].id = "facil"; }), "lecciones.json.niveles[0].id: debe ser «empiezo»"));
  assert.ok(contiene(errores((c) => { n(c)[0].titulo = ""; }), "niveles[0].titulo"));
  assert.ok(contiene(errores((c) => { n(c)[1].subtitulo = " "; }), "niveles[1].subtitulo"));
  assert.ok(contiene(errores((c) => { n(c)[2].lecciones = []; }), "niveles[2].lecciones"));
  assert.ok(contiene(errores((c) => { n(c)[0].lecciones.push("la-rueda-de-modos"); }), "repetida"));
  // Una lección en un nivel que no es el suyo
  assert.ok(contiene(errores((c) => { n(c)[0].lecciones = n(c)[0].lecciones.filter((id) => id !== "fotografia-de-paisaje"); n(c)[1].lecciones.push("fotografia-de-paisaje"); }),
    "lecciones/fotografia-de-paisaje.nivel: debe ser «defiendo»"));
  ["nivel", "tuNivel", "siguiente", "siguienteNivel", "finRuta"].forEach((k) => {
    assert.ok(contiene(errores((c) => { delete c.lecciones.indice.etiquetas[k]; }), "etiquetas." + k), k);
  });
  assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas.nivel = "Nivel"; }), "etiquetas.nivel: debe llevar el hueco {n}"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas.siguienteNivel = "Siguiente nivel"; }), "etiquetas.siguienteNivel: debe llevar el hueco {nivel}"));
  ["buscar", "buscarAyuda", "borrarBusqueda", "glosario", "resultados", "sinResultados", "progreso"].forEach((k) => {
    assert.ok(contiene(errores((c) => { delete c.lecciones.indice.etiquetas[k]; }), "etiquetas." + k), k);
  });
  assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas.resultados = "Lecciones"; }), "etiquetas.resultados"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas.sinResultados = "Nada"; }), "etiquetas.sinResultados"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas.progreso = "{n} vistas"; }), "etiquetas.progreso"));
});
