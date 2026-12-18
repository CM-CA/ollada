// Pruebas del perfil de equipo y de las recetas. Se ejecutan con: npm test (o npx vitest run).
// Mismas comprobaciones que test/perfil-recetas.test.cjs, pero sobre la lógica nueva (src/).
import assert from "node:assert/strict";
import { it } from "vitest";
import { cargarDeDisco as cargarDatos, carpetaDeIdioma, IDIOMAS_DE_DATOS } from "../../scripts/datos-de-disco.mjs";
import * as Perfil from "../../src/nucleo/perfil.js";
import * as Recetas from "../../src/nucleo/recetas.js";

const prueba = it;
const cfg = cargarDatos();
const def = cfg.perfil;
const almacenFalso = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, m }; };
const camara = (extra) => {
  let p = Perfil.nuevo(def);
  p = Perfil.responder(def, p, "equipo", "camara");
  Object.keys(extra || {}).forEach((k) => { p = Perfil.responder(def, p, k, extra[k]); });
  return p;
};
const receta = (genero, perfil, tripodeHoy, semaforo, objetivoHoy) => Recetas.construir(cfg, genero, Perfil.efectivo(perfil, tripodeHoy, objetivoHoy), semaforo);

/* ---------- Perfil ---------- */

prueba("perfil nuevo: valores por defecto y sin configurar", () => {
  const p = Perfil.nuevo(def);
  assert.equal(p.equipo, "movil");
  assert.equal(p.nivel, "empiezo");
  assert.equal(Perfil.estaConfigurado(p), false);
});

prueba("preguntas: con móvil no se pregunta marca ni objetivos; con cámara sí", () => {
  const ids = (p) => Perfil.preguntasVisibles(def, p).map((q) => q.id);
  assert.deepEqual(ids(Perfil.nuevo(def)), ["equipo", "tripode", "nivel"]);
  assert.deepEqual(ids(camara()), ["equipo", "marca", "objetivos", "tripode", "nivel"]);
});

prueba("cambiar de cámara a móvil borra marca y objetivos", () => {
  let p = camara({ marca: "nikon", objetivos: ["tele"] });
  p = Perfil.responder(def, p, "equipo", "movil");
  assert.equal(p.marca, "desconocida");
  assert.deepEqual(p.objetivos, []);
  assert.ok(!p.respondidas.includes("marca"));
});

prueba("normalizar: ignora valores inválidos y mantiene los buenos", () => {
  const p = Perfil.normalizar(def, { equipo: "camara", marca: "pentax", objetivos: ["tele", "raro"], tripode: "aveces", nivel: 7, respondidas: ["equipo", "zzz"] });
  assert.equal(p.equipo, "camara");
  assert.equal(p.marca, "desconocida");
  assert.deepEqual(p.objetivos, ["tele"]);
  assert.equal(p.tripode, "aveces");
  assert.equal(p.nivel, "empiezo");
  assert.deepEqual(p.respondidas, ["equipo"]);
});

prueba("guardar y cargar: ida y vuelta; si falla el almacén o está roto, perfil nuevo", () => {
  const a = almacenFalso();
  const p = camara({ marca: "sony", nivel: "controlo" });
  assert.equal(Perfil.guardar(p, a), true);
  assert.deepEqual(Perfil.cargar(def, a), p);
  a.m[Perfil.CLAVE] = "{roto";
  assert.deepEqual(Perfil.cargar(def, a), Perfil.nuevo(def));
  assert.equal(Perfil.guardar(p, { setItem() { throw new Error("bloqueado"); } }), false);
  assert.deepEqual(Perfil.cargar(def, { getItem() { throw new Error("bloqueado"); } }), Perfil.nuevo(def));
});

prueba("trípode «a veces» depende del interruptor de hoy", () => {
  const p = camara({ tripode: "aveces" });
  assert.equal(Perfil.efectivo(p, "si").tripode, "si");
  assert.equal(Perfil.efectivo(p, "no").tripode, "no");
  assert.equal(Perfil.efectivo(p, undefined).tripode, "no");
  assert.equal(Perfil.efectivo(camara({ tripode: "si" }), "no").tripode, "si");
});

