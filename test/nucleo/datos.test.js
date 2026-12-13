// Pruebas de la carga y validación de data/. Se ejecutan con: npm test (o npx vitest run).
// Mismas comprobaciones que test/datos.test.cjs, pero sobre la lógica nueva (src/).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "vitest";
import { cargarDeDisco as cargarDatos, carpetaDeIdioma, idiomasDeDatos } from "../../scripts/datos-de-disco.mjs";
import * as Datos from "../../src/nucleo/datos.js";
import { contarPalabras } from "../../src/nucleo/validacion/terminos.js";
import { datosIncluidos, IDIOMAS_DE_DATOS } from "../../src/datos-incluidos.js";
import { DIBUJOS } from "../../src/dibujos/index.js";
import { FOTOS } from "../../src/fotos/index.js";

const prueba = it;
const copia = (x) => JSON.parse(JSON.stringify(x));
const errores = (mut) => { const c = copia(cargarDatos()); mut(c); return Datos.validar(c); };
const contiene = (lista, trozo) => lista.some((e) => e.includes(trozo));

prueba("los datos reales de data/ son válidos", () => {
  assert.deepEqual(Datos.validar(cargarDatos()), []);
});

prueba("los tres géneros actuales existen y usan motores conocidos", () => {
  const c = cargarDatos();
  assert.deepEqual(c.indice.orden, ["amanecer", "atardecer", "luna"]);
  c.indice.orden.forEach((id) => assert.ok(Datos.MOTORES.includes(c.generos[id].motor)));
});

prueba("validar: detecta máximos que no suman 100", () => {
  assert.ok(contiene(errores((c) => { c.generos.atardecer.factores[0].max = 45; }), "deben sumar 100"));
});

prueba("validar: exige el tramo final «resto» en tramos y frases", () => {
  assert.ok(contiene(errores((c) => { c.generos.atardecer.factores[1].tramos.pop(); }), "último tramo debe ser el «resto»"));
  assert.ok(contiene(errores((c) => { c.generos.luna.frasesNubes.pop(); }), "último tramo debe ser el «resto»"));
});

prueba("validar: puntos fuera de rango y números mal escritos", () => {
  assert.ok(contiene(errores((c) => { c.generos.atardecer.factores[0].tramos[0].puntos = 99; }), "entre 0 y 40"));
  assert.ok(contiene(errores((c) => { c.generos.atardecer.factores[0].tramos[0].menosDe = "veinte"; }), "debe ser un número"));
});

prueba("validar: umbrales de lluvia desordenados", () => {
  assert.ok(contiene(errores((c) => { c.comun.lluvia.lloviznaMm = 9; }), "de menor a mayor"));
});

prueba("validar: umbrales del semáforo incoherentes", () => {
  assert.ok(contiene(errores((c) => { c.comun.niveles.ambarDesde = 80; }), "ambarDesde debe ser menor"));
});

prueba("validar: motor y evento desconocidos", () => {
  assert.ok(contiene(errores((c) => { c.generos.atardecer.motor = "puntos"; }), "«puntos» no existe"));
  assert.ok(contiene(errores((c) => { c.generos.atardecer.evento = "mediodia"; }), "«mediodia» no existe"));
});

prueba("validar: textos que faltan o están vacíos", () => {
  assert.ok(contiene(errores((c) => { c.generos.luna.fases.llena.consejo = ""; }), "fases.llena"));
  assert.ok(contiene(errores((c) => { delete c.generos.atardecer.resumenes.tormenta; }), "resumenes.tormenta"));
  assert.ok(contiene(errores((c) => { c.comun.avisos.tormenta = "  "; }), "comun.avisos.tormenta"));
});

// La brújula de la luna: la frase, las tres formas de decir la altura y las cuatro de decir a qué momento apunta
const CLAVES_BRUJULA_LUNA = ["texto", "altura", "alturaUnPuno", "alturaBaja", "momentos.ahora", "momentos.mejor", "momentos.anochecer", "momentos.sale"];

prueba("la luna trae los ocho textos de su brújula, con los huecos que usa el panel", () => {
  const b = cargarDatos().generos.luna.brujula;
  assert.ok(b, "falta luna.brujula");
  CLAVES_BRUJULA_LUNA.forEach((clave) => { const t = clave.split(".").reduce((x, k) => (x || {})[k], b); assert.ok(typeof t === "string" && t.trim(), "falta " + clave); });
  assert.match(b.texto, /\{direccion\}.*\{grados\}/);
  assert.match(b.altura, /\{altura\}.*\{punos\}/);
  assert.match(b.alturaUnPuno, /\{altura\}/);
  ["ahora", "mejor", "anochecer", "sale"].forEach((k) => assert.match(b.momentos[k], /\{hora\}/, "momentos." + k));
});

prueba("validar: cada texto de la brújula de la luna es obligatorio", () => {
  CLAVES_BRUJULA_LUNA.forEach((clave) => {
    const e = errores((c) => { const [a, b] = clave.split("."); if (b) c.generos.luna.brujula[a][b] = ""; else c.generos.luna.brujula[a] = ""; });
    assert.ok(contiene(e, "luna.brujula." + clave + ": falta el texto"), clave + " → " + e.join(" | "));
  });
  const sin = errores((c) => { delete c.generos.luna.brujula; });
  CLAVES_BRUJULA_LUNA.forEach((clave) => assert.ok(contiene(sin, "luna.brujula." + clave + ": falta el texto"), "sin brujula, falta aviso de " + clave));
});

prueba("validar: género listado sin archivo, o por defecto desconocido", () => {
  assert.ok(contiene(errores((c) => { c.indice.orden.push("surf"); }), "«surf» no tiene archivo"));
  assert.ok(contiene(errores((c) => { c.indice.porDefecto = "noexiste"; }), "«porDefecto»"));
  assert.ok(contiene(errores((c) => { c.generos.luna.id = "otra"; }), "debe ser «luna»"));
});

prueba("validar: franjas de la pestaña por defecto", () => {
  assert.ok(contiene(errores((c) => { c.indice.porDefectoDeAmanecer = "noexiste"; }), "porDefectoDeAmanecer"));
  assert.ok(contiene(errores((c) => { c.indice.amanecerAntesMin = -1; }), "amanecerAntesMin"));
  assert.ok(contiene(errores((c) => { c.indice.amanecerDespuesMin = "x"; }), "amanecerDespuesMin"));
});

prueba("validar: vetos que apuntan a un factor inexistente", () => {
  assert.ok(contiene(errores((c) => { c.generos.atardecer.vetos[1].factor = "viento"; }), "«viento» no es un factor"));
});

prueba("validar: nieblaVentaja con un factor que no existe o sin frase", () => {
  assert.ok(contiene(errores((c) => { c.generos.atardecer.nieblaVentaja = { factor: "viento", frase: "x" }; }), "nieblaVentaja"));
  assert.ok(contiene(errores((c) => { c.generos.atardecer.nieblaVentaja = { factor: "bajas" }; }), "nieblaVentaja"));
  assert.ok(contiene(errores((c) => { c.generos.atardecer.nieblaVentaja = { factor: "lluvia", frase: "x" }; }), "nieblaVentaja"));
  assert.deepEqual(errores((c) => { c.generos.atardecer.nieblaVentaja = { factor: "bajas", frase: "x" }; }), []);
});

prueba("validar: un campo de nubes que no existe", () => {
  assert.ok(contiene(errores((c) => { c.generos.atardecer.factores[0].campos = ["muy-altas"]; }), "campos"));
});

prueba("validar: los mensajes dicen dónde está el error", () => {
  const e = errores((c) => { c.generos.luna.nubes.verdeMenosDe = 90; });
  assert.ok(e.some((m) => m.startsWith("generos/luna.nubes")), e.join(" | "));
});

