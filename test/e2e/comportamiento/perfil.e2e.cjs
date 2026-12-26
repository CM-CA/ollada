"use strict";
const { nuevaPagina, LUGAR, PERFIL, ok, titulo, ejecutar } = require("../ayudas.cjs");

ejecutar("perfil", async ({ b, hoy }) => {
  titulo("Primera visita, validación de focal, revisión y guardado");
  const { ctx, p } = await nuevaPagina(b, { lugar: LUGAR, permisos: false });
  p.setDefaultTimeout(7500);
  const perfil = () => p.evaluate(() => JSON.parse(localStorage.getItem("luz-y-foto:perfil")));
  const paso = async opcion => {
    if (opcion) await p.click("#asistente [data-op=" + opcion + "]");
    await p.click("[data-asis=siguiente]");
  };
  await p.goto(hoy);
  await p.click("[data-asis=empezar]");
  await paso("camara");
  await paso("nikon");
  await p.fill("#asistente input[placeholder=D3500]", "D3500");
  await paso();
  await p.click("[data-op=tele]");
  await p.click("[data-op=kit]");
  ok(await p.locator("[data-op][aria-pressed=true]").count() === 2, "dos objetivos seleccionados");
  const focal = p.locator("#asistente input").first();
  const anterior = await focal.inputValue();
  await focal.fill("9999");
  ok(await p.isDisabled("[data-asis=siguiente]") && await p.isVisible("#asistente [role=alert]"), "rechaza focal imposible");
  await focal.fill(anterior);
  await paso();
  await paso("aveces");
  await paso();
  await paso("defiendo");
  ok(await p.isVisible("[data-asis=guardar]") && (await p.innerText("#asistente")).includes("D3500"), "revisión con el modelo");
  ok(!(await perfil())?.marca, "antes de confirmar no se reemplaza el perfil");
  await p.click("[data-asis=guardar]");
  await p.waitForSelector(".veredicto");
  const guardado = await perfil();
  ok(guardado.marca === "nikon" && guardado.objetivos.includes("tele") && guardado.objetivos.includes("kit") && guardado.nivel === "defiendo", "perfil Nikon completo");
  await p.reload();
  ok(await p.isHidden("#asistente"), "segunda visita sin bienvenida");
  await p.click("#receta summary");
  ok((await p.innerText("#resumenEquipo")).includes("D3500"), "la receta usa el modelo");
  await p.click("[data-tripode=si]");
  ok(await p.getAttribute("[data-tripode=si]", "aria-pressed") === "true" && (await perfil()).tripode === "aveces", "el trípode de hoy no altera el perfil");
  await p.click('nav a[href="#/equipo"]');
  await p.waitForSelector(".gear");
  const fotos = await p.locator(".gear img").evaluateAll(async imgs => {
    await Promise.all(imgs.map(i => i.decode()));
    return imgs.map(i => i.src);
  });
  ok(fotos.length === 3 && fotos.every(url => url.includes("/nikon-")), "cámara y dos objetivos Nikon");
  await p.click(".gear .editar");
  await paso("camara");
  await p.click("[data-op=canon]");
  await p.click("#asistente .cancelar");
  ok((await perfil()).marca === "nikon" && (await p.innerText(".gear")).includes("D3500"), "cancelar conserva la marca y el modelo");
  ok(!p.errores.length, p.errores.join(", ") || "sin errores");
  await ctx.close();

  titulo("Omitir la configuración y recuperar perfiles incompletos");
  for (const inicial of [undefined, { equipo: "dron", objetivos: "tele", respondidas: "x" }]) {
    const { ctx, p } = await nuevaPagina(b, { lugar: LUGAR, perfil: inicial });
    await p.goto(hoy);
    if (!inicial) await p.click("[data-asis=saltar-todo]");
    await p.waitForSelector(".veredicto");
    ok(await p.isVisible("[data-accion=equipo]") && !await p.isVisible("#receta"), "ofrece configurar el equipo");
    await p.reload();
    await p.waitForSelector(".veredicto");
    ok(!p.errores.length, p.errores.join(", ") || "sin errores");
    await ctx.close();
  }

  titulo("La receta se adapta al nivel y a la marca");
  for (const [nivel, modo] of [["empiezo", "A+"], ["defiendo", "Av"], ["controlo", "M"]]) {
    const { ctx, p } = await nuevaPagina(b, { lugar: LUGAR, perfil: { ...PERFIL, nivel, objetivos: ["kit"], tripode: "no" } });
    await p.goto(hoy);
    await p.click("#tab-atardecer");
    await p.click("#receta summary");
    ok(await p.innerText(".medidas .titulo strong") === "Modo " + modo, nivel + " usa " + modo);
    ok(await p.isVisible(".toma .unico") && await p.locator(".medidas dd").count() >= 4, "un objetivo y los ajustes de toma");
    ok(!p.errores.length, p.errores.join(", ") || "sin errores");
    await ctx.close();
  }
});
