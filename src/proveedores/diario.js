// Las fotos se leen por separado. El historial solo necesita las miniaturas.
// La ficha y su foto siempre se escriben o se eliminan en la misma transacción.
function abrir() {
  return new Promise((resolve, reject) => {
    const peticion = indexedDB.open("ollada-diario", 1);
    peticion.onupgradeneeded = () => {
      peticion.result.createObjectStore("salidas", {keyPath: "id"});
      peticion.result.createObjectStore("fotos");
    };
    peticion.onsuccess = () => resolve(peticion.result);
    peticion.onerror = () => reject(peticion.error);
    peticion.onblocked = () => reject(new Error("IndexedDB blocked"));
  });
}

export class ConflictoSalida extends Error {}

async function operar(modo, tarea, anterior = null) {
  const db = await abrir();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(["salidas", "fotos"], modo);
      tx.onabort = () => reject(tx.error);
      const salidas = tx.objectStore("salidas");
      const fotos = tx.objectStore("fotos");
      function ejecutar() {
        try {
          const solicitud = tarea(salidas, fotos);
          tx.oncomplete = () => resolve(solicitud?.result);
        } catch (error) {
          tx.abort();
          reject(error);
        }
      }
      if (!anterior) return ejecutar();
      // Comprobar y escribir en la misma transacción evita perder cambios de otra pestaña.
      // Las fichas anteriores a esta versión no tienen todavía el campo revision.
      const lectura = salidas.get(anterior.id);
      lectura.onsuccess = () => {
        if (!lectura.result || lectura.result.revision !== anterior.revision) {
          tx.abort();
          reject(new ConflictoSalida());
          return;
        }
        ejecutar();
      };
    });
  } finally { db.close(); }
}

export const listar = () => operar("readonly", salidas => salidas.getAll());
export const listarIds = () => operar("readonly", salidas => salidas.getAllKeys());
export const leerFoto = salida => operar("readonly", (_, fotos) => fotos.get(salida.id), salida);
export const borrar = salida => operar("readwrite", (salidas, fotos) => {
  fotos.delete(salida.id);
  salidas.delete(salida.id);
}, salida);
export async function guardar(salida, foto, anterior = null) {
  const fila = {...salida, revision:crypto.randomUUID()};
  await operar("readwrite", (salidas, fotos) => {
    if (foto) fotos.put(foto, fila.id);
    else if (anterior?.foto && !fila.foto) fotos.delete(fila.id);
    if (anterior) salidas.put(fila);
    else salidas.add(fila);
  }, anterior);
  return fila;
}

// Dos pestañas pueden guardar a la vez. Comprobar y crear en la misma
// transacción conserva las notas, fotos y revisiones de la primera ficha.
export function buscarPlan(salida, crear = false) {
  const plan = salida.plan;
  return operar(crear ? "readwrite" : "readonly", salidas => {
    const respuesta = {result:null};
    const lectura = salidas.openCursor();
    lectura.onsuccess = () => {
      const cursor = lectura.result;
      if (!cursor) {
        if (crear) {
          const fila = {...salida, estado:"planificada", revision:crypto.randomUUID()};
          salidas.add(fila);
          respuesta.result = {fila, existente:false};
        }
        return;
      }
      const ficha = cursor.value;
      const otro = ficha.plan;
      if ((ficha.estado === "planificada" || ficha.estado === "realizada") && otro?.punto && plan.punto &&
          otro.punto.lat === plan.punto.lat && otro.punto.lon === plan.punto.lon &&
          otro.fecha === plan.fecha && otro.escena === plan.escena &&
          otro.instante === plan.instante && (plan.instante != null || otro.hora === plan.hora) &&
          otro.sugerencia === plan.sugerencia && (otro.equipo ?? ficha.equipo) === (plan.equipo ?? salida.equipo)) {
        respuesta.result = {fila:ficha, existente:true};
        return;
      }
      cursor.continue();
    };
    return respuesta;
  });
}

// Las cámaras, las galerías y los proveedores de archivos no siempre indican el MIME.
const MAX_BYTES = 25 * 1024 * 1024;

