# 2.2.2 — Auditoría de almacenamiento, fotografías y cachés

Propuesta posterior a la integración de 2.2.1 (#114).

## Inventario y prioridades

| Almacenamiento | Comportamiento revisado | Decisión |
|---|---|---|
| IndexedDB `ollada-diario` (salidas y fotos) | Ficha y foto se escriben/borran en la misma transacción; las copias son atómicas dentro de IndexedDB. La lista aún recupera todos los metadatos/miniaturas. | Mantener esquema y datos, sin migración ni borrado automático. Reservar la paginación en almacenamiento para una tarea independiente. |
| IndexedDB `ollada-borradores` | Guarda las imágenes reducidas aparte; descartar es explícito. | No eliminar borradores por antigüedad ni intentar deduplicar fotos que podrían necesitarse para recuperar una edición. |
| Imágenes | Fotos reducidas a 1440 px, miniaturas a 360 px; el original se usa para leer EXIF. La decodificación de miniaturas cercanas podía solaparse al desplazar rápidamente la lista. | Acotar la decodificación a dos trabajos, retirar pendientes que dejan de verse y liberar lienzos. No cambiar calidad ni tamaño de las imágenes guardadas. |
| Cache Storage | Se guardan los archivos de la compilación para uso offline. Si hay pestañas antiguas, se conservan sus archivos; la limpieza se hacía al navegar. | Solicitar limpieza al volver a la app, en la comprobación horaria y al registrar el worker. Solo borrar cachés expresamente retenidas y cuando ya no existan los clientes antiguos. |
| localStorage | Preferencias, favoritos, equipo y una última previsión (se considera válida durante 48 h y cerca del lugar). | No borrar preferencias ni previsiones útiles para ahorrar unos pocos KB. No usar `clear()` del origen compartido. |

La compilación de 2.2.1 contiene 58 archivos precacheados, 2.095.378 bytes de contenido sin contar el propio SW; 2.2.2 contiene los mismos 58 archivos y 2.095.906 bytes. Una caché antigua completa representa aproximadamente 2 MiB de contenido lógico, no una medición de ocupación física (el navegador puede usar compresión/deduplicación). No se reduce el contenido offline.

## Cambios

- Cola de decodificación de miniaturas con dos trabajos en curso como máximo, sin iniciar los pendientes que se abandonan al cambiar de página o desplazarse. Un fallo no bloquea la cola. Las decodificaciones ya iniciadas terminan y cierran el bitmap, pero no dibujan si la tarjeta desapareció.
- Lienzos de miniaturas vacíos hasta que se decodifican. Se liberan al ocultarse o desmontarse. Los lienzos temporales usados para reducir fotos se liberan explícitamente tras codificar o fallar.
- El worker activo recibe la solicitud de limpieza de clientes de su propio ámbito, y no borra el cache actual ni los creados después del conjunto retenido. Se evita recargar a quien está trabajando.
- Sin cambios en IndexedDB, formato .ollada, calidad JPEG, dependencias, ni tratamiento de los datos personales.

## Evidencia

Chromium headless, 360×800, 100 fotos sintéticas y saltos por las filas 25/75/10/90/última. Se instrumentó `createImageBitmap` con retraso de 35 ms para hacer visible la concurrencia.

| Indicador | 2.2.1 | 2.2.2 |
|---|---:|---:|
| Máximo observado de decodificaciones de miniaturas en curso | 32 | 2 |
| Miniaturas que comenzaron a decodificarse al aparecer la primera | 8 | 4 |
| Más de 75 lienzos lejanos con ancho y alto cero | No | Sí |

La primera medida es el pico de una prueba de estrés controlada, no una reducción cuantificada de RAM ni un resultado de un teléfono real. El límite de 2 afecta a miniaturas, no a la foto de detalle ni al proceso de importación.

Reproducción: compilar ambos árboles y utilizar `test/e2e/compilada/diario-miniaturas.e2e.cjs` en la versión candidata. La misma prueba apuntando al servidor de 2.2.1 mediante `E2E_BASE_URL` es un control negativo: falla deliberadamente las nuevas aserciones de cero lienzos y concurrencia máxima, pero sigue comprobando acceso a fotos y favoritos.

La prueba `actualizacion-pestanas.e2e.cjs` simula tres pestañas, un módulo diferido antiguo, una edición sin guardar y trabajo sin conexión. Tras cerrar o actualizar las pestañas antiguas se recupera espacio al volver a la app, sin recarga. Verifica también que una caché ajena y otra creada posteriormente permanecen; esta última es una simulación del nombre de una futura instalación.

Pruebas locales correctas: lógica y validación de datos, compilación, diario, paginación, miniaturas, fotografías, restauración de 201 fotos, instalación, actualización entre pestañas, lecciones sin aviso de actualización, worker de otro ámbito y borrador móvil. Pendiente CI completa y medición en dispositivos físicos. El navegador puede purgar almacenamiento local bajo presión o si el usuario borra los datos; la copia externa sigue siendo imprescindible.
