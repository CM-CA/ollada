// La misma luz lejana dos veces, sobre un fondo oscuro: desenfocada (1), un círculo grande y difuso, y enfocada (2), un punto pequeño y nítido.
// Es un esquema, no una foto.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

export default {
  ancho: 358, alto: 208,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 10, fw = 150, fh = 104;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    const escena = (fx, id, cuerpo) => `<defs><clipPath id="dib-manual-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-manual-${id})">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".14"/>
    ${cuerpo}
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>`;
    const cx = (fx) => fx + 75, cy = fy + 52;
    // desenfocada: capas de círculo cada vez más grandes y más tenues
    const difusa = (fx) => `<circle cx="${cx(fx)}" cy="${cy}" r="40" fill="${SUAVE}" opacity=".12"/><circle cx="${cx(fx)}" cy="${cy}" r="30" fill="${SUAVE}" opacity=".2"/><circle cx="${cx(fx)}" cy="${cy}" r="20" fill="${SUAVE}" opacity=".32"/><circle cx="${cx(fx)}" cy="${cy}" r="40" fill="none" stroke="${TINTA}" stroke-width="2" stroke-dasharray="3 5" opacity=".6"/>`;
    // enfocada: un punto con cuatro rayitas
    const punto = (fx) => `<circle cx="${cx(fx)}" cy="${cy}" r="4.5" fill="${TINTA}"/>${[[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => `<path d="M${cx(fx) + dx * 10} ${cy + dy * 10}L${cx(fx) + dx * 17} ${cy + dy * 17}" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round"/>`).join("")}`;
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 16, 136, n)}${texto(fx + 34, 142, 700, 17, TINTA, rotulo)}${texto(fx + 4, 164, 600, 15, SUAVE, l1)}${texto(fx + 4, 184, 600, 15, SUAVE, l2)}`;
    return envolver(358, 208, `${escena(8, "a", difusa(8))}
  ${escena(200, "b", punto(200))}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
