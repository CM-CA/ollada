import { resumenSalida, ordenarCatalogo, seleccionarPagina, POR_PAGINA } from "../nucleo/catalogoDiario.js";
import { colaImagenes } from "../nucleo/colaImagenes.js";
import { margenValido } from "../nucleo/agenda.js";
import { mismaSalida, puntoDeSalida } from "../nucleo/referenciaPlan.js";

// Las fotos se leen por separado. El historial solo necesita las miniaturas.
// La ficha y su foto siempre se escriben o se eliminan en la misma transacción.
function abrir() {
  return new Promise((resolve, reject) => {
    const peticion = indexedDB.open("ollada-diario");
    peticion.onupgradeneeded = () => {
      peticion.result.createObjectStore("salidas", {keyPath: "id"});
      peticion.result.createObjectStore("fotos");
    };
    peticion.onsuccess = () => {
      const db = peticion.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    peticion.onerror = () => reject(peticion.error);
    peticion.onblocked = () => reject(new Error("IndexedDB blocked"));
  });
}

export class ConflictoSalida extends Error {}

// Recuperar primero una escritura interrumpida por una recarga. Solo se
// conserva el último cambio de la pestaña, sin fotos, notas ni coordenadas.
const claveMargen = "ollada:margen-pendiente";
let recuperacion;
async function operar(...args) {
  recuperacion ??= recuperarMargen();
  await recuperacion;
  return transaccion(...args);
}

async function transaccion(modo, tarea, anterior = null) {
  const db = await abrir();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(["salidas", "fotos"], modo);
      tx.onabort = () => reject(tx.error);
      const salidas = tx.objectStore("salidas");
      const fotos = tx.objectStore("fotos");
      function ejecutar(vigente) {
        try {
          const solicitud = tarea(salidas, fotos, vigente);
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
        ejecutar(lectura.result);
      };
    });
  } finally { db.close(); }
}

// En el esquema actual la clave primaria es el id, no la fecha. Recorrer
// en lotes acotados, conservar solo el catálogo ligero y recuperar las fichas
// de la página elegida dentro de la misma instantánea.
function leerSeleccion(salidas, seleccion, terminar) {
  if (!seleccion.length) return terminar([]);
  const filas = new Array(seleccion.length);
  let pendientes = seleccion.length;
  for (const [i,s] of seleccion.entries()) {
    const peticion = salidas.get(s.id);
    peticion.onsuccess = () => {
      const fila = peticion.result;
      filas[i] = fila && fila.revision===s.revision && fila.fecha===s.fecha &&
        fila.favorita===s.favorita && fila.creada===s.creada ? fila : null;
      if (--pendientes===0) terminar(filas.some(f=>!f) ? null : filas);
    };
  }
}

export function consultarDiario(numero=1,favoritas=false,id=null) {
  return operar("readonly", salidas => {
    const respuesta = {};
    const catalogo = [];
    function siguiente(rango) {
      const lectura = salidas.getAll(rango,POR_PAGINA);
      lectura.onsuccess = () => {
        try {
          const lote=lectura.result;
          const unicoLote = catalogo.length===0 && lote.length<POR_PAGINA;
          for (const fila of lote) catalogo.push(resumenSalida(fila));
          if (lote.length===POR_PAGINA) return siguiente(IDBKeyRange.lowerBound(lote.at(-1).id,true));
          ordenarCatalogo(catalogo);
          const {pagina,seleccion}=seleccionarPagina(catalogo,numero,favoritas,id);
          const terminar=filas=>{ respuesta.result={catalogo,pagina,filas}; };
          // Un diario pequeño no necesita una segunda lectura de sus fichas.
          if (unicoLote) {
            const porId=new Map(lote.map(f=>[f.id,f]));
            return terminar(seleccion.map(s=>porId.get(s.id)));
          }
          leerSeleccion(salidas,seleccion,terminar);
        } catch { salidas.transaction.abort(); }
      };
    }
    siguiente(undefined);
    return respuesta;
  });
}

