// Lo que no puede esperar a los datos. La app tarda un poco en montarse porque antes pide los datos del idioma que se ve, y mientras tanto:
//  - el navegador puede avisar de que la app se puede instalar (el aviso llega una sola vez y, si nadie lo recoge, se pierde), y
//  - la página ya debe decir en qué idioma está (lectores de pantalla, traductores del navegador) y describirse en él.
// main.js lo importa el primero. Estos módulos no dependen de los datos, así que se ejecutan sin esperarlos (lo vigila test/e2e/compilada/instalacion.e2e.cjs).
import { escucharInstalacion } from "./estado/instalacion.svelte.js";
import { aplicarAPagina } from "./idioma/index.js";

escucharInstalacion();
aplicarAPagina();
