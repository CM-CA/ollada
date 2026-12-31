import {test,expect} from 'vitest';
import {llegadaSugerida} from '../../src/nucleo/comparacion.js';
const inicio=Date.UTC(2026,11,26,17);
const ahora=inicio-3600000;
test('la llegada se calcula desde la foto, con el mismo margen de la agenda',()=>{
  expect(llegadaSugerida({nivel:'verde'},inicio,ahora)).toBe(inicio-1800000);
  expect(llegadaSugerida({nivel:'verde'},inicio,ahora,45)).toBe(inicio-2700000);
  expect(llegadaSugerida({nivel:'ambar'},inicio+86400000,ahora)).toBe(inicio+86400000-1800000);
});
test('nunca sugiere horas pasadas ni una salida con tormenta o sin datos',()=>{
  for(const r of [null,{nivel:'rojo'},{nivel:'ambar',tormenta:true},{nivel:'verde',sinUtiles:true}]){
    expect(llegadaSugerida(r,inicio,ahora)).toBeNull();
  }
  expect(llegadaSugerida({nivel:'verde'},inicio,inicio-600000)).toBeNull();
});
import {resumenSalida} from '../../src/nucleo/comparacion.js';
test('la previsión dudosa destaca la mayor pérdida de puntos, sin tapar avisos',()=>{
  const r={nivel:'ambar',resumen:'General',factores:[{puntos:8,max:10,frase:'Lluvia'},{puntos:16,max:40,frase:'Nubes bajas'}]};
  expect(resumenSalida(r)).toBe('Nubes bajas');
  expect(resumenSalida({...r,tormenta:true,resumen:'Tormenta'})).toBe('Tormenta');
  expect(resumenSalida({...r,motivoVeto:'veto',resumen:'Veto'})).toBe('Veto');
});
