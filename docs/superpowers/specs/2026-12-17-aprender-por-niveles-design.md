# Aprender por niveles (tanda 6 de la ruta)

Diseño del 2026-12-17. El autor lo aprobó con las capturas de un prototipo («Sí, constrúyelo») y con dos respuestas:

- «Siguiente» sustituye al párrafo «Para seguir».
- Las lecciones que no son para su equipo se ocultan.

## Qué y para qué

La ruta de principiante a PRO, aprobada el mismo día, ordena las 25 lecciones en tres niveles: los del perfil. Aprender deja de agruparlas por temas y las enseña como una ruta:

- cada lección sale una vez, en su nivel y en orden;
- al final de cada lección hay un «Siguiente»;
- las vistas se cuentan por nivel;
- se empieza en el nivel del perfil, sin ocultar los demás;
- el buscador sigue, para consultar por tema.

## Objetivos

- Aprender muestra el buscador y, debajo, los tres niveles en orden:
  - el nivel de la persona sale abierto y marcado como «Tu nivel»;
  - los otros salen plegados, con su contador («2 de 11 vistas») y una barra, y se abren al tocarlos.
- Al final de cada lección, «Siguiente» lleva a la siguiente de la ruta. Al terminar la última lección, un texto avisa de que la ruta se ha acabado.

**No entra en esta tanda:**
- cambiar el texto de las lecciones (solo se quita «Para seguir»);
- tocar las recetas o Hoy;
- recordar qué niveles se abrieron.

**Lo que no puede pasar:**
- que un nivel quede escondido: todos se pueden abrir;
- que las lecciones salgan como «Actualizada» por haber quitado «Para seguir». Por eso la revisión no cambia.

## Decisiones

### Datos y validación

**Datos.** En `lecciones.json`, `niveles` sustituye a `grupos` y a `empieza`.
- Son tres niveles, con los ids de la pregunta «nivel» del perfil (`empiezo`, `defiendo`, `controlo`) y en ese orden.
- Cada nivel lleva su `titulo`, igual que la opción del perfil («Principiante», «Medio», «Experto»), su `subtitulo` y sus `lecciones`, en el orden de la ruta.
- Hay etiquetas nuevas:
  - `nivel`: «Nivel {n}»;
  - `tuNivel`;
  - `siguiente`;
  - `siguienteNivel`: «Siguiente nivel: {nivel}»;
  - `finRuta`.

**Validación.**
- Cada lección está en un solo nivel.
- Su `nivel`, ahora obligatorio, es el del nivel en el que está.
- El «Pruébalo hoy» es el último bloque.

### Comportamiento

**Equipo.** Si la persona respondió en Hoy que usa móvil o cámara, solo salen las lecciones para todos o para ese equipo. Vale para la lista, el contador y «Siguiente». Si no lo respondió, salen todas. El buscador las encuentra todas.

**Nivel de inicio.** Es el del perfil si se respondió y, si no, Principiante.

**«Siguiente».**
- Lleva a la siguiente lección de la ruta que sirve para el equipo de la persona.
- Si esa lección es de otro nivel, el rótulo dice «Siguiente nivel: Medio».
- En la última lección sale «Has llegado al final de la ruta…».
- Desde una lección que no es para su equipo (abierta con el buscador), lleva a la siguiente que sí lo es.

**Lo que se quita.**
- «Empieza aquí» y los grupos por temas.
- El párrafo «Para seguir» (en inglés, «Related») de las 24 lecciones que lo llevan, sin cambiar su revisión.

### Pantalla

**Cada nivel** es un `details`, abierto si es el de la persona. Muestra:
- «Nivel N» y el título;
- «Tu nivel», si es el suyo;
- el subtítulo;
- «x de y vistas», con una barra.

Dentro van las filas de lección de siempre, con «Nueva», «Actualizada» o «Vista».

**«Siguiente»** es una tarjeta con la flecha dibujada en CSS, porque Figtree no tiene «→».

## Formas de hacerlo

1. **Los niveles en los datos (elegida).** `niveles` lleva las listas explícitas y la validación las compara con el `nivel` de cada lección. El orden de la ruta se cambia en un solo sitio.
2. **Calcular los niveles** con el `nivel` de cada lección y un orden aparte. Son dos sitios que pueden dejar de coincidir.
3. **Dejar los grupos y añadir los niveles.** Habría dos listas que mantener y una pantalla con dos órdenes distintos, que es justo lo que la ruta quiere quitar.
