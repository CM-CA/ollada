"use strict";
const { nuevaPagina, ejecutar, ok, PERFIL, LUGAR } = require("../ayudas.cjs");

ejecutar("diario-miniaturas", async ({ b, base }) => {
  const { ctx, p } = await nuevaPagina(b, {
    lugar:LUGAR, perfil:PERFIL, permisos:false, viewport:{ width:360, height:800 }
  });
  p.setDefaultTimeout(10000);
  await p.goto(base + "#/diario");
  await p.waitForSelector(".vacio");
  const cantidad = 100;
  await p.evaluate(async n => {
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 240;
    const miniatura = await new Promise(resolve => canvas.toBlob(resolve,"image/jpeg"));
    const db = await new Promise(resolve => {
      const peticion = indexedDB.open("ollada-diario");
      peticion.onsuccess = () => resolve(peticion.result);
    });
    const tx = db.transaction(["salidas","fotos"], "readwrite");
    for (let i=0; i<n; i++) {
      const id = crypto.randomUUID();
      tx.objectStore("salidas").add({
        id, creada:i, lugar:"Ría " + i, escena:"luna", fecha:"2026-11-19", notas:"",
        ajustes:"", objetivo:"", equipo:"", favorita:false, foto:true, miniatura
      });
      tx.objectStore("fotos").add(miniatura,id);
    }
    await new Promise(resolve => { tx.oncomplete = resolve; });
    db.close();
  }, cantidad);
  await p.addInitScript(() => {
    window.lecturas = 0; window.activas = 0; window.maxActivas = 0;
    const original = window.createImageBitmap;
    window.createImageBitmap = async (...args) => {
      window.lecturas++;
      window.maxActivas = Math.max(window.maxActivas,++window.activas);
      try {
        await new Promise(r=>setTimeout(r,35));
        return await original(...args);
      } finally { window.activas--; }
    };
  });
  await p.reload();
  await p.waitForFunction(() => document.querySelector(".fila canvas")?.width === 360);
  const lecturas = await p.evaluate(() => window.lecturas);
  ok(lecturas > 0 && lecturas < cantidad / 4, "Al abrir solo se decodifican las miniaturas cercanas ("+lecturas+" de "+cantidad+")");
  ok(await p.evaluate(()=>[...document.querySelectorAll(".fila canvas")].filter(c=>c.width===0&&c.height===0).length>75),
    "Las miniaturas lejanas no reservan el lienzo inicial");
  // Saltos rápidos por la lista generan trabajos que dejan de ser visibles antes de terminar.
  for(const i of [25,75,10,90]) {
    await p.locator(".fila").nth(i).scrollIntoViewIfNeeded();
  }
  await p.locator(".fila").last().scrollIntoViewIfNeeded();
  await p.waitForFunction(() => [...document.querySelectorAll(".fila canvas")].at(-1)?.width === 360);
  ok(await p.locator(".fila").count() === cantidad, "La última miniatura se ve al desplazarse");
  await p.waitForFunction(() => document.querySelector(".fila canvas")?.width === 0);
  await p.locator(".fila").first().scrollIntoViewIfNeeded();
  await p.waitForFunction(() => document.querySelector(".fila canvas")?.width === 360);
  const maxActivas = await p.evaluate(()=>window.maxActivas);
  ok(maxActivas===2,"Como máximo dos decodificaciones de miniaturas simultáneas ("+maxActivas+")");
  ok(!p.errores.length, "Al volver al principio se recupera la primera miniatura sin errores");
  await p.locator(".fila").first().click();
  await p.click("header .estrella");
  await p.waitForSelector("header .estrella[aria-pressed=true]");
  await p.reload();
  await p.waitForSelector(".fila:enabled");
  ok(await p.locator(".fila").first().locator(".marcada").isVisible(), "Una salida antigua admite cambios sin migrar el diario");
  await ctx.close();
});
