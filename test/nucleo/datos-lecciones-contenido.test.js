// Pruebas de el contenido de cada lección unida (lo que enseña y lo que ya no debe haber). Se ejecutan con: npm test (o npx vitest run). Las ayudas comunes están en ayudas-datos.js.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cargarDeDisco as cargarDatos, carpetaDeIdioma } from "../../scripts/datos-de-disco.mjs";
import { minutosDeLectura, palabrasDeLeccion, PALABRAS_RECOMENDADAS_LECCION } from "../../src/nucleo/validacion/lecciones.js";
import { indiceDeLeccion } from "../../src/nucleo/lecciones.js";
import { prueba, copia, paso } from "./ayudas-datos.js";

// El texto que ve quien lee una lección (sin las marcas de los términos), para buscar en él
const textoDeLeccion = (l) => l.bloques.flatMap((b) => b.items || [b.texto]).filter(Boolean).join(" ").replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, "$1");

const dibujosDe = (l) => l.bloques.filter((b) => b.tipo === "dibujo").map((b) => b.id);

// Una lección unida de varias (hasta unos 10 minutos de lectura): su título, para quién es, sus minutos según las palabras, un índice de apartados, una idea clave y
// un «pruébalo hoy», sin marcas de cámara en el texto, y sus dibujos. Devuelve el texto para buscar en él.
const unida = (l, titulo, dibujos, para = "camara", marcas = /\b(Canon|EOS|iPhone|Samsung|Lightroom)\b/) => {
  assert.equal(l.titulo, titulo);
  assert.equal(l.para, para);
  assert.equal(l.minutos, minutosDeLectura(palabrasDeLeccion(l)));
  assert.ok(palabrasDeLeccion(l) <= PALABRAS_RECOMENDADAS_LECCION, "pasa de lo recomendado: " + palabrasDeLeccion(l) + " palabras");
  assert.ok(indiceDeLeccion(l).length >= 3, "tiene apartados para el índice");
  assert.ok(l.bloques.some((b) => b.tipo === "idea") && l.bloques.some((b) => b.tipo === "pruebalo"), "lleva idea clave y «pruébalo hoy»");
  assert.deepEqual(dibujosDe(l), dibujos);
  const texto = textoDeLeccion(l);
  assert.ok(!marcas.test(texto), "no ata la lección a una marca");
  return texto;
};

const MARCAS = /\b(Canon|Nikon|Sony|EOS|iPhone|Samsung|Lightroom)\b/;

// Las lecciones reescritas con la plantilla de la ruta (17 dic 2026): su nivel (el del perfil), una sola idea clave antes del primer apartado,
// un solo «Pruébalo hoy» al final y, detrás, como mucho «Para seguir» con una sola lección que existe; los dibujos sin pie (lo dice el dibujo),
// pocas citas a otras lecciones dentro del texto y la revisión del día en todos los idiomas. Devuelve el texto para buscar en él.
const REESCRITA = "2026-12-17";
const titulosDeLecciones = () => Object.values(cargarDatos().lecciones.porId).map((x) => x.titulo);
const citasDe = (texto) => titulosDeLecciones().filter((t) => texto.includes("«" + t + "»"));
const conPlantilla = (l, { titulo, nivel, para = "todos", dibujos, marcas = MARCAS, sigue }) => {
  const texto = unida(l, titulo, dibujos, para, marcas);
  assert.equal(l.nivel, nivel, "nivel");
  const tipos = l.bloques.map((b) => b.tipo);
  assert.equal(tipos.filter((t) => t === "idea").length, 1, "una sola idea clave");
  assert.ok(tipos.indexOf("idea") < tipos.indexOf("subtitulo"), "la idea clave va antes del primer apartado");
  assert.equal(tipos.filter((t) => t === "pruebalo").length, 1, "un solo «Pruébalo hoy»");
  const detras = l.bloques.slice(tipos.indexOf("pruebalo") + 1);
  assert.ok(detras.length <= 1, "el «Pruébalo hoy» va al final");
  if (sigue) {
    assert.equal(detras.length, 1, "termina con «Para seguir»");
    assert.equal(detras[0].texto, "Para seguir: «" + sigue + "».", "«Para seguir» lleva una sola lección");
    assert.ok(titulosDeLecciones().includes(sigue), "«" + sigue + "» es una lección que existe");
  }
  l.bloques.filter((b) => b.tipo === "dibujo").forEach((b) => assert.ok(!Object.hasOwn(b, "pie"), "el dibujo «" + b.id + "» no lleva un pie que repita lo que dice"));
  assert.ok(citasDe(texto).length <= 3, "como mucho 3 citas a otras lecciones: " + citasDe(texto).join(", "));
  SIN_CITARSE(texto, titulo);
  for (const idioma of ["es", "en"]) assert.equal(revisionDe(idioma, l.id), REESCRITA, idioma);
  return texto;
};
const veces = (texto, r) => (texto.match(new RegExp(r.source, r.flags.includes("g") ? r.flags : r.flags + "g")) || []).length;

