import { it, expect, vi } from "vitest";
import { seguirGps } from "../../src/proveedores/gps.js";
import { radioPrecision, zoomUbicacion } from "../../src/nucleo/cartografia.js";

const coords = {latitude:42.23, longitude:-8.72, accuracy:8};
function preparar(){
  const recibir=vi.fn(), fallo=vi.fn(), clearWatch=vi.fn();
  const watchPosition=vi.fn(()=>0);
  const cerrar=seguirGps(recibir,fallo,{geolocation:{watchPosition,clearWatch}});
  const [emitir, rechazar, opciones]=watchPosition.mock.calls[0];
  return {recibir, fallo, cerrar, emitir, rechazar, opciones, clearWatch};
}

it("sigue el movimiento y descarta lecturas tardías al detener el GPS, incluso con id cero",()=>{
  const {recibir,fallo,cerrar,emitir,rechazar,opciones,clearWatch}=preparar();
  expect(opciones).toMatchObject({enableHighAccuracy:true,maximumAge:0});
  emitir({coords});
  emitir({coords:{...coords, latitude:42.24, accuracy:6}});
  expect(recibir.mock.calls.map(([p])=>p)).toEqual([
    {lat:42.23,lon:-8.72,precision:8},{lat:42.24,lon:-8.72,precision:6}
  ]);
  cerrar();
  cerrar();
  emitir({coords});
  rechazar({code:1});
  expect(recibir).toHaveBeenCalledTimes(2);
  expect(fallo).not.toHaveBeenCalled();
  expect(clearWatch.mock.calls).toEqual([[0]]);
});

it.each([[1,"denegado"],[2,"no-disponible"],[3,"tiempo"]])("libera el GPS ante el error %i",(code,codigo)=>{
  const {rechazar,fallo,clearWatch,emitir,recibir}=preparar();
  rechazar({code});
  emitir({coords});
  expect(fallo).toHaveBeenCalledWith(codigo);
  expect(clearWatch).toHaveBeenCalledOnce();
  expect(recibir).not.toHaveBeenCalled();
});

it("maneja permisos bloqueados y dispositivos sin servicio de ubicación",()=>{
  const fallo=vi.fn();
  seguirGps(vi.fn(),fallo,{})();
  seguirGps(vi.fn(),fallo,{get geolocation(){throw new DOMException("","SecurityError")}})();
  expect(fallo.mock.calls).toEqual([["no-disponible"],["denegado"]]);
});

it.each([{latitude:91},{longitude:-181},{accuracy:-1},{accuracy:NaN},{longitude:null}])("rechaza datos fuera de rango %o",cambio=>{
  const {emitir,fallo,recibir}=preparar();
  emitir({coords:{...coords,...cambio}});
  expect(recibir).not.toHaveBeenCalled();
  expect(fallo).toHaveBeenCalledWith("no-disponible");
});

it("el círculo escala con el zoom y con la latitud del observador",()=>{
  const ecuador={lat:0,precision:100};
  const r=radioPrecision(ecuador,2**16);
  expect(r).toBeCloseTo(41.865,2);
  expect(radioPrecision({lat:60,precision:100},2**16)).toBeCloseTo(2*r,5);
  expect(radioPrecision(ecuador,2**17)).toBeCloseTo(2*r,5);
  expect(zoomUbicacion(ecuador)).toBe(16);
  expect(zoomUbicacion({lat:90,precision:0})).toBe(18);
  expect(zoomUbicacion({lat:-90,precision:1e6})).toBe(3);
});
