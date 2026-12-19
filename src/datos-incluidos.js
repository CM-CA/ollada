// Los archivos de data/ se incluyen en la compilación (no se piden al abrir la página), un módulo por idioma: src/datos/es.js, src/datos/en.js…
// La app pide solo el del idioma que se ve (cada módulo sale como un archivo aparte en dist/); el service worker los guarda todos para el uso sin conexión.
// `datosIncluidos(idioma)` devuelve, en una promesa, {comun, indice, generos, perfil, glosario, dibujos, recetas, lecciones} del idioma; lecciones es {indice, porId}.
// En sus textos, el número y su unidad van juntos, con un espacio que no se parte (src/nucleo/unidades.js); en los dibujos no hace falta,
// porque cada línea ya va aparte.
import { conUnidadesJuntas } from "./nucleo/unidades.js";

const modulos = import.meta.glob("./datos/*.js");

// Los idiomas que hay en data/ ("es", "en"…), en orden alfabético
export const IDIOMAS_DE_DATOS = Object.keys(modulos).map((ruta) => ruta.slice("./datos/".length, -".js".length)).sort();

// Si no hay datos del idioma pedido se usan los del español (el de referencia): la app se ve entera, aunque en el idioma de siempre
export async function datosIncluidos(idioma = "es") {
  const carpeta = IDIOMAS_DE_DATOS.includes(idioma) ? idioma : "es";
  const archivos = (await modulos["./datos/" + carpeta + ".js"]()).default;
  const leer = (ruta) => {
    const clave = "../../data/" + carpeta + "/" + ruta;
    if (!(clave in archivos)) throw new Error("Falta el archivo data/" + carpeta + "/" + ruta);
    return archivos[clave];
  };
  const indice = leer("generos.json");
  const generos = {};
  const recetas = { comun: leer("recetas/comun.json") };
  indice.orden.forEach((id) => {
    generos[id] = leer("generos/" + id + ".json");
    recetas[id] = leer("recetas/" + id + ".json");
  });
  const indiceLecciones = leer("lecciones.json");
  const porId = {};
  (indiceLecciones.niveles || []).forEach((n) => (n.lecciones || []).forEach((id) => { porId[id] = leer("lecciones/" + id + ".json"); }));
  const textos = { comun: leer("comun.json"), indice, generos, perfil: leer("perfil.json"), glosario: leer("glosario.json"), recetas, lecciones: { indice: indiceLecciones, porId } };
  return { ...conUnidadesJuntas(textos), dibujos: leer("dibujos.json") };
}
