/*
 * Ubicación del dispositivo: la que da el navegador (GPS o red). Se queda en el dispositivo.
 * Rechaza con { codigo: "denegado" | "tiempo" | "no-disponible" }.
 */
function posicionGps(opciones) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return reject({ codigo: "no-disponible" });
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => reject({ codigo: e.code === 1 ? "denegado" : e.code === 3 ? "tiempo" : "no-disponible" }),
      Object.assign({ enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 }, opciones)
    );
  });
}

export { posicionGps };

// Seguimiento exclusivo del mapa. Cada suscripción tiene su propio cierre para
// descartar también las lecturas que el navegador haya dejado en cola.
export function seguirGps(recibir, fallo, navegador = globalThis.navigator) {
  let servicio, id;
  let activo = true;
  function parar() {
    activo = false;
    if (id != null) {
      servicio.clearWatch(id);
      id = null;
    }
  }
  function error(codigo) {
    if (!activo) return;
    parar();
    fallo(codigo);
  }
  function lectura({coords} = {}) {
    if (!activo) return;
    const {latitude:lat, longitude:lon, accuracy:precision} = coords ?? {};
    if (!Number.isFinite(lat) || Math.abs(lat)>90 || !Number.isFinite(lon) || Math.abs(lon)>180 ||
        !Number.isFinite(precision) || precision < 0) {
      error("no-disponible");
      return;
    }
    recibir({lat, lon, precision});
  }
  try {
    servicio = navegador?.geolocation;
    if (!servicio?.watchPosition || !servicio.clearWatch) {
      error("no-disponible");
    } else {
      id = servicio.watchPosition(lectura,
        e => error(e.code === 1 ? "denegado" : e.code === 3 ? "tiempo" : "no-disponible"),
        {enableHighAccuracy:true, maximumAge:0, timeout:20000});
      if (!activo) parar();
    }
  } catch (e) {
    error(e.name === "SecurityError" ? "denegado" : "no-disponible");
  }
  return parar;
}
