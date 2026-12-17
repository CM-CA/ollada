// Un niño pequeño sentado en el suelo, jugando a hacer una torre de bloques, visto de lado: la cámara está a la altura de sus ojos (1), la luz
// natural entra por una ventana (2) y él juega, sin posar (3). La cabeza es grande para el cuerpo, como la de un niño pequeño. Es un esquema,
// no un niño real.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

export default {
  ancho: 358, alto: 208,
  claves: { filas: 3, lineas: 2 },
  pintar({ filas, lineas }) {
    const fx = 8, fy = 10, fw = 190, fh = 130;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    const fila = (n, y, rotulo) => `${marca(220, y, n)}${texto(238, y + 6, 700, 16, TINTA, rotulo)}`;
    const X = (x) => fx + x, Y = (y) => fy + y;
    const ojo = Y(73);   // la altura de los ojos del niño, y la de la cámara
    return envolver(358, 208, `<defs>
    <clipPath id="dib-familia-marco"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath>
  </defs>
  <g clip-path="url(#dib-familia-marco)">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".14"/>
    <rect x="${X(10)}" y="${Y(12)}" width="40" height="52" rx="3" fill="${SUAVE}" opacity=".3" stroke="${TINTA}" stroke-width="2.5"/>
    <path d="M${X(30)} ${Y(12)}V${Y(64)}M${X(10)} ${Y(38)}H${X(50)}" stroke="${TINTA}" stroke-width="2" fill="none"/>
    <path d="M${X(54)} ${Y(24)}L${X(76)} ${Y(50)}M${X(54)} ${Y(38)}L${X(72)} ${Y(62)}M${X(54)} ${Y(52)}L${X(68)} ${Y(72)}" stroke="${TINTA}" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round" fill="none" opacity=".6"/>
    <path d="M${X(56)} ${Y(113)}H${X(178)}" stroke="${TINTA}" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M${X(96)} ${Y(110)}L${X(108)} ${Y(100)}L${X(118)} ${Y(111)}" stroke="${TINTA}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M${X(80)} ${Y(111)}V${Y(94)}Q${X(80)} ${Y(86)} ${X(88)} ${Y(86)}H${X(92)}Q${X(100)} ${Y(86)} ${X(100)} ${Y(94)}V${Y(111)}Z" fill="${SUAVE}" opacity=".55" stroke="${TINTA}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="${X(90)}" cy="${Y(72)}" r="13" fill="${SUAVE}" opacity=".55" stroke="${TINTA}" stroke-width="3"/>
    <path d="M${X(82)} ${Y(61)}Q${X(88)} ${Y(53)} ${X(95)} ${Y(59)}" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    <circle cx="${X(97)}" cy="${ojo}" r="2.2" fill="${TINTA}"/>
    <rect x="${X(124)}" y="${Y(100)}" width="13" height="13" rx="1.5" fill="${SUAVE}" opacity=".55" stroke="${TINTA}" stroke-width="2.5"/>
    <rect x="${X(125)}" y="${Y(87)}" width="13" height="13" rx="1.5" fill="${SUAVE}" opacity=".55" stroke="${TINTA}" stroke-width="2.5"/>
    <path d="M${X(97)} ${Y(93)}L${X(112)} ${Y(88)}" stroke="${TINTA}" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    <rect x="${X(112)}" y="${Y(79)}" width="11" height="11" rx="1.5" fill="${SUAVE}" opacity=".55" stroke="${TINTA}" stroke-width="2.5"/>
    <rect x="${X(150)}" y="${ojo - 8}" width="22" height="16" rx="3" fill="${SUAVE}" opacity=".55" stroke="${TINTA}" stroke-width="2.5"/>
    <circle cx="${X(161)}" cy="${ojo}" r="4.5" fill="none" stroke="${TINTA}" stroke-width="2.5"/>
    <path d="M${X(146)} ${ojo}H${X(104)}" stroke="${TINTA}" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round" fill="none" opacity=".6"/>
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>
  ${marca(X(161), ojo - 22, 1, 9)}${marca(X(30), Y(80), 2, 9)}${marca(X(152), Y(103), 3, 9)}
  ${fila(1, 44, filas[0])}${fila(2, 78, filas[1])}${fila(3, 112, filas[2])}
  ${texto(179, 168, 600, 17, SUAVE, lineas[0], "middle")}
  ${texto(179, 190, 600, 17, SUAVE, lineas[1], "middle")}`);
  }
};
