/* global __OLLADA_APP__ */
import { preguntarHuella, esCambioDeLaApp } from "../nucleo/actualizacion.js";

/*
 * Registro del service worker y aviso de «hay una versión nueva».
 *
 * El navegador baja en segundo plano el service worker nuevo cuando la app lo ha cambiado; queda «esperando» y
 * no sustituye al actual por su cuenta. Aquí se detecta ese caso y se enseña el aviso; solo cuando la persona
 * pulsa «Actualizar» se le dice al nuevo que tome el relevo y se recarga la página (una sola vez).
 * El aviso solo sale si la versión nueva es de la APP: se le pregunta al service worker nuevo su huella de la app (la de todo menos las
 * lecciones) y se compara con la de esta página. Si solo cambiaron lecciones no hay aviso: ese service worker espera y entra solo la próxima
 * vez que se abra la app, sin cambiar nada a medio uso (y entonces Aprender enseña qué lecciones son nuevas o están actualizadas).
 * Si el navegador no admite service workers o el registro falla, la app funciona igual, solo que sin uso sin conexión
 * (el panel de instalación indica si está disponible).
 */
export const version = $state({ nueva: false, actualizando: false, sinConexion: "preparando" });

// La huella de la app de esta página (la pone Vite al compilar); en desarrollo no hay y cualquier versión nueva se avisa
const HUELLA_PROPIA = typeof __OLLADA_APP__ === "undefined" ? null : __OLLADA_APP__;

let esperando = null;      // el service worker nuevo, a la espera de que se pulse «Actualizar»
let consultado = null;     // el service worker en espera al que ya se le ha preguntado (para no preguntar dos veces por el mismo)
let recargando = false;
let recargaDisponible = false; // otra pestaña ya activó la nueva versión

export function registrarServiceWorker(base = import.meta.env.BASE_URL) {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    version.sinConexion = "noDisponible";
    return Promise.resolve(null);
  }
  const urlPropia = new URL(base + "sw.js", location.href).href;
  const comprobarControl = () => {
    if (navigator.serviceWorker.controller?.scriptURL === urlPropia) version.sinConexion = "lista";
  };
  comprobarControl();
  let controlador = navigator.serviceWorker.controller;

  const avisarSiHayNuevo = (reg) => {
    // Solo es una actualización si la página la controla el service worker ACTIVO de este mismo registro y hay otro esperando.
    // Si no controla ninguno es la primera instalación; y si controla el de otra web del mismo dominio (el del blog, en la raíz,
    // alcance «/») también lo es: el de la app aún no está activo y no hay nada que actualizar.
    const controla = navigator.serviceWorker.controller;
    if (reg.waiting && reg.active && controla && controla.scriptURL === reg.active.scriptURL && consultado !== reg.waiting) {
      const nuevo = reg.waiting;
      consultado = nuevo;
      preguntarHuella(nuevo).then((huella) => {
        // Si en lo que contestaba llegó otro más nuevo, vale el nuevo (a ese se le preguntará por su cuenta)
        if (esCambioDeLaApp(HUELLA_PROPIA, huella) && reg.waiting === nuevo) { esperando = nuevo; version.nueva = true; }
      });
    }
  };

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    comprobarControl();
    const anterior = controlador;
    controlador = navigator.serviceWorker.controller;
    if (recargando) return;
    if (version.actualizando) {
      recargando = true;
      location.reload();
    } else if (anterior?.scriptURL === urlPropia && controlador?.scriptURL === urlPropia && anterior !== controlador) {
      // Otra pestaña actualizó. No recargar esta: puede estar editando una salida.
      esperando = null;
      recargaDisponible = true;
      version.nueva = true;
    }
  });

  return navigator.serviceWorker.register(base + "sw.js", { scope: base }).then((reg) => {
    if (!reg) { version.sinConexion = "noDisponible"; return null; } // algunos navegadores con los service workers bloqueados no fallan: no devuelven nada
    comprobarControl();
    const vigilarInstalacion = (worker) => {
      if (!worker) return;
      const comprobar = () => {
        if (worker.state === "redundant" && version.sinConexion !== "lista") version.sinConexion = "noDisponible";
      };
      worker.addEventListener("statechange", comprobar);
      comprobar();
    };
    vigilarInstalacion(reg.installing);
    avisarSiHayNuevo(reg);
    reg.addEventListener("updatefound", () => {
      const nuevo = reg.installing;
      vigilarInstalacion(nuevo);
      if (nuevo) nuevo.addEventListener("statechange", () => { if (nuevo.state === "installed") avisarSiHayNuevo(reg); });
    });
    // Se busca una versión nueva al volver a la app (el móvil la deja abierta días) y cada hora
    const liberar = () => {
      const controla = navigator.serviceWorker.controller;
      if (controla?.scriptURL === urlPropia) {
        try { controla.postMessage({tipo:"liberar-anteriores"}); } catch { /* el worker pudo cambiar */ }
      }
    };
    const buscar = () => { liberar(); reg.update().catch(() => {}); };
    // Incluso sin navegar ni recargar, una pestaña anterior puede haberse cerrado.
    liberar();
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") buscar(); });
    setInterval(buscar, 60 * 60 * 1000);
    return reg;
  }).catch(() => { if (version.sinConexion !== "lista") version.sinConexion = "noDisponible"; return null; });
}

export function actualizar() {
  if (recargaDisponible) {
    version.actualizando = true;
    recargando = true;
    location.reload();
    return;
  }
  if (!esperando) return;
  version.actualizando = true;
  esperando.postMessage({ tipo: "saltar-espera" });
}