// En la versión actual estas dos pruebas comprobaban Datos.cargar() (fetch al abrir la página).
// Ahora los datos van incluidos en la compilación: se comprueba que son los mismos que los del disco.
prueba("datos incluidos: lo que lleva la compilación es lo mismo que hay en data/", () => {
  assert.deepEqual(datosIncluidos(), cargarDatos());
});

prueba("datos incluidos: un idioma sin carpeta en data/ se ve con los datos del español", () => {
  assert.deepEqual(datosIncluidos("klingon"), cargarDatos());
  assert.ok(IDIOMAS_DE_DATOS.includes("es"));
});

prueba("datos incluidos: cumplen la validación", () => {
  assert.deepEqual(Datos.validar(datosIncluidos()), []);
});

prueba("validar: un género sin receta, o sin variante de móvil", () => {
  assert.ok(contiene(errores((c) => { delete c.recetas.luna; }), "«luna» no tiene receta"));
  assert.ok(contiene(errores((c) => { c.recetas.atardecer.variantes = c.recetas.atardecer.variantes.slice(1); }), "falta una variante para móvil"));
});

prueba("validar: la última variante debe ser la general de cámara", () => {
  assert.ok(contiene(errores((c) => { c.recetas.luna.variantes.reverse(); }), "la última debe ser la general de cámara"));
});

prueba("validar: cada paso necesita texto para los tres niveles", () => {
  assert.ok(contiene(errores((c) => { delete c.recetas.atardecer.variantes[0].pasos[0].defiendo; }), "variantes[0].pasos[0].defiendo"));
});

const variante = (c, g, id) => c.recetas[g].variantes.find((v) => v.id === id);
const paso = (c, g, id, titulo) => variante(c, g, id).pasos.find((p) => p.titulo === titulo);

prueba("validar: un paso con «niveles» solo lleva texto para esos niveles", () => {
  // «Velocidad» solo se muestra al experto: no hace falta (ni conviene) que lleve el texto de los otros niveles
  const real = cargarDatos();
  assert.deepEqual(paso(real, "atardecer", "camara-angular-tripode", "Velocidad").niveles, ["controlo"]);
  assert.deepEqual(errores(() => {}), []);
  let e = errores((c) => { paso(c, "atardecer", "camara-angular-tripode", "Velocidad").empiezo = "Sobra"; });
  assert.ok(contiene(e, "pasos[") && contiene(e, "no se muestra en ese nivel"), e.join("\n"));
  e = errores((c) => { delete paso(c, "atardecer", "camara-angular-tripode", "Velocidad").controlo; });
  assert.ok(contiene(e, ".controlo: falta el texto para este nivel"), e.join("\n"));
});

prueba("validar: «niveles» debe ser una lista de niveles que existen", () => {
  ["experto", "controlo", ["experto"], []].forEach((malo) => {
    const e = errores((c) => { paso(c, "atardecer", "camara-angular-tripode", "Velocidad").niveles = malo; });
    assert.ok(contiene(e, ".niveles"), JSON.stringify(malo) + ": " + e.join("\n"));
  });
});

prueba("validar: cada variante de cámara tiene pasos en los tres niveles", () => {
  const e = errores((c) => { variante(c, "luna", "camara-tele-tripode").pasos.forEach((p) => { p.niveles = ["defiendo", "controlo"]; delete p.empiezo; }); });
  assert.ok(contiene(e, "ningún paso para el nivel «empiezo»"), e.join("\n"));
});

prueba("validar: «buscar» es opcional; si está, debe ser un texto con los términos bien escritos", () => {
  assert.deepEqual(errores((c) => { delete variante(c, "atardecer", "camara-tele-tripode").buscar; }), []);
  let e = errores((c) => { variante(c, "atardecer", "camara-tele-tripode").buscar = 3; });
  assert.ok(contiene(e, ".buscar: debe ser un texto"), e.join("\n"));
  e = errores((c) => { variante(c, "atardecer", "camara-tele-tripode").buscar = "Mira [[iso|el ISO)"; });
  assert.ok(contiene(e, "mal escrito"), e.join("\n"));
});

prueba("validar: las condiciones «lente» y «nivel» de una variante solo admiten valores que existen", () => {
  let e = errores((c) => { variante(c, "atardecer", "camara-tele-tripode").si.lente = "macro"; });
  assert.ok(contiene(e, ".si.lente"), e.join("\n"));
  e = errores((c) => { variante(c, "atardecer", "camara-tele-tripode").si.nivel = "experto"; });
  assert.ok(contiene(e, ".si.nivel"), e.join("\n"));
});

prueba("validar: las marcas necesitan el nombre del modo automático y comun.json el texto de «¿qué objetivo llevas hoy?»", () => {
  assert.ok(contiene(errores((c) => { delete c.perfil.marcas.canon.Auto; }), "perfil.marcas.canon.Auto"));
  assert.ok(contiene(errores((c) => { delete c.perfil.marcas.desconocida.Auto; }), "perfil.marcas.desconocida.Auto"));
  ["pregunta", "angular", "tele"].forEach((k) =>
    assert.ok(contiene(errores((c) => { delete c.recetas.comun.objetivoHoy[k]; }), "recetas/comun.objetivoHoy." + k), k));
  assert.ok(contiene(errores((c) => { delete c.recetas.comun.titulos.buscar; }), "recetas/comun.titulos.buscar"));
});

prueba("recetas: el nivel decide el modo en todas las variantes de cámara de atardecer y amanecer", () => {
  const c = cargarDatos();
  ["atardecer", "amanecer"].forEach((g) => c.recetas[g].variantes.filter((v) => v.si.equipo === "camara").forEach((v) => {
    const modo = v.pasos.find((p) => p.titulo === "Modo");
    assert.match(modo.empiezo, /\{Auto\}/, g + "/" + v.id + ": el principiante, en automático");
    assert.match(modo.defiendo, /\{Av\}/, g + "/" + v.id + ": el medio, en Av");
    assert.equal(modo.controlo, "M", g + "/" + v.id + ": el experto, en manual");
    assert.ok(v.buscar && v.buscar.length > 40, g + "/" + v.id + " tiene «qué buscar»");
  }));
});

prueba("validar: el «resumen» de una opción del perfil es opcional, pero si está debe ser un texto", () => {
  assert.deepEqual(errores((c) => { delete c.perfil.preguntas[4].opciones[0].resumen; }), []);
  assert.ok(contiene(errores((c) => { c.perfil.preguntas[4].opciones[0].resumen = ""; }), "opciones[0].resumen: si está, debe ser un texto"));
  assert.ok(contiene(errores((c) => { c.perfil.preguntas[4].opciones[1].resumen = 7; }), "opciones[1].resumen"));
});

prueba("validar: un término de glosario que no existe", () => {
  const e = errores((c) => { c.recetas.atardecer.variantes[0].pasos[0].empiezo = "Mira [[bokeh|el bokeh]]"; });
  assert.ok(contiene(e, "«bokeh», que no está en glosario.json"), e.join(" | "));
});

prueba("validar: un término del glosario mal escrito", () => {
  const e = errores((c) => { c.recetas.luna.variantes[0].pasos[0].empiezo = "Mira [[iso|el ISO)"; });
  assert.ok(contiene(e, "mal escrito"), e.join(" | "));
});

prueba("validar: aviso que no existe y marca sin nombres de modo", () => {
  assert.ok(contiene(errores((c) => { c.recetas.luna.avisos.push("rayos"); }), "«rayos» no existe"));
  assert.ok(contiene(errores((c) => { delete c.perfil.marcas.canon.Tv; }), "perfil.marcas.canon.Tv"));
});

