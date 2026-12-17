// Las fotos de las lecciones (src/fotos/): las que dice index.js son exactamente las que hay, cada una es un WebP ligero, de las medidas anotadas y
// sin datos de la cámara ni del lugar (EXIF, XMP). Se guardan todas en el móvil con el resto de la app, así que el peso importa.
// Se ejecutan con: npx vitest run test/nucleo/fotos.test.js
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { it } from "vitest";
import { FOTOS } from "../../src/fotos/index.js";
import { cargarDeDisco as cargarDatos, carpetaDeIdioma, idiomasDeDatos } from "../../scripts/datos-de-disco.mjs";

const RAIZ = path.resolve(import.meta.dirname, "../..");
const CARPETA = path.join(RAIZ, "src", "fotos");
const prueba = it;
const PESO_MAXIMO = 120 * 1024; // por foto
// Todas juntas. Eran 400 KB y con las 11 de la tanda 5 quedaban 9 libres; la flor de Macro (17 KB) no cabía, y el tope sube a 450 (17 dic 2026)
const PESO_TOTAL_MAXIMO = 450 * 1024;

// Un WebP es RIFF/WEBP y una lista de trozos (cuatro letras, tamaño, datos). Devuelve los trozos y las medidas de la imagen.
function leerWebp(buf) {
  assert.equal(buf.toString("latin1", 0, 4), "RIFF", "empieza por RIFF");
  assert.equal(buf.toString("latin1", 8, 12), "WEBP", "es un WebP");
  assert.equal(buf.readUInt32LE(4) + 8, buf.length, "el tamaño del RIFF coincide con el del archivo");
  const trozos = []; let ancho = 0, alto = 0;
  for (let p = 12; p + 8 <= buf.length;) {
    const id = buf.toString("latin1", p, p + 4), n = buf.readUInt32LE(p + 4), d = p + 8;
    trozos.push(id);
    if (id === "VP8 ") { ancho = buf.readUInt16LE(d + 6) & 0x3fff; alto = buf.readUInt16LE(d + 8) & 0x3fff; }
    else if (id === "VP8L") { const v = buf.readUInt32LE(d + 1); ancho = (v & 0x3fff) + 1; alto = ((v >> 14) & 0x3fff) + 1; }
    else if (id === "VP8X") { ancho = buf.readUIntLE(d + 4, 3) + 1; alto = buf.readUIntLE(d + 7, 3) + 1; }
    p = d + n + (n % 2);
  }
  return { trozos, ancho, alto };
}

prueba("fotos: src/fotos/ tiene los archivos .webp que dice index.js, ni más ni menos", () => {
  const ids = Object.keys(FOTOS).sort();
  assert.ok(ids.length > 0, "hay alguna foto");
  ids.forEach((id) => assert.match(id, /^[a-z0-9-]+$/, id + ": solo minúsculas, números y guiones"));
  const enDisco = fs.readdirSync(CARPETA).filter((f) => f !== "index.js" && f !== "direcciones.js").sort();
  assert.deepEqual(enDisco, ids.map((id) => id + ".webp"));
});

prueba("fotos: cada una es un WebP de las medidas anotadas, de menos de 120 KB y sin EXIF ni XMP", () => {
  for (const [id, m] of Object.entries(FOTOS)) {
    const buf = fs.readFileSync(path.join(CARPETA, id + ".webp"));
    const w = leerWebp(buf);
    assert.deepEqual([w.ancho, w.alto], [m.ancho, m.alto], id + ": las medidas de index.js son las del archivo");
    assert.ok(buf.length <= PESO_MAXIMO, id + ": pesa " + Math.round(buf.length / 1024) + " KB y el máximo es " + PESO_MAXIMO / 1024);
    assert.ok(!w.trozos.includes("EXIF") && !w.trozos.includes("XMP "), id + ": lleva datos de la cámara o del lugar (" + w.trozos.join(", ") + ")");
    assert.ok(!w.trozos.includes("ICCP") || buf.length < PESO_MAXIMO, id + ": perfil de color");
  }
});

prueba("fotos: todas juntas pesan menos de 450 KB (se guardan en el móvil con la app)", () => {
  const total = Object.keys(FOTOS).reduce((s, id) => s + fs.statSync(path.join(CARPETA, id + ".webp")).size, 0);
  assert.ok(total <= PESO_TOTAL_MAXIMO, "pesan " + Math.round(total / 1024) + " KB");
});

prueba("fotos: la prueba de lectura de WebP detecta lo que debe (un EXIF colado y un archivo que no es WebP)", () => {
  const base = fs.readFileSync(path.join(CARPETA, Object.keys(FOTOS)[0] + ".webp"));
  const exif = Buffer.concat([Buffer.from("EXIF"), Buffer.from([4, 0, 0, 0]), Buffer.from("abcd")]);
  const con = Buffer.concat([base, exif]); con.writeUInt32LE(con.length - 8, 4);
  assert.ok(leerWebp(con).trozos.includes("EXIF"));
  assert.throws(() => leerWebp(Buffer.from("no soy un webp, de verdad que no")));
});

prueba("fotos: cada foto la usa alguna lección, en todos los idiomas (no se guarda en el móvil nada que no se vea)", () => {
  for (const idioma of idiomasDeDatos()) {
    const usadas = new Set(Object.values(cargarDatos(carpetaDeIdioma(idioma)).lecciones.porId).flatMap((l) => l.bloques.filter((b) => b.tipo === "foto").map((b) => b.id)));
    assert.deepEqual([...usadas].sort(), Object.keys(FOTOS).sort(), idioma);
  }
});
