# 2.2.1 — Apertura del diario con historiales grandes

Propuesta del 1 de enero de 2027, a partir de la auditoría de rendimiento de 2.2.0.

## Cambios

- Se montan hasta 100 salidas por página, en orden de fecha. Los controles superior e inferior permiten avanzar, retroceder o elegir cualquier página, y muestran el rango y el total. No aparecen si todo cabe en una página.
- El filtro de favoritas se aplica al historial completo. Al editar una fecha, volver de la ficha, eliminar una salida o cambiar una favorita, se ajusta la página visible. El foco vuelve a la fila cuando existe.
- El formato de almacenamiento, la importación y la exportación completa no cambian. Sin dependencias nuevas.

## Verificación de rendimiento

Chromium sin interfaz, viewport de 360 × 800 píxeles, CPU limitada 4× por CDP. Datos sintéticos: fotografías JPEG de 192.331 bytes y miniaturas de 12.696 bytes. Dos ejecuciones del mismo procedimiento por versión; no son mediciones de un dispositivo físico. Se cronometra desde recargar hasta que aparece la lista y la primera miniatura. Los nodos son del documento completo y la memoria es solamente el heap JavaScript, no la memoria total del navegador.

| Salidas | 2.2.0 (ms) | 2.2.1 (ms) | Nodos 2.2.0 | Nodos 2.2.1 |
|---:|---:|---:|---:|---:|
| 100 | 1051–1101 | 982–1159 | 707 | 707 |
| 500 | 1414–1646 | 1052–1227 | 3120 | 727 |
| 1000 | 3200–4889 | 1269–1373 | 6127 | 737 |

Con 1000 salidas el documento contiene un 88 % menos de nodos; el heap medido pasa de 23,5–24,4 MiB a 16,2–17,9 MiB. La segunda ejecución se realizó sin otras pruebas concurrentes; la primera tuvo carga adicional, por lo que la comparación temporal es orientativa. Sin excepciones de navegador en las mediciones y con las fotos y notas correctamente accesibles. Acceder a la última foto requiere un paso adicional de navegación cuando hay más de 100 registros, no se afirma que todas las acciones sean más rápidas.

Repetición local: compilar cada versión en su propia carpeta. Desde la versión candidata ejecutar:

```sh
OLLADA_AUDIT_OUTPUT=/tmp/base.json node test/auditoria/rendimiento-pantalla-diario.cjs base /ruta/a/dist-2.2.0
OLLADA_AUDIT_OUTPUT=/tmp/candidata.json node test/auditoria/rendimiento-pantalla-diario.cjs paginado dist
```

La prueba de regresión `test/e2e/compilada/diario-paginas.e2e.cjs` prepara 201 salidas con foto, navega sin conexión y comprueba filtros, foco, borrado y copia completa. Los datos se crean en un contexto aislado de navegador.

## Límites

La paginación es de presentación: `listar()` todavía recupera los metadatos de todo el historial. No se modifica IndexedDB ni se suprimen fotografías. Una eventual paginación del almacenamiento requiere una revisión separada de ordenación, filtros, índices y copias. Pruebas en teléfonos reales pendientes.
