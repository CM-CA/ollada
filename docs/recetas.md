# Recetas

> **Los textos y valores vigentes están en [`data/recetas/`](../data/recetas/)** y se explican en [`datos.md`](datos.md). Este documento recoge el razonamiento y la tabla original.

Orden fijo: modo, apertura, compensación, ISO, velocidad, enfoque, medición, truco.

**El nivel decide el modo** (13 dic 2026; sustituye a «Av/Tv para todos»): principiante, automático; medio, Av o Tv; experto, M. En automático la receta se queda en lo que sí se controla (enfoque, apoyo, varias fotos) y avisa del flash. Con M desaparece la compensación (salvo sin trípode, con ISO automático) y aparece la velocidad.
**El objetivo decide qué buscar y la apertura:** con un angular (kit o gran angular), paisaje (primer plano, horizonte en el tercio inferior); con un tele, detalles (el sol sale grande: a 200 mm, un 8 % del ancho en APS-C; a 18 mm, menos del 1 %). Con los dos tipos de objetivo, la receta pregunta cuál se lleva hoy.

## Atardecer y amanecer (cámara)
Con trípode: angular, f/11; tele, f/8. Sin trípode, f/8 en los dos (tele: velocidad mínima 1/320 s a 200 mm).

| Nivel | Con trípode | Sin trípode |
|---|---|---|
| Principiante | Automático (mejor sin flash), enfoque a medias sobre el horizonte (angular) o un detalle con contraste (tele), disparador a 2 s, varias fotos | Igual, con apoyo firme y codos pegados |
| Medio | Av, f/11 o f/8, -1 EV, ISO 100, evaluativa | Av, f/8, -1 EV, ISO automático con tope (800 angular, 1600 tele) |
| Experto | M, f/11 o f/8, ISO 100, **escalera de velocidades según el sol** (abajo) y ajuste con el histograma, puntual en el cielo junto al sol de guía; si no llega, pasa a Av con -1 EV (-2 EV con tele si el disco sale blanco) | M, f/8, velocidad mínima, ISO automático con tope y -1 EV (si la cámara lo permite en M) |

### De dónde salen los valores de partida (investigación del 13 dic 2026)
Se contrastaron en la red, sin fotos del usuario. **Son un punto de partida; manda el histograma.**
- **ISO 100 y f/11 (angular) o f/8 (tele):** coinciden con Digital Photography School (M, ISO 100, f/11, «ajusta la velocidad para conservar el detalle de las luces del cielo»), CaptureLandscapes (ISO 100, f/8–f/11) y otras guías. PetaPixel sitúa el inicio de la difracción hacia f/6,7 con píxeles de unos 3,7 µm (una APS-C de 24 Mpx tiene un tamaño de píxel parecido; es una equivalencia nuestra), pero con angular f/11 se mantiene por la profundidad de campo con un primer plano cerca; con tele y todo a distancia infinita basta f/8 (PetaPixel usa f/8 en ese caso).
- **Escalera de velocidades.** La tabla de valores de exposición (EV a ISO 100; Wikipedia, de la tabla clásica) da: justo antes de la puesta 12–14, en la puesta 12, justo después 9–11. Con f/11 eso es unos 1/125 → 1/60 → 1/30 s con el medidor promedio; las guías piden subexponer 1–2 pasos para conservar el color y las luces (ShutterCoach: de -1 a -1,5 EV con el sol aún fuerte, de -0,5 a -1 cerca del horizonte). Resultado con f/11: sol alto y fuerte 1/250 s; cerca del horizonte 1/125 s; tocándolo 1/60 s; luego un paso más lenta cada pocos minutos. Con f/8 se dobla (1/500, 1/250, 1/125). Contrastado con ShutterCoach (1/250–1/500 antes de la puesta, 1/60–1/125 cerca del horizonte) y digital-cameras-info (1/30–1/125 a f/8–f/11). En el amanecer la escalera va al revés.
- **Después de la puesta** la luz cae de golpe (EV 9–11) y las exposiciones pasan a segundos. Hasta el 18 dic 2026 la receta no daba cifras para esa fase, porque los ejemplos variaban mucho (de 1–3 s a 8 s con f/8 diez minutos después). **Desde la tanda 8** las da el experto con trípode, de dos fuentes que coinciden a **f/8 e ISO 100**: Digital Photography School («Twilight Photography Tips»: ASA 100; unos diez minutos después, de 1 a 3 s; hacia los 18–20 minutos, de 15 a 30 s) y Contrastly («How To Capture Stunning Twilight Sky Scenes»: las mismas cifras a f/8, con ISO 100). Ken Rockwell da el mismo orden (LV 7 unos diez minutos después de la puesta: ½ s a f/8). Al amanecer, lo mismo al revés (Digital Photography School, «Shooting in the Twilight Zone», y EarthSky). El angular **abre de f/11 a f/8** para esa fase: a f/11 habría que doblar los tiempos y a los veinte minutos se pasaría de 30 s, el máximo de muchas cámaras sin B; tras la puesta ya no hay estrella del sol. El ritmo de un paso cada unos 3 minutos que miden los astrónomos para el brillo del cielo (Isaac Newton Group, 2,9 min; Tyson y Gal, 1993, 3,3 min) encaja entre los diez y los veinte minutos, pero no justo tras la puesta, así que la receta da los dos momentos y no un ritmo. **Manda el histograma.**
- **Tele y disco del sol grande.** La exposición no depende de la distancia focal: con el mismo ajuste el disco se quema igual a 18 mm que a 200 mm, pero con tele se nota mucho más. Por eso con tele se añade «un paso más rápida» y hasta -2 EV si el disco sale blanco (de -2/3 a -2 EV según DIY Photography; Digital Photography School, unos 2 pasos; Nat Hab: subexponer más cuanto más zoom).
- **Puntual y -1 EV no se suman.** DIY Photography los presenta como alternativas (puntual unos 30° al lado del sol, o compensación negativa de -2/3 a -2 EV). La receta usa evaluativa con -1 EV (medio) o puntual y velocidad (experto), no las dos a la vez.
- **Velocidad mínima a pulso:** la inversa de la focal (Lensrentals), multiplicada por el recorte de la cámara: 1/(focal × 1,6) en Canon APS-C; a 200 mm, 1/320 s. Con trípode, estabilizador apagado y disparador a 2 s (Fstoppers).
- **M frente a Av:** las guías están divididas. Digital Photography School, Expert Photography y Columbia aconsejan M; la guía de Nikon dice «con el sol en el cielo, prioridad de apertura; con el sol ya puesto, manual». Por eso el experto lleva la línea «Si no llegas».

