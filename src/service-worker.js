/*
 * Service worker de la app (plantilla). Al compilar, scripts/pwa.mjs rellena la versión, la huella de la app y la lista de archivos
 * (las tres constantes de abajo) y lo escribe como dist/sw.js. No es un módulo de la app: lo carga el navegador por su cuenta.
 *
 * Qué hace:
 *  - Al instalarse guarda en caché TODOS los archivos de la app (página, JS, CSS, imágenes, iconos). Con eso abre sin red.
 *  - Sirve esos archivos desde la caché (así la página y sus archivos siempre son de la misma versión).
 *  - NO toca las peticiones a otros sitios (previsión, nombre del lugar…): esas las gestiona la propia app.
 *  - Una versión nueva se instala en segundo plano y ESPERA: no sustituye a la actual hasta que la persona
 *    pulsa «Actualizar» en el aviso de la app (mensaje «saltar-espera»). Así nunca cambia la app a medio uso
 *    ni queda una mezcla de archivos viejos y nuevos.
 *  - A quien le pregunte (mensaje «version») le dice la huella de la app de esta versión. La app la compara con la suya: si es la misma,
 *    solo han cambiado las lecciones y no se avisa; el service worker espera y entra solo la próxima vez que se abra la app.
 */
"use strict";

const VERSION = "__VERSION__";
const APP = "__APP__"; // la huella de la app (sin las lecciones); la comparan la app y el service worker nuevo
const ARCHIVOS = __ARCHIVOS__; // relativos a este archivo
const PREFIJO = "luz-y-foto-";
const CACHE = PREFIJO + VERSION;
const PAGINA = new URL("index.html", self.location).href;
const ASSETS = new URL("assets/", self.location).href;
const RETENIDAS = new URL("__ollada/versiones-anteriores", self.location).href;
let solicitante = null;

async function anteriores(cache) {
  const registro = await cache.match(RETENIDAS);
  return registro ? registro.json() : null;
}

async function ventanas() {
  const clientes = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  return clientes.filter(c => c.url.startsWith(self.registration.scope));
}

// Solo se eliminan las cachés que esta activación conservó de forma explícita.
// Una nueva instalación en segundo plano puede tener ya su propia caché.
async function liberarAnteriores() {
  const cache = await caches.open(CACHE);
  const registro = await anteriores(cache);
  if (!registro) return;
  const abiertas = await ventanas();
  if (abiertas.some(c => registro.clientes.includes(c.id))) return;
  await Promise.all(registro.claves.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k)));
  await cache.delete(RETENIDAS);
}

self.addEventListener("install", (evento) => {
  // cache: "reload" evita copiar de la caché del navegador una versión vieja de un archivo
  evento.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: "reload" }))))
      // Si falta o falla un archivo, la instalación se descarta entera y no se deja una caché vacía
      .catch((e) => caches.delete(CACHE).then(() => { throw e; }))
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil((async () => {
    const claves = (await caches.keys()).filter(k => k.startsWith(PREFIJO) && k !== CACHE);
    if (claves.length) {
      // La pestaña que pidió actualizar se recargará. Las demás pueden seguir
      // necesitando módulos diferidos de la versión con la que se abrieron.
      const clientes = (await ventanas()).filter(c => c.id !== solicitante).map(c => c.id);
      if (clientes.length) {
        const cache = await caches.open(CACHE);
        await cache.put(RETENIDAS, new Response(JSON.stringify({ claves, clientes })));
      } else {
        await Promise.all(claves.map(k => caches.delete(k)));
      }
    }
    await self.clients.claim();
  })());
});

async function actualizarCliente(cliente) {
  // Una pestaña con el código anterior a la beta puede seguir enviando
  // «saltar-espera» al worker que ya está activo. La pulsación es explícita.
  const cache = await caches.open(CACHE);
  const registro = await anteriores(cache);
  if (registro?.clientes.includes(cliente?.id) && cliente?.navigate) {
    await cliente.navigate(cliente.url);
    return;
  }
  solicitante ??= cliente?.id ?? null;
  await self.skipWaiting();
}

self.addEventListener("message", (evento) => {
  const tipo = evento.data && evento.data.tipo;
  if (tipo === "saltar-espera") {
    evento.waitUntil(actualizarCliente(evento.source));
  } else if (tipo === "liberar-anteriores" && evento.source?.url?.startsWith(self.registration.scope)) {
    // Volver a una PWA ya abierta no provoca una navegación. Liberar solo
    // las cachés que quedaron retenidas, nunca la actual ni la que se instala.
    evento.waitUntil(liberarAnteriores());
  } else if (tipo === "version") {
    // La respuesta va por el canal que manda quien pregunta (así no depende de cuál sea la página ni de quién controle a quién)
    const puerto = evento.ports && evento.ports[0];
    if (puerto) puerto.postMessage({ app: APP });
  }
});

self.addEventListener("fetch", (evento) => {
  const q = evento.request;
  if (q.method !== "GET" || new URL(q.url).origin !== self.location.origin) return;
  evento.respondWith(responder(q));
  if (q.mode === "navigate") evento.waitUntil(liberarAnteriores());
});

async function responder(q) {
  const cache = await caches.open(CACHE);
  // Cualquier dirección de la app (con o sin «index.html», con o sin «?…») abre la misma página
  const guardada = await cache.match(q.mode === "navigate" ? PAGINA : q);
  if (guardada) return guardada;
  // Únicamente recursos con hash de compilación. Nunca HTML, manifiestos
  // ni otros archivos sin versión: las nuevas pestañas usan siempre la app actual.
  if (q.mode !== "navigate" && q.url.startsWith(ASSETS) && /-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/.test(q.url.slice(ASSETS.length))) {
    const registro = await anteriores(cache);
    for (const clave of registro?.claves ?? []) {
      const antigua = await caches.match(q, { cacheName: clave });
      if (antigua) return antigua;
    }
  }
  return fetch(q); // algo que no es de la app: tal cual (si no hay red, falla como siempre)
}