// El catálogo únicamente contiene resúmenes; nunca usar uno al guardar una ficha.
// Si una pestaña cambió la salida, volver a consultar el catálogo.
export async function leerPagina(seleccion) {
  const filas = await operar("readonly", salidas=>{
    const respuesta={};
    leerSeleccion(salidas,seleccion,resultado=>{respuesta.result=resultado;});
    return respuesta;
  });
  if (!filas) throw new ConflictoSalida();
  return filas;
}
export const listarIds = () => operar("readonly", salidas => salidas.getAllKeys());
export const leerFoto = salida => operar("readonly", (_, fotos) => fotos.get(salida.id), salida);
export const borrar = salida => operar("readwrite", (salidas, fotos) => {
  fotos.delete(salida.id);
  salidas.delete(salida.id);
}, salida);
// Consultar y decidir dentro de la misma transacción evita duplicados
// cuando dos pestañas guardan el mismo plan a la vez.
function buscarCoincidencias(salidas, salida, terminar) {
  const fichas = [];
  const lectura = salidas.openCursor();
  lectura.onsuccess = () => {
    const cursor = lectura.result;
    if (!cursor) {
      fichas.sort((a,b)=>b.creada-a.creada || a.id.localeCompare(b.id));
      terminar(fichas);
      return;
    }
    const ficha = cursor.value;
    if (mismaSalida(ficha,salida)) fichas.push(ficha);
    cursor.continue();
  };
}

// El margen es independiente de las notas del editor. Una edición abierta
// conserva su revisión y al guardarse recoge el margen más reciente.
function retirarPendiente(texto) {
  try {
    if (sessionStorage.getItem(claveMargen)===texto) sessionStorage.removeItem(claveMargen);
  } catch { /* La base sigue disponible aunque se bloquee el almacenamiento de sesión. */ }
}

async function aplicarMargen(cambio, recuperando=false) {
  await transaccion("readwrite", (salidas, fotos, vigente)=>{
    // Una pestaña restaurada no debe deshacer un cambio más reciente.
    if (recuperando && vigente.fechaMargen > cambio.fechaMargen) return;
    salidas.put({...vigente,margen:cambio.margen,fechaMargen:cambio.fechaMargen});
  }, cambio);
}

async function recuperarMargen() {
  let texto;
  try {
    texto = sessionStorage.getItem(claveMargen);
    if (!texto) return;
    const cambio = JSON.parse(texto);
    if (typeof cambio?.id==="string" && margenValido(cambio.margen) && Number.isSafeInteger(cambio.fechaMargen)) {
      await aplicarMargen(cambio,true);
    }
  } catch (error) {
    if (!(error instanceof ConflictoSalida || error instanceof SyntaxError)) return;
  }
  retirarPendiente(texto);
}

export async function guardarMargen(salida,margen) {
  if (!margenValido(margen)) throw new RangeError("Margen no válido");
  const cambio = {id:salida.id,revision:salida.revision,margen,fechaMargen:Date.now()};
  const texto = JSON.stringify(cambio);
  try { sessionStorage.setItem(claveMargen,texto); } catch { /* Se guarda en IndexedDB. */ }
  try { await aplicarMargen(cambio); }
  finally { retirarPendiente(texto); }
}

export class SalidaRepetida extends Error {}

export async function guardar(salida, foto, anterior = null, permitirOtra = false) {
  const fila = {...salida, revision:crypto.randomUUID()};
  let repetida = false;
  await operar("readwrite", (salidas, fotos, vigente) => {
    if (vigente?.margen!=null) fila.margen = vigente.margen;
    function escribir() {
      if (foto) fotos.put(foto, fila.id);
      else if (anterior?.foto && !fila.foto) fotos.delete(fila.id);
      if (anterior) salidas.put(fila);
      else salidas.add(fila);
    }
    if (!permitirOtra && puntoDeSalida(fila) && !mismaSalida(fila, anterior)) {
      buscarCoincidencias(salidas, fila, fichas=>{
        if (fichas.some(f=>f.id!==fila.id)) repetida = true;
        else escribir();
      });
    } else escribir();
  }, anterior);
  if (repetida) throw new SalidaRepetida();
  return fila;
}

