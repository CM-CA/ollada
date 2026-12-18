// Pruebas de la validación de las recetas, el perfil y los términos del glosario que citan. Se ejecutan con: npm test (o npx vitest run). Las ayudas comunes están en ayudas-datos.js.
import assert from "node:assert/strict";
import { cargarDeDisco as cargarDatos } from "../../scripts/datos-de-disco.mjs";
import { prueba, errores, contiene, variante, paso } from "./ayudas-datos.js";

prueba("validar: un género sin receta, o sin variante de móvil", () => {
  assert.ok(contiene(errores((c) => { delete c.recetas.luna; }), "«luna» no tiene receta"));
  assert.ok(contiene(errores((c) => { c.recetas.atardecer.variantes = c.recetas.atardecer.variantes.slice(1); }), "falta una variante para móvil"));
});

prueba("validar: la última variante debe ser la general de cámara", () => {
  assert.ok(contiene(errores((c) => { c.recetas.luna.variantes.reverse(); }), "la última debe ser la general de cámara"));
});

prueba("validar: cada paso necesita texto para los tres niveles", () => {
  assert.ok(contiene(errores((c) => { delete c.recetas.atardecer.variantes[0].pasos[0].defiendo; }), "variantes[0].pasos[0].defiendo"));
});

prueba("validar: un paso con «niveles» solo lleva texto para esos niveles", () => {
  // «Velocidad» solo se muestra al experto: no hace falta (ni conviene) que lleve el texto de los otros niveles
  const real = cargarDatos();
  assert.deepEqual(paso(real, "atardecer", "camara-angular-tripode", "Velocidad").niveles, ["controlo"]);
  assert.deepEqual(errores(() => {}), []);
  let e = errores((c) => { paso(c, "atardecer", "camara-angular-tripode", "Velocidad").empiezo = "Sobra"; });
  assert.ok(contiene(e, "pasos[") && contiene(e, "no se muestra en ese nivel"), e.join("\n"));
  e = errores((c) => { delete paso(c, "atardecer", "camara-angular-tripode", "Velocidad").controlo; });
  assert.ok(contiene(e, ".controlo: falta el texto para este nivel"), e.join("\n"));
});

prueba("validar: «niveles» debe ser una lista de niveles que existen", () => {
  ["experto", "controlo", ["experto"], []].forEach((malo) => {
    const e = errores((c) => { paso(c, "atardecer", "camara-angular-tripode", "Velocidad").niveles = malo; });
    assert.ok(contiene(e, ".niveles"), JSON.stringify(malo) + ": " + e.join("\n"));
  });
});

prueba("validar: cada variante de cámara tiene pasos en los tres niveles", () => {
  const e = errores((c) => { variante(c, "luna", "camara-tele-tripode").pasos.forEach((p) => { p.niveles = ["defiendo", "controlo"]; delete p.empiezo; }); });
  assert.ok(contiene(e, "ningún paso para el nivel «empiezo»"), e.join("\n"));
});

prueba("validar: «buscar» es opcional; si está, debe ser un texto con los términos bien escritos", () => {
  assert.deepEqual(errores((c) => { delete variante(c, "atardecer", "camara-tele-tripode").buscar; }), []);
  let e = errores((c) => { variante(c, "atardecer", "camara-tele-tripode").buscar = 3; });
  assert.ok(contiene(e, ".buscar: debe ser un texto"), e.join("\n"));
  e = errores((c) => { variante(c, "atardecer", "camara-tele-tripode").buscar = "Mira [[iso|el ISO)"; });
  assert.ok(contiene(e, "mal escrito"), e.join("\n"));
});

prueba("validar: las condiciones «lente» y «nivel» de una variante solo admiten valores que existen", () => {
  let e = errores((c) => { variante(c, "atardecer", "camara-tele-tripode").si.lente = "macro"; });
  assert.ok(contiene(e, ".si.lente"), e.join("\n"));
  e = errores((c) => { variante(c, "atardecer", "camara-tele-tripode").si.nivel = "experto"; });
  assert.ok(contiene(e, ".si.nivel"), e.join("\n"));
});

