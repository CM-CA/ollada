"use strict";
const { LUGAR, PERFIL, nuevaPagina, ok, ejecutar } = require("../ayudas.cjs");

// Al alternar rápidamente, cada portada debe corresponder a la última pestaña.
ejecutar("cabecera-transicion", async ({ b, hoy }) => {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const { ctx, p } = await nuevaPagina(b, {
      perfil: PERFIL, lugar: { ...LUGAR, lon: -3.7, nombre: "Madrid" }, reducedMotion
    });
    await p.goto(hoy);
    await p.waitForSelector(".veredicto");
    for (const [tab, imagen] of [["luna", "noche"], ["amanecer", "faro"], ["atardecer", "sol"]]) {
      await p.evaluate(id => {
        for (const t of ["amanecer", "luna", "atardecer", id]) document.getElementById("tab-" + t).click();
      }, tab);
      await p.waitForSelector(".panorama img.cielo[src*='/" + imagen + "-']");
      const portada = p.locator(".panorama img.cielo");
      await portada.evaluate(e => e.decode());
      ok(await portada.count() === 1 && await portada.isVisible(), tab + " muestra una sola portada");
      ok(await p.locator(".luna-cielo").count() === Number(tab === "luna"), "fase solo en Luna");
      ok(await p.getAttribute("#tab-" + tab, "aria-selected") === "true", "selección correcta");
      await p.click("#dias [data-i='1']");
      ok((await portada.getAttribute("src")).includes("/" + imagen + "-"), "el día mantiene la portada");
    }
    ok(!p.errores.length, p.errores.join(", ") || "sin errores");
    await ctx.close();
  }
});
