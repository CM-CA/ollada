"use strict";
const { nuevaPagina, ejecutar, ok, PERFIL, LUGAR } = require("../ayudas.cjs");

// El enlace de ayuda de la galería permite tener el mismo diario en dos pestañas.
ejecutar("diario-pestanas", async ({ b, base }) => {
  const { ctx, p } = await nuevaPagina(b, { lugar:LUGAR, perfil:PERFIL, permisos:false });
  ctx.setDefaultTimeout(10000);
  const url = base + "#/diario";
  await p.goto(url);
  await p.click(".registro .principal");
  await p.fill("[name=notas]", "Primera nota");
  await p.click("dialog [type=submit]");
  await p.waitForSelector(".registro .borrar");

  const otra = await ctx.newPage();
  await otra.goto(url);
  await otra.click(".fila");
  await otra.click("header .editar");
  await otra.fill("[name=notas]", "Desde la otra pestaña");
  await otra.click("dialog [type=submit]");
  await otra.getByText("Desde la otra pestaña").waitFor();
  await p.click("header .estrella");
  await p.waitForSelector(".fila:enabled");
  ok((await p.innerText(".registro [role=status]")).includes("otra pestaña"), "Avisa del cambio antes de mostrar la lista actualizada");
  await p.click(".fila");
  ok(await p.innerText(".notas") === "Desde la otra pestaña", "La estrella de una ficha antigua no sobrescribe las notas");

  await p.click("header .editar");
  await p.fill("[name=notas]", "Borrador sin guardar");
  await otra.reload();
  await otra.click(".fila");
  await otra.click(".registro .borrar");
  await otra.click(".confirmar-borrado .eliminar");
  await otra.waitForSelector(".vacio");
  await p.click("dialog [type=submit]");
  await p.waitForSelector("dialog[open] [role=alert]");
  ok(await p.inputValue("[name=notas]") === "Borrador sin guardar",
    "El conflicto se explica y permite copiar el borrador");
  await p.click("dialog[open] .principal");
  await p.waitForSelector(".vacio");
  await otra.reload();
  await otra.waitForSelector(".fila, .vacio");
  ok(await otra.isVisible(".vacio"), "Guardar desde otra pestaña no resucita una salida eliminada");

  // Retener la lectura de la cabecera hasta que el selector de archivos ya no exista.
  await p.click(".copia summary");
  await p.evaluate(() => {
    const leer = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = async function () {
      if (this.size === 4) {
        Blob.prototype.arrayBuffer = leer;
        await new Promise(resolve => { window.seguir = resolve; });
      }
      return leer.call(this);
    };
  });
  await p.locator(".copia input[type=file]").setInputFiles({
    name:"incompleta.ollada", mimeType:"application/octet-stream", buffer:Buffer.from([0,0,0,2])
  });
  await p.waitForFunction(() => !!window.seguir);
  await p.click("a.logo");
  await p.waitForSelector(".veredicto");
  await p.evaluate(() => window.seguir());
  await p.click(".marca .diario");
  await p.waitForSelector(".vacio");
  ok(!p.errores.length, "Se puede dejar el diario mientras lee la copia sin errores: " + p.errores.join(", "));
  await ctx.close();
});
