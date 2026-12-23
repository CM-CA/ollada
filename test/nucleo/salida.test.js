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
