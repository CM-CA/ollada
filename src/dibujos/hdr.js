// Horquillado y HDR: la misma habitación con una ventana al sol, en tres fotos y en su unión. Arriba, las tres del horquillado: a −2 se ve el
// paisaje por la ventana pero la habitación sale negra; a 0, ni lo uno ni lo otro (la ventana casi blanca, la habitación oscura); a +2 se ve
// la habitación, con el sofá y la planta, pero la ventana sale blanca. Abajo, unidas en HDR: el paisaje y la habitación a la vez. Las
// escenas son fotos: colores fijos, iguales en claro y oscuro (lo claro y lo oscuro es lo que se enseña); los marcos, la unión y los textos
// usan los del tema.
import { envolver, texto, SUAVE, TINTA } from "./util.js";

// Los colores de la escena en cada foto: −2 (a), 0 (b), +2 (c) y la unida en HDR (d)
const PALETA = {
  a: { pared: "#141217", suelo: "#0e0c11", cielo: "#5d97d0", nube: "#e9eef6", colina: "#3c7448", arbol: "#2f5f39", marco: "#08070a", alfeizar: "#1d1a20",
    sol: "#211d22", sofa: "#1a161c", respaldo: "#1f1b22", cuadro: "#1b181f", lienzo: "#26232b", maceta: "#1c1714", hoja: "#141c16" },
  b: { pared: "#5b4e47", suelo: "#46392f", cielo: "#d6e5f4", nube: "#ffffff", colina: "#b7d0b3", arbol: "#9dbb98", marco: "#2e2622", alfeizar: "#6e6058",
    sol: "#8f7c6a", sofa: "#6d4537", respaldo: "#77503f", cuadro: "#4a3e37", lienzo: "#6f7d8a", maceta: "#7a4a33", hoja: "#3e5a3a" },
  c: { pared: "#cdb6a0", suelo: "#ad927a", cielo: "#ffffff", nube: "#ffffff", colina: "#f3f7f1", arbol: "#e2ecdd", marco: "#7f6a5a", alfeizar: "#e2d2c1",
    sol: "#f3e6d4", sofa: "#c0664a", respaldo: "#cb7458", cuadro: "#8f7a6a", lienzo: "#b9c9d8", maceta: "#c06a44", hoja: "#66a05a" },
  d: { pared: "#a8927f", suelo: "#8a725f", cielo: "#5d97d0", nube: "#ffffff", colina: "#4b8656", arbol: "#376a40", marco: "#5b4a3f", alfeizar: "#c5b2a0",
    sol: "#d8c3a8", sofa: "#ab5a41", respaldo: "#b8664c", cuadro: "#6d5a4d", lienzo: "#8fa9c4", maceta: "#b0603e", hoja: "#5a9450" }
};

