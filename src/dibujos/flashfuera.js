// El flash en la cámara (1) y fuera, a 45° y algo más alto (2): la misma manzana en una mesa, junto a una pared, en las dos fotos. En la
// cámara, la luz llega de frente: la manzana se ve casi del mismo rojo de lado a lado, plana, y su sombra se esconde detrás. Fuera, la luz
// llega de arriba a la izquierda: brilla por ese lado, se oscurece por el otro y su sombra cae a la derecha. Un círculo con un rayo dice de
// dónde viene la luz: abajo en el centro, donde estás tú con la cámara, o arriba a la izquierda. Las escenas son fotos: colores fijos,
// iguales en claro y oscuro; los marcos, los círculos y los textos usan los del tema.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

// El rayo de luz va sobre la pared, que es clara en los dos temas: con la tinta fija, para que se vea también en el oscuro
const RAYO = "#1f2740";

// Los colores de cada foto: con el flash en la cámara (a) y fuera (b)
const PALETA = {
  a: { paredIzq: "#ebe4d9", paredDer: "#e8e1d5", mesaIzq: "#c9a074", mesaDer: "#c69c6e", canto: "#a8825a",
    luz: "#d93b33", rojo: "#cf362e", borde: "#b52b24", brilloX: 0.5, brilloY: 0.45 },
  b: { paredIzq: "#f4eee5", paredDer: "#9c9286", mesaIzq: "#d8b080", mesaDer: "#7f5f3d", canto: "#74563a",
    luz: "#f58a78", rojo: "#c4302a", borde: "#3f0b09", brilloX: 0.28, brilloY: 0.26 }
};

export default {
  ancho: 358, alto: 208,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 10, fw = 150, fh = 104;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    // De dónde viene la luz: un círculo con un rayo, como el del flash, montado sobre el marco
    const rayo = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/><path d="M${x + 2.5} ${y - 7}L${x - 3.5} ${y + 1}H${x + 1}L${x - 2} ${y + 7}L${x + 4.5} ${y - 1.5}H${x}Z" fill="${TINTA}" stroke="${TINTA}" stroke-width="1" stroke-linejoin="round"/>`;
    const foto = (fx, id) => {
      const c = PALETA[id], ax = fx + 76, ay = fy + 60, r = 21, de45 = id === "b";
      // La silueta de la manzana, centrada en (mx, my): sirve para la manzana y para su sombra en la pared
      const silueta = (mx, my) => `M${mx} ${my - r + 4}C${mx - 6} ${my - r - 3} ${mx - r - 2} ${my - r} ${mx - r} ${my - 2}C${mx - r + 1} ${my + r - 4} ${mx - 9} ${my + r + 2} ${mx} ${my + r - 1}C${mx + 9} ${my + r + 2} ${mx + r - 1} ${my + r - 4} ${mx + r} ${my - 2}C${mx + r + 2} ${my - r} ${mx + 6} ${my - r - 3} ${mx} ${my - r + 4}Z`;
      const sombra = de45
        ? `<path d="${silueta(ax + 30, ay + 2)}" fill="#3b2f24" opacity=".22"/><path d="M${ax - 6} ${fy + 81}C${ax + 20} ${fy + 92} ${ax + 58} ${fy + 92} ${ax + 70} ${fy + 84}C${ax + 54} ${fy + 78} ${ax + 22} ${fy + 77} ${ax - 6} ${fy + 81}Z" fill="#2a1a0c" opacity=".6"/>`
        : `<ellipse cx="${ax}" cy="${fy + 82}" rx="18" ry="3" fill="#2e1d0e" opacity=".55"/>`;
      return `<defs><linearGradient id="dib-flashfuera-pared-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.paredIzq}"/><stop offset="1" stop-color="${c.paredDer}"/></linearGradient>
    <linearGradient id="dib-flashfuera-mesa-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.mesaIzq}"/><stop offset="1" stop-color="${c.mesaDer}"/></linearGradient>
    <radialGradient id="dib-flashfuera-manzana-${id}" cx="${c.brilloX}" cy="${c.brilloY}" r="${de45 ? 0.95 : 0.7}" fx="${c.brilloX}" fy="${c.brilloY}"><stop offset="0" stop-color="${c.luz}"/><stop offset=".55" stop-color="${c.rojo}"/><stop offset="1" stop-color="${c.borde}"/></radialGradient>
    <clipPath id="dib-flashfuera-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-flashfuera-${id})">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="url(#dib-flashfuera-pared-${id})"/>
    <rect x="${fx}" y="${fy + 74}" width="${fw}" height="${fh - 74}" fill="url(#dib-flashfuera-mesa-${id})"/>
    <path d="M${fx} ${fy + 74}H${fx + fw}" stroke="${c.canto}" stroke-width="2"/>
    ${sombra}
    <path d="${silueta(ax, ay)}" fill="url(#dib-flashfuera-manzana-${id})"/>
    <path d="M${ax} ${ay - r + 5}Q${ax + 1} ${ay - r - 4} ${ax + 4} ${ay - r - 8}" fill="none" stroke="#5b3a1e" stroke-width="2.5" stroke-linecap="round"/>
    <ellipse cx="${ax + 11}" cy="${ay - r - 5}" rx="7" ry="3.2" transform="rotate(-20 ${ax + 11} ${ay - r - 5})" fill="#4f8a3c"/>
    <ellipse cx="${de45 ? ax - 9 : ax - 1}" cy="${de45 ? ay - 9 : ay - 5}" rx="${de45 ? 4.5 : 5}" ry="${de45 ? 3 : 3.4}" fill="#ffffff" opacity="${de45 ? 0.75 : 0.85}"/>
  </g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>
  ${de45 ? `<path d="M${fx + 26} ${fy + 24}L${ax - 22} ${ay - 16}" stroke="${RAYO}" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/><path d="M${ax - 30} ${ay - 16}L${ax - 22} ${ay - 16}L${ax - 24} ${ay - 24}" fill="none" stroke="${RAYO}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${rayo(fx + 14, fy + 14)}` : rayo(ax, fy + fh)}`;
    };
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 16, 140, n)}${texto(fx + 34, 146, 700, 17, TINTA, rotulo)}${texto(fx + 4, 168, 600, 15, SUAVE, l1)}${texto(fx + 4, 188, 600, 15, SUAVE, l2)}`;
    return envolver(358, 208, `${foto(8, "a")}
  ${foto(200, "b")}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
