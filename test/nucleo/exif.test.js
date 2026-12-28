import { test, expect } from "vitest";
import { datosDeToma, leerExif } from "../../src/nucleo/exif.js";

test("mantiene la hora local de la cámara y no duplica el fabricante", () => {
  expect(datosDeToma({
    Make:"Canon", Model:"Canon EOS 600D", LensModel:"EF-S 18-55mm", DateTimeOriginal:"2026:12:24 00:01:50",
    FocalLength:18, FNumber:3.5, ExposureTime:25, ISO:1600, GPSLatitude:42, GPSLongitude:-8
  })).toEqual({
    equipo:"Canon EOS 600D", objetivo:"EF-S 18-55mm", fecha:"2026-12-24", hora:"00:01",
    ajustes:"18 mm · f/3.5 · 25 s · ISO 1600"
  });
});

test("no inventa una fecha o exposición cuando faltan datos", async () => {
  expect(datosDeToma({DateTimeOriginal:"2026:02:30 20:10:00", ExposureTime:NaN, FNumber:0})).toEqual({});
  expect(datosDeToma({Make:"Nikon", Model:"Z 5", ExposureTime:0.6})).toEqual({equipo:"Nikon Z 5", ajustes:"0.6 s"});
  expect(await leerExif(new Blob(["sin etiquetas"], {type:"image/jpeg"}))).toEqual({});
  expect(await leerExif(new Blob([], {type:"image/png"}))).toEqual({});
});

test("una toma de móvil indica solo los datos disponibles, sin inferir el objetivo", () => {
  expect(datosDeToma({Make:"Xiaomi",Model:"Redmi",FocalLength:6.25,FNumber:1.75,ISO:80}))
    .toEqual({equipo:"Xiaomi Redmi",ajustes:"6.25 mm · f/1.75 · ISO 80"});
});