prueba("validar: «leccionPorNivel» solo admite niveles que existen, lecciones del índice y lecciones para el equipo de la variante", () => {
  // El enlace de la receta por nivel (tanda 8): en experto, la de cámara de atardecer y amanecer va a «El modo manual»
  assert.deepEqual(errores((c) => { variante(c, "atardecer", "camara-tele-tripode").leccionPorNivel = { controlo: "el-manual-de-verdad" }; }), []);
  for (const [donde, malo] of [["camara-tele-tripode", { maestro: "el-manual-de-verdad" }], ["camara-tele-tripode", { controlo: "no-existe" }], ["camara-tele-tripode", "el-manual-de-verdad"],
    ["movil", { controlo: "el-manual-de-verdad" }]]) {
    const e = errores((c) => { variante(c, "atardecer", donde).leccionPorNivel = malo; });
    assert.ok(contiene(e, ".leccionPorNivel"), donde + " " + JSON.stringify(malo) + ": " + e.join("\n"));
  }
});

prueba("validar: las marcas necesitan el nombre del modo automático y comun.json el texto de «¿qué objetivo llevas hoy?»", () => {
  assert.ok(contiene(errores((c) => { delete c.perfil.marcas.canon.Auto; }), "perfil.marcas.canon.Auto"));
  assert.ok(contiene(errores((c) => { delete c.perfil.marcas.desconocida.Auto; }), "perfil.marcas.desconocida.Auto"));
  ["pregunta", "angular", "tele"].forEach((k) =>
    assert.ok(contiene(errores((c) => { delete c.recetas.comun.objetivoHoy[k]; }), "recetas/comun.objetivoHoy." + k), k));
  assert.ok(contiene(errores((c) => { delete c.recetas.comun.titulos.buscar; }), "recetas/comun.titulos.buscar"));
});

prueba("recetas: el nivel decide el modo en todas las variantes de cámara de atardecer y amanecer", () => {
  const c = cargarDatos();
  ["atardecer", "amanecer"].forEach((g) => c.recetas[g].variantes.filter((v) => v.si.equipo === "camara").forEach((v) => {
    const modo = v.pasos.find((p) => p.titulo === "Modo");
    assert.match(modo.empiezo, /\{Auto\}/, g + "/" + v.id + ": el principiante, en automático");
    assert.match(modo.defiendo, /\{Av\}/, g + "/" + v.id + ": el medio, en Av");
    assert.equal(modo.controlo, "M", g + "/" + v.id + ": el experto, en manual");
    assert.ok(v.buscar && v.buscar.length > 40, g + "/" + v.id + " tiene «qué buscar»");
  }));
});

prueba("validar: el «resumen» de una opción del perfil es opcional, pero si está debe ser un texto", () => {
  assert.deepEqual(errores((c) => { delete c.perfil.preguntas[4].opciones[0].resumen; }), []);
  assert.ok(contiene(errores((c) => { c.perfil.preguntas[4].opciones[0].resumen = ""; }), "opciones[0].resumen: si está, debe ser un texto"));
  assert.ok(contiene(errores((c) => { c.perfil.preguntas[4].opciones[1].resumen = 7; }), "opciones[1].resumen"));
});

prueba("validar: un término de glosario que no existe", () => {
  const e = errores((c) => { c.recetas.atardecer.variantes[0].pasos[0].empiezo = "Mira [[bokeh|el bokeh]]"; });
  assert.ok(contiene(e, "«bokeh», que no está en glosario.json"), e.join(" | "));
});

prueba("validar: un término del glosario mal escrito", () => {
  const e = errores((c) => { c.recetas.luna.variantes[0].pasos[0].empiezo = "Mira [[iso|el ISO)"; });
  assert.ok(contiene(e, "mal escrito"), e.join(" | "));
});

prueba("validar: aviso que no existe y marca sin nombres de modo", () => {
  assert.ok(contiene(errores((c) => { c.recetas.luna.avisos.push("rayos"); }), "«rayos» no existe"));
  assert.ok(contiene(errores((c) => { delete c.perfil.marcas.canon.Tv; }), "perfil.marcas.canon.Tv"));
});

prueba("validar: valor por defecto del perfil fuera de las opciones", () => {
  assert.ok(contiene(errores((c) => { c.perfil.porDefecto.nivel = "experto"; }), "perfil.porDefecto.nivel"));
});
