import {test,expect} from 'vitest';
import {estrellas,conFiltro} from '../../src/nucleo/optica.js';
import {hiperfocal,equipo,factores} from '../../src/nucleo/salida.js';
import {trayectoria} from '../../src/nucleo/trayectoria.js';
test('Canon APS-C: hiperfocal a 18 mm f/8 y 55 mm f/8',()=>{
 const crop=factores[equipo({marca:'canon'}).sensor];
 expect(crop).toBe(1.6);
 expect(hiperfocal(18,8,crop)).toBeCloseTo(2.178,6);
 expect(hiperfocal(55,8,crop)).toBeCloseTo(20.221667,5);
});
test.each([[18,10],[55,3.2],[250,0.6],[300,0.6],[2000,1/13]])('Estrellas a %i mm: redondeo conservador', (f,t)=>{
 const {limite,ajuste}=estrellas(f,1.6);
 expect(ajuste).toBe(t);
 expect(ajuste).toBeLessThanOrEqual(limite);
});
test('ND distingue el factor exacto de las potencias de dos',()=>{
 expect(conFiltro(1/125,'x1000')).toBe(8);
 expect(conFiltro(1/125,10)).toBe(8.192);
 expect(conFiltro(1/8,6)).toBe(8);
});
// Referencia externa timeanddate.com/moon/spain/vigo?month=12&year=2026, 23 y 24 de diciembre.
test('Vigo: hora y acimut al salir y ponerse la Luna',()=>{
 const p=trayectoria(new Date(2026,11,23,12),42.23,-8.72);
 for(const [punto,hora,az] of [[p[0],'2026-12-23T16:17:00Z',51],[p.at(-1),'2026-12-24T08:42:00Z',307]]){
   expect(Math.abs(+punto.hora-Date.parse(hora))).toBeLessThan(90000);
   expect(Math.abs(punto.azimuth-az)).toBeLessThan(1);
 }
});
