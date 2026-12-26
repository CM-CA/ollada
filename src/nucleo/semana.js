export const DIAS_PLAN=7;

// Los días se cuentan por calendario, incluso en los cambios de hora.
export function semanaMapa(inicio,seleccion,ahora=new Date()){
  const base=Date.UTC(ahora.getFullYear(),ahora.getMonth(),ahora.getDate());
  function offset(iso){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return NaN;
    return (Date.parse(iso)-base)/86400000;
  }
  const elegido=offset(seleccion);
  const primero=offset(inicio);
  const desde=primero>=-1&&primero<=1?primero:elegido===7?1:elegido===-1?-1:0;
  const dias=Array.from({length:DIAS_PLAN},(_,i)=>desde+i);
  return {dias,dia:dias.includes(elegido)?elegido:desde};
}
