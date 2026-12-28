// La hora EXIF es la del reloj de la cámara. No aplicar el huso horario del teléfono.
const texto = x => typeof x === "string" ? x.replace(/[\u0000-\u001f]/g,"").trim().slice(0,100) : "";
const valido = x => Number.isFinite(x) && x > 0;
const redondear = x => Number(x.toFixed(2));

export function datosDeToma(tags = {}) {
  const marca = texto(tags.Make);
  const modelo = texto(tags.Model);
  const objetivo = texto(tags.LensModel);
  const equipo = modelo.toLowerCase().startsWith(marca.toLowerCase()) ? modelo :
    [marca, modelo].filter(Boolean).join(" ").slice(0,100);
  const valores = [];
  if (valido(tags.FocalLength)) valores.push(redondear(tags.FocalLength) + " mm");
  if (valido(tags.FNumber)) valores.push("f/" + redondear(tags.FNumber));
  const s = tags.ExposureTime;
  if (valido(s)) {
    const n = Math.round(1/s);
    const tiempo = s < 1 && Math.abs(n*s - 1) < .001 ? "1/" + n : Number(s.toPrecision(4));
    valores.push(tiempo + " s");
  }
  if (valido(tags.ISO)) valores.push("ISO " + Math.round(tags.ISO));
  const datos = {};
  if (equipo) datos.equipo = equipo;
  if (objetivo) datos.objetivo = objetivo;
  if (valores.length) datos.ajustes = valores.join(" · ");
  const m = /^(\d{4}):(\d\d):(\d\d) ([01]\d|2[0-3]):([0-5]\d)/.exec(texto(tags.DateTimeOriginal));
  if (m) {
    const fecha = m.slice(1,4).join("-");
    const dia = new Date(fecha);
    if (fecha >= "1900-01-01" && Number.isFinite(+dia) && dia.toISOString().startsWith(fecha)) {
      datos.fecha = fecha;
      datos.hora = m[4] + ":" + m[5];
    }
  }
  return datos;
}

// WebP guarda EXIF en un bloque RIFF. Pasar solo su TIFF al lector local.
async function exifWebp(foto) {
  const bytes = new DataView(await foto.arrayBuffer());
  let pos = 12;
  while (pos + 8 <= bytes.byteLength) {
    const tipo = bytes.getUint32(pos);
    const tam = bytes.getUint32(pos + 4, true);
    pos += 8;
    if (pos + tam > bytes.byteLength) return null;
    if (tipo === 0x45584946) { // EXIF
      const prefijo = tam >= 6 && bytes.getUint32(pos) === 0x45786966 && bytes.getUint16(pos+4) === 0;
      return bytes.buffer.slice(pos + (prefijo ? 6 : 0), pos + tam);
    }
    pos += tam + (tam % 2);
  }
  return null;
}

export async function leerExif(foto) {
  if (!foto?.size) return {};
  try {
    const { parse } = await import("exifr/dist/full.esm.mjs");
    const origen = foto.type === "image/webp" ? await exifWebp(foto) : foto;
    if (!origen) return {};
    const datos = await parse(origen, {
      gps: false, reviveValues: false, translateValues: false,
      ifd0: {pick:["Make","Model"]},
      exif: {pick:["LensModel","FocalLength","FNumber","ExposureTime","ISO","DateTimeOriginal"]}
    });
    return datosDeToma(datos);
  } catch {
    // Una foto sin etiquetas legibles sigue siendo válida.
    return {};
  }
}
