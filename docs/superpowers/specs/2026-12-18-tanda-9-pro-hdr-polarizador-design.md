# Lo opcional tras la 1.7.0 · tanda 9: «El modo Pro del móvil», «Horquillado y HDR» y «El polarizador» (diseño corto)

Fecha: 2026-12-18. El autor aprobó la versión 2 de la propuesta con «me gusta. continua».

## Por qué

Es la segunda de las tres tandas de lo opcional (ver el diseño de la tanda 8). Son tres lecciones nuevas para el nivel Experto.

La primera propuesta llevaba guiones y tres dibujos. El autor respondió «Creo que se puede mejorar todo». La versión 2 trae el texto completo de cada lección, como se lee en la app, y cuatro dibujos.

Lo que se mejoró:
- el porqué de cada técnica;
- cómo saber si hace falta;
- trucos prácticos;
- el dibujo del modo Pro, que ya no repite la calle de `nocturna`;
- un dibujo nuevo con dónde ponerse respecto al sol.

## Qué se construye

### Las tres lecciones (texto aprobado, en español; el inglés, traducido igual)

| Lección | id | Para | Dibujos | Va detrás de |
|---|---|---|---|---|
| El modo Pro del móvil | `modo-pro-del-movil` | móvil | `modopro` | El modo manual |
| Horquillado y HDR | `horquillado-y-hdr` | todos | `hdr` | RAW y color |
| El polarizador | `polarizador` | todos | `polarizador`, `angulosol` | Horquillado y HDR |

- Las tres son de nivel `controlo` y van antes de «Noche y larga exposición».
- El orden de Experto queda así: El modo manual, El modo Pro del móvil, RAW y color, Horquillado y HDR, El polarizador, Noche, Estrellas, El encuadre, Composición avanzada, La luz como herramienta, Tu mirada.
- Experto pasa de 8 a 11 lecciones:
  - con cámara, 10 (sin «El modo Pro del móvil»);
  - con móvil, 10 (sin «El modo manual»);
  - sin saber el equipo, 11.
- En total, 28 lecciones.
- Cada una sigue la plantilla:
  - el dibujo principal;
  - una idea clave antes del primer apartado;
  - apartados en el orden de siempre;
  - un solo «Pruébalo hoy», al final.
- Los dibujos van sin pie. Como mucho, tres citas a otras lecciones.
- La revisión de las tres es `2026-12-18`. Al ser nuevas, salen como «Nueva».
- Términos del glosario que se enlazan (todos existen ya): `velocidad`, `iso`, `balance-de-blancos`, `compensacion`, `raw`, `filtro-nd`, `histograma`, `modo-av`, `disparador` y `filtro-uv`.
- **Marcas.** «El modo Pro del móvil» nombra el iPhone y las Live Photos, porque muchos iPhone no traen modo Pro y para ellos ese es el camino. Las otras dos no nombran marcas.

### Los cuatro dibujos

| Dibujo | Qué enseña | Colores |
|---|---|---|
| `modopro` | La pantalla del modo Pro: una carretera de noche con estelas; la barra con 1 tiempo (4 s, el elegido, con su regla), 2 ISO 50, 3 MF y 4 4300 K; la apertura f/1,8 con un candado; debajo, qué decide cada mando y «Apertura fija» | pantalla fija (foto); móvil y leyenda, del tema |
| `hdr` | La habitación con ventana a −2 («Se ve fuera»), 0 («Normal») y +2 («Se ve dentro»); una llave que las une y la foto unida, «Unidas: HDR» | escenas fijas; marcos y textos, del tema |
| `polarizador` | El mismo lago: sin filtro, el agua refleja un cielo pálido; polarizado, se ve el fondo y el cielo es más azul; entre los dos, el filtro con una flecha que gira | escenas fijas; marcos, filtro y textos, del tema |
| `angulosol` | Tres esquemas desde arriba, con el sol a la izquierda: hacia el sol, «Casi nada»; a un lado, a 90°, «Máximo»; de espaldas, «Casi nada» | esquema con los colores del tema; el sol y el azul, fijos |

- `modopro`, `hdr` y `polarizador` son fotos para la prueba de los dibujos: entran en su lista `FOTOS`. `angulosol` no, porque es un esquema.
- Hay 43 dibujos.
- Los textos de los dibujos están en `data/{es,en}/dibujos.json`, y se comprobaron en claro y en oscuro.

## Enfoques que se pesaron

- **Lecciones nuevas en Experto** (elegido, aprobado en el plan de tres tandas): cada técnica tiene su casa.
- **Meterlas en lecciones que ya existen**, el HDR en «RAW y color», el polarizador en «Objetivos» y el modo Pro en «El móvil»: descartado. Es justo lo que hacía que el texto se leyera «como espagueti» y alargaría lecciones que ya están en su tope.
- **Fotos del autor en lugar de dibujos**: no hay material. En la carpeta copiada no hay fotos de móvil, ni series horquilladas, ni la misma foto con y sin polarizador. Se le preguntó si las tiene en otro sitio; si aparecen, se cambian después.

## Fuentes

Cada dato tiene al menos dos fuentes; lo que tenía una sola se ha quitado. Se apuntan en `docs/superpowers/specs/2026-11-22-aprender-fuentes.md`, una sección por lección, como las demás.

Un dato cambió al investigar: el iPhone 18 Pro ya trae en su app Cámara el tiempo, la apertura y el balance de blancos, pero no el ISO. Por eso la lección dice «muchos iPhone no traen modo Pro».

## Lo que se deja al que construye

- La traducción al inglés: el mismo contenido y los mismos minutos que en español, porque la paridad lo exige.
- Los nombres de las pruebas nuevas y su forma, con el estilo de las de las tandas 5 y 7.
