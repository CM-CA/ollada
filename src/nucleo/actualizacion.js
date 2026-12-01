/*
 * Cuando el navegador deja un service worker nuevo «esperando», la app decide si es una versión nueva DE LA APP (y avisa) o solo de contenido,
 * es decir, lecciones (y no avisa). Se le pregunta al service worker nuevo su huella de la app (la de todo lo que no es una lección, que calcula
 * scripts/pwa.mjs al compilar) y se compara con la de esta página.
 * Ante la duda se avisa: sin respuesta, sin huella propia (desarrollo) o con una huella distinta.
 */

// Lo que se espera la respuesta del service worker antes de darlo por mudo
export const ESPERA_HUELLA_MS = 3000;

/** Le pregunta su huella de la app a un service worker. Devuelve el texto de la huella, o null si no contesta a tiempo o contesta algo raro. */
export function preguntarHuella(sw, espera = ESPERA_HUELLA_MS) {
  return new Promise((resolver) => {
    let canal = null, hecho = false, temporizador = null;
    const fin = (huella) => {
      if (hecho) return;
      hecho = true;
      clearTimeout(temporizador);
      try { if (canal) canal.port1.close(); } catch (e) { /* ya cerrado */ }
      resolver(huella);
    };
    temporizador = setTimeout(() => fin(null), espera);
    try {
      canal = new MessageChannel();
      canal.port1.onmessage = (e) => fin(e && e.data && typeof e.data.app === "string" && e.data.app ? e.data.app : null);
      sw.postMessage({ tipo: "version" }, [canal.port2]);
    } catch (e) { fin(null); }
  });
}

/** Si hay que avisar de una versión nueva: sí, salvo que se sepa con seguridad que la huella de la app es la misma. */
export function esCambioDeLaApp(propia, delNuevo) {
  return !(typeof propia === "string" && propia !== "" && propia === delNuevo);
}
