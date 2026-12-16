// Las horas y los días son los del lugar elegido, no los del teléfono: quien está en Madrid y mira Tenerife, Nueva York o Tokio
// ve la puesta a la hora de allí. Las pruebas corren con el «teléfono» en Europe/Madrid (test/vitest-global.mjs).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { it } from "vitest";
import { cargarDeDisco } from "../../scripts/datos-de-disco.mjs";
import * as Semaforo from "../../src/nucleo/semaforo.js";
import { hm, fechaEnZona, otraHora } from "../../src/nucleo/formato.js";
import { diaDe, lunaDe, horaLugar } from "../../src/nucleo/dias.js";
import { cuando } from "../../src/nucleo/previsionGuardada.js";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const datos = JSON.parse(fs.readFileSync(path.join(aqui, "..", "e2e", "fixtures", "open-meteo-simulada.json"), "utf8"));
const H = 3600000;
const TRES_DE_LA_TARDE_EN_MADRID = Date.parse("2026-11-19T15:00:00+01:00");
const TOKIO = { lat: 35.68, lon: 139.69, prev: { desfaseMs: 9 * H, zona: "Asia/Tokyo" } };
const NUEVA_YORK = { lat: 40.71, lon: -74.01, prev: { desfaseMs: -5 * H, zona: "America/New_York" } };

it("la previsión preparada lleva la zona horaria del lugar", () => {
  const prev = Semaforo.crear(cargarDeDisco()).prepararPrevision(datos);
  assert.equal(prev.zona, "Europe/Madrid");
  assert.equal(prev.desfaseMs, 3600000);
});

it("hm escribe la hora en la zona que se le dice; sin zona (o con una que no existe), en la del teléfono", () => {
  assert.equal(hm(TRES_DE_LA_TARDE_EN_MADRID, "America/New_York"), "09:00");
  assert.equal(hm(TRES_DE_LA_TARDE_EN_MADRID, "Asia/Tokyo"), "23:00");
  assert.equal(hm(TRES_DE_LA_TARDE_EN_MADRID), "15:00");
  assert.equal(hm(TRES_DE_LA_TARDE_EN_MADRID, "Zona/Inventada"), "15:00");
});

it("fechaEnZona da el día del calendario de ese lugar", () => {
  assert.equal(fechaEnZona(TRES_DE_LA_TARDE_EN_MADRID, "Asia/Tokyo"), "2026-11-19");
  assert.equal(fechaEnZona(Date.parse("2026-11-19T17:00:00+01:00"), "Asia/Tokyo"), "2026-11-20");
  assert.equal(fechaEnZona(Date.parse("2026-11-20T01:00:00+01:00"), "America/New_York"), "2026-11-19");
});

it("el sol de un día es el de ese día en el lugar (Tokio y Nueva York vistos desde un teléfono en Madrid)", () => {
  for (const [nombre, l, amanecer, puesta] of [["Tokio", TOKIO, /^06:/, /^16:/], ["Nueva York", NUEVA_YORK, /^06:/, /^16:/]]) {
    const { sol } = diaDe("2026-11-19", l.lat, l.lon, l.prev);
    assert.equal(fechaEnZona(sol.amanecer.getTime(), l.prev.zona), "2026-11-19", nombre + ": el amanecer es el del día 19 de allí");
    assert.equal(fechaEnZona(sol.puesta.getTime(), l.prev.zona), "2026-11-19", nombre + ": la puesta también");
    assert.match(hm(sol.amanecer.getTime(), l.prev.zona), amanecer, nombre + ": amanecer " + hm(sol.amanecer.getTime(), l.prev.zona));
    assert.match(hm(sol.puesta.getTime(), l.prev.zona), puesta, nombre + ": puesta " + hm(sol.puesta.getTime(), l.prev.zona));
  }
});

it("la luna de un día también: sale ese día en el lugar, y «de madrugada» quiere decir la madrugada de allí", () => {
  const luna = lunaDe({ fecha: "2026-11-19" }, TOKIO.lat, TOKIO.lon, TOKIO.prev);
  assert.ok(luna.sale, "sale");
  assert.equal(fechaEnZona(luna.sale.getTime(), "Asia/Tokyo"), "2026-11-19");
  const diaPuesta = fechaEnZona(luna.seSitua.getTime(), "Asia/Tokyo");
  assert.equal(luna.seSituaAlDiaSiguiente, diaPuesta !== "2026-11-19", "se pone el " + diaPuesta);
});

it("la hora del lugar (para el cielo de la cabecera)", () => {
  assert.equal(horaLugar(TRES_DE_LA_TARDE_EN_MADRID, NUEVA_YORK.prev), 9);
  assert.equal(horaLugar(TRES_DE_LA_TARDE_EN_MADRID, TOKIO.prev), 23);
  assert.equal(horaLugar(TRES_DE_LA_TARDE_EN_MADRID, null), 15, "sin previsión, la del teléfono");
});

it("la previsión guardada dice cuándo con la hora y el día del lugar", () => {
  const ahora = TRES_DE_LA_TARDE_EN_MADRID + H;
  assert.equal(cuando(TRES_DE_LA_TARDE_EN_MADRID, ahora, "America/New_York").cuando, "hoy a las 09:00");
  // Guardada a las 23:30 de Madrid y vista a las 00:30: en Madrid es «ayer», pero en Nueva York las dos son del día 19 (17:30 y 18:30)
  const guardada = Date.parse("2026-11-19T23:30:00+01:00"), luego = Date.parse("2026-11-20T00:30:00+01:00");
  assert.equal(cuando(guardada, luego, "America/New_York").cuando, "hoy a las 17:30");
  assert.equal(cuando(guardada, luego).cuando, "ayer a las 23:30", "sin zona, como siempre: la del teléfono");
});

it("otraHora: si el lugar tiene la misma hora que el teléfono no hay que decir nada; si no, su nombre corto (o la zona)", () => {
  const nov = TRES_DE_LA_TARDE_EN_MADRID, julio = Date.parse("2026-07-15T15:00:00+02:00");
  assert.equal(otraHora({ desfaseS: 3600, instante: nov, nombre: "Vigo, Galicia", zona: "Europe/Madrid" }), null, "Vigo en noviembre");
  assert.equal(otraHora({ desfaseS: 7200, instante: julio, nombre: "Vigo, Galicia", zona: "Europe/Madrid" }), null, "Vigo en verano (hora de verano en los dos)");
  assert.equal(otraHora({ desfaseS: 3600, instante: nov, nombre: "París, Francia", zona: "Europe/Paris" }), null, "otra zona con la misma hora: tampoco");
  assert.equal(otraHora({ desfaseS: 0, instante: nov, nombre: "Santa Cruz de Tenerife, Canarias", zona: "Atlantic/Canary" }), "Santa Cruz de Tenerife");
  assert.equal(otraHora({ desfaseS: -18000, instante: nov, nombre: "Nueva York, Estados Unidos", zona: "America/New_York" }), "Nueva York");
  assert.equal(otraHora({ desfaseS: -18000, instante: nov, nombre: null, zona: "America/New_York" }), "America/New_York", "sin nombre todavía, la zona");
  assert.equal(otraHora({ desfaseS: -18000, instante: nov, nombre: "  ", zona: "America/New_York" }), "America/New_York");
});
