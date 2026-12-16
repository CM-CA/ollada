// Por qué no se pudo cargar la previsión, en palabras para la pantalla (no el mensaje técnico del navegador, que además va en inglés).
import assert from "node:assert/strict";
import { it } from "vitest";
import { motivoDelFallo } from "../../src/nucleo/falloPrevision.js";

it("sin red: el navegador dice «Failed to fetch» (Chrome), «NetworkError…» (Firefox) o «Load failed» (Safari)", () => {
  for (const m of ["Failed to fetch", "NetworkError when attempting to fetch resource.", "Load failed"]) {
    assert.deepEqual(motivoDelFallo(new TypeError(m)), { motivo: "sinRed" }, m);
  }
});

it("sin red también si el navegador dice que no hay conexión, sea cual sea el error", () => {
  assert.deepEqual(motivoDelFallo(new Error("HTTP 500"), false), { motivo: "sinRed" });
});

it("el servicio no contesta a tiempo: la petición se abandonó", () => {
  assert.deepEqual(motivoDelFallo(new DOMException("cancelada", "AbortError")), { motivo: "tiempo" });
  assert.deepEqual(motivoDelFallo(new DOMException("tarde", "TimeoutError")), { motivo: "tiempo" });
});

it("el servicio responde con un error: se dice el código", () => {
  assert.deepEqual(motivoDelFallo(new Error("HTTP 500")), { motivo: "servicio", codigo: "HTTP 500" });
  assert.deepEqual(motivoDelFallo(new Error("HTTP 429")), { motivo: "servicio", codigo: "HTTP 429" });
});

it("la respuesta no se puede leer (no es JSON): ha llegado mal", () => {
  assert.deepEqual(motivoDelFallo(new SyntaxError("Unexpected token < in JSON")), { motivo: "datos" });
});

it("cualquier otra cosa rara se trata como falta de red (lo más probable en un móvil), nunca rompe", () => {
  assert.deepEqual(motivoDelFallo(undefined), { motivo: "sinRed" });
  assert.deepEqual(motivoDelFallo("texto"), { motivo: "sinRed" });
});
