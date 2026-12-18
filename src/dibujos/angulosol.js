// Dónde ponerse con el polarizador: tres esquemas vistos desde arriba, siempre con el sol a la izquierda y la cámara en el centro, apuntando
// hacia el sol (1), a un lado, en ángulo recto con el sol (2), y de espaldas al sol (3). Lo que abarca la cámara va en gris cuando el
// polarizador casi no hace nada, y en azul cuando hace lo máximo. Es un esquema: usa los colores del tema; solo el sol y el azul son fijos.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

const SOL = "#f2b234", AZUL = "#4d8ef0";

export default {
  ancho: 358, alto: 152,
  claves: { rotulos: 3, lineas: 3, angulo: null },
  pintar({ rotulos, lineas, angulo }) {
    // Un esquema: el sol a la izquierda; la cámara, vista desde arriba, girada hacia donde apunta; y lo que abarca, gris o azul
    const esquema = (cx, i) => {
      const sx = cx - 44, cy = 64, camx = cx + 8, giro = [180, -90, 0][i], maximo = i === 1;
      const rayos = Array.from({ length: 8 }, (_, k) => {
        const a = (k * Math.PI) / 4;
        return `M${(sx + 13 * Math.cos(a)).toFixed(1)} ${(cy + 13 * Math.sin(a)).toFixed(1)}L${(sx + 18 * Math.cos(a)).toFixed(1)} ${(cy + 18 * Math.sin(a)).toFixed(1)}`;
      }).join("");
      // Lo que abarca la cámara: un abanico de 50 grados y 52 de largo hacia donde apunta (antes de girar, hacia la derecha)
      const r = 52, a = (25 * Math.PI) / 180, ax = (r * Math.cos(a)).toFixed(1), ay = (r * Math.sin(a)).toFixed(1);
      const abanico = `<path d="M0 0L${ax} ${-ay}A${r} ${r} 0 0 1 ${ax} ${ay}Z" fill="${maximo ? AZUL : SUAVE}" fill-opacity="${maximo ? 0.5 : 0.2}"/>`;
      const camara = `<rect x="-11" y="-7.5" width="18" height="15" rx="3" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.2"/><rect x="7" y="-4.5" width="6" height="9" rx="1.5" fill="${TINTA}"/>`;
      const recto = maximo ? `<path d="M${camx - 14} ${cy}V${cy - 14}H${camx}" fill="none" stroke="${TINTA}" stroke-width="1.5"/>${texto(camx - 18, cy - 18, 700, 13, TINTA, angulo, "end")}` : "";
      return `<path d="M${sx + 22} ${cy}H${camx - 14}" stroke="${SUAVE}" stroke-width="1.5" stroke-dasharray="3 4"/>
  <g transform="translate(${camx} ${cy}) rotate(${giro})">${abanico}${camara}</g>
  <circle cx="${sx}" cy="${cy}" r="10" fill="${SOL}"/><path d="${rayos}" stroke="${SOL}" stroke-width="2.5" stroke-linecap="round"/>
  ${recto}
  ${texto(cx, 118, 700, 16, TINTA, rotulos[i], "middle")}${texto(cx, 140, 600, 15, maximo ? TINTA : SUAVE, lineas[i], "middle")}`;
    };
    return envolver(358, 152, `${esquema(62, 0)}
  ${esquema(179, 1)}
  ${esquema(296, 2)}`);
  }
};
