import {beforeEach,afterEach,test,expect,vi} from 'vitest';
import {hoy} from '../../src/estado/hoy/estado.svelte.js';
import {elegirObjetivo,elegirEncuadre,elegirTripode,abrirAsistente,elegirOpcion,accionAsistente,pasosEquipo,focalesValidas} from '../../src/estado/hoy/equipo.svelte.js';
import {CLAVE} from '../../src/nucleo/perfil.js';
vi.mock('../../src/estado/datos.js',async()=>({config:{perfil:(await import('../../data/es/perfil.json')).default}}));
vi.mock('../../src/estado/hoy/estado.svelte.js',()=>({hoy:{},repintar:vi.fn()}));
let data;
const perfil={equipo:'camara',marca:'canon',objetivos:['kit','tele'],tripode:'si',nivel:'defiendo',respondidas:['equipo','marca','objetivos','tripode','nivel']};
const detalle={modelo:'EOS 600D',sensor:1,kit:'18-55',tele:'55-250',accesorios:[0]};
beforeEach(()=>{
  data=new Map([[CLAVE,JSON.stringify(perfil)],['ollada:detalle',JSON.stringify({canon:detalle})]]);
  vi.stubGlobal('localStorage',{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
  hoy.perfil=structuredClone(perfil);
  hoy.asistente=null;
});
afterEach(()=>vi.unstubAllGlobals());
test('precarga el perfil completo y cancelar conserva el equipo anterior',()=>{
  abrirAsistente(false);
  expect(hoy.asistente.detalle).toMatchObject(detalle);
  expect(hoy.asistente.perfil).toEqual(perfil);
  elegirOpcion('movil');
  expect(pasosEquipo(hoy.asistente.perfil)).toHaveLength(5);
  accionAsistente('cancelar');
  expect(hoy.perfil).toEqual(perfil);
  expect(JSON.parse(data.get(CLAVE))).toEqual(perfil);
});
test('guarda los cambios juntos, sin tocar las otras marcas',()=>{
  abrirAsistente(false);
  accionAsistente('siguiente'); // marca
  elegirOpcion('nikon');
  expect(hoy.asistente.detalle.modelo).toBe('');
  accionAsistente('siguiente'); // cámara
  hoy.asistente.detalle.modelo='D3500';
  accionAsistente('siguiente'); // objetivos
  hoy.asistente.detalle.tele='500-100';
  expect(focalesValidas(hoy.asistente)).toBeFalsy();
  accionAsistente('siguiente');
  expect(hoy.asistente.paso).toBe(3);
  hoy.asistente.detalle.tele='55 – 200';
  accionAsistente('siguiente');
  accionAsistente('siguiente');
  hoy.asistente.detalle.accesorios=[1];
  accionAsistente('siguiente');
  accionAsistente('siguiente');
  expect(hoy.asistente.paso).toBe(7);
  expect(JSON.parse(data.get(CLAVE))).toEqual(perfil);
  accionAsistente('guardar');
  expect(hoy.asistente).toBeNull();
  expect(hoy.perfil.marca).toBe('nikon');
  const g=JSON.parse(data.get('ollada:detalle'));
  expect(g.canon).toEqual(detalle);
  expect(g.nikon).toMatchObject({modelo:'D3500',sensor:0,tele:'55-200',accesorios:[1]});
  expect(JSON.parse(data.get(CLAVE)).marca).toBe('nikon');
});
test('guarda focales opcionales y densidad ND seleccionada',()=>{
  abrirAsistente(false);
  accionAsistente('siguiente'); accionAsistente('siguiente'); accionAsistente('siguiente');
  elegirOpcion('angular');
  hoy.asistente.detalle.angular='10-18';
  elegirOpcion('otro');
  expect(focalesValidas(hoy.asistente)).toBe(true);
  accionAsistente('siguiente'); accionAsistente('siguiente');
  hoy.asistente.detalle.nd=6;
  accionAsistente('siguiente'); accionAsistente('siguiente');
  accionAsistente('guardar');
  const g=JSON.parse(data.get('ollada:detalle'));
  expect(g.canon).toMatchObject({angular:'10-18',otro:'',nd:6});
  abrirAsistente(false);
  expect(hoy.asistente.detalle.nd).toBe(6);
});
test("las elecciones de la salida se conservan al cancelar y se reinician al guardar equipo",()=>{
  hoy.tomas={};
  elegirObjetivo("kit","luna");
  elegirEncuadre("luna","entorno");
  elegirTripode("no");
  expect(hoy.tomas.luna).toEqual({objetivo:"kit",destino:"entorno"});
  expect(hoy.perfil.tripode).toBe("si");
  expect(JSON.parse(data.get(CLAVE))).toEqual(perfil);
  abrirAsistente(false);
  accionAsistente("cancelar");
  expect(hoy.tomas.luna.objetivo).toBe("kit");
  expect(hoy.tripodeHoy).toBe("no");
  abrirAsistente(false);
  accionAsistente("guardar");
  expect(hoy.tomas).toEqual({});
  expect(hoy.tripodeHoy).toBeNull();
});
