/*
 * Un número y su unidad no se separan al partir las líneas: «30 s» no queda con el «30» al final de una línea y la «s» al principio de la
 * siguiente. El espacio de en medio pasa a ser uno que no se parte (U+00A0), del mismo ancho, así que a la vista no cambia nada más.
 * Vale también tras el hueco de una plantilla («{n} %», «{mm} mm/h»), que se rellena con un número. Lo usan t() y crudo(), para los
 * textos de la interfaz, y datosIncluidos(), para los de data/ (menos los dibujos, que ya van línea a línea).
 */
const UNIDADES = ["mm/h", "km/h", "ms", "mm", "cm", "km", "min", "EV", "s", "m", "h", "K", "%", "°"];
// Una cifra o el cierre de un hueco, espacios normales y una unidad que no sigue con letras ni cifras («30 segundos» no es «30 s»)
const ANTES_DE_UNIDAD = new RegExp("([\\d}]) +(?=(?:" + UNIDADES.join("|") + ")(?![\\p{L}\\d]))", "gu");

export const unidadesJuntas = (texto) => (typeof texto === "string" ? texto.replace(ANTES_DE_UNIDAD, "$1\u00a0") : texto);

// Lo mismo en todos los textos de unos datos (listas y objetos, a cualquier profundidad). Devuelve una copia: el original no cambia.
export function conUnidadesJuntas(valor) {
  if (typeof valor === "string") return unidadesJuntas(valor);
  if (Array.isArray(valor)) return valor.map(conUnidadesJuntas);
  if (valor && typeof valor === "object") return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, conUnidadesJuntas(v)]));
  return valor;
}
