// Un número y su unidad no se separan al partir las líneas: «30 s» no queda con el «30» al final de una línea y la «s» al principio de la
// siguiente. El espacio de en medio pasa a ser uno que no se parte (U+00A0, del mismo ancho). Lo hace unidadesJuntas(), y se aplica a los
// textos de la interfaz (t() y crudo()) y a los datos incluidos (menos los dibujos). Se ejecutan con: npm test (o npx vitest run).
import assert from "node:assert/strict";
import { it } from "vitest";
import { unidadesJuntas, conUnidadesJuntas } from "../../src/nucleo/unidades.js";
import { t, crudo, fijarIdioma } from "../../src/idioma/index.js";
import { datosIncluidos, IDIOMAS_DE_DATOS } from "../../src/datos-incluidos.js";
import { cargarDeDisco as cargarDatos, carpetaDeIdioma } from "../../scripts/datos-de-disco.mjs";

const prueba = it;
const NB = "\u00a0";
// Lo que no debe quedar: un número (o un hueco {n} de una plantilla) y su unidad, separados por un espacio normal
const SEPARADOS = /[\d}] +(?:mm\/h|km\/h|ms|mm|cm|km|min|EV|s|m|h|K|%|°)(?![\p{L}\d])/u;

prueba("unidadesJuntas(): el espacio entre un número y su unidad no se parte", () => {
  assert.equal(unidadesJuntas("Mínimo 1/320 s a 200 mm; -1 EV"), "Mínimo 1/320" + NB + "s a 200" + NB + "mm; -1" + NB + "EV");
  assert.equal(unidadesJuntas("Lluvia (0,0 mm/h), nubes al 83 %, a 2 m, 5600 K, 30 min y 2 h"),
    "Lluvia (0,0" + NB + "mm/h), nubes al 83" + NB + "%, a 2" + NB + "m, 5600" + NB + "K, 30" + NB + "min y 2" + NB + "h");
  // También tras el hueco de una plantilla, que se rellena con un número
  assert.equal(unidadesJuntas("hace {n} min · {n} %"), "hace {n}" + NB + "min · {n}" + NB + "%");
  // Lo demás no cambia: palabras que empiezan como una unidad, el ISO delante del número, sin espacio o ya junto
  for (const igual of ["30 segundos", "5 manzanas", "ISO 100", "f/8 y 1/250", "50%", "2 mmm", "a las 7 horas", "1/250" + NB + "s"]) {
    assert.equal(unidadesJuntas(igual), igual);
  }
  assert.equal(unidadesJuntas(unidadesJuntas("30 s")), "30" + NB + "s");
  // Lo que no es un texto se devuelve tal cual
  assert.equal(unidadesJuntas(undefined), undefined);
  assert.equal(unidadesJuntas(5), 5);
});

prueba("conUnidadesJuntas(): lo aplica a todos los textos de un objeto, sin tocar el original", () => {
  const original = { a: ["3 s", { b: "a 2 m", n: 5, si: true }], c: null };
  assert.deepEqual(conUnidadesJuntas(original), { a: ["3" + NB + "s", { b: "a 2" + NB + "m", n: 5, si: true }], c: null });
  assert.deepEqual(original, { a: ["3 s", { b: "a 2 m", n: 5, si: true }], c: null });
});

prueba("t() y crudo(): los textos de la interfaz salen con el número y su unidad juntos, en los dos idiomas", () => {
  try {
    fijarIdioma("es");
    assert.equal(t("formato.pct", { n: 51 }), "51" + NB + "%");
    assert.equal(t("nocturno.lluvia", { mm: "0,0" }), "Lluvia (0,0" + NB + "mm/h)");
    assert.equal(crudo("nocturno.lluvia"), "Lluvia ({mm}" + NB + "mm/h)");
    // Una entrada que es una función también
    assert.match(t("exp.nocheNubes", { nivel: "moderada", esFuerte: false, verdeMenosDe: 20, ambarHasta: 60, verde: "a", ambar: "b", rojo: "c" }), new RegExp("menos de 20" + NB + "% es verde"));
    fijarIdioma("en");
    assert.equal(t("nocturno.lluvia", { mm: "0.0" }), "Rain (0.0" + NB + "mm/h)");
    assert.equal(t("guardada.min", { n: 5 }), "5" + NB + "min ago");
  } finally {
    fijarIdioma("es");
  }
});

prueba("datos incluidos: el número y su unidad salen juntos en todos los textos; los dibujos, tal cual (cada línea ya va aparte)", async () => {
  for (const idioma of IDIOMAS_DE_DATOS) {
    const { dibujos, ...resto } = await datosIncluidos(idioma);
    const separados = [];
    const mirar = (o, ruta) => {
      if (typeof o === "string") { if (SEPARADOS.test(o)) separados.push(ruta + ": " + o); }
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) mirar(v, ruta + "." + k);
    };
    mirar(resto, idioma);
    assert.deepEqual(separados, []);
    assert.equal(resto.lecciones.indice.etiquetas.minutos, "{n}" + NB + "min");
    assert.deepEqual(dibujos, cargarDatos(carpetaDeIdioma(idioma)).dibujos);
  }
});
