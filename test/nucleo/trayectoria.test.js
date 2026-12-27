import {test,expect} from 'vitest';
import {trayectoria} from '../../src/nucleo/trayectoria.js';
import {getMoonPosition} from 'suncalc';
test('Vigo: salida, intervalos de tres horas y puesta tras medianoche',()=>{
  const p=trayectoria(new Date(2026,11,23,12),42.23,-8.72);
  expect(p[0].tipo).toBe('sale');
  expect(p.at(-1).tipo).toBe('puesta');
  expect(p.at(-1).siguiente).toBe(true);
  expect(p[0].x).toBeGreaterThan(0);
  expect(p.at(-1).x).toBeLessThan(0);
  for(let i=1;i<p.length-1;i++){
    expect(p[i].hora-p[i-1].hora).toBe(10800000);
    expect(p[i].azimuth).toBe(getMoonPosition(p[i].hora,42.23,-8.72).azimuth);
    expect(p[i].altitude).toBeGreaterThan(0);
  }
});
test('En el polo no inventa una salida cuando la Luna está bajo el horizonte',()=>{
  expect(Array.from({length:28},(_,i)=>trayectoria(new Date(2026,11,i+1,12),89,0)).some(p=>!p.length)).toBe(true);
});
import {lunaDe,fechaLugar} from '../../src/nucleo/dias.js';
import {destinoMapa} from '../../src/nucleo/planMapa.js';
test.each([29,30,31])('Vigo, noche del %i de diciembre: la salida y el ocaso pertenecen al día siguiente',dia=>{
  const fecha=new Date(2026,11,dia,12);
  const prev={desfaseMs:3600000,zona:"Europe/Madrid"};
  const item={fecha:destinoMapa(fecha,true).dia,inicio:Date.UTC(2026,11,dia,17),fin:Date.UTC(2026,11,dia+1,8)};
  const tramo=trayectoria(fecha,42.23,-8.72,prev);
  const luna=lunaDe(item,42.23,-8.72,prev);
  expect(+luna.sale).toBeGreaterThan(item.inicio);
  expect(+luna.sale).toBeLessThan(item.fin);
  expect(tramo[0].hora).toEqual(luna.sale);
  expect(tramo.at(-1).hora).toEqual(luna.seSitua);
  expect(tramo.every(p=>p.siguiente)).toBe(true);
  expect(fechaLugar(+luna.sale,prev)).toBe(new Date(item.fin).toISOString().slice(0,10));
});
test('La hora de Planificar se incorpora sin alterar los pasos o repetir un minuto',()=>{
  const fecha=new Date(2027,0,22,12),prev={desfaseMs:3600000,zona:"Europe/Madrid"};
  const puntos=t=>trayectoria(fecha,42.23094,-8.72546,prev,t);
  const t=Date.parse('2027-01-22T21:44:00+01:00');
  const muestra=puntos(t).find(p=>+p.hora===t);
  expect(Math.round(muestra.azimuth)).toBe(91);
  expect(Math.round(muestra.altitude)).toBe(30);
  expect(puntos(t)).toHaveLength(puntos().length);
  const extra=puntos(t+4*3600000);
  expect(extra.filter(p=>p.tipo==='plan' && p.siguiente)).toHaveLength(1);
  expect(extra.filter(p=>p.tipo!=='plan')).toEqual(puntos());
  expect(puntos(0)).toEqual(puntos());
});
