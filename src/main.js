import "./arranque-temprano.js"; // lo primero: lo que no puede esperar a que lleguen los datos del idioma (el aviso de instalar, el idioma de la página)
import { mount } from "svelte";
import App from "./App.svelte";
import "./estilos.css";
import { registrarServiceWorker } from "./estado/version.svelte.js";

// App espera (sin bloquear lo de arriba) a tener los datos del idioma que se ve: ver src/estado/datos.js
mount(App, { target: document.getElementById("app") });

// El service worker solo se registra en la versión compilada: en desarrollo guardaría archivos viejos en caché
if (import.meta.env.PROD) registrarServiceWorker();
