// Pruebas de las funciones que leen las lecciones de los datos. Se ejecutan con: npx vitest run test/nucleo/lecciones.test.js
import assert from "node:assert/strict";
import { it } from "vitest";
import { cargarDeDisco as cargarDatos } from "../../scripts/datos-de-disco.mjs";
import { rutaPorNiveles, nivelDeInicio, recomendacion, siguienteEnRuta, todasLasLecciones, leccionPorId, etiquetaMinutos, etiquetaPara, textoSinResultados, textoProgreso, textoResultados, textoNivel, textoSiguienteNivel } from "../../src/nucleo/lecciones.js";

const prueba = it;

// La ruta de principiante a experto (tanda 6, 17 dic 2026): los tres niveles del perfil, cada lección una vez y en el orden de la ruta
const RUTA = {
  empiezo: ["lo-basico-de-la-composicion", "luz-dura-y-luz-suave", "toca-para-enfocar-y-exponer", "atardecer-y-amanecer", "fotografia-de-retrato", "fotografia-de-paisaje"],
  defiendo: ["la-rueda-de-modos", "modos-de-medicion", "modos-de-enfoque", "distancias-focales", "contraluz-y-siluetas", "edicion-basica", "fotografiar-la-luna",
    "fotografia-urbana", "fotografia-de-mascotas", "fotografia-macro", "fotografia-de-comida", "filtros-nd"],
  controlo: ["el-manual-de-verdad", "modo-pro-del-movil", "raw-y-jpeg", "horquillado-y-hdr", "polarizador", "fotografia-nocturna", "astrofotografia",
    "hiperfocal-y-apilado", "flash-fuera-de-la-camara", "distancia-altura-y-formato", "composicion-avanzada", "la-luz-como-herramienta", "tu-mirada"]
};
const idsDe = (n) => n.lecciones.map((l) => l.id);

prueba("lecciones: la ruta tiene los tres niveles del perfil, en orden, con su número, título y subtítulo, y cada lección con lo que se ve en su fila", () => {
  const c = cargarDatos();
  const r = rutaPorNiveles(c, null);
  assert.deepEqual(r.map((n) => [n.id, n.numero, n.titulo]), [["empiezo", 1, "Principiante"], ["defiendo", 2, "Medio"], ["controlo", 3, "Experto"]]);
  assert.equal(r[0].subtitulo, "Mejores fotos sin tocar ajustes.");
  r.forEach((n) => assert.deepEqual(idsDe(n), RUTA[n.id], n.id));
  assert.deepEqual(r[1].lecciones[0], {
    id: "la-rueda-de-modos", titulo: "Modos: apertura, tiempo e ISO", resumen: "Qué da y qué cuesta cada ajuste, y cómo elegir tú el fondo con Av y el movimiento con Tv, con un simulador para probarlo.", minutos: 6, para: "camara", revision: leccionPorId(c, "la-rueda-de-modos").revision || ""
  });
});

prueba("lecciones: la ruta se adapta al equipo: con móvil, sin las de cámara; con cámara, sin las del móvil; y sin saberlo, todas", () => {
  const c = cargarDatos();
  const cuantas = (e) => rutaPorNiveles(c, e).map((n) => n.lecciones.length);
  assert.deepEqual(cuantas("movil"), [6, 9, 10]);
  assert.deepEqual(cuantas("camara"), [5, 12, 12]);
  [undefined, null, "", "tablet", "__proto__", "todos", 5].forEach((e) => assert.deepEqual(cuantas(e), [6, 12, 13], String(e)));
  assert.ok(!rutaPorNiveles(c, "movil").flatMap(idsDe).some((id) => c.lecciones.porId[id].para === "camara"), "con móvil no sale ninguna de cámara");
  assert.ok(!rutaPorNiveles(c, "camara").flatMap(idsDe).some((id) => c.lecciones.porId[id].para === "movil"), "con cámara no sale ninguna de móvil");
  // Filtrar no cambia el orden
  assert.deepEqual(rutaPorNiveles(c, "movil")[1].lecciones.map((l) => l.id), RUTA.defiendo.filter((id) => c.lecciones.porId[id].para !== "camara"));
});