**Lo que sigue sin validar:** la tabla de EV da valores promedio y las guías son blogs con ejemplos sueltos; con las fotos del usuario (EXIF) se podría afinar, pero no hace falta para que la receta sirva.

Sin trípode: si la velocidad baja de 1/(focal × 1,6) en APS-C, avisar de subir ISO o abrir diafragma.

- Verde: receta base; llegar 30 min antes y quedarse 20 después.
- Ámbar: ir igualmente; plan B (siluetas, nubes, hora azul).
- Rojo: plan B (detalles, reflejos, B/N); mostrar ajustes si el usuario quiere ir igual.

## Atardecer (móvil)
Tocar el cielo junto al sol, bajar brillo, no usar zoom digital, apoyar el móvil con temporizador de 2 s.

## Luna
- Con tele y trípode: f/8, ISO 100, 1/250-1/500, enfoque manual con zoom en pantalla. Es la excepción a «principiante, automático»: en automático la luna sale como una mancha blanca, así que el principiante y el medio usan Av con -2 EV y solo el experto, M.
- Con 18-55: la luna será un punto; mejor incluirla en un paisaje.
- Sin trípode: apoyo y velocidad mínima.
- Móvil: tocar sobre la luna y bajar brillo; sin tele no se verá grande.

## Avisos fijos
- Nunca mirar al sol por el visor, menos con tele.
- Salir con luz, llevar linterna, avisar a alguien si el mirador es solitario.
- RAW/JPEG: si no editas, JPEG; si quieres aprender, RAW.

## Niveles
El usuario los ve como Principiante, Medio y Experto (en los datos, `empiezo`, `defiendo` y `controlo`: los identificadores no cambian para no perder los perfiles guardados). La receta dice para cuál está explicada y solo se muestra si el equipo está configurado.
- Principiante (`empiezo`): modo automático y acciones sencillas ("Gira la rueda al automático, pulsa a medias sobre el horizonte").
- Medio (`defiendo`): modo Av o Tv, con apertura e ISO y una frase de explicación.
- Experto (`controlo`): modo M, solo los ajustes: "M, f/11, ISO 100, 1/125 s de partida".