prueba("objetivo: con un solo tipo de objetivo se sabe cuál es; con dos manda el que se lleva hoy", () => {
  const lente = (objetivos, hoy) => Perfil.efectivo(camara({ objetivos }), "no", hoy).lente;
  assert.equal(lente(["tele"]), "tele");
  assert.equal(lente(["kit"]), "angular");
  assert.equal(lente(["angular"]), "angular");
  assert.equal(lente(["kit", "angular"]), "angular");
  assert.equal(lente([]), "angular", "sin responder: gran angular, que vale para casi todo");
  assert.equal(lente(["otro"]), "angular");
  assert.equal(lente(["tele", "otro"]), "tele");
  assert.equal(lente(["kit", "tele"], "tele"), "tele");
  assert.equal(lente(["kit", "tele"], "angular"), "angular");
  assert.equal(lente(["kit", "tele"], undefined), "angular", "sin elegir, gran angular");
  assert.equal(lente(["tele"], "angular"), "tele", "con un solo tipo, lo de hoy no cuenta");
  assert.equal(Perfil.efectivo(Perfil.nuevo(def), "no", "tele").lente, undefined, "el móvil no tiene objetivos");
});

prueba("objetivo: solo se pregunta cuál lleva hoy quien tiene teleobjetivo y otro objetivo más", () => {
  const varios = (objetivos) => Perfil.variosObjetivos(camara({ objetivos }));
  assert.equal(varios(["kit", "tele"]), true);
  assert.equal(varios(["tele", "angular"]), true);
  assert.equal(varios(["tele"]), false);
  assert.equal(varios(["kit", "angular"]), false);
  assert.equal(varios(["tele", "otro"]), false, "«otro» no cuenta como ancho ni como tele");
  assert.equal(varios([]), false);
  assert.equal(Perfil.variosObjetivos(Perfil.nuevo(def)), false, "el móvil no tiene objetivos");
});

prueba("existe(): falso hasta que se guarda; resumen con los textos elegidos", () => {
  const a = almacenFalso();
  assert.equal(Perfil.existe(a), false);
  Perfil.guardar(Perfil.nuevo(def), a);
  assert.equal(Perfil.existe(a), true);
  assert.equal(Perfil.resumen(def, Perfil.nuevo(def)), "", "sin responder no hay resumen");
  const p = camara({ marca: "canon", objetivos: ["kit", "tele"], tripode: "aveces", nivel: "defiendo" });
  assert.equal(Perfil.resumen(def, p), "Con una cámara · Canon · El de kit (18-55 o parecido), Un teleobjetivo (200 mm o más) · A veces · Nivel medio");
  assert.equal(Perfil.existe({ getItem() { throw new Error("x"); } }), false);
});

prueba("niveles: Principiante, Medio y Experto (los ids no cambian: los perfiles guardados siguen valiendo)", () => {
  const q = def.preguntas.find((x) => x.id === "nivel");
  assert.deepEqual(q.opciones.map((o) => [o.id, o.texto]), [["empiezo", "Principiante"], ["defiendo", "Medio"], ["controlo", "Experto"]]);
  // en la línea de «Mi equipo» el nivel lleva la palabra «Nivel», para que se entienda fuera de la pregunta
  assert.equal(Perfil.resumen(def, camara({ nivel: "controlo" })), "Con una cámara · Nivel experto");
  assert.equal(Perfil.resumen(def, camara({ nivel: "empiezo" })), "Con una cámara · Nivel principiante");
});

/* ---------- Recetas ---------- */

prueba("sin configurar (móvil por defecto): receta de móvil con textos de «Principiante»", () => {
  const r = receta("atardecer", Perfil.nuevo(def));
  assert.equal(r.id, "movil");
  assert.match(r.pasos[0].texto, /^Toca en la pantalla/);
  assert.equal(r.avisos.length, 2, "móvil: sin aviso de formato RAW/JPEG");
});

