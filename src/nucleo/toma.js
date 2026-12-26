// Cada encuadre se resuelve en milímetros reales. La equivalencia solo sirve
// para comparar encuadres entre sensores y estimar la velocidad a pulso.
import { anguloHorizontal, denominadorPulso, rangosDe } from "./optica.js";
import { factores } from "./salida.js";

function elegir(rangos, destino, recorte) {
  function puntuacion({min,max}) {
    if(destino==="disco" || destino==="detalle") return -max;
    if(destino==="paisaje") return min;
    // Para una Luna con paisaje, buscar un encuadre medio y dejar contexto.
    const ideal=55/recorte;
    return Math.abs(Math.log(Math.min(max,Math.max(min,ideal))/ideal));
  }
  return rangos.reduce((a,b)=>puntuacion(a)<=puntuacion(b)?a:b);
}

export function encuadre(perfil,detalle,genero,preferencias={}) {
  const rangos=rangosDe(perfil,detalle);
  const recorte=factores[detalle?.sensor];
  if (!rangos.length || !recorte) return null;
  const luna=genero==="luna";
  const destino=luna ? (preferencias.destino==="entorno"?"entorno":"disco")
                      : (preferencias.destino==="detalle"?"detalle":"paisaje");
  const sugerido=elegir(rangos,destino,recorte);
  const elegido=rangos.find(r=>r.id===preferencias.objetivo);
  const rango=elegido||sugerido;
  let focal=destino==="paisaje"?rango.min:rango.max;
  if (destino==="entorno") focal=Math.min(rango.max,Math.max(rango.min,Math.round(55/recorte)));
  const equivalente=Math.round(focal*recorte);
  const angulo=anguloHorizontal(focal,detalle.sensor);
  // Diámetro angular de referencia de medio grado, para una toma horizontal sin recortar.
  const porcentaje=luna ? 100*Math.tan(Math.PI/720)/Math.tan(angulo*Math.PI/360) : null;
  // Umbrales de composición orientativos, no límites del equipo.
  const limitado=destino==="disco"?porcentaje<8:destino==="detalle"?equivalente<105:
    destino==="paisaje"?equivalente>50:equivalente>200;
  return {luna,destino,recorte,rangos,rango,sugerido,automatico:!elegido,focal,equivalente,porcentaje,limitado};
}

// Referencias para la primera prueba, no una lectura de luz. Aproximadamente
// EV 11 para la luz baja del paisaje y EV 14 para la superficie de la Luna llena.
// Al acortar la exposición por el pulso, compensar con ISO en tercios de paso.
const sensibilidades=[100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400,8000,10000,12800,16000,20000,25600];
export function ajustesDeToma(perfil,detalle,genero,sesion={},iluminacion=1) {
  const enc=encuadre(perfil,detalle,genero,sesion.tomas?.[genero]);
  if(!enc) return null;
  const tripode=(sesion.tripodeHoy??perfil.tripode)==="si";
  const {luna,destino,recorte,focal}=enc;
  const apertura=tripode && destino==="paisaje"?11:8;
  const referencia=luna ? (iluminacion>=.85?250:iluminacion>=.55?125:iluminacion>=.25?60:30)
                        : (apertura===11?15:30);
  const pulso=denominadorPulso(focal,recorte);
  const velocidad=Math.max(referencia,tripode?0:pulso,luna?125:0);
  const optimo=100*velocidad/referencia;
  const iso=sensibilidades.reduce((a,b)=>Math.abs(a-optimo)<=Math.abs(b-optimo)?a:b);
  const modo=perfil.nivel==="controlo"?"M":perfil.nivel==="empiezo"&&!luna?"Auto":"Av";
  return {...enc,genero,tripode,apertura,velocidad,iso,modo};
}

// La hiperfocal y el ejemplo de paisaje siguen la última escena de luz baja.
// Estrellas se calcula con el extremo más abierto de los objetivos registrados.
export function paisajeActual(perfil,detalle,sesion) {
  const genero=sesion.pestana==="amanecer"?"amanecer":"atardecer";
  return ajustesDeToma(perfil,detalle,genero,sesion);
}