prueba("validar: valor por defecto del perfil fuera de las opciones", () => {
  assert.ok(contiene(errores((c) => { c.perfil.porDefecto.nivel = "experto"; }), "perfil.porDefecto.nivel"));
});


/* ---------- Las lecciones (Aprender) ---------- */

const LECCION = "la-rueda-de-modos";
const palabrasDe = (n) => Array.from({ length: n }, (_, i) => "palabra" + i).join(" ");
const bloquesDe = (c) => c.lecciones.porId[LECCION].bloques;

prueba("lecciones: los datos reales son válidos y están en la carga", () => {
  const c = cargarDatos();
  assert.deepEqual(Datos.validar(c), []);
  assert.ok(c.lecciones.indice.grupos[0].lecciones.includes(LECCION));
  assert.deepEqual(datosIncluidos().lecciones, c.lecciones);
});

prueba("lecciones: falta el índice", () => {
  assert.ok(contiene(errores((c) => { delete c.lecciones; }), "lecciones.json"));
});

prueba("lecciones: una del índice sin archivo", () => {
  assert.ok(contiene(errores((c) => { c.lecciones.indice.grupos[0].lecciones.push("fantasma"); }), "fantasma"));
});

prueba("lecciones: bloque desconocido, sin texto o dibujo sin alt", () => {
  assert.ok(contiene(errores((c) => { bloquesDe(c).push({ tipo: "video" }); }), "«video»"));
  assert.ok(contiene(errores((c) => { bloquesDe(c).push({ tipo: "parrafo" }); }), ".texto"));
  assert.ok(contiene(errores((c) => { bloquesDe(c).push({ tipo: "dibujo", id: "modos", pie: "Un pie" }); }), ".alt"));
  assert.ok(contiene(errores((c) => { bloquesDe(c).push({ tipo: "lista", items: [] }); }), ".items"));
});

const FOTO = Object.keys(FOTOS)[0];

prueba("lecciones: una foto debe existir en src/fotos/ y llevar su texto alternativo y su pie", () => {
  assert.ok(contiene(errores((c) => { bloquesDe(c).push({ tipo: "foto", id: "inventada", alt: "a", pie: "p" }); }), "la foto «inventada» no existe"));
  assert.ok(contiene(errores((c) => { bloquesDe(c).push({ tipo: "foto", pie: "p", alt: "a" }); }), ".id"));
  assert.ok(contiene(errores((c) => { bloquesDe(c).push({ tipo: "foto", id: FOTO, pie: "p" }); }), ".alt"));
  assert.ok(contiene(errores((c) => { bloquesDe(c).push({ tipo: "foto", id: FOTO, alt: "a" }); }), ".pie"));
  assert.deepEqual(errores((c) => { bloquesDe(c).push({ tipo: "foto", id: FOTO, alt: "a", pie: "p" }); }), []);
  // El alt y el pie de una foto no cuentan para el límite de palabras
  assert.ok(!contiene(errores((c) => { bloquesDe(c).push({ tipo: "foto", id: FOTO, alt: palabrasDe(500), pie: palabrasDe(100) }); }), "palabras"));
});

// Las fotos de las lecciones son de una misma fuente de Vigo, de noche, y van por pares con el mismo encuadre (se comparan a simple vista)
const FOTOS_DE_LECCION = {
  "fotografia-urbana": ["fuente-quemada", "fuente-protegida"], // «Si te sale así»: +1 y -1, mismo tiempo e ISO
  "larga-exposicion-y-filtros": ["fuente-agua-congelada", "fuente-agua-en-velo"] // 1/125 s y 1 s
};

prueba("lecciones: Fotografía urbana y Larga exposición enseñan con dos fotos de la fuente, en español y en inglés", () => {
  for (const idioma of idiomasDeDatos()) {
    for (const [id, esperadas] of Object.entries(FOTOS_DE_LECCION)) {
      const fotos = cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId[id].bloques.filter((b) => b.tipo === "foto");
      assert.deepEqual(fotos.map((b) => b.id), esperadas, idioma + " " + id);
      fotos.forEach((b) => { assert.ok(FOTOS[b.id], idioma + ": " + b.id); assert.ok(b.alt.length > 60 && b.pie.length > 40, idioma + ": " + b.id + " lleva alt y pie de verdad"); });
    }
  }
});

prueba("lecciones: «Si te sale así» de Fotografía urbana va antes de las dos fotos y las explica con las cifras de cada una", () => {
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
  const poner = (texto) => (c) => { bloquesDe(c).push({ tipo: "parrafo", texto }); };
  assert.ok(contiene(errores(poner("Mira [[no-existe|algo]]")), "«no-existe»"));
  assert.ok(contiene(errores(poner("Mira [[apertura]]")), "mal escrito"));
  assert.deepEqual(errores(poner("Mira la [[apertura|apertura]]")), []);
});

prueba("lecciones: límites de palabras, minutos y público", () => {
  assert.ok(contiene(errores((c) => { bloquesDe(c).push({ tipo: "parrafo", texto: palabrasDe(451) }); }), "palabras"));
  // El alt y el pie de un dibujo no cuentan para el límite
  assert.ok(!contiene(errores((c) => { bloquesDe(c).push({ tipo: "dibujo", id: "x", alt: palabrasDe(500), pie: palabrasDe(100) }); }), "palabras"));
  assert.ok(contiene(errores((c) => { c.lecciones.porId[LECCION].minutos = 0; }), "minutos"));
  assert.ok(contiene(errores((c) => { c.lecciones.porId[LECCION].minutos = 30; }), "minutos"));
  assert.ok(contiene(errores((c) => { c.lecciones.porId[LECCION].para = "tablet"; }), ".para"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas.noExiste = ""; }), "etiquetas.noExiste"));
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

prueba("lecciones: la primera lección enseña la regla corta y los nombres según la marca", () => {
  const l = cargarDatos().lecciones.porId[LECCION];
  const idea = l.bloques.find((b) => b.tipo === "idea");
  assert.ok(idea && /\bAv\b/.test(idea.texto) && /\bTv\b/.test(idea.texto) && /\bM\b/.test(idea.texto), "la idea clave nombra Av, Tv y M");
  assert.ok(l.bloques.some((b) => b.tipo === "pruebalo"), "tiene un «Pruébalo hoy»");
  assert.ok(JSON.stringify(l.bloques).includes("Nikon"), "dice cómo se llaman los modos en Nikon y Sony");
});

