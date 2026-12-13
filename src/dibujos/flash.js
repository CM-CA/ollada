// El flash directo (1): la luz va recta a la persona, queda plana y la sombra cae dura detrás; y el flash rebotado (2): la luz va al techo y vuelve
// suave, con la sombra difusa. Es un esquema, no una foto.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

export default {
  ancho: 358, alto: 208,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 10, fw = 150, fh = 104;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    const escena = (fx, id, cuerpo) => `<defs><clipPath id="dib-flash-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-flash-${id})">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".14"/>
    ${cuerpo}
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>`;
    const persona = (cx, cy, op) => `<circle cx="${cx}" cy="${cy}" r="9" fill="${SUAVE}" opacity="${op}" stroke="${TINTA}" stroke-width="2.5"/><path d="M${cx - 13} ${cy + 46}Q${cx - 13} ${cy + 14} ${cx} ${cy + 14}Q${cx + 13} ${cy + 14} ${cx + 13} ${cy + 46}Z" fill="${SUAVE}" opacity="${op}" stroke="${TINTA}" stroke-width="2.5" stroke-linejoin="round"/>`;
    const destello = (x, y) => `<path d="M${x + 4} ${y - 8}L${x - 4} ${y + 2}H${x + 3}L${x - 3} ${y + 12}L${x + 8} ${y - 1}H${x + 1}Z" fill="${TINTA}" stroke="${TINTA}" stroke-width="1.5" stroke-linejoin="round"/>`;
    const directo = (fx) => `<rect x="${fx + 90}" y="${fy + 14}" width="44" height="76" fill="${TINTA}" opacity=".35"/>${persona(fx + 62, fy + 34, 0.7)}${destello(fx + 14, fy + 44)}<path d="M${fx + 26} ${fy + 50}H${fx + 44}M${fx + 26} ${fy + 42}L${fx + 44} ${fy + 38}M${fx + 26} ${fy + 58}L${fx + 44} ${fy + 62}" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round"/>`;
    const rebotado = (fx) => `<path d="M${fx} ${fy + 14}H${fx + fw}" stroke="${TINTA}" stroke-width="3"/><ellipse cx="${fx + 108}" cy="${fy + 50}" rx="30" ry="42" fill="${TINTA}" opacity=".07"/><ellipse cx="${fx + 108}" cy="${fy + 50}" rx="22" ry="32" fill="${TINTA}" opacity=".1"/>${persona(fx + 62, fy + 34, 0.55)}${destello(fx + 18, fy + 62)}<path d="M${fx + 28} ${fy + 56}L${fx + 52} ${fy + 17}L${fx + 61} ${fy + 20}" fill="none" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M${fx + 55} ${fy + 24}L${fx + 61} ${fy + 20}L${fx + 62} ${fy + 12}" fill="none" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" transform="rotate(90 ${fx + 61} ${fy + 20})"/>`;
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 16, 136, n)}${texto(fx + 34, 142, 700, 17, TINTA, rotulo)}${texto(fx + 4, 164, 600, 15, SUAVE, l1)}${texto(fx + 4, 184, 600, 15, SUAVE, l2)}`;
    return envolver(358, 208, `${escena(8, "a", directo(8))}
  ${escena(200, "b", rebotado(200))}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
