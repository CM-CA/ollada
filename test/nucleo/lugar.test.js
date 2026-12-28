// Pruebas del módulo de lugar. Se ejecutan con: npm test (o npx vitest run).
// Mismas comprobaciones que test/lugar.test.cjs, pero sobre la lógica nueva (src/).
import assert from "node:assert/strict";
import { it } from "vitest";
import * as NucleoLugar from "../../src/nucleo/lugar.js";
import * as Nominatim from "../../src/proveedores/nominatim.js";
import * as Geocodificacion from "../../src/proveedores/geocodificacion.js";
import * as Gps from "../../src/proveedores/gps.js";

// El lugar está repartido: núcleo (coordenadas, distancia, último lugar), proveedores (Nominatim, geocodificación) y GPS.
// Aquí se prueban juntos, como un solo objeto.
const L = { ...NucleoLugar, ...Nominatim, ...Geocodificacion, ...Gps };

const prueba = it;

prueba("nombre de ciudad desde Nominatim: ciudad y región", () => {
  const r = { address: { city: "Vigo", county: "Pontevedra", state: "Galicia", country: "España" } };
  assert.equal(L.nombreDesdeRespuesta(r), "Vigo, Galicia");
});

prueba("nombre desde Nominatim: pueblos, aldeas y municipios", () => {
  assert.equal(L.nombreDesdeRespuesta({ address: { town: "Baiona", state: "Galicia" } }), "Baiona, Galicia");
  assert.equal(L.nombreDesdeRespuesta({ address: { village: "Cangas", state: "Galicia" } }), "Cangas, Galicia");
  assert.equal(L.nombreDesdeRespuesta({ address: { municipality: "Nigrán" } }), "Nigrán");
});

prueba("nombre desde Nominatim: sin duplicar cuando ciudad y región coinciden", () => {
  assert.equal(L.nombreDesdeRespuesta({ address: { city: "Madrid", state: "Madrid" } }), "Madrid");
});

prueba("nombre desde Nominatim: sin población o con error devuelve null", () => {
  assert.equal(L.nombreDesdeRespuesta({ address: { country: "España" } }), null);
  assert.equal(L.nombreDesdeRespuesta({ error: "Unable to geocode" }), null);
  assert.equal(L.nombreDesdeRespuesta(null), null);
});

prueba("búsqueda: resultados con nombre, detalle, texto y coordenadas", () => {
  const json = { results: [
    { name: "Vigo", latitude: 42.23282, longitude: -8.72264, country: "España", admin1: "Galicia", admin2: "Pontevedra" },
    { name: "Vigo", latitude: 42.23282, longitude: -8.72264, country: "España", admin1: "Galicia", admin2: "Pontevedra" },
    { name: "Vigo", latitude: 38.0, longitude: -121.0, country: "Estados Unidos", admin1: "California" }
  ] };
  const r = L.resultadosDesdeRespuesta(json);
  assert.equal(r.length, 2, "debería quitar el duplicado");
  assert.equal(r[0].nombre, "Vigo");
  assert.equal(r[0].detalle, "Pontevedra, Galicia, España");
  assert.equal(r[0].texto, "Vigo, Galicia, España");
  assert.equal(r[0].lat, 42.23282);
  assert.equal(r[1].texto, "Vigo, California, Estados Unidos");
});

prueba("búsqueda: sin resultados o respuesta vacía da lista vacía", () => {
  assert.deepEqual(L.resultadosDesdeRespuesta({}), []);
  assert.deepEqual(L.resultadosDesdeRespuesta({ generationtime_ms: 1 }), []);
  assert.deepEqual(L.resultadosDesdeRespuesta(null), []);
});

prueba("búsqueda: descarta resultados sin coordenadas", () => {
  assert.equal(L.resultadosDesdeRespuesta({ results: [{ name: "X" }] }).length, 0);
});

