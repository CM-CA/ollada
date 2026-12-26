import {test, expect, vi, afterEach} from 'vitest';
import {render} from 'svelte/server';
import Equipo from '../../src/componentes/Equipo.svelte';
import {hoy} from '../../src/estado/hoy.svelte.js';
vi.mock('../../src/estado/hoy.svelte.js',()=>({hoy:{},abrirAsistente:()=>{}}));
vi.mock('../../src/estado/hoy/estado.svelte.js',()=>({repintar:()=>{}}));
vi.mock('../../src/estado/datos.js',async()=>({config:{perfil:(await import('../../data/es/perfil.json')).default}}));
afterEach(()=>vi.unstubAllGlobals());
function fotos(marca){
  hoy.perfil={marca,equipo:'camara',respondidas:['equipo','marca','objetivos'],tripode:'no',nivel:'empiezo',objetivos:['kit','tele','angular','otro']};
  return [...render(Equipo).body.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m=>m[1].split('/').pop());
}
for(const marca of ['nikon','canon','sony','nikon']){
 test('Equipo muestra únicamente las imágenes de '+marca,()=>{
  expect(fotos(marca)).toEqual(['camara','kit-18-55','tele-70-300'].map(k=>marca+'-'+k+'.webp'));
 });
}
test('Otra marca nunca hereda el material de Canon',()=>expect(fotos('desconocida')).toEqual([]));
test('Una focal personalizada no recibe la foto de otro rango',()=>{
 vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({nikon:{tele:'55-200'}})});
 expect(fotos('nikon')).toEqual(['nikon-camara.webp','nikon-kit-18-55.webp']);
});
