// Pruebas de los términos del glosario. Se ejecutan con: npm test (o npx vitest run). Las ayudas comunes están en ayudas-datos.js.
import assert from "node:assert/strict";
import { cargarDeDisco as cargarDatos } from "../../scripts/datos-de-disco.mjs";
import { datosIncluidos, IDIOMAS_DE_DATOS } from "../../src/datos-incluidos.js";
import { prueba, errores, contiene, variante, paso } from "./ayudas-datos.js";

prueba("glosario: macro", () => {
  const g = cargarDatos().glosario["macro"];
  assert.ok(g && /Macro/.test(g.termino) && /tamaño real|1:1/.test(g.texto) && /cerca/.test(g.texto), "macro: de cerca y a tamaño real (1:1)");
});

prueba("glosario: distancia focal, filtro ND y enfoque simple", () => {
  const g = cargarDatos().glosario;
  assert.ok(g["distancia-focal"] && /Distancia focal/.test(g["distancia-focal"].termino) && /milímetros/.test(g["distancia-focal"].texto) && /gran angular/.test(g["distancia-focal"].texto), "distancia focal: milímetros y gran angular");
  assert.ok(g["filtro-nd"] && /Filtro ND/.test(g["filtro-nd"].termino) && /menos luz/.test(g["filtro-nd"].texto) && /tiempos largos/.test(g["filtro-nd"].texto), "filtro ND: menos luz y tiempos largos");
  assert.ok(g["enfoque-simple"] && /Enfoque simple/.test(g["enfoque-simple"].termino) && /AF-S/.test(g["enfoque-simple"].termino) && /a medias/.test(g["enfoque-simple"].texto), "enfoque simple: AF-S y disparador a medias");
});

prueba("glosario: balance de blancos", () => {
  const g = cargarDatos().glosario["balance-de-blancos"];
  assert.ok(g && /Balance de blancos/.test(g.termino) && /blanco/.test(g.texto) && /bombilla/.test(g.texto), "falta el término o no habla de blanco y de bombilla");
});

prueba("glosario: punto de fuga", () => {
  const g = cargarDatos().glosario["punto-de-fuga"];
  assert.ok(g && /Punto de fuga/.test(g.termino) && /paralelas/.test(g.texto) && /profundidad/.test(g.texto), "falta el término o no dice que son líneas paralelas ni que da profundidad");
});

prueba("glosario: histograma y verticales convergentes", () => {
  const g = cargarDatos().glosario;
  assert.ok(g["histograma"] && /Histograma/.test(g["histograma"].termino) && /izquierda/.test(g["histograma"].texto) && /derecha/.test(g["histograma"].texto), "histograma: izquierda y derecha");
  assert.ok(g["verticales-convergentes"] && /Verticales convergentes/.test(g["verticales-convergentes"].termino) && /a nivel/.test(g["verticales-convergentes"].texto), "verticales convergentes: se evitan con la cámara a nivel");
});

prueba("glosario: líneas guía", () => {
  const g = cargarDatos().glosario["lineas-guia"];
  assert.ok(g && /guía/i.test(g.termino) && /mirada/.test(g.texto), "falta el término o no dice que llevan la mirada");
});

prueba("glosario: enfoque continuo y ráfaga", () => {
  const g = cargarDatos().glosario;
  assert.ok(g["enfoque-continuo"] && /AF-C/.test(g["enfoque-continuo"].texto) && /Servo/.test(g["enfoque-continuo"].texto), "enfoque continuo: nombres de las marcas");
  assert.ok(g["rafaga"] && /seguidas/.test(g["rafaga"].texto), "ráfaga: varias fotos seguidas");
});

prueba("glosario: la hora dorada es la de después del amanecer y la de antes de la puesta", () => {
  const t = cargarDatos().glosario["hora-dorada"].texto;
  assert.ok(/salida|amanecer/i.test(t) && /puesta/i.test(t), "solo habla de un extremo del día: " + t);
});

prueba("glosario: regla de los tercios", () => {
  const t = cargarDatos().glosario["regla-de-tercios"];
  assert.ok(t && /tercios/i.test(t.termino) && /centro/.test(t.texto), "falta el término o no explica el centro");
});

prueba("glosario: los términos de las lecciones nuevas existen", () => {
  const g = cargarDatos().glosario;
  ["paso-de-luz", "parasol", "filtro-uv"].forEach((id) => {
    assert.ok(g[id] && g[id].termino && g[id].texto, "falta el término «" + id + "»");
  });
});

// Con luna casi nueva la pantalla no enseña brújula ni receta y manda a una lección: tiene que ser una que exista, la de las estrellas (17 dic 2026)
prueba("luna casi nueva: el enlace a la lección lleva texto y apunta a una lección que existe, «Estrellas», en los dos idiomas", async () => {
  let e = errores((c) => { c.generos.luna.casiNueva.leccion = "no-existe"; });
  assert.ok(contiene(e, "casiNueva.leccion") && contiene(e, "no-existe"), e.join("\n"));
  e = errores((c) => { delete c.generos.luna.casiNueva.enlace; });
  assert.ok(contiene(e, "casiNueva.enlace"), e.join("\n"));
  for (const id of IDIOMAS_DE_DATOS) {
    const l = (await datosIncluidos(id)).generos.luna.casiNueva;
    assert.equal(l.leccion, "astrofotografia", id);
    assert.ok(l.enlace.length > 5, id);
  }
});

prueba("recetas: la lección de una variante tiene que existir", () => {
  let e = errores((c) => { c.recetas.luna.variantes[0].leccion = "no-existe"; });
  assert.ok(contiene(e, "leccion") && contiene(e, "no-existe"), e.join("\n"));
  e = errores((c) => { c.recetas.luna.variantes[0].leccion = 3; });
  assert.ok(contiene(e, "leccion"), e.join("\n"));
  const c = cargarDatos();
  let con = 0;
  Object.values(c.recetas).forEach((g) => (g.variantes || []).forEach((v) => {
    if (v.leccion === undefined) return;
    con++;
    assert.ok(c.lecciones.porId[v.leccion], "la variante «" + v.id + "» enlaza a «" + v.leccion + "», que no existe");
  }));
  assert.ok(con >= 7, "enlazan las variantes de cámara (" + con + ")");
  assert.equal(c.recetas.luna.variantes.find((v) => v.id === "camara-tele-tripode").leccion, "fotografiar-la-luna");
  [["amanecer", "toca-para-enfocar-y-exponer"], ["atardecer", "toca-para-enfocar-y-exponer"], ["luna", "toca-para-enfocar-y-exponer"]].forEach(([g, id]) =>
    assert.equal(c.recetas[g].variantes.find((v) => v.id === "movil").leccion, id, "la de móvil de " + g));
});
