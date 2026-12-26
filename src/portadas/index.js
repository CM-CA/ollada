import sol from './sol.webp';
import noche from './noche.webp';
import luna from './luna.webp';
import faro from './faro.webp';
import macro from '../fotos/flor-franja-nitida.webp';
import ria from '../fotos/ria-capas.webp';
import ave from '../fotos/gaviota-horizontal.webp';
import agua from '../fotos/fuente-agua-en-velo.webp';
import piedra from '../fotos/muralla-luz-lateral.webp';
export function portada(id){
  if(id.includes('luna'))return luna;
  if(/nocturna|astro/.test(id))return noche;
  if(/luz|atardecer|contraluz/.test(id))return sol;
  if(/macro|enfoque|comida/.test(id))return macro;
  if(/urbana|edicion|raw/.test(id))return piedra;
  if(/retrato|mascotas|formato/.test(id))return ave;
  if(/paisaje|hiperfocal|composicion|mirada/.test(id))return ria;
  if(/manual|medicion|modos|filtros-nd/.test(id))return agua;
  return faro;
}
