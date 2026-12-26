import {it,expect} from 'vitest';
import {proyectar,desplazar,distanciaX} from '../../src/nucleo/cartografia.js';
const vigo={lat:42.23,lon:-8.72};
it('desplazar y volver conserva la posición a cualquier zoom',()=>{
  for(const n of [8,4096,262144]){
    const p=desplazar(proyectar(vigo,n),130,-80,n);
    const q=desplazar(proyectar(p,n),-130,80,n);
    expect(q.lat).toBeCloseTo(vigo.lat,7);
    expect(q.lon).toBeCloseTo(vigo.lon,7);
  }
});
it('mantiene cerca los puntos a ambos lados del meridiano 180',()=>{
  expect(distanciaX(0.25,7.75,8)).toBe(128);
  expect(desplazar({x:7.75,y:4},128,0,8).lon).toBeCloseTo(-168.75);
});
it('limita el mapa en los polos',()=>{
  expect(desplazar({x:4,y:4},0,-100000,8).lat).toBeCloseTo(85.05113);
});

import {teselasDeVista} from '../../src/nucleo/cartografia.js';
it('solicita solo las teselas que cubren la pantalla, no una malla fija de 25',()=>{
  const t=teselasDeVista({x:20.5,y:30.5},320,260,4096);
  expect(t.columnas).toEqual([19,20,21]);
  expect(t.filas).toEqual([29,30,31]);
  expect(t.columnas.length*t.filas.length).toBe(9);
  expect(teselasDeVista({x:20.5,y:30.5},0,0,4096)).toEqual({columnas:[],filas:[]});
});
it('las filas no salen de los polos y las columnas pueden cruzar el antimeridiano',()=>{
  expect(teselasDeVista({x:.1,y:.1},700,700,8).filas).toEqual([0,1]);
  expect(teselasDeVista({x:.1,y:.1},700,700,8).columnas).toEqual([-2,-1,0,1]);
});
