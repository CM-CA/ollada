// El indicador de exposición del modo manual: una escala de −2 a +2, como la del visor, con la marca en −1 (a la foto le falta un paso de luz), y
// debajo las tres formas de darle ese paso, cada una con su precio: el tiempo (más movimiento), la apertura (menos zona nítida) y el ISO (más
// grano). Los valores son los del ejemplo de la lección («la luna con Venus»: 1 s, f/5,6 e ISO 400). Es un esquema, no el visor de una cámara.
import { envolver, raya, texto, FONDO, SUAVE, TINTA } from "./util.js";

// Los iconos de las columnas, como los de «exposicion»: el tiempo, un punto arrastrado; la apertura, el diafragma visto de frente; el ISO, el grano
const GRANO = [[4, 5], [12, 3], [21, 6], [24, 13], [7, 14], [16, 11], [25, 22], [18, 19], [5, 23], [12, 25], [21, 26]];
const icono = (c, cx, cy) => {
  if (c === 0) return `<path d="M${cx - 22} ${cy - 5}h14M${cx - 26} ${cy}h18M${cx - 22} ${cy + 5}h14" stroke="${SUAVE}" stroke-width="2.5" stroke-linecap="round"/><circle cx="${cx + 2}" cy="${cy}" r="8" fill="${TINTA}"/>`;
  if (c === 1) return `<circle cx="${cx}" cy="${cy}" r="14" fill="${TINTA}"/><circle cx="${cx}" cy="${cy}" r="8" fill="${FONDO}"/>`;
  const x = cx - 14, y = cy - 14;
  return `<rect x="${x}" y="${y}" width="28" height="28" rx="5" fill="${SUAVE}" opacity=".3"/>${GRANO.map(([dx, dy], i) => `<circle cx="${x + dx}" cy="${y + dy}" r="${i % 3 === 0 ? 2.1 : 1.6}" fill="${TINTA}"/>`).join("")}`;
};

export default {
  ancho: 358, alto: 226,
  // El rótulo de arriba; y por columna (tiempo, apertura, ISO): su nombre, el valor de antes, el de después y su precio
  claves: { rotulo: null, columnas: 3, antes: 3, despues: 3, precios: 3 },
  pintar({ rotulo, columnas, antes, despues, precios }) {
    const y = 58, x0 = 49, paso = 65, X = (v) => x0 + (v + 2) * paso;   // la escala: de −2 a +2, a la altura y
    const escala = `<path d="M${X(-2)} ${y}H${X(2)}" stroke="${SUAVE}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
  ${[-2, -1, 0, 1, 2].map((v) => `<path d="M${X(v)} ${y - 9}V${y + 9}" stroke="${TINTA}" stroke-width="${v === 0 ? 3 : 2}" stroke-linecap="round"/>${texto(X(v), y + 31, v === 0 ? 800 : 700, 15, v === 0 ? TINTA : SUAVE, v > 0 ? "+" + v : v < 0 ? "−" + -v : "0", "middle")}`).join("")}
  ${[-2, -1, 0, 1].flatMap((v) => [1, 2].map((k) => `<circle cx="${X(v) + (k * paso) / 3}" cy="${y}" r="2.2" fill="${SUAVE}"/>`)).join("")}
  <path d="M${X(-1)} ${y}H${X(0)}" stroke="${TINTA}" stroke-width="6" stroke-linecap="round"/>
  <path d="M${X(-1) - 8} ${y - 24}h16l-8 11z" fill="${TINTA}"/>`;
    // Cada columna: el icono, el nombre, «antes → después» (la flecha va dibujada: la letra no la tiene) y el precio
    const cx = (c) => 58 + c * 121;
    const columna = (c) => `${icono(c, cx(c), 132)}
  ${texto(cx(c), 172, 800, 16, TINTA, columnas[c], "middle")}
  ${texto(cx(c) - 11, 194, 600, 15, SUAVE, antes[c], "end")}<path d="M${cx(c) - 6} 189H${cx(c) + 5}M${cx(c) + 1} 185L${cx(c) + 6} 189L${cx(c) + 1} 193" stroke="${TINTA}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>${texto(cx(c) + 11, 194, 800, 15, TINTA, despues[c], "start")}
  ${texto(cx(c), 216, 600, 14, SUAVE, precios[c], "middle")}`;
    return envolver(358, 226, `${texto(179, 22, 800, 17, TINTA, rotulo, "middle")}
  ${escala}
  ${raya(12, 104, 346, 104)}
  ${[0, 1, 2].map(columna).join("\n  ")}`);
  }
};
