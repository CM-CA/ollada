import { test, expect } from "vitest";
import { cargarDeDisco, carpetaDeIdioma } from "../../scripts/datos-de-disco.mjs";
import { hiperfocal } from "../../src/nucleo/salida.js";
import { estrellas, conFiltro } from "../../src/nucleo/optica.js";
import { APERTURAS, TIEMPOS, ISOS, pasos, nivelMovimiento } from "../../src/nucleo/simulador.js";

for (const idioma of ["es", "en"]) {
  const es = idioma === "es";
  const lecciones = cargarDeDisco(carpetaDeIdioma(idioma)).lecciones.porId;
  const texto = id => lecciones[id].bloques.flatMap(b => b.items ?? [b.texto]).join(" ");
  const cifra = (n, decimales) => n.toFixed(decimales).replace(".", es ? "," : ".");

  test(idioma + " · las prácticas remiten a la navegación actual", () => {
    const plan = es ? "Planificar" : "Plan";
    for (const id of ["astrofotografia", "atardecer-y-amanecer", "el-manual-de-verdad",
      "fotografia-de-paisaje", "fotografiar-la-luna", "luz-dura-y-luz-suave"]) {
      expect(texto(id)).toContain(plan);
      expect(texto(id)).not.toMatch(/\b(Hoy|Today)\b/);
    }
    const luna = texto("fotografiar-la-luna");
    for (const etiqueta of es
      ? ["Ver mapa de la Luna", "Mapa → Luna", "Mi ubicación", "Volver al punto", "+1"]
      : ["View Moon map", "Map → Moon", "My location", "Recenter", "+1"]) {
      expect(luna).toContain(etiqueta);
    }
  });

  test(idioma + " · los ejemplos siguen los resultados de Herramientas", () => {
    const cielo = estrellas(18, 1.6);
    expect(texto("astrofotografia")).toContain(cifra(cielo.limite, 2) + " s");
    expect(texto("astrofotografia")).toContain(cielo.ajuste + " s");
    for (const recorte of [1.5, 1.6]) {
      const h = hiperfocal(18, 8, recorte);
      for (const m of [h, h / 2]) expect(texto("hiperfocal-y-apilado")).toContain(cifra(m, 2) + " m");
    }
    const nd = texto("filtros-nd");
    expect(nd).toContain(cifra(conFiltro(1 / 125, 3), 3) + " s");
    expect(nd).toContain(conFiltro(1 / 125, "x1000") + " s");
    expect(nd).toContain(cifra(conFiltro(1 / 125, 10), 3) + " s");
  });

  test(idioma + " · el ejercicio del simulador conserva la exposición y cambia el movimiento", () => {
    const leccion = texto("la-rueda-de-modos");
    const iso = ISOS.indexOf(1600);
    for (const [f, denominador, congelado] of [[2, 250, true], [4, 60, false]]) {
      const apertura = APERTURAS.indexOf(f);
      const tiempo = TIEMPOS.indexOf(denominador);
      expect(leccion).toContain("f/" + f);
      expect(leccion).toContain("1/" + denominador + " s");
      expect(pasos({ luz: "interior", apertura, tiempo, iso })).toBe(0);
      expect(nivelMovimiento(tiempo) === 0).toBe(congelado);
    }
  });
}