prueba("atardecer con cámara: con trípode f/11 e ISO 100; sin trípode f/8 e ISO automático", () => {
  const con = receta("atardecer", camara({ tripode: "si", nivel: "controlo" }));
  const sin = receta("atardecer", camara({ tripode: "no", nivel: "controlo" }));
  assert.equal(con.id, "camara-angular-tripode");
  assert.ok(con.pasos.some((p) => p.texto === "f/11") && con.pasos.some((p) => p.texto === "ISO 100"));
  assert.equal(sin.id, "camara-angular-sin-tripode");
  assert.ok(sin.pasos.some((p) => p.texto === "f/8") && sin.pasos.some((p) => /ISO auto/.test(p.texto)));
  assert.match(sin.nota, /1,6/);
});

prueba("medio y experto escriben el mismo ajuste con distinta explicación", () => {
  const t = (nivel) => receta("atardecer", camara({ tripode: "si", marca: "canon", nivel })).pasos.find((p) => p.titulo === "Apertura").texto;
  assert.match(t("defiendo"), /^f\/11:/);
  assert.equal(t("controlo"), "f/11");
});

prueba("el nivel decide el modo: principiante automático, medio Av o Tv, experto manual", () => {
  const modo = (nivel, marca) => receta("atardecer", camara({ tripode: "si", marca, nivel, objetivos: ["kit"] })).pasos[0].texto;
  assert.match(modo("empiezo", "canon"), /^Gira la rueda de modos al automático \(A\+\)/);
  assert.match(modo("empiezo", "nikon"), /^Gira la rueda de modos al automático \(AUTO\)/);
  assert.match(modo("empiezo", "sony"), /\(AUTO\)/);
  assert.match(modo("empiezo", "desconocida"), /\(AUTO o A\+\)/);
  assert.match(modo("defiendo", "canon"), /\[\[modo-av\|Av\]\]/);
  assert.equal(modo("controlo", "canon"), "M");
  assert.equal(modo("controlo", "nikon"), "M", "M se llama igual en todas las marcas");
});

prueba("el nivel decide también cuántos pasos hay: el automático no habla de apertura ni de ISO; el manual lleva la velocidad", () => {
  const titulos = (nivel, extra) => receta("atardecer", camara(Object.assign({ tripode: "si", objetivos: ["kit"], nivel }, extra))).pasos.map((p) => p.titulo);
  const auto = titulos("empiezo");
  ["Apertura", "ISO", "Compensación", "Velocidad", "Medición"].forEach((t) => assert.ok(!auto.includes(t), "el automático no lleva «" + t + "»"));
  assert.ok(auto.length >= 3, auto.join(", "));
  assert.deepEqual(titulos("defiendo").filter((t) => ["Apertura", "Compensación", "ISO", "Velocidad"].includes(t)), ["Apertura", "Compensación", "ISO"]);
  const m = titulos("controlo");
  ["Apertura", "ISO", "Velocidad", "Medición"].forEach((t) => assert.ok(m.includes(t), "el manual lleva «" + t + "»"));
  assert.ok(!m.includes("Compensación"), "con trípode en M no hay compensación");
});

prueba("la receta del experto sin trípode deja la compensación (M con ISO automático) y la del experto con trípode acaba con qué hacer si la luz baja deprisa", () => {
  const sin = receta("atardecer", camara({ tripode: "no", nivel: "controlo", marca: "canon" }));
  assert.ok(sin.pasos.some((p) => p.titulo === "Compensación" && /-1 EV/.test(p.texto)));
  const con = receta("atardecer", camara({ tripode: "si", nivel: "controlo", marca: "canon" }));
  const ultimo = con.pasos[con.pasos.length - 1];
  assert.equal(ultimo.titulo, "Si no llegas");
  assert.match(ultimo.texto, /Av con -1 EV/);
});

/* Valores de partida del experto, de las guías y de la tabla de valores de exposición (EV 12-14 antes de la puesta, 12 en la puesta,
 * 9-11 justo después): una escalera de velocidades según el sol, no un número solo. Con el mismo EV, f/8 es un paso más rápido que f/11. */
const textoDe = (r, titulo) => (r.pasos.find((p) => p.titulo === titulo) || {}).texto || "";
const orden = (texto, valores) => valores.map((v) => texto.indexOf(v));
const creciente = (xs) => xs.every((x, i) => x >= 0 && (i === 0 || x > xs[i - 1]));

