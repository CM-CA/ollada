// La hiperfocal: el mismo paisaje visto de lado, dos veces, con la cámara a la izquierda, una flor a 1 m, un árbol más lejos y los montes al
// fondo. Enfocado al infinito (1), la zona nítida empieza en 2 m y la flor sale borrosa; enfocado a la hiperfocal, 2 m (2), empieza en 1 m y
// sale nítido todo. Los números son los del ejemplo de la lección: 18 mm y f/8 en una cámara APS-C. Es un esquema: usa los colores del tema.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

export default {
  ancho: 358, alto: 270,
  claves: { rotulos: 2, lineas: 2, distancias: 2 },
  pintar({ rotulos, lineas, distancias }) {
    const px = 8, pw = 342, ph = 78;
    // Dónde está cada cosa: la flor a 1 m, 2 m, el árbol y el infinito (la escala no es lineal: es un esquema)
    const X1 = 104, X2 = 168, XARBOL = 236, XINF = 326, XFLOR = X1 + 7;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    const fila = (r, desde, enfoque) => {
      const py = 8 + r * 130, suelo = py + 58, id = "ab"[r];
      // Lo que cae dentro de la zona nítida va con trazo firme; lo de fuera, discontinuo y pálido, como en «macro»
      const trazo = (x, ancho = 2.2) => (x >= desde ? `stroke="${TINTA}" stroke-width="${ancho}"` : `stroke="${TINTA}" stroke-width="${ancho - 0.4}" stroke-dasharray="3 3" opacity=".45"`);
      // La flor, un poco más allá de 1 m, para que la raya del borde de la zona nítida no la cruce
      const flor = (() => {
        const x = XFLOR, cy = suelo - 30, petalos = [0, 60, 120, 180, 240, 300].map((g) => `<ellipse cx="${x}" cy="${cy - 6}" rx="3" ry="5.5" transform="rotate(${g} ${x} ${cy})" fill="${FONDO}" ${trazo(x, 1.8)}/>`).join("");
        return `<path d="M${x} ${suelo}Q${x - 3} ${suelo - 14} ${x} ${cy + 6}" fill="none" ${trazo(x)} stroke-linecap="round"/>${petalos}<circle cx="${x}" cy="${cy}" r="3.5" fill="${TINTA}" opacity="${x >= desde ? 1 : 0.35}"/>`;
      })();
      const arbol = `<path d="M${XARBOL} ${suelo}V${suelo - 16}" ${trazo(XARBOL, 2.6)}/><circle cx="${XARBOL}" cy="${suelo - 28}" r="13" fill="${SUAVE}" fill-opacity=".45" ${trazo(XARBOL)}/>`;
      const montes = `<path d="M262 ${suelo}L288 ${py + 28}L304 ${py + 38}L318 ${py + 24}L352 ${py + 44}V${suelo}Z" fill="${SUAVE}" fill-opacity=".3" ${trazo(300)} stroke-linejoin="round"/>`;
      // La cámara, de lado, sobre un trípode, mirando a la derecha
      const camara = `<path d="M${px + 16} ${suelo - 10}L${px + 10} ${suelo}M${px + 16} ${suelo - 10}L${px + 22} ${suelo}" stroke="${TINTA}" stroke-width="2" stroke-linecap="round"/>
    <rect x="${px + 7}" y="${suelo - 26}" width="20" height="16" rx="3" fill="${SUAVE}" fill-opacity=".55" stroke="${TINTA}" stroke-width="2.2"/><rect x="${px + 27}" y="${suelo - 23}" width="8" height="10" rx="1.5" fill="${TINTA}"/>`;
      // La marca de enfoque: un triángulo arriba, donde está enfocado
      const foco = `<path d="M${enfoque - 6} ${py + 6}H${enfoque + 6}L${enfoque} ${py + 15}Z" fill="${TINTA}"/>`;
      // La escala, bajo el suelo: 1 m, 2 m y el infinito (dibujado: la letra de la app no tiene «∞»)
      const infinito = `<path d="M${XINF} ${suelo + 11}c-2.2-3.2-7-3.2-7 0s4.8 3.2 7 0s7-3.2 7 0s-4.8 3.2-7 0" fill="none" stroke="${SUAVE}" stroke-width="1.6"/>`;
      const escala = `<path d="M${X1} ${suelo}v4M${X2} ${suelo}v4" stroke="${SUAVE}" stroke-width="1.5"/>${texto(X1, suelo + 16, 600, 13, SUAVE, distancias[0], "middle")}${texto(X2, suelo + 16, 600, 13, SUAVE, distancias[1], "middle")}${infinito}`;
      return `<defs><clipPath id="dib-hiperfocal-${id}"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-hiperfocal-${id})">
    <rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${SUAVE}" opacity=".14"/>
    <rect x="${desde}" y="${py + 4}" width="${px + pw - desde}" height="${suelo - py - 4}" fill="${SUAVE}" opacity=".3"/>
    <path d="M${desde} ${py + 4}V${suelo}" stroke="${TINTA}" stroke-width="1.5" stroke-dasharray="3 4" opacity=".6"/>
    <path d="M${px} ${suelo}H${px + pw}" stroke="${SUAVE}" stroke-width="1.5"/>
    ${montes}
    ${arbol}
    ${flor}
    ${camara}
    ${foco}
    ${escala}
  </g>
  <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>
  ${marca(px + 16, py + 98, r + 1)}${texto(px + 34, py + 104, 700, 17, TINTA, rotulos[r])}${texto(px + 34, py + 124, 600, 15, SUAVE, lineas[r])}`;
    };
    return envolver(358, 270, `${fila(0, X2, XINF)}
  ${fila(1, X1, X2)}`);
  }
};
