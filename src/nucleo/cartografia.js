const limitar=(v,min,max)=>Math.min(max,Math.max(min,v));
export function proyectar({lat,lon},n){
  const rad=limitar(lat,-85.05112878,85.05112878)*Math.PI/180;
  return {x:(lon+180)/360*n,y:limitar((1-Math.asinh(Math.tan(rad))/Math.PI)/2*n,0,n-1e-8)};
}
export function desplazar({x,y},dx,dy,n){
  const u=((x+dx/256)%n+n)%n;
  const v=limitar(y+dy/256,0,n-1e-8);
  return {lon:u/n*360-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*v/n)))*180/Math.PI};
}
export function distanciaX(x,centro,n){
  const d=x-centro;
  return (d-Math.round(d/n)*n)*256;
}

// Sin precargar teselas fuera de la zona visible: al desplazar, se solicitan las nuevas.
export function teselasDeVista({x,y},ancho,alto,n) {
  if(!(ancho>0&&alto>0&&n>0))return {columnas:[],filas:[]};
  const rango=(min,max)=>Array.from({length:Math.max(0,max-min+1)},(_,i)=>min+i);
  return {
    columnas:rango(Math.floor(x-ancho/512),Math.ceil(x+ancho/512)-1),
    filas:rango(Math.max(0,Math.floor(y-alto/512)),Math.min(n-1,Math.ceil(y+alto/512)-1))
  };
}

// Escala local de las teselas de 256 px en Web Mercator.
export function radioPrecision({lat, precision}, n) {
  const rad = limitar(lat, -85.05112878, 85.05112878) * Math.PI / 180;
  return precision * 256 * n / (2 * Math.PI * 6378137 * Math.cos(rad));
}

// Se ajusta solo al centrar por primera vez. Las lecturas siguientes respetan el zoom manual.
export function zoomUbicacion(posicion) {
  return limitar(Math.floor(Math.log2(48 / radioPrecision(posicion, 1))), 3, 18);
}
