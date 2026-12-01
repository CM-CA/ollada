# Aprender como buscador: plan

> Para quien lo ejecute: los pasos siguen el orden prueba roja, código, prueba verde, commit.

**Meta:** lista reorganizada con «Empieza aquí» (con contador) y buscador de lecciones y glosario con la idea clave en los resultados.
**Diseño:** `docs/superpowers/specs/2026-12-01-buscador-aprender-design.md`.
**Pila:** Svelte 5, Vite, Vitest (lógica, `test/nucleo/`), Playwright (`test/e2e/compilada/`).

## Restricciones

- Textos en `data/<idioma>/lecciones.json`, con la misma forma en es y en (`test/nucleo/paridad.test.js`); las rutas de prosa nuevas van en `test/nucleo/claves-de-prosa.js`.
- Una lección está en un solo grupo (la validación lo exige); `empieza` solo la repite.
- Ningún id de lección cambia.
- Lo que escribe la persona es hostil: se pinta como texto (nunca como HTML) y no entra en expresiones regulares.

## Tarea 1: datos y lógica de la lista

**Archivos:** `data/{es,en}/lecciones.json`, `src/nucleo/lecciones.js`, `src/nucleo/validacion/lecciones.js`, `test/nucleo/claves-de-prosa.js`, `test/nucleo/lecciones.test.js`, `test/nucleo/datos.test.js`.

**Interfaces (produce):**
- `lecciones.json.empieza = { titulo, subtitulo, lecciones: id[] }`; etiquetas nuevas: `buscar`, `buscarAyuda`, `borrarBusqueda`, `glosario`, `resultados` (con `{n}`), `sinResultados` (con `{q}`), `progreso` (con `{n}` y `{total}`).
- `empiezaAqui(config, equipo: "movil" | "camara" | null) → { id: "empieza", titulo, subtitulo, lecciones }` con las filas como `listaDeLecciones`; `null` = sin perfil: salen todas.
- `textoSinResultados(config, q)`, `textoProgreso(config, n, total)`, `textoResultados(config, n)`: sustituyen los huecos sin interpretar `$&` ni similares.

- [ ] Rojas: grupos y orden nuevos (`ajustes, movil, composicion, luz, lugares, personas, cerca-noche`), 32 lecciones sin repetir, `empieza` con sus 6 ids, `empiezaAqui` por equipo (movil → sin las de cámara; camara → sin las de móvil; null → todas), la validación rechaza un `empieza` sin título, con un id que no existe o repetido, y etiquetas sin sus huecos.
- [ ] Verdes: datos es y en, validación, funciones. Actualizar las pruebas de `datos.test.js` que citan «basico», «tecnica» y «tipos».
- [ ] Commit.

## Tarea 2: la búsqueda

**Archivos:** crear `src/nucleo/busqueda.js`, `test/nucleo/busqueda.test.js`.

**Interfaces (produce):**
- `normalizar(texto) → string`: minúsculas, sin tildes, todo lo que no sea letra o número pasa a un espacio, espacios recortados y colapsados.
- `textoPlano(texto) → string`: sin las marcas `[[id|etiqueta]]` de términos (queda la etiqueta).
- `crearIndice(config) → { lecciones, terminos }`: cada lección con `id, titulo, resumen, idea, minutos, para, revision` y su texto normalizado; cada término con `id, termino, texto`.
- `buscar(indice, consulta) → { activa, lecciones, terminos }`; `activa` es false con menos de `MIN_CARACTERES = 2` letras normalizadas.

- [ ] Rojas: sin tildes ni mayúsculas («nino» encuentra «niños»); «iso» encuentra ISO y no «aviso»; todas las palabras; orden por dónde coincide; una consulta de un carácter, vacía o solo de signos no está activa; consultas hostiles (`<img onerror>`, `(`, `[`, `\`, `.*`, `$&`, `__proto__`, 10 000 caracteres) no rompen nada ni devuelven todo; los resultados traen la idea clave sin marcas de términos; el glosario se busca por nombre («modo av» → «Modo Av / A»).
- [ ] Código: sin expresiones regulares con la consulta; comparar con `includes` sobre texto normalizado y relleno por espacios.
- [ ] Commit.

## Tarea 3: la pantalla

**Archivos:** crear `src/componentes/FilaLeccion.svelte`, `src/estado/busqueda.svelte.js`, `test/e2e/compilada/aprender-buscador.e2e.cjs`; modificar `src/pantallas/Aprender.svelte`, `src/estilos/aprender.css`, `test/e2e/compilada/aprender.e2e.cjs`, `test/e2e/fixtures/texto-es.json` (regenerada).

- [ ] Rojas (e2e): «Empieza aquí» primero, con contador que sube al marcar una lección como vista; con perfil de móvil no sale «La rueda de modos» y con cámara no sale «Toca para enfocar»; escribir «iso» enseña el término y las lecciones con su idea clave, y la lista de grupos desaparece; sin resultados el mensaje con la consulta literal (sin interpretar HTML); Borrar vuelve a la lista; al abrir una lección y volver la consulta sigue; Enter no recarga; 320 px sin desbordes, claro y oscuro; en inglés.
- [ ] Código: `FilaLeccion` (las mismas clases que ya había), el campo (`type="search"`, etiqueta para lectores, `role="search"`), región de estado `role="status"` con el número de lecciones.
- [ ] Regenerar `texto-es.json` y comprobar que solo cambia lo esperado.
- [ ] Commit.

## Tarea 4: documentación, batería y pull request

- [ ] `docs/diseno.md` (sección Aprender), `docs/datos.md` («Las lecciones»: `empieza`, grupos, dónde va una lección nueva).
- [ ] `bash test/ejecutar-todo.sh` entero.
- [ ] Commit, push y pull request sin fusionar.
