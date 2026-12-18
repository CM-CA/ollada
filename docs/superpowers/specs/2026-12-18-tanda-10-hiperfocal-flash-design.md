# Lo opcional tras la 1.7.0 · tanda 10: «Hiperfocal y apilado de enfoque» y «Flash fuera de la cámara» (diseño corto)

Fecha: 2026-12-18. El autor aprobó la propuesta con «Me gusta asi».

## Por qué

Es la última de las tres tandas de lo opcional (ver el diseño de la tanda 8). Son dos lecciones nuevas, solo de cámara, para el nivel Experto.

La propuesta se hizo ya como la versión 2 de la tanda 9: el texto completo de cada lección, como se lee en la app, y cuatro dibujos, en claro y en oscuro.

Cada lección explica el porqué:
- por qué enfocar al infinito desperdicia zona nítida;
- por qué el flash de la cámara aplana;
- por qué el tiempo no cambia la luz del flash.

Y trae trucos prácticos:
- el doble de la distancia, sin calculadora;
- enfocar algo más allá si se va a ampliar la foto;
- el flash de la cámara como disparador;
- un cartón blanco para la sombra;
- oscurecer el cielo de día;
- el modo S2 cuando el flash salta antes de tiempo.

## Qué se construye

### Las dos lecciones (texto aprobado, en español; el inglés, traducido igual)

| Lección | id | Para | Dibujos | Va detrás de |
|---|---|---|---|---|
| Hiperfocal y apilado de enfoque | `hiperfocal-y-apilado` | cámara | `hiperfocal`, `apilado` | Estrellas |
| Flash fuera de la cámara | `flash-fuera-de-la-camara` | cámara | `flashfuera`, `dosmandos` | Hiperfocal y apilado de enfoque |

- Las dos son de nivel `controlo` y van antes de «El encuadre».
- El orden de Experto queda así: El modo manual, El modo Pro del móvil, RAW y color, Horquillado y HDR, El polarizador, Noche, Estrellas, Hiperfocal y apilado de enfoque, Flash fuera de la cámara, El encuadre, Composición avanzada, La luz como herramienta, Tu mirada.
- Experto pasa de 11 a 13 lecciones:
  - con cámara, 12 (sin «El modo Pro del móvil»);
  - con móvil, 10, como ahora, porque estas dos se ocultan, igual que «El modo manual»;
  - sin saber el equipo, 13.
- En total, 30 lecciones.
- Cada una sigue la plantilla:
  - el dibujo principal;
  - una idea clave antes del primer apartado;
  - apartados en el orden de siempre, con «Con el móvil» al final, como en «El modo manual»;
  - un solo «Pruébalo hoy», al final.
- Los dibujos van sin pie.
- Citas a otras lecciones:
  - la de la hiperfocal, ninguna;
  - la del flash, dos: «La luz: dura, suave, dorada y azul» y «Luz difícil: contraluz, siluetas y flash».
- La revisión de las dos es `2026-12-18`. Al ser nuevas, salen como «Nueva».
- Minutos: 5 la de la hiperfocal y 6 la del flash.
- Términos del glosario que se enlazan (todos existen ya): `apertura`, `modo-av`, `enfoque-manual`, `macro`, `disparador`, `modo-m`, `velocidad` e `iso`.
- **Marcas:** ninguna de las dos nombra marcas.

### Los cuatro dibujos

| Dibujo | Qué enseña | Colores |
|---|---|---|
| `hiperfocal` | El mismo paisaje de lado, dos veces: la cámara, una flor a algo más de 1 m, un árbol y los montes, con la escala 1 m, 2 m y ∞ (dibujado: la letra no lo tiene). 1, enfocado al infinito: la zona nítida empieza en 2 m y la flor sale borrosa. 2, enfocado a la hiperfocal: empieza en 1 m y todo sale nítido | esquema con los colores del tema |
| `apilado` | Tres fotos del mismo paisaje enfocadas cerca (la flor), en medio (el árbol) y lejos (los montes), con lo demás borroso; una llave que las une y la foto unida, nítida de la flor a los montes | escenas fijas; marcos, llave y textos, del tema |
| `flashfuera` | La misma manzana: con el flash en la cámara, plana y con la sombra escondida; con el flash fuera, a 45° y algo más alto, con brillo a un lado, sombra al otro y su sombra en la mesa y la pared. Un círculo con un rayo dice de dónde viene la luz | escenas fijas; marcos, círculos y textos, del tema; el rayo de luz, con la tinta fija, porque va sobre la pared clara |
| `dosmandos` | Una persona al atardecer: arriba, solo cambia el tiempo, de 1/50 s a 1/200 s, y el cielo se oscurece; abajo, solo cambia la potencia, de 1/16 a 1/4, y la persona se aclara | escenas fijas; marcos, flechas y textos, del tema |

- `apilado`, `flashfuera` y `dosmandos` son fotos para la prueba de los dibujos: entran en su lista `FOTOS`. `hiperfocal` no, porque es un esquema.
- Hay 47 dibujos.
- Los textos de los dibujos están en `data/{es,en}/dibujos.json`, y se comprobaron en claro y en oscuro, en español y en inglés.

## Enfoques que se pesaron

- **Lecciones nuevas en Experto** (elegido, aprobado en el plan de tres tandas): cada técnica tiene su casa.
- **Meterlas en lecciones que ya existen**, la hiperfocal en «Paisaje y viajes» y el flash en «Luz difícil»: descartado, por lo mismo que en la tanda 9. Esas lecciones son de otros niveles y ya están en su tope.
- **Fotos del autor en lugar de dibujos**: no hay material.
  - En la carpeta copiada, de las fotos que guardan ese dato, el flash no saltó en ninguna.
  - Las de angular con f/8 o más son de islas al atardecer, que ya salen en «El encuadre» y «Tu mirada», de luces de Navidad o de plantas de cerca con el fondo borroso.
  - Si un día hace los «Pruébalo hoy», se pueden añadir.

## Fuentes

Cada dato tiene al menos dos fuentes; lo que tenía una sola se ha quitado. Se apuntan en `docs/superpowers/specs/2026-11-22-aprender-fuentes.md`, una sección por lección, como las demás.

## Lo que se deja al que construye

- La traducción al inglés: el mismo contenido y los mismos minutos que en español, porque la paridad lo exige.
- Los nombres de las pruebas nuevas y su forma, con el estilo de las de la tanda 9.
