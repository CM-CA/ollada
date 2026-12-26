import { txt } from "./salida.js";
import { locale } from "../idioma/index.js";

export function nombreCamara(config,perfil,detalle) {
  const marca=perfil.marca!=="desconocida" && config.perfil.preguntas.find(q=>q.id==="marca").opciones.find(o=>o.id===perfil.marca)?.texto;
  const modelo=detalle.modelo.trim();
  if (marca && !modelo.toLowerCase().startsWith(marca.toLowerCase())) return [marca,modelo].filter(Boolean).join(" ");
  return modelo||txt("Cámara","Camera");
}

export function nombreObjetivo(rango) {
  const tipos={kit:txt("Kit","Kit"),angular:txt("Gran angular","Wide angle"),tele:txt("Teleobjetivo","Telephoto"),otro:txt("Otro","Other")};
  return tipos[rango.id]+" · "+rango.texto.replace("-","–")+" mm";
}

export function diametroLunar(toma) {
  const n=toma.porcentaje;
  const tamano=n.toLocaleString(locale,{maximumFractionDigits:n<.1?2:1})+"\u00a0%";
  return txt("Diámetro lunar ≈ ","Moon diameter ≈ ")+tamano+txt(" del ancho de la foto"," of the frame width");
}

export function composicion(toma) {
  const {destino,limitado,genero,porcentaje}=toma;
  if (destino==="disco") {
    if (limitado) return txt("La Luna quedará pequeña para ver cráteres. Prueba una focal más larga o encuádrala junto a una silueta lejana.","The Moon will look small for crater detail. Try a longer lens or frame it beside a distant silhouette.");
    if (porcentaje>50) return txt("Deja margen para el movimiento de la Luna. Si no cabe el disco, reduce la focal.","Leave room for the Moon to move. Zoom out if the disc does not fit.");
    return txt("Deja aire alrededor de la Luna para recortar después. Busca el detalle en el borde entre luz y sombra.","Leave space around the Moon for cropping. Look for detail along the boundary between light and shadow.");
  }
  if (destino==="entorno") return limitado?
    txt("El encuadre es estrecho. Acorta la focal para incluir más paisaje o alinea la Luna con un único elemento lejano.","The view is narrow. Use a shorter lens for more scenery or line up the Moon with one distant subject."):
    txt("Coloca una torre o una loma bajo la Luna. Expón para el disco y deja el paisaje en silueta.","Place a tower or ridge below the Moon. Expose for the disc and let the landscape fall into silhouette.");
  if (destino==="detalle") return limitado?
    txt("Esta focal puede quedarse corta para aislar un barco lejano. Busca un sujeto cercano o incorpora su reflejo.","This lens may be too short to isolate a distant boat. Look for a nearer subject or include its reflection."):
    txt("Aísla un barco o un perfil de montañas contra la zona de color. Deja espacio hacia donde se mueve el sujeto.","Isolate a boat or a ridgeline against the colour. Leave room in front of a moving subject.");
  if (limitado) return txt("El ángulo es estrecho para una panorámica. Usa una focal más corta o compón por capas con el paisaje lejano.","The angle is narrow for a wide scene. Use a shorter lens or layer distant hills.");
  return genero==="amanecer"?
    txt("Busca una línea que lleve hacia la primera luz. Si hay niebla, separa los planos con una silueta cercana.","Use a leading line towards the first light. In mist, separate the layers with a nearby silhouette."):
    txt("Si destacan las nubes, baja el horizonte al tercio inferior. Si hay reflejos, dale más espacio al agua.","Place the horizon in the lower third for dramatic clouds. Give the water more space if reflections stand out.");
}

export function nombreModo(config,perfil,toma) {
  const modos=config.perfil.marcas[perfil.marca]||config.perfil.marcas.desconocida;
  return toma.modo==="M"?"M":modos[toma.modo];
}

export function exposicion(toma,nivel) {
  if(toma.modo==="Auto") return txt("Gira la rueda a automático. La cámara elige los valores. Si el cielo sale blanco, prueba a medir sobre una zona más clara.","Turn the dial to auto. The camera sets the values. If the sky looks white, try metering a brighter area.");
  if(nivel==="empiezo") return txt("Elige ese modo en la rueda. Ajusta la apertura y el ISO. La cámara elige la velocidad. Si la Luna sale blanca, baja la compensación de exposición.","Select this mode on the dial. Set the aperture and ISO. The camera sets the shutter speed. If the Moon looks white, lower exposure compensation.");
  if(toma.modo==="Av") return txt("Fija apertura e ISO. La cámara calcula la velocidad. Si es demasiado lenta, sube el ISO. Reduce la [[compensacion|compensación]] si pierdes detalle en las luces.","Set aperture and ISO. The camera sets shutter speed. If it is too slow, raise ISO. Lower [[compensacion|exposure compensation]] if highlights clip.");
  return toma.luna?
    txt("Amplía la prueba y revisa el relieve lunar. Si pierdes textura en las luces, acorta la exposición en tercios de paso.","Zoom in to check the lunar surface. If highlights lose texture, shorten the exposure in third stops."):
    txt("Revisa el histograma RGB y protege las altas luces. Si se recortan, acorta el tiempo. Para una escena estática, prueba también ±1\u00a0EV.","Check the RGB histogram and protect highlights. If they clip, shorten the exposure. For a static scene, bracket by ±1\u00a0EV.");
}

export function enfoque(toma) {
  if(toma.luna) return txt("Amplía la vista en pantalla y enfoca el borde de la Luna.","Magnify live view and focus on the edge of the Moon.");
  if(toma.destino==="detalle") return txt("Enfoca el sujeto. Si se mueve, prueba una velocidad más rápida y compensa con ISO.","Focus on the subject. If it moves, try a faster shutter speed and compensate with ISO.");
  return txt("Enfoca a media distancia y comprueba el primer plano y el horizonte al ampliar.","Focus at mid-distance and check the foreground and horizon at high magnification.");
}
