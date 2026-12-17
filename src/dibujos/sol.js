// El mismo atardecer medido de dos maneras: midiendo el cielo (1), el cielo conserva el color, con las nubes encendidas, y el suelo y el árbol salen
// oscuros, como una silueta; midiendo el suelo (2), el suelo y el árbol se ven con su color y su detalle, y el cielo se quema: sale casi blanco,
// sin nubes. Los colores de las escenas son los mismos en claro y oscuro (son fotos: un cielo quemado es blanco en los dos temas); el marco y los
// textos usan los del tema. Es un esquema, no una foto.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

// 1: cielo de atardecer, nubes encendidas y el suelo en sombra. 2: cielo casi blanco, nubes que apenas se ven, y el suelo con su color y su hierba.
const CIELO = { cielo: ["#4a3470", "#f08a4b"], nube: "#ffa27e", nubeOp: 0.85, sol: "#ffe6a8", halo: "#ffd08a", suelo: "#2b2030", hierba: "#3a2c40",
  tronco: "#120d18", copa: "#120d18" };
const SUELO = { cielo: ["#fff8ea", "#ffffff"], nube: "#f6efe2", nubeOp: 1, sol: "#ffffff", halo: "#fff3d6", suelo: "#8fa05a", hierba: "#5f7436",
  tronco: "#6b4a2b", copa: "#5d8a3c" };

export default {
  ancho: 358, alto: 208,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 10, fw = 150, fh = 104, hz = fy + 70;   // hz: el horizonte
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    // Las dos escenas son el mismo sitio: el sol bajo a la izquierda (en el cielo, detrás del suelo), tres nubes alargadas, el suelo con unas
    // matas de hierba y un árbol a la derecha
    const escena = (fx, id, c) => `<defs><linearGradient id="dib-sol-cielo-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.cielo[0]}"/><stop offset="1" stop-color="${c.cielo[1]}"/></linearGradient><radialGradient id="dib-sol-halo-${id}"><stop offset="0" stop-color="${c.halo}" stop-opacity=".9"/><stop offset="1" stop-color="${c.halo}" stop-opacity="0"/></radialGradient><clipPath id="dib-sol-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-sol-${id})">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${hz - fy}" fill="url(#dib-sol-cielo-${id})"/>
    <circle cx="${fx + 44}" cy="${hz - 8}" r="24" fill="url(#dib-sol-halo-${id})"/><circle cx="${fx + 44}" cy="${hz - 8}" r="11" fill="${c.sol}"/>
    <path d="M${fx + 6} ${fy + 22}h46M${fx + 74} ${fy + 14}h58M${fx + 24} ${fy + 38}h40" stroke="${c.nube}" stroke-width="5" stroke-linecap="round" opacity="${c.nubeOp}"/>
    <rect x="${fx}" y="${hz}" width="${fw}" height="${fy + fh - hz}" fill="${c.suelo}"/>
    <path d="M${fx + 8} ${hz + 12}h30M${fx + 50} ${hz + 22}h40M${fx + 100} ${hz + 14}h36" stroke="${c.hierba}" stroke-width="3" stroke-linecap="round"/>
    <path d="M${fx + 108} ${hz + 2}V${hz - 30}" stroke="${c.tronco}" stroke-width="3.5" stroke-linecap="round"/><circle cx="${fx + 108}" cy="${hz - 40}" r="12" fill="${c.copa}"/>
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>`;
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 16, 136, n)}${texto(fx + 34, 142, 700, 17, TINTA, rotulo)}${texto(fx + 4, 164, 600, 15, SUAVE, l1)}${texto(fx + 4, 184, 600, 15, SUAVE, l2)}`;
    return envolver(358, 208, `${escena(8, "a", CIELO)}
  ${escena(200, "b", SUELO)}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
