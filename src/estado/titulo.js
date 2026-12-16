// El título de la pestaña del navegador dice en qué pantalla estás («Aprender · Ollada»): es lo primero que lee un lector de pantalla al
// cambiar de pantalla y lo que se ve en el historial y entre pestañas. En Hoy, la pantalla principal, solo «Ollada».
import { t } from "../idioma/index.js";

export function ponerTitulo(pantalla) {
  if (typeof document === "undefined") return;
  const app = t("app.nombre");
  document.title = pantalla ? pantalla + " · " + app : app;
}
