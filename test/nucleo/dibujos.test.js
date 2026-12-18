// Los dibujos de las lecciones: cada uno es una función de sus textos (data/<idioma>/dibujos.json) que devuelve un SVG para pintar dentro de la página.
// Se ejecutan con: npm test (o npx vitest run).
import assert from "node:assert/strict";
import { it } from "vitest";
import { cargarDeDisco, carpetaDeIdioma, idiomasDeDatos } from "../../scripts/datos-de-disco.mjs";
import { DIBUJOS } from "../../src/dibujos/index.js";
import { esc } from "../../src/dibujos/util.js";

const prueba = it;
const ES = cargarDeDisco(carpetaDeIdioma("es"));
const idsCitados = (c) => [...new Set(Object.values(c.lecciones.porId).flatMap((l) => l.bloques.filter((b) => b.tipo === "dibujo").map((b) => b.id)))];
const lineas = (v) => (Array.isArray(v) ? v : [v]);
// Los dibujos que son fotos: la escena se pinta con colores fijos, iguales en claro y oscuro (un cielo quemado es blanco en los dos temas);
// el marco y los textos sí usan los del tema
const FOTOS = ["toca", "luces", "contraluz", "blancos", "horas", "sol", "nocturna", "astro", "modopro", "hdr", "polarizador", "apilado", "flashfuera", "dosmandos"];
// Las escenas de un dibujo: lo que hay dentro de cada <g clip-path="…"> (con los <g> que lleve dentro)
const escenasDe = (svg) => {
  const escenas = [];
  for (const m of svg.matchAll(/<g clip-path="url\(#[^"]+\)">/g)) {
    let nivel = 0, i = m.index;
    for (const e of svg.slice(m.index).matchAll(/<g\b|<\/g>/g)) {
      nivel += e[0] === "</g>" ? -1 : 1;
      if (nivel === 0) { i = m.index + e.index; break; }
    }
    escenas.push(svg.slice(m.index, i));
  }
  return escenas;
};

prueba("cada dibujo citado en una lección tiene su función y sus textos", () => {
  const citados = idsCitados(ES);
  assert.equal(citados.length, 47, "los cuarenta y siete dibujos de las lecciones: " + citados.join(", "));
  for (const id of citados) {
    assert.ok(DIBUJOS[id], "falta src/dibujos/ para el dibujo «" + id + "»");
    assert.ok(ES.dibujos && ES.dibujos[id], "faltan los textos de «" + id + "» en data/es/dibujos.json");
  }
  assert.deepEqual(Object.keys(DIBUJOS).sort(), [...citados].sort(), "no hay dibujos sin lección ni lecciones sin dibujo");
});

prueba("pintar devuelve un svg con su viewBox y con todos sus textos", () => {
  for (const [id, d] of Object.entries(DIBUJOS)) {
    const svg = d.pintar(ES.dibujos[id]);
    const m = /^<svg [^>]*viewBox="0 0 (\d+) (\d+)"/.exec(svg);
    assert.ok(m, id + ": empieza por <svg … viewBox>");
    assert.deepEqual([+m[1], +m[2]], [d.ancho, d.alto], id + ": el viewBox mide lo que dice el registro");
    assert.ok(svg.endsWith("</svg>"), id + ": termina en </svg>");
    for (const [clave, valor] of Object.entries(ES.dibujos[id])) {
      for (const linea of lineas(valor)) assert.ok(svg.includes(">" + esc(linea) + "</text>"), id + "." + clave + ": «" + linea + "» no está en el dibujo");
    }
  }
});

prueba("los textos del dibujo tienen la letra de la app y los colores salen de las variables del tema", () => {
  for (const [id, d] of Object.entries(DIBUJOS)) {
    const svg = d.pintar(ES.dibujos[id]);
    const textos = svg.match(/<text\b[^>]*>/g) || [];
    assert.ok(textos.length >= 3, id + ": tiene textos");
    textos.forEach((t) => assert.match(t, /font-family="Figtree, sans-serif"/, id + ": un <text> sin la letra Figtree: " + t));
    // Los colores del tema (claro y oscuro) no van escritos en el dibujo: lo hacen las variables de estilos/base.css
    for (const hex of ["#ffffff", "#1f2740", "#59607f", "#18213a", "#ecebf5", "#a8afcb"]) {
      // Los que son fotos (FOTOS) tienen colores fijos, iguales en claro y oscuro: ahí sí puede haber blanco y tinta fijos
      assert.ok(!svg.toLowerCase().includes(hex) || FOTOS.includes(id) && ["#ffffff", "#1f2740"].includes(hex), id + ": el color " + hex + " debe salir de var(--dibujo-…)");
    }
    assert.match(svg, /var\(--dibujo-tinta\)/, id + ": usa la tinta del tema");
  }
});

