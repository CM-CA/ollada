import {expect,it} from "vitest";
import {resumenSalida,ordenarCatalogo,seleccionarPagina} from "../../src/nucleo/catalogoDiario.js";
import {mismaSalida} from "../../src/nucleo/referenciaPlan.js";
it("retiene solo campos de catálogo, incluida la identidad de una noche lunar",()=>{
  const completa={id:"a",fecha:"2027-01-02",creada:1,favorita:true,escena:"luna",
    notas:"privadas",miniatura:new Blob(["x"]),ajustes:"f/8",revision:"r",
    plan:{fecha:"2027-01-01",punto:{lat:42,lon:-8},titulo:"Previsión"}};
  const resumen=resumenSalida(completa);
  expect(resumen).not.toHaveProperty("notas");
  expect(resumen).not.toHaveProperty("miniatura");
  expect(resumen).not.toHaveProperty("ajustes");
  expect(resumen.plan).not.toHaveProperty("titulo");
  expect(mismaSalida(resumen,completa)).toBe(true);
});
it("ordena y pagina con filtro global, saltos directos y desempate estable",()=>{
  const filas=ordenarCatalogo(Array.from({length:1001},(_,i)=>({
    id:String(i).padStart(4,"0"),fecha:"2026-01-01",creada:i,favorita:i%2===0
  })).reverse());
  expect(seleccionarPagina(filas,1).seleccion[0].id).toBe("1000");
  expect(seleccionarPagina(filas,11).seleccion.map(f=>f.id)).toEqual(["0000"]);
  expect(seleccionarPagina(filas,9,true).pagina).toBe(6);
  expect(seleccionarPagina(filas,1,true,"0000").pagina).toBe(6);
  expect(seleccionarPagina(filas,1,false,"0100").pagina).toBe(10);
  expect(ordenarCatalogo([{id:"b",fecha:"2026-01-01",creada:1},{id:"a",fecha:"2026-01-01",creada:1}])[0].id).toBe("a");
});
