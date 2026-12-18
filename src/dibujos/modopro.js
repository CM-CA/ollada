// El modo Pro del móvil: la pantalla del móvil, tumbado, en el modo Pro, apuntando a una carretera de noche con las estelas de los coches. Abajo,
// la barra de mandos: 1, el tiempo (el elegido, con su regla encima); 2, el ISO; 3, el enfoque a mano, y 4, el color de la luz, en kelvin.
// Arriba, la apertura con un candado: en el móvil es fija. Debajo del móvil, qué decide cada mando. La pantalla es una foto: colores fijos,
// iguales en claro y oscuro (como en «nocturna»); el móvil, la leyenda y sus textos usan los del tema.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

// Los colores de la pantalla: la noche, la carretera, las luces y los mandos, que son blancos sobre una barra oscura
const C = { cieloAlto: "#141b3d", cieloBajo: "#3f4f91", ciudad: "#0b0f22", ventana: "#ffd27a", suelo: "#10131f", carretera: "#1d2134", borde: "#2c3150",
  blanca: "#fff3cf", roja: "#ff5a48", farola: "#ffd9a0", mando: "#ffffff", elegido: "#ffd54a", lateral: "#0b0d14" };

// Un candado pequeño: el cuerpo y el arco, con su color
const candado = (x, y, color, k = 1) => `<rect x="${x - 4.5 * k}" y="${y - 1 * k}" width="${9 * k}" height="${7 * k}" rx="${1.5 * k}" fill="${color}"/>
  <path d="M${x - 2.8 * k} ${y - 1 * k}V${y - 3.6 * k}A${2.8 * k} ${2.8 * k} 0 0 1 ${x + 2.8 * k} ${y - 3.6 * k}V${y - 1 * k}" fill="none" stroke="${color}" stroke-width="${1.6 * k}"/>`;