const revisionDe = (idioma, id) => JSON.parse(readFileSync("data/" + idioma + "/lecciones/" + id + ".json", "utf8")).revision;

const MARCAS_SIN_IPHONE = /\b(Canon|Nikon|Sony|EOS|Samsung|Lightroom)\b/;

const SIN_CITARSE = (texto, titulo) => assert.ok(!texto.includes("«" + titulo + "»"), "no se cita a sí misma");

prueba("lecciones: Modos de disparo y manual (la rueda, el manual y el simulador, en una sola)", () => {
  const l = cargarDatos().lecciones.porId["la-rueda-de-modos"];
  const texto = unida(l, "Modos de disparo y manual", ["modos", "exposicion"]);
  assert.equal(l.bloques.filter((b) => b.tipo === "simulador").length, 1, "un simulador");
  assert.equal(l.bloques.filter((b) => b.tipo === "idea").length, 2, "una idea clave para los modos y otra para lo que cuesta cada ajuste");
  ["f/5,6", "ISO 400", "1 s", "trípode", "paso"].forEach((t) => assert.ok(texto.includes(t), "no menciona «" + t + "»"));
  [/Av/, /Tv/, /\bM\b/, /apertura/i, /tiempo/i, /ISO/, /grano/i, /fondo/i, /movi/i, /Interior/, /compensación/i].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  // El ejemplo vale para cualquier cámara: ni un modelo, ni una distancia focal concreta
  ["Canon EOS", "600D", "55 mm", "8°"].forEach((t) => assert.ok(!texto.includes(t), "el ejemplo no debe llevar «" + t + "»"));
  assert.ok(/un ejemplo, no una receta/i.test(texto), "dice que son ajustes de ejemplo, no una receta");
  assert.ok(!/\b(EOS|iPhone|Samsung|Lightroom)\b/.test(texto), "no ata la lección a una marca");
});