prueba("la hora dorada y la azul, y el atardecer medido de dos maneras, son fotos: sus escenas tienen colores fijos, iguales en claro y oscuro", () => {
  // En gris no se ve qué luz es dorada ni qué cielo es azul, y en el tema oscuro se daban la vuelta: el cielo quemado salía oscuro y el suelo en
  // sombra, claro. Las escenas no usan los colores del tema, y el cielo de cada una es un degradado de color (17 dic 2026)
  for (const id of ["horas", "sol"]) {
    const escenas = escenasDe(DIBUJOS[id].pintar(ES.dibujos[id]));
    assert.equal(escenas.length, 2, id + ": dos escenas");
    escenas.forEach((e, k) => {
      assert.ok(!e.includes("var(--dibujo-"), id + ", escena " + (k + 1) + ": usa colores del tema");
      assert.match(e, /fill="url\(#dib-[a-z]+-cielo-[ab]\)"/, id + ", escena " + (k + 1) + ": el cielo es un degradado");
    });
  }
  // Las fotos que ya lo eran siguen igual
  for (const id of ["toca", "contraluz"]) escenasDe(DIBUJOS[id].pintar(ES.dibujos[id])).forEach((e) => assert.ok(!e.includes("var(--dibujo-"), id + ": usa colores del tema"));
});

prueba("la calle de noche (prueba y foto final) y el cielo con estrellas son fotos de noche en los dos temas: cielo oscuro, luces claras", () => {
  // En el tema claro, el cielo de noche salía blanco, con las ventanas apagadas, la estela del coche negra y las estrellas como puntos negros:
  // parecía de día. Las escenas tienen colores fijos, como las de «luces», y el cielo de cada una es un degradado (17 dic 2026)
  for (const id of ["nocturna", "astro"]) {
    const escenas = escenasDe(DIBUJOS[id].pintar(ES.dibujos[id]));
    assert.equal(escenas.length, 2, id + ": dos escenas");
    escenas.forEach((e, k) => {
      assert.ok(!e.includes("var(--dibujo-"), id + ", escena " + (k + 1) + ": usa colores del tema");
      assert.match(e, /fill="url\(#dib-[a-z]+-cielo-[ab]\)"/, id + ", escena " + (k + 1) + ": el cielo es un degradado");
    });
  }
});

prueba("el charco de luz de la calle es luz en los dos temas: no usa el color del fondo, que en el tema oscuro es oscuro", () => {
  const charcos = DIBUJOS.urbana.pintar(ES.dibujos.urbana).match(/<ellipse\b[^>]*>/g) || [];
  assert.equal(charcos.length, 1, "un charco de luz");
  assert.ok(!charcos[0].includes("var(--dibujo-"), "el charco no usa los colores del tema: " + charcos[0]);
});

// La cámara de los dibujos: un cuerpo de 22 × 16 con el objetivo delante
const camarasDe = (svg) => (svg.match(/<rect\b[^>]*width="22" height="16"/g) || []).length;

prueba("la mascota sale en las dos fotos que haces, desde arriba y a su altura: dos escenas recortadas y ninguna cámara dibujada", () => {
  // Antes eran dos dibujos del perro de lado, con la cámara arriba o a su altura: se veía cómo se hace la foto, y no la foto. Ahora son las dos
  // fotos del mismo perro: pequeño y con el suelo de fondo, o sentado de frente y con su mundo detrás (tanda 7, 17 dic 2026)
  const svg = DIBUJOS.mascotas.pintar(ES.dibujos.mascotas);
  assert.equal(escenasDe(svg).length, 2, "dos fotos");
  assert.equal(camarasDe(svg), 0, "no sale la cámara: las escenas son las fotos");
});

