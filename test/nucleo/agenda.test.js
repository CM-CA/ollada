import {test,expect} from 'vitest';
import {horario,enlaceCalendar,archivoCalendar,comoLlegar,destino} from '../../src/nucleo/agenda.js';

const h=horario(Date.parse("2027-01-22T08:45:00+01:00"),30,60,30);
const datos={id:"prueba",titulo:"Amanecer · Vigo",lugar:"O Castro",detalle:"Foto · 08:45",horario:h,zona:"Europe/Madrid",etiquetas:["Prepararse","Salir"]};
const local=t=>new Intl.DateTimeFormat("es-ES",{timeZone:datos.zona,hour:"2-digit",minute:"2-digit"}).format(t);
test("Foto, llegada y los dos avisos respetan el margen",()=>{
  expect([h.instante,h.inicio,...h.avisos].map(local)).toEqual(["08:45","08:15","07:15","07:45"]);
  const url=new URL(enlaceCalendar({...datos,notas:"privado",foto:"privado"}));
  expect(url.searchParams.get("dates")).toBe("20270122T071500Z/20270122T081500Z");
  expect(url.searchParams.get("ctz")).toBe(datos.zona);
  expect(url.href).not.toContain("privado");
  expect(horario(h.instante,0,20,60)).toBeNull();
  expect(horario(h.instante,-1,15,0)).toBeNull();
  expect(horario(null,10,60,30)).toBeNull();
});
test("No exporta fechas que desbordan el calendario",()=>{
  expect(horario(Date.UTC(9999,11,31,23,55),0,0,0)).toBeNull();
  expect(horario(Number.MAX_SAFE_INTEGER,30,60,30)).toBeNull();
});
test("Aviso de madrugada y cambio de hora en Madrid",()=>{
  const luna=horario(Date.parse("2027-01-01T00:20:00+01:00"),0,60,0);
  expect(luna.avisos).toEqual([Date.parse("2026-12-31T23:20:00+01:00"),null]);
  const cambio=horario(Date.parse("2027-03-28T03:30:00+02:00"),0,60,0);
  expect(local(cambio.avisos[0])).toBe("01:30");
});
test("El archivo incluye solo los avisos pedidos y pliega sin cortar UTF-8",()=>{
  const ics=archivoCalendar({...datos,detalle:"Mañá, ó sol;\r\nBEGIN:VEVENT "+"📷".repeat(75)});
  expect(ics.split("\r\n").every(l=>new TextEncoder().encode(l).length<=75)).toBe(true);
  expect(ics.match(/TRIGGER:[^\r]+/g)).toEqual(["TRIGGER:-PT60M","TRIGGER:-PT30M"]);
  expect(ics.match(/^BEGIN:VEVENT/gm)).toHaveLength(1);
  expect(archivoCalendar({...datos,horario:horario(h.instante,0,0,0)})).not.toContain("VALARM");
});
test("Maps solo recibe el destino elegido",()=>{
  const url=new URL(comoLlegar(destino({lat:0,lon:-8.72546,precision:12})));
  expect(Object.fromEntries(url.searchParams)).toEqual({api:"1",destination:"0,-8.72546"});
  expect(comoLlegar(destino({lat:91,lon:20}))).toBeNull();
  expect(new URL(comoLlegar("A & B")).searchParams.get("destination")).toBe("A & B");
});