prueba("experto con trípode: la velocidad es una escalera según el sol (atardecer: de más rápida a más lenta; amanecer, al revés)", () => {
  const ang = (g) => textoDe(receta(g, camara({ tripode: "si", nivel: "controlo", objetivos: ["kit"] })), "Velocidad");
  const tele = (g) => textoDe(receta(g, camara({ tripode: "si", nivel: "controlo", objetivos: ["tele"] })), "Velocidad");
  assert.ok(creciente(orden(ang("atardecer"), ["1/250", "1/125", "1/60"])), "atardecer angular: " + ang("atardecer"));
  assert.ok(creciente(orden(tele("atardecer"), ["1/500", "1/250", "1/125"])), "atardecer tele: " + tele("atardecer"));
  assert.ok(creciente(orden(ang("amanecer"), ["1/60", "1/125", "1/250"])), "amanecer angular: " + ang("amanecer"));
  assert.ok(creciente(orden(tele("amanecer"), ["1/125", "1/250", "1/500"])), "amanecer tele: " + tele("amanecer"));
  ["atardecer", "amanecer"].forEach((g) => {
    assert.match(ang(g), /f\/11/, g);
    assert.match(tele(g), /f\/8/, g);
    assert.match(tele(g), /disco/, g + ": con tele, el disco del sol blanco pide un paso más rápido");
    assert.doesNotMatch(ang(g), /disco/, g);
    assert.match(ang(g), /histograma/, g + ": sigue mandando el histograma");
  });
});

prueba("la última línea del experto habla de la luz que baja en el atardecer y de la que sube en el amanecer", () => {
  const ultimo = (g) => textoDe(receta(g, camara({ tripode: "si", nivel: "controlo", objetivos: ["kit"] })), "Si no llegas");
  assert.match(ultimo("atardecer"), /baja deprisa/);
  assert.match(ultimo("amanecer"), /sube deprisa/);
  assert.doesNotMatch(ultimo("amanecer"), /baja deprisa/);
});

prueba("con tele y el sol grande, la compensación admite -2 (medio) y la salida del experto también", () => {
  ["atardecer", "amanecer"].forEach((g) => {
    const medio = receta(g, camara({ tripode: "si", nivel: "defiendo", objetivos: ["tele"] }));
    assert.match(textoDe(medio, "Compensación"), /-2/, g + ": medio con tele");
    const medioAng = receta(g, camara({ tripode: "si", nivel: "defiendo", objetivos: ["kit"] }));
    assert.doesNotMatch(textoDe(medioAng, "Compensación"), /-2/, g + ": medio con angular se queda en -1");
    const exp = receta(g, camara({ tripode: "si", nivel: "controlo", objetivos: ["tele"] }));
    assert.match(textoDe(exp, "Si no llegas"), /-2 EV/, g + ": experto con tele");
  });
});

prueba("puntual y -1 EV son alternativas, no se suman: el experto sin trípode lo dice", () => {
  ["atardecer", "amanecer"].forEach((g) => ["kit", "tele"].forEach((o) => {
    const r = receta(g, camara({ tripode: "no", nivel: "controlo", objetivos: [o] }));
    assert.match(textoDe(r, "Medición"), /puntual.*-1 EV|-1 EV.*puntual/i, g + " " + o);
    assert.match(textoDe(r, "Medición"), /no hace falta/, g + " " + o);
  }));
});

prueba("nombre del modo según la marca (nivel medio)", () => {
  const modo = (marca) => receta("atardecer", camara({ tripode: "si", marca, nivel: "defiendo" })).pasos[0].texto;
  assert.match(modo("canon"), /\[\[modo-av\|Av\]\]/);
  assert.match(modo("nikon"), /\[\[modo-av\|A\]\]/);
  assert.match(modo("sony"), /\[\[modo-av\|A\]\]/);
  assert.match(modo("desconocida"), /\[\[modo-av\|Av \(en Nikon y Sony se llama A\)\]\]/);
  const tv = receta("luna", camara({ marca: "nikon", objetivos: ["tele"], tripode: "no", nivel: "defiendo" })).pasos[0].texto;
  assert.match(tv, /\[\[modo-tv\|S\]\]/);
});

