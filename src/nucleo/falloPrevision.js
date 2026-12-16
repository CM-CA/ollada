/*
 * Por qué no se pudo pedir la previsión, para explicarlo en la pantalla con palabras del idioma de la app (el mensaje del navegador,
 * «Failed to fetch», es técnico y además va en inglés). Devuelve { motivo, codigo? }:
 *   sinRed    no hay conexión (o el navegador no ha podido llegar al servicio)
 *   tiempo    el servicio no ha contestado a tiempo y se abandonó la petición (ver LIMITE_PREVISION_MS)
 *   servicio  el servicio ha respondido con un error; `codigo` es «HTTP 500», «HTTP 429»…
 *   datos     ha respondido, pero lo que ha llegado no se puede leer
 * `enLinea` es navigator.onLine: si el navegador sabe que no hay conexión, es eso, sea cual sea el error.
 */
export function motivoDelFallo(error, enLinea = true) {
  if (enLinea === false) return { motivo: "sinRed" };
  const nombre = error && error.name;
  if (nombre === "AbortError" || nombre === "TimeoutError") return { motivo: "tiempo" };
  const http = /^HTTP (\d{3})$/.exec(String((error && error.message) || ""));
  if (http) return { motivo: "servicio", codigo: "HTTP " + http[1] };
  if (nombre === "SyntaxError") return { motivo: "datos" };
  // Los fallos de red del navegador son TypeError con un mensaje distinto en cada uno; lo demás, en un móvil, también suele ser la red
  return { motivo: "sinRed" };
}
