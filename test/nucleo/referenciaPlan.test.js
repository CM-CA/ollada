import { it, expect, vi } from "vitest";
import { referenciaPlan, horaDelPlan, coincide, mismaSalida, puntoDeSalida } from "../../src/nucleo/referenciaPlan.js";
import { restaurarCopia } from "../../src/proveedores/copiaDiario.js";
import { incorporar } from "../../src/proveedores/diario.js";

vi.mock("../../src/proveedores/diario.js", () => ({
  listarIds: async () => [], incorporar: vi.fn(), miniaturaDeCopia:vi.fn(), instantanea:vi.fn()
}));

const plan = {
  lugar:"O Castro", fecha:"2026-12-31", escena:"luna",
  punto:{lat:42.23094153,lon:-8.72546278}, instante:Date.parse("2026-12-31T23:20:00Z"),
  zona:"Europe/Madrid", hora:"00:20 (+1)", titulo:"Luna", sugerencia:""
};

it("copia las coordenadas del lugar sin guardar información adicional del GPS", () => {
  const punto = {...plan.punto, precision:10, origen:"gps"};
  const guardado = referenciaPlan({...plan, punto});
  punto.lat = 0;
  expect(guardado.punto).toEqual(plan.punto);
  expect(guardado.instante).toBe(plan.instante);
});

it("resuelve la madrugada en la zona del lugar incluso al cambiar de año", () => {
  expect(horaDelPlan({...plan,hora:"incorrecta"})).toBe("00:20 (+1)");
  expect(horaDelPlan({...plan,zona:"Atlantic/Canary"})).toBe("23:20");
  const toma = {...plan,fecha:"2027-01-01"};
  expect(coincide(plan,toma)).toBe(true);
  expect(coincide(plan,{...toma,fecha:"2027-01-02"})).toBe(false);
  expect(coincide(plan,{...toma,lugar:"Bouzas"})).toBe(false);
  expect(coincide(plan,{...toma,escena:"amanecer"})).toBe(false);
  expect(coincide({...plan,instante:null},toma)).toBe(false);
});

it("aplica el horario de verano del evento y distingue las horas repetidas", () => {
  const local = iso => ({...plan, fecha:iso.slice(0,10), instante:Date.parse(iso)});
  expect(horaDelPlan(local("2027-03-28T01:15Z"))).toBe("03:15");
  const una = local("2027-10-31T00:15Z"), otra = local("2027-10-31T01:15Z");
  expect(horaDelPlan(una)).toBe("02:15");
  expect(horaDelPlan(otra)).toBe("02:15");
  expect(referenciaPlan(otra).instante - referenciaPlan(una).instante).toBe(3600000);
});

it("no deduce horas, zonas ni puntos ausentes", () => {
  expect(referenciaPlan({hora:"18:00"})).toEqual({});
  expect(referenciaPlan({zona:"Desconocida", instante:null, punto:plan.punto})).toEqual({punto:plan.punto});
  expect(horaDelPlan({hora:"8:20 PM"})).toBe("8:20 PM");
});

function archivo(p,fecha=plan.fecha,extra={}) {
  const fila = {id:"00000000-0000-4000-8000-000000000001", creada:1, lugar:plan.lugar, escena:plan.escena,
    fecha, equipo:"", objetivo:"", ajustes:"", notas:"", foto:false, favorita:false, plan:p, bytes:0, ...extra};
  const json = new TextEncoder().encode(JSON.stringify({formato:"ollada-diario-1",salidas:[fila]}));
  const cabecera = new DataView(new ArrayBuffer(4));
  cabecera.setUint32(0,json.length);
  return new Blob([cabecera,json]);
}

it("restaura sin perder el día original del plan al añadir una foto tras medianoche",async()=>{
  await restaurarCopia(archivo(plan,"2027-01-01"));
  const [{fila}] = incorporar.mock.lastCall[0];
  expect(fila.fecha).toBe("2027-01-01");
  expect(fila.plan).toMatchObject(plan);
});

it("acepta las copias anteriores sin asignarles coordenadas del dispositivo actual",async()=>{
  await restaurarCopia(archivo({...plan,punto:undefined,instante:undefined,zona:undefined}));
  const [{fila}] = incorporar.mock.lastCall[0];
  expect(fila.plan.hora).toBe(plan.hora);
  expect(fila.plan).not.toHaveProperty("punto");
  expect(fila.plan).not.toHaveProperty("instante");
  expect(fila.plan).not.toHaveProperty("zona");
});

it.each([{punto:{lat:91,lon:0}},{punto:{lat:5,lon:181}},{punto:{lat:null,lon:0}},
  {instante:"00:20"},{instante:9e15},{zona:"No/Existe"}])("rechaza copias con datos inválidos %o",async cambio=>{
  incorporar.mockClear();
  await expect(restaurarCopia(archivo({...plan,...cambio}))).rejects.toThrow();
  expect(incorporar).not.toHaveBeenCalled();
});

it("identifica por punto, noche y escena sin depender de la previsión ni del equipo",()=>{
  const antes = {fecha:"2027-01-01",escena:"luna",plan,estado:"realizada"};
  const otra = {fecha:plan.fecha,escena:"luna",plan:{...plan,equipo:"Móvil",sugerencia:"Otra",instante:plan.instante+60000}};
  const movida = {fecha:plan.fecha,escena:"luna",punto:plan.punto,plan:null};
  expect(mismaSalida(antes,otra)).toBe(true);
  expect(mismaSalida(movida,otra)).toBe(true);
  expect(mismaSalida(antes,{...movida,fecha:"2027-01-01"})).toBe(false);
  expect(mismaSalida(antes,{...movida,escena:"amanecer"})).toBe(false);
  expect(mismaSalida(antes,{...movida,punto:{...plan.punto,lat:42.23}})).toBe(false);
  expect(mismaSalida(antes,{...movida,punto:null})).toBe(false);
  expect(mismaSalida(movida,null)).toBe(false);
});

it("recupera un punto sin previsión y descarta datos extra del GPS",async()=>{
  await restaurarCopia(archivo(null,"2027-01-02",{estado:"planificada",punto:{...plan.punto,precision:7}}));
  const [{fila}] = incorporar.mock.lastCall[0];
  expect(puntoDeSalida(fila)).toEqual(plan.punto);
  expect(fila.plan).toBeNull();
  expect(fila.estado).toBe("planificada");
  await expect(restaurarCopia(archivo(null,plan.fecha,{punto:{lat:100,lon:2}}))).rejects.toThrow();
  await expect(restaurarCopia(archivo(plan,plan.fecha,{punto:{lat:41,lon:2}}))).rejects.toThrow();
});

it("restaura la hora elegida y el margen sin convertir cero en el valor inicial",async()=>{
  for (const margen of [0,45,1440]) {
    await restaurarCopia(archivo({...plan,horaElegida:true},plan.fecha,{margen}));
    const [{fila}] = incorporar.mock.lastCall[0];
    expect(fila.margen).toBe(margen);
    expect(fila.plan).toMatchObject({...plan,horaElegida:true});
  }
  for (const margen of [-1,1.5,1441,"30"]) {
    await expect(restaurarCopia(archivo(plan,plan.fecha,{margen}))).rejects.toThrow();
  }
});
