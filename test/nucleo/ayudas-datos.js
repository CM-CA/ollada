// Lo que comparten las pruebas de los datos (test/nucleo/datos-*.test.js): las constantes de ayuda y la carga de los datos reales.
import { it } from "vitest";
import { cargarDeDisco as cargarDatos } from "../../scripts/datos-de-disco.mjs";
import * as Datos from "../../src/nucleo/validacion/index.js";

export const prueba = it;
export const copia = (x) => JSON.parse(JSON.stringify(x));
export const errores = (mut) => { const c = copia(cargarDatos()); mut(c); return Datos.validar(c); };
export const contiene = (lista, trozo) => lista.some((e) => e.includes(trozo));
export const variante = (c, g, id) => c.recetas[g].variantes.find((v) => v.id === id);
export const paso = (c, g, id, titulo) => variante(c, g, id).pasos.find((p) => p.titulo === titulo);
