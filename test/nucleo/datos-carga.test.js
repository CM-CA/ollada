// Pruebas de la carga de los datos reales y de los datos incluidos en la compilación. Se ejecutan con: npm test (o npx vitest run). Las ayudas comunes están en ayudas-datos.js.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { cargarDeDisco as cargarDatos, carpetaDeIdioma, idiomasDeDatos } from "../../scripts/datos-de-disco.mjs";
import * as Datos from "../../src/nucleo/validacion/index.js";
import { datosIncluidos, IDIOMAS_DE_DATOS } from "../../src/datos-incluidos.js";
import { conUnidadesJuntas } from "../../src/nucleo/unidades.js";
import { prueba } from "./ayudas-datos.js";

prueba("los datos reales de data/ son válidos", () => {
  assert.deepEqual(Datos.validar(cargarDatos()), []);
});

// Los datos van incluidos en la compilación (no se piden al abrir la página): se comprueba que son los mismos que los del disco, salvo
// que el número y su unidad van juntos (con un espacio que no se parte) en todos los textos menos los dibujos (ver unidades.test.js).
const paraLaPantalla = (datos) => ({ ...conUnidadesJuntas(datos), dibujos: datos.dibujos });

prueba("datos incluidos: lo que lleva la compilación es lo que hay en data/", async () => {
  assert.deepEqual(await datosIncluidos(), paraLaPantalla(cargarDatos()));
});

prueba("datos incluidos: un idioma sin carpeta en data/ se ve con los datos del español", async () => {
  assert.deepEqual(await datosIncluidos("klingon"), paraLaPantalla(cargarDatos()));
  assert.ok(IDIOMAS_DE_DATOS.includes("es"));
});

prueba("datos incluidos: cumplen la validación", async () => {
  assert.deepEqual(Datos.validar(await datosIncluidos()), []);
});

// La app solo carga los datos del idioma que se ve: cada idioma va en su propio módulo (src/datos/<idioma>.js) y se pide con import()
prueba("datos incluidos: se cargan de un idioma cada vez, y los de cada idioma son los de su carpeta", async () => {
  const pedido = datosIncluidos("en");
  assert.ok(pedido instanceof Promise);
  assert.deepEqual(await pedido, paraLaPantalla(cargarDatos(carpetaDeIdioma("en"))));
});

prueba("datos incluidos: cada carpeta de data/ tiene su módulo en src/datos/, y cada módulo, su carpeta", () => {
  const modulos = readdirSync("src/datos").filter((f) => f.endsWith(".js")).map((f) => f.slice(0, -3)).sort();
  assert.deepEqual(modulos, idiomasDeDatos());
  assert.deepEqual([...IDIOMAS_DE_DATOS], idiomasDeDatos());
});
