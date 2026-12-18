# Tanda 8 (lo opcional): receta en manual, cifras después de la puesta y fotos verticales · plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** que la receta de experto con cámara enlace con «El modo manual», que dé cifras después de la puesta (y antes de la salida) y que ninguna foto de lección pase del 80 % del alto de la ventana.

**Architecture:** un campo de datos opcional en la variante de receta (`leccionPorNivel`) que `construir` y la validación conocen; textos nuevos en los pasos de experto con trípode (es y en); un límite de ancho por proporción en `Foto.svelte`.

**Tech Stack:** Svelte 5, Vite, Vitest y pruebas de navegador con Playwright (en local, `npm i --no-save playwright@1.63.0`, porque master pide un Chromium que aquí no hay).

**Spec:** `docs/superpowers/specs/2026-12-18-opcionales-tanda-8-design.md`

## Global Constraints

- Las cifras, a f/8 e ISO 100:
  - atardecer: «unos diez minutos después, de 1 a 3 s; a los veinte, de 15 a 30 s»;
  - amanecer: «unos veinte minutos antes, de 15 a 30 s; a diez minutos, de 1 a 3 s».
- El angular abre de f/11 a f/8 después de la puesta y antes de la salida. El tele ya va a f/8.
- El histograma sigue mandando.
- `leccionPorNivel` va solo en las variantes de cámara de atardecer y amanecer, con `{ "controlo": "el-manual-de-verdad" }`. La luna y el móvil no lo llevan.
- Las fotos miden como mucho el 80 % del alto de la ventana, con su proporción. En el móvil no cambia nada.
- Todo en español y en inglés. Lo que no es prosa, idéntico en los dos idiomas (`paridad.test.js`).

## Review Focus

1. **Perfil sin nivel respondido** (se usa el nivel por defecto): el enlace tiene que seguir en «Atardecer y amanecer». Prueba en la tarea 1.
2. **Inglés distinto del español en `leccionPorNivel`**: lo detecta la paridad. Prueba en la tarea 1.
3. **El trípode de hoy cambia la variante** (de «a veces» a «sí»): en experto, el enlace sigue en «El modo manual» con y sin trípode. Prueba en la tarea 1.
4. **Ventana de PC baja y ancha** (1366 × 768): las verticales caben y la foto horizontal no se deforma. Prueba en la tarea 3.
5. **Texto en inglés de las cifras**: los mismos números que en español. Prueba en la tarea 2.

---

### Task 1: La receta en manual enlaza con «El modo manual»

**Files:**
- Modify: `src/nucleo/recetas.js`
- Modify: `src/nucleo/validacion/recetas.js`
- Modify: `data/{es,en}/recetas/{atardecer,amanecer}.json` (las cuatro variantes de cámara de cada una)
- Modify: `docs/datos.md`, `docs/recetas.md`
- Test: `test/nucleo/perfil-recetas.test.js`, `test/nucleo/datos-recetas-perfil.test.js`, `test/nucleo/paridad.test.js`, `test/e2e/compilada/aprender.e2e.cjs`

**Interfaces:**
- Produces:
  - `construir(config, generoId, perfil, semaforo).leccion` vale `variante.leccionPorNivel[perfil.nivel]` si existe y, si no, `variante.leccion || null`.
  - Error de validación con el texto `.leccionPorNivel`.

- [ ] **Step 1: Pruebas que fallan**
  - En `perfil-recetas.test.js`, «recetas: en nivel experto, la de cámara de amanecer y atardecer enlaza a «El modo manual»; la luna y el móvil, no»:
    - para `g` en amanecer y atardecer, con trípode `si` y `no` y objetivos `["tele"]` y `["kit"]`: `receta(g, camara({ nivel: "controlo", tripode, objetivos })).leccion === "el-manual-de-verdad"`;
    - `receta(g, camara({ nivel: "defiendo" })).leccion === "atardecer-y-amanecer"`;
    - `receta(g, camara()).leccion === "atardecer-y-amanecer"`, sin nivel respondido;
    - `receta("luna", camara({ nivel: "controlo", objetivos: ["tele"], tripode: "si" })).leccion === "fotografiar-la-luna"`;
    - con móvil en experto, `"toca-para-enfocar-y-exponer"`;
    - con trípode «a veces», en experto, el enlace es el mismo con `tripodeHoy` `"si"` y `"no"`.
  - En `datos-recetas-perfil.test.js`, «validar: «leccionPorNivel» solo admite niveles que existen, lecciones del índice y lecciones para el equipo de la variante»:
    - `{ maestro: "el-manual-de-verdad" }` da un error con `.leccionPorNivel`;
    - `{ controlo: "no-existe" }`, también;
    - en la variante de móvil, `{ controlo: "el-manual-de-verdad" }`, también, porque esa lección es solo para cámara;
    - en la de cámara, `{ controlo: "el-manual-de-verdad" }` no da error.
  - En `paridad.test.js`: cambiar `o.recetas.atardecer.variantes[1].leccionPorNivel.controlo` da `/variantes\[\]\.leccionPorNivel\.controlo/`.
- [ ] **Step 2:** `npx vitest run test/nucleo/perfil-recetas.test.js test/nucleo/datos-recetas-perfil.test.js test/nucleo/paridad.test.js`. Tienen que fallar las pruebas nuevas.
- [ ] **Step 3: Código y datos**
  - En `construir`, la lección sale de `leccionPorNivel` si hay una para el nivel del perfil.
  - En la validación, `leccionPorNivel`, si está, es un objeto:
    - cada clave está en `NIVELES_USUARIO`;
    - cada valor está en el índice de lecciones;
    - si la variante es `si.equipo === "movil"`, la lección no puede tener `para === "camara"`, y si no lo es, no puede tener `para === "movil"`.
  - En los datos de es y en, las ocho variantes de cámara llevan `"leccionPorNivel": { "controlo": "el-manual-de-verdad" }` justo después de `"leccion"`.
