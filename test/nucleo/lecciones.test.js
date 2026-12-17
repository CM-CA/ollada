// Pruebas de las funciones que leen las lecciones de los datos. Se ejecutan con: npx vitest run test/nucleo/lecciones.test.js
import assert from "node:assert/strict";
import { it } from "vitest";
import { cargarDeDisco as cargarDatos } from "../../scripts/datos-de-disco.mjs";
import { listaDeLecciones, todasLasLecciones, leccionPorId, etiquetaMinutos, etiquetaPara, empiezaAqui, textoSinResultados, textoProgreso, textoResultados } from "../../src/nucleo/lecciones.js";

const prueba = it;

prueba("lecciones: la lista agrupa y trae lo que se ve en cada fila", () => {
  const lista = listaDeLecciones(cargarDatos());
  assert.equal(lista[0].id, "ajustes");
  assert.equal(lista[0].titulo, "Ajustes y equipo");
  assert.equal(lista[0].subtitulo, "Para recordar qué hace cada ajuste y cuándo usarlo.");
  assert.deepEqual(lista[0].lecciones[0], {
    id: "la-rueda-de-modos", titulo: "Modos: apertura, tiempo e ISO", resumen: "Qué da y qué cuesta cada ajuste, y cómo elegir tú el fondo con Av y el movimiento con Tv, con un simulador para probarlo.", minutos: 6, para: "camara", revision: leccionPorId(cargarDatos(), "la-rueda-de-modos").revision || ""
  });
});

prueba("lecciones: leccionPorId da la lección completa o null", () => {
  const c = cargarDatos();
  assert.equal(leccionPorId(c, "la-rueda-de-modos").titulo, "Modos: apertura, tiempo e ISO");
  assert.ok(leccionPorId(c, "la-rueda-de-modos").bloques.length > 0);
  assert.equal(leccionPorId(c, "xyz"), null);
  assert.equal(leccionPorId(c, undefined), null);
  // Los nombres que todo objeto trae de serie no son lecciones
  ["constructor", "__proto__", "toString", "hasOwnProperty"].forEach((id) => assert.equal(leccionPorId(c, id), null, id));
});

prueba("lecciones: las etiquetas de duración y de para quién es", () => {
  const c = cargarDatos();
  assert.equal(etiquetaMinutos(c, 3), "3 min");
  assert.equal(etiquetaPara(c, "camara"), "Para cámara");
  assert.equal(etiquetaPara(c, "todos"), "Para todos");
});

prueba("lecciones: todasLasLecciones da id y revisión de cada una, en el orden de la lista, y la revisión es «» si la lección no la tiene", () => {
  const c = cargarDatos();
  const lista = todasLasLecciones(c);
  assert.deepEqual(lista.map((l) => l.id), listaDeLecciones(c).flatMap((g) => g.lecciones.map((l) => l.id)));
  assert.ok(lista.length > 15);
  lista.forEach((l) => assert.deepEqual(Object.keys(l).sort(), ["id", "revision"]));
  c.lecciones.porId["la-rueda-de-modos"].revision = "2026-12-01";
  assert.equal(todasLasLecciones(c).find((l) => l.id === "la-rueda-de-modos").revision, "2026-12-01");
  assert.equal(listaDeLecciones(c)[0].lecciones[0].revision, "2026-12-01");
  delete c.lecciones.porId["fotografia-macro"].revision;
  assert.equal(todasLasLecciones(c).find((l) => l.id === "fotografia-macro").revision, "");
});

const IDS_EMPIEZA = ["la-rueda-de-modos", "toca-para-enfocar-y-exponer", "lo-basico-de-la-composicion"];
const idsDe = (g) => g.lecciones.map((l) => l.id);

prueba("lecciones: «Empieza aquí» sin perfil trae todas las básicas, con lo que se ve en cada fila", () => {
  const e = empiezaAqui(cargarDatos(), null);
  assert.equal(e.id, "empieza");
  assert.equal(e.titulo, "Empieza aquí");
  assert.deepEqual(idsDe(e), IDS_EMPIEZA);
  assert.deepEqual(e.lecciones[0], { id: "la-rueda-de-modos", titulo: "Modos: apertura, tiempo e ISO", resumen: "Qué da y qué cuesta cada ajuste, y cómo elegir tú el fondo con Av y el movimiento con Tv, con un simulador para probarlo.", minutos: 6, para: "camara", revision: leccionPorId(cargarDatos(), "la-rueda-de-modos").revision || "" });
});

prueba("lecciones: «Empieza aquí» se adapta al equipo: con móvil sin las de cámara, con cámara sin las de móvil", () => {
  const c = cargarDatos();
  assert.deepEqual(idsDe(empiezaAqui(c, "movil")), ["toca-para-enfocar-y-exponer", "lo-basico-de-la-composicion"]);
  assert.deepEqual(idsDe(empiezaAqui(c, "camara")), ["la-rueda-de-modos", "lo-basico-de-la-composicion"]);
});

prueba("lecciones: «Empieza aquí» con un equipo que no existe (o sin saberlo) enseña todas", () => {
  const c = cargarDatos();
  [undefined, null, "", "tablet", "__proto__", "todos", 5].forEach((e) => assert.deepEqual(idsDe(empiezaAqui(c, e)), IDS_EMPIEZA, String(e)));
});

prueba("lecciones: los textos con huecos se rellenan sin interpretar los símbolos de sustitución", () => {
  const c = cargarDatos();
  assert.equal(textoProgreso(c, 2, 4), "2 de 4 vistas");
  assert.equal(textoResultados(c, 3), "Lecciones: 3");
  ["iso", "$&", "$1 $` $'", "<img src=x onerror=alert(1)>", "{n} {q}"].forEach((q) => {
    const t = textoSinResultados(c, q);
    assert.ok(t.includes("«" + q + "»"), "lleva la consulta tal cual: " + t);
    assert.ok(!t.includes("{q}") || q.includes("{q}"), "sin hueco sin rellenar: " + t);
  });
});

prueba("lecciones: el mensaje sin resultados repite la consulta, pero recortada si es larguísima", () => {
  const c = cargarDatos();
  assert.ok(textoSinResultados(c, "x".repeat(60)).includes("«" + "x".repeat(60) + "»"), "con 60 caracteres, entera");
  const largo = textoSinResultados(c, "x".repeat(500));
  assert.ok(largo.includes("«" + "x".repeat(60) + "…»"), "con más, recortada y con puntos suspensivos");
  assert.ok(largo.length < 200, "el mensaje no crece con la consulta (" + largo.length + ")");
});