prueba("el objetivo decide la receta de atardecer y amanecer: angular = paisaje (f/11), tele = detalles (f/8)", () => {
  ["atardecer", "amanecer"].forEach((g) => {
    const ang = receta(g, camara({ tripode: "si", nivel: "controlo", objetivos: ["kit"] }));
    const tele = receta(g, camara({ tripode: "si", nivel: "controlo", objetivos: ["tele"] }));
    assert.equal(ang.id, "camara-angular-tripode", g);
    assert.equal(tele.id, "camara-tele-tripode", g);
    assert.ok(ang.pasos.some((p) => p.texto === "f/11"), g + ": angular f/11");
    assert.ok(tele.pasos.some((p) => p.texto === "f/8"), g + ": tele f/8");
    assert.match(ang.buscar, /paisaje/, g);
    assert.match(ang.buscar, /primer plano/, g);
    assert.match(tele.buscar, /detalles/, g);
    assert.match(tele.buscar, /8 %/, g);
    const sin = (objetivos) => receta(g, camara({ tripode: "no", nivel: "controlo", objetivos }));
    assert.equal(sin(["kit"]).id, "camara-angular-sin-tripode", g);
    assert.equal(sin(["tele"]).id, "camara-tele-sin-tripode", g);
    assert.ok(sin(["tele"]).pasos.some((p) => /1\/320/.test(p.texto)), g + ": tele a pulso, velocidad mínima 1/320");
  });
  assert.match(receta("atardecer", camara({ tripode: "si", objetivos: ["tele"] })).nota, /trípode/, "con tele el sol se mueve deprisa por el encuadre");
});

prueba("con kit y tele, la receta sigue al objetivo de hoy; el móvil no tiene «qué buscar»", () => {
  const p = camara({ tripode: "si", nivel: "controlo", objetivos: ["kit", "tele"] });
  assert.equal(receta("atardecer", p, "no", "verde", "tele").id, "camara-tele-tripode");
  assert.equal(receta("atardecer", p, "no", "verde", "angular").id, "camara-angular-tripode");
  assert.equal(receta("atardecer", p).id, "camara-angular-tripode", "sin elegir, gran angular");
  assert.equal(receta("atardecer", Perfil.nuevo(def)).buscar, null);
});

prueba("luna: tele + trípode, tele sin trípode y objetivo normal son tres variantes; el experto, en M con trípode", () => {
  const a = receta("luna", camara({ objetivos: ["tele"], tripode: "si", nivel: "controlo" }));
  assert.equal(a.id, "camara-tele-tripode");
  assert.deepEqual(a.pasos.map((p) => p.texto), ["M", "f/8", "ISO 100", "1/250–1/500", "MF con zoom en pantalla", "Disparador a 2 s"]);
  assert.equal(receta("luna", camara({ objetivos: ["tele"], tripode: "no" })).id, "camara-con-tele");
  const k = receta("luna", camara({ objetivos: ["kit"], tripode: "si" }));
  assert.equal(k.id, "camara-sin-tele");
  assert.match(k.nota, /paisaje/);
});

prueba("luna con tele y trípode: el principiante y el medio usan Av (el automático falla con la luna) y el experto M", () => {
  const r = (nivel) => receta("luna", camara({ objetivos: ["tele"], tripode: "si", nivel, marca: "canon" }));
  assert.match(r("empiezo").pasos[0].texto, /^Gira la rueda de modos a Av\./);
  assert.match(r("empiezo").pasos[0].texto, /automático falla/);
  assert.match(r("defiendo").pasos[0].texto, /\[\[modo-av\|Av\]\]/);
  assert.ok(r("empiezo").pasos.some((p) => p.titulo === "Compensación" && /-2/.test(p.texto)), "con Av la luna lleva -2");
  assert.ok(!r("controlo").pasos.some((p) => p.titulo === "Compensación"), "en M no hay compensación");
  assert.ok(!r("empiezo").pasos.some((p) => p.titulo === "Velocidad"), "en Av la cámara elige la velocidad");
});

