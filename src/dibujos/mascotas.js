// El mismo perro en dos fotos: hecha desde arriba (1), sale pequeño, mirando hacia arriba y con el suelo de fondo; hecha a su altura (2),
// se le ve la cara de frente, más cerca, con el horizonte y su mundo detrás. Es un esquema, no un perro real.
import { envolver, texto, FONDO, SUAVE, TINTA } from "./util.js";

export default {
  ancho: 358, alto: 208,
  claves: { rotulos: 2, lineas: 4 },
  pintar({ rotulos, lineas }) {
    const fy = 10, fw = 150, fh = 104;
    const marca = (cx, cy, n, r = 10) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}" stroke="${TINTA}" stroke-width="2.5"/>${texto(cx, cy + r * 0.6, 800, r + 5, TINTA, n, "middle")}`;
    const relleno = `fill="${SUAVE}" fill-opacity=".55" stroke="${TINTA}" stroke-width="2.5" stroke-linejoin="round"`;
    const marco = (fx, id, dentro) => `<defs><clipPath id="dib-mascotas-${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10"/></clipPath></defs>
  <g clip-path="url(#dib-mascotas-${id})">${dentro}</g>
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="none" stroke="${TINTA}" stroke-width="2.5"/>`;
    // 1. Desde arriba: todo es suelo (tablas), y el perro, pequeño, levanta la cabeza hacia la cámara
    const arriba = (fx) => {
      const cx = fx + 75, cy = fy + 52;
      const tablas = [24, 46, 68, 90].map((y) => `<path d="M${fx} ${fy + y}H${fx + fw}" stroke="${SUAVE}" stroke-width="1.5" opacity=".35"/>`).join("");
      return marco(fx, "a", `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".22"/>${tablas}
    <ellipse cx="${cx}" cy="${cy + 30}" rx="15" ry="5" fill="${TINTA}" opacity=".12"/>
    <path d="M${cx + 8} ${cy + 26}Q${cx + 20} ${cy + 30} ${cx + 22} ${cy + 20}" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    <ellipse cx="${cx}" cy="${cy + 17}" rx="11" ry="13" ${relleno}/>
    <ellipse cx="${cx - 5}" cy="${cy + 29}" rx="4" ry="3" ${relleno}/><ellipse cx="${cx + 5}" cy="${cy + 29}" rx="4" ry="3" ${relleno}/>
    <ellipse cx="${cx - 11}" cy="${cy - 4}" rx="4.5" ry="8" transform="rotate(18 ${cx - 11} ${cy - 4})" ${relleno}/>
    <ellipse cx="${cx + 11}" cy="${cy - 4}" rx="4.5" ry="8" transform="rotate(-18 ${cx + 11} ${cy - 4})" ${relleno}/>
    <circle cx="${cx}" cy="${cy - 6}" r="10" ${relleno}/>
    <circle cx="${cx - 3.5}" cy="${cy - 8}" r="1.8" fill="${TINTA}"/><circle cx="${cx + 3.5}" cy="${cy - 8}" r="1.8" fill="${TINTA}"/>
    <ellipse cx="${cx}" cy="${cy - 2.5}" rx="2.4" ry="1.8" fill="${TINTA}"/>`);
    };
    // 2. A su altura: el horizonte detrás (un árbol y un arbusto lejos) y el perro, sentado y de frente, ocupa la foto
    const asualtura = (fx) => {
      const cx = fx + 75, h = fy + 58;
      return marco(fx, "b", `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".08"/>
    <rect x="${fx}" y="${h}" width="${fw}" height="${fh}" fill="${SUAVE}" opacity=".22"/>
    <path d="M${fx} ${h}H${fx + fw}" stroke="${SUAVE}" stroke-width="2" opacity=".6"/>
    <g opacity=".5"><path d="M${fx + 22} ${h}V${h - 12}" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round"/><circle cx="${fx + 22}" cy="${h - 20}" r="9" fill="${SUAVE}" fill-opacity=".55" stroke="${TINTA}" stroke-width="2"/>
    <path d="M${fx + 118} ${h}a9 7 0 0 1 18 0z" fill="${SUAVE}" fill-opacity=".55" stroke="${TINTA}" stroke-width="2"/></g>
    <path d="M${cx - 14} ${fy + 60}Q${cx - 28} ${fy + 82} ${cx - 26} ${fy + fh + 4}H${cx + 26}Q${cx + 28} ${fy + 82} ${cx + 14} ${fy + 60}Z" ${relleno}/>
    <path d="M${cx - 9} ${fy + 78}V${fy + 98}M${cx + 9} ${fy + 78}V${fy + 98}" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round"/>
    <ellipse cx="${cx - 24}" cy="${fy + 46}" rx="7" ry="15" transform="rotate(14 ${cx - 24} ${fy + 46})" ${relleno}/>
    <ellipse cx="${cx + 24}" cy="${fy + 46}" rx="7" ry="15" transform="rotate(-14 ${cx + 24} ${fy + 46})" ${relleno}/>
    <ellipse cx="${cx}" cy="${fy + 42}" rx="21" ry="19" ${relleno}/>
    <ellipse cx="${cx}" cy="${fy + 52}" rx="10" ry="7.5" fill="${FONDO}" stroke="${TINTA}" stroke-width="2"/>
    <circle cx="${cx - 8}" cy="${fy + 38}" r="2.6" fill="${TINTA}"/><circle cx="${cx + 8}" cy="${fy + 38}" r="2.6" fill="${TINTA}"/>
    <ellipse cx="${cx}" cy="${fy + 48.5}" rx="3.6" ry="2.6" fill="${TINTA}"/>
    <path d="M${cx} ${fy + 51}V${fy + 54}M${cx - 4} ${fy + 56}Q${cx} ${fy + 58} ${cx + 4} ${fy + 56}" stroke="${TINTA}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`);
    };
    const columna = (fx, n, rotulo, l1, l2) => `${marca(fx + 16, 136, n)}${texto(fx + 34, 142, 700, 17, TINTA, rotulo)}${texto(fx + 4, 164, 600, 15, SUAVE, l1)}${texto(fx + 4, 184, 600, 15, SUAVE, l2)}`;
    return envolver(358, 208, `${arriba(8)}
  ${asualtura(200)}
  ${columna(8, 1, rotulos[0], lineas[0], lineas[1])}
  ${columna(200, 2, rotulos[1], lineas[2], lineas[3])}`);
  }
};
