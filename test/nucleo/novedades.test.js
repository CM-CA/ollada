// Pruebas del estado de las lecciones (nueva, actualizada, vista): src/nucleo/novedades.js. Se ejecutan con: npx vitest run test/nucleo/novedades.test.js
import assert from "node:assert/strict";
import { it } from "vitest";
import {
  CLAVE_LECCIONES, REVISION, estadoInicial, leerEstado, guardarEstado, etiquetaDe, estaVista, abrir, marcarVista, hayNovedades
} from "../../src/nucleo/novedades.js";

const A = { id: "a", revision: "" };
const B = { id: "b", revision: "" };
const C = { id: "c", revision: "2026-12-01" };
const TODAS = [A, B, C];

// Un almacén de mentira con el mismo contrato que localStorage
function almacen(inicial = {}) {
  const datos = { ...inicial };
  return { datos, getItem: (k) => (k in datos ? datos[k] : null), setItem: (k, v) => { datos[k] = String(v); } };
}

it("la clave es la de la app y la revisión admite fecha y fecha con número", () => {
  assert.equal(CLAVE_LECCIONES, "luz-y-foto:lecciones");
  ["2026-12-01", "2026-12-01-2", "2026-12-01-12"].forEach((r) => assert.match(r, REVISION, r));
  ["", "ayer", "2026-12-1", "2026-12-01-", "2026-12-01.2", "2026-12-01-123", " 2026-12-01", "2026-12-01\n"].forEach((r) => assert.doesNotMatch(r, REVISION, JSON.stringify(r)));
});

it("primer uso: todo lo que existe cuenta como conocido, y nada sale como nuevo, actualizado ni visto", () => {
  const e = estadoInicial(TODAS);
  TODAS.forEach((l) => { assert.equal(etiquetaDe(e, l), null, l.id); assert.equal(estaVista(e, l), false, l.id); });
  assert.equal(hayNovedades(e, TODAS), false);
});

it("una lección que no estaba entre las conocidas sale como nueva y deja de serlo al abrirla", () => {
  const e = estadoInicial([A, B]);
  assert.equal(etiquetaDe(e, C), "nueva");
  assert.equal(hayNovedades(e, TODAS), true);
  const abierta = abrir(e, C);
  assert.equal(etiquetaDe(abierta, C), null);
  assert.equal(hayNovedades(abierta, TODAS), false);
  assert.equal(etiquetaDe(e, C), "nueva", "no se toca el estado que se pasó");
});

it("una lección conocida cuya revisión cambia sale como actualizada y deja de serlo al abrirla", () => {
  const e = estadoInicial([A, B, { id: "c", revision: "" }]);
  assert.equal(etiquetaDe(e, C), "actualizada");
  assert.equal(etiquetaDe(e, A), null);
  assert.equal(hayNovedades(e, TODAS), true);
  assert.equal(etiquetaDe(abrir(e, C), C), null);
  // Otra revisión más: vuelve a avisar
  const otra = { id: "c", revision: "2026-12-05" };
  assert.equal(etiquetaDe(abrir(e, C), otra), "actualizada");
});

it("la marca de vista es de la revisión que se vio: sube a «actualizada» y se pierde cuando la lección cambia", () => {
  let e = estadoInicial(TODAS);
  e = marcarVista(e, C, true);
  assert.equal(estaVista(e, C), true);
  assert.equal(estaVista(e, A), false, "solo esa lección");
  const cambiada = { id: "c", revision: "2026-12-09" };
  assert.equal(estaVista(e, cambiada), false, "con otra revisión ya no cuenta como vista");
  assert.equal(etiquetaDe(e, cambiada), "actualizada");
  e = marcarVista(e, C, false);
  assert.equal(estaVista(e, C), false, "se puede quitar");
});

it("marcar como vista también cuenta como abierta (no sale nueva)", () => {
  const e = marcarVista(estadoInicial([A, B]), C, true);
  assert.equal(etiquetaDe(e, C), null);
  assert.equal(estaVista(e, C), true);
});