prueba("lecciones: se empieza en el nivel del perfil si se respondió; si no, o si ese nivel ya no existe, en el primero", () => {
  const c = cargarDatos();
  assert.equal(nivelDeInicio(c, { nivel: "controlo", respondidas: ["nivel"] }), "controlo");
  assert.equal(nivelDeInicio(c, { nivel: "defiendo", respondidas: ["equipo", "nivel"] }), "defiendo");
  assert.equal(nivelDeInicio(c, { nivel: "controlo", respondidas: ["equipo"] }), "empiezo", "sin responder el nivel");
  assert.equal(nivelDeInicio(c, { nivel: "maestro", respondidas: ["nivel"] }), "empiezo", "un nivel que no existe");
  [null, undefined, {}, { respondidas: "nivel", nivel: "controlo" }, { respondidas: ["nivel"], nivel: "__proto__" }].forEach((p) => assert.equal(nivelDeInicio(c, p), "empiezo", JSON.stringify(p)));
});

prueba("lecciones: «Siguiente» es la siguiente de la ruta, con su nivel, también al pasar de un nivel a otro, y en la última no hay", () => {
  const c = cargarDatos();
  const s = siguienteEnRuta(c, "atardecer-y-amanecer", null);
  assert.equal(s.id, "fotografia-de-retrato");
  assert.equal(s.titulo, "Retrato y familia");
  assert.equal(s.minutos, 3);
  assert.deepEqual(s.nivel, { id: "empiezo", numero: 1, titulo: "Principiante" });
  assert.equal(s.cambiaNivel, false);
  const n = siguienteEnRuta(c, "fotografia-de-paisaje", null);
  assert.equal(n.id, "la-rueda-de-modos");
  assert.equal(n.cambiaNivel, true);
  assert.deepEqual(n.nivel, { id: "defiendo", numero: 2, titulo: "Medio" });
  assert.equal(siguienteEnRuta(c, "fotografia-de-comida", null).id, "filtros-nd");
  assert.equal(siguienteEnRuta(c, "filtros-nd", null).id, "el-manual-de-verdad");
  assert.equal(siguienteEnRuta(c, "astrofotografia", null).id, "hiperfocal-y-apilado");
  assert.equal(siguienteEnRuta(c, "tu-mirada", null), null, "la última de la ruta");
  [undefined, null, "", "no-existe", "__proto__", "constructor"].forEach((id) => assert.equal(siguienteEnRuta(c, id, null), null, String(id)));
});

prueba("lecciones: «Siguiente» en Experto con las tres de la tanda 9: El modo manual lleva al modo Pro, y cada equipo se salta la del otro", () => {
  const c = cargarDatos();
  const sig = (id, equipo) => siguienteEnRuta(c, id, equipo).id;
  assert.equal(sig("el-manual-de-verdad", null), "modo-pro-del-movil");
  assert.equal(sig("el-manual-de-verdad", "movil"), "modo-pro-del-movil", "con móvil, desde El modo manual abierta con el buscador");
  assert.equal(sig("el-manual-de-verdad", "camara"), "raw-y-jpeg", "con cámara se salta el modo Pro");
  assert.equal(sig("modo-pro-del-movil", "camara"), "raw-y-jpeg", "con cámara, desde el modo Pro abierto con el buscador");
  assert.equal(sig("filtros-nd", "movil"), "modo-pro-del-movil", "con móvil, Experto empieza por el modo Pro");
  assert.equal(sig("raw-y-jpeg", null), "horquillado-y-hdr");
  assert.equal(sig("horquillado-y-hdr", null), "polarizador");
  assert.equal(sig("polarizador", null), "fotografia-nocturna");
});

prueba("lecciones: «Siguiente» en Experto con las dos de la tanda 10: Estrellas lleva a la hiperfocal y esta al flash, y con móvil se saltan las dos", () => {
  const c = cargarDatos();
  const sig = (id, equipo) => siguienteEnRuta(c, id, equipo).id;
  assert.equal(sig("astrofotografia", null), "hiperfocal-y-apilado");
  assert.equal(sig("astrofotografia", "camara"), "hiperfocal-y-apilado");
  assert.equal(sig("astrofotografia", "movil"), "distancia-altura-y-formato", "con móvil se saltan las dos, que son de cámara");
  assert.equal(sig("hiperfocal-y-apilado", null), "flash-fuera-de-la-camara");
  assert.equal(sig("hiperfocal-y-apilado", "movil"), "distancia-altura-y-formato", "con móvil, desde la hiperfocal abierta con el buscador");
  assert.equal(sig("flash-fuera-de-la-camara", null), "distancia-altura-y-formato");
});

