import {test,expect} from 'vitest';
import {actualizarNombre,cargar} from '../../src/nucleo/lugar.js';
test('Renombrar el favorito actual actualiza Hoy y conserva el punto al recargar',()=>{
  const datos=new Map();
  const almacen={setItem:(k,v)=>datos.set(k,v),getItem:k=>datos.get(k)};
  const lugar={lat:42.23,lon:-8.72,nombre:'Vigo',origen:'busqueda'};
  const estado={lugar,nombreLugar:'Vigo'};
  expect(actualizarNombre(estado,'O Castro',almacen)).toBe(true);
  expect(estado.nombreLugar).toBe('O Castro');
  expect(estado.lugar).toBe(lugar);
  expect(cargar(almacen)).toEqual({lat:42.23,lon:-8.72,nombre:'O Castro',origen:'busqueda'});
});
