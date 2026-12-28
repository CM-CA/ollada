"use strict";
const { LUGAR, PERFIL, nuevaPagina, ok, ejecutar } = require("../ayudas.cjs");

// Recorre los enlaces en ambos sentidos y reproduce los ejemplos con el equipo de la lección.
ejecutar("practicas", async ({b,base}) => {
  for (const locale of ["es-ES","en-GB"]) {
    const {p,ctx} = await nuevaPagina(b, {locale, lugar:LUGAR, perfil:PERFIL, permisos:false, viewport:{width:320,height:740}});
    p.setDefaultTimeout(9000);
    const cifra = n => n.toLocaleString(locale, {maximumFractionDigits:3});
    for (const [id,ruta] of [["astrofotografia","estrellas"],["hiperfocal-y-apilado","hiperfocal"],["filtros-nd","nd"]]) {
      const leccion = base + "#/aprender/" + id;
      await p.goto(leccion);
      await p.click('a.primaria[href="#/herramientas/' + ruta + '"]');
      await p.waitForSelector("output");
      const valor = () => p.innerText("output strong");
      if (ruta === "nd") {
        const opciones = p.locator("fieldset select");
        await opciones.first().selectOption({label:"1/125 s"});
        const densidad = opciones.last();
        await densidad.selectOption({label:"ND1000 · ×1000"});
        ok(await valor() === "8 s", locale + " · factor exacto ×1000");
        await densidad.selectOption({label:locale==="es-ES" ? "ND1024 · 10 pasos" : "ND1024 · 10 stops"});
        ok(await valor() === cifra(8.192) + " s", locale + " · 10 pasos");
      } else {
        await p.click(".cam summary");
        await p.selectOption(".cam select",{label:"APS-C 1.6×"});
        await p.fill(".optica input","18");
        if (ruta === "hiperfocal") {
          await p.selectOption(".optica select",{label:"f/8"});
          ok(await valor() === cifra(2.18) + " m" && (await p.innerText(".rango")).includes(cifra(1.09) + " m"), locale + " · hiperfocal y límite cercano");
        } else {
          ok(await valor() === cifra(10.42) + " s" && (await p.innerText(".calculo")).includes("10 s"), locale + " · estrellas con 18 mm");
        }
      }
      await p.click('a.curso[href="#/aprender/' + id + '"]');
      await p.waitForSelector(".bloque-pruebalo");
      ok(p.url() === leccion && await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), locale+" · vuelta a "+id+" en móvil");
    }
    ok(!p.errores.length,locale+" · sin errores "+p.errores.join(", "));
    await ctx.close();
  }
});
