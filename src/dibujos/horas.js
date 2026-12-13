// La hora dorada (1): un sol bajo, medio asomado al horizonte, con un árbol y su sombra larga; y la hora azul (2): sin sol, una línea de edificios
// con ventanas encendidas bajo un cielo oscuro. Es un esquema, no una foto.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

export default {
  ancho: 358, alto: 208,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 10, fw = 150, fh = 104;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    const escena = (fx, id, cuerpo) => `<defs><clipPath id="dib-horas-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-horas-${id})">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".14"/>
    ${cuerpo}
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>`;
    const suelo = (fx) => `<rect x="${fx}" y="${fy + 78}" width="${fw}" height="${fh - 78}" fill="${SUAVE}" opacity=".35"/><path d="M${fx} ${fy + 78}H${fx + fw}" stroke="${TINTA}" stroke-width="2.5"/>`;
    const sol = (fx) => `${suelo(fx)}<path d="M${fx + 40} ${fy + 78}A16 16 0 0 1 ${fx + 72} ${fy + 78}Z" fill="${SUAVE}" opacity=".8" stroke="${TINTA}" stroke-width="2.5"/>${[-60, -30, 0, 30, 60].map((g) => { const r = (g - 90) * Math.PI / 180; return `<path d="M${fx + 56 + Math.cos(r) * 24} ${fy + 78 + Math.sin(r) * 24}L${fx + 56 + Math.cos(r) * 33} ${fy + 78 + Math.sin(r) * 33}" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`; }).join("")}<path d="M${fx + 112} ${fy + 78}V${fy + 52}" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/><circle cx="${fx + 112}" cy="${fy + 44}" r="11" fill="${SUAVE}" opacity=".7" stroke="${TINTA}" stroke-width="2.5"/><path d="M${fx + 112} ${fy + 80}L${fx + 66} ${fy + 96}" stroke="${TINTA}" stroke-width="5" stroke-linecap="round" opacity=".35"/>`;
    const edificios = (fx) => { const bs = [[10, 36, 22], [36, 52, 18], [58, 30, 26], [88, 46, 20], [112, 34, 24]]; return `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".22"/>${bs.map(([x, h, w]) => `<rect x="${fx + x}" y="${fy + 94 - h}" width="${w}" height="${h + 10}" fill="${SUAVE}" opacity=".7" stroke="${TINTA}" stroke-width="2"/>${[0, 1].map((k) => `<rect x="${fx + x + 5}" y="${fy + 94 - h + 8 + k * 14}" width="4" height="5" fill="${TINTA}"/><rect x="${fx + x + w - 10}" y="${fy + 94 - h + 14 + k * 14}" width="4" height="5" fill="${TINTA}"/>`).join("")}`).join("")}<path d="M${fx} ${fy + 94}H${fx + fw}" stroke="${TINTA}" stroke-width="2.5"/>`; };
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 16, 136, n)}${texto(fx + 34, 142, 700, 17, TINTA, rotulo)}${texto(fx + 4, 164, 600, 15, SUAVE, l1)}${texto(fx + 4, 184, 600, 15, SUAVE, l2)}`;
    return envolver(358, 208, `${escena(8, "a", sol(8))}
  ${escena(200, "b", edificios(200))}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