prueba("lecciones: cada dibujo citado existe en src/dibujos/ y tiene sus textos", () => {
  const c = cargarDatos();
  const citados = Object.values(c.lecciones.porId).flatMap((l) => l.bloques.filter((b) => b.tipo === "dibujo").map((b) => b.id));
  assert.ok(citados.length > 0, "alguna lección cita un dibujo");
  citados.forEach((id) => {
    assert.ok(DIBUJOS[id], "falta el dibujo «" + id + "» en src/dibujos/");
    assert.ok(c.dibujos[id], "faltan sus textos en data/es/dibujos.json");
  });
  const primero = c.lecciones.porId["la-rueda-de-modos"].bloques[0];
  assert.equal(primero.tipo, "dibujo");
  assert.equal(primero.id, "modos");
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

// El texto que ve quien lee una lección (sin las marcas de los términos), para buscar en él
const textoDeLeccion = (l) => l.bloques.flatMap((b) => b.items || [b.texto]).filter(Boolean).join(" ").replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, "$1");
const dibujosDe = (l) => l.bloques.filter((b) => b.tipo === "dibujo").map((b) => b.id);

prueba("lecciones: «Ajustes y equipo» trae los ajustes en orden (el simulador va tras «El manual de verdad»)", () => {
  const g = cargarDatos().lecciones.indice.grupos.find((x) => x.id === "ajustes");
  assert.equal(g.titulo, "Ajustes y equipo");
  assert.deepEqual(g.lecciones, ["la-rueda-de-modos", "el-manual-de-verdad", "simulador-de-exposicion", "modos-de-medicion", "como-usar-el-histograma", "modos-de-enfoque", "enfocar-a-mano", "raw-y-jpeg", "distancias-focales", "larga-exposicion-y-filtros", "parasol-y-filtro-uv", "flash"]);
});

/* ---------- El simulador de exposición: un tipo de bloque con su propio texto ---------- */

const bloqueSimulador = (c) => c.lecciones.porId["simulador-de-exposicion"].bloques.find((b) => b.tipo === "simulador");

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

prueba("lecciones: Simulador de exposición", () => {
  const l = cargarDatos().lecciones.porId["simulador-de-exposicion"];
  assert.equal(l.titulo, "Simulador de exposición");
  assert.equal(l.para, "camara");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.equal(l.bloques.filter((b) => b.tipo === "simulador").length, 1, "un simulador");
  assert.deepEqual(dibujosDe(l), []);
  const texto = textoDeLeccion(l);
  assert.ok(texto.split(/\s+/).length <= 450);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS|iPhone|Samsung|Lightroom)\b/.test(texto), "no ata la lección a una marca");
  [/apertura/i, /tiempo/i, /ISO/, /paso/i, /grano/i, /fondo/i, /movi/i, /El manual de verdad/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(/Sol|sol/.test(texto) && /Interior|interior/.test(texto), "el reto usa la luz de interior");
});

prueba("lecciones: los grupos van en orden y «Para el móvil» va aparte, después de «Ajustes y equipo»", () => {
  const { indice, porId } = cargarDatos().lecciones;
  const grupos = indice.grupos;
  assert.deepEqual(grupos.map((g) => g.id), ["ajustes", "movil", "composicion", "luz", "cielo", "despues", "lugares", "personas", "cerca-noche"]);
  assert.equal(grupos[1].titulo, "Para el móvil");
  assert.ok(grupos[1].lecciones.includes("toca-para-enfocar-y-exponer"));
  // Las de móvil están en su grupo y ninguna de cámara se cuela entre ellas
  grupos[1].lecciones.forEach((id) => assert.equal(porId[id].para, "movil", id));
  // Todas las lecciones están en un solo grupo (la validación lo exige) y son las 38
  const ids = grupos.flatMap((g) => g.lecciones);
  assert.equal(ids.length, 38);
  assert.equal(new Set(ids).size, 38);
});

prueba("lecciones: «Tipos de fotografía» se parte en tres grupos, al final, y sus lecciones son para todos", () => {
  const { indice, porId } = cargarDatos().lecciones;
  const g = (id) => indice.grupos.find((x) => x.id === id);
  assert.deepEqual(indice.grupos.map((x) => x.titulo).slice(-3), ["Lugares", "Personas y animales", "De cerca y de noche"]);
  assert.deepEqual(g("lugares").lecciones, ["fotografia-de-paisaje", "fotografia-urbana", "fotografia-de-arquitectura", "fotografia-de-viajes"]);
  assert.deepEqual(g("personas").lecciones, ["fotografia-de-retrato", "familia-y-ninos", "fotografia-de-mascotas", "fauna-y-aves", "fotografia-deportiva"]);
  assert.deepEqual(g("cerca-noche").lecciones, ["fotografia-macro", "fotografia-de-comida", "fotografia-nocturna", "astrofotografia"]);
  ["lugares", "personas", "cerca-noche"].forEach((id) => g(id).lecciones.forEach((l) => assert.equal(porId[l].para, "todos", l)));
});

// El criterio de los minutos: hasta 250 palabras de texto, 2 minutos; más, 3. (El simulador tiene poco texto pero se juega con él: 2.)
prueba("lecciones: los minutos de cada una siguen sus palabras (hasta 250, 2 min; más, 3) y son los mismos en todos los idiomas", () => {
  const MAX_DOS_MINUTOS = 250;
  const es = cargarDatos().lecciones.porId;
  const palabras = (l) => l.bloques.reduce((n, b) => n + [b.texto, ...(b.items || [])].filter(Boolean).reduce((m, t) => m + contarPalabras(t), 0), 0);
  Object.values(es).forEach((l) => {
    const esperado = l.bloques.some((b) => b.tipo === "simulador") || palabras(l) <= MAX_DOS_MINUTOS ? 2 : 3;
    assert.equal(l.minutos, esperado, l.id + ": " + palabras(l) + " palabras y dice " + l.minutos + " min");
  });
  idiomasDeDatos().forEach((idioma) => {
    const otro = cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId;
    Object.keys(es).forEach((id) => assert.equal(otro[id].minutos, es[id].minutos, idioma + "/" + id));
  });
});

prueba("lecciones: «Empieza aquí» es una lista aparte con lo básico, y todas sus lecciones están también en un grupo", () => {
  const { indice } = cargarDatos().lecciones;
  assert.equal(indice.empieza.titulo, "Empieza aquí");
  assert.deepEqual(indice.empieza.lecciones, ["la-rueda-de-modos", "el-manual-de-verdad", "simulador-de-exposicion", "toca-para-enfocar-y-exponer", "luz-baja-y-modo-noche", "lo-basico-de-la-composicion"]);
  const enGrupos = new Set(indice.grupos.flatMap((g) => g.lecciones));
  indice.empieza.lecciones.forEach((id) => assert.ok(enGrupos.has(id), id));
});

prueba("lecciones: «Empieza aquí» y las etiquetas del buscador, validadas", () => {
  assert.ok(contiene(errores((c) => { delete c.lecciones.indice.empieza; }), "empieza"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.empieza.titulo = ""; }), "empieza.titulo"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.empieza.subtitulo = ""; }), "empieza.subtitulo"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.empieza.lecciones = []; }), "empieza.lecciones"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.empieza.lecciones.push("fantasma"); }), "fantasma"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.empieza.lecciones.push("la-rueda-de-modos"); }), "repetida"));
  ["buscar", "buscarAyuda", "borrarBusqueda", "glosario", "resultados", "sinResultados", "progreso"].forEach((k) => {
    assert.ok(contiene(errores((c) => { delete c.lecciones.indice.etiquetas[k]; }), "etiquetas." + k), k);
  });
  assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas.resultados = "Lecciones"; }), "etiquetas.resultados"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas.sinResultados = "Nada"; }), "etiquetas.sinResultados"));
  assert.ok(contiene(errores((c) => { c.lecciones.indice.etiquetas.progreso = "{n} vistas"; }), "etiquetas.progreso"));
});

prueba("lecciones: toca para enfocar y exponer", () => {
  const l = cargarDatos().lecciones.porId["toca-para-enfocar-y-exponer"];
  assert.equal(l.titulo, "Toca para enfocar y exponer");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  assert.equal(l.para, "movil");
  const texto = textoDeLeccion(l);
  [/toca/i, /brillo/i, /bloque/i, /según tu móvil/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["toca"]);
});

