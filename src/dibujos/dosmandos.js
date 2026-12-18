// Los dos mandos de una foto con flash: alguien al atardecer, delante del cielo, con el flash a la izquierda. Arriba, solo cambia el tiempo,
// de 1/50 s a 1/200 s: el cielo se oscurece y la persona queda igual, porque el destello es más corto que los dos tiempos. Abajo, solo
// cambia la potencia del flash, de 1/16 a 1/4: la persona se aclara y el cielo queda igual. Las escenas son fotos: colores fijos, iguales
// en claro y oscuro; los marcos, las flechas y los textos usan los del tema.
import { envolver, texto, SUAVE, TINTA } from "./util.js";

// El cielo según el tiempo (claro con 1/50 s, oscuro con 1/200 s) y la persona según la potencia (1/16 o 1/4)
const CIELO = { claro: { alto: "#5d74b4", bajo: "#f3a77c", tierra: "#3b3f4f" }, oscuro: { alto: "#1d274b", bajo: "#9c5344", tierra: "#1b1d26" } };
const PERSONA = { normal: { piel: "#d49c7a", sombra: "#6f4535", ropa: "#3d5c8c", ropaSombra: "#1f3254", pelo: "#2e211a" },
  fuerte: { piel: "#f7d6bd", sombra: "#a26e58", ropa: "#7396cf", ropaSombra: "#3a5688", pelo: "#5a4334" } };

export default {
  ancho: 358, alto: 256,
  claves: { rotulos: 2, lineas: 2 },
  pintar({ rotulos, lineas }) {
    const fw = 156, fh = 70;
    const foto = (x, y, id, cielo, persona) => {
      const c = CIELO[cielo], p = PERSONA[persona], cx = x + 62, cy = y + 32;
      return `<defs><linearGradient id="dib-dosmandos-cielo-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.alto}"/><stop offset="1" stop-color="${c.bajo}"/></linearGradient>
    <linearGradient id="dib-dosmandos-cara-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset=".35" stop-color="${p.piel}"/><stop offset="1" stop-color="${p.sombra}"/></linearGradient>
    <linearGradient id="dib-dosmandos-ropa-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset=".3" stop-color="${p.ropa}"/><stop offset="1" stop-color="${p.ropaSombra}"/></linearGradient>
    <clipPath id="dib-dosmandos-${id}"><rect x="${x}" y="${y}" width="${fw}" height="${fh}" rx="8"/></clipPath></defs>
  <g clip-path="url(#dib-dosmandos-${id})">
    <rect x="${x}" y="${y}" width="${fw}" height="${fh}" fill="url(#dib-dosmandos-cielo-${id})"/>
    <path d="M${x} ${y + 54}Q${x + 40} ${y + 50} ${x + 80} ${y + 53}T${x + fw} ${y + 51}V${y + fh}H${x}Z" fill="${c.tierra}"/>
    <path d="M${cx - 24} ${y + fh}C${cx - 24} ${cy + 22} ${cx - 16} ${cy + 16} ${cx} ${cy + 16}C${cx + 16} ${cy + 16} ${cx + 24} ${cy + 22} ${cx + 24} ${y + fh}Z" fill="url(#dib-dosmandos-ropa-${id})"/>
    <rect x="${cx - 4.5}" y="${cy + 8}" width="9" height="9" fill="${p.sombra}"/>
    <ellipse cx="${cx}" cy="${cy}" rx="10.5" ry="12.5" fill="url(#dib-dosmandos-cara-${id})"/>
    <path d="M${cx - 11} ${cy - 1}C${cx - 12} ${cy - 15} ${cx + 12} ${cy - 17} ${cx + 11.5} ${cy - 1}C${cx + 8} ${cy - 9} ${cx - 6} ${cy - 10} ${cx - 11} ${cy - 1}Z" fill="${p.pelo}"/>
  </g>
  <rect x="${x}" y="${y}" width="${fw}" height="${fh}" rx="8" fill="none" stroke="${TINTA}" stroke-width="2.2"/>`;
    };
    // Una flecha dibujada entre las dos fotos (la letra de la app no tiene «→»)
    const flecha = (y) => `<path d="M170 ${y}H186M181 ${y - 5}L186 ${y}L181 ${y + 5}" fill="none" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    const fila = (r, antes, despues) => {
      const y = 8 + r * 126;
      return `${foto(8, y, antes[0], antes[1], antes[2])}
  ${flecha(y + fh / 2)}
  ${foto(194, y, despues[0], despues[1], despues[2])}
  ${texto(8, y + 92, 700, 16, TINTA, rotulos[r])}${texto(8, y + 112, 600, 15, SUAVE, lineas[r])}`;
    };
    return envolver(358, 256, `${fila(0, ["a", "claro", "normal"], ["b", "oscuro", "normal"])}
  ${fila(1, ["c", "oscuro", "normal"], ["d", "oscuro", "fuerte"])}`);
  }
};
