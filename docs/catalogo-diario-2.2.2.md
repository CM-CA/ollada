# Diario 2.2.2 — lectura acotada y catálogo ligero

Segunda propuesta acumulada de 2.2.2, sobre #115. La base instalada sigue siendo v1.

## Decisión de compatibilidad

IndexedDB no permite añadir índices a una base existente sin incrementar su versión. Las versiones anteriores de Ollada llaman a `indexedDB.open("ollada-diario", 1)`: después de migrar, ese código recibiría `VersionError`, incluso si una persona estuviese editando una salida en una pestaña antigua. Por eso esta propuesta **no cambia el esquema**. Prepara el acceso sin fijar la versión y cierra conexiones al recibir `versionchange`. La futura migración deberá comprobar también las pestañas de versiones antiguas todavía abiertas y preservar sus borradores; no basta con incrementar el número.

En el esquema v1 las fichas se indexan por id. No es posible seleccionar por fecha o favorita sin recorrer el almacén; la nueva lectura inicial aún recorre todos los registros, en lotes de hasta 100. No se afirma que se haya conseguido paginación indexada por fecha ni que se evite toda lectura del historial.

## Implementación

- Se conserva un catálogo ligero de id, fecha, orden, favorita, revisión, escena y punto/noche necesarios para reconocer un plan duplicado; sin notas, ajustes, previsiones completas ni miniaturas.
- Lectura mediante `getAll(rango,100)`, avanzando por clave primaria en una sola transacción coherente. Tras ordenar el catálogo por fecha, creación e id (desempate), se cargan exclusivamente las fichas completas de la página elegida. Si el historial tiene menos de 100 registros, se reutiliza el primer lote.
- Los cambios de página, filtro y regreso desde la ficha recuperan solo las referencias seleccionadas (máximo 100); si una ficha de la selección ha cambiado o desaparecido, se vuelve a consultar el catálogo y se ajusta la página. Las altas de otras pestañas se ven al volver a abrir el diario, o si se detecta un conflicto de selección.
- Las fichas completas se dejan de retener al abrir una salida. Se actualiza el resumen al editar, cambiar favorita o eliminar y se conserva la posición y el foco. Nunca guardar un resumen como si fuese una ficha; las escrituras y las copias siguen operando con registros completos.
- Mensaje de carga y opción de reintentar en caso de error. Sin cambios en fotografías, formato de copia ni versión de la base.

Con 1.000 salidas, el estado del diario anterior conservaba 1.000 fichas completas; ahora conserva 100 más 1.000 resúmenes (90 % menos fichas completas retenidas). Esto no significa una reducción del 90 % de RAM ni del total de consultas iniciales.

## Medición comparativa

Chromium headless, 360×800, CPU 4× limitada, mismo generador y procedimiento de la auditoría anterior. Cada foto de prueba: 192.331 bytes; miniatura: 12.696 bytes. Dos ejecuciones secuenciales por variante; una recoge el heap sin forzar GC y otra después de solicitar GC por CDP. La comparación de carga es orientativa.

| Salidas | Carga #115 (ms, dos ejecuciones) | Carga catálogo (ms, dos ejecuciones) | Heap tras GC #115 (MiB) | Heap tras GC catálogo (MiB) |
|---:|---:|---:|---:|---:|
| 100 | 961 / 1183 | 410 / 457 | 3,9 | 4,0 |
| 500 | 607 / 1099 | 442 / 657 | 4,5 | 4,5 |
| 1000 | 982 / 600 | 518 / 647 | 4,9 | 4,7 |

Sin GC explícita, con 1.000 fichas el heap en ese instante fue 15,3 MiB frente a 18,2 MiB. La memoria transitoria y los tiempos varían; no hay evidencia concluyente de una reducción importante de RAM ni mejora constante de latencia. El beneficio directamente comprobable es acotar el tamaño de las lecturas y los objetos completos retenidos, sobre todo con notas extensas. Los objetos Blob pueden referirse a datos mantenidos por el navegador fuera del heap de JavaScript. No se han medido teléfonos físicos.

Repetición: compilar ambos árboles y utilizar el mismo benchmark con `paginado` y la ruta de cada dist. Opcionalmente `OLLADA_AUDIT_GC=1` para medir heap retenido tras GC.

## Validación

- 201 salidas con fotos y navegación offline: instrumentación de IndexedDB rechaza lecturas masivas sin límite; tres lotes iniciales, selección de 100 fichas; al avanzar otras 100, sin releer el catálogo.
- Favoritos, edición de fecha, foco, borrado de última página, exportación completa, foto y notas originales, 320 px; una modificación externa en una página posterior obliga a actualizar el catálogo.
- Se abre de nuevo con versión 1 explícita para comprobar la compatibilidad con el cliente anterior.
- Lógica (orden, filtro, identidad lunar, selección de página), compilación, diario, paginación, miniaturas, pestañas, copias, borradores móviles y uso en campo correctos localmente. Pendiente CI completa.