export function buscarPlan(salida, crear = false) {
  return operar(crear ? "readwrite" : "readonly", salidas => {
    const respuesta = {};
    buscarCoincidencias(salidas, salida, fichas=>{
      const existente = fichas.length > 0;
      if (!existente && crear) {
        const fila = {...salida, estado:"planificada", revision:crypto.randomUUID()};
        salidas.add(fila);
        fichas.push(fila);
      }
      respuesta.result = {fichas, existente};
    });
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

async function reducir(imagen, lado) {
  const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.max(1, Math.round(imagen.width * escala));
  lienzo.height = Math.max(1, Math.round(imagen.height * escala));
  try {
    lienzo.getContext("2d").drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    return await new Promise((resolve, reject) => {
      lienzo.toBlob(blob => blob ? resolve(blob) : reject(new Error("jpeg")), "image/jpeg", .84);
    });
  } finally {
    // Liberar explícitamente el búfer RGBA aunque la codificación falle.
    lienzo.width = lienzo.height = 0;
  }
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

const encolarMiniatura = colaImagenes(2);
export function pintar(lienzo, blob, encolar = null) {
  let activo = true;
  async function dibujar() {
    if (!activo) return;
    try {
      await conImagen(blob, imagen => {
        if (!activo) return;
        lienzo.hidden = false;
        lienzo.width = imagen.width;
        lienzo.height = imagen.height;
        lienzo.getContext("2d").drawImage(imagen, 0, 0);
      });
    } catch { if (activo) lienzo.hidden = true; }
  }
  const retirar = encolar ? encolar(dibujar) : (dibujar(), null);
  return { destroy() {
    activo = false;
    retirar?.();
    lienzo.width = lienzo.height = 0;
  } };
}

// Un único observador para todo el diario. Dejar un margen para el desplazamiento
// y liberar el búfer de cada lienzo cuando se aleja de la pantalla.
const miniaturas = new WeakMap();
let observador;
export function pintarMiniatura(lienzo, blob) {
  // Las tarjetas sin decodificar tampoco necesitan el lienzo inicial de 300×150.
  lienzo.width = lienzo.height = 0;
  if (typeof IntersectionObserver !== "function") return pintar(lienzo, blob, encolarMiniatura);
  observador ??= new IntersectionObserver(entradas => {
    for (const {target, isIntersecting} of entradas) miniaturas.get(target)?.(isIntersecting);
  }, {rootMargin:"300px 0px"});
  let dibujo;
  miniaturas.set(lienzo, visible => {
    if (visible && !dibujo) dibujo = pintar(lienzo, blob, encolarMiniatura);
    if (!visible && dibujo) {
      dibujo.destroy();
      dibujo = null;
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

// Puede llegar un evento de éxito justo después de que otra petición haya
// abortado la transacción. No lanzar un segundo error fuera de su promesa.
function cancelarCopia(tx) {
  try { tx.abort(); }
  catch (error) { if (error.name !== "InvalidStateError") throw error; }
}

// Una única transacción de lectura garantiza una instantánea coherente incluso
// con otras pestañas abiertas. Solo se solicita una ficha y una foto cada vez:
// el consumidor conserva los datos exportables y los Blob, no las miniaturas.
export function instantanea(visitar, progreso = () => {}) {
  return operar("readonly", (salidas, fotos) => {
    const tx = salidas.transaction;
    const segura = tarea => () => {
      try { tarea(); } catch { cancelarCopia(tx); }
    };
    const cuenta = salidas.count();
    cuenta.onsuccess = segura(() => {
      const total = cuenta.result;
      let hechas = 0;
      progreso(hechas,total);
      const lectura = salidas.openCursor();
      lectura.onsuccess = segura(() => {
        const cursor = lectura.result;
        if (!cursor) return;
        const fila = cursor.value;
        function siguiente(foto) {
          visitar(fila,foto);
          progreso(++hechas,total);
          cursor.continue();
        }
        if (!fila.foto) return siguiente();
        const imagen = fotos.get(fila.id);
        imagen.onsuccess = segura(() => siguiente(imagen.result));
      });
    });
  });
}

// add, no put: si aparece un conflicto entre leer y escribir se cancela todo.
// Encolar de una en una evita miles de escrituras pendientes simultáneamente.
// La transacción sigue siendo única: ningún lote se confirma por separado.
export function incorporar(nuevas, progreso = () => {}) {
  return operar("readwrite", (salidas, fotos) => {
    const tx = salidas.transaction;
    let hechas = 0;
    function siguiente() {
      progreso(hechas,nuevas.length);
      if (hechas === nuevas.length) return;
      const {fila,foto} = nuevas[hechas];
      const alta = salidas.add({...fila, revision:crypto.randomUUID()});
      const ultima = foto ? fotos.add(foto, fila.id) : alta;
      ultima.onsuccess = () => {
        try { hechas++; siguiente(); }
        catch { cancelarCopia(tx); }
      };
    }
    siguiente();
  });
}
