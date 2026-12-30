import {test,expect} from "vitest";
import {combinarAjustes,revisarAjustes,separarAjustes,reunirAjustes,valorValido,tipoEquipo,modeloReal,soloEquipoPrevisto} from "../../src/nucleo/captura.js";

test("Conserva valores parciales, comas decimales y fracciones en el formato del diario",()=>{
  for (const texto of ["", "55 mm · f/5,6 · 1/250 s · ISO 400", "0.5 s", "ISO 100", "f/1.8 · 20 s"]) {
    expect(reunirAjustes(separarAjustes(texto))).toBe(texto);
  }
  expect(separarAjustes("ISO 200 · 6.7 mm")).toEqual({focal:"6.7",apertura:"",tiempo:"",iso:"200"});
});
test("Las notas antiguas de exposición se mantienen como texto libre",()=>{
  for(const texto of ["Modo noche", "ISO 100 · ISO 200", "55 mm · compensación +1", "f/0"]) {
    expect(separarAjustes(texto)).toBeNull();
  }
});
test("Rechaza valores negativos, fracciones inválidas e ISO fraccionario",()=>{
  for(const [k,v] of [["tiempo","1/0"],["tiempo","1/"],["tiempo","0/2"],["iso","1.2"],["apertura","-2"],["focal","0,0"]]) {
    expect(valorValido(k,v)).toBe(false);
  }
});
test("El tipo de dispositivo no es el modelo",()=>{
  for(const equipo of ["Movil","Móvil","Phone","Camara","Cámara","Camera"]) expect(modeloReal(equipo)).toBe("");
  for(const equipo of ["Apple iPhone 14 Pro","Xiaomi 23108RN04Y","Samsung SM-S928B","Google Pixel 9"]) expect(tipoEquipo(equipo)).toBe("movil");
  expect(tipoEquipo("Canon EOS 600D")).toBe("camara");
  expect(tipoEquipo("Sin identificar")).toBe("");
  expect(modeloReal("Nikon D3500")).toBe("Nikon D3500");
});
test("Una salida antigua con datos de toma no pierde el equipo al editar",()=>{
  const antes={plan:{},estado:"planificada",equipo:"Camara"};
  expect(soloEquipoPrevisto(antes)).toBe(true);
  for(const cambio of [{estado:"realizada"},{objetivo:"55-250mm"},{hora:"06:37"},{foto:true},{plan:{equipo:"Móvil"}}]) {
    expect(soloEquipoPrevisto({...antes,...cambio})).toBe(false);
  }
});

test("Un ISO manual sobrevive al cambio de foto sin conservar focal ni apertura anteriores",()=>{
  const exif="35 mm · f/8 · 1/125 s · ISO 200";
  const {texto,origen}=combinarAjustes("ISO 400",exif);
  expect(texto).toBe("35 mm · f/8 · 1/125 s · ISO 400");
  expect(origen).toBe("35 mm · f/8 · 1/125 s");
  expect(revisarAjustes(texto,exif)).toEqual({manual:"ISO 400",deFoto:origen});
  expect(revisarAjustes(texto,origen).manual).toBe("ISO 400");
  expect(revisarAjustes(exif,exif,"ISO 400").manual).toBe("ISO 400");
  expect(combinarAjustes("Modo noche",exif).texto).toBe("Modo noche");
});