prueba("lecciones: el manual de verdad", () => {
  const l = cargarDatos().lecciones.porId["el-manual-de-verdad"];
  assert.equal(l.titulo, "El manual de verdad");
  assert.equal(l.minutos, 3);
  assert.equal(l.para, "camara");
  const texto = textoDeLeccion(l);
  ["f/5,6", "ISO 400", "1 s", "trípode", "paso"].forEach((t) => assert.ok(texto.includes(t), "no menciona «" + t + "»"));
  // El ejemplo vale para cualquier cámara: ni un modelo, ni una distancia focal concreta
  ["Canon EOS", "600D", "55 mm", "8°"].forEach((t) => assert.ok(!texto.includes(t), "el ejemplo no debe llevar «" + t + "»"));
  assert.ok(/un ejemplo, no una receta/i.test(texto), "dice que son ajustes de ejemplo, no una receta");
  assert.deepEqual(dibujosDe(l), ["exposicion"]);
});

prueba("lecciones: luz baja y modo noche", () => {
  const datos = cargarDatos();
  const grupo = datos.lecciones.indice.grupos.find((g) => g.id === "movil").lecciones;
  assert.equal(grupo.indexOf("luz-baja-y-modo-noche"), 1, "va la segunda del grupo «Para el móvil»");
  const l = datos.lecciones.porId["luz-baja-y-modo-noche"];
  assert.equal(l.titulo, "Luz baja y modo noche");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  assert.equal(l.para, "movil");
  const texto = textoDeLeccion(l);
  [/modo noche/i, /quiet/i, /apoy/i, /luna/i, /según tu móvil/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["noche"]);
});

prueba("lecciones: zoom y lentes", () => {
  const datos = cargarDatos();
  assert.deepEqual(datos.lecciones.indice.grupos.find((g) => g.id === "movil").lecciones, ["toca-para-enfocar-y-exponer", "luz-baja-y-modo-noche", "zoom-y-lentes"]);
  const l = datos.lecciones.porId["zoom-y-lentes"];
  assert.equal(l.titulo, "Zoom y lentes: cuál usar");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  assert.equal(l.para, "movil");
  const texto = textoDeLeccion(l);
  [/0,5x/, /zoom digital/i, /recorta/i, /según tu móvil/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["zoom"]);
});

prueba("lecciones: fotografía de paisaje", () => {
  const l = cargarDatos().lecciones.porId["fotografia-de-paisaje"];
  assert.equal(l.titulo, "Fotografía de paisaje");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/primer plano/i, /plano medio/i, /tercio/i, /f\/11/, /trípode/i, /cuadrícula/i, /0,5x/, /ISO/, /mediodía/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["paisaje"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS)\b/.test(texto), "no ata la lección a una marca de cámara");
  assert.ok(/según tu móvil|en muchos móviles|en los ajustes de la cámara/.test(texto), "dice dónde cambia de un móvil a otro");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras");
});

prueba("lecciones: fotografía deportiva", () => {
  const l = cargarDatos().lecciones.porId["fotografia-deportiva"];
  assert.equal(l.titulo, "Fotografía deportiva");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/1\/500/, /1\/1000/, /enfoque continuo/i, /ráfaga/i, /Tv/, /iPhone/, /pellizc/i, /ISO/, /apertura/i, /anticíp/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["deporte"]);
  assert.ok(!/modo deportes?/i.test(texto), "«modo Deportes» solo lo dice una fuente");
  assert.ok(!/\b(Canon|Nikon|Sony|EOS)\b/.test(texto) || /AF-C|Servo/.test(texto), "las marcas solo salen para nombrar el enfoque continuo");
  assert.ok(/en muchos móviles|según tu móvil/i.test(texto), "dice dónde cambia de un móvil a otro");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras");
});

prueba("lecciones: fotografía urbana", () => {
  const l = cargarDatos().lecciones.porId["fotografia-urbana"];
  assert.equal(l.titulo, "Fotografía urbana");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/líneas guía/i, /marco/i, /charco de luz/i, /1\/200/, /f\/5,6/, /f\/8/, /ISO/, /hora dorada/i, /permiso/i, /niños/i, /borr/i, /pellizc/i, /esper/i, /hora azul/i, /compensación/i, /1\/100/, /estelas/i, /filtro UV/i, /brillo/i, /Si te sale así/, /empieza por -1/i, /hasta -2/, /400 a 800/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["urbana", "luces"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS)\b/.test(texto), "no ata la lección a una marca de cámara");
  assert.ok(/en muchos móviles|según tu móvil/i.test(texto), "dice dónde cambia de un móvil a otro");
  assert.ok(/asesoramiento legal/i.test(texto) && /cambian de un país a otro/i.test(texto), "avisa de que la ley cambia y de que no es asesoramiento legal");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras");
});

prueba("lecciones: cómo usar el histograma", () => {
  const l = cargarDatos().lecciones.porId["como-usar-el-histograma"];
  assert.equal(l.titulo, "Cómo usar el histograma");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  assert.equal(l.para, "camara");
  const texto = textoDeLeccion(l);
  [/Info/, /Display/, /manual de tu cámara/i, /vista en directo/i, /sombras/i, /luces/i, /izquierda/i, /derecha/i, /oscura/i, /clara/i, /borde/i, /quemadas/i, /negro/i, /no hay una forma correcta/i, /compensación/i, /tiempo más corto/i, /apertura más cerrada/i, /ISO más bajo/, /contrario/i, /otra foto/i, /pantalla/i, /histograma/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["histograma"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS)\b/.test(texto), "no ata la lección a una marca de cámara");
  assert.ok(!/blinkies|zebra|aviso de altas luces/i.test(texto), "los avisos de altas luces solo tienen una fuente");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras: " + texto.split(/\s+/).length);
});

prueba("lecciones: fotografía nocturna", () => {
  const l = cargarDatos().lecciones.porId["fotografia-nocturna"];
  assert.equal(l.titulo, "Fotografía nocturna");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/trípode/i, /temporizador/i, /disparador remoto/i, /ISO bajo/, /f\/8/, /f\/11/, /estrellas/i, /segundos/i, /estela/i, /enfoque manual/i, /autoenfoque/i, /amplía/i, /prueba/i, /ISO alto/, /duplicarse/i, /histograma/i, /brillo/i, /Luz baja y modo noche/, /Cómo usar el histograma/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["nocturna"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS)\b/.test(texto), "no ata la lección a una marca de cámara");
  assert.ok(/en muchos móviles|según tu móvil/i.test(texto), "dice dónde cambia de un móvil a otro");
  assert.ok(!/batería|vista nocturna/i.test(texto), "lo que tiene una sola fuente se queda fuera (batería, vista nocturna)");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras: " + texto.split(/\s+/).length);
});

prueba("lecciones: fotografía de retrato", () => {
  const l = cargarDatos().lecciones.porId["fotografia-de-retrato"];
  assert.equal(l.titulo, "Fotografía de retrato");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/ventana/i, /sombra/i, /nublado/i, /hora dorada/i, /sol fuerte/i, /enfoca el ojo/i, /apertura/i, /f\/2,8/, /borroso/i, /lejos del fondo|aleja a la persona del fondo/i, /gran angular/i, /nariz/i, /85 mm/, /zoom/i, /altura de (sus|los) ojos/i, /habla/i, /modo retrato/i, /programa/i, /pelo/i, /2x o 3x/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["retrato"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS)\b/.test(texto), "no ata la lección a una marca de cámara");
  assert.ok(/en muchos móviles|según tu móvil/i.test(texto), "dice dónde cambia de un móvil a otro");
  assert.ok(!/ráfaga/i.test(texto), "la ráfaga en retrato solo tiene una fuente");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras: " + texto.split(/\s+/).length);
});

