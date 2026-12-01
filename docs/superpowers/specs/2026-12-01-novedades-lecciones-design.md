# Novedades de lecciones y aviso de versión solo para la app: diseño

Aprobado por el autor en la conversación del 2026-12-01 (la marca «vista» es un botón dentro de la lección, no automática).

## Intención

Hoy cualquier publicación, también la de una lección, cambia los archivos de la app, el service worker nuevo queda esperando y sale «Hay una versión nueva de Ollada» con el botón «Actualizar». El autor quiere dos cosas distintas:

- Una lección nueva o modificada se **anuncia en Aprender**, no en un aviso de versión.
- El aviso «Hay una versión nueva» sale **solo cuando cambia la funcionalidad** de la app.

Además, cada lección puede marcarse como **vista**, con un botón dentro de la propia lección.

## Qué se ve

```
Aprender                        Hoy | Aprender •      (punto: hay lecciones nuevas o actualizadas sin abrir)
Tipos de fotografía
  Fotografía urbana      ✓ Vista
  Fotografía de paisaje  [Nueva]
  Fotografía deportiva   [Actualizada]
  Fotografía nocturna    (sin marca)
```

Dentro de la lección, al final: botón «Marcar como vista»; marcada, se ve «✓ Vista» y el botón pasa a «Quitar de vistas».

- **Nueva**: la lección no estaba cuando se abrió Aprender por primera vez ni se ha abierto desde que existe. Se quita al abrirla.
- **Actualizada**: la lección ya se había abierto y su `revision` ha cambiado. Se quita al abrirla. Marcarla como vista otra vez es cosa del botón.
- **✓ Vista**: la persona pulsó el botón y la lección no ha cambiado desde entonces (si cambia su `revision`, el ✓ se quita).
- **Primer uso** (sin nada guardado): todas las lecciones que existen cuentan como ya conocidas: nada sale como nuevo ni como vista.
- Todo se guarda solo en el dispositivo (`luz-y-foto:lecciones`). Sin almacenamiento, la sesión funciona igual y no queda nada.

## Cómo se decide «actualizada»

Cada lección puede llevar un campo `revision` (fecha `AAAA-MM-DD`, con `-N` si hay dos el mismo día), igual en es y en en. Lo pone quien edita cuando el cambio es de verdad (contenido, foto, una corrección que cambia lo que se aprende); una errata no lo cambia y no avisa a nadie. «Nueva» no necesita marca: se detecta porque la lección no estaba en lo conocido.

## Cómo se separa «app» de «lecciones»

Al compilar se calculan dos huellas:

- **huella de la app**: de todo el código y la configuración (`src/**`, `index.html`, `public/**`, `package*.json`, `vite.config.mjs`, `svelte.config.mjs`, `scripts/pwa.mjs`, `licencias/**` y los datos que no son lecciones: perfil, recetas, géneros, textos comunes).
- **contenido**: lo que cambia al subir lecciones: `data/*/lecciones/**`, `data/*/lecciones.json`, `data/*/glosario.json`, `data/*/dibujos.json`, `src/dibujos/**` y `src/fotos/**`. No entra en la huella de la app.

La huella de la app va metida en la app (`__OLLADA_APP__`) y en el `sw.js`. Cuando el navegador deja un service worker esperando, la app le pregunta su huella (mensaje `version`, respuesta por un canal propio): si es distinta de la suya, es una versión nueva de la app y sale el aviso; si es la misma, solo cambió el contenido y no sale nada. Sin respuesta en 3 s, o sin huella (desarrollo), se avisa: ante la duda, se informa.

El service worker de solo contenido se queda esperando y entra solo la próxima vez que se abra la app (comportamiento normal del navegador), sin cambiar nada a medio uso. Lo nuevo se ve entonces, con sus etiquetas.

## Objetivos, no objetivos

- Objetivo: ningún aviso de versión por subir o corregir lecciones; etiquetas fiables; nada que se rompa con datos guardados raros.
- No objetivo: aviso con lista de novedades, notificaciones, sincronizar «vistas» entre dispositivos, forzar la entrada del contenido nuevo sin que se reabra la app.
- Anti-objetivo: un cambio de funcionalidad que no avise. Por eso, ante cualquier duda (huella ausente, sin respuesta, una clasificación equivocada), se trata como cambio de la app.

## Alternativas descartadas

- Subir el número de versión a mano para saber si hay cambio de funcionalidad: depende de acordarse.
- Marcar «vista» automáticamente al abrir: el autor prefiere el botón.
- Activar el service worker de contenido al salir de la app: la página vieja seguiría en memoria con archivos nuevos y una foto cambiada podría no cargar.
