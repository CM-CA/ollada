# Aprender por niveles: plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** que Aprender enseñe las 25 lecciones como una ruta en tres niveles, con «Siguiente» al final de cada lección.

**Architecture:**
- `lecciones.json` sustituye `grupos` y `empieza` por `niveles`.
- `src/nucleo/lecciones.js` calcula la ruta según el equipo, el nivel de inicio y la lección siguiente.
- Las pantallas solo pintan.
- La validación comprueba que la ruta y el `nivel` de cada lección coinciden.

**Tech Stack:** Svelte 5, Vite, Vitest y Playwright (las pruebas `e2e`).

**Spec:** [`docs/superpowers/specs/2026-12-17-aprender-por-niveles-design.md`](../specs/2026-12-17-aprender-por-niveles-design.md)

## Global Constraints

- Español e inglés, con la misma estructura. El inglés sigue `docs/ingles-terminos.md`.
- No cambia la `revision` de ninguna lección.
- Ninguna etiqueta lleva «→», porque Figtree no lo tiene. La flecha va dibujada.
- Lo que se toca mide al menos 44 px y se ve bien en claro y en oscuro, de 320 a 600 px.
- Va en una PR que no se fusiona hasta «Fusiona».

## Review Focus

1. Un perfil con el nivel respondido y el equipo sin responder, o al revés: empieza en ese nivel y salen todas las lecciones.
2. Una lección que no es para tu equipo, abierta con el buscador: «Siguiente» lleva a la siguiente que sí lo es.
3. Lecciones vistas que no son para tu equipo: no cuentan en «x de y vistas».
4. Un nivel guardado que ya no existe: se empieza en Principiante.
5. El inglés: las etiquetas nuevas, y ningún «Related» en las lecciones.

---

### Task 1: Ruta en los datos y en el núcleo

**Files:** `data/{es,en}/lecciones.json`, `src/nucleo/lecciones.js`, `src/nucleo/busqueda.js`, `src/datos-incluidos.js`, `scripts/datos-de-disco.mjs`, `src/nucleo/validacion/{generos,recetas}.js` (los ids de las lecciones salen de `niveles`). Pruebas: `test/nucleo/lecciones.test.js` y `test/nucleo/busqueda.test.js`.

**Interfaces (produce):**
- `rutaPorNiveles(config, equipo) → [{ id, numero, titulo, subtitulo, lecciones: Fila[] }]`
- `nivelDeInicio(config, perfil) → id`
- `siguienteEnRuta(config, id, equipo) → null | Fila & { nivel: { id, numero, titulo }, cambiaNivel }`
- `todasLasLecciones(config)`, en el orden de la ruta
- `textoNivel(config, n)` y `textoSiguienteNivel(config, titulo)`

Desaparecen `listaDeLecciones` y `empiezaAqui`.

- [ ] Pruebas primero:
  - el orden y los títulos de los tres niveles;
  - el filtro por equipo: con móvil quedan 6, 8 y 7; con cámara, 5, 11 y 8; sin equipo, 6, 11 y 8;
  - el nivel de inicio: respondido, sin responder o inexistente;
  - «Siguiente»: dentro del nivel, al cambiar de nivel, saltándose lo que no es para el equipo, desde una lección ajena al equipo y al final de la ruta (null);
  - el buscador, en el orden de la ruta.
- [ ] Verlas fallar (`npx vitest run test/nucleo/lecciones.test.js test/nucleo/busqueda.test.js`).
- [ ] Datos, cargadores y núcleo. Las pruebas pasan.

### Task 2: Validación de la ruta y fuera «Para seguir»

**Files:** `src/nucleo/validacion/lecciones.js`, las 24 lecciones que llevan «Para seguir» o «Related» (en español e inglés, sin cambiar la revisión; los minutos se recalculan) y las etiquetas nuevas. Pruebas: `test/nucleo/datos-lecciones.test.js`, `test/nucleo/datos-lecciones-contenido.test.js` y `test/nucleo/claves-de-prosa.js`.

- [ ] Pruebas primero. La validación da error si:
  - falta `niveles` o los niveles no son los del perfil en orden;
  - falta un título o un subtítulo;
  - una lección no existe, está repetida o tiene un `nivel` distinto del suyo;
  - falta el `nivel`;
  - hay algo detrás del «Pruébalo hoy»;
  - faltan las etiquetas nuevas o sus huecos (`{n}`, `{nivel}`).
- [ ] En el contenido, «sigue» pasa a comprobar `siguienteEnRuta`, se comprueba que no queda ningún «Para seguir» ni «Related», y los grupos pasan a niveles.
- [ ] Verlas fallar. Validación y datos. Pasan, y `npm run validar` también.

### Task 3: Pantallas

**Files:** `src/pantallas/Aprender.svelte`, `src/pantallas/Leccion.svelte` y `src/estilos/aprender.css`. Pruebas: `test/e2e/compilada/aprender.e2e.cjs` y `aprender-buscador.e2e.cjs`.

- [ ] Primero, las e2e:
  - los niveles en orden;
  - el tuyo abierto y con «Tu nivel», y los demás plegados;
  - los contadores;
  - el filtro por equipo;
  - «Siguiente», el cambio de nivel y el fin de la ruta;
  - al buscar, los niveles se van y vuelven al borrar.
- [ ] Verlas fallar contra la compilación de master.
- [ ] Pantallas con las etiquetas de los datos, `data-nivel` en cada nivel y `data-lista` en las listas. Las e2e pasan.

### Task 4: El resto y la entrega

- [ ] Las e2e que leen los ids de `grupos` (dibujos, seguridad, novedades y fotos) pasan a leerlos de `niveles`.
- [ ] La línea base de texto, revisada pantalla a pantalla.
- [ ] La documentación: README, `docs/datos.md` y `docs/diseno.md`.
- [ ] La batería completa, el commit, la PR sin fusionar y `construir` en verde.
