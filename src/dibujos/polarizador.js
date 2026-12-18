// El polarizador: el mismo lago, dos veces. Sin filtro (1), el agua hace de espejo del cielo, que es pálido, con brillos, y no deja ver el
// fondo. Polarizado (2), girando el filtro, el reflejo se va: se ven las piedras bajo el agua, el cielo azul oscurece y las nubes resaltan, y
// el bosque gana color. Entre las dos, el filtro con una flecha que da la vuelta: se gira. Las escenas son fotos: colores fijos, iguales en
// claro y oscuro; los marcos, el filtro y los textos usan los del tema.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

// Los colores de cada foto: sin filtro (a) y polarizada (b)
const PALETA = {
  a: { cieloAlto: "#aec5dd", cieloBajo: "#dbe6f1", nube: "#eef3f8", lejos: "#a3b6b4", bosque: "#7f998a", orilla: "#c9c2a8", aguaAlta: "#cbdcec", aguaBaja: "#e6eef6",
    reflejo: "#b2c6c4", piedras: 0.06 },
  b: { cieloAlto: "#22509b", cieloBajo: "#6a98d0", nube: "#ffffff", lejos: "#4b7c8c", bosque: "#2d6a44", orilla: "#b9ab84", aguaAlta: "#2f6e66", aguaBaja: "#1c4b45",
    reflejo: null, piedras: 1 }
};

export default {
  ancho: 358, alto: 200,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 8, fw = 150, fh = 106;
    const lago = (fx, id) => {
      const c = PALETA[id], X = (f) => fx + fw * f, Y = (f) => fy + fh * f, agua = Y(0.58);
      const nube = (cx, cy, k) => `<g fill="${c.nube}"><ellipse cx="${cx}" cy="${cy}" rx="${15 * k}" ry="${6 * k}"/><circle cx="${cx - 5 * k}" cy="${cy - 4 * k}" r="${6 * k}"/><circle cx="${cx + 4 * k}" cy="${cy - 6 * k}" r="${7 * k}"/></g>`;
      const piedras = [[0.12, 0.16, 12, 5], [0.34, 0.3, 15, 6], [0.62, 0.18, 11, 4.5], [0.84, 0.34, 14, 6], [0.24, 0.62, 13, 5.5], [0.55, 0.58, 16, 6.5], [0.86, 0.7, 10, 4]]
        .map(([x, y, rx, ry], i) => `<ellipse cx="${X(x)}" cy="${agua + (fy + fh - agua) * y + 6}" rx="${rx}" ry="${ry}" fill="${["#b29a74", "#8f7a5c", "#a38d69"][i % 3]}" opacity="${c.piedras}"/>`).join("");
      const brillos = c.reflejo ? [[0.1, 0.22, 26], [0.46, 0.14, 34], [0.26, 0.48, 22], [0.62, 0.42, 30], [0.12, 0.76, 18], [0.7, 0.74, 24]]
        .map(([x, y, l]) => `<path d="M${X(x)} ${agua + (fy + fh - agua) * y + 4}h${l}" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>`).join("") : "";
      const espejo = c.reflejo ? `<path d="M${fx} ${agua}V${agua + 8}Q${X(0.3)} ${agua + 14} ${X(0.52)} ${agua + 9}Q${X(0.76)} ${agua + 4} ${X(1)} ${agua + 10}V${agua}Z" fill="${c.reflejo}" opacity=".7"/>` : "";
      return `<defs><clipPath id="dib-polarizador-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath>
    <linearGradient id="dib-polarizador-cielo-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.cieloAlto}"/><stop offset="1" stop-color="${c.cieloBajo}"/></linearGradient>
    <linearGradient id="dib-polarizador-agua-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.aguaAlta}"/><stop offset="1" stop-color="${c.aguaBaja}"/></linearGradient></defs>
  <g clip-path="url(#dib-polarizador-${id})">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="url(#dib-polarizador-cielo-${id})"/>
    ${nube(X(0.26), Y(0.2), 1.1)}${nube(X(0.74), Y(0.28), 0.85)}
    <path d="M${fx} ${Y(0.46)}Q${X(0.2)} ${Y(0.34)} ${X(0.42)} ${Y(0.44)}Q${X(0.66)} ${Y(0.3)} ${X(1)} ${Y(0.42)}V${agua}H${fx}Z" fill="${c.lejos}"/>
    <path d="M${fx} ${Y(0.53)}Q${X(0.15)} ${Y(0.46)} ${X(0.3)} ${Y(0.52)}Q${X(0.5)} ${Y(0.45)} ${X(0.7)} ${Y(0.52)}Q${X(0.86)} ${Y(0.47)} ${X(1)} ${Y(0.51)}V${agua}H${fx}Z" fill="${c.bosque}"/>
    <rect x="${fx}" y="${agua - 2}" width="${fw}" height="3" fill="${c.orilla}"/>
    <rect x="${fx}" y="${agua}" width="${fw}" height="${fy + fh - agua}" fill="url(#dib-polarizador-agua-${id})"/>
    ${espejo}${piedras}${brillos}
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>`;
    };
    // El filtro entre las dos fotos: un aro con estrías, que se gira (la flecha da la vuelta por arriba)
    const cx = 179, cy = 62;
    const estrias = Array.from({ length: 16 }, (_, i) => {
      const a = (i * Math.PI) / 8;
      return `M${(cx + 12 * Math.cos(a)).toFixed(1)} ${(cy + 12 * Math.sin(a)).toFixed(1)}L${(cx + 15 * Math.cos(a)).toFixed(1)} ${(cy + 15 * Math.sin(a)).toFixed(1)}`;
    }).join("");
    const filtro = `<circle cx="${cx}" cy="${cy}" r="13.5" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/><path d="${estrias}" stroke="${TINTA}" stroke-width="1.5"/>
  <circle cx="${cx}" cy="${cy}" r="8" fill="${SUAVE}" fill-opacity=".3" stroke="${TINTA}" stroke-width="1.5"/>
  <path d="M${cx - 17} ${cy - 13}A21 21 0 0 1 ${cx + 17} ${cy - 13}" fill="none" stroke="${TINTA}" stroke-width="2" stroke-linecap="round"/>
  <path d="M${cx + 11} ${cy - 19}L${cx + 18} ${cy - 12}L${cx + 9} ${cy - 9}" fill="none" stroke="${TINTA}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    const marca = (x, y, n) => `<circle cx="${x}" cy="${y}" r="10" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(x, y + 6, 800, 15, TINTA, n, "middle")}`;
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 14, 134, n)}${texto(fx + 31, 140, 700, 17, TINTA, rotulo)}${texto(fx + 3, 163, 600, 15, SUAVE, l1)}${texto(fx + 3, 183, 600, 15, SUAVE, l2)}`;
    return envolver(358, 200, `${lago(8, "a")}
  ${lago(200, "b")}
  ${filtro}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
