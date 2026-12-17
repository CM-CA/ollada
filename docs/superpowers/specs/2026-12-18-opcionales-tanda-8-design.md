# Lo opcional tras la 1.7.0 · tanda 8: la receta en manual, las cifras después de la puesta y las fotos verticales en el PC (diseño corto)

Fecha: 2026-12-18. El autor aprobó el plan de tres tandas con «Empieza».

## Por qué

Tras publicar la 1.7.0 y probarla en el móvil («está ok»), el autor pidió hacer lo opcional que quedaba. Descartó una parte: poner el nombre del modo automático de cada marca, porque «cada usuario reconoce ese modo aunque sea novato». Queda esto:

- **Tanda 8**: este documento.
- **Tanda 9**: «Modo Pro del móvil», «Horquillado y HDR» y «Polarizador».
- **Tanda 10**: «Hiperfocal y apilado de enfoque» y «Flash fuera de la cámara».

Las cinco lecciones nuevas van en el nivel Experto, delante de las cuatro de la mirada, para que «Tu mirada» siga cerrando la ruta. «Modo Pro del móvil» es solo para móvil y va al lado de «El modo manual», que es solo para cámara. Las dos de la tanda 10 son solo para cámara. Con ellas, el nivel Experto tiene 13 lecciones: 10 con móvil y 12 con cámara. Antes de construir cada tanda se enseñan los guiones y los dibujos.

## Qué cambia en la tanda 8

### 1. La receta en manual enlaza con «El modo manual»

Hoy «Aprende por qué estos ajustes» va por variante, es decir, por equipo. Desde ahora:

- En **nivel experto**, las recetas de atardecer y amanecer con cámara (las cuatro variantes de cada una, todas en M) enlazan con **«El modo manual»** (`el-manual-de-verdad`).
- En principiante y medio siguen enlazando con «Atardecer y amanecer».
- El móvil sigue enlazando con «El móvil».
- La luna sigue enlazando con «La luna» en todos los niveles, porque esa lección ya explica sus ajustes en manual.

**Datos.** La variante admite un campo opcional, `leccionPorNivel`, con la forma `{ "<nivel>": "<id de lección>" }`. `construir` usa la lección de `leccionPorNivel` si hay una para el nivel del perfil y, si no, `leccion`.

La validación comprueba tres cosas:
- que los niveles existan en el perfil;
- que las lecciones existan;
- que cada lección sirva para el equipo de la variante. «El modo manual» es solo para cámara, así que no vale en una variante de móvil.

El campo es igual en los dos idiomas.

### 2. Cifras después de la puesta y antes de la salida

En las recetas de experto con trípode (angular y tele), la escalera de velocidades llegaba hasta que el sol tocaba el horizonte. Después solo decía «un paso más lenta cada pocos minutos», porque las guías no coincidían (ver `docs/recetas.md`).

Ahora hay dos fuentes con las mismas cifras, a **f/8 e ISO 100**:
- **Digital Photography School**, «Twilight Photography Tips»: ASA 100 y f/8; unos diez minutos después de la puesta, de 1 a 3 s; hacia los 18 a 20 minutos, de 15 a 30 s.
- **Contrastly**, «How To Capture Stunning Twilight Sky Scenes»: f/8; diez minutos después, de 1 a 3 s; hacia los 20 minutos, de 15 a 30 s; ISO 100 para el crepúsculo.

Ken Rockwell da el mismo orden de magnitud: LV 7 unos diez minutos después de la puesta, que es ½ s a f/8. Que al amanecer pasa lo mismo, pero al revés, lo dicen Digital Photography School («Shooting in the Twilight Zone») y EarthSky.

La receta dice lo siguiente:
- **Atardecer:** «Después de la puesta, abre a f/8: unos diez minutos después, de 1 a 3 s; a los veinte, de 15 a 30 s». Va en el mismo paso de la velocidad y el histograma sigue mandando.
- **Amanecer:** lo mismo al revés. Veinte minutos antes de la salida, de 15 a 30 s; diez minutos antes, de 1 a 3 s.

El angular abre de f/11 a f/8 porque con f/11 habría que doblar los tiempos: a los veinte minutos se pasaría de 30 s, el máximo de muchas cámaras sin el modo B. Tras la puesta ya no hay estrella del sol que justifique f/11. El tele ya va a f/8.

### 3. Las fotos verticales en el PC

En una ventana de PC, las fotos verticales, como la flor y la gaviota, medían más que la pantalla. Ahora ninguna foto pasa del 80 % del alto de la ventana. La etiqueta `<img>` lleva `max-width: min(100%, 80vh × ancho / alto)` y conserva su ancho y alto, así que la página no salta al cargar.

En el móvil no cambia nada: a 390 px de ancho, la vertical mide unos 440 px de alto, menos del 80 % de la pantalla.

## Opciones que se valoraron

- **Enlace.**
  - Elegida: `leccionPorNivel` en los datos. Es general y no deja reglas ocultas.
  - Una regla escrita en el código («si es experto y la lección es la del atardecer…»): el porqué quedaría escondido.
  - Variantes separadas por nivel: duplicarían los pasos.
- **Cifras.**
  - Elegida: dos momentos con cifras, a f/8, con dos fuentes que coinciden.
  - Un ritmo de un paso cada unos 3 minutos, como miden los astrónomos para el brillo del cielo (Isaac Newton Group, unos 2,9 min; Tyson y Gal, 1993, unos 3,3 min): encaja entre los diez y los veinte minutos, pero no justo después de la puesta. Queda en la documentación, no en la receta.
  - Seguir sin cifras: era lo que había.
- **Fotos.**
  - Elegida: limitar el ancho según la proporción. No hay salto al cargar.
  - `max-height` con `width: auto`: el hueco no se reserva antes de que la foto cargue.
  - Una regla solo para pantallas anchas: el límite por proporción ya no hace nada en el móvil.

## Pruebas

- **Vitest:**
  - `construir` da «El modo manual» en experto con cámara (atardecer y amanecer);
  - «Atardecer y amanecer» en principiante y medio;
  - «La luna» y «El móvil» donde tocan;
  - la validación rechaza un nivel que no existe, una lección que no existe y una lección que no es para el equipo de la variante;
  - las recetas de experto con trípode dan las cifras después de la puesta y antes de la salida, en los dos idiomas.
- **Navegador:**
  - en una ventana de 1366 × 768, cada foto mide como mucho el 80 % del alto, conserva su proporción y queda centrada;
  - en el móvil, las medidas no cambian;
  - la receta de experto con cámara enlaza con «El modo manual».

## Lo que queda fuera

El nombre del modo automático de cada marca, descartado por el autor.