prueba("luna con el objetivo normal: el principiante usa el automático y encuadra la luna junto a algo", () => {
  const r = receta("luna", camara({ objetivos: ["kit"], tripode: "si", nivel: "empiezo", marca: "canon" }));
  assert.match(r.pasos[0].texto, /automático \(A\+\)/);
  assert.ok(r.pasos.length >= 3, r.pasos.map((p) => p.titulo).join(", "));
  assert.match(r.nota, /paisaje/);
});

prueba("en automático se avisa del flash, que puede saltar solo", () => {
  ["atardecer", "amanecer"].forEach((g) => assert.match(receta(g, camara({ tripode: "si", nivel: "empiezo", marca: "canon" })).pasos[0].texto, /flash/i, g));
});

prueba("luna con móvil: nota de que sin tele saldrá pequeña", () => {
  const r = receta("luna", Perfil.nuevo(def));
  assert.equal(r.id, "movil");
  assert.match(r.nota, /pequeña/);
});

prueba("el consejo según el semáforo y los avisos de seguridad aparecen", () => {
  const r = receta("atardecer", camara({ tripode: "si" }), undefined, "ambar");
  assert.match(r.segunSemaforo, /plan B/);
  assert.match(r.avisos.join(" "), /visor/);
  assert.match(r.avisos.join(" "), /JPEG/);
  assert.equal(receta("atardecer", camara()).segunSemaforo, null);
  assert.ok(!receta("luna", camara({ objetivos: ["tele"] })).avisos.join(" ").includes("visor"), "la luna no lleva el aviso del sol");
});

prueba("partes(): separa texto y términos del glosario", () => {
  assert.deepEqual(Recetas.partes("Pon el [[iso|ISO]] en 100."), [{ texto: "Pon el " }, { id: "iso", etiqueta: "ISO" }, { texto: " en 100." }]);
  assert.deepEqual(Recetas.partes("Sin términos"), [{ texto: "Sin términos" }]);
  assert.deepEqual(Recetas.terminosDe("[[a|A]] y [[b-c|B]]"), ["a", "b-c"]);
});

// Un término es un botón, y al lado de un botón el navegador puede partir la línea aunque haya un signo pegado: el punto de «RAW.»
// bajaba solo a la línea siguiente. Por eso la pantalla recibe lo que va pegado a cada término, delante y detrás, para ponerlo con él.
prueba("partesConPegado(): lo que va pegado a un término, sin espacio (el punto, la coma, un paréntesis…), va con él", () => {
  const termino = (id, etiqueta, antes, despues) => ({ id, etiqueta, antes, despues });
  assert.deepEqual(Recetas.partesConPegado("Guarda en [[raw|RAW]]. Sube el [[iso|ISO]], y mira el [[histograma|histograma]]):"), [
    { texto: "Guarda en " }, termino("raw", "RAW", "", "."), { texto: " Sube el " }, termino("iso", "ISO", "", ","),
    { texto: " y mira el " }, termino("histograma", "histograma", "", "):")
  ]);
  assert.deepEqual(Recetas.partesConPegado("Cierra un paso ([[apertura|más sobre la apertura]])."), [
    { texto: "Cierra un paso " }, termino("apertura", "más sobre la apertura", "(", ").")
  ]);
  // Con espacios alrededor no hay nada pegado; sin términos, el texto sigue entero
  assert.deepEqual(Recetas.partesConPegado("Pon el [[iso|ISO]] en 100"), [{ texto: "Pon el " }, termino("iso", "ISO", "", ""), { texto: " en 100" }]);
  assert.deepEqual(Recetas.partesConPegado("Sin términos."), [{ texto: "Sin términos." }]);
  // Entre dos términos, lo pegado va con el primero
  assert.deepEqual(Recetas.partesConPegado("[[a|A]]/[[b|B]]"), [termino("a", "A", "", "/"), termino("b", "B", "", "")]);
});

