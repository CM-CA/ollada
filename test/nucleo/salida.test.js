import {it,expect} from 'vitest';
import {hiperfocal,extremos,celeste} from '../../src/nucleo/salida.js';
it('hiperfocal de 18 mm en APS-C 1,5',()=>expect(hiperfocal(18,8,1.5)).toBeCloseTo(2.043,3));
it('no deduce mareas atravesando un hueco',()=>{
  expect(extremos([1,null,3,2,1,2])).toEqual([{i:4,v:1,alta:false}]);
});
it('el centro galáctico se eleva en verano en Vigo',()=>{
  const r=celeste(new Date('2026-07-14T12:00Z'),42.23,-8.72);
  expect(r.altura).toBeGreaterThan(15);
  expect(r.altura).toBeLessThan(20);
});

import {normalizarDetalle,guardar,leer} from '../../src/nucleo/salida.js';
import {vi} from 'vitest';
it('un detalle dañado no rompe el equipo ni las calculadoras',()=>{
  expect(normalizarDetalle('canon',{modelo:{},sensor:99,kit:'99-18',tele:null,accesorios:[0,0,3,-1,'1'],nd:6})).toEqual({
    modelo:'',sensor:1,kit:'18-55',tele:'70-300',angular:'',otro:'',accesorios:[0,3],nd:6
  });
  expect(normalizarDetalle('nikon',null).sensor).toBe(0);
  expect(normalizarDetalle('nikon',{accesorios:null,nd:6}).nd).toBeNull();
});
it('si localStorage falla, los cambios están disponibles durante la sesión',()=>{
  vi.stubGlobal('localStorage',{setItem:()=>{throw Error('bloqueado')},getItem:()=>null});
  try {expect(guardar('prueba-auditoria',{dato:2})).toBe(false);expect(leer('prueba-auditoria',{})).toEqual({dato:2});}
  finally {vi.unstubAllGlobals();}
});
