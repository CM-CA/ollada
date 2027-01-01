# Auditoría 2.2.0: rendimiento, datos y compatibilidad

Fecha: 2027-01-01. Compilación local de la propuesta de lanzamiento #112. Código funcional idéntico a la beta publicada. Pruebas sobre un perfil de navegador artificial, sin datos reales y sin servicios externos reales.

## Rendimiento del diario

Chromium headless, viewport 360 × 800, CPU emulada a 4× de ralentización para la navegación. No es un dispositivo móvil real. Los tiempos son de dos ensayos puntuales, no un percentil; incluyen la espera hasta la ficha y primera miniatura visibles. El recuento de heap JS excluye memoria nativa de imágenes, Blob, GPU y disco.

| Salidas con foto | Apertura (ms, ambos ensayos) | Heap JS (MiB, ambos) | Nodos DOM | Miniaturas decodificadas al abrir |
| ---: | ---: | ---: | ---: | ---: |
| 100 | 802–990 | 8,6–9,4 | 707 | 8 |
| 500 | 1604–1727 | 14,6–16,2 | 3120 | 8 |
| 1000 | 2345–3275 | 23,5–26,5 | 6127 | 8 |

Fotos JPEG artificiales de 192 331 bytes, miniaturas de 12 696 bytes; se reutilizó el mismo contenido de prueba en cada salida. La selección de la última ficha y la apertura de la foto funcionan en las tres escalas. La carga de todas las fichas y la creación de todos los nodos siguen creciendo linealmente pese a que las miniaturas se decodifican bajo demanda. Planificar tardó 0,74–0,83 s con 100 y 0,98–1,94 s con 1000, incluyendo carga completa y previsión simulada; no aísla el tiempo de consulta IndexedDB.

## Integridad y copias

- Exportación de 1000 salidas: 192 672 687 bytes (192,7 MB decimales). Índice, suma de los bytes y tamaño del fichero coinciden. Dos exportaciones: 652 y 846 ms.
- Restauración en otro contexto vacío: 1000 fichas, 1000 fotos y 100 favoritas. Notas, coordenadas y miniaturas comprobadas en todas las fichas; no se compararon hashes individuales de todas las fotos. Segunda restauración no duplica.
- Validación previa a la confirmación: 28,8 s; escritura y aparición de las fichas: 1,62 s. La revisión de 1000 miniaturas en serie es perceptible.
- Inyección de aborto en la transacción de escritura: el editor se mantiene abierto, avisa, conserva la ficha guardada y no deja foto huérfana. Al retirar el fallo se guarda correctamente.
- Ensayo adicional con JPEG de 956 846 bytes y miniaturas de 60 848 bytes: 500 entradas cargaron, la transacción para llegar a 1000 se rechazó con QuotaExceededError del navegador de pruebas. Es un límite de ese entorno, no un límite universal de Ollada. El intento de forzar cuota mediante CDP no reprodujo el error en la interfaz; no se puede certificar la experiencia de un dispositivo físico al agotar espacio.

## Hallazgos y prioridades

| Prioridad | Hallazgo | Próxima acción verificable |
| --- | --- | --- |
| Alta | El listado respeta la decodificación diferida, pero crea todos los nodos y lee todas las fichas con miniaturas. | Paginar o virtualizar por fecha, conservar foco y búsqueda; comparar exactamente la misma carga y evitar perder acceso a salidas. |
| Alta | La validación de una copia de 1000 entradas tarda casi medio minuto. | Mostrar progreso real y opción de cancelar antes de la escritura; mantener confirmación y atomicidad. |
| Alta | No hay un indicador preventivo de almacenamiento disponible; un navegador puede rechazar escrituras voluminosas. | Estimación voluntaria/cautelosa de uso y aviso de copia antes de alcanzar cuota, recuperación con prueba de fallo y validación física. No interpretar la cuota como espacio libre real del teléfono. |
| Media | La consulta de coincidencias del plan recorre todo el diario mediante cursor. | Medir de forma aislada y estudiar índice de la identidad del plan conservando las reglas de duplicados y los registros antiguos. No introducir una migración sin pruebas. |
| Media | Compatibilidad más allá de Chromium pendiente. | Repetir en Android/Chrome e iOS/Safari físicos, con poco espacio, suspensión y permisos revocados. |

## Reproducción

```sh
npm ci
npx playwright install chromium
npm run build
node test/auditoria/rendimiento-diario.cjs
node test/auditoria/escritura-fallida.cjs
```

El ensayo de rendimiento puede consumir varios cientos de MB temporales; los contextos se cierran tras la prueba. Para guardar un JSON de resultados, establecer OLLADA_AUDIT_OUTPUT a una ruta local. No se debe ejecutar sobre el diario real ni contra la web publicada. La prueba de tiempos es informativa y no tiene umbrales de CI dependientes del hardware.

No modifica código de producción. Los hallazgos quedan para propuestas de mejora separadas.

## Regresión de compatibilidad y servicios

Los diez guiones compilados siguientes pasaron en Chromium: accesibilidad, lector-y-teclado, maquetacion, luna-icono-mapa, ubicacion-mapa, copia-ajustes, diario-pestanas, prevision-guardada, sin-prevision y seguridad. Cubren varios tamaños de pantalla, teclado, recuperación de previsión y caché, orientación lunar, ubicación simulada y conflicto entre pestañas. No se ha comprobado el sensor físico, los servicios externos reales ni VoiceOver/TalkBack reales. Los errores esperados de red en las pruebas sin conexión no representan fallos propios de JS.

## Medición aislada de la consulta del plan

Se instrumentó openCursor de la base del diario desde el navegador, sin modificar la aplicación. Con fichas artificiales sin foto y CPU a 4× de ralentización, la búsqueda recorrió todas las fichas: 100 en 56 ms, 500 en 135 ms, 1000 en 302 ms y 5000 en 705 ms. Una única medición por escala, no un percentil. Confirma la oportunidad de optimizar el índice, pero no justifica asumir que esa consulta es el único cuello de botella de Planificar.

Reproducir: `node test/auditoria/consulta-plan.cjs` tras compilar.
