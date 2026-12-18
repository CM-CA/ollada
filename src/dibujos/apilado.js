// El apilado de enfoque: el mismo paisaje en tres fotos y en su unión. Arriba, las tres de la serie, con la cámara quieta: enfocada cerca,
// la flor sale nítida y el árbol y los montes, borrosos; en medio, el árbol; lejos, los montes, y la flor sale muy borrosa. Abajo, unidas:
// nítido todo, de la flor a los montes. Las escenas son fotos: colores fijos, iguales en claro y oscuro; los marcos, la unión y los textos
// usan los del tema.
import { envolver, texto, SUAVE, TINTA } from "./util.js";

const C = { cieloAlto: "#6fa3d8", cieloBajo: "#d4e6f6", montes: "#7f97bd", nieve: "#f4f7fb", prado: "#9cc47f", pradoLejos: "#b6d49a",
  tronco: "#6b4b33", copa: "#3f7a45", copaLuz: "#55924f", tallo: "#4f8a3c", petalo: "#f4c430", centro: "#7a4a1c" };

// Cuánto se emborrona cada plano según dónde se enfoca (en px de la foto pequeña; la grande no se emborrona)
const BORROSO = { cerca: { flor: 0, arbol: 1.3, montes: 1.8 }, medio: { flor: 2.6, arbol: 0, montes: 1.2 }, lejos: { flor: 3.4, arbol: 1.1, montes: 0 },
  todo: { flor: 0, arbol: 0, montes: 0 } };

export default {
  ancho: 358, alto: 276,
  claves: { pasos: 3, notas: 3, rotulo: null, lineas: 3 },
  pintar({ pasos, notas, rotulo, lineas }) {
    // Un paisaje: el cielo, los montes con nieve, el prado, un árbol en medio y una flor grande delante, abajo a la izquierda
    const paisaje = (x, y, w, h, id, foco, grueso) => {
      const X = (f) => (x + w * f).toFixed(1), Y = (f) => (y + h * f).toFixed(1), b = BORROSO[foco];
      const filtro = (plano) => (b[plano] ? ` filter="url(#dib-apilado-${id}-${plano})"` : "");
      const filtros = Object.entries(b).filter(([, v]) => v).map(([plano, v]) => `<filter id="dib-apilado-${id}-${plano}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${v}"/></filter>`).join("");
      const r = h * 0.1, fx = x + w * 0.22, fy = y + h * 0.64;
      const petalos = [0, 45, 90, 135, 180, 225, 270, 315].map((g) => `<ellipse cx="${fx.toFixed(1)}" cy="${(fy - r).toFixed(1)}" rx="${(r * 0.42).toFixed(1)}" ry="${(r * 0.85).toFixed(1)}" transform="rotate(${g} ${fx.toFixed(1)} ${fy.toFixed(1)})" fill="${C.petalo}"/>`).join("");
      return `<defs><linearGradient id="dib-apilado-cielo-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.cieloAlto}"/><stop offset="1" stop-color="${C.cieloBajo}"/></linearGradient>${filtros}<clipPath id="dib-apilado-${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${grueso ? 10 : 7}"/></clipPath></defs>
  <g clip-path="url(#dib-apilado-${id})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#dib-apilado-cielo-${id})"/>
    <g${filtro("montes")}><path d="M${x} ${Y(0.62)}L${X(0.12)} ${Y(0.42)}L${X(0.22)} ${Y(0.5)}L${X(0.36)} ${Y(0.28)}L${X(0.5)} ${Y(0.46)}L${X(0.62)} ${Y(0.34)}L${X(0.78)} ${Y(0.5)}L${X(0.9)} ${Y(0.4)}L${x + w} ${Y(0.48)}V${Y(0.68)}H${x}Z" fill="${C.montes}"/>
      <path d="M${X(0.31)} ${Y(0.35)}L${X(0.36)} ${Y(0.28)}L${X(0.41)} ${Y(0.35)}L${X(0.375)} ${Y(0.33)}L${X(0.355)} ${Y(0.36)}Z" fill="${C.nieve}"/>
      <path d="M${X(0.58)} ${Y(0.39)}L${X(0.62)} ${Y(0.34)}L${X(0.665)} ${Y(0.39)}L${X(0.635)} ${Y(0.375)}L${X(0.61)} ${Y(0.4)}Z" fill="${C.nieve}"/></g>
    <rect x="${x}" y="${Y(0.62)}" width="${w}" height="${(h * 0.38).toFixed(1)}" fill="${C.prado}"/>
    <rect x="${x}" y="${Y(0.62)}" width="${w}" height="${(h * 0.08).toFixed(1)}" fill="${C.pradoLejos}"/>
    <g${filtro("arbol")}><rect x="${X(0.66)}" y="${Y(0.52)}" width="${(w * 0.024).toFixed(1)}" height="${(h * 0.2).toFixed(1)}" fill="${C.tronco}"/>
      <circle cx="${X(0.672)}" cy="${Y(0.47)}" r="${(h * 0.13).toFixed(1)}" fill="${C.copa}"/><circle cx="${X(0.655)}" cy="${Y(0.43)}" r="${(h * 0.07).toFixed(1)}" fill="${C.copaLuz}"/></g>
    <g${filtro("flor")}><path d="M${X(0.235)} ${y + h}Q${X(0.2)} ${Y(0.86)} ${fx.toFixed(1)} ${(fy + r * 0.6).toFixed(1)}" fill="none" stroke="${C.tallo}" stroke-width="${(h * 0.035).toFixed(1)}" stroke-linecap="round"/>
      <ellipse cx="${X(0.27)}" cy="${Y(0.88)}" rx="${(w * 0.05).toFixed(1)}" ry="${(h * 0.035).toFixed(1)}" transform="rotate(-25 ${X(0.27)} ${Y(0.88)})" fill="${C.tallo}"/>
      ${petalos}<circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="${(r * 0.55).toFixed(1)}" fill="${C.centro}"/></g>
  </g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${grueso ? 10 : 7}" fill="none" stroke="${TINTA}" stroke-width="${grueso ? 2.5 : 2}"/>`;
    };
    // Arriba, las tres fotos de la serie, con dónde se enfocó y qué sale nítido en cada una
    const fotos = ["cerca", "medio", "lejos"].map((foco, i) => {
      const x = 8 + i * 117, cx = x + 54;
      return `${paisaje(x, 8, 108, 74, "abc"[i], foco, false)}
  ${texto(cx, 104, 800, 17, TINTA, pasos[i], "middle")}${texto(cx, 123, 600, 14, SUAVE, notas[i], "middle")}`;
    }).join("\n  ");
    // La unión: una llave bajo las tres fotos que baja, con una flecha, a la foto unida (como en «hdr»)
    const union = `<path d="M62 134V140H296V134M179 134V140M117 140V148" fill="none" stroke="${TINTA}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M111 145L117 152L123 145" fill="none" stroke="${TINTA}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    return envolver(358, 276, `${fotos}
  ${union}
  ${paisaje(8, 156, 218, 112, "d", "todo", true)}
  ${texto(240, 188, 800, 17, TINTA, rotulo)}
  ${texto(240, 212, 600, 15, SUAVE, lineas[0])}
  ${texto(240, 232, 600, 15, SUAVE, lineas[1])}
  ${texto(240, 252, 600, 15, SUAVE, lineas[2])}`);
  }
};
