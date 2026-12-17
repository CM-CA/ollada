// Lecciones de hasta unos 10 minutos de lectura: el tope de palabras, el aviso por encima de lo recomendado, los minutos y el índice de apartados.
// Se ejecutan con: npx vitest run test/nucleo/lecciones-largas.test.js
import assert from "node:assert/strict";
import { it } from "vitest";
import { cargarDeDisco as cargarDatos } from "../../scripts/datos-de-disco.mjs";
import * as Datos from "../../src/nucleo/validacion/index.js";
import {
  PALABRAS_MAX_LECCION, PALABRAS_RECOMENDADAS_LECCION, PALABRAS_POR_MINUTO, MINUTOS_MAX_LECCION,
  palabrasDeLeccion, minutosDeLectura, avisosDeLecciones
} from "../../src/nucleo/validacion/lecciones.js";
import { indiceDeLeccion } from "../../src/nucleo/lecciones.js";

const prueba = it;
const copia = (x) => JSON.parse(JSON.stringify(x));
const ID = "la-rueda-de-modos";
const palabrasDe = (n) => Array.from({ length: n }, (_, i) => "palabra" + i).join(" ");
// Datos reales con la lección ID llevada justo a `n` palabras (se le añade un párrafo con las que faltan, antes de su «Pruébalo hoy», para que
// siga la plantilla)
const conPalabras = (n) => {
  const c = copia(cargarDatos());
  const l = c.lecciones.porId[ID];
  const faltan = n - palabrasDeLeccion(l);
  assert.ok(faltan > 0, "la lección real ya pasa de " + n + " palabras");
  l.bloques.splice(l.bloques.findIndex((b) => b.tipo === "pruebalo"), 0, { tipo: "parrafo", texto: palabrasDe(faltan) });
  assert.equal(palabrasDeLeccion(l), n);
  return c;
};

prueba("lecciones largas: el tope es 1750 palabras, lo recomendado 1250 (unos 10 minutos a 125 palabras por minuto)", () => {
  assert.equal(PALABRAS_MAX_LECCION, 1750);
  assert.equal(PALABRAS_RECOMENDADAS_LECCION, 1250);
  assert.equal(PALABRAS_POR_MINUTO, 125);
  assert.equal(PALABRAS_RECOMENDADAS_LECCION / PALABRAS_POR_MINUTO, 10);
  assert.equal(Datos.PALABRAS_MAX_LECCION, 1750);
});

prueba("lecciones largas: una lección de 1750 palabras vale y la de 1751 es un error que dice cuántas tiene", () => {
  assert.deepEqual(Datos.validar(conPalabras(1750)), []);
  const e = Datos.validar(conPalabras(1751));
  assert.equal(e.length, 1, e.join("\n"));
  assert.ok(e[0].includes("lecciones/" + ID) && e[0].includes("1751 palabras") && e[0].includes("1750"), e[0]);
});

prueba("lecciones largas: el alt y el pie de los dibujos no cuentan para las palabras", () => {
  const c = copia(cargarDatos());
  const l = c.lecciones.porId[ID];
  const antes = palabrasDeLeccion(l);
  l.bloques.push({ tipo: "dibujo", id: l.bloques.find((b) => b.tipo === "dibujo").id, alt: palabrasDe(500), pie: palabrasDe(100) });
  assert.equal(palabrasDeLeccion(l), antes);
});

prueba("lecciones largas: pasar de 1250 palabras avisa, sin ser un error; 1250 justas no avisa", () => {
  assert.deepEqual(avisosDeLecciones(conPalabras(1250)), []);
  const c = conPalabras(1251);
  assert.deepEqual(Datos.validar(c), [], "un aviso no es un error");
  const a = avisosDeLecciones(c);
  assert.equal(a.length, 1, a.join("\n"));
  assert.ok(a[0].includes("lecciones/" + ID) && a[0].includes("1251") && a[0].includes("1250"), a[0]);
});

prueba("lecciones largas: los minutos siguen las palabras (hasta 250, 2; hasta 450, 3; después, a 125 palabras por minuto)", () => {
  [[0, 2], [250, 2], [251, 3], [450, 3], [451, 4], [500, 4], [501, 5], [1000, 8], [1250, 10], [1251, 11], [1750, 14]].forEach(([p, m]) => assert.equal(minutosDeLectura(p), m, p + " palabras"));
  assert.equal(MINUTOS_MAX_LECCION, 14);
});

prueba("lecciones largas: los minutos de una lección valen de 1 a 14", () => {
  const poner = (m) => { const c = copia(cargarDatos()); c.lecciones.porId[ID].minutos = m; return Datos.validar(c); };
  [1, 10, 14].forEach((m) => assert.deepEqual(poner(m), [], m + " min"));
  [0, 15, 3.5, "3", null].forEach((m) => assert.ok(poner(m).some((e) => e.includes("minutos")), String(m)));
});

prueba("lecciones largas: el rótulo del índice de apartados es obligatorio", () => {
  const c = copia(cargarDatos());
  c.lecciones.indice.etiquetas.indice = "";
  assert.ok(Datos.validar(c).some((e) => e.includes("etiquetas.indice")));
});

const sub = (texto) => ({ tipo: "subtitulo", texto });
const par = (texto) => ({ tipo: "parrafo", texto });

prueba("índice de apartados: son los subtítulos, en orden, con la posición de su bloque y sin las marcas del glosario", () => {
  const l = { bloques: [par("a"), sub("Uno"), par("b"), sub("Con [[iso|ISO]] y más"), par("c"), { tipo: "lista", items: ["x"] }, sub("Tres"), par("d")] };
  assert.deepEqual(indiceDeLeccion(l), [{ bloque: 1, texto: "Uno" }, { bloque: 3, texto: "Con ISO y más" }, { bloque: 6, texto: "Tres" }]);
});

prueba("índice de apartados: con menos de tres apartados no hay índice", () => {
  assert.deepEqual(indiceDeLeccion({ bloques: [par("a")] }), []);
  assert.deepEqual(indiceDeLeccion({ bloques: [sub("Uno"), par("a"), sub("Dos")] }), []);
  assert.equal(indiceDeLeccion({ bloques: [sub("Uno"), sub("Dos"), sub("Tres")] }).length, 3);
  assert.deepEqual(indiceDeLeccion(null), []);
});
