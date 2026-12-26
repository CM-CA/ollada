// Qué pantalla pide la dirección. `actual` es el texto tras «#/» (sin consulta; vacío = Hoy), tal como lo da `ruta.actual`.
// Devuelve { pantalla: "hoy" | "diario" | "mapa" | "equipo" | "herramientas" | "aprender" | "leccion" | "aviso-legal" | "desconocida", id }; `id` identifica una lección o herramienta.
export const herramientas = ["hiperfocal","estrellas","nd"];
// Los enlaces de versiones anteriores siguen siendo útiles, sin abrir otra calculadora por error.
const LECCIONES_ANTIGUAS = new Map([["encuadre","distancias-focales"],["exposicion","la-rueda-de-modos"],["via-lactea","astrofotografia"]]);
const DESCONOCIDA = { pantalla: "desconocida", id: null };

export function analizarRuta(actual) {
  const [primero, id, ...resto] = String(actual || "").replace(/\/$/, "").split("/");
  if (resto.length > 0) return DESCONOCIDA;
  if (id === undefined && (primero === "" || primero === "hoy")) return { pantalla: "hoy", id: null };
  if (id === undefined && ["mapa", "equipo", "herramientas", "diario"].includes(primero)) return { pantalla: primero, id: null };
  if (primero === "herramientas" && herramientas.includes(id)) return { pantalla: primero, id };
  if (primero === "herramientas" && LECCIONES_ANTIGUAS.has(id)) return { pantalla: "leccion", id: LECCIONES_ANTIGUAS.get(id) };
  if (primero === "aviso-legal" && id === undefined) return { pantalla: "aviso-legal", id: null };
  if (primero !== "aprender") return DESCONOCIDA;
  if (id === undefined) return { pantalla: "aprender", id: null };
  return id === "" ? DESCONOCIDA : { pantalla: "leccion", id };
}
