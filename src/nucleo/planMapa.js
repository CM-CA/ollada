export function destinoMapa(fecha,lunar){
  const dia=[fecha.getFullYear(),String(fecha.getMonth()+1).padStart(2,'0'),String(fecha.getDate()).padStart(2,'0')].join('-');
  return {dia,lunar};
}
export function resolverPlan(plan,listas,actual){
  if(!plan||!listas)return null;
  const pestana = plan.escena ?? (plan.lunar ? "luna" :
    actual && actual !== "luna" ? actual :
    ["atardecer","amanecer"].find(id=>listas[id]?.some(d=>d.fecha===plan.dia)) ?? "atardecer");
  const lista=listas[pestana]||[];
  const indice=lista.findIndex(d=>d.fecha===plan.dia);
  return {pestana,indice:Math.max(0,indice),sinFecha:indice<0};
}
