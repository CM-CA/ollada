// Base independiente para que los borradores no entren en el diario ni en las copias.
// Las imágenes ya reducidas solo se escriben cuando cambian, nunca al teclear una nota.
let conexion;
function abrir() {
  if (!conexion) {
    conexion = new Promise((resolve, reject) => {
      const peticion = indexedDB.open("ollada-borradores", 1);
      peticion.onupgradeneeded = () => {
        peticion.result.createObjectStore("datos", {keyPath:"clave"});
        peticion.result.createObjectStore("imagenes");
      };
      peticion.onsuccess = () => {
        const db = peticion.result;
        db.onversionchange = () => { db.close(); conexion = null; };
        db.onclose = () => { conexion = null; };
        resolve(db);
      };
      peticion.onerror = () => reject(peticion.error);
    }).catch(error => { conexion = null; throw error; });
  }
  return conexion;
}

async function operar(modo, tarea) {
  const db = await abrir();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["datos","imagenes"], modo);
    tx.onabort = () => reject(tx.error || new Error("Borrador modificado en otra pestaña"));
    const resultado = tarea(tx.objectStore("datos"),tx.objectStore("imagenes"),tx);
    tx.oncomplete = () => { try { resolve(resultado()); } catch (error) { reject(error); } };
  });
}

export function listarBorradores() {
  return operar("readonly", datos => {
    const lectura = datos.getAll();
    return () => lectura.result.sort((a,b) => b.modificado - a.modificado);
  });
}

export function leerBorrador(clave) {
  return operar("readonly", (datos,imagenes) => {
    const lectura = datos.get(clave);
    const adjunto = imagenes.get(clave);
    return () => {
      const fila = lectura.result;
      if (!fila || (fila.ficha.foto && !adjunto.result?.foto)) throw new Error("Borrador no disponible");
      if (fila.ficha.foto) fila.ficha.miniatura = adjunto.result.miniatura;
      return {...fila, foto:adjunto.result?.foto ?? null};
    };
  });
}

// El token protege tanto el descarte como la edición simultánea del mismo borrador.
export function escribirBorrador(clave, anterior, fila, adjunto) {
  return operar("readwrite", (datos,imagenes,tx) => {
    const lectura = datos.get(clave);
    lectura.onsuccess = () => {
      if ((lectura.result?.token ?? null) !== anterior) return tx.abort();
      if (!fila) {
        datos.delete(clave);
        imagenes.delete(clave);
      } else {
        datos.put(fila);
        if (adjunto) imagenes.put(adjunto,clave);
        else if (!fila.ficha.foto) imagenes.delete(clave);
      }
    };
    return () => {};
  });
}

export function borrarBorradoresDe(id) {
  return operar("readwrite", (datos,imagenes) => {
    const lectura = datos.openCursor();
    lectura.onsuccess = () => {
      const cursor = lectura.result;
      if (!cursor) return;
      if (cursor.value.base?.id === id) {
        cursor.delete();
        imagenes.delete(cursor.key);
      }
      cursor.continue();
    };
    return () => {};
  });
}
