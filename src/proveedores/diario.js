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

function reducir(imagen, maximo) {
  const escala = Math.min(1, maximo / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.max(1, Math.round(imagen.width * escala));
  lienzo.height = Math.max(1, Math.round(imagen.height * escala));
  lienzo.getContext("2d").drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return new Promise((resolve, reject) => lienzo.toBlob(
    blob => blob ? resolve(blob) : reject(new Error("JPEG")), "image/jpeg", .84
  ));
}

export async function prepararFoto(archivo) {
  if (!["image/jpeg","image/png","image/webp"].includes(archivo.type) || archivo.size > 25 * 1024 * 1024)
    throw new Error("Formato");
  const imagen = await createImageBitmap(archivo);
  try {
    return { foto: await reducir(imagen, 1440), miniatura: await reducir(imagen, 360) };
  } finally { imagen.close(); }
}

// Evita URLs externas o permisos adicionales para mostrar archivos locales.
export function pintar(canvas, blob) {
  let vigente = true;
  createImageBitmap(blob).then(imagen => {
    try {
      if (!vigente) return;
      canvas.width = imagen.width;
      canvas.height = imagen.height;
      canvas.getContext("2d").drawImage(imagen, 0, 0);
    } finally { imagen.close(); }
  }).catch(() => { if (vigente) canvas.hidden = true; });
  return { destroy() { vigente = false; } };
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
