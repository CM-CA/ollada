# Candidata 2.2.0-beta.1

Esta candidata prioriza la estabilidad y la protección de los datos durante una actualización. No incorpora nuevas funciones al flujo de Planificar, Mapa o Diario.

## Cambios de estabilidad

- La descarga completa de una versión sigue siendo requisito para activarla.
- Si se actualiza con varias pestañas abiertas, las pestañas no solicitantes mantienen su edición. El worker conserva temporalmente las cachés anteriores y solo usa sus archivos con nombres versionados cuando no están en la versión actual.
- Cada pestaña puede actualizar cuando termine. El código de versiones anteriores que envía una petición de actualización explícita al worker ya activo también puede recargar.
- La siguiente navegación después de cerrar las pestañas antiguas libera las cachés retenidas. Las instalaciones posteriores y las cachés de otras apps no se eliminan durante esta limpieza.
- No se cambia el origen, el esquema de IndexedDB ni las claves de preferencias. No se instala ninguna dependencia adicional.

## Verificación

- `npm test`: reglas de la aplicación, datos y simulación de las APIs del service worker.
- `npm run test:navegador`: pruebas de la compilación real. La nueva prueba `actualizacion-pestanas` simula la publicación con un módulo retirado del servidor y comprueba el borrador, la exportación del diario y la recarga sin red.
- Medición local de referencia: compilación anterior 2 094 840 bytes, candidata 2 097 566 bytes; aproximadamente +0,13 %. El módulo principal comprimido pasa de 150,43 a 150,48 kB. No es una medición de tiempo de carga ni del consumo de memoria en un teléfono real.

## Antes de publicar

1. Revisar la ejecución de GitHub Actions de la propuesta.
2. En un teléfono real, verificar una salida con foto y apuntes, exportar una copia, probar la apertura sin red y volver a conectar.
3. Comprobar el aviso de actualización y retomar una edición pendiente. Repetir en Android/Chrome y, si está disponible, en iOS/Safari.
4. Si falla alguna de las comprobaciones, corregir y repetir antes de fusionar.

La vista de pruebas en otro dominio tiene almacenamiento independiente del dominio público. No sustituye una prueba de actualización sobre el propio origen de producción. No borrar los datos de la app para probarla.
