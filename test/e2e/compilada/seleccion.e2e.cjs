"use strict";
const { LUGAR, PERFIL, nuevaPagina, ok, ejecutar } = require("../ayudas.cjs");

ejecutar("seleccion", async ({ b, hoy }) => {
  for (const colorScheme of ["light", "dark"]) {
    const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, colorScheme, viewport: { width: 360, height: 800 } });
    await p.goto(hoy);
    await p.waitForSelector(".veredicto");
    for (const id of ["atardecer", "luna"]) {
      await p.click("#tab-" + id);
      await p.click(".plan .alternar");
      await p.locator(".comparar button").nth(1).click();
      ok(await p.isHidden(".comparar") && await p.isVisible("#dias [data-i='1'][aria-pressed=true]"), "comparar selecciona el segundo día");
      if (!await p.isVisible(".toma .tripode")) await p.click("#receta summary");
      for (const [selector, atributo] of [["#tabs button", "aria-selected"], ["#dias button", "aria-pressed"], [".tripode button", "aria-pressed"]]) {
        const botones = p.locator(selector);
        if (selector === ".tripode button") await botones.last().click();
        const estado = await botones.evaluateAll((items, attr) => items.map(e => ({
          activo: e.getAttribute(attr) === "true",
          fondo: getComputedStyle(e).backgroundColor, alto: e.getBoundingClientRect().height
        })), atributo);
        const activo = estado.find(e => e.activo);
        ok(estado.length >= 2 && estado.filter(e => e.activo).length === 1, selector + " tiene una única selección");
        ok(estado.every(e => e.activo || e.fondo !== activo.fondo), selector + " destaca la selección");
        ok(estado.every(e => e.alto >= 44), selector + " permite tocar cada opción");
      }
      await p.click("[data-tripode=no]");
      ok(await p.getAttribute("[data-tripode=no]", "aria-pressed") === "true", "cambia a pulso");
    }
    ok(!p.errores.length, p.errores.join(", ") || "sin errores");
    await ctx.close();
  }
});
