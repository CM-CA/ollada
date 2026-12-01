// Plugin de Vite que escribe el service worker (dist/sw.js) al compilar.
//
// Parte de la plantilla src/service-worker.js y le pone dos cosas:
//   - la lista de archivos de dist/ que debe guardar en caché (todos menos el propio sw.js), y
//   - una versión, que es una huella de esos archivos: si cambia cualquiera, cambia el sw.js,
//     el navegador lo detecta y la app avisa de que hay una versión nueva.
// Además lleva la «huella de la app»: la de todo lo que NO es una lección (ver huellaApp). Cuando solo se suben o se corrigen lecciones la
// huella de la app no cambia, y la app sabe que esa versión nueva no necesita el aviso «Hay una versión nueva».
// Se hizo a mano en vez de con vite-plugin-pwa: la plantilla son 50 líneas que se leen enteras y no depende de Workbox.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const plantilla = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "service-worker.js");

function archivosDe(carpeta, relativa = "") {
  return fs.readdirSync(path.join(carpeta, relativa), { withFileTypes: true }).flatMap((e) => {
    const ruta = path.posix.join(relativa, e.name);
    return e.isDirectory() ? archivosDe(carpeta, ruta) : [ruta];
  });
}

// Lo que cambia al subir o corregir lecciones: no cuenta como un cambio de la app (la lista corta del diseño, probada en test/nucleo/huella-app.test.js).
// Los datos de las lecciones (cada idioma), el glosario y los textos de los dibujos, el código de los dibujos y las fotos de las lecciones.
export const CONTENIDO = [
  /^data\/[^/]+\/lecciones\//, /^data\/[^/]+\/(lecciones|glosario|dibujos)\.json$/, /^src\/(dibujos|fotos)\//
];
// Lo demás que hace que la app sea la que es: el código, la página, los iconos, las licencias, la configuración y los datos que no son lecciones
const DE_LA_APP = ["src", "public", "data", "licencias", "index.html", "package.json", "package-lock.json", "vite.config.mjs", "svelte.config.mjs", "scripts/pwa.mjs"];

// La huella (12 caracteres) de la app: un hash de los archivos del proyecto que son de la app, sin los de contenido. Se calcula sobre las fuentes
// (en la carpeta compilada no se distingue una lección del resto del JavaScript). No depende de la carpeta ni de la hora.
export function huellaApp(raiz) {
  const archivos = DE_LA_APP.flatMap((e) => {
    const ruta = path.join(raiz, e);
    if (!fs.existsSync(ruta)) return [];
    return fs.statSync(ruta).isDirectory() ? archivosDe(raiz, e) : [e];
  }).filter((a) => !CONTENIDO.some((r) => r.test(a))).sort();
  const huella = crypto.createHash("sha256");
  archivos.forEach((a) => huella.update(a).update("\0").update(fs.readFileSync(path.join(raiz, a))).update("\0"));
  return huella.digest("hex").slice(0, 12);
}

// Devuelve el texto del service worker para los archivos de `carpeta`. `app` es la huella de la app (huellaApp); si no se da, vale la versión:
// cualquier cambio cuenta como un cambio de la app y se avisa (ante la duda, se informa).
export function construirServiceWorker(carpeta, app) {
  const archivos = archivosDe(carpeta).filter((a) => a !== "sw.js" && !a.endsWith(".map")).sort();
  const huella = crypto.createHash("sha256");
  archivos.forEach((a) => huella.update(a).update("\0").update(fs.readFileSync(path.join(carpeta, a))).update("\0"));
  const version = huella.digest("hex").slice(0, 12);
  const texto = fs.readFileSync(plantilla, "utf8");
  // Cada marcador debe aparecer exactamente una vez (si no, algo de la plantilla se ha roto o se sustituiría un comentario)
  for (const marcador of ["__VERSION__", "__ARCHIVOS__", "__APP__"])
    if (texto.split(marcador).length !== 2) throw new Error("En la plantilla del service worker, " + marcador + " debe aparecer exactamente una vez");
  const huellaDeLaApp = typeof app === "string" && app ? app : version;
  return {
    version, app: huellaDeLaApp, archivos,
    texto: texto.replace('"__VERSION__"', JSON.stringify(version)).replace('"__APP__"', JSON.stringify(huellaDeLaApp)).replace("__ARCHIVOS__", JSON.stringify(archivos, null, 2))
  };
}

// `app`: la huella de la app (huellaApp(raiz)); vite.config.mjs la calcula una vez y la pasa aquí y a la app.
export function servicioSinConexion({ app } = {}) {
  return {
    name: "service-worker",
    apply: "build",
    // writeBundle: ya están en dist/ los archivos compilados y los de public/
    writeBundle(opciones) {
      const carpeta = opciones.dir;
      const { version, archivos, texto } = construirServiceWorker(carpeta, app);
      fs.writeFileSync(path.join(carpeta, "sw.js"), texto);
      this.info("service worker: versión " + version + (app ? " (app " + app + ")" : "") + ", " + archivos.length + " archivos en caché");
    }
  };
}