prueba("lecciones: «Siguiente» se salta lo que no es para tu equipo, también desde una lección de otro equipo abierta con el buscador", () => {
  const c = cargarDatos();
  assert.equal(siguienteEnRuta(c, "luz-dura-y-luz-suave", "camara").id, "atardecer-y-amanecer", "con cámara se salta El móvil");
  assert.equal(siguienteEnRuta(c, "luz-dura-y-luz-suave", "movil").id, "toca-para-enfocar-y-exponer");
  const m = siguienteEnRuta(c, "fotografia-de-paisaje", "movil");
  assert.equal(m.id, "distancias-focales", "con móvil, el nivel medio empieza en Objetivos");
  assert.equal(m.cambiaNivel, true);
  assert.equal(siguienteEnRuta(c, "la-rueda-de-modos", "movil").id, "distancias-focales", "desde una de cámara abierta con el buscador");
  assert.equal(siguienteEnRuta(c, "filtros-nd", "movil").id, "modo-pro-del-movil", "con móvil, el nivel experto empieza en El modo Pro del móvil (antes de la tanda 9, en RAW y color)");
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

prueba("lecciones: todasLasLecciones da id y revisión de cada una, en el orden de la ruta, y la revisión es «» si la lección no la tiene", () => {
  const c = cargarDatos();
  const lista = todasLasLecciones(c);
  assert.deepEqual(lista.map((l) => l.id), rutaPorNiveles(c, null).flatMap((n) => n.lecciones.map((l) => l.id)), "en el orden de la ruta");
  assert.equal(lista.length, 31);
  assert.ok(lista.length > 15);
  lista.forEach((l) => assert.deepEqual(Object.keys(l).sort(), ["id", "revision"]));
  c.lecciones.porId["la-rueda-de-modos"].revision = "2026-12-01";
  assert.equal(todasLasLecciones(c).find((l) => l.id === "la-rueda-de-modos").revision, "2026-12-01");
  assert.equal(rutaPorNiveles(c, null)[1].lecciones[0].revision, "2026-12-01");
  delete c.lecciones.porId["fotografia-macro"].revision;
  assert.equal(todasLasLecciones(c).find((l) => l.id === "fotografia-macro").revision, "");
});

prueba("lecciones: los textos con huecos se rellenan sin interpretar los símbolos de sustitución", () => {
  const c = cargarDatos();
  assert.equal(textoProgreso(c, 2, 4), "2 de 4 vistas");
  assert.equal(textoResultados(c, 3), "Lecciones: 3");
  assert.equal(textoNivel(c, 2), "Nivel 2");
  assert.equal(textoSiguienteNivel(c, "Medio"), "Siguiente nivel: Medio");
  assert.equal(textoSiguienteNivel(c, "$& {nivel}"), "Siguiente nivel: $& {nivel}", "sin interpretar símbolos de sustitución");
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

prueba("la portada recomienda desde el nivel elegido y según el equipo", () => {
  const config = cargarDatos();
  for (const equipo of ["camara", "movil", null]) {
    const niveles = rutaPorNiveles(config, equipo);
    for (const [i, nivel] of niveles.entries()) {
      const vistas = new Set();
      const paso = () => recomendacion(niveles, nivel.id, id => vistas.has(id));
      assert.equal(paso().accion, "empezar");
      for (const tramo of niveles.slice(i)) {
        for (const fila of tramo.lecciones) {
          const actual = paso();
          assert.equal(actual.nivel.id, tramo.id);
          assert.equal(actual.leccion.id, fila.id);
          assert.equal(actual.accion, vistas.size ? "continuar" : "empezar");
          vistas.add(fila.id);
        }
      }
      assert.equal(paso().accion, "repasar");
      assert.equal(paso().leccion.id, nivel.lecciones[0].id);
      vistas.delete(nivel.lecciones[0].id);
      assert.equal(paso().leccion.id, nivel.lecciones[0].id);
    }
  }
});

prueba("la portada omite niveles vacíos y tolera una ruta sin lecciones", () => {
  const niveles = rutaPorNiveles(cargarDatos(), "camara");
  niveles[0].lecciones = [];
  assert.equal(recomendacion(niveles, "empiezo", () => false).nivel.id, "defiendo");
  assert.equal(recomendacion([], "empiezo", () => false), null);
});