prueba("el pájaro de fauna se dibuja alrededor de su ojo, y el recuadro de enfoque, cuatro esquinas como en la pantalla de la cámara, está centrado en él", () => {
  // Antes eran un círculo y una elipse, con un cuadrado sobre el ojo (tanda 7, 17 dic 2026)
  const svg = DIBUJOS.fauna.pintar(ES.dibujos.fauna);
  const esquinas = [...svg.matchAll(/<path d="((?:M[\d.]+ [\d.]+V[\d.]+H[\d.]+){4})"/g)];
  assert.equal(esquinas.length, 1, "un recuadro de enfoque de cuatro esquinas");
  const ojo = /<g transform="translate\(([\d.]+) ([\d.]+)\) scale\([\d.]+\)">/.exec(svg);
  assert.ok(ojo, "el pájaro se dibuja alrededor de su ojo");
  // Cada esquina es «M x y V y2 H x2»: las x van en las posiciones 0 y 3 de cada grupo de cuatro números, y las y en la 1 y la 2
  const n = esquinas[0][1].match(/[\d.]+/g).map(Number);
  const xs = n.filter((_, i) => i % 4 === 0 || i % 4 === 3), ys = n.filter((_, i) => i % 4 === 1 || i % 4 === 2);
  assert.equal((Math.min(...xs) + Math.max(...xs)) / 2, +ojo[1], "centrado en el ojo, en horizontal");
  assert.equal((Math.min(...ys) + Math.max(...ys)) / 2, +ojo[2], "centrado en el ojo, en vertical");
});

prueba("las flores de la macro son margaritas: tres en cada escena, cada una con ocho pétalos", () => {
  // Antes eran círculos con un palo, como piruletas (tanda 7, 17 dic 2026)
  const escenas = escenasDe(DIBUJOS.macro.pintar(ES.dibujos.macro));
  assert.equal(escenas.length, 2, "abierta y cerrada");
  escenas.forEach((e, k) => assert.equal((e.match(/<ellipse\b[^>]*rx="3.2" ry="6"/g) || []).length, 24, "escena " + (k + 1) + ": tres margaritas de ocho pétalos"));
});

prueba("tanda 9: el modo Pro es la pantalla con sus mandos y la apertura fija; el HDR, cuatro escenas; el polarizador, dos; y dónde ponerse, un esquema del tema", () => {
  // El modo Pro: la pantalla del móvil (una foto, de colores fijos) con los cuatro mandos y la apertura, que no se toca; ya no repite la calle de
  // «nocturna». El HDR: la misma habitación a −2, 0 y +2 y unidas. El polarizador: el mismo lago sin filtro y polarizado. Y dónde ponerse
  // respecto al sol: tres esquemas, que no son fotos (tanda 9, 18 dic 2026)
  const pintado = (id) => DIBUJOS[id].pintar(ES.dibujos[id]);
  const fijas = (id, n) => {
    const escenas = escenasDe(pintado(id));
    assert.equal(escenas.length, n, id + ": " + n + " escenas");
    escenas.forEach((e, k) => assert.ok(!e.includes("var(--dibujo-"), id + ", escena " + (k + 1) + ": usa colores del tema"));
  };
  fijas("modopro", 1);
  ["4 s", "ISO 50", "MF", "4300 K", "f/1,8"].forEach((t) => assert.ok(pintado("modopro").includes(">" + t + "</text>"), "modopro: el mando «" + t + "»"));
  fijas("hdr", 4);
  fijas("polarizador", 2);
  const esquema = pintado("angulosol");
  assert.equal(escenasDe(esquema).length, 0, "angulosol: es un esquema, sin escenas");
  ["var(--dibujo-tinta)", "var(--dibujo-suave)"].forEach((v) => assert.ok(esquema.includes(v), "angulosol: usa " + v));
});

