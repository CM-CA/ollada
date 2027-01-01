import {beforeEach, expect, it, vi} from "vitest";
import {revisarCopia, restaurarCopia} from "../../src/proveedores/copiaDiario.js";
import {listarIds, miniaturaDeCopia, incorporar} from "../../src/proveedores/diario.js";

vi.mock("../../src/proveedores/diario.js",()=>({
  listarIds:vi.fn(), miniaturaDeCopia:vi.fn(), incorporar:vi.fn(), instantanea:vi.fn()
}));

const fila=i=>({id:"00000000-0000-4000-8000-"+String(i).padStart(12,"0"),creada:i,lugar:"Prueba "+i,
  fecha:"2026-01-01",hora:"21:30",escena:"luna",equipo:"",objetivo:"",ajustes:"",notas:"",
  foto:true,favorita:false,bytes:4});
function archivo(salidas,bytes=4*salidas.length){
  const indice=new TextEncoder().encode(JSON.stringify({formato:"ollada-diario-1",salidas}));
  const cabecera=new DataView(new ArrayBuffer(4));cabecera.setUint32(0,indice.length);
  return new Blob([cabecera,indice,new Uint8Array(bytes)]);
}
beforeEach(()=>{
  vi.clearAllMocks();
  listarIds.mockResolvedValue([]);
  miniaturaDeCopia.mockResolvedValue(new Blob(["miniatura"]));
});
it.each([
  {salidas:[fila(1),{...fila(2),bytes:-1}],bytes:8},
  {salidas:[fila(1),fila(1)],bytes:8},
  {salidas:[fila(1),fila(2)],bytes:7},
  {salidas:[fila(1),fila(2)],bytes:9}
])("comprueba toda la estructura antes de decodificar una imagen",async({salidas,bytes})=>{
  await expect(restaurarCopia(archivo(salidas,bytes))).rejects.toThrow();
  expect(miniaturaDeCopia).not.toHaveBeenCalled();
  expect(incorporar).not.toHaveBeenCalled();
});
it("omite las fotos ya guardadas, mantiene el formato y comunica progreso real",async()=>{
  listarIds.mockResolvedValue([fila(1).id]);
  const progreso=vi.fn();
  const datos=await revisarCopia(archivo([fila(1),fila(2),fila(3)]),progreso);
  expect(datos.nuevas.map(n=>n.fila.id)).toEqual([fila(2).id,fila(3).id]);
  expect(miniaturaDeCopia).toHaveBeenCalledTimes(2);
  expect(datos.nuevas.every(n=>n.foto.size===4&&n.fila.miniatura instanceof Blob)).toBe(true);
  expect(progreso.mock.calls).toEqual([
    ["validar",0,3],["validar",1,3],["validar",2,3],["validar",3,3],
    ["miniaturas",0,2],["miniaturas",1,2],["miniaturas",2,2]
  ]);
  expect(incorporar).not.toHaveBeenCalled();
});
