"use strict";
const { LUGAR, PERFIL, nuevaPagina, ok, ejecutar } = require("../ayudas.cjs");

ejecutar("alpha", async ({ b, base }) => {
  const { ctx, p } = await nuevaPagina(b, { perfil: PERFIL, lugar: LUGAR, viewport: { width: 320, height: 750 } });
  p.setDefaultTimeout(7500);
  await p.route("https://tile.openstreetmap.org/**", r => r.fulfill({
    contentType: "image/png", body: require("node:fs").readFileSync(require("node:path").join(__dirname, "../../../public/icon-192.png"))
  }));
  await p.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (fin) => { window.finGps = fin; };
  });
  await p.goto(base + "#/hoy");
  await p.waitForSelector(".veredicto");
  for (const id of ["mapa", "equipo", "herramientas"]) {
    await p.click("nav a[href='#/" + id + "']");
    await p.waitForSelector("nav a[href='#/" + id + "'][aria-current=page]");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id + " cabe en 320 px");
    if (id === "mapa") {
      ok((await p.innerText(".ficha h2")).includes("Vigo"), "mapa del lugar seleccionado");
      await p.click(".modo");
      ok(await p.getAttribute(".modo", "aria-pressed") === "true", "activa la orientación lunar");
    }
    if (id === "equipo") {
      await p.click(".gear .editar");
      ok(await p.isVisible("#asistente"), "abre el asistente");
      await p.click("#asistente .cancelar");
    }
    if (id === "herramientas") {
      await p.getByRole("button", {name:/Filtros ND/}).click();
      ok((await p.innerText("output")).includes("8,192"), "10 pasos a 1/125 s");
      await p.locator("fieldset select").first().selectOption({ label: "0,5 s" });
      ok((await p.innerText("output")).includes("8 min 32 s"), "recalcula al cambiar el tiempo");
    }
  }
  await p.click("nav a[href='#/hoy']");
  await p.click("#cambiar");
  await p.click("#gps");
  let responder;
  const pendiente = new Promise(resolve => { responder = resolve; });
  await p.route("**/geocoding-api.open-meteo.com/**", async r => {
    if (new URL(r.request().url()).searchParams.get("name") !== "Lugo") return r.fallback();
    await pendiente;
    await r.fulfill({ json: { results: [{ name: "Lugo", latitude: 43, longitude: -7.5 }] }, headers: { "access-control-allow-origin": "*" } });
  });
  const peticion = p.waitForRequest(r => r.url().includes("name=Lugo"));
  await p.fill("#ciudad", "Lugo");
  await p.press("#ciudad", "Enter");
  await peticion;
  const cancelada = p.waitForEvent("requestfailed", r => r.url().includes("name=Lugo"));
  await p.fill("#ciudad", "Vigo");
  await p.press("#ciudad", "Enter");
  await p.waitForSelector("#resultados button");
  ok((await cancelada).failure().errorText.includes("ABORTED"), "cancela la petición de la ciudad anterior");
  responder();
  await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  ok((await p.innerText("#resultados")).includes("Vigo"), "la respuesta antigua no sustituye la búsqueda reciente");
  await p.locator("#resultados button").first().click();
  await p.evaluate(() => window.finGps({ coords: { latitude: 43, longitude: -8 } }));
  ok((await p.innerText("#nombreLugar")).includes("Vigo"), "el GPS tardío respeta la ciudad elegida");
  ok(!p.errores.length, p.errores.join(", ") || "sin errores");
  await ctx.close();
});