export async function imagenLocal(archivo) {
  if (archivo.size > MAX_BYTES) throw new RangeError("tamano");
  if (!archivo.size) throw new Error("vacio");
  const cabecera = new Uint8Array(await archivo.slice(0, 16).arrayBuffer());
  const marca = String.fromCharCode(...cabecera);
  let tipo;
  if (marca.startsWith("\xff\xd8\xff")) tipo = "image/jpeg";
  else if (marca.startsWith("\x89PNG\r\n\x1a\n")) tipo = "image/png";
  else if (marca.startsWith("RIFF") && marca.slice(8, 12) === "WEBP") tipo = "image/webp";
  else if (/^ftyp(heic|heix|hevc|hevx)$/.test(marca.slice(4, 12))) tipo = "image/heic";
  else if (/^ftyp(mif1|msf1)$/.test(marca.slice(4, 12))) tipo = "image/heif";
  else if (/^ftyp(avi[fs])$/.test(marca.slice(4, 12))) tipo = "image/avif";
  else throw new Error("formato");
  return tipo === archivo.type ? archivo : archivo.slice(0, archivo.size, tipo);
}

// Alternativa para los navegadores integrados que no implementan createImageBitmap
// o admiten el formato únicamente a través de un elemento de imagen.
async function conImagen(blob, usar) {
  let bitmap;
  if (typeof createImageBitmap === "function") {
    try { bitmap = await createImageBitmap(blob) } catch { /* Probar el decodificador de Image. */ }
  }
  if (bitmap) {
    try { return await usar(bitmap) }
    finally { bitmap.close() }
  }
  const url = URL.createObjectURL(blob);
  try {
    const imagen = new Image();
    await new Promise((resolve, reject) => {
      imagen.onload = resolve;
      imagen.onerror = () => reject(new Error("lectura"));
      imagen.src = url;
    });
    return await usar(imagen);
  } finally { URL.revokeObjectURL(url) }
}

function reducir(imagen, lado) {
  const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.max(1, Math.round(imagen.width * escala));
  lienzo.height = Math.max(1, Math.round(imagen.height * escala));
  const ctx = lienzo.getContext("2d");
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return new Promise((resolve, reject) => {
    lienzo.toBlob(blob => blob ? resolve(blob) : reject(new Error("jpeg")), "image/jpeg", .84);
  });
}

export async function prepararFoto(archivo) {
  const original = await imagenLocal(archivo);
  return conImagen(original, async imagen => ({
    original,
    foto: await reducir(imagen, 1440),
    miniatura: await reducir(imagen, 360)
  }));
}

// La copia ya contiene la foto reducida. Al restaurar solo falta su miniatura.
export async function miniaturaDeCopia(archivo) {
  const foto = await imagenLocal(archivo);
  if (foto.type !== "image/jpeg") throw new Error("formato");
  return conImagen(foto, imagen => reducir(imagen, 360));
}

export function pintar(lienzo, blob) {
  let activo = true;
  conImagen(blob, imagen => {
    if (!activo) return;
    lienzo.width = imagen.width;
    lienzo.height = imagen.height;
    lienzo.getContext("2d").drawImage(imagen, 0, 0);
  }).catch(() => { if (activo) lienzo.hidden = true });
  return { destroy() { activo = false } };
}

// Un único observador para todo el diario. Dejar un margen para el desplazamiento
// y liberar el búfer de cada lienzo cuando se aleja de la pantalla.
const miniaturas = new WeakMap();
let observador;
export function pintarMiniatura(lienzo, blob) {
  if (typeof IntersectionObserver !== "function") return pintar(lienzo, blob);
  observador ??= new IntersectionObserver(entradas => {
    for (const {target, isIntersecting} of entradas) miniaturas.get(target)?.(isIntersecting);
  }, {rootMargin:"300px 0px"});
  let dibujo;
  miniaturas.set(lienzo, visible => {
    if (visible && !dibujo) dibujo = pintar(lienzo, blob);
    if (!visible && dibujo) {
      dibujo.destroy();
      dibujo = null;
      lienzo.width = 0;
    }
  });
  observador.observe(lienzo);
  return {
    destroy() {
      observador.unobserve(lienzo);
      miniaturas.delete(lienzo);
      dibujo?.destroy();
    }
  };
}

// Leer fichas y fotos en la misma transacción, incluso si hay otra pestaña abierta.
export function instantanea() {
  let filas, imagenes, claves;
  return operar("readonly", (salidas, fotos) => {
    filas = salidas.getAll();
    claves = fotos.getAllKeys();
    imagenes = fotos.getAll();
  }).then(() => {
    const mapa = new Map(claves.result.map((id,i) => [id,imagenes.result[i]]));
    return filas.result.map(fila => ({fila, foto: mapa.get(fila.id)}));
  });
}

// add, no put: si aparece un conflicto entre leer y escribir se cancela todo.
export function incorporar(nuevas) {
  return operar("readwrite", (salidas, fotos) => {
    for (const {fila,foto} of nuevas) {
      salidas.add({...fila, revision:crypto.randomUUID()});
      if (foto) fotos.add(foto, fila.id);
    }
  });
}