prueba("lecciones: fotografía de arquitectura", () => {
  const l = cargarDatos().lecciones.porId["fotografia-de-arquitectura"];
  assert.equal(l.titulo, "Fotografía de arquitectura");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/verticales convergentes/i, /a nivel/i, /cuadrícula/i, /aléjate/i, /margen/i, /recortar/i, /simetría/i, /patrones/i, /detalles/i, /reflejos/i, /persona o un coche/i, /punto de vista/i, /hora dorada/i, /hora azul/i, /nublado/i, /f\/8/, /trípode/i, /gran angular/i, /0,5x/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["arquitectura"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS)\b/.test(texto), "no ata la lección a una marca de cámara");
  assert.ok(/en muchos móviles|según tu móvil/i.test(texto), "dice dónde cambia de un móvil a otro");
  assert.ok(!/tilt|descentrable|ISO bajo/i.test(texto), "lo que tiene una sola fuente se queda fuera (objetivo descentrable, ISO bajo)");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras: " + texto.split(/\s+/).length);
});

prueba("lecciones: el grupo «Composición» va entre el móvil y los tipos y sus lecciones son para todos", () => {
  const datos = cargarDatos();
  const g = datos.lecciones.indice.grupos.find((x) => x.id === "composicion");
  assert.ok(g, "falta el grupo composicion");
  assert.equal(g.titulo, "Composición");
  assert.deepEqual(g.lecciones, ["lo-basico-de-la-composicion", "el-encuadre", "lineas-y-puntos-de-fuga"]);
  g.lecciones.forEach((id) => assert.equal(datos.lecciones.porId[id].para, "todos", id));
});

prueba("lecciones: lo básico de la composición", () => {
  const l = cargarDatos().lecciones.porId["lo-basico-de-la-composicion"];
  assert.equal(l.titulo, "Lo básico de la composición");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/sujeto/i, /tercios/i, /cuadrícula/i, /horizonte/i, /cruce/i, /ojos/i, /espacio libre/i, /fondo sencillo/i, /simétric/i, /centrad/i, /a propósito/i, /no una ley/i, /agáchate|cambia de altura/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["composicion"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS|iPhone)\b/.test(texto), "no ata la lección a una marca");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras");
});

prueba("lecciones: el encuadre", () => {
  const l = cargarDatos().lecciones.porId["el-encuadre"];
  assert.equal(l.titulo, "El encuadre");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/acércate/i, /zoom/i, /bordes/i, /articulaciones/i, /muñecas/i, /rodillas/i, /vertical/i, /horizontal/i, /por delante/i, /marco natural/i, /puerta/i, /ventana/i, /arco/i, /margen/i, /recortar/i, /Zoom y lentes/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["encuadre"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS|iPhone)\b/.test(texto), "no ata la lección a una marca");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras");
});

prueba("lecciones: líneas y puntos de fuga", () => {
  const l = cargarDatos().lecciones.porId["lineas-y-puntos-de-fuga"];
  assert.equal(l.titulo, "Líneas y puntos de fuga");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/punto de fuga/i, /líneas guía/i, /carreteras/i, /vías/i, /primer plano/i, /centro/i, /tercio/i, /flechas/i, /gran angular/i, /baja la cámara/i, /cuadrícula/i, /0,5x/, /Fotografía de arquitectura/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["fuga"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS|iPhone)\b/.test(texto), "no ata la lección a una marca");
  assert.ok(/en muchos móviles|según tu móvil/i.test(texto), "dice dónde cambia de un móvil a otro");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras");
});

prueba("lecciones: el grupo «La luz» va entre Composición y los tipos y sus lecciones son para todos", () => {
  const datos = cargarDatos();
  const g = datos.lecciones.indice.grupos.find((x) => x.id === "luz");
  assert.ok(g, "falta el grupo luz");
  assert.equal(g.titulo, "La luz");
  assert.deepEqual(g.lecciones, ["luz-dura-y-luz-suave", "hora-dorada-y-hora-azul", "contraluz-y-siluetas", "balance-de-blancos"]);
  g.lecciones.forEach((id) => assert.equal(datos.lecciones.porId[id].para, "todos", id));
});

prueba("lecciones: luz dura y luz suave", () => {
  const l = cargarDatos().lecciones.porId["luz-dura-y-luz-suave"];
  assert.equal(l.titulo, "Luz dura y luz suave");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/sombra/i, /borde/i, /tamaño de la fuente/i, /distancia/i, /mediodía/i, /nublado/i, /ventana/i, /cortina/i, /pared blanca/i, /flash/i, /retrato/i, /blanco y negro/i, /piel/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["luzdura"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS|iPhone)\b/.test(texto), "no ata la lección a una marca");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras");
});

prueba("lecciones: contraluz y siluetas", () => {
  const l = cargarDatos().lecciones.porId["contraluz-y-siluetas"];
  assert.equal(l.titulo, "Contraluz y siluetas");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/mucho más oscuro/i, /medición/i, /compensación/i, /reflector/i, /flash/i, /parasol/i, /silueta/i, /cielo/i, /forma clara/i, /atardecer/i, /sol bajo/i, /baja el brillo/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["contraluz"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS|iPhone)\b/.test(texto), "no ata la lección a una marca");
  assert.ok(/en muchos móviles|según tu móvil/i.test(texto), "dice dónde cambia de un móvil a otro");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras");
});

prueba("lecciones: balance de blancos", () => {
  const l = cargarDatos().lecciones.porId["balance-de-blancos"];
  assert.equal(l.titulo, "Balance de blancos");
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  [/bombilla/i, /sombra/i, /naranja/i, /azul/i, /automático/i, /preajustes/i, /luz de día/i, /nublado/i, /Kelvin/, /luces mezcladas/i, /RAW/, /JPEG/, /modo Pro/i, /volver a automático/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), ["blancos"]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS|iPhone)\b/.test(texto), "no ata la lección a una marca");
  assert.ok(/en muchos móviles|según tu móvil/i.test(texto), "dice dónde cambia de un móvil a otro");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras");
});

const comunes = (l, titulo, dibujo, extra = []) => {
  assert.equal(l.titulo, titulo);
  assert.ok(l.minutos >= 2 && l.minutos <= 3);
  const texto = textoDeLeccion(l);
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), [dibujo]);
  assert.ok(!/\b(Canon|Nikon|Sony|EOS|iPhone|Samsung|Lightroom)\b/.test(texto), "no ata la lección a una marca");
  assert.ok(texto.split(/\s+/).length <= 450, "pasa de 450 palabras: " + texto.split(/\s+/).length);
  return texto;
};