export default {
  ancho: 358, alto: 268,
  claves: { modo: null, mandos: 4, apertura: null, leyenda: 4, fija: null },
  pintar({ modo, mandos, apertura, leyenda, fija }) {
    // El móvil y su pantalla: a la izquierda, el visor; a la derecha, la columna del botón de disparo
    const px = 16, py = 16, pw = 326, ph = 148, vw = 270, x0 = px, y0 = py, hz = py + 62, fx = px + 162;
    const estela = (xa, xb, xc, xd, color, curva) => `<path d="M${xa} ${py + ph}Q${xa + curva} ${hz + 40} ${xc} ${hz + 2}L${xd} ${hz + 2}Q${xb + curva} ${hz + 40} ${xb} ${py + ph}Z" fill="${color}"/>`;
    const farola = (x, y, alto, brazo, r) => `<path d="M${x} ${y + alto}V${y}h${brazo}" fill="none" stroke="${C.ciudad}" stroke-width="${r / 4}"/>
    <circle cx="${x + brazo}" cy="${y + 1}" r="${r}" fill="url(#dib-modopro-farola)"/><circle cx="${x + brazo}" cy="${y + 1}" r="${r / 4}" fill="${C.farola}"/>`;
    const edificios = [[0, 18, 22], [24, 26, 14], [52, 14, 30], [70, 24, 18], [98, 30, 10], [132, 34, 8], [196, 28, 12], [214, 20, 24], [236, 30, 16], [250, 20, 28]]
      .map(([x, w, h]) => `<rect x="${x0 + x}" y="${hz - h}" width="${w}" height="${h + 2}" fill="${C.ciudad}"/>`).join("");
    const ventanas = [[6, 10], [12, 16], [30, 20], [58, 22], [62, 12], [76, 16], [218, 14], [226, 8], [240, 12], [256, 18], [262, 10]]
      .map(([x, h]) => `<rect x="${x0 + x}" y="${hz - h}" width="3" height="3" fill="${C.ventana}"/>`).join("");
    const escena = `<defs><clipPath id="dib-modopro-pantalla"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="10"/></clipPath>
    <linearGradient id="dib-modopro-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.cieloAlto}"/><stop offset="1" stop-color="${C.cieloBajo}"/></linearGradient>
    <radialGradient id="dib-modopro-farola"><stop offset="0" stop-color="${C.farola}" stop-opacity=".85"/><stop offset="1" stop-color="${C.farola}" stop-opacity="0"/></radialGradient></defs>
  <g clip-path="url(#dib-modopro-pantalla)">
    <rect x="${px}" y="${py}" width="${vw}" height="${hz - py}" fill="url(#dib-modopro-cielo)"/>
    ${edificios}${ventanas}
    <rect x="${px}" y="${hz}" width="${vw}" height="${py + ph - hz}" fill="${C.suelo}"/>
    <path d="M${x0 + 18} ${py + ph}L${fx - 4} ${hz}H${fx + 4}L${x0 + vw - 8} ${py + ph}Z" fill="${C.carretera}"/>
    <path d="M${fx} ${hz + 4}L${fx - 22} ${py + ph}" stroke="${C.borde}" stroke-width="2" stroke-dasharray="6 7"/>
    ${estela(x0 + 40, x0 + 50, fx - 3, fx - 2, C.blanca, 18)}${estela(x0 + 62, x0 + 69, fx - 1.5, fx - 0.8, C.blanca, 12)}
    ${estela(x0 + vw - 62, x0 + vw - 52, fx + 2, fx + 3, C.roja, -16)}${estela(x0 + vw - 40, x0 + vw - 33, fx + 1, fx + 1.8, C.roja, -10)}
    ${farola(x0 + 22, hz - 30, 96, 12, 10)}${farola(fx - 40, hz - 12, 26, 6, 6)}${farola(x0 + vw - 22, hz - 30, 96, -12, 10)}${farola(fx + 40, hz - 12, 26, -6, 6)}
    <rect x="${px + vw}" y="${py}" width="${pw - vw}" height="${ph}" fill="${C.lateral}"/>
    ${texto(px + vw + 28, py + 26, 800, 11, C.elegido, modo, "middle")}
    <circle cx="${px + vw + 28}" cy="${py + 76}" r="15" fill="${C.mando}"/><circle cx="${px + vw + 28}" cy="${py + 76}" r="11.5" fill="none" stroke="${C.lateral}" stroke-width="1.5"/>
    <rect x="${px + vw + 19}" y="${py + 118}" width="18" height="18" rx="4" fill="#3a4a7a" stroke="${C.mando}" stroke-opacity=".7"/>
  </g>`;
    // Encima de la escena: la apertura, fija, con su candado; la regla del tiempo, con el punto en el elegido; y la barra de los cuatro mandos
    const fija1 = `<rect x="${px + 8}" y="${py + 8}" width="62" height="19" rx="9.5" fill="#000000" fill-opacity=".5"/>
  ${candado(px + 19, py + 18, C.mando)}${texto(px + 28, py + 22, 700, 11, C.mando, apertura)}`;
    const regla = Array.from({ length: 21 }, (_, i) => `<path d="M${px + 26 + i * 11} ${py + 108 - (i % 5 === 0 ? 4 : 2)}V${py + 108 + (i % 5 === 0 ? 4 : 2)}" stroke="${C.mando}" stroke-opacity=".6" stroke-width="1.2"/>`).join("")
      + `<path d="M${px + 26} ${py + 108}H${px + 246}" stroke="${C.mando}" stroke-opacity=".35" stroke-width="1"/><circle cx="${px + 180}" cy="${py + 108}" r="5.5" fill="${C.elegido}"/>`;
    const ancho = 62, hueco = 4, xb = px + 5;
    const barra = `<rect x="${px}" y="${py + 118}" width="${vw}" height="30" fill="#000000" fill-opacity=".55"/>` + mandos.map((m, i) => {
      const x = xb + i * (ancho + hueco), color = i === 0 ? C.elegido : C.mando;
      return `<rect x="${x}" y="${py + 123}" width="${ancho}" height="20" rx="10" fill="${color}" fill-opacity="${i === 0 ? 0.2 : 0.1}" stroke="${color}" stroke-opacity="${i === 0 ? 0.9 : 0.4}"/>
  <circle cx="${x + 10.5}" cy="${py + 133}" r="6.5" fill="none" stroke="${color}" stroke-width="1.5"/>${texto(x + 10.5, py + 136.5, 800, 9.5, color, i + 1, "middle")}${texto(x + 20.5, py + 137, 700, 11, color, m)}`;
    }).join("");
    // La leyenda, debajo del móvil: qué decide cada mando, en dos columnas, y la apertura, que no se toca
    const marca = (cx, cy, n) => `<circle cx="${cx}" cy="${cy}" r="10" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + 6, 800, 15, TINTA, n, "middle")}`;
    const fila = (i, x, y) => `${marca(x + 10, y - 5, i + 1)}${texto(x + 26, y, 700, 15, TINTA, leyenda[i])}`;
    return envolver(358, 268, `<rect x="6" y="6" width="346" height="168" rx="24" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>
  ${escena}
  <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="10" fill="none" stroke="${TINTA}" stroke-width="1.5"/>
  ${fija1}${regla}${barra}
  ${fila(0, 6, 200)}${fila(1, 186, 200)}${fila(2, 6, 228)}${fila(3, 186, 228)}
  <circle cx="16" cy="251" r="10" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${candado(16, 252, TINTA, 0.95)}${texto(32, 256, 700, 15, SUAVE, fija)}`);
  }
};
