// Pruebas del buscador de Aprender (lecciones y glosario): src/nucleo/busqueda.js. Se ejecutan con: npx vitest run test/nucleo/busqueda.test.js
import assert from "node:assert/strict";
import { it } from "vitest";
import { cargarDeDisco as cargarDatos } from "../../scripts/datos-de-disco.mjs";
import { MIN_CARACTERES, normalizar, textoPlano, crearIndice, buscar } from "../../src/nucleo/busqueda.js";

const prueba = it;

// Unos datos pequeños y a mano, para probar el orden y las palabras sin depender del texto real de las lecciones
const lec = (id, titulo, resumen, idea, ...parrafos) => ({
  id, titulo, resumen, minutos: 3, para: "todos",
  bloques: [{ tipo: "idea", texto: idea }, ...parrafos.map((texto) => ({ tipo: "parrafo", texto }))]
});
function chico() {
  const lecciones = [
    lec("a", "Cosas del ruido", "Lo que sale con poca luz.", "Sube el [[iso|ISO]] solo lo justo.", "Si hay un aviso en pantalla, mira el enfoque con calma."),
    lec("b", "Modos de enfoque", "Cómo elegir el punto.", "Un punto, un sujeto.", "Casi todo es práctica."),
    lec("c", "Fotografía de niños", "Los peques se mueven.", "Dispara en ráfaga.", "Aprieta antes de que sonrían."),
    lec("d", "Un recado", "Solo un recado.", "Avisa a tiempo.", "Un aviso a tiempo, y ya.")
  ];
  return {
    glosario: { iso: { termino: "ISO", texto: "La sensibilidad." }, "modo-av": { termino: "Modo Av / A", texto: "Tú eliges la apertura." } },
    lecciones: { indice: { niveles: [{ id: "empiezo", titulo: "N", subtitulo: "n", lecciones: ["a", "b", "c", "d"] }] }, porId: Object.fromEntries(lecciones.map((l) => [l.id, l])) }
  };
}
const ids = (r) => r.lecciones.map((l) => l.id);

prueba("busqueda: normalizar quita tildes, mayúsculas y signos, y deja un espacio entre palabras", () => {
  assert.equal(normalizar("  Fotografía  de NIÑOS! "), "fotografia de ninos");
  assert.equal(normalizar("f/2,8"), "f 2 8");
  assert.equal(normalizar("ÁÉÍÓÚÜñ"), "aeiouun");
  [undefined, null, 5, {}, [], ""].forEach((x) => assert.equal(normalizar(x), "", String(x)));
});

prueba("busqueda: textoPlano deja la etiqueta de los términos y nada más", () => {
  assert.equal(textoPlano("Abre la [[apertura|apertura (f/)]] y sube el [[iso|ISO]]."), "Abre la apertura (f/) y sube el ISO.");
  assert.equal(textoPlano("sin marcas"), "sin marcas");
  [undefined, null, 5].forEach((x) => assert.equal(textoPlano(x), ""));
});

prueba("busqueda: el índice trae todas las lecciones (31) con su idea clave sin marcas, y los términos del glosario", () => {
  const c = cargarDatos();
  const ix = crearIndice(c);
  assert.equal(ix.lecciones.length, 31);
  assert.equal(ix.terminos.length, Object.keys(c.glosario).length);
  ix.lecciones.forEach((l) => {
    assert.ok(l.idea.length > 10, l.id + " sin idea clave");
    assert.ok(!l.idea.includes("[["), l.id + ": la idea clave lleva marcas de términos");
  });
  assert.deepEqual(ix.lecciones.map((l) => l.id), c.lecciones.indice.niveles.flatMap((n) => n.lecciones), "en el orden de la ruta");
});

prueba("busqueda: encuentra las tres lecciones de la tanda 9 por sus palabras («HDR», «polarizador», «modo Pro»)", () => {
  const ix = crearIndice(cargarDatos());
  assert.ok(ids(buscar(ix, "HDR")).includes("horquillado-y-hdr"), "HDR");
  assert.ok(ids(buscar(ix, "polarizador")).includes("polarizador"), "polarizador");
  assert.ok(ids(buscar(ix, "modo Pro")).includes("modo-pro-del-movil"), "modo Pro");
});

prueba("busqueda: encuentra las dos lecciones de la tanda 10 por sus palabras («hiperfocal», «apilado», «flash fuera»)", () => {
  const ix = crearIndice(cargarDatos());
  assert.ok(ids(buscar(ix, "hiperfocal")).includes("hiperfocal-y-apilado"), "hiperfocal");
  assert.ok(ids(buscar(ix, "apilado")).includes("hiperfocal-y-apilado"), "apilado");
  assert.ok(ids(buscar(ix, "flash fuera")).includes("flash-fuera-de-la-camara"), "flash fuera");
});

prueba("busqueda: con menos de dos letras (o solo signos) no hay búsqueda", () => {
  const ix = crearIndice(cargarDatos());
  assert.equal(MIN_CARACTERES, 2);
  ["", " ", "a", " a ", "!!", "  ?  ", "...", ".*", undefined, null, 7].forEach((q) => {
    const r = buscar(ix, q);
    assert.deepEqual([r.activa, r.lecciones, r.terminos], [false, [], []], JSON.stringify(q));
  });
  assert.equal(buscar(ix, "iso").activa, true);
  assert.equal(buscar(ix, "zzzzqqqq").activa, true, "una búsqueda sin resultados sigue siendo búsqueda");
});

