/*
 * El buscador de Aprender para la pantalla: el índice (se arma una vez, con los datos ya cargados) y lo que la persona ha escrito.
 * La consulta se queda en memoria mientras la página esté abierta, para que al volver de una lección siga ahí; no se guarda en el dispositivo.
 * La lógica está en src/nucleo/busqueda.js.
 */
import { config } from "./datos.js";
import { crearIndice } from "../nucleo/busqueda.js";

export const INDICE = crearIndice(config);
export const busqueda = $state({ consulta: "" });
