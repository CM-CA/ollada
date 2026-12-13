// El mismo atardecer medido de dos maneras: midiendo el cielo (1), el cielo conserva el color y el suelo sale en sombra; midiendo el suelo (2), el
// suelo se ve con detalle y el cielo se quema. Es un esquema, no una foto.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

export default {
  ancho: 358, alto: 208,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 10, fw = 150, fh = 104;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    const escena = (fx, id, cuerpo) => `<defs><clipPath id="dib-sol-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-sol-${id})">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".14"/>
    ${cuerpo}
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>`;
    const horizonte = fy + 70;
    const arbol = (fx, op) => `<path d="M${fx + 108} ${horizonte}V${horizonte - 30}" stroke="${TINTA}" stroke-width="3" stroke-linecap="round" opacity="${op}"/><circle cx="${fx + 108}" cy="${horizonte - 40}" r="12" fill="${TINTA}" opacity="${op}"/>`;
    const sol = (fx) => `<circle cx="${fx + 44}" cy="${horizonte - 8}" r="11" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>`;
    // 1: cielo con color (franjas y nubes), suelo oscuro
    const medirCielo = (fx) => `<rect x="${fx}" y="${fy}" width="${fw}" height="${horizonte - fy}" fill="${SUAVE}" opacity=".3"/><path d="M${fx + 6} ${fy + 22}h46M${fx + 74} ${fy + 14}h58M${fx + 24} ${fy + 38}h40" stroke="${TINTA}" stroke-width="5" stroke-linecap="round" opacity=".4"/>${sol(fx)}<rect x="${fx}" y="${horizonte}" width="${fw}" height="${fh - 70}" fill="${TINTA}" opacity=".8"/>${arbol(fx, 0.9)}`;
    // 2: cielo quemado (en blanco), suelo con detalle
    const medirSuelo = (fx) => `<rect x="${fx}" y="${fy}" width="${fw}" height="${horizonte - fy}" fill="${FONDO}"/>${sol(fx).replace(`stroke="${TINTA}"`, `stroke="${SUAVE}"`)}<rect x="${fx}" y="${horizonte}" width="${fw}" height="${fh - 70}" fill="${SUAVE}" opacity=".35"/><path d="M${fx + 8} ${horizonte + 12}h30M${fx + 50} ${horizonte + 22}h40M${fx + 100} ${horizonte + 14}h36" stroke="${TINTA}" stroke-width="3" stroke-linecap="round" opacity=".5"/>${arbol(fx, 0.55)}`;
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 16, 136, n)}${texto(fx + 34, 142, 700, 17, TINTA, rotulo)}${texto(fx + 4, 164, 600, 15, SUAVE, l1)}${texto(fx + 4, 184, 600, 15, SUAVE, l2)}`;
    return envolver(358, 208, `${escena(8, "a", medirCielo(8))}
  ${escena(200, "b", medirSuelo(200))}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