- [ ] **Step 4:** Vitest entero en verde y `npm run validar` correcto.
- [ ] **Step 5: E2E** en `aprender.e2e.cjs`. Con `{ ...PERFIL, nivel: "controlo" }`, la receta de Atardecer enlaza a `#/aprender/el-manual-de-verdad` y, al pulsar, se abre «El modo manual». Primero hay que verla fallar con el código de master. Se ejecuta con `npm run build` y `node test/e2e/compilada/aprender.e2e.cjs`.
- [ ] **Step 6: Docs.**
  - `docs/datos.md`: el campo `leccionPorNivel`.
  - `docs/recetas.md`: el enlace por nivel.
- [ ] **Step 7:** Commit.

### Task 2: Cifras después de la puesta y antes de la salida

**Files:**
- Modify: `data/{es,en}/recetas/{atardecer,amanecer}.json`, en el paso «Velocidad» (en inglés «Shutter speed») de `camara-angular-tripode` y `camara-tele-tripode`, nivel `controlo`
- Modify: `docs/recetas.md`, en el párrafo «Después de la puesta»: fuentes y por qué f/8
- Test: `test/nucleo/perfil-recetas.test.js`, y una prueba de datos para el inglés

- [ ] **Step 1: Prueba que falla**, «recetas: en experto con trípode, la velocidad da cifras después de la puesta (atardecer) y antes de la salida (amanecer), a f/8».
  - Para las dos lentes:
    - el texto del paso de velocidad del atardecer contiene «Después de la puesta», «diez minutos después», «de 1 a 3 s» y «de 15 a 30 s»;
    - el del amanecer contiene «Antes de que salga», «veinte minutos antes», «de 15 a 30 s» y «de 1 a 3 s»;
    - con angular, el texto contiene «abre a f/8» al atardecer y «con f/8» al amanecer.
  - En inglés, con los datos de `data/en`, el mismo paso contiene «1 to 3 s» y «15 to 30 s».
- [ ] **Step 2:** ejecutarla y verla fallar.
- [ ] **Step 3: Textos.**
  - Atardecer:
    - angular: «…tocándolo, 1/60 s. Después de la puesta, abre a f/8: unos diez minutos después, de 1 a 3 s; a los veinte, de 15 a 30 s. Ajusta con el [[histograma|histograma]]…»;
    - tele: «…tocándolo, 1/125 s. Después de la puesta: unos diez minutos después, de 1 a 3 s; a los veinte, de 15 a 30 s. Si el disco…».
  - Amanecer:
    - angular: «…ya alto y fuerte, 1/250 s. Antes de que salga, con f/8: unos veinte minutos antes, de 15 a 30 s; a diez minutos, de 1 a 3 s. Ajusta…»;
    - tele: «… Antes de que salga: unos veinte minutos antes, de 15 a 30 s; a diez minutos, de 1 a 3 s. Si el disco…».
  - En inglés, lo mismo: «After sunset, open up to f/8: about ten minutes later, 1 to 3 s; at twenty minutes, 15 to 30 s.» y «Before it rises, with f/8: about twenty minutes before, 15 to 30 s; at ten minutes, 1 to 3 s.».
- [ ] **Step 4:** Vitest en verde y `npm run validar` correcto.
- [ ] **Step 5:** Docs y commit.

### Task 3: Ninguna foto pasa del 80 % del alto de la ventana

**Files:**
- Modify: `src/componentes/Foto.svelte`, con `style:max-width` igual a `min(100%, calc(80vh * {ancho} / {alto}))`
- Modify: `src/estilos/aprender.css`: `.foto-img` centrada (`margin-inline: auto`)
- Modify: `docs/diseno.md`
- Test: `test/e2e/compilada/fotos.e2e.cjs`

- [ ] **Step 1: Prueba que falla** en `fotos.e2e.cjs`, «en una ventana de PC (1366 × 768), las fotos caben en el 80 % del alto, con su proporción y centradas». Es una sección nueva, con un viewport de 1366 × 768 y solo en español.
  - Para cada lección con fotos y cada foto:
    - `alto ≤ 0,8 × 768 + 1`;
    - `|ancho/alto − foto.ancho/foto.alto| < 0,01`;
    - centrada: las diferencias a izquierda y derecha dentro de su `figure` no se separan más de 2 px.
  - Con el código actual tiene que fallar en `flor-franja-nitida`, `gaviota-vertical` y `ria-serie`.
- [ ] **Step 2:** `npm run build && node test/e2e/compilada/fotos.e2e.cjs` falla en esas tres.
- [ ] **Step 3:** el `style:max-width` y la regla de CSS.
- [ ] **Step 4:** la misma orden pasa entera, también las comprobaciones de 320, 360 y 390 px, que ya existían.
- [ ] **Step 5:** Docs (`docs/diseno.md`, la tanda 8) y commit.

### Task 4: Cierre

- [ ] Vitest, `npm run validar` y la batería completa (`bash test/ejecutar-todo.sh`), con «Todo correcto».
- [ ] Regenerar y revisar la línea base de texto (`node test/e2e/linea-base-texto.cjs`). Solo puede cambiar la receta de experto, si sale en alguna pantalla.
- [ ] Capturas para el autor: la receta de experto con las cifras y el enlace, y la flor en una ventana de PC.
- [ ] PR sin fusionar y `construir` en verde.
