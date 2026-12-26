import {test,expect,vi} from 'vitest';
import {render} from 'svelte/server';
import Herramientas from '../../src/componentes/Herramientas.svelte';
import {ruta} from '../../src/estado/ruta.svelte.js';
vi.mock('../../src/estado/hoy.svelte.js',()=>({hoy:{perfil:{equipo:'camara',marca:'canon',objetivos:['kit']}}}));
vi.mock('../../src/estado/ruta.svelte.js',()=>({ruta:{actual:''}}));
vi.mock('../../src/estado/datos.js',async()=>({config:{perfil:(await import('../../data/es/perfil.json')).default}}));
test.each([['hiperfocal','2,18 m'],['estrellas','10 s'],['nd','8,192 s']])('Resultado visible en %s',(id,resultado)=>{
 ruta.actual='herramientas/'+id;
 expect(render(Herramientas).body.includes(resultado)).toBe(true);
});
test('el índice ofrece las tres herramientas sin resultados ni sensor innecesarios',()=>{
 ruta.actual='herramientas';
 const html=render(Herramientas).body;
 for(const titulo of ['Hiperfocal','Estrellas','Filtros ND'])expect(html).toContain(titulo);
 expect(html).not.toContain('<output');
 expect(html).not.toContain('Sensor para este cálculo');
});
test('la exposición ND enlaza su lección y no usa datos del sensor',()=>{
 ruta.actual='herramientas/nd';
 const html=render(Herramientas).body;
 expect(html).toContain('#/aprender/filtros-nd');
 expect(html).not.toContain('Sensor para este cálculo');
});