prueba("lecciones: Atardecer y amanecer (nivel principiante: llegar antes, que el cielo no salga blanco y algo delante; sin la luna)", () => {
  const texto = conPlantilla(cargarDatos().lecciones.porId["atardecer-y-amanecer"], { titulo: "Atardecer y amanecer", nivel: "empiezo", dibujos: ["sol"], sigue: "La luna" });
  [/Hoy/, /antes/i, /después/i, /al revés/i, /compensación/i, /-1/, /-2/, /toca el cielo/i, /baja el brillo/i, /silueta/i, /primer plano/i, /tercio/i,
    /gran angular/i, /tele/i, /nunca mires al sol/i, /receta/i, /brújula/i, /hora azul/i, /apoya/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  // La luna tiene su propia lección, y las cifras de cada nivel están en las recetas de Hoy
  assert.ok(!/cráteres|luna llena|400 mm|1\/250 s|1\/300 s|medio grado/i.test(texto), "la luna y las cifras de manual ya no van aquí");
});

prueba("lecciones: La luna (nivel medio, nueva: medir solo la luna, ajustes de partida, el tele y el móvil)", () => {
  const texto = conPlantilla(cargarDatos().lecciones.porId["fotografiar-la-luna"], { titulo: "La luna", nivel: "defiendo", dibujos: ["luna"], sigue: "Noche y larga exposición" });
  [/brillante/i, /cielo muy oscuro/i, /medición puntual/i, /elige una/i, /manual/i, /ISO 100/, /f\/11/, /1\/125 s/, /f\/8/, /1\/250 s/, /luna llena/i, /histograma/i, /cráteres/i,
    /medio grado/i, /400 mm/, /recórtala|recorta/i, /enfoca a mano/i, /lupa/i, /luna creciente fina|luna fina/i, /luz de la Tierra/i, /toca la luna/i, /baja el brillo/i, /modo noche/i, /paisaje/i, /Hoy/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: Noche y larga exposición (fotografía nocturna, astrofotografía y larga exposición y filtros, en una sola)", () => {
  const texto = unida(cargarDatos().lecciones.porId["fotografia-nocturna"], "Noche y larga exposición", ["largaexp", "nocturna", "astro"], "todos", MARCAS);
  // Larga exposición y filtros ND
  [/trípode/i, /temporizador/i, /disparador remoto/i, /ISO/, /apertura/i, /modo manual/i, /Bulb/, /30 segundos/i, /filtro ND/i, /pasos/i, /1\/8 s/, /8 s/, /sedoso/i, /estelas?/i,
  // De noche
    /ISO alto/, /ISO lo más bajo posible/i, /f\/8/, /f\/11/, /duplicarse/i, /prueba/i, /histograma/i, /brillo/i, /autoenfoque/i, /enfoque manual/i, /amplía/i,
  // Estrellas
    /lejos de las luces/i, /despejad/i, /luna nueva/i, /gran angular/i, /f\/2,8/, /1600/, /6400/, /rayitas/i, /estrella más brillante/i, /zoom digital/i, /más pequeño/i, /no vuelvas a tocar/i, /RAW/, /balance de blancos/i, /luz roja/i,
  // Móvil y remisiones
    /en muchos móviles/i, /modo noche/i, /modo astro/i, /El móvil: tocar, luz baja y zoom/, /Medir la luz y comprobarla/, /RAW, color y edición/, /Atardecer y amanecer/, /Enfocar: automático y a mano/, /Objetivos, parasol y filtro UV/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/batería|vista nocturna/i.test(texto), "lo que tiene una sola fuente se queda fuera (batería, vista nocturna)");
  assert.ok(!/regla de los 500|regla de los 600|NPF|dos segundos|ojos se adaptan|adaptación/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera (regla de los 500, temporizador de 2 s, adaptación de la vista)");
  for (const idioma of ["es", "en"]) assert.equal(revisionDe(idioma, "fotografia-nocturna"), "2026-12-14", idioma);
});

prueba("lecciones: «Sol, luna y noche» reúne Atardecer y amanecer, La luna y Noche y larga exposición, para todos; la astrofotografía y la larga exposición siguen dentro de Noche", () => {
  const { indice, porId } = cargarDatos().lecciones;
  const g = (id) => indice.grupos.find((x) => x.id === id);
  assert.deepEqual(g("cielo").lecciones, ["atardecer-y-amanecer", "fotografiar-la-luna", "fotografia-nocturna"]);
  g("cielo").lecciones.forEach((id) => assert.equal(porId[id].para, "todos", id));
  for (const idioma of ["es", "en"]) {
    const ids = Object.keys(cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId);
    assert.ok(ids.includes("fotografiar-la-luna"), idioma + ": La luna existe");
    ["astrofotografia", "larga-exposicion-y-filtros"].forEach((id) => assert.ok(!ids.includes(id), idioma + ": " + id + " aún no existe"));
  }
});

prueba("lecciones: Medir la luz y comprobarla (los modos de medición y el histograma, en una sola)", () => {
  const texto = unida(cargarDatos().lecciones.porId["modos-de-medicion"], "Medir la luz y comprobarla", ["medicion", "histograma"]);
  [/gris medio/i, /evaluativa/i, /ponderada al centro/i, /puntual/i, /parcial/i, /punto de enfoque/i, /contraluz/i, /bloqueo AE\/AF/i, /nieve/i, /compensación/i, /El móvil: tocar, luz baja y zoom/,
    /Info/, /Display/, /manual de tu cámara/i, /vista en directo/i, /sombras/i, /luces/i, /izquierda/i, /derecha/i, /oscura/i, /clara/i, /borde/i, /quemadas/i, /negro/i, /no hay una forma correcta/i, /tiempo más corto/i, /apertura más cerrada/i, /ISO más bajo/, /contrario/i, /otra foto/i, /pantalla/i, /histograma/i, /Modos de disparo y manual/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/blinkies|zebra|aviso de altas luces/i.test(texto), "los avisos de altas luces solo tienen una fuente");
});

prueba("lecciones: Enfocar: automático y a mano (los modos de enfoque y el enfoque manual, en una sola)", () => {
  const texto = unida(cargarDatos().lecciones.porId["modos-de-enfoque"], "Enfocar: automático y a mano", ["enfoque", "manual"]);
  [/simple/i, /AF-S/, /continuo/i, /AF-C/, /AI Servo/, /automático/i, /a medias/i, /un punto/i, /zona/i, /seguimiento/i, /ojos/i, /AF-ON/, /El móvil: tocar, luz baja y zoom/,
    /estrellas/i, /macro/i, /cristal/i, /enfoque manual/i, /lupa/i, /más pequeño y nítido/i, /focus peaking/i, /punto verde/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: Objetivos, parasol y filtro UV (las distancias focales, el parasol y el filtro, en una sola)", () => {
  const l = cargarDatos().lecciones.porId["distancias-focales"];
  const texto = unida(l, "Objetivos, parasol y filtro UV", ["focales", "parasol"], "todos");
  [/milímetros/i, /gran angular/i, /24 mm/, /50 mm/, /85 mm/, /200 mm/, /dónde te pones/i, /fondo/i, /zoom/i, /formato completo/i, /factor de recorte/i, /en muchos móviles/i, /El móvil: tocar, luz baja y zoom/,
    /parasol/i, /UV/, /reflejos/i, /arena/i, /luna/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: El móvil: tocar, luz baja y zoom (nivel principiante: tres partes claras, una idea y una práctica; la luna, a su lección)", () => {
  const l = cargarDatos().lecciones.porId["toca-para-enfocar-y-exponer"];
  const texto = conPlantilla(l, { titulo: "El móvil: tocar, luz baja y zoom", nivel: "empiezo", para: "movil", dibujos: ["toca", "noche", "zoom"], marcas: /\b(Canon|EOS|Lightroom)\b/, sigue: "Atardecer y amanecer" });
  [/toca/i, /brillo/i, /bloque/i, /según tu móvil/i, /modo noche/i, /quiet/i, /apoy/i, /temporizador/i, /flash/i, /0,5x/, /zoom digital/i, /recorta/i, /pellizc/i, /«La luna»/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(veces(texto, /pellizc/i) <= 2, "lo de no pellizcar se dice una vez, no tres");
});

prueba("lecciones: Composición (nivel principiante: el sujeto, los tercios, acercarse y mirar los bordes, las líneas y cuándo saltarse la regla)", () => {
  const l = cargarDatos().lecciones.porId["lo-basico-de-la-composicion"];
  const texto = conPlantilla(l, { titulo: "Composición", nivel: "empiezo", dibujos: ["composicion", "encuadre", "fuga"], sigue: "La luz: dura, suave, dorada y azul" });
  [/sujeto/i, /tercios/i, /cuadrícula/i, /horizonte/i, /cruce/i, /espacio libre/i, /fondo sencillo/i, /acércate/i, /bordes/i, /articulaciones/i, /vertical/i,
    /líneas guía/i, /punto de fuga/i, /marco natural/i, /baja la cámara/i, /simétric/i, /a propósito/i, /0,5x/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(veces(texto, /activa la cuadrícula/i) <= 1, "lo de activar la cuadrícula se dice una vez");
});

prueba("lecciones: La luz: dura, suave, dorada y azul (nivel principiante: cómo es la luz, cómo suavizarla, cuándo usar cada una y las dos horas del día)", () => {
  const l = cargarDatos().lecciones.porId["luz-dura-y-luz-suave"];
  const texto = conPlantilla(l, { titulo: "La luz: dura, suave, dorada y azul", nivel: "empiezo", dibujos: ["luzdura", "horas"], sigue: "Atardecer y amanecer" });
  [/sombra/i, /tamaño/i, /mediodía/i, /nublado/i, /ventana/i, /cortina/i, /pared blanca/i, /retrato/i, /blanco y negro/i, /piel/i, /flash/i,
    /hora dorada/i, /hora azul/i, /Hoy/, /balance de blancos/i, /apoya/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: Luz difícil: contraluz, siluetas y flash (el contraluz y el flash, en una sola)", () => {
  const l = cargarDatos().lecciones.porId["contraluz-y-siluetas"];
  const texto = unida(l, "Luz difícil: contraluz, siluetas y flash", ["contraluz", "flash"], "todos");
  [/mucho más oscuro/i, /medición/i, /compensación/i, /reflector/i, /parasol/i, /silueta/i, /cielo/i, /forma clara/i, /sol bajo/i, /baja el brillo/i, /flash/i, /techo/i, /1\/200/, /museos/i, /cristal/i, /pañuelo/i, /en muchos móviles|en el móvil/i, /Medir la luz y comprobarla/, /El móvil: tocar, luz baja y zoom/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/«Luz difícil: contraluz, siluetas y flash»/.test(texto), "no se cita a sí misma");
});

prueba("lecciones: RAW, color y edición (RAW y JPEG, balance de blancos y edición básica, con Snapseed para el móvil)", () => {
  const l = cargarDatos().lecciones.porId["raw-y-jpeg"];
  const texto = unida(l, "RAW, color y edición", ["rawjpeg", "blancos", "edicion"], "todos", /\b(Canon|EOS|Samsung|Lightroom)\b/);
  [/sensor/i, /comprim/i, /negativo digital/i, /bandas/i, /RAW\+JPEG/, /luz difícil/i, /bombilla/i, /Kelvin/, /luces mezcladas/i, /modo Pro/i, /histograma/i, /halos/i, /preajuste/i, /Composición/, /La luz: dura, suave, dorada y azul/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  // Snapseed: los nombres de las herramientas, el ejemplo de editar un retrato y el aviso de que los nombres cambian
  [/Snapseed/, /gratuita/i, /no es destructiva/i, /cambian según el móvil/i, /Recortar y girar/, /Ajustar/, /Selectivo/, /Retrato/, /Suavizar piel/, /Aclarar ojos/, /Destacar rostro/, /Revelado RAW/, /guarda una copia/i, /Retrato y familia/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  const bloques = JSON.stringify(l.bloques);
  assert.ok(/Un ejemplo: editar un retrato/.test(bloques), "lleva el ejemplo de editar un retrato");
  assert.ok(!/foto de hora dorada/i.test(bloques), "el ejemplo ya no es una foto de hora dorada");
  assert.ok(/porcelana/i.test(bloques) && /se reconoce/i.test(bloques), "avisa de no pasarse con la piel y de que la persona se reconozca");
  assert.ok(!/«RAW, color y edición»/.test(texto), "no se cita a sí misma");
});

prueba("lecciones: «Para el móvil» y «Composición, luz y edición» tienen las lecciones unidas, y las de composición, luz y edición son para todos", () => {
  const { indice, porId } = cargarDatos().lecciones;
  const g = (id) => indice.grupos.find((x) => x.id === id);
  assert.deepEqual(g("movil").lecciones, ["toca-para-enfocar-y-exponer"]);
  assert.equal(g("composicion-y-luz").titulo, "Composición, luz y edición");
  assert.deepEqual(g("composicion-y-luz").lecciones, ["lo-basico-de-la-composicion", "luz-dura-y-luz-suave", "contraluz-y-siluetas", "raw-y-jpeg"]);
  g("composicion-y-luz").lecciones.forEach((l) => assert.equal(porId[l].para, "todos", l));
  ["composicion", "luz", "despues", "lugares", "personas", "cerca-noche"].forEach((id) => assert.equal(g(id), undefined, "el grupo «" + id + "» ya no existe"));
});

prueba("lecciones: Paisaje y viajes (nivel principiante: tres planos, el horizonte en un tercio, todo nítido, madrugar, otro punto de vista y respeto)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-de-paisaje"];
  const texto = conPlantilla(l, { titulo: "Paisaje y viajes", nivel: "empiezo", dibujos: ["paisaje", "viajes"], sigue: "Ciudad y arquitectura" });
  [/primer plano/i, /plano medio/i, /fondo/i, /tercio/i, /cuadrícula/i, /modo paisaje/i, /f\/11/, /apoya/i, /mediodía/i, /hora dorada/i, /menos gente/i, /punto de vista/i,
    /detalle/i, /una persona/i, /tamaño/i, /pregunta antes/i, /saludar/i, /costumbres/i, /0,5x/, /pellizc/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/vendedor|dron|serie de fotos|propina|textura/i.test(texto), "lo que tiene una sola fuente se queda fuera (comprar a quien fotografías, drones, series de fotos, texturas)");
});

prueba("lecciones: Ciudad y arquitectura (urbana y arquitectura, en una sola, con las verticales rectas y las luces de noche)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-urbana"];
  const texto = unida(l, "Ciudad y arquitectura", ["urbana", "arquitectura", "luces"], "todos", MARCAS);
  [/líneas guía/i, /marco/i, /1\/200/, /f\/5,6/, /f\/8/, /ISO/, /hora dorada/i, /permiso/i, /niños/i, /borr/i, /pellizc/i, /esper/i, /hora azul/i, /compensación/i, /1\/100/, /estelas/i, /filtro UV/i, /brillo/i,
    /Si te sale así/, /empieza por -1/i, /hasta -2/, /400 a 800/, /asesoramiento legal/i, /cambian de un país a otro/i,
    /verticales convergentes/i, /a nivel/i, /aléjate/i, /margen/i, /recortar/i, /simetría/i, /patrones/i, /reflejos/i, /persona o un coche/i, /punto de vista/i, /nublado/i, /trípode/i, /gran angular/i, /0,5x/, /cuadrícula/i,
    /en muchos móviles/i, /Composición/, /Paisaje y viajes/, /Noche y larga exposición/, /El móvil: tocar, luz baja y zoom/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  SIN_CITARSE(texto, "Ciudad y arquitectura");
  assert.ok(!/tilt|descentrable|ISO bajo/i.test(texto), "lo que tiene una sola fuente se queda fuera (objetivo descentrable, ISO bajo)");
  // Los reflejos se nombran una vez (en «Qué buscar en un edificio»), no también en «Compón con lo que hay»
  assert.equal((texto.match(/reflejos/gi) || []).length, 1, "los reflejos salen una sola vez");
  for (const idioma of ["es", "en"]) assert.equal(revisionDe(idioma, "fotografia-urbana"), "2026-12-14", idioma);
});

prueba("lecciones: Retrato y familia (nivel principiante: luz suave, ojos nítidos, fondo, distancia y altura, hablar, y con niños a su altura y sin posar)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-de-retrato"];
  const texto = conPlantilla(l, { titulo: "Retrato y familia", nivel: "empiezo", dibujos: ["retrato", "familia"], sigue: "Luz difícil: contraluz, siluetas y flash" });
  [/ventana/i, /sombra/i, /nublado/i, /hora dorada/i, /sol fuerte/i, /ojo/i, /fondo sencillo/i, /aleja a la persona del fondo/i, /borroso/i, /modo retrato/i, /gran angular/i, /nariz/i,
    /zoom/i, /altura de sus ojos/i, /habla/i, /niños/i, /patata/i, /jugar/i, /detalles/i, /manos/i, /divertido/i, /guarda la cámara/i, /pelo/i, /2x o 3x/, /la luz es la de arriba/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/ráfaga|1\/200|permiso de los padres|hambre|sueño/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera");
  // El dibujo de los niños es de principiante: el niño juega, sin posar, y no pide un tiempo corto (es un ajuste del nivel medio)
  const familia = { es: l.bloques.find((b) => b.id === "familia").alt, en: JSON.parse(readFileSync("data/en/lecciones/fotografia-de-retrato.json", "utf8")).bloques.find((b) => b.id === "familia").alt };
  const textosFamilia = { es: JSON.stringify(cargarDatos().dibujos.familia), en: JSON.stringify(JSON.parse(readFileSync("data/en/dibujos.json", "utf8")).familia) };
  for (const idioma of ["es", "en"]) {
    assert.ok(!/tiempo corto|fast shutter/i.test(familia[idioma] + textosFamilia[idioma]), idioma + ": el dibujo de los niños no pide un tiempo corto");
    assert.match(familia[idioma], idioma === "es" ? /juega/ : /plays|playing/, idioma + ": en el dibujo, el niño juega");
    assert.match(textosFamilia[idioma], idioma === "es" ? /Jugando/ : /Playing/, idioma + ": el dibujo dice que juega");
  }
});

prueba("lecciones: Mascotas, fauna y deporte (mascotas, fauna y aves y deportiva, en una sola, con una lista de tiempos de partida)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-de-mascotas"];
  const texto = unida(l, "Mascotas, fauna y deporte", ["mascotas", "deporte", "fauna"], "todos", MARCAS_SIN_IPHONE);
  [/altura/i, /ojos/i, /nublado/i, /primera y última hora/i, /flash directo/i, /oscuro/i, /juguete/i, /premio/i, /ruido/i, /paciencia/i, /acostumbr/i, /fondo/i, /apertura/i,
    /tiempos de partida/i, /1\/500 s/, /1\/1000 s/, /balón o una moto/i, /Tv o S/, /ISO/, /grano/i, /enfoque continuo/i, /AF-C/, /ráfaga/i, /anticípa/i, /memoria se llena/i, /teleobjetivo/i,
    /distancia/i, /despacio/i, /bruscos/i, /nido/i, /amanecer/i, /atardecer/i, /hora dorada/i, /altura de sus ojos/i, /iPhone/, /pellizc/i, /espera a que se acerque/i,
    /La luz: dura, suave, dorada y azul/, /El móvil: tocar, luz baja y zoom/, /Objetivos, parasol y filtro UV/, /Retrato y familia/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  SIN_CITARSE(texto, "Mascotas, fauna y deporte");
  assert.ok(!/comedero|cebo|alimentar|ISO automático|modo deportes?|estrés|sesiones cortas/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera (comederos, cebos, ISO automático, «modo Deportes», señales de estrés)");
  // Los tiempos de partida van en una sola lista, no repetidos en cada apartado
  assert.equal((texto.match(/1\/1000 s/g) || []).length, 2, "1/1000 s sale solo en la lista de tiempos de partida (animal que vuela y deporte muy rápido)");
  assert.equal(l.bloques.filter((b) => b.tipo === "pruebalo").length, 3, "un «Pruébalo hoy» para la mascota, otro para las aves y otro para el deporte");
  for (const idioma of ["es", "en"]) assert.equal(revisionDe(idioma, "fotografia-de-mascotas"), "2026-12-14", idioma);
});

prueba("lecciones: De cerca: macro y comida (macro y comida, en una sola)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-macro"];
  const texto = unida(l, "De cerca: macro y comida", ["macro", "comida"], "todos", MARCAS);
  [/macro/i, /1:1/, /1:2/, /franja/i, /apertura/i, /enfoque manual/i, /amplía/i, /aleja/i, /trípode/i, /temporizador/i, /insecto/i, /brisa/i, /nublado/i, /distancia mínima de enfoque/i, /filtros de aproximación/i, /tubos de extensión/i,
    /en muchos móviles/i, /modo macro/i, /sombra/i,
    /la natural y suave/i, /ventana/i, /de lado/i, /sombras duras/i, /cartón/i, /desde arriba/i, /pizza/i, /45°/, /hamburguesa/i, /tarta/i, /enseguida/i, /fondo sencillo/i, /apaga el flash/i, /bombillas/i, /balance de blancos/i,
    /El móvil: tocar, luz baja y zoom/, /Enfocar: automático y a mano/, /RAW, color y edición/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  SIN_CITARSE(texto, "De cerca: macro y comida");
  assert.ok(!/tubo|hielo|nevera|frío|f\/22|difracción|zoom digital/i.test(texto.replace(/tubos de extensión/gi, "")), "lo que tiene una sola fuente se queda fuera (enfriar insectos, difracción, zoom digital)");
  assert.ok(!/pide mesa|mesa junto a la ventana|limpia el plato|f\/1,8|1\/100/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera (mesa junto a la ventana, limpiar el plato, cifras de apertura y tiempo)");
  for (const idioma of ["es", "en"]) assert.equal(revisionDe(idioma, "fotografia-macro"), "2026-12-14", idioma);
});

prueba("lecciones: «Tipos de fotografía» reúne las cinco lecciones por tema, al final, y las seis lecciones de origen ya no existen en ningún idioma", () => {
  const { indice, porId } = cargarDatos().lecciones;
  const g = (id) => indice.grupos.find((x) => x.id === id);
  assert.deepEqual(indice.grupos.map((x) => x.titulo).slice(-2), ["Sol, luna y noche", "Tipos de fotografía"]);
  assert.deepEqual(g("tipos").lecciones, ["fotografia-de-paisaje", "fotografia-urbana", "fotografia-de-retrato", "fotografia-de-mascotas", "fotografia-macro"]);
  g("tipos").lecciones.forEach((id) => assert.equal(porId[id].para, "todos", id));
  for (const idioma of ["es", "en"]) {
    const ids = Object.keys(cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId);
    ["fotografia-de-viajes", "fotografia-de-arquitectura", "familia-y-ninos", "fauna-y-aves", "fotografia-deportiva", "fotografia-de-comida"].forEach((id) => assert.ok(!ids.includes(id), idioma + ": " + id + " ya no existe"));
  }
});