prueba("las direcciones de los servicios están bien formadas y redondean las coordenadas", () => {
  const u = new URL(L.urlNombre(42.2328211, -8.7226444));
  assert.equal(u.host, "nominatim.openstreetmap.org");
  assert.equal(u.searchParams.get("lat"), "42.233");
  assert.equal(u.searchParams.get("lon"), "-8.723");
  assert.equal(u.searchParams.get("accept-language"), "es");
  const b = new URL(L.urlBusqueda("A Coruña"));
  assert.equal(b.host, "geocoding-api.open-meteo.com");
  assert.equal(b.searchParams.get("name"), "A Coruña");
  assert.equal(b.searchParams.get("language"), "es");
});

prueba("distancia: Vigo-Pontevedra unos 25 km, mismo punto 0", () => {
  const vigo = { lat: 42.2328, lon: -8.7226 }, pont = { lat: 42.4338, lon: -8.6476 };
  const d = L.distanciaKm(vigo, pont);
  assert.ok(d > 20 && d < 26, "distancia " + d.toFixed(1));
  assert.equal(L.distanciaKm(vigo, vigo), 0);
});

prueba("sin almacenamiento (Node) cargar devuelve null y guardar no falla", () => {
  assert.equal(L.cargar(), null);
  L.guardar({ lat: 1, lon: 2 });
});

prueba("coordenadas de respaldo legibles", () => {
  assert.equal(L.coordenadas(42.2406, -8.7207), "42.24, -8.72");
});


// El almacenamiento (localStorage) es el mismo para todas las páginas de cm-ca.github.io (el blog, otras apps…): lo guardado no es de fiar.
const almacenCon = (valor) => ({ getItem: () => JSON.stringify(valor) });

prueba("cargar devuelve solo lat, lon, nombre (texto) y un origen conocido: lo demás se descarta", () => {
  const bueno = { lat: 42.23, lon: -8.72, nombre: "Vigo, Galicia", origen: "busqueda" };
  assert.deepEqual(L.cargar(almacenCon({ ...bueno, extra: "<script>x</script>" })), bueno);
  assert.deepEqual(L.cargar(almacenCon({ lat: 1, lon: 2, origen: "gps" })), { lat: 1, lon: 2, origen: "gps" });
});

prueba("cargar descarta coordenadas fuera de rango, que no sean números o un lugar que no es un objeto", () => {
  const malos = [{ lat: 91, lon: 0 }, { lat: -91, lon: 0 }, { lat: 0, lon: 181 }, { lat: 0, lon: -181 }, { lat: "42", lon: -8 }, { lat: 42, lon: null },
    { lat: 42 }, { lat: 1e999, lon: 0 }, null, "texto", 7, []];
  malos.forEach((m) => assert.equal(L.cargar(almacenCon(m)), null, "debía descartarse: " + JSON.stringify(m)));
});

prueba("cargar no deja pasar un nombre que no es texto, uno larguísimo ni un origen desconocido", () => {
  assert.equal(L.cargar(almacenCon({ lat: 1, lon: 2, nombre: { a: 1 } })).nombre, undefined);
  assert.equal(L.cargar(almacenCon({ lat: 1, lon: 2, nombre: ["x"] })).nombre, undefined);
  assert.equal(L.cargar(almacenCon({ lat: 1, lon: 2, nombre: "a".repeat(5000) })).nombre.length, 120);
  assert.equal(L.cargar(almacenCon({ lat: 1, lon: 2, origen: "<img src=x onerror=alert(1)>" })).origen, undefined);
  assert.equal(L.cargar(almacenCon({ lat: 1, lon: 2, origen: { a: 1 } })).origen, undefined);
});

// Lo que llega de fuera (respuestas de Nominatim y de la búsqueda, lo que se teclea) se acota antes de usarlo y de guardarlo.
prueba("nombre desde Nominatim: solo texto (una ciudad o una región que no lo sean no valen) y como mucho 120 caracteres", () => {
  assert.equal(L.nombreDesdeRespuesta({ address: { city: { a: 1 }, state: "Galicia" } }), null);
  assert.equal(L.nombreDesdeRespuesta({ address: { city: ["Vigo"], state: "Galicia" } }), null);
  assert.equal(L.nombreDesdeRespuesta({ address: { city: "Vigo", state: { a: 1 } } }), "Vigo");
  assert.equal(L.nombreDesdeRespuesta({ address: { city: 5, town: "Baiona" } }), "Baiona", "si la primera opción no es texto, se mira la siguiente");
  assert.equal(L.nombreDesdeRespuesta({ address: "<img src=x>" }), null);
  const largo = L.nombreDesdeRespuesta({ address: { city: "Z".repeat(3e6), state: "W" } });
  assert.ok(largo.length <= 120, "largo: " + largo.length);
});

