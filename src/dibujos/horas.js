// La hora dorada (1) y la hora azul (2) en un mismo lugar, una casa y un árbol: con el sol bajo, la luz es cálida y dorada y las sombras se alargan
// hacia el lado contrario al sol; con el sol ya puesto, el cielo es azul y las ventanas y la farola están encendidas. Los colores de las escenas
// son los mismos en claro y oscuro (son fotos: la hora dorada no es gris); el marco y los textos usan los del tema. Es un esquema, no una foto.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

// Los colores de cada hora. Dorada: cielo cálido, el sol bajo con su halo, el campo y la casa iluminados y las sombras largas. Azul: cielo azul,
// el suelo y la casa en penumbra y las luces encendidas.
const DORADA = { cielo: ["#ffe2a1", "#ffb85f"], suelo: "#d8ab52", pared: "#f7d495", tejado: "#bf5f37", puerta: "#8c4d2b", ventana: "#8c5a33",
  tronco: "#6b4423", copa: "#8e9e3f", sombra: "#6e4a1f", sol: "#fff3d0", halo: "#ffd27a" };
const AZUL = { cielo: ["#1c2e63", "#5577bd"], suelo: "#253050", pared: "#3d4b78", tejado: "#283358", puerta: "#1b2340", ventana: "#ffd36a",
  tronco: "#161d36", copa: "#1d2846", farola: "#141a30", luz: "#ffe7a3", halo: "#ffd36a" };

export default {
  ancho: 358, alto: 208,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 10, fw = 150, fh = 104, hz = fy + 66;   // hz: el horizonte
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    // `cielo`: lo que va en el cielo, detrás del suelo (el sol y su halo); `cuerpo`: lo que va delante
    const escena = (fx, id, c, cielo, cuerpo) => `<defs><linearGradient id="dib-horas-cielo-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.cielo[0]}"/><stop offset="1" stop-color="${c.cielo[1]}"/></linearGradient><radialGradient id="dib-horas-halo-${id}"><stop offset="0" stop-color="${c.halo}" stop-opacity=".85"/><stop offset="1" stop-color="${c.halo}" stop-opacity="0"/></radialGradient><clipPath id="dib-horas-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-horas-${id})">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${hz - fy}" fill="url(#dib-horas-cielo-${id})"/>
    ${cielo}
    <rect x="${fx}" y="${hz}" width="${fw}" height="${fy + fh - hz}" fill="${c.suelo}"/>
    ${cuerpo}
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>`;
    // El mismo lugar en las dos: una casa (con su puerta y dos ventanas) y un árbol, sobre el suelo
    const casa = (fx, c) => `<rect x="${fx + 68}" y="${fy + 62}" width="34" height="24" fill="${c.pared}"/><path d="M${fx + 63} ${fy + 63}L${fx + 85} ${fy + 45}L${fx + 107} ${fy + 63}Z" fill="${c.tejado}"/><rect x="${fx + 81}" y="${fy + 73}" width="8" height="13" fill="${c.puerta}"/><rect x="${fx + 72}" y="${fy + 67}" width="6" height="6" fill="${c.ventana}"/><rect x="${fx + 92}" y="${fy + 67}" width="6" height="6" fill="${c.ventana}"/>`;
    const arbol = (fx, c) => `<path d="M${fx + 126} ${fy + 88}V${fy + 64}" stroke="${c.tronco}" stroke-width="4" stroke-linecap="round"/><circle cx="${fx + 126}" cy="${fy + 55}" r="12" fill="${c.copa}"/>`;
    // 1: el sol, bajo a la izquierda pero aún sobre el horizonte, con su halo; las sombras, largas, hacia la derecha y hacia delante
    const doradaCielo = (fx) => `<circle cx="${fx + 30}" cy="${hz - 14}" r="24" fill="url(#dib-horas-halo-a)"/><circle cx="${fx + 30}" cy="${hz - 14}" r="10" fill="${DORADA.sol}"/>`;
    const dorada = (fx) => { const c = DORADA; return `<path d="M${fx + 68} ${fy + 86}H${fx + 102}L${fx + 150} ${fy + 100}H${fx + 116}Z" fill="${c.sombra}" opacity=".35"/><path d="M${fx + 126} ${fy + 88}L${fx + 168} ${fy + 101}" stroke="${c.sombra}" stroke-width="5" stroke-linecap="round" opacity=".35"/>
    ${casa(fx, c)}${arbol(fx, c)}`; };
    // 2: sin sol; la farola encendida, con su halo y su luz en el suelo, y las ventanas encendidas
    const azul = (fx) => { const c = AZUL; return `<ellipse cx="${fx + 30}" cy="${fy + 92}" rx="22" ry="5" fill="url(#dib-horas-halo-b)"/><path d="M${fx + 30} ${fy + 92}V${fy + 49}" stroke="${c.farola}" stroke-width="3" stroke-linecap="round"/><circle cx="${fx + 30}" cy="${fy + 47}" r="16" fill="url(#dib-horas-halo-b)"/><rect x="${fx + 25}" y="${fy + 43}" width="10" height="7" rx="2" fill="${c.luz}"/>
    ${casa(fx, c)}${arbol(fx, c)}`; };
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 16, 136, n)}${texto(fx + 34, 142, 700, 17, TINTA, rotulo)}${texto(fx + 4, 164, 600, 15, SUAVE, l1)}${texto(fx + 4, 184, 600, 15, SUAVE, l2)}`;
    return envolver(358, 208, `${escena(8, "a", DORADA, doradaCielo(8), dorada(8))}
  ${escena(200, "b", AZUL, "", azul(200))}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
