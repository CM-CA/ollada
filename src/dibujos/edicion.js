// Antes (1): el horizonte torcido y mucho aire alrededor; después (2): el horizonte recto y el encuadre cerrado, con las marcas del recorte en
// las esquinas. Es un esquema, no una foto.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

export default {
  ancho: 358, alto: 208,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 10, fw = 150, fh = 104;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    const escena = (fx, id, cuerpo) => `<defs><clipPath id="dib-edicion-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-edicion-${id})">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".14"/>
    ${cuerpo}
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>`;
    const sol = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="9" fill="${SUAVE}" opacity=".8" stroke="${TINTA}" stroke-width="2.5"/>`;
    const antes = (fx) => `${sol(fx + 98, fy + 34)}<path d="M${fx - 6} ${fy + 66}L${fx + fw + 6} ${fy + 84}" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/><path d="M${fx - 6} ${fy + 66}L${fx + fw + 6} ${fy + 84}V${fy + fh + 6}H${fx - 6}Z" fill="${SUAVE}" opacity=".3"/>`;
    const marcas = (fx) => [[fx + 16, fy + 14, 1, 1], [fx + fw - 16, fy + 14, -1, 1], [fx + 16, fy + fh - 14, 1, -1], [fx + fw - 16, fy + fh - 14, -1, -1]].map(([x, y, sx, sy]) => `<path d="M${x + sx * 14} ${y}H${x}V${y + sy * 14}" fill="none" stroke="${TINTA}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
    const despues = (fx) => `${sol(fx + 92, fy + 40)}<path d="M${fx - 6} ${fy + 72}H${fx + fw + 6}" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/><rect x="${fx}" y="${fy + 72}" width="${fw}" height="${fh - 72}" fill="${SUAVE}" opacity=".3"/>${marcas(fx)}`;
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 16, 136, n)}${texto(fx + 34, 142, 700, 17, TINTA, rotulo)}${texto(fx + 4, 164, 600, 15, SUAVE, l1)}${texto(fx + 4, 184, 600, 15, SUAVE, l2)}`;
    return envolver(358, 208, `${escena(8, "a", antes(8))}
  ${escena(200, "b", despues(200))}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
