# Aprender como buscador: reorganización y búsqueda: diseño

Aprobado por el autor en la conversación del 2026-12-01: «Lo veo como un buscador, algo que te recuerde parámetros y claro, si eres nuevo debes saber lo básico»; después, «Si, hazlo así» a la propuesta de abajo.

## Intención

Aprender se usa sobre todo para **consultar y recordar** (qué hacía la medición puntual, qué ISO usar de noche), no como un curso que se sigue de principio a fin. Pero quien llega nuevo tiene que encontrar enseguida **lo básico**. Hoy la lista tiene 32 lecciones en 6 grupos, 13 de ellas en «Tipos de fotografía», y no se puede buscar.

Objetivos: encontrar una lección o un término en una o dos pulsaciones; que quien empieza vea lo básico lo primero; que un grupo no sea una pared de 13 filas.

No es objetivo: filtrar la lista por equipo (la lista completa sigue ahí, es un buscador), cambiar el texto de las lecciones, ni una chuleta aparte con cifras (Hoy ya da valores de partida en sus recetas y se repetirían).

## Qué se ve

```
Aprender
[ Buscar: ISO, contraluz, enfoque…        ]

Empieza aquí                       (sin buscar)
Lo básico, para quien empieza.
2 de 4 vistas
  La rueda de modos · El manual de verdad · Simulador de exposición
  Toca para enfocar y exponer · Luz baja y modo noche
  Lo básico de la composición

Ajustes y equipo · Para el móvil · Composición · La luz
Lugares · Personas y animales · De cerca y de noche
```

Al escribir (2 o más letras) la lista se cambia por los resultados:

```
Glosario
  ISO — La sensibilidad a la luz. ISO bajo (100) = …
Lecciones: 3
  Modos de medición        3 min
  Idea clave: …            (la idea clave de la lección, para recordar sin abrirla)
```

Sin resultados: «No hay nada sobre «xyz». Prueba con otra palabra, por ejemplo ISO, enfoque o contraluz.»

## Decisiones

- **Buscador local**, sobre título, resumen, idea clave y texto de las lecciones, y sobre los términos del glosario (por su nombre). Sin tildes ni mayúsculas. Cada palabra de la consulta tiene que **empezar** alguna palabra del texto (así «iso» no encuentra «aviso»), y todas las palabras tienen que aparecer. Orden: título, resumen, idea clave y texto, y a igualdad el de la lista. La búsqueda sobre el glosario es solo por el nombre del término (buscar «grano» da las lecciones, no media docena de definiciones).
- **El resultado enseña la idea clave** (todas las lecciones tienen una) y los términos del glosario salen primero con su definición corta.
- **«Empieza aquí»** es una lista aparte (`empieza` en `lecciones.json`), no un grupo: sus lecciones también están en su grupo de siempre, así ninguna queda sin sitio en la lista. Con un perfil de equipo respondido en Hoy, solo salen las que son «para todos» o para ese equipo (una rueda de modos no existe en un móvil); sin perfil, salen todas. Lleva un contador «N de M vistas» con el «Vista» que ya existe.
- **Grupos nuevos**: «Lo básico» y «Técnica» pasan a «Ajustes y equipo» (ordenados: modos, exposición, medición, histograma, enfoque, RAW, focales, larga exposición, filtros); «Para el móvil», «Composición» y «La luz» no cambian; «Tipos de fotografía» se parte en «Lugares» (4), «Personas y animales» (5) y «De cerca y de noche» (4). Ningún id de lección cambia, así que no se marca nada como nueva ni se pierde nada visto.
- La consulta se guarda **en memoria mientras la página esté abierta** (al volver de una lección sigue ahí) y tiene un botón «Borrar la búsqueda». No se guarda en el dispositivo.
- Intro con Enter: cierra el teclado del móvil y deja ver los resultados; no hay formulario (no recarga la página).

## Alternativas descartadas

- *Buscar por cualquier trozo de palabra*: «iso» saldría en «aviso» y «precisos». Descartado por el ruido.
- *Filtrar toda la lista por el equipo del perfil*: esconde lecciones que alguien con móvil puede querer leer. Solo «Empieza aquí» se adapta.
- *«Empieza aquí» como grupo que posee sus lecciones*: con el filtro por equipo, una lección escondida no se encontraría en la lista. Por eso es una lista aparte, que repite.
- *Una chuleta de parámetros aparte*: repetiría las recetas de Hoy. Si hace falta más adelante, se enlaza desde el buscador.

## Qué queda al criterio de quien construya

Estilos del campo y de los resultados (mismos tokens que el resto), el texto exacto de los avisos y cómo se reparte la puntuación del orden.

## Decisiones tomadas por el constructor

- `Zoom y lentes` queda en «Para el móvil» (habla de las lentes del móvil), no junto a «Distancias focales».
- «Para el móvil» se queda como grupo con sus tres lecciones; en «Empieza aquí» salen las dos primeras.
