# Novedades de lecciones: plan

> Para quien lo ejecute: los pasos siguen el orden prueba roja, código, prueba verde, commit.

**Meta:** etiquetas Nueva / Actualizada / ✓ Vista en Aprender, botón «Marcar como vista» dentro de la lección, punto en la barra y aviso de versión solo para cambios de la app.
**Diseño:** `docs/superpowers/specs/2026-12-01-novedades-lecciones-design.md`.
**Pila:** Svelte 5, Vite, Vitest (lógica, `test/nucleo/`), Playwright (`test/e2e/compilada/`).

## Restricciones

- Textos de Aprender en `data/<idioma>/lecciones.json` → `etiquetas`; es y en con la misma forma (`test/nucleo/paridad.test.js`).
- Claves guardadas: `luz-y-foto:<algo>`.
- Todo dato leído del almacenamiento es hostil: solo se aceptan ids de lecciones que existen y revisiones con la forma `AAAA-MM-DD` o `AAAA-MM-DD-N`.
- Ante la duda, el aviso de versión sale (nunca se calla un cambio de la app).

## Tarea 1: núcleo y datos

**Archivos:** crear `src/nucleo/novedades.js`, `test/nucleo/novedades.test.js`; modificar `src/nucleo/lecciones.js`, `src/nucleo/validacion/lecciones.js`, `data/{es,en}/lecciones.json`, `test/nucleo/lecciones.test.js`.

**Interfaces (produce):**
- `CLAVE_LECCIONES = "luz-y-foto:lecciones"`, `REVISION` (regex).
- `estadoInicial(lecciones: {id, revision}[]) → {abiertas, vistas}` (todo lo que existe, abierto; nada visto).
- `leerEstado(almacen, lecciones) → estado`: lo guardado, limpio; sin nada o roto, `estadoInicial`.
- `guardarEstado(estado, almacen) → boolean`.
- `etiquetaDe(estado, leccion) → "nueva" | "actualizada" | null`; `estaVista(estado, leccion) → boolean`.
- `abrir(estado, leccion) → estado`; `marcarVista(estado, leccion, vista: boolean) → estado`; `hayNovedades(estado, lecciones) → boolean`.
- `listaDeLecciones` añade `revision` (cadena, vacía si no hay); `todasLasLecciones(config) → {id, revision}[]`.

- [ ] Pruebas rojas: estado inicial; nueva (id no conocido); actualizada (revision distinta); abrir quita la etiqueta; ✓ solo con la misma revision y se pierde al cambiar; almacenamiento hostil (JSON no objeto, listas, `__proto__`, ids desconocidos, revisiones raras, valores largos, `getItem` que lanza, sin almacén) deja un estado válido sin etiquetas falsas.
- [ ] Código: funciones puras, sin tocar objetos pasados.
- [ ] Validación: `revision` opcional con la forma de `REVISION`; las `etiquetas` nuevas obligatorias (`nueva`, `actualizada`, `vista`, `marcarVista`, `quitarVista`, `hayNovedades`); textos en es y en.
- [ ] `npx vitest run` en verde; commit.

## Tarea 2: pantalla

**Archivos:** crear `src/estado/lecciones.svelte.js`, `test/e2e/compilada/novedades.e2e.cjs`; modificar `src/pantallas/Aprender.svelte`, `src/pantallas/Leccion.svelte`, `src/componentes/NavInferior.svelte`, `src/estilos/aprender.css`, `test/e2e/fixtures/texto-es.json` si cambia el texto base.

**Interfaces:** `src/estado/lecciones.svelte.js` exporta `etiquetaDeLeccion(id)`, `leccionVista(id)`, `hayLeccionesNuevas()`, `abrirLeccion(id)`, `cambiarVista(id)`; lee y guarda con `leerEstado`/`guardarEstado`.

- [ ] E2E rojo (`novedades.e2e.cjs`): con un estado guardado al que le falta una lección, sale «Nueva» y el punto de la barra; abrirla quita la etiqueta y el punto; con una `revision` distinta sale «Actualizada»; el botón marca ✓ Vista y se ve en la lista, recargando se mantiene, «Quitar de vistas» la quita; sin ningún estado guardado no sale nada; en inglés con sus textos; con 320 px nada se sale de la pantalla.
- [ ] Código y estilos (chips pequeños, el punto de la barra con texto para lectores de pantalla, botón al final de la lección, mínimo 44 px de alto).
- [ ] Prueba verde; commit.

## Tarea 3: aviso de versión solo para cambios de la app

**Archivos:** modificar `scripts/pwa.mjs`, `src/service-worker.js`, `src/estado/version.svelte.js`, `vite.config.mjs`, `test/nucleo/service-worker.test.js`, `test/e2e/compilada/sin-conexion.e2e.cjs`; crear `test/nucleo/huella-app.test.js`.

**Interfaces:**
- `huellaApp(raiz: string) → string` (12 hex): hash de los archivos de la app (lista del diseño) menos los de contenido; igual con igual contenido; no cambia al tocar una lección, una foto o un dibujo; cambia al tocar cualquier otro archivo de la lista.
- `construirServiceWorker(carpeta, app = version) → {version, app, archivos, texto}`; la plantilla lleva `APP` y contesta `{ app }` al mensaje `{ tipo: "version" }` por `evento.ports[0]`.
- `servicioSinConexion({ app })`; `define` `__OLLADA_APP__` en `vite.config.mjs`.
- `version.svelte.js`: al haber un service worker esperando, pregunta su huella (tope de 3 s) y solo enciende `version.nueva` si no coincide con `__OLLADA_APP__` o no hay respuesta.

- [ ] Pruebas rojas de `huellaApp` y del mensaje `version` del service worker (con `self` y puerto falsos).
- [ ] E2E rojo en `sin-conexion.e2e.cjs`: publicar solo contenido (misma huella de la app) no enseña el aviso y el service worker queda esperando con la página vieja; publicar un cambio de la app sí lo enseña y «Actualizar» sigue funcionando como hasta ahora.
- [ ] Código; `npm run build` y `npx vitest run` en verde; commit.

## Tarea 4: documentación y entrega

- [ ] `docs/diseno.md` (Aprender y Versiones), `docs/datos.md` (campo `revision` y cuándo ponerlo), `README.md` si cita el aviso.
- [ ] `bash test/ejecutar-todo.sh` entero en verde; subir la rama; abrir la pull request sin fusionar.

## Revisión

Qué puede fallar sin que lo vea ninguna prueba: (1) un cambio de la app clasificado como contenido (no avisa) — por eso la lista de contenido es corta y está probada archivo a archivo; (2) estado guardado con otra forma tras un cambio futuro — `leerEstado` lo trata como primer uso; (3) la lección abierta mientras llega una versión nueva — no cambia nada a medio uso.
