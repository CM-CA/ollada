// Solo los campos necesarios para el orden, filtro, revisión y detección de planes
// repetidos. Nunca conservar aquí las notas, ajustes ni las miniaturas.
export function resumenSalida(s) {
  const {id, fecha, creada, favorita, escena, revision, punto, plan} = s;
  return {id, fecha, creada, favorita, escena, revision, punto,
    ...(plan ? {plan:{fecha:plan.fecha,punto:plan.punto}} : {})};
}
export function ordenarCatalogo(items) {
  return items.sort((a,b)=>b.fecha.localeCompare(a.fecha)||b.creada-a.creada||
    (a.id<b.id ? -1 : a.id>b.id ? 1 : 0));
}
export const POR_PAGINA = 100;
export function seleccionarPagina(catalogo, numero=1, favoritas=false, id=null) {
  const filtradas=favoritas ? catalogo.filter(s=>s.favorita) : catalogo;
  const indice=id==null ? -1 : filtradas.findIndex(s=>s.id===id);
  const pagina=Math.min(Math.max(1,indice<0 ? numero : Math.floor(indice/POR_PAGINA)+1),
    Math.max(1,Math.ceil(filtradas.length/POR_PAGINA)));
  const desde=(pagina-1)*POR_PAGINA;
  return {pagina, seleccion:filtradas.slice(desde,desde+POR_PAGINA)};
}