export default {
  ancho: 358, alto: 276,
  claves: { pasos: 3, notas: 3, rotulo: null, lineas: 2 },
  pintar({ pasos, notas, rotulo, lineas }) {
    // Una habitación vista de frente: la pared, el suelo con la mancha de sol, la ventana con el paisaje, el sofá, el cuadro y la planta
    const sala = (x, y, w, h, id, grueso) => {
      const c = PALETA[id], X = (f) => x + w * f, Y = (f) => y + h * f;
      const vx = X(0.07), vy = Y(0.12), vw = w * 0.42, vh = h * 0.5;
      return `<defs><clipPath id="dib-hdr-${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${grueso ? 10 : 7}"/></clipPath></defs>
  <g clip-path="url(#dib-hdr-${id})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c.pared}"/>
    <rect x="${x}" y="${Y(0.78)}" width="${w}" height="${h * 0.22}" fill="${c.suelo}"/>
    <path d="M${X(0.08)} ${Y(0.8)}H${X(0.47)}L${X(0.6)} ${Y(1)}H${X(0.13)}Z" fill="${c.sol}"/>
    <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${c.cielo}"/>
    <ellipse cx="${vx + vw * 0.3}" cy="${vy + vh * 0.24}" rx="${vw * 0.14}" ry="${vh * 0.07}" fill="${c.nube}"/>
    <ellipse cx="${vx + vw * 0.4}" cy="${vy + vh * 0.19}" rx="${vw * 0.1}" ry="${vh * 0.08}" fill="${c.nube}"/>
    <path d="M${vx} ${vy + vh * 0.72}Q${vx + vw * 0.35} ${vy + vh * 0.42} ${vx + vw * 0.62} ${vy + vh * 0.6}T${vx + vw} ${vy + vh * 0.55}V${vy + vh}H${vx}Z" fill="${c.colina}"/>
    <circle cx="${vx + vw * 0.78}" cy="${vy + vh * 0.5}" r="${vw * 0.09}" fill="${c.arbol}"/><rect x="${vx + vw * 0.77}" y="${vy + vh * 0.55}" width="${vw * 0.025}" height="${vh * 0.18}" fill="${c.arbol}"/>
    <path d="M${vx + vw / 2} ${vy}V${vy + vh}M${vx} ${vy + vh / 2}H${vx + vw}" stroke="${c.marco}" stroke-width="${grueso ? 3 : 2}"/>
    <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="none" stroke="${c.marco}" stroke-width="${grueso ? 4 : 2.5}"/>
    <rect x="${vx - w * 0.02}" y="${vy + vh}" width="${vw + w * 0.04}" height="${h * 0.035}" fill="${c.alfeizar}"/>
    <rect x="${X(0.66)}" y="${Y(0.14)}" width="${w * 0.2}" height="${h * 0.2}" fill="${c.lienzo}" stroke="${c.cuadro}" stroke-width="${grueso ? 3 : 2}"/>
    <path d="M${X(0.67)} ${Y(0.31)}L${X(0.73)} ${Y(0.22)}L${X(0.78)} ${Y(0.28)}L${X(0.81)} ${Y(0.25)}L${X(0.85)} ${Y(0.31)}Z" fill="${c.cuadro}"/>
    <rect x="${X(0.6)}" y="${Y(0.44)}" width="${w * 0.34}" height="${h * 0.18}" rx="${h * 0.04}" fill="${c.respaldo}"/>
    <rect x="${X(0.58)}" y="${Y(0.58)}" width="${w * 0.38}" height="${h * 0.2}" rx="${h * 0.04}" fill="${c.sofa}"/>
    <rect x="${X(0.56)}" y="${Y(0.52)}" width="${w * 0.05}" height="${h * 0.26}" rx="${h * 0.025}" fill="${c.sofa}"/><rect x="${X(0.93)}" y="${Y(0.52)}" width="${w * 0.05}" height="${h * 0.26}" rx="${h * 0.025}" fill="${c.sofa}"/>
    <path d="M${X(0.505)} ${Y(0.66)}H${X(0.555)}L${X(0.548)} ${Y(0.8)}H${X(0.512)}Z" fill="${c.maceta}"/>
    <ellipse cx="${X(0.515)}" cy="${Y(0.56)}" rx="${w * 0.018}" ry="${h * 0.075}" transform="rotate(-25 ${X(0.515)} ${Y(0.56)})" fill="${c.hoja}"/>
    <ellipse cx="${X(0.548)}" cy="${Y(0.55)}" rx="${w * 0.018}" ry="${h * 0.075}" transform="rotate(25 ${X(0.548)} ${Y(0.55)})" fill="${c.hoja}"/>
    <ellipse cx="${X(0.53)}" cy="${Y(0.52)}" rx="${w * 0.016}" ry="${h * 0.085}" fill="${c.hoja}"/>
  </g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${grueso ? 10 : 7}" fill="none" stroke="${TINTA}" stroke-width="${grueso ? 2.5 : 2}"/>`;
    };
    // Arriba, las tres fotos del horquillado, con su paso y qué se ve en cada una
    const fotos = ["a", "b", "c"].map((id, i) => {
      const x = 8 + i * 117, cx = x + 54;
      return `${sala(x, 8, 108, 74, id, false)}
  ${texto(cx, 104, 800, 17, TINTA, pasos[i], "middle")}${texto(cx, 123, 600, 14, SUAVE, notas[i], "middle")}`;
    }).join("\n  ");
    // La unión: una llave bajo las tres fotos que baja, con una flecha, a la foto unida
    const union = `<path d="M62 134V140H296V134M179 134V140M117 140V148" fill="none" stroke="${TINTA}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M111 145L117 152L123 145" fill="none" stroke="${TINTA}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    return envolver(358, 276, `${fotos}
  ${union}
  ${sala(8, 156, 218, 112, "d", true)}
  ${texto(240, 194, 800, 17, TINTA, rotulo)}
  ${texto(240, 218, 600, 15, SUAVE, lineas[0])}
  ${texto(240, 238, 600, 15, SUAVE, lineas[1])}`);
  }
};
