// La frase corta que oye quien usa un lector de pantalla al cambiar de pestaña o de día (src/nucleo/avisoPanel.js),
// en lugar del panel entero, y la etiqueta del día escrita para ir dentro de una frase («hoy», «sábado»; «today», «Saturday»).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, it } from "vitest";
import { cargarDeDisco, carpetaDeIdioma } from "../../scripts/datos-de-disco.mjs";
import * as Semaforo from "../../src/nucleo/semaforo.js";
import { fijarIdioma } from "../../src/idioma/index.js";
import { listaDe, evaluarDia, etiquetaDia } from "../../src/nucleo/dias.js";
import { avisoPanel } from "../../src/nucleo/avisoPanel.js";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const datos = JSON.parse(fs.readFileSync(path.join(aqui, "..", "e2e", "fixtures", "open-meteo-simulada.json"), "utf8"));
// Vigo y la hora de las pruebas de navegador (test/e2e/ayudas.cjs), para que las frases sean las mismas que allí
const LAT = 42.2328, LON = -8.7226;
const AHORA = Date.parse("2026-11-19T15:00:00+01:00");

afterEach(() => fijarIdioma("es", ["es-ES"]));

function enIdioma(idioma, telefono) {
  fijarIdioma(idioma, telefono);
  const config = cargarDeDisco(carpetaDeIdioma(idioma));
  const S = Semaforo.crear(config);
  const prev = S.prepararPrevision(datos);
  const lista = (id) => listaDe(config.generos[id], prev, AHORA);
  const aviso = (id, i = 0, r) => {
    const g = config.generos[id], item = lista(id)[i];
    return avisoPanel({ g, item, r: r || evaluarDia({ S, g, prev, item, lat: LAT, lon: LON, ahora: AHORA }), prev, ahora: AHORA });
  };
  return { config, prev, lista, aviso };
}

it("la etiqueta del día dentro de una frase: en minúscula, salvo los días de la semana en inglés", () => {
  const es = enIdioma("es", ["es-ES"]);
  const atardecer = es.config.generos.atardecer;
  assert.deepEqual(es.lista("atardecer").map((x) => etiquetaDia(atardecer, x, es.prev, AHORA, { enFrase: true })), ["hoy", "mañana", "sábado"]);
  // la de los botones no cambia
  assert.deepEqual(es.lista("atardecer").map((x) => etiquetaDia(atardecer, x, es.prev, AHORA)), ["Hoy", "Mañana", "Sábado"]);
  const luna = es.config.generos.luna;
  const de3 = Date.parse("2026-11-20T03:00:00+01:00");
  assert.equal(etiquetaDia(luna, listaDe(luna, es.prev, de3)[0], es.prev, de3, { enFrase: true }), "ahora");

  const en = enIdioma("en", ["en-US"]);
  const sunset = en.config.generos.atardecer;
  assert.deepEqual(en.lista("atardecer").map((x) => etiquetaDia(sunset, x, en.prev, AHORA, { enFrase: true })), ["today", "tomorrow", "Saturday"]);
});

it("atardecer y amanecer: género, día, semáforo y puntos, en una frase", () => {
  const { aviso } = enIdioma("es", ["es-ES"]);
  assert.equal(aviso("atardecer"), "Atardecer, hoy: posible, pero incierto. 64 de 100 puntos.");
  assert.equal(aviso("amanecer"), "Amanecer, mañana: poco probable. 33 de 100 puntos.");
  assert.equal(aviso("amanecer", 1), "Amanecer, sábado: poco probable. 33 de 100 puntos.");
});

it("noche: la mejor hora y las nubes; sin luna, solo el semáforo", () => {
  const { aviso } = enIdioma("es", ["es-ES"]);
  assert.equal(aviso("luna"), "Noche, hoy: poco probable. Mejor hora, las 19:00, con nubes al 83\u00a0%.");
  // Sin luna (o sin horas útiles) el panel no da mejor hora: la frase tampoco
  assert.equal(aviso("luna", 0, { nivel: "ninguno", titulo: "Sin luna esta noche" }), "Noche, hoy: sin luna esta noche.");
  assert.equal(aviso("luna", 0, { nivel: "rojo", titulo: "Poco probable", sinUtiles: true, mejorHora: Date.parse("2026-11-19T19:00:00+01:00"), nubes: 83 }), "Noche, hoy: poco probable.");
});

it("en inglés, con sus palabras y su formato de hora", () => {
  const { aviso } = enIdioma("en", ["en-US"]);
  assert.equal(aviso("atardecer"), "Sunset, today: possible, but uncertain. 64 out of 100 points.");
  assert.equal(aviso("luna"), "Night, today: unlikely. Best time, 07:00 PM, with 83% cloud cover.");
});

it("sin resultado no hay frase", () => {
  const { config, lista, prev } = enIdioma("es", ["es-ES"]);
  assert.equal(avisoPanel({ g: config.generos.atardecer, item: lista("atardecer")[0], r: null, prev, ahora: AHORA }), "");
});
