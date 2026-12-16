// Los datos de data/<idioma>/ (incluidos al compilar y ya validados) y el semáforo configurado con ellos.
// Solo se cargan los datos del idioma que se ve. El módulo espera a tenerlos (await en el nivel superior), así que quien lo importe
// ya encuentra `config` y `S` listos.
import { datosIncluidos } from "../datos-incluidos.js";
import { idioma } from "../idioma/index.js";
import { crear } from "../nucleo/semaforo.js";

export const config = await datosIncluidos(idioma);
export const S = crear(config);