prueba("buscar ciudad: del texto escrito solo se manda lo que cabe en un nombre de ciudad (100 caracteres)", () => {
  const u = new URL(L.urlBusqueda("A".repeat(100000)));
  assert.equal(u.searchParams.get("name").length, 100);
  assert.ok(u.href.length < 400, "la dirección mide " + u.href.length);
  assert.equal(new URL(L.urlBusqueda("  Vigo  ")).searchParams.get("name"), "Vigo", "sin espacios sobrantes");
});

prueba("guardar un lugar: el nombre se recorta a 120 caracteres y lo que no es texto no se guarda", () => {
  let guardado = null;
  const almacen = { setItem: (k, v) => { guardado = JSON.parse(v); } };
  L.guardar({ lat: 1, lon: 2, nombre: "Y".repeat(3e6), origen: "gps" }, almacen);
  assert.equal(guardado.nombre.length, 120);
  L.guardar({ lat: 1, lon: 2, nombre: { a: 1 }, origen: "gps", extra: "x" }, almacen);
  assert.deepEqual(guardado, { lat: 1, lon: 2, origen: "gps" });
});

prueba("resultados de la búsqueda: solo nombres de texto, coordenadas reales, textos de 120 caracteres como mucho y no más de 10 resultados", () => {
  const r = L.resultadosDesdeRespuesta({ results: [
    { name: { a: 1 }, latitude: 1, longitude: 2 },
    { name: "Lejos", latitude: 1e9, longitude: 0 },
    { name: "Texto", latitude: "42", longitude: "-8" },
    { name: "Vigo", latitude: 42.2, longitude: -8.7, country: { x: 1 }, admin1: "Galicia", admin2: ["x"] },
    { name: "L".repeat(5000), latitude: 1, longitude: 2, admin1: "R".repeat(5000) }
  ] });
  assert.deepEqual(r.map((x) => x.nombre.length), [4, 120]);
  assert.equal(r[0].nombre, "Vigo");
  assert.equal(r[0].detalle, "Galicia");
  assert.equal(r[0].texto, "Vigo, Galicia");
  assert.ok(r[1].detalle.length <= 120 && r[1].texto.length <= 120);
  const mil = Array.from({ length: 1000 }, (_, i) => ({ name: "Ciudad " + i, latitude: 42, longitude: -8 }));
  assert.equal(L.resultadosDesdeRespuesta({ results: mil }).length, 10);
  ["texto", 5, { length: 1e9, 0: { name: "x" } }, null, true].forEach((x) => assert.deepEqual(L.resultadosDesdeRespuesta({ results: x }), [], "results = " + JSON.stringify(x)));
});

prueba("el mismo nombre breve en el mapa y en el plan, incluidos alias con comas", () => {
  assert.equal(L.nombreVisible("Vigo, Comunidad Autónoma de Galicia, España"), "Vigo, Galicia");
  assert.equal(L.nombreVisible("O Castro, muralla, oeste"), "O Castro, muralla, oeste");
  assert.equal(L.nombreVisible("42.23, -8.72"), "42.23, -8.72");
});

prueba("el nombre de la calle no incluye el portal ni se inventa una vía", () => {
  assert.equal(Nominatim.calleDesdeRespuesta({address:{road:"Rúa de Venezuela",house_number:"23",city:"Vigo"}}),"Rúa de Venezuela, Vigo");
  assert.equal(Nominatim.calleDesdeRespuesta({address:{road:[],city:"Vigo"}}),null);
  assert.equal(Nominatim.calleDesdeRespuesta({address:{pedestrian:"Praza",town:"Praza"}}),"Praza");
  assert.equal(Nominatim.calleDesdeRespuesta(null),null);
});
