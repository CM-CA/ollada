// Un pájaro posado en una rama, visto de lado: la cámara está a la altura de su ojo (2), un recuadro de enfoque marca el ojo (1) y detrás,
// lejos, el fondo sale limpio y borroso (3). Es un esquema, no un pájaro real.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

export default {
  ancho: 358, alto: 208,
  claves: { filas: 3, lineas: 2 },
  pintar({ filas, lineas }) {
    const fx = 8, fy = 10, fw = 190, fh = 130;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    const fila = (n, y, rotulo) => `${marca(220, y, n)}${texto(238, y + 6, 700, 16, TINTA, rotulo)}`;
    const X = (x) => fx + x, Y = (y) => fy + y;
    // El ojo del pájaro, a la altura de la cámara; el pájaro se dibuja alrededor del ojo y a escala k (mira a la izquierda, hacia la cámara)
    const ox = X(92), oy = Y(56), k = 1.3;
    // La rama, bajo las patas: a esa distancia del ojo, en las unidades del pájaro
    const rama = (d) => (oy + d * k).toFixed(1);
    const relleno = `fill="${SUAVE}" fill-opacity=".55" stroke="${TINTA}" stroke-width="${(2.5 / k).toFixed(2)}" stroke-linejoin="round"`;
    const linea = `stroke="${TINTA}" stroke-width="${(2.5 / k).toFixed(2)}" stroke-linecap="round" fill="none"`;
    const pajaro = `<g transform="translate(${ox} ${oy}) scale(${k})">
      <path d="M15 32L13 43M25 33L25 43" ${linea}/>
      <path d="M39 20L71 38L63 24Z" ${relleno}/>
      <path d="M-5 10C-5 -4 15 -2 27 6C41 14 49 24 37 32C25 38 5 36 -1 26Z" ${relleno}/>
      <path d="M11 15C21 13 33 19 39 27" ${linea} opacity=".8"/>
      <circle cx="3" cy="2" r="11" ${relleno}/>
      <path d="M-7 -1L-17 3L-7 6Z" fill="${TINTA}" stroke="${TINTA}" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="0" cy="0" r="2.3" fill="${TINTA}"/><circle cx="-.7" cy="-.7" r=".8" fill="${FONDO}"/>
    </g>`;
    // El recuadro de enfoque: cuatro esquinas alrededor del ojo, como en la pantalla de la cámara
    const e = 16, l = 6;
    const esquinas = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => `M${ox + sx * e} ${oy + sy * (e - l)}V${oy + sy * e}H${ox + sx * (e - l)}`).join("");
    return envolver(358, 208, `<defs>
    <clipPath id="dib-fauna-marco"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath>
    <filter id="dib-fauna-borroso" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>
  <g clip-path="url(#dib-fauna-marco)">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".14"/>
    <g filter="url(#dib-fauna-borroso)" fill="${SUAVE}" opacity=".6"><circle cx="${X(156)}" cy="${Y(24)}" r="16"/><circle cx="${X(178)}" cy="${Y(52)}" r="11"/><circle cx="${X(134)}" cy="${Y(30)}" r="10"/></g>
    <path d="M${X(56)} ${rama(44)}Q${X(120)} ${rama(40)} ${X(196)} ${rama(46)}" stroke="${TINTA}" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    ${pajaro}
    <path d="${esquinas}" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    <rect x="${X(8)}" y="${oy - 8}" width="22" height="16" rx="3" fill="${SUAVE}" opacity=".55" stroke="${TINTA}" stroke-width="2.5"/>
    <circle cx="${X(19)}" cy="${oy}" r="4.5" fill="none" stroke="${TINTA}" stroke-width="2.5"/>
    <path d="M${X(34)} ${oy}H${ox - 26}" stroke="${TINTA}" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round" fill="none" opacity=".6"/>
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>
  ${marca(ox, Y(28), 1, 9)}${marca(X(50), Y(80), 2, 9)}${marca(X(160), Y(56), 3, 9)}
  ${fila(1, 44, filas[0])}${fila(2, 78, filas[1])}${fila(3, 112, filas[2])}
  ${texto(179, 168, 600, 17, SUAVE, lineas[0], "middle")}
  ${texto(179, 190, 600, 17, SUAVE, lineas[1], "middle")}`);
  }
};