prueba("busqueda: «iso» encuentra el término ISO y lecciones que lo usan, y no las palabras que lo llevan por dentro", () => {
  const r = buscar(crearIndice(cargarDatos()), "iso");
  assert.deepEqual(r.terminos.map((t) => t.id), ["iso"]);
  assert.equal(r.terminos[0].termino, "ISO");
  assert.ok(ids(r).includes("la-rueda-de-modos") && ids(r).includes("fotografia-nocturna"));
  const c = chico();
  // «aviso» lleva «iso» por dentro y no cuenta (la lección d); la a sí, por su idea clave sobre el ISO
  assert.deepEqual(ids(buscar(crearIndice(c), "iso")), ["a"]);
  assert.deepEqual(ids(buscar(crearIndice(c), "avi")), ["d", "a"], "la idea clave de d pesa más que el texto de a");
  assert.deepEqual(ids(buscar(crearIndice(c), "viso")), []);
});

prueba("busqueda: sin tildes ni mayúsculas, y todas las palabras tienen que aparecer", () => {
  const ix = crearIndice(cargarDatos());
  assert.equal(ids(buscar(ix, "NIÑOS"))[0], "fotografia-de-retrato");
  assert.deepEqual(ids(buscar(ix, "ninos")), ids(buscar(ix, "niños")));
  assert.deepEqual(ids(buscar(ix, "luz dura")).slice(0, 1), ["luz-dura-y-luz-suave"]);
  assert.deepEqual(ids(buscar(ix, "luz zzzzqqqq")), []);
  assert.deepEqual(ids(buscar(ix, "  luz   dura  ")), ids(buscar(ix, "luz dura")));
});

prueba("busqueda: antes van las que coinciden en el título, luego resumen, idea clave y texto; a igualdad, el orden de la ruta", () => {
  const ix = crearIndice(chico());
  // «enfoque»: en el texto de «a» (primera de la lista) y en el título de «b»
  assert.deepEqual(ids(buscar(ix, "enfoque")), ["b", "a"]);
  // «punto»: en el resumen de «b» y en la idea clave de «b»; solo b
  assert.deepEqual(ids(buscar(ix, "punto")), ["b"]);
  const real = ids(buscar(crearIndice(cargarDatos()), "histograma"));
  assert.equal(real[0], "modos-de-medicion", "el histograma está en el resumen de «Medir la luz y comprobarla»");
  assert.ok(real.includes("fotografia-nocturna"));
  assert.equal(ids(buscar(crearIndice(cargarDatos()), "contraluz"))[0], "contraluz-y-siluetas");
});

prueba("busqueda: los términos del glosario se buscan por su nombre", () => {
  const ix = crearIndice(cargarDatos());
  assert.deepEqual(buscar(ix, "modo av").terminos.map((t) => t.id), ["modo-av"]);
  assert.ok(buscar(ix, "apertura").terminos.map((t) => t.id).includes("apertura"));
  assert.deepEqual(buscar(ix, "grano").terminos, [], "«grano» sale en la definición de ISO, pero no es un nombre");
  assert.ok(buscar(ix, "grano").lecciones.length > 0, "y sí está en lecciones");
  const t = buscar(ix, "iso").terminos[0];
  assert.deepEqual(Object.keys(t).sort(), ["id", "termino", "texto"]);
});

prueba("busqueda: cada resultado lleva lo que hace falta para su fila, con la idea clave sin marcas", () => {
  const l = buscar(crearIndice(cargarDatos()), "rueda").lecciones.find((x) => x.id === "la-rueda-de-modos");
  assert.ok(l);
  assert.deepEqual(Object.keys(l).sort(), ["id", "idea", "minutos", "para", "resumen", "revision", "titulo"]);
  assert.equal(l.titulo, "Modos: apertura, tiempo e ISO");
  assert.ok(!l.idea.includes("[["));
});

prueba("busqueda: lo que escribe la persona es solo texto: nada de lo hostil rompe ni devuelve todo", () => {
  const ix = crearIndice(cargarDatos());
  const hostiles = ["<img src=x onerror=alert(1)>", "(", "[", "\\", ".*", "$&", "$1", "__proto__", "constructor", "toString", "a".repeat(10000), "x ".repeat(5000), "ñ".repeat(500), "\u0000́"];
  hostiles.forEach((q) => {
    const r = buscar(ix, q);
    assert.ok(Array.isArray(r.lecciones) && Array.isArray(r.terminos), q.slice(0, 20));
    assert.ok(r.lecciones.length < 16, "no devuelve todas con «" + q.slice(0, 20) + "»");
  });
  assert.deepEqual(ids(buscar(ix, "a".repeat(10000))), []);
  const t0 = Date.now();
  buscar(ix, "x ".repeat(50000));
  assert.ok(Date.now() - t0 < 500, "una consulta enorme no tarda");
});

prueba("busqueda: buscar no cambia el índice ni los datos", () => {
  const c = cargarDatos();
  const antes = JSON.stringify(c);
  const ix = crearIndice(c);
  const copia = JSON.stringify(ix);
  buscar(ix, "iso"); buscar(ix, "luz dura");
  assert.equal(JSON.stringify(ix), copia);
  assert.equal(JSON.stringify(c), antes);
});
