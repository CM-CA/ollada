// La noche del calendario lunar incluye la madrugada siguiente.
// Usamos día y hora civiles, no intervalos fijos de 24 horas.
export function intervaloMareas(fecha,lunar,zona) {
  const formato = new Intl.DateTimeFormat("en-GB",{timeZone:zona || undefined,day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",hourCycle:"h23"});
  const clave = d => [d.getFullYear(),d.getMonth()+1,d.getDate()].join("-");
  const dia = clave(fecha);
  const manana = new Date(fecha);
  manana.setDate(manana.getDate()+1);
  const siguiente = clave(manana);
  const hora = ms => Number(formato.formatToParts(ms).find(p=>p.type==="hour").value);
  function incluye(ms) {
    const partes=Object.fromEntries(formato.formatToParts(ms).map(p=>[p.type, Number(p.value)]));
    const local=[partes.year,partes.month,partes.day].join("-");
    if(!lunar) return local===dia;
    return (local===dia && partes.hour>=12) || (local===siguiente && partes.hour<12);
  }
  return {incluye,hora};
}
