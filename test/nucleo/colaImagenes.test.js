import { expect, it } from "vitest";
import { colaImagenes } from "../../src/nucleo/colaImagenes.js";

const turno = () => new Promise(r=>setTimeout(r,0));
it("limita a dos tareas, retira las que ya no se ven y sigue tras un error",async()=>{
  const encolar=colaImagenes(2), iniciadas=[], terminar=[];
  for(let i=0;i<6;i++){
    const cancelar=encolar(async()=>{
      iniciadas.push(i);
      await new Promise((resolve,reject)=>terminar[i]=[resolve,reject]);
    });
    if(i===2 || i===4) cancelar();
  }
  await turno();
  expect(iniciadas).toEqual([0,1]);
  terminar[0][1](Error("decodificación"));
  await turno();
  expect(iniciadas).toEqual([0,1,3]);
  terminar[1][0]();
  await turno();
  expect(iniciadas).toEqual([0,1,3,5]);
  terminar[3][0]();terminar[5][0]();
  await turno();
});
