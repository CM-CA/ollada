// La misma luna dos veces: sobreexpuesta (1), un disco liso sin cráteres, y bien expuesta (2), con sus cráteres. Es un esquema, no una foto.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

export default {
  ancho: 358, alto: 208,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 10, fw = 150, fh = 104;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    const escena = (fx, id, cuerpo) => `<defs><clipPath id="dib-luna-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-luna-${id})">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".14"/>
    ${cuerpo}
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>`;
    const disco = (fx, cuerpo) => `<circle cx="${fx + 75}" cy="${fy + 52}" r="34" ${cuerpo}`;
    const lisa = (fx) => `${disco(fx, `fill="${TINTA}" stroke="${TINTA}" stroke-width="2.5"/>`)}<circle cx="${fx + 75}" cy="${fy + 52}" r="42" fill="none" stroke="${TINTA}" stroke-width="2" stroke-dasharray="3 5" opacity=".5"/>`;
    const conCrateres = (fx) => `${disco(fx, `fill="${SUAVE}" opacity=".55" stroke="${TINTA}" stroke-width="2.5"/>`)}${[[-12, -12, 8], [10, -4, 6], [-6, 12, 9], [14, 16, 4], [-18, 4, 4]].map(([dx, dy, r]) => `<circle cx="${fx + 75 + dx}" cy="${fy + 52 + dy}" r="${r}" fill="none" stroke="${TINTA}" stroke-width="2" opacity=".6"/>`).join("")}`;
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 16, 136, n)}${texto(fx + 34, 142, 700, 17, TINTA, rotulo)}${texto(fx + 4, 164, 600, 15, SUAVE, l1)}${texto(fx + 4, 184, 600, 15, SUAVE, l2)}`;
    return envolver(358, 208, `${escena(8, "a", lisa(8))}
  ${escena(200, "b", conCrateres(200))}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
