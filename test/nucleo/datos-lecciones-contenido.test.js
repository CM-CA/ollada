// Pruebas de el contenido de cada lección unida (lo que enseña y lo que ya no debe haber). Se ejecutan con: npm test (o npx vitest run). Las ayudas comunes están en ayudas-datos.js.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cargarDeDisco as cargarDatos, carpetaDeIdioma } from "../../scripts/datos-de-disco.mjs";
import { minutosDeLectura, palabrasDeLeccion, PALABRAS_RECOMENDADAS_LECCION } from "../../src/nucleo/validacion/lecciones.js";
import { indiceDeLeccion, siguienteEnRuta } from "../../src/nucleo/lecciones.js";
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
// un solo «Pruébalo hoy», que es lo último, y `sigue`, la lección que va detrás en la ruta (el botón «Siguiente», que desde la tanda 6 sustituye al
// párrafo «Para seguir»); los dibujos sin pie (lo dice el dibujo), pocas citas a otras lecciones dentro del texto y la revisión del día en todos
// los idiomas. Devuelve el texto para buscar en él.
const REESCRITA = "2026-12-17";
// La segunda revisión del día, la de la tanda 7: dibujos nuevos en Mascotas (la mascota y la fauna) y en Macro, que además lleva una foto del autor
const TANDA_7 = "2026-12-17-2";
const REVISION_CURSO = "2026-12-28";
const titulosDeLecciones = () => Object.values(cargarDatos().lecciones.porId).map((x) => x.titulo);
const citasDe = (texto) => titulosDeLecciones().filter((t) => texto.includes("«" + t + "»"));
const conPlantilla = (l, { titulo, nivel, para = "todos", dibujos, marcas = MARCAS, sigue, pies = [], revision = REVISION_CURSO }) => {
  const texto = unida(l, titulo, dibujos, para, marcas);
  assert.equal(l.nivel, nivel, "nivel");
  const tipos = l.bloques.map((b) => b.tipo);
  assert.equal(tipos.filter((t) => t === "idea").length, 1, "una sola idea clave");
  assert.ok(tipos.indexOf("idea") < tipos.indexOf("subtitulo"), "la idea clave va antes del primer apartado");
  assert.equal(tipos.filter((t) => t === "pruebalo").length, 1, "un solo «Pruébalo hoy»");
  assert.equal(tipos.at(-1), "pruebalo", "el «Pruébalo hoy» es lo último");
  if (sigue) {
    const s = siguienteEnRuta(cargarDatos(), l.id, null);
    assert.equal(s && s.titulo, sigue, "detrás, en la ruta, va «" + sigue + "»");
  }
  // Sin pie, salvo los dibujos de `pies`, cuyo pie dice lo que el dibujo no (como la leyenda de «modos»)
  l.bloques.filter((b) => b.tipo === "dibujo").forEach((b) => assert.equal(Object.hasOwn(b, "pie"), pies.includes(b.id), "el dibujo «" + b.id + "» " + (pies.includes(b.id) ? "lleva su pie" : "no lleva un pie que repita lo que dice")));
  assert.ok(citasDe(texto).length <= 3, "como mucho 3 citas a otras lecciones: " + citasDe(texto).join(", "));
  SIN_CITARSE(texto, titulo);
  for (const idioma of ["es", "en"]) assert.equal(revisionDe(idioma, l.id), revision, idioma);
  return texto;
};
const veces = (texto, r) => (texto.match(new RegExp(r.source, r.flags.includes("g") ? r.flags : r.flags + "g")) || []).length;

const revisionDe = (idioma, id) => JSON.parse(readFileSync("data/" + idioma + "/lecciones/" + id + ".json", "utf8")).revision;

const MARCAS_SIN_IPHONE = /\b(Canon|Nikon|Sony|EOS|Samsung|Lightroom)\b/;

const SIN_CITARSE = (texto, titulo) => assert.ok(!texto.includes("«" + titulo + "»"), "no se cita a sí misma");

