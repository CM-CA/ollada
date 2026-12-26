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

async function operar(modo, tarea) {
  const db = await abrir();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(["salidas", "fotos"], modo);
      tx.onabort = () => reject(tx.error);
      try {
        const solicitud = tarea(tx.objectStore("salidas"), tx.objectStore("fotos"));
        tx.oncomplete = () => resolve(solicitud?.result);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally { db.close(); }
}

export const listar = () => operar("readonly", salidas => salidas.getAll());
export const leerFoto = id => operar("readonly", (_, fotos) => fotos.get(id));
export const borrar = id => operar("readwrite", (salidas, fotos) => {
  fotos.delete(id);
  salidas.delete(id);
});
export const guardar = (salida, foto) => operar("readwrite", (salidas, fotos) => {
  if (foto) fotos.put(foto, salida.id);
  else if (!salida.foto) fotos.delete(salida.id);
  salidas.put(salida);
});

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
      salidas.add(fila);
      if (foto) fotos.add(foto, fila.id);
    }
  });
}