prueba("partesConPegado(): en los textos con términos, en cada idioma, no se pierde ni se repite nada y no queda nada pegado fuera del término", () => {
  const visible = (ps) => ps.map((p) => (p.id ? (p.antes || "") + p.etiqueta + (p.despues || "") : p.texto)).join("");
  for (const idioma of IDIOMAS_DE_DATOS) {
    const textos = [];
    const recoger = (o) => { if (typeof o === "string") { if (o.includes("[[")) textos.push(o); } else if (o && typeof o === "object") Object.values(o).forEach(recoger); };
    recoger(cargarDatos(carpetaDeIdioma(idioma)));
    assert.ok(textos.length > 100, idioma + ": solo " + textos.length + " textos con términos");
    for (const t of textos) {
      const ps = Recetas.partesConPegado(t);
      assert.equal(visible(ps), visible(Recetas.partes(t)), t);
      ps.forEach((p, i) => {
        if (!p.id) return;
        const previo = ps[i - 1], siguiente = ps[i + 1];
        assert.ok(!previo || previo.id || /\s$/.test(previo.texto), "queda algo pegado delante de «" + p.etiqueta + "» en: " + t);
        assert.ok(!siguiente || siguiente.id || /^\s/.test(siguiente.texto), "queda algo pegado detrás de «" + p.etiqueta + "» en: " + t);
      });
    }
  }
});

prueba("todas las combinaciones de perfil dan receta sin llaves {} ni corchetes sin resolver", () => {
  let n = 0;
  for (const equipo of ["movil", "camara"])
    for (const marca of ["canon", "nikon", "sony", "desconocida"])
      for (const objetivos of [[], ["kit"], ["tele"], ["tele", "angular"]])
        for (const tripode of ["si", "aveces", "no"])
          for (const nivel of ["empiezo", "defiendo", "controlo"])
            for (const g of ["amanecer", "atardecer", "luna"])
              for (const hoy of ["si", "no"])
                for (const objetivoHoy of ["tele", "angular"]) {
                const p = { equipo, marca, objetivos, tripode, nivel, respondidas: ["equipo"] };
                const r = receta(g, p, hoy, "verde", objetivoHoy);
                assert.ok(r && r.pasos.length >= 3, JSON.stringify(p) + " " + g);
                const todo = r.pasos.map((x) => x.texto).concat(r.nota || [], r.buscar || [], r.avisos).join(" ");
                assert.ok(!/[{}]/.test(todo), "llave sin resolver: " + todo);
                assert.ok(!/\[\[(?![a-z0-9-]+\|[^\]]+\]\])/.test(todo), "término mal escrito: " + todo);
                n++;
              }
  assert.ok(n > 1000);
});

prueba("recetas: la de cámara enlaza a la lección de su escena (amanecer y atardecer, a «Atardecer y amanecer»; la luna, también en manual, a «La luna») y la de móvil a las suyas", () => {
  ["amanecer", "atardecer"].forEach((g) => ["si", "no"].forEach((t) => assert.equal(receta(g, camara({ tripode: t })).leccion, "atardecer-y-amanecer", g + " con trípode " + t)));
  ["amanecer", "atardecer"].forEach((g) => assert.equal(receta(g, camara({ objetivos: ["tele"], tripode: "si" })).leccion, "atardecer-y-amanecer", g + " con tele"));
  assert.equal(receta("luna", camara({ objetivos: ["tele"], tripode: "no" })).leccion, "fotografiar-la-luna", "luna con tele sin trípode");
  assert.equal(receta("luna", camara({ objetivos: ["kit"], tripode: "si" })).leccion, "fotografiar-la-luna", "luna sin tele");
  assert.equal(receta("luna", camara({ objetivos: ["tele"], tripode: "si" })).leccion, "fotografiar-la-luna", "luna con tele y trípode (modo M)");
  // Con móvil: la receta enlaza a la lección que más explica sus pasos (tocar y brillo; con la luna, además, la poca luz y el modo noche)
  ["amanecer", "atardecer"].forEach((g) => assert.equal(receta(g, Perfil.nuevo(def)).leccion, "toca-para-enfocar-y-exponer", g + " con móvil"));
  assert.equal(receta("luna", Perfil.nuevo(def)).leccion, "toca-para-enfocar-y-exponer", "luna con móvil");
});