// Tanda 2 de la ruta (17 dic 2026): el nivel medio, con la plantilla. Modos se parte en «Modos: apertura, tiempo e ISO» (Av y Tv) y «El modo manual»
// (nivel experto), y «RAW, color y edición» en «Editar tus fotos» y «RAW y color» (nivel experto)
prueba("lecciones: Modos: apertura, tiempo e ISO (nivel medio: lo que da y cuesta cada ajuste, el paso de luz, qué elige cada modo, Av y Tv, y el simulador)", () => {
  const l = cargarDatos().lecciones.porId["la-rueda-de-modos"];
  const texto = conPlantilla(l, { titulo: "Modos: apertura, tiempo e ISO", nivel: "defiendo", para: "camara", dibujos: ["exposicion", "modos"], pies: ["modos"], sigue: "Medir la luz y comprobarla" });
  assert.equal(l.bloques.filter((b) => b.tipo === "simulador").length, 1, "un simulador");
  [/apertura/i, /tiempo/i, /ISO/, /fondo/i, /movimiento/i, /grano/i, /cuánta luz recoge el sensor/i, /paso/i, /reduces el tiempo a la mitad/i, /rueda/i, /Auto/, /\bP\b/, /Av/, /Tv/, /\bM\b/, /«El modo manual»/,
    /retrato/i, /paisaje/i, /congela/i, /1\/500 s/, /ISO automático/i, /límite de 3200/i, /a pulso/i, /distancia focal × 1,5 o 1,6/, /movida/i, /Interior/, /compensación/i, /modo Pro/i, /modo retrato/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  // El manual y su ejemplo van a su lección
  assert.ok(!/Venus|f\/5,6|Si sale oscura o clara/.test(texto), "el ejemplo del manual va a «El modo manual»");
});

prueba("lecciones: El modo manual (nivel experto, nueva: cuándo compensa, paso a paso con el indicador, un ejemplo y cómo corregirlo)", () => {
  const l = cargarDatos().lecciones.porId["el-manual-de-verdad"];
  const texto = conPlantilla(l, { titulo: "El modo manual", nivel: "controlo", para: "camara", dibujos: ["medidor"], sigue: "El modo Pro del móvil" });
  [/ISO fijo/i, /la luz no cambia/i, /luna/i, /trípode/i, /reencuadr/i, /indicador/i, /marque 0/i, /histograma/i, /un paso/i, /un ejemplo, no una receta/i, /Venus/,
    /f\/5,6/, /ISO 400/, /1 s/, /2 s/, /ISO a 800/, /f\/4/, /1\/2 s/, /ISO a 200/, /f\/8/, /ISO automático/i, /compensación/i, /modo Pro/i, /duplica el tiempo/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  ["Canon EOS", "600D", "55 mm", "8°"].forEach((t) => assert.ok(!texto.includes(t), "el ejemplo no debe llevar «" + t + "»"));
});

prueba("lecciones: Medir la luz y comprobarla (nivel medio: el tono medio, los modos de medición, la compensación y el histograma)", () => {
  const l = cargarDatos().lecciones.porId["modos-de-medicion"];
  const texto = conPlantilla(l, { titulo: "Medir la luz y comprobarla", nivel: "defiendo", para: "camara", dibujos: ["medicion", "histograma"], sigue: "Enfocar: automático y a mano" });
  [/gris medio|tono medio/i, /nieve/i, /evaluativa/i, /ponderada al centro/i, /puntual/i, /parcial/i, /punto de enfoque/i, /contraluz/i, /bloqueo de exposición/i, /compensación/i, /\+1/, /-1/,
    /vuelve a 0/i, /en M/, /Info/, /Display/, /previsualización procesada/i, /antes de disparar/i, /sombras/i, /luces/i, /izquierda/i, /derecha/i, /quemadas/i, /negra/i, /no hay una forma correcta/i,
    /pantalla/i, /histograma/i, /toca/i, /brillo/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/blinkies|zebra|aviso de altas luces/i.test(texto), "los avisos de altas luces solo tienen una fuente");
});

prueba("lecciones: Enfocar: automático y a mano (nivel medio: cuándo enfoca, dónde mira, cuándo falla y cómo enfocar a mano)", () => {
  const l = cargarDatos().lecciones.porId["modos-de-enfoque"];
  const texto = conPlantilla(l, { titulo: "Enfocar: automático y a mano", nivel: "defiendo", para: "camara", dibujos: ["enfoque", "manual"], sigue: "Objetivos, parasol y filtro UV" });
  [/simple/i, /AF-S/, /One Shot/, /continuo/i, /AF-C/, /AI Servo/, /AF-A/, /a medias/i, /un punto/i, /zona/i, /seguimiento/i, /ojos/i, /AF-ON/, /estrellas/i, /macro/i, /cristal/i,
    /enfoque manual/i, /AF\/MF/, /lupa/i, /aro/i, /más pequeño y nítido/i, /focus peaking/i, /punto verde/i, /toca/i, /luz más lejana/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(veces(texto, /enfoca tú/i) <= 1, "«enfoca tú» se dice una vez");
});

prueba("lecciones: Objetivos, parasol y filtro UV (nivel medio: los milímetros, la perspectiva, zoom o fijo, el sensor, el parasol y el filtro)", () => {
  const l = cargarDatos().lecciones.porId["distancias-focales"];
  const texto = conPlantilla(l, { titulo: "Objetivos, parasol y filtro UV", nivel: "defiendo", dibujos: ["focales", "parasol"], sigue: "Luz difícil: contraluz, siluetas y flash" });
  [/milímetros/i, /gran angular/i, /24 mm/, /50 mm/, /85 mm/, /200 mm/, /perspectiva/i, /dónde te pones/i, /fondo/i, /zoom/i, /fijo/i, /formato completo/i, /factor de recorte/i,
    /parasol/i, /reflejos/i, /filtro UV/i, /arena/i, /luna/i, /focal real/i, /0,5×/, /recortar la imagen del sensor principal/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(veces(texto, /sin (él|filtro)/i) <= 1, "lo de quitar el filtro de noche se dice una vez");
});

prueba("lecciones: Luz difícil: contraluz, siluetas y flash (nivel medio: ver al sujeto o la silueta, y el flash de relleno)", () => {
  const l = cargarDatos().lecciones.porId["contraluz-y-siluetas"];
  const texto = conPlantilla(l, { titulo: "Luz difícil: contraluz, siluetas y flash", nivel: "defiendo", dibujos: ["contraluz", "flash"], sigue: "Editar tus fotos" });
  [/mucho más oscuro/i, /medición/i, /puntual/i, /compensación/i, /\+1/, /reflector/i, /silueta/i, /cielo/i, /forma clara/i, /sol bajo/i, /flash/i, /relleno/i, /techo/i, /velocidad de sincronización/i,
    /museos/i, /cristal/i, /reducir su potencia/i, /toca/i, /baja el brillo/i, /automático/i, /modo noche/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  // El parasol tiene su casa en «Objetivos, parasol y filtro UV», y ya no hay un cajón de sastre
  assert.ok(!/parasol|Dos ajustes/i.test(texto), "el parasol va en Objetivos y no hay «Dos ajustes»");
});

prueba("lecciones: Editar tus fotos (nivel medio, nueva: un orden, cuándo parar, preajustes y un retrato en Snapseed)", () => {
  const l = cargarDatos().lecciones.porId["edicion-basica"];
  const texto = conPlantilla(l, { titulo: "Editar tus fotos", nivel: "defiendo", dibujos: ["edicion"], marcas: MARCAS_SIN_IPHONE, sigue: "La luna" });
  [/copia/i, /RAW/, /recorta/i, /endereza/i, /histograma/i, /luces/i, /sombras/i, /contraste/i, /balance de blancos/i, /saturación/i, /nitidez/i, /halos/i, /naranja/i, /preajuste/i,
    /Snapseed/, /copia JPEG/i, /compatibilidad con RAW/i, /editor compatible/i, /Recortar y girar/, /Ajustar/, /Selectivo/, /Retrato/, /Suavizar piel/, /Aclarar ojos/, /Destacar rostro/, /Revelado RAW/,
    /porcelana/i, /se reconoce/i, /permiso/i, /Un ejemplo: editar un retrato/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  // Nada que caduque: ni la versión de la app ni los valores de un solo tutorial
  assert.ok(!/4\.0|mayo de 2026|15 y 17|en torno a 30|en torno a 35/i.test(texto), "nada que caduque ni valores de un solo tutorial");
});

prueba("lecciones: RAW y color (nivel experto: qué son, qué ganas con cada uno, cuál elegir y el balance de blancos)", () => {
  const l = cargarDatos().lecciones.porId["raw-y-jpeg"];
  const texto = conPlantilla(l, { titulo: "RAW y color", nivel: "controlo", dibujos: ["rawjpeg", "blancos"], sigue: "Horquillado y HDR" });
  [/JPEG/, /RAW/, /sensor/i, /comprim/i, /negativo digital/i, /margen/i, /bandas/i, /ráfagas/i, /RAW\+JPEG/, /totalmente saturadas/i, /balance de blancos/i, /bombilla/i, /sombra/i, /Kelvin/,
    /luces mezcladas/i, /a propósito/i, /vuelve a automático|volver a automático/i, /al editar/i, /sin perder calidad/i, /modo Pro/i, /pesan/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  // La edición tiene su propia lección
  assert.ok(!/Snapseed|Un ejemplo: editar un retrato/.test(texto), "la edición va en «Editar tus fotos»");
});

prueba("lecciones: El modo manual y Editar tus fotos están en su nivel (experto y medio) y existen en todos los idiomas", () => {
  const n = cargarDatos().lecciones.indice.niveles;
  assert.ok(n[2].lecciones.includes("el-manual-de-verdad") && n[1].lecciones.includes("edicion-basica"));
  for (const idioma of ["es", "en"]) {
    const ids = Object.keys(cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId);
    ["el-manual-de-verdad", "edicion-basica"].forEach((id) => assert.ok(ids.includes(id), idioma + ": " + id + " existe"));
  }
});

// Tanda 3 de la ruta (17 dic 2026): el resto del nivel medio. «De cerca: macro y comida» se parte en «Macro» y «Comida»
prueba("lecciones: Ciudad y arquitectura (nivel medio: componer con lo que hay, verticales rectas, la luz de día, las luces de noche y las personas)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-urbana"];
  const texto = conPlantilla(l, { titulo: "Ciudad y arquitectura", nivel: "defiendo", dibujos: ["urbana", "arquitectura", "luces"], sigue: "Mascotas, fauna y deporte" });
  [/líneas guía/i, /marco/i, /1\/200/, /f\/5,6/, /f\/8/, /ISO/, /hora dorada/i, /permiso/i, /niños/i, /borr/i, /móvil vertical/i, /esper/i, /hora azul/i, /compensación/i, /1\/100/, /estelas/i, /filtro UV/i, /brillo/i,
    /Si te sale así/, /empieza por -1/i, /hasta -2/, /400 a 800/, /asesoramiento legal/i, /cambian de un país a otro/i,
    /verticales convergentes/i, /a nivel/i, /aléjate/i, /margen/i, /recortar/i, /simetría/i, /patrones/i, /reflejos/i, /persona o un coche/i, /punto de vista/i, /nublado/i, /trípode/i, /gran angular/i, /0,5×/, /cuadrícula/i,
    /en muchos móviles/i, /«Noche y larga exposición»/, /«Objetivos, parasol y filtro UV»/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/tilt|descentrable|ISO bajo/i.test(texto), "lo que tiene una sola fuente se queda fuera (objetivo descentrable, ISO bajo)");
  assert.equal((texto.match(/reflejos/gi) || []).length, 1, "los reflejos salen una sola vez");
});

prueba("lecciones: Mascotas, fauna y deporte (nivel medio: más rápido que el sujeto, el enfoque que lo sigue, la mascota a su altura y la fauna a distancia)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-de-mascotas"];
  const texto = conPlantilla(l, { titulo: "Mascotas, fauna y deporte", nivel: "defiendo", dibujos: ["deporte", "mascotas", "fauna"], marcas: MARCAS_SIN_IPHONE, sigue: "Macro", revision: TANDA_7 });
  [/altura/i, /ojos/i, /nublado/i, /primera y última hora/i, /flash directo/i, /oscuro/i, /juguete/i, /premio/i, /ruido/i, /paciencia/i, /acostumbr/i, /fondo/i, /apertura/i,
    /tiempos de partida/i, /1\/500 s/, /1\/1000 s/, /balón o una moto/i, /Tv o S/, /ISO/, /grano/i, /enfoque continuo/i, /AF-C/, /ráfaga/i, /anticípa/i, /memoria se llena/i, /teleobjetivo/i,
    /distancia/i, /despacio/i, /bruscos/i, /nido/i, /amanecer/i, /atardecer/i, /hora dorada/i, /altura de sus ojos/i, /iPhone/, /pellizc/i, /espera a que se acerque/i, /«Objetivos, parasol y filtro UV»/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/comedero|cebo|alimentar|ISO automático|modo deportes?|estrés|sesiones cortas/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera (comederos, cebos, ISO automático, «modo Deportes», señales de estrés)");
  assert.equal((texto.match(/1\/1000 s/g) || []).length, 2, "1/1000 s sale solo en la lista de tiempos de partida (animal que vuela y deporte muy rápido)");
});

prueba("lecciones: Macro (nivel medio: qué es, la franja nítida, que no se mueva nada y cómo acercarte sin objetivo macro)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-macro"];
  const texto = conPlantilla(l, { titulo: "Macro", nivel: "defiendo", dibujos: ["macro"], sigue: "Comida" });
  // Una foto del autor, justo detrás de la franja finísima: la flor, de frente, cabe entera en la franja y el fondo se deshace (tanda 7)
  assert.deepEqual(fotosDe(l), ["flor-franja-nitida"], "la foto de la flor");
  const i = l.bloques.findIndex((b) => b.tipo === "foto");
  assert.match(l.bloques[i - 1].texto, /franja finísima/, "la foto va detrás del párrafo de la franja finísima");
  assert.match(l.bloques[i].pie, /sin objetivo macro/i, "el pie dice que se hizo sin objetivo macro");
  [/macro/i, /1:1/, /1:2/, /franja/i, /apertura/i, /enfoque manual/i, /amplía/i, /aleja/i, /trípode/i, /temporizador/i, /insecto/i, /brisa/i, /nublado/i, /distancia mínima de enfoque/i,
    /filtros de aproximación/i, /tubos de extensión/i, /pierde/i, /en muchos móviles/i, /modo macro/i, /lente de clip/i, /sombra/i, /«Enfocar: automático y a mano»/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/tubo|hielo|nevera|frío|f\/22|difracción|zoom digital/i.test(texto.replace(/tubos de extensión/gi, "")), "lo que tiene una sola fuente se queda fuera (enfriar insectos, difracción, zoom digital)");
  assert.ok(!/plato|comida/i.test(texto.replace("«Comida»", "")), "la comida tiene su lección (solo se cita, para seguir)");
});

prueba("lecciones: Comida (nivel medio, nueva: la luz de lado, el ángulo según el plato y rápido y sencillo)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-de-comida"];
  const texto = conPlantilla(l, { titulo: "Comida", nivel: "defiendo", dibujos: ["comida"], sigue: "Filtros ND: cómo controlar la luz" });
  [/la natural y suave/i, /ventana/i, /de lado/i, /sombras duras/i, /cartón/i, /desde arriba/i, /pizza/i, /45°/, /hamburguesa/i, /tarta/i, /enseguida/i, /fondo sencillo/i, /apaga el flash/i,
    /bombilla/i, /balance de blancos/i, /trípode/i, /restaurante/i, /toca/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: Macro, Comida y Filtros ND cierran el nivel medio para todos", () => {
  const { indice, porId } = cargarDatos().lecciones;
  assert.deepEqual(indice.niveles[1].lecciones.slice(-3), ["fotografia-macro", "fotografia-de-comida", "filtros-nd"]);
  ["fotografia-macro", "fotografia-de-comida", "filtros-nd"].forEach((id) => assert.equal(porId[id].para, "todos", id));
  for (const idioma of ["es", "en"]) assert.ok(Object.keys(cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId).includes("fotografia-de-comida"), idioma + ": Comida existe");
});

prueba("lecciones: Atardecer y amanecer (nivel principiante: llegar antes, que el cielo no salga blanco y algo delante; dirección solar en texto)", () => {
  const texto = conPlantilla(cargarDatos().lecciones.porId["atardecer-y-amanecer"], { titulo: "Atardecer y amanecer", nivel: "empiezo", dibujos: ["sol"], sigue: "Retrato y familia" });
  [/Planificar/, /antes/i, /después/i, /franja de luz/i, /compensación/i, /0 EV/, /−1 EV/, /toca una nube/i, /baja la exposición/i, /silueta/i, /primer plano/i, /tercio/i,
    /gran angular/i, /tele/i, /nunca mires al sol/i, /receta/i, /dirección del Sol/i, /270°/, /Mapa → Luna/, /hora azul/i, /apóyalo/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  // La luna tiene su propia lección, y las cifras de cada nivel están en las recetas de Planificar
  assert.ok(!/cráteres|luna llena|400 mm|1\/250 s|1\/300 s|medio grado/i.test(texto), "la luna y las cifras de manual ya no van aquí");
});

prueba("lecciones: La luna (nivel medio, nueva: mapa, hora y medición, ajustes de partida, el tele y el móvil)", () => {
  const texto = conPlantilla(cargarDatos().lecciones.porId["fotografiar-la-luna"], { titulo: "La luna", nivel: "defiendo", dibujos: ["luna"], sigue: "Ciudad y arquitectura" });
  [/cielo oscuro/i, /si el círculo de medición incluye mucho cielo/i, /medición puntual/i, /elige una/i, /manual/i, /ISO 100/, /f\/11/, /1\/125 s/, /f\/8/, /1\/250 s/, /luna llena/i, /histograma/i, /cráteres/i,
    /medio grado/i, /250 mm/, /cuarto creciente/i, /enfoca a mano/i, /lupa/i, /luna creciente fina|luna fina/i, /luz de la Tierra/i, /toca el disco/i, /baja la exposición/i, /modo noche/i, /paisaje/i, /Planificar → Luna/, /Ver mapa de la Luna/, /altura/i, /Mi ubicación/, /Volver al punto/, /día siguiente/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

// Tanda 4 de la ruta (17 dic 2026): el nivel experto, primera parte. «Noche y larga exposición» se parte en Noche (el tiempo largo, de noche y de día)
// y «Estrellas» (`astrofotografia`, que vuelve como lección propia)
prueba("lecciones: Noche y larga exposición (nivel experto: lo que se mueve se difumina, lo imprescindible, la prueba rápida y la final, los filtros ND de día y los fallos; las estrellas, a su lección)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-nocturna"];
  const texto = conPlantilla(l, { titulo: "Noche y larga exposición", nivel: "controlo", dibujos: ["largaexp", "nocturna"], sigue: "Estrellas" });
  [/sedoso/i, /estelas/i, /desaparecer/i, /nítido/i, /trípode/i, /temblor/i, /disparador remoto/i, /temporizador/i, /ISO lo más bajo posible/i, /f\/8/, /f\/11/, /luces fuertes se convierten en estrellas/i,
    /modo manual/i, /Bulb/, /30 segundos/i,
    /ISO alto/, /grano/i, /encuadre/i, /duplicarse/i, /autoenfoque/i, /a mano/i, /lupa/i, /luz lejana/i, /pasa a manual/i,
    /filtro ND/i, /pasos/i, /1\/8 s/, /8 s/, /Herramientas → Filtros ND/, /ND64/, /seis pasos/i, /1\/4 s a ISO 1600/, /4 s a ISO 100/,
    /movida/i, /quemada/i, /no bajaste el ISO/i, /brillo/i, /histograma/i, /izquierda/i,
    /en muchos móviles/i, /modo noche/i, /«Enfocar: automático y a mano»/, /«El móvil: tocar, luz baja y zoom»/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/Vía Láctea|luna nueva|f\/2,8|rayitas|luz roja|modo astro|estrella más brillante/i.test(texto), "las estrellas tienen su lección (solo se citan, para seguir)");
  assert.ok(!/batería|vista nocturna|regla de los|NPF|difracción|polarizador/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera (batería, vista nocturna, difracción)");
  assert.equal(veces(texto, /histograma/i), 1, "el histograma sale una sola vez");
});

prueba("lecciones: Estrellas (nivel experto, nueva: un cielo oscuro, la cámara quieta y enfocada en una estrella, los ajustes y qué hacer si sale mal; con el móvil)", () => {
  const l = cargarDatos().lecciones.porId["astrofotografia"];
  const texto = conPlantilla(l, { titulo: "Estrellas", nivel: "controlo", dibujos: ["astro"], sigue: "Hiperfocal y apilado de enfoque" });
  [/cielo oscuro/i, /lejos de las luces/i, /despejada/i, /pronóstico/i, /luna nueva/i, /Planificar → Luna/, /fracción iluminada/i, /Vía Láctea/, /luz roja/i,
    /trípode/i, /disparador remoto/i, /temporizador/i, /autoenfoque/i, /enfoque manual/i, /estrella más brillante/i, /planeta/i, /lupa/i, /más pequeño/i, /sin tocar el aro/i,
    /gran angular/i, /f\/3,5/, /1600/, /3200/, /6400/, /Herramientas → Estrellas/, /10,42 s/, /rayitas/i, /focal real/i, /RAW/, /balance de blancos/i,
    /al ampliar/i, /acorta el tiempo/i, /hinchadas/i, /compara el ruido/i,
    /en muchos móviles/i, /modo noche/i, /modo astro/i, /apoya el móvil/i, /revisa el enfoque/i, /«RAW y color»/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/regla de los|NPF|dos segundos|se adapta|adaptación|hiperfocal|microfibra|batería|momento del año/i.test(texto), "lo que tiene una sola fuente o no coincide se queda fuera (regla de los 500, temporizador de 2 s, adaptación de la vista, hiperfocal)");
  assert.ok(!/filtro ND|Bulb|sedoso/i.test(texto), "la larga exposición tiene su lección");
});

prueba("lecciones: Noche y Estrellas van por separado y seguidas en el nivel experto, las dos para todos, y Estrellas existe en todos los idiomas", () => {
  const { indice, porId } = cargarDatos().lecciones;
  const experto = indice.niveles[2].lecciones;
  assert.equal(experto.indexOf("astrofotografia"), experto.indexOf("fotografia-nocturna") + 1);
  ["fotografia-nocturna", "astrofotografia"].forEach((id) => assert.equal(porId[id].para, "todos", id));
  for (const idioma of ["es", "en"]) {
    const ids = Object.keys(cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId);
    assert.ok(ids.includes("astrofotografia"), idioma + ": Estrellas existe");
    assert.ok(!ids.includes("larga-exposicion-y-filtros"), idioma + ": la larga exposición sigue dentro de Noche");
  }
});

// Tanda 5 de la ruta (17 dic 2026): el nivel experto, segunda parte. Cuatro lecciones nuevas sobre la mirada, con fotos del autor en vez de dibujos
const fotosDe = (l) => l.bloques.filter((b) => b.tipo === "foto").map((b) => b.id);
prueba("lecciones: El encuadre: distancia, altura y formato (nivel experto, nueva: moverse antes que el zoom, la altura de la cámara y horizontal o vertical)", () => {
  const l = cargarDatos().lecciones.porId["distancia-altura-y-formato"];
  const texto = conPlantilla(l, { titulo: "El encuadre: distancia, altura y formato", nivel: "controlo", dibujos: [], sigue: "Composición avanzada: capas, espacio, color y formas" });
  assert.deepEqual(fotosDe(l), ["gaviota-horizontal", "gaviota-vertical"]);
  assert.equal(l.bloques[0].tipo, "foto", "empieza por su foto");
  [/distancia/i, /altura/i, /horizontal/i, /vertical/i, /zoom/i, /recorta/i, /te mueves/i, /tapa/i, /fondo/i, /llenar el encuadre/i, /con los pies/i, /tele/i, /gran angular/i,
    /altura de tus ojos/i, /desde abajo/i, /más grande/i, /cielo/i, /desde arriba/i, /más pequeño/i, /suelo/i, /cascada/i, /redes/i, /haz las dos/i, /girar la cámara/i, /recortar después/i,
    /pellizcar/i, /da unos pasos/i, /«Objetivos, parasol y filtro UV»/, /«El móvil: tocar, luz baja y zoom»/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/holandés|inclinad|regla de los tercios|perspectiva forzada/i.test(texto), "lo que no está en las fuentes o tiene su casa en otra lección se queda fuera");
});

prueba("lecciones: Composición avanzada: capas, espacio, color y formas (nivel experto, nueva)", () => {
  const l = cargarDatos().lecciones.porId["composicion-avanzada"];
  const texto = conPlantilla(l, { titulo: "Composición avanzada: capas, espacio, color y formas", nivel: "controlo", dibujos: [], sigue: "La luz como herramienta: dirección y sombras", revision: REESCRITA });
  assert.deepEqual(fotosDe(l), ["ria-capas", "isla-espacio"]);
  assert.equal(l.bloques[0].tipo, "foto", "empieza por su foto");
  [/primer plano/i, /plano medio/i, /fondo/i, /profundidad/i, /no todas necesitan/i, /bruma/i, /más clara cuanto más lejos/i, /espacio negativo/i, /calma/i, /soledad/i,
    /hacia donde mira/i, /tensa/i, /opuestos/i, /azul y el naranja/i, /contraste/i, /vecinos/i, /armonía/i, /acento/i, /poca cantidad/i, /patrón/i, /rompe/i, /siluetas/i, /al instante/i, /cuadrícula/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/proporción áurea|espiral|60\/30\/10|tríada|triádic|regla de los tercios/i.test(texto), "lo que tiene una sola fuente o su casa en «Composición» se queda fuera");
});

prueba("lecciones: La luz como herramienta: dirección y sombras (nivel experto, nueva: de frente, de lado y a contraluz, y las sombras que componen)", () => {
  const l = cargarDatos().lecciones.porId["la-luz-como-herramienta"];
  const texto = conPlantilla(l, { titulo: "La luz como herramienta: dirección y sombras", nivel: "controlo", dibujos: [], sigue: "Tu mirada: series y estilo propio", revision: REESCRITA });
  assert.deepEqual(fotosDe(l), ["muralla-luz-lateral", "mirador-contraluz"]);
  assert.equal(l.bloques[0].tipo, "foto", "empieza por su foto");
  [/de frente/i, /plana/i, /relieve/i, /de lado/i, /volumen/i, /textura/i, /piedra/i, /corteza/i, /contraluz/i, /silueta/i, /vienen hacia ti/i, /rodea al sujeto/i, /sol bajo/i,
    /sombras se alargan/i, /mediodía/i, /cortas y duras/i, /cielo cubierto/i, /suave/i, /guiar la mirada/i, /ser el sujeto/i, /día de sol/i, /aclarar lo oscuro/i, /baja la exposición/i,
    /sol a la espalda/i, /parasol/i, /toca la parte clara/i, /baja el brillo/i, /«Luz difícil: contraluz, siluetas y flash»/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/esconde el sol|tapa el sol|tápalo|reflector|flash de relleno|cenital|bordes de luz/i.test(texto), "lo que tiene una sola fuente o no está en ellas se queda fuera (esconder el sol tras el sujeto, la luz de borde)");
});

prueba("lecciones: Tu mirada: series y estilo propio (nivel experto, nueva: qué es una serie, cómo hacerla y el estilo; la última de la ruta)", () => {
  const l = cargarDatos().lecciones.porId["tu-mirada"];
  const texto = conPlantilla(l, { titulo: "Tu mirada: series y estilo propio", nivel: "controlo", dibujos: [], marcas: /\b(Canon|Nikon|Sony|EOS|iPhone|Samsung|Lightroom|Photoshop|Instagram|VSCO|TikTok)\b/, revision: REESCRITA });
  assert.deepEqual(fotosDe(l), ["ria-serie"]);
  assert.equal(l.bloques[0].tipo, "foto", "empieza por su foto");
  assert.equal(siguienteEnRuta(cargarDatos(), "tu-mirada", null), null, "es la última de la ruta: no lleva «Siguiente»");
  [/serie/i, /tema/i, /juntas/i, /la misma luz/i, /gama de color/i, /encuadrar/i, /plano general/i, /detalle/i, /volver/i, /reglas/i, /blanco y negro/i, /preajuste/i, /misma familia/i,
    /pocas y buenas/i, /el orden también cuenta/i, /estilo/i, /decisiones repetidas/i, /mejores fotos/i, /en común/i, /otros fotógrafos/i, /un efecto no es un estilo/i, /álbum/i, /cinco fotos/i,
    /«Editar tus fotos»/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: las cuatro de PRO cierran el nivel experto, en el orden de la ruta, para todos y en todos los idiomas", () => {
  const { indice, porId } = cargarDatos().lecciones;
  const pro = ["distancia-altura-y-formato", "composicion-avanzada", "la-luz-como-herramienta", "tu-mirada"];
  assert.deepEqual(indice.niveles[2].lecciones.slice(-4), pro);
  pro.forEach((id) => assert.equal(porId[id].para, "todos", id));
  for (const idioma of ["es", "en"]) {
    const ids = Object.keys(cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId);
    pro.forEach((id) => assert.ok(ids.includes(id), idioma + ": " + id + " existe"));
  }
});

// Tanda 9 (18 dic 2026): tres lecciones nuevas de nivel experto, antes de Noche. El texto es el de la propuesta que aprobó el autor (la versión 2)
prueba("lecciones: El modo Pro del móvil (nivel experto, solo móvil: qué eliges, la apertura fija, estelas paso a paso, si sale mal, cuándo no y sin modo Pro)", () => {
  const l = cargarDatos().lecciones.porId["modo-pro-del-movil"];
  const texto = conPlantilla(l, { titulo: "El modo Pro del móvil", nivel: "controlo", para: "movil", dibujos: ["modopro"], marcas: MARCAS_SIN_IPHONE, sigue: "RAW y color" });
  [/modo Pro/, /Manual/, /barra/i, /30 segundos/, /grano/i, /kelvin/i, /más fría/i, /más cálida/i, /compensación/i, /RAW/, /suele ser fija/i, /la mitad/i, /el doble/i, /quema/i,
    /trípode con pinza/i, /temporizador/i, /ISO al mínimo/i, /50 o 100/, /4 s/, /farolas/i, /estelas/i, /Movida entera/i, /filtro ND/, /de pinza/i, /grano/i, /enfoque/i, /modo noche/i,
    /«El móvil: tocar, luz baja y zoom»/, /iPhone/, /app de cámara manual/i, /Live Photo/, /Larga exposición/, /tres segundos/i, /1 s/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: Horquillado y HDR (nivel experto: cuándo hace falta y el histograma, cómo se hace con la cámara, el modo HDR, fallos y el móvil)", () => {
  const l = cargarDatos().lecciones.porId["horquillado-y-hdr"];
  const texto = conPlantilla(l, { titulo: "Horquillado y HDR", nivel: "controlo", dibujos: ["hdr"], sigue: "El polarizador" });
  [/margen de luces/i, /blanco o negro/i, /ventana al sol/i, /histograma/i, /zonas importantes/i, /conservar detalle/i, /RAW/, /demasiado ruido/i, /levantar las sombras/i, /varias exposiciones/i,
    /trípode/i, /Av/, /f\/8/, /ISO 100/, /AEB/, /−2, 0 y \+2/, /disparador a 2 segundos/i, /editor/i, /modo HDR/, /JPEG/, /Fantasmas/, /escenas quietas/i, /Halos/,
    /lo que viste/i, /no encajan/i, /combinan varias exposiciones/i, /automáticamente/i, /personas en movimiento/i, /dobles contornos/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: El polarizador (nivel experto: qué hace, dónde ponerse respecto al sol, cómo se usa, cuándo quitarlo y el móvil)", () => {
  const l = cargarDatos().lecciones.porId["polarizador"];
  const texto = conPlantilla(l, { titulo: "El polarizador", nivel: "controlo", dibujos: ["polarizador", "angulosol"], sigue: "Noche y larga exposición" });
  [/una dirección/i, /se enrosca/i, /reflejos/i, /escaparate/i, /cielo azul se oscurece/i, /nubes resaltan/i, /color gana fuerza/i, /no se puede quitar después/i, /90°/i,
    /dirección del sol/i, /superficie/i, /cuarto de vuelta/i, /circular/i, /enfoque y la medición/i, /⌀/, /58 mm/, /No te pases/i, /de 1 a 2 pasos/i, /movida/i, /espejo/i, /poca luz/i, /gran angular/i,
    /banda más oscura/i, /esquinas/i, /filtro UV/, /de pinza/i, /gafas de sol polarizadas/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: las tres de la tanda 9 van en Experto antes de Noche, en su orden, y existen en todos los idiomas", () => {
  const { indice, porId } = cargarDatos().lecciones;
  const nuevas = ["modo-pro-del-movil", "horquillado-y-hdr", "polarizador"];
  assert.deepEqual(indice.niveles[2].lecciones.slice(0, 6), ["el-manual-de-verdad", "modo-pro-del-movil", "raw-y-jpeg", "horquillado-y-hdr", "polarizador", "fotografia-nocturna"]);
  assert.deepEqual(nuevas.map((id) => porId[id].para), ["movil", "todos", "todos"]);
  for (const idioma of ["es", "en"]) {
    const c = cargarDatos(carpetaDeIdioma(idioma));
    nuevas.forEach((id) => assert.ok(c.lecciones.porId[id], idioma + ": " + id + " existe"));
    assert.deepEqual(c.lecciones.indice.niveles[2].lecciones, indice.niveles[2].lecciones, idioma + ": el mismo orden");
  }
});

// Tanda 10 (18 dic 2026): dos lecciones nuevas de nivel experto, solo de cámara, detrás de Estrellas. El texto es el de la propuesta que aprobó el autor
prueba("lecciones: Hiperfocal y apilado de enfoque (nivel experto, solo cámara: qué es la hiperfocal, cómo se enfoca, el atajo, el apilado, si sale mal y el móvil)", () => {
  const l = cargarDatos().lecciones.porId["hiperfocal-y-apilado"];
  const texto = conPlantilla(l, { titulo: "Hiperfocal y apilado de enfoque", nivel: "controlo", para: "camara", dibujos: ["hiperfocal", "apilado"], sigue: "Flash fuera de la cámara" });
  [/profundidad de campo/i, /al infinito/i, /la mitad de esa distancia/i, /APS-C/, /18 mm y f\/8/, /2,18 m/, /1,09 m/, /2,04 m/, /1,02 m/, /se aleja/i, /Av/, /f\/11/, /nitidez aceptable/i, /difracción/i,
    /calculadora/i, /Herramientas → Hiperfocal/, /autoenfoque/i, /enfoque manual/i, /amplía/i, /al doble/i, /cierra un poco/i, /pocos centímetros/i, /apilado de enfoque/i, /macro/i,
    /trípode/i, /disparador a 2 segundos/i, /modo M/, /pise/i, /dos o tres fotos/i, /focus stacking/, /horquillado de enfoque/i, /foto pequeña/i, /algo más allá/i,
    /Vuelve a f\/8/, /dobles/i, /viento/i, /sensor tan pequeño/i, /modo macro/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/un tercio|círculo de confusión/i.test(texto), "lo que se queda fuera: el tercio de la escena, poco preciso, y el círculo de confusión");
});

prueba("lecciones: Flash fuera de la cámara (nivel experto, solo cámara: por qué sacarlo, qué necesitas, cómo dispararlo, dónde ponerlo, los dos mandos y si sale mal)", () => {
  const l = cargarDatos().lecciones.porId["flash-fuera-de-la-camara"];
  const texto = conPlantilla(l, { titulo: "Flash fuera de la cámara", nivel: "controlo", para: "camara", dibujos: ["flashfuera", "dosmandos"], sigue: "El encuadre: distancia, altura y formato" });
  [/de frente/i, /plana/i, /a un lado/i, /algo más alto/i, /dibujan su forma/i, /modo manual/i, /1\/1/, /1\/2, 1\/4, 1\/8/, /la mitad de luz/i, /pie de luz/i,
    /Por radio/, /zapata/i, /No hace falta que se vean/i, /inalámbrico/, /maestro/, /más básicas/i, /a pleno sol/i, /Por cable/, /45°/, /paraguas/i, /softbox/i,
    /«La luz: dura, suave, dorada y azul»/, /cartón blanco/i, /dos luces/i, /tan corto/i, /más rápido, más oscuro/i, /la cuarta parte/i, /dos pasos menos/i,
    /apertura y el ISO/i, /1\/200 s/, /«Luz difícil: contraluz, siluetas y flash»/, /oscurecer el cielo/i, /HSS/, /ISO a 100 o 200/, /1\/16/, /quemado/i,
    /banda oscura/i, /mismo canal/i, /destello de prueba/i, /S2/, /Media cara negra/i, /lámpara/i, /manzana/i, /al doble de distancia/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/TTL|cortinilla|geles/i.test(texto), "lo que se queda fuera: el TTL a fondo, la cortinilla trasera y los geles");
});

prueba("lecciones: las dos de la tanda 10 van en Experto detrás de Estrellas, en su orden, solo para cámara, y existen en todos los idiomas", () => {
  const { indice, porId } = cargarDatos().lecciones;
  const nuevas = ["hiperfocal-y-apilado", "flash-fuera-de-la-camara"];
  const experto = indice.niveles[2].lecciones;
  assert.deepEqual(experto.slice(experto.indexOf("astrofotografia"), experto.indexOf("astrofotografia") + 4), ["astrofotografia", ...nuevas, "distancia-altura-y-formato"]);
  assert.deepEqual(nuevas.map((id) => porId[id].para), ["camara", "camara"]);
  for (const idioma of ["es", "en"]) {
    const c = cargarDatos(carpetaDeIdioma(idioma));
    nuevas.forEach((id) => assert.ok(c.lecciones.porId[id], idioma + ": " + id + " existe"));
    assert.deepEqual(c.lecciones.indice.niveles[2].lecciones, experto, idioma + ": el mismo orden");
  }
});

prueba("lecciones: El móvil: tocar, luz baja y zoom (nivel principiante: tres partes claras, una idea y una práctica; la luna, a su lección)", () => {
  const l = cargarDatos().lecciones.porId["toca-para-enfocar-y-exponer"];
  const texto = conPlantilla(l, { titulo: "El móvil: tocar, luz baja y zoom", nivel: "empiezo", para: "movil", dibujos: ["toca", "noche", "zoom"], marcas: /\b(Canon|EOS|Lightroom)\b/, sigue: "Atardecer y amanecer" });
  [/toca/i, /brillo/i, /bloque/i, /según tu móvil/i, /modo noche/i, /quiet/i, /apoy/i, /temporizador/i, /flash/i, /0,5×/, /zoom digital/i, /recorta/i, /dos dedos/i, /«La luna»/].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/cada uno cambia de lente|usan otra lente/i.test(texto), "el botón de zoom no garantiza un cambio de lente");
});

prueba("lecciones: Composición (nivel principiante: el sujeto, los tercios, acercarse y mirar los bordes, las líneas y cuándo saltarse la regla)", () => {
  const l = cargarDatos().lecciones.porId["lo-basico-de-la-composicion"];
  const texto = conPlantilla(l, { titulo: "Composición", nivel: "empiezo", dibujos: ["composicion", "encuadre", "fuga"], sigue: "La luz: dura, suave, dorada y azul" });
  [/sujeto/i, /tercios/i, /cuadrícula/i, /horizonte/i, /cruce/i, /espacio libre/i, /fondo sencillo/i, /acércate/i, /bordes/i, /articulaciones/i, /vertical/i,
    /líneas guía/i, /punto de fuga/i, /marco natural/i, /baja la cámara/i, /simétric/i, /a propósito/i, /0,5×/
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(veces(texto, /activa la cuadrícula/i) <= 1, "lo de activar la cuadrícula se dice una vez");
});

prueba("lecciones: La luz: dura, suave, dorada y azul (nivel principiante: cómo es la luz, cómo suavizarla, cuándo usar cada una y las dos horas del día)", () => {
  const l = cargarDatos().lecciones.porId["luz-dura-y-luz-suave"];
  const texto = conPlantilla(l, { titulo: "La luz: dura, suave, dorada y azul", nivel: "empiezo", dibujos: ["luzdura", "horas"], sigue: "El móvil: tocar, luz baja y zoom" });
  [/sombra/i, /tamaño/i, /mediodía/i, /nublado/i, /ventana/i, /cortina/i, /pared blanca/i, /retrato/i, /blanco y negro/i, /piel/i, /flash/i,
    /hora dorada/i, /hora azul/i, /Planificar → Amanecer/, /comienzo de la hora dorada/i, /final de la hora azul/i, /balance de blancos/i, /apoya/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
});

prueba("lecciones: el nivel principiante empieza por Composición y La luz, para todos, y lleva El móvil, la única para móvil de su nivel", () => {
  const { indice, porId } = cargarDatos().lecciones;
  const principiante = indice.niveles[0].lecciones;
  assert.deepEqual(principiante.slice(0, 3), ["lo-basico-de-la-composicion", "luz-dura-y-luz-suave", "toca-para-enfocar-y-exponer"]);
  ["lo-basico-de-la-composicion", "luz-dura-y-luz-suave"].forEach((id) => assert.equal(porId[id].para, "todos", id));
  assert.equal(porId["toca-para-enfocar-y-exponer"].para, "movil");
});

prueba("lecciones: Paisaje y viajes (nivel principiante: tres planos, el horizonte en un tercio, todo nítido, madrugar, otro punto de vista y respeto)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-de-paisaje"];
  const texto = conPlantilla(l, { titulo: "Paisaje y viajes", nivel: "empiezo", dibujos: ["paisaje", "viajes"], sigue: "Modos: apertura, tiempo e ISO" });
  [/primer plano/i, /plano medio/i, /fondo/i, /tercio/i, /cuadrícula/i, /modo paisaje/i, /f\/11/, /apoya/i, /mediodía/i, /hora dorada/i, /menos gente/i, /punto de vista/i,
    /detalle/i, /una persona/i, /tamaño/i, /pregunta antes/i, /saludar/i, /costumbres/i, /0,5x/, /pellizc/i
  ].forEach((r) => assert.ok(r.test(texto), "no menciona " + r));
  assert.ok(!/vendedor|dron|serie de fotos|propina|textura/i.test(texto), "lo que tiene una sola fuente se queda fuera (comprar a quien fotografías, drones, series de fotos, texturas)");
});

prueba("lecciones: Retrato y familia (nivel principiante: luz suave, ojos nítidos, fondo, distancia y altura, hablar, y con niños a su altura y sin posar)", () => {
  const l = cargarDatos().lecciones.porId["fotografia-de-retrato"];
  const texto = conPlantilla(l, { titulo: "Retrato y familia", nivel: "empiezo", dibujos: ["retrato", "familia"], sigue: "Paisaje y viajes" });
  [/ventana/i, /sombra/i, /nublado/i, /hora dorada/i, /sol fuerte/i, /ojo/i, /fondo sencillo/i, /aleja a la persona del fondo/i, /borroso/i, /modo retrato/i, /gran angular/i, /nariz/i,
    /zoom/i, /altura de sus ojos/i, /habla/i, /niños/i, /patata/i, /jugar/i, /detalles/i, /manos/i, /divertido/i, /guarda la cámara/i, /pelo/i, /2×/, /la luz es la de arriba/i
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

prueba("lecciones: ninguna lleva ya «Para seguir» (ni «Related» en inglés): lo sustituye «Siguiente»; y las lecciones de origen que se unieron el 14 dic ya no existen", () => {
  for (const idioma of ["es", "en"]) {
    const { porId } = cargarDatos(carpetaDeIdioma(idioma)).lecciones;
    Object.values(porId).forEach((l) => {
      assert.equal(l.bloques.at(-1).tipo, "pruebalo", idioma + "/" + l.id + ": el «Pruébalo hoy» es lo último");
      assert.ok(!l.bloques.some((b) => b.tipo === "parrafo" && /^(Para seguir|Related):/.test(b.texto)), idioma + "/" + l.id + ": sin «Para seguir»");
    });
    const ids = Object.keys(porId);
    ["fotografia-de-viajes", "fotografia-de-arquitectura", "familia-y-ninos", "fauna-y-aves", "fotografia-deportiva"].forEach((id) => assert.ok(!ids.includes(id), idioma + ": " + id + " ya no existe"));
  }
});
