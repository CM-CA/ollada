// Qué hace la app cuando hay un service worker esperando: le pregunta su huella de la app y solo avisa si es otra (src/nucleo/actualizacion.js).
import assert from "node:assert/strict";
import { it } from "vitest";
import { preguntarHuella, esCambioDeLaApp, ESPERA_HUELLA_MS } from "../../src/nucleo/actualizacion.js";

// Un service worker de mentira: contesta lo que se le diga por el puerto que recibe
const sw = (respuesta, { retraso = 0 } = {}) => ({
  recibido: [],
  postMessage(mensaje, puertos) { this.recibido.push(mensaje); if (respuesta !== undefined) setTimeout(() => puertos[0].postMessage(respuesta), retraso); }
});

it("pregunta con el mensaje «version» y devuelve la huella que contesta", async () => {
  const s = sw({ app: "abc123abc123" });
  assert.equal(await preguntarHuella(s), "abc123abc123");
  assert.deepEqual(s.recibido, [{ tipo: "version" }]);
});

it("sin respuesta a tiempo, o con una respuesta que no es una huella, o si no se puede preguntar, devuelve null", async () => {
  assert.equal(await preguntarHuella(sw(undefined), 30), null, "no contesta");
  assert.equal(await preguntarHuella(sw({ app: "tarde" }, { retraso: 200 }), 30), null, "contesta tarde");
  for (const r of [null, 5, "texto", {}, { app: 5 }, { app: null }, { app: {} }]) assert.equal(await preguntarHuella(sw(r), 100), null, JSON.stringify(r));
  assert.equal(await preguntarHuella({ postMessage() { throw new Error("no se puede"); } }), null);
  assert.equal(await preguntarHuella(null), null);
  assert.ok(ESPERA_HUELLA_MS >= 1000 && ESPERA_HUELLA_MS <= 10000, "la espera es de unos segundos");
});

it("hay que avisar salvo que se sepa que la huella de la app es la misma", () => {
  assert.equal(esCambioDeLaApp("abc", "abc"), false, "misma huella: solo cambió el contenido");
  assert.equal(esCambioDeLaApp("abc", "xyz"), true);
  assert.equal(esCambioDeLaApp("abc", null), true, "sin respuesta, se avisa");
  assert.equal(esCambioDeLaApp(null, "abc"), true, "en desarrollo (sin huella propia), se avisa");
  assert.equal(esCambioDeLaApp(null, null), true);
  assert.equal(esCambioDeLaApp("", ""), true, "una huella vacía no es una huella");
  assert.equal(esCambioDeLaApp(undefined, undefined), true);
});