it("guardar y leer: lo guardado vuelve igual, y sin nada guardado es el primer uso (y se guarda)", () => {
  const al = almacen();
  const primero = leerEstado(al, TODAS);
  assert.deepEqual(primero, estadoInicial(TODAS));
  assert.ok(al.datos[CLAVE_LECCIONES], "el primer uso queda guardado: así las lecciones de después sí salen como nuevas");
  const e = marcarVista(abrir(estadoInicial([A]), B), B, true);
  assert.equal(guardarEstado(e, al), true);
  assert.deepEqual(leerEstado(al, TODAS), { abiertas: { a: "", b: "" }, vistas: { b: "" } });
  assert.equal(etiquetaDe(leerEstado(al, TODAS), C), "nueva");
});

it("lo guardado se limpia: solo ids que existen y revisiones con forma de revisión", () => {
  const veneno = "x".repeat(5000);
  const crudo = JSON.stringify({
    abiertas: { a: "", b: "no-es-fecha", "__proto__": "", constructor: "", fantasma: "", c: "2026-12-01", z: veneno },
    vistas: { a: "", c: ["2026-12-01"], b: 7, fantasma: "" }
  });
  const e = leerEstado(almacen({ [CLAVE_LECCIONES]: crudo }), TODAS);
  assert.deepEqual(Object.keys(e.abiertas).sort(), ["a", "c"]);
  assert.deepEqual(Object.keys(e.vistas), ["a"]);
  assert.equal(Object.getPrototypeOf(e.abiertas), Object.prototype);
  assert.equal(({}).polluted, undefined);
  // «b» tenía una revisión inválida: no estaba entre las conocidas, así que sale como nueva (no se inventa un estado)
  assert.equal(etiquetaDe(e, B), "nueva");
});

it("si de lo guardado no vale ninguna lección, es como un primer uso: no salen todas como nuevas", () => {
  const crudo = JSON.stringify({ abiertas: { a: "mal", b: 5, fantasma: "", "__proto__": "" }, vistas: { a: "" } });
  const e = leerEstado(almacen({ [CLAVE_LECCIONES]: crudo }), TODAS);
  assert.deepEqual(e, estadoInicial(TODAS));
  TODAS.forEach((l) => assert.equal(etiquetaDe(e, l), null, l.id));
});

it("lo guardado roto o con otra forma es como un primer uso y no revienta", () => {
  const raros = ["", "no es json", "null", "5", "\"texto\"", "[]", "[1,2]", "{}", "{\"abiertas\":5}", "{\"abiertas\":[],\"vistas\":[]}", "{\"vistas\":{\"a\":\"\"}}", "{".repeat(10000)];
  raros.forEach((r) => {
    const e = leerEstado(almacen({ [CLAVE_LECCIONES]: r }), TODAS);
    assert.deepEqual(Object.keys(e).sort(), ["abiertas", "vistas"], JSON.stringify(r).slice(0, 30));
    TODAS.forEach((l) => assert.equal(etiquetaDe(e, l), null, JSON.stringify(r).slice(0, 30)));
  });
});

it("sin almacenamiento, o con uno que falla, la app sigue: estado inicial y guardar dice que no pudo", () => {
  const roto = { getItem() { throw new Error("denegado"); }, setItem() { throw new Error("lleno"); } };
  assert.deepEqual(leerEstado(roto, TODAS), estadoInicial(TODAS));
  assert.equal(guardarEstado(estadoInicial(TODAS), roto), false);
  assert.deepEqual(leerEstado(null, TODAS), estadoInicial(TODAS));
  assert.equal(guardarEstado(estadoInicial(TODAS), null), false);
});

it("lecciones raras (sin revisión, con revisión que no es texto) no rompen nada", () => {
  const e = estadoInicial([{ id: "a" }, { id: "b", revision: 5 }, { id: "c", revision: null }]);
  assert.equal(etiquetaDe(e, { id: "a" }), null);
  assert.equal(etiquetaDe(e, { id: "b", revision: 5 }), null);
  assert.equal(etiquetaDe(e, { id: "zzz" }), "nueva");
});
