// Pruebas de la carga de los datos reales y de los datos incluidos en la compilación. Se ejecutan con: npm test (o npx vitest run). Las ayudas comunes están en ayudas-datos.js.
import assert from "node:assert/strict";
import { cargarDeDisco as cargarDatos } from "../../scripts/datos-de-disco.mjs";
import * as Datos from "../../src/nucleo/validacion/index.js";
import { datosIncluidos, IDIOMAS_DE_DATOS } from "../../src/datos-incluidos.js";
import { prueba } from "./ayudas-datos.js";

prueba("los datos reales de data/ son válidos", () => {
  assert.deepEqual(Datos.validar(cargarDatos()), []);
});

// Los datos van incluidos en la compilación (no se piden al abrir la página): se comprueba que son los mismos que los del disco.
prueba("datos incluidos: lo que lleva la compilación es lo mismo que hay en data/", () => {
  assert.deepEqual(datosIncluidos(), cargarDatos());
});

prueba("datos incluidos: un idioma sin carpeta en data/ se ve con los datos del español", () => {
  assert.deepEqual(datosIncluidos("klingon"), cargarDatos());
  assert.ok(IDIOMAS_DE_DATOS.includes("es"));
});

prueba("datos incluidos: cumplen la validación", () => {
  assert.deepEqual(Datos.validar(datosIncluidos()), []);
});