prueba("lecciones: RAW y JPEG", () => {
  const texto = comunes(cargarDatos().lecciones.porId["raw-y-jpeg"], "RAW y JPEG", "rawjpeg");
  [/sensor/i, /comprim/i, /negativo digital/i, /programa de edición/i, /plano/i, /balance de blancos/i, /bandas/i, /luz difícil/i, /tarjeta/i, /ráfagas/i, /RAW\+JPEG/, /en muchos móviles/i, /modo Pro/i, /app aparte/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: modos de medición", () => {
  const texto = comunes(cargarDatos().lecciones.porId["modos-de-medicion"], "Modos de medición", "medicion");
  [/gris medio/i, /evaluativa/i, /ponderada al centro/i, /puntual/i, /parcial/i, /punto de enfoque/i, /contraluz/i, /bloqueo AE\/AF/i, /nieve/i, /compensación/i, /Toca para enfocar y exponer/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: modos de enfoque", () => {
  const texto = comunes(cargarDatos().lecciones.porId["modos-de-enfoque"], "Modos de enfoque", "enfoque");
  [/simple/i, /AF-S/, /continuo/i, /AF-C/, /AI Servo/, /automático/i, /a medias/i, /un punto/i, /zona/i, /seguimiento/i, /ojos/i, /AF-ON/, /Toca para enfocar y exponer/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: larga exposición y filtros", () => {
  const texto = comunes(cargarDatos().lecciones.porId["larga-exposicion-y-filtros"], "Larga exposición y filtros", "largaexp");
  [/trípode/i, /temporizador/i, /ISO/, /apertura/i, /modo manual/i, /Bulb/, /30 segundos/i, /filtro ND/i, /pasos/i, /1\/8 s/, /8 s/, /sedoso/i, /estelas/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: distancias focales", () => {
  const texto = comunes(cargarDatos().lecciones.porId["distancias-focales"], "Distancias focales", "focales");
  [/milímetros/i, /gran angular/i, /24 mm/, /50 mm/, /85 mm/, /200 mm/, /dónde te pones/i, /fondo/i, /zoom/i, /formato completo/i, /factor de recorte/i, /en muchos móviles/i, /Zoom y lentes/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: paisaje, deportiva y retrato remiten a las distancias focales", () => {
  const l = cargarDatos().lecciones.porId;
  ["fotografia-de-paisaje", "fotografia-deportiva", "fotografia-de-retrato"].forEach((id) => assert.ok(/Distancias focales/.test(textoDeLeccion(l[id])), id + " no enlaza «Distancias focales»"));
});

prueba("lecciones: fotografía macro", () => {
  const texto = comunes(cargarDatos().lecciones.porId["fotografia-macro"], "Fotografía macro", "macro");
  [/macro/i, /1:1/, /1:2/, /franja/i, /apertura/i, /luz/i, /enfoque manual/i, /amplía/i, /aleja/i, /trípode/i, /temporizador/i, /insecto/i, /brisa/i, /nublado/i, /distancia mínima de enfoque/i, /filtros de aproximación/i, /tubos de extensión/i, /en muchos móviles/i, /modo macro/i, /sombra/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/tubo|hielo|nevera|frío|f\/22|difracción|zoom digital/i.test(texto.replace(/tubos de extensión/gi, "")), "lo que tiene una sola fuente se queda fuera (enfriar insectos, difracción, zoom digital)");
});

prueba("lecciones: astrofotografía", () => {
  const texto = comunes(cargarDatos().lecciones.porId["astrofotografia"], "Astrofotografía", "astro");
  [/lejos de las luces/i, /despejad/i, /luna nueva/i, /trípode/i, /temporizador|disparador remoto/i, /gran angular/i, /f\/2,8/, /ISO/, /1600/, /6400/, /segundos/i, /rayitas/i, /enfoque manual/i, /amplía/i, /estrella más brillante/i, /zoom digital/i, /más pequeño/i, /no vuelvas a tocar/i, /RAW/, /balance de blancos/i, /luz roja/i, /en muchos móviles/i, /modo noche/i, /Luz baja y modo noche/, /RAW y JPEG/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/regla de los 500|regla de los 600|NPF|dos segundos|ojos se adaptan|adaptación/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera (regla de los 500, temporizador de 2 s, adaptación de la vista)");
});

prueba("lecciones: astrofotografía lleva la revisión del 13 de diciembre (zoom y enfoque) en los dos idiomas", () => {
  for (const idioma of ["es", "en"]) assert.equal(JSON.parse(readFileSync("data/" + idioma + "/lecciones/astrofotografia.json", "utf8")).revision, "2026-12-13", idioma);
});

prueba("lecciones: fauna y aves", () => {
  const texto = comunes(cargarDatos().lecciones.porId["fauna-y-aves"], "Fauna y aves", "fauna");
  [/teleobjetivo/i, /distancia/i, /despacio/i, /bruscos/i, /nido/i, /1\/1000 s/, /apertura/i, /enfoque continuo/i, /ráfaga/i, /ojo/i, /amanecer/i, /atardecer/i, /hora dorada/i, /altura de sus ojos/i, /fondo/i, /en muchos móviles/i, /espera/i, /Distancias focales/, /Fotografía deportiva/, /Toca para enfocar y exponer/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/comedero|cebo|alimentar|ISO automático|parque/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera (comederos, cebos, ISO automático, parques)");
});

prueba("lecciones: fotografía de mascotas", () => {
  const texto = comunes(cargarDatos().lecciones.porId["fotografia-de-mascotas"], "Fotografía de mascotas", "mascotas");
  [/altura/i, /ojos/i, /nublado/i, /primera y última hora/i, /flash directo/i, /oscuro/i, /1\/500 s/, /ráfaga/i, /juguete/i, /premio/i, /ruido/i, /paciencia/i, /acostumbr/i, /fondo/i, /apertura/i, /en muchos móviles/i, /Luz dura y luz suave/, /Toca para enfocar y exponer/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/ventana|modo retrato|estrés|pelo blanco|sesiones cortas/i.test(texto), "lo que tiene una sola fuente se queda fuera (luz de ventana, modo retrato, señales de estrés, sesiones cortas)");
});

prueba("lecciones: fauna y aves remite a las distancias focales y a la deportiva; astrofotografía, a la nocturna", () => {
  const l = cargarDatos().lecciones.porId;
  assert.ok(/Fotografía deportiva/.test(textoDeLeccion(l["fauna-y-aves"])) && /Distancias focales/.test(textoDeLeccion(l["fauna-y-aves"])));
  assert.ok(/Fotografía nocturna/.test(textoDeLeccion(l["astrofotografia"])), "astrofotografía no enlaza «Fotografía nocturna»");
});

prueba("lecciones: fotografía de viajes", () => {
  const texto = comunes(cargarDatos().lecciones.porId["fotografia-de-viajes"], "Fotografía de viajes", "viajes");
  [/hora dorada/i, /menos gente/i, /sin tanta gente/i, /mediodía/i, /punto de vista/i, /sitio alto/i, /detalle/i, /una persona/i, /tamaño/i, /pregunta antes/i, /saludar/i, /costumbres/i, /en muchos móviles/i, /Luz dura y luz suave/, /Zoom y lentes/, /Toca para enfocar y exponer/, /Fotografía urbana/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/vendedor|dron|serie de fotos|propina|textura|la vida/i.test(texto), "lo que tiene una sola fuente se queda fuera (comprar a quien fotografías, drones, series de fotos, texturas, cómo es la vida allí)");
});

prueba("lecciones: fotografía de comida", () => {
  const texto = comunes(cargarDatos().lecciones.porId["fotografia-de-comida"], "Fotografía de comida", "comida");
  [/luz natural/i, /ventana/i, /de lado/i, /sombras duras/i, /nublado/i, /cartón/i, /desde arriba/i, /pizza/i, /45°/, /hamburguesa/i, /tarta/i, /enseguida/i, /fondo sencillo/i, /trípode/i, /apaga el flash/i, /bombillas/i, /balance de blancos/i, /en muchos móviles/i, /Toca para enfocar y exponer/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/pide mesa|mesa junto a la ventana|limpia el plato|f\/1,8|1\/100/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera (mesa junto a la ventana, limpiar el plato, cifras de apertura y tiempo)");
});

prueba("lecciones: familia y niños", () => {
  const texto = comunes(cargarDatos().lecciones.porId["familia-y-ninos"], "Familia y niños", "familia");
  [/altura de sus ojos/i, /Fotografía de mascotas/, /patata/i, /jugar/i, /luz natural/i, /nublado/i, /sombra/i, /ventana/i, /1\/250 s/, /Fotografía deportiva/, /ISO/, /enfoque continuo/i, /Modos de enfoque/, /apertura/i, /detalles/i, /manos/i, /divertido/i, /guarda la cámara/i, /en muchos móviles/i, /Toca para enfocar y exponer/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/ráfaga|1\/200|permiso de los padres|hambre|sueño|contraluz/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera (ráfaga, 1/200 s, permiso de los padres, hambre y sueño, contraluz)");
});

prueba("lecciones: comida y familia remiten a otras lecciones; viajes, a la urbana y a la luz", () => {
  const l = cargarDatos().lecciones.porId;
  assert.ok(/Toca para enfocar y exponer/.test(textoDeLeccion(l["fotografia-de-comida"])) && /balance de blancos/i.test(textoDeLeccion(l["fotografia-de-comida"])));
  assert.ok(/Fotografía de mascotas/.test(textoDeLeccion(l["familia-y-ninos"])) && /Fotografía deportiva/.test(textoDeLeccion(l["familia-y-ninos"])) && /Modos de enfoque/.test(textoDeLeccion(l["familia-y-ninos"])));
  assert.ok(/Fotografía urbana/.test(textoDeLeccion(l["fotografia-de-viajes"])) && /Luz dura y luz suave/.test(textoDeLeccion(l["fotografia-de-viajes"])));
});

prueba("glosario: macro", () => {
  const g = cargarDatos().glosario["macro"];
  assert.ok(g && /Macro/.test(g.termino) && /tamaño real|1:1/.test(g.texto) && /cerca/.test(g.texto), "macro: de cerca y a tamaño real (1:1)");
});

prueba("glosario: distancia focal, filtro ND y enfoque simple", () => {
  const g = cargarDatos().glosario;
  assert.ok(g["distancia-focal"] && /Distancia focal/.test(g["distancia-focal"].termino) && /milímetros/.test(g["distancia-focal"].texto) && /gran angular/.test(g["distancia-focal"].texto), "distancia focal: milímetros y gran angular");
  assert.ok(g["filtro-nd"] && /Filtro ND/.test(g["filtro-nd"].termino) && /menos luz/.test(g["filtro-nd"].texto) && /tiempos largos/.test(g["filtro-nd"].texto), "filtro ND: menos luz y tiempos largos");
  assert.ok(g["enfoque-simple"] && /Enfoque simple/.test(g["enfoque-simple"].termino) && /AF-S/.test(g["enfoque-simple"].termino) && /a medias/.test(g["enfoque-simple"].texto), "enfoque simple: AF-S y disparador a medias");
});

prueba("glosario: balance de blancos", () => {
  const g = cargarDatos().glosario["balance-de-blancos"];
  assert.ok(g && /Balance de blancos/.test(g.termino) && /blanco/.test(g.texto) && /bombilla/.test(g.texto), "falta el término o no habla de blanco y de bombilla");
});

prueba("glosario: punto de fuga", () => {
  const g = cargarDatos().glosario["punto-de-fuga"];
  assert.ok(g && /Punto de fuga/.test(g.termino) && /paralelas/.test(g.texto) && /profundidad/.test(g.texto), "falta el término o no dice que son líneas paralelas ni que da profundidad");
});

prueba("glosario: histograma y verticales convergentes", () => {
  const g = cargarDatos().glosario;
  assert.ok(g["histograma"] && /Histograma/.test(g["histograma"].termino) && /izquierda/.test(g["histograma"].texto) && /derecha/.test(g["histograma"].texto), "histograma: izquierda y derecha");
  assert.ok(g["verticales-convergentes"] && /Verticales convergentes/.test(g["verticales-convergentes"].termino) && /a nivel/.test(g["verticales-convergentes"].texto), "verticales convergentes: se evitan con la cámara a nivel");
});

prueba("glosario: líneas guía", () => {
  const g = cargarDatos().glosario["lineas-guia"];
  assert.ok(g && /guía/i.test(g.termino) && /mirada/.test(g.texto), "falta el término o no dice que llevan la mirada");
});

prueba("glosario: enfoque continuo y ráfaga", () => {
  const g = cargarDatos().glosario;
  assert.ok(g["enfoque-continuo"] && /AF-C/.test(g["enfoque-continuo"].texto) && /Servo/.test(g["enfoque-continuo"].texto), "enfoque continuo: nombres de las marcas");
  assert.ok(g["rafaga"] && /seguidas/.test(g["rafaga"].texto), "ráfaga: varias fotos seguidas");
});

prueba("glosario: la hora dorada es la de después del amanecer y la de antes de la puesta", () => {
  const t = cargarDatos().glosario["hora-dorada"].texto;
  assert.ok(/salida|amanecer/i.test(t) && /puesta/i.test(t), "solo habla de un extremo del día: " + t);
});

prueba("glosario: regla de los tercios", () => {
  const t = cargarDatos().glosario["regla-de-tercios"];
  assert.ok(t && /tercios/i.test(t.termino) && /centro/.test(t.texto), "falta el término o no explica el centro");
});

prueba("lecciones: parasol y filtro UV", () => {
  const l = cargarDatos().lecciones.porId["parasol-y-filtro-uv"];
  assert.equal(l.titulo, "Parasol y filtro UV");
  assert.equal(l.minutos, 3);
  assert.equal(l.para, "camara");
  const texto = textoDeLeccion(l);
  assert.ok(/parasol/i.test(texto) && texto.includes("UV"), "habla del parasol y del filtro UV");
  assert.deepEqual(dibujosDe(l), ["parasol"]);
});

prueba("glosario: los términos de las lecciones nuevas existen", () => {
  const g = cargarDatos().glosario;
  ["paso-de-luz", "parasol", "filtro-uv"].forEach((id) => {
    assert.ok(g[id] && g[id].termino && g[id].texto, "falta el término «" + id + "»");
  });
});

// Con luna casi nueva la pantalla no enseña brújula ni receta y manda a una lección: tiene que ser una que exista
prueba("luna casi nueva: el enlace a la lección lleva texto y apunta a una lección que existe, en los dos idiomas", () => {
  let e = errores((c) => { c.generos.luna.casiNueva.leccion = "no-existe"; });
  assert.ok(contiene(e, "casiNueva.leccion") && contiene(e, "no-existe"), e.join("\n"));
  e = errores((c) => { delete c.generos.luna.casiNueva.enlace; });
  assert.ok(contiene(e, "casiNueva.enlace"), e.join("\n"));
  IDIOMAS_DE_DATOS.forEach((id) => {
    const l = datosIncluidos(id).generos.luna.casiNueva;
    assert.equal(l.leccion, "astrofotografia", id);
    assert.ok(l.enlace.length > 5, id);
  });
});

prueba("recetas: la lección de una variante tiene que existir", () => {
  let e = errores((c) => { c.recetas.luna.variantes[0].leccion = "no-existe"; });
  assert.ok(contiene(e, "leccion") && contiene(e, "no-existe"), e.join("\n"));
  e = errores((c) => { c.recetas.luna.variantes[0].leccion = 3; });
  assert.ok(contiene(e, "leccion"), e.join("\n"));
  const c = cargarDatos();
  let con = 0;
  Object.values(c.recetas).forEach((g) => (g.variantes || []).forEach((v) => {
    if (v.leccion === undefined) return;
    con++;
    assert.ok(c.lecciones.porId[v.leccion], "la variante «" + v.id + "» enlaza a «" + v.leccion + "», que no existe");
  }));
  assert.ok(con >= 7, "enlazan las variantes de cámara (" + con + ")");
  assert.equal(c.recetas.luna.variantes.find((v) => v.id === "camara-tele-tripode").leccion, "el-manual-de-verdad");
  [["amanecer", "toca-para-enfocar-y-exponer"], ["atardecer", "toca-para-enfocar-y-exponer"], ["luna", "luz-baja-y-modo-noche"]].forEach(([g, id]) =>
    assert.equal(c.recetas[g].variantes.find((v) => v.id === "movil").leccion, id, "la de móvil de " + g));
});
