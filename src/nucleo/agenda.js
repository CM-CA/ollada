// Cada acción externa parte de una salida concreta, nunca del GPS ni del último mapa.
const minuto = 60000;
export const margenInicial = 30;
export const margenValido = m => Number.isInteger(m) && m>=0 && m<=1440;
const utc = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g,"");

export function destino(punto) {
  if (!Number.isFinite(punto?.lat) || !Number.isFinite(punto?.lon) ||
      Math.abs(punto.lat)>90 || Math.abs(punto.lon)>180) return "";
  return punto.lat + "," + punto.lon;
}

export function comoLlegar(lugar) {
  if (!lugar?.trim()) return null;
  return "https://www.google.com/maps/dir/?" + new URLSearchParams({api:"1",destination:lugar.trim()});
}

export function horario(instante, margen, prepararse, salir) {
  const tiempos = [margen,prepararse,salir];
  if (!Number.isFinite(instante) || !tiempos.every(margenValido)) return null;
  if (prepararse && salir && prepararse<=salir) return null;
  // La órbita usa segundos. La cita y sus avisos usan el minuto que se muestra.
  instante = Math.floor(instante/minuto)*minuto;
  const inicio = instante - margen*minuto;
  const avisos = [prepararse,salir].map(m => m ? inicio-m*minuto : null);
  const fin = instante+30*minuto;
  // El formato del calendario requiere años de cuatro cifras, también en UTC.
  const primero = Math.min(inicio, ...avisos.filter(t => t != null));
  if (primero < Date.parse("0001-01-01T00:00:00Z") || fin >= Date.UTC(10000,0,1)) return null;
  return {instante, inicio, fin, avisos};
}

// El formulario de Google admite los datos del evento. Las notificaciones se
// confirman allí. No se envían credenciales ni se escribe en la cuenta.
export function enlaceCalendar({titulo, lugar, detalle, horario:h, zona}) {
  const params = new URLSearchParams({action:"TEMPLATE",text:titulo,location:lugar,
    dates:utc(h.inicio)+"/"+utc(h.fin),ctz:zona,details:detalle});
  return "https://calendar.google.com/calendar/render?" + params;
}

const proteger = texto => texto.replaceAll("\\","\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/([,;])/g,"\\$1");
const encoder = new TextEncoder();
function plegar(linea) {
  // RFC 5545 limita las líneas físicas a 75 octetos, también con tildes y emoji.
  let salida = "", n = 0;
  for (const letra of linea) {
    const bytes = encoder.encode(letra).length;
    if (n+bytes > 75) { salida+="\r\n "; n=1; }
    salida+=letra;
    n+=bytes;
  }
  return salida;
}
export function archivoCalendar({id,titulo,lugar,detalle,horario:h,etiquetas},ahora=Date.now()) {
  const lineas = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Ollada//Diario//ES","BEGIN:VEVENT",
    "UID:"+proteger(id)+"@ollada","DTSTAMP:"+utc(ahora),"DTSTART:"+utc(h.inicio),"DTEND:"+utc(h.fin),
    "SUMMARY:"+proteger(titulo),"LOCATION:"+proteger(lugar),"DESCRIPTION:"+proteger(detalle)];
  h.avisos.forEach((t,i)=>{
    if (t!=null) lineas.push("BEGIN:VALARM","ACTION:DISPLAY","TRIGGER:-PT"+((h.inicio-t)/minuto)+"M",
      "DESCRIPTION:"+proteger(etiquetas[i]+" · "+titulo),"END:VALARM");
  });
  return [...lineas,"END:VEVENT","END:VCALENDAR"].map(plegar).join("\r\n")+"\r\n";
}
