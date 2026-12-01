// La huella de la app (scripts/pwa.mjs, huellaApp): cambia con cualquier cambio de la app y NO cambia al subir o corregir lecciones.
// Con ella la app sabe si una versión nueva es de la app (avisa) o solo de contenido (no avisa). Ver docs/superpowers/specs/2026-12-01-novedades-lecciones-design.md.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { it } from "vitest";
import { huellaApp, CONTENIDO } from "../../scripts/pwa.mjs";

// Un «proyecto» de mentira con un archivo de cada clase
const BASE = {
  "index.html": "<html>", "package.json": "{\"version\":\"1.0.0\"}", "package-lock.json": "{}", "vite.config.mjs": "export default {}", "svelte.config.mjs": "export default {}",
  "scripts/pwa.mjs": "// pwa", "public/manifest.webmanifest": "{}", "public/icon-192.png": "png", "licencias/MIT.txt": "texto",
  "src/main.js": "main", "src/componentes/Nav.svelte": "nav", "src/nucleo/rutas.js": "rutas", "src/idioma/es.js": "textos", "src/estilos/aprender.css": "css",
  "src/dibujos/index.js": "dibujos", "src/dibujos/astro.js": "astro", "src/fotos/index.js": "fotos", "src/fotos/fuente.webp": "webp",
  "data/es/lecciones.json": "{}", "data/es/lecciones/fotografia-urbana.json": "{}", "data/en/lecciones/fotografia-urbana.json": "{}",
  "data/es/glosario.json": "{}", "data/es/dibujos.json": "{}", "data/en/lecciones.json": "{}",
  "data/es/comun.json": "{}", "data/es/perfil.json": "{}", "data/es/generos.json": "{}", "data/es/generos/atardecer.json": "{}", "data/es/recetas/comun.json": "{}"
};

function proyecto(cambios = {}) {
  const c = fs.mkdtempSync(path.join(os.tmpdir(), "huella-"));
  for (const [nombre, contenido] of Object.entries({ ...BASE, ...cambios })) {
    if (contenido === null) continue;
    fs.mkdirSync(path.dirname(path.join(c, nombre)), { recursive: true });
    fs.writeFileSync(path.join(c, nombre), contenido);
  }
  return c;
}
const h = (cambios) => huellaApp(proyecto(cambios));

it("es una huella de 12 caracteres y es la misma con el mismo contenido, esté donde esté", () => {
  assert.match(h({}), /^[0-9a-f]{12}$/);
  assert.equal(h({}), h({}));
});

it("no cambia al subir, corregir o quitar lecciones, fotos, dibujos o el glosario (es contenido)", () => {
  const base = h({});
  const contenido = {
    "data/es/lecciones/fotografia-urbana.json": "{\"cambio\":1}", "data/en/lecciones/fotografia-urbana.json": "{\"cambio\":1}",
    "data/es/lecciones/nueva.json": "{}", "data/es/lecciones.json": "{\"grupos\":[1]}", "data/en/lecciones.json": "{\"grupos\":[1]}",
    "data/es/glosario.json": "{\"nuevo\":1}", "data/es/dibujos.json": "{\"nuevo\":1}",
    "src/dibujos/index.js": "otro", "src/dibujos/nuevo.js": "x", "src/fotos/index.js": "otra", "src/fotos/fuente.webp": "otra foto", "src/fotos/nueva.webp": "x"
  };
  for (const [archivo, texto] of Object.entries(contenido)) assert.equal(h({ [archivo]: texto }), base, archivo);
  assert.equal(h({ "src/fotos/fuente.webp": null }), base, "quitar una foto");
  assert.equal(h({ "data/es/lecciones/fotografia-urbana.json": null }), base, "quitar una lección");
  assert.equal(h({ "docs/diseno.md": "x", "test/x.js": "y", "README.md": "z", ".github/workflows/static.yml": "w", "scripts/validar-datos.mjs": "v" }), base, "docs, pruebas, README, Actions y otros scripts no son la app");
});

it("cambia con cualquier cambio del código, la página, los estilos, los textos, la configuración y los datos que no son lecciones", () => {
  const base = h({});
  const app = {
    "src/main.js": "otro", "src/componentes/Nav.svelte": "otro", "src/nucleo/rutas.js": "otro", "src/idioma/es.js": "otros textos", "src/estilos/aprender.css": "otro",
    "src/componentes/Nuevo.svelte": "x", "index.html": "<html lang=en>", "public/manifest.webmanifest": "{\"a\":1}", "public/icon-192.png": "otro", "licencias/MIT.txt": "otra",
    "package.json": "{\"version\":\"1.1.0\"}", "package-lock.json": "{\"a\":1}", "vite.config.mjs": "export default { a: 1 }", "svelte.config.mjs": "export default { a: 1 }", "scripts/pwa.mjs": "// otra",
    "data/es/comun.json": "{\"a\":1}", "data/es/perfil.json": "{\"a\":1}", "data/es/generos.json": "{\"a\":1}", "data/es/generos/atardecer.json": "{\"a\":1}", "data/es/recetas/comun.json": "{\"a\":1}",
    "data/fr/comun.json": "{}"
  };
  for (const [archivo, texto] of Object.entries(app)) assert.notEqual(h({ [archivo]: texto }), base, archivo);
  assert.notEqual(h({ "src/main.js": null }), base, "quitar un archivo de la app");
});

it("el nombre del archivo también cuenta, y un cambio de contenido y otro de la app juntos sí cambian la huella", () => {
  assert.notEqual(h({ "src/main.js": null, "src/principal.js": "main" }), h({}), "mismo texto con otro nombre");
  assert.notEqual(h({ "src/main.js": "otro", "src/fotos/fuente.webp": "otra foto" }), h({}));
});

it("las rutas de contenido son una lista corta y cada una se comprueba arriba", () => {
  assert.equal(CONTENIDO.length, 3);
  [["data/es/lecciones/a.json", true], ["data/en/lecciones.json", true], ["data/es/glosario.json", true], ["data/es/dibujos.json", true], ["src/dibujos/x.js", true], ["src/fotos/x.webp", true],
    ["data/es/perfil.json", false], ["data/es/recetas/comun.json", false], ["src/componentes/Dibujo.svelte", false], ["src/nucleo/lecciones.js", false], ["data/es/lecciones-extra.json", false]]
    .forEach(([ruta, esContenido]) => assert.equal(CONTENIDO.some((r) => r.test(ruta)), esContenido, ruta));
});

it("sin alguna de las carpetas (un proyecto pequeño) no falla", () => {
  const c = fs.mkdtempSync(path.join(os.tmpdir(), "huella-vacio-"));
  fs.writeFileSync(path.join(c, "index.html"), "<html>");
  assert.match(huellaApp(c), /^[0-9a-f]{12}$/);
});
