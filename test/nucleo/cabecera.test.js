import {test, expect, vi} from 'vitest';
import {render} from 'svelte/server';
import Cabecera from '../../src/componentes/Cabecera.svelte';
import {hoy} from '../../src/estado/hoy.svelte.js';
vi.mock('../../src/estado/hoy.svelte.js',()=>({
  hoy:{lat:42.23,lon:-8.72,nombreLugar:'Vigo'},
  lunaActual:()=>({fase:0.5}),
  generoActual:()=>hoy.pestana==='luna'?{motor:'mejor-hora-nocturna'}:{motor:'puntos-ventana',evento:hoy.pestana},
  resultadoActual:()=>({nivel:hoy.nivel}),itemActual:()=>({fecha:'2026-12-23'}),alternarSelector:()=>{}
}));
vi.mock('../../src/nucleo/dias.js',()=>({horaLugar:()=>12}));
for(const nivel of ['verde','rojo']){
  test('Planificar mantiene una sola portada por pestaña con nivel '+nivel,()=>{
    hoy.nivel=nivel;
    for(const [pestana,foto] of [['amanecer','faro'],['puesta','ria'],['luna','noche'],['amanecer','faro']]){
      hoy.pestana=pestana;
      const {body}=render(Cabecera);
      expect(body).not.toMatch(/escena-anterior|cielo-(amanecer|noche|tarde)/);
      expect(body.includes('luna-cielo')).toBe(pestana==='luna');
      expect(body.includes('panorama ria')).toBe(foto==='ria');
      expect(body.match(/class="cielo"/g)?.length||0).toBe(foto==='ria'?0:1);
      if(foto!=='ria')expect(body).toContain('/'+foto+'.webp');
    }
  });
}