prueba("recetas: en nivel experto, la de cámara de amanecer y atardecer enlaza a «El modo manual»; la luna y el móvil, no", () => {
  // La receta de experto va en M: «Aprende por qué estos ajustes» lleva al manual. La luna sigue en «La luna», que ya explica sus ajustes en
  // manual, y el móvil en la suya (tanda 8, 18 dic 2026)
  ["amanecer", "atardecer"].forEach((g) => {
    ["si", "no"].forEach((tripode) => [["tele"], ["kit"]].forEach((objetivos) =>
      assert.equal(receta(g, camara({ nivel: "controlo", tripode, objetivos })).leccion, "el-manual-de-verdad", g + ", experto, trípode " + tripode + ", " + objetivos)));
    assert.equal(receta(g, camara({ nivel: "defiendo" })).leccion, "atardecer-y-amanecer", g + ", medio");
    assert.equal(receta(g, camara({ nivel: "empiezo" })).leccion, "atardecer-y-amanecer", g + ", principiante");
    assert.equal(receta(g, camara()).leccion, "atardecer-y-amanecer", g + ", sin nivel respondido");
    // Con trípode «a veces», el de hoy cambia la variante, pero no el enlace
    ["si", "no"].forEach((hoy) => assert.equal(receta(g, camara({ nivel: "controlo", tripode: "aveces" }), hoy).leccion, "el-manual-de-verdad", g + ", experto, trípode hoy " + hoy));
    assert.equal(receta(g, Perfil.responder(def, Perfil.nuevo(def), "nivel", "controlo")).leccion, "toca-para-enfocar-y-exponer", g + ", experto con móvil");
  });
  assert.equal(receta("luna", camara({ nivel: "controlo", objetivos: ["tele"], tripode: "si" })).leccion, "fotografiar-la-luna", "luna, experto, en M");
  assert.equal(receta("luna", camara({ nivel: "controlo" })).leccion, "fotografiar-la-luna", "luna, experto");
});

prueba("recetas: en experto con trípode, la velocidad da cifras después de la puesta (atardecer) y antes de la salida (amanecer), a f/8", () => {
  // Digital Photography School y Contrastly coinciden: a f/8 e ISO 100, unos diez minutos después de la puesta, de 1 a 3 s; hacia los veinte,
  // de 15 a 30 s. Al amanecer, lo mismo al revés. El angular abre de f/11 a f/8: a f/11, a los veinte minutos se pasaría de 30 s (tanda 8)
  const EN = cargarDatos(carpetaDeIdioma("en"));
  const velocidad = (c, g, objetivos) => Recetas.construir(c, g, Perfil.efectivo(camara({ nivel: "controlo", tripode: "si", objetivos })), null)
    .pasos.find((p) => p.titulo === "Velocidad" || p.titulo === "Shutter speed").texto;
  for (const objetivos of [["kit"], ["tele"]]) {
    const angular = objetivos[0] === "kit";
    const tarde = velocidad(cfg, "atardecer", objetivos), manana = velocidad(cfg, "amanecer", objetivos);
    ["Después de la puesta", "diez minutos después", "de 1 a 3 s", "de 15 a 30 s"].forEach((t) => assert.ok(tarde.includes(t), objetivos + ", atardecer: falta «" + t + "» en «" + tarde + "»"));
    ["Antes de que salga", "veinte minutos antes", "de 15 a 30 s", "de 1 a 3 s"].forEach((t) => assert.ok(manana.includes(t), objetivos + ", amanecer: falta «" + t + "» en «" + manana + "»"));
    if (angular) { assert.ok(tarde.includes("abre a f/8"), "el angular abre a f/8 tras la puesta"); assert.ok(manana.includes("con f/8"), "y antes de la salida"); }
    ["atardecer", "amanecer"].forEach((g) => { const en = velocidad(EN, g, objetivos); ["1 to 3 s", "15 to 30 s"].forEach((t) => assert.ok(en.includes(t), objetivos + ", " + g + " en inglés: falta «" + t + "» en «" + en + "»")); });
  }
});
