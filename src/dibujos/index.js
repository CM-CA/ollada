// Los dibujos de las lecciones: DIBUJOS[id] = { ancho, alto, claves, pintar(textos) }. `ancho` y `alto` son lo que mide el dibujo en pantalla
// (y su viewBox, así la página le reserva el sitio antes de pintarlo); `claves` dice qué textos pide de data/<idioma>/dibujos.json
// (un número = una lista de ese largo; null = un texto solo); `pintar(textos)` devuelve el SVG como texto.
import arquitectura from "./arquitectura.js";
import astro from "./astro.js";
import blancos from "./blancos.js";
import comida from "./comida.js";
import contraluz from "./contraluz.js";
import composicion from "./composicion.js";
import deporte from "./deporte.js";
import encuadre from "./encuadre.js";
import enfoque from "./enfoque.js";
import exposicion from "./exposicion.js";
import familia from "./familia.js";
import fauna from "./fauna.js";
import focales from "./focales.js";
import fuga from "./fuga.js";
import histograma from "./histograma.js";
import largaexp from "./largaexp.js";
import luces from "./luces.js";
import luzdura from "./luzdura.js";
import macro from "./macro.js";
import manual from "./manual.js";
import horas from "./horas.js";
import sol from "./sol.js";
import medidor from "./medidor.js";
import luna from "./luna.js";
import flash from "./flash.js";
import edicion from "./edicion.js";
import mascotas from "./mascotas.js";
import medicion from "./medicion.js";
import modos from "./modos.js";
import noche from "./noche.js";
import nocturna from "./nocturna.js";
import paisaje from "./paisaje.js";
import parasol from "./parasol.js";
import rawjpeg from "./rawjpeg.js";
import retrato from "./retrato.js";
import toca from "./toca.js";
import urbana from "./urbana.js";
import viajes from "./viajes.js";
import zoom from "./zoom.js";
import modopro from "./modopro.js";
import hdr from "./hdr.js";
import polarizador from "./polarizador.js";
import angulosol from "./angulosol.js";

export const DIBUJOS = { modos, exposicion, parasol, toca, noche, zoom, paisaje, deporte, urbana, luces, nocturna, retrato, arquitectura, histograma, composicion, encuadre, fuga, luzdura, contraluz, blancos, rawjpeg, medicion, enfoque, largaexp, focales, macro, astro, fauna, mascotas, viajes, comida, familia, manual, horas, sol, luna, flash, edicion, medidor, modopro, hdr, polarizador, angulosol };