prueba("tanda 10: la hiperfocal es un esquema del tema; el apilado, tres fotos con desenfoque y su unión nítida; el flash, dos fotos; y los dos mandos, cuatro", () => {
  // La hiperfocal: el mismo paisaje de lado, enfocado al infinito y a la hiperfocal, en dos paneles de esquema. El apilado: tres fotos enfocadas
  // cerca, en medio y lejos, con lo demás desenfocado, y su unión, nítida de cerca a lejos. El flash: la misma manzana con el flash en la cámara
  // y fuera. Los dos mandos: el tiempo cambia el cielo y la potencia, la persona (tanda 10, 18 dic 2026)
  const pintado = (id) => DIBUJOS[id].pintar(ES.dibujos[id]);
  const fijas = (id, n) => {
    const escenas = escenasDe(pintado(id));
    assert.equal(escenas.length, n, id + ": " + n + " escenas");
    escenas.forEach((e, k) => assert.ok(!e.includes("var(--dibujo-"), id + ", escena " + (k + 1) + ": usa colores del tema"));
    return escenas;
  };
  const hiperfocal = pintado("hiperfocal");
  assert.equal(escenasDe(hiperfocal).length, 2, "hiperfocal: dos paneles, al infinito y a la hiperfocal");
  ["var(--dibujo-tinta)", "var(--dibujo-suave)"].forEach((v) => assert.ok(hiperfocal.includes(v), "hiperfocal: usa " + v));
  ["1 m", "2 m"].forEach((t) => assert.ok(hiperfocal.includes(">" + t + "</text>"), "hiperfocal: la distancia «" + t + "»"));
  assert.ok(!hiperfocal.includes("∞"), "hiperfocal: el infinito va dibujado, porque la letra de la app no lo tiene");
  const apilado = fijas("apilado", 4);
  assert.equal((pintado("apilado").match(/<feGaussianBlur\b/g) || []).length, 6, "apilado: seis desenfoques, dos por foto de la serie");
  apilado.slice(0, 3).forEach((e, k) => assert.equal((e.match(/filter="url\(#/g) || []).length, 2, "apilado, foto " + (k + 1) + ": dos planos desenfocados"));
  assert.ok(!apilado[3].includes("filter="), "apilado: la unión es nítida entera");
  fijas("flashfuera", 2);
  assert.match(pintado("flashfuera"), /stroke="#1f2740"[^>]*stroke-dasharray/, "flashfuera: el rayo de luz va con la tinta fija, para verse sobre la pared clara en los dos temas");
  fijas("dosmandos", 4);
  const colores = (que, k) => {
    const m = new RegExp('id="dib-dosmandos-' + que + "-" + k + '"[^>]*>(.*?)</linearGradient>').exec(pintado("dosmandos"));
    assert.ok(m, "dosmandos: el degradado " + que + "-" + k);
    return [...m[1].matchAll(/stop-color="(#[0-9a-f]+)"/g)].map((x) => x[1]).join(" ");
  };
  assert.notEqual(colores("cielo", "a"), colores("cielo", "b"), "dosmandos: con el tiempo cambia el cielo");
  assert.equal(colores("cara", "a"), colores("cara", "b"), "dosmandos: con el tiempo no cambia la persona");
  assert.equal(colores("cielo", "c"), colores("cielo", "d"), "dosmandos: con la potencia no cambia el cielo");
  assert.notEqual(colores("cara", "c"), colores("cara", "d"), "dosmandos: con la potencia cambia la persona");
});

prueba("un texto con & o < no rompe el dibujo", () => {
  for (const [id, d] of Object.entries(DIBUJOS)) {
    const raro = Object.fromEntries(Object.entries(ES.dibujos[id]).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => x + " & <b>") : v + " & <b>"]));
    const svg = d.pintar(raro);
    assert.ok(!/<b>/.test(svg) && !/&(?!amp;|lt;|gt;|quot;)/.test(svg), id + ": los textos van escapados");
    assert.ok(svg.includes("&amp; &lt;b&gt;"), id + ": el texto escapado está");
  }
});

prueba("las claves que pide cada dibujo son exactamente las de su dibujos.json, en cada idioma", () => {
  for (const idioma of idiomasDeDatos()) {
    const c = cargarDeDisco(carpetaDeIdioma(idioma));
    for (const [id, d] of Object.entries(DIBUJOS)) {
      const textos = c.dibujos[id];
      assert.deepEqual(Object.keys(textos).sort(), Object.keys(d.claves).sort(), idioma + "/" + id + ": las claves");
      for (const [clave, n] of Object.entries(d.claves)) {
        if (n === null) assert.equal(typeof textos[clave], "string", idioma + "/" + id + "." + clave + ": es un texto");
        else assert.ok(Array.isArray(textos[clave]) && textos[clave].length === n, idioma + "/" + id + "." + clave + ": es una lista de " + n);
      }
    }
  }
});
