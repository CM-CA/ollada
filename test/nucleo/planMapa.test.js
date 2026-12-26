import {test,expect} from 'vitest';
import {destinoMapa,resolverPlan} from '../../src/nucleo/planMapa.js';
const listas={luna:[{fecha:'2026-12-31'},{fecha:'2027-01-01'}],amanecer:[{fecha:'2027-01-01'}]};
test('espera la previsión y recupera la fecha lunar al cambiar de año',()=>{
 const plan=destinoMapa(new Date(2027,0,1,0,5),true);
 expect(resolverPlan(plan,null,'amanecer')).toBeNull();
 expect(resolverPlan(plan,listas,'amanecer')).toEqual({pestana:'luna',indice:1,sinFecha:false});
});
test('avisa al faltar la fecha y respeta la pestaña diurna',()=>{
 expect(resolverPlan(destinoMapa(new Date(2027,0,5),false),listas,'amanecer')).toEqual({pestana:'amanecer',indice:0,sinFecha:true});
});
test('desactivar el recorrido lunar devuelve el día a una pestaña solar disponible',()=>{
 const plan=destinoMapa(new Date(2027,0,1,12),false);
 expect(resolverPlan(plan,listas,'luna')).toEqual({pestana:'amanecer',indice:0,sinFecha:false});
});
