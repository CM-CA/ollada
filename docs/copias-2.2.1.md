# Copias de seguridad — 2.2.1

Segunda mejora de la auditoría técnica de 2.2.0. Se construye sobre la rama de paginación del diario (#113).

## Cambios

- Exportación: lectura de fichas y fotos mediante un cursor y una petición por foto en una transacción de lectura consistente. No se usa `fotos.getAll()` ni se retiene el resultado de todas las fichas y miniaturas de IndexedDB. El archivo conserva el índice JSON y los JPEG del formato `ollada-diario-1`.
- Revisión: comprueba primero todo el índice, identificadores y límites de archivo; solo después decodifica de una en una las imágenes que no existen todavía en el diario. Cede el control a la interfaz periódicamente incluso si no hay imágenes.
- Restauración: encola una ficha y su foto por vez, en una única transacción de escritura. Si una petición falla, se revierte la operación completa de IndexedDB. No se sobrescriben las salidas existentes. Los favoritos y el equipo, opcionales, mantienen su comportamiento anterior y se escriben por separado en almacenamiento local.
- Interfaz: indica preparación, lectura, comprobación, miniaturas, escritura y finalización; los recuentos se corresponden con la fase actual (no son una estimación del tiempo restante). El éxito se anuncia al terminar. Las opciones de exportación se desactivan durante la operación. Textos en español e inglés.

## Pruebas

- Prueba de navegador `test/e2e/compilada/copia-progreso.e2e.cjs` en Chromium a 320 px y sin conexión, con 201 fotos JPEG sintéticas y sus notas.
- Exportación completa sin acceso masivo a todas las fotos; comprobación del tamaño y contenido del índice. Una copia truncada no modifica el diario. No se escribe antes de confirmar ni al cancelar. Se provoca la cancelación de la transacción tras siete fotos y se comprueba que quedan cero fichas y cero fotos. Tras reintentar, se recuperan las 201 fichas y 201 fotos; no se duplican al volver a importar.
- El máximo de peticiones de escritura simultáneamente pendientes, instrumentado en esa prueba, es 2. En la implementación anterior se encolaban 402 altas para esas 201 fichas con foto (dos por ficha en un bucle síncrono). Es una medida de carga de trabajo pendiente, no una medición de memoria total.
- Pruebas de lógica en `test/nucleo/copiaDiario.test.js`: índices truncados, con bytes sobrantes, tamaños inválidos o identificadores duplicados se rechazan antes de decodificar imágenes; se omiten las fotos ya presentes y se informa del progreso real.
- Pruebas existentes de copias de ajustes, diario, paginación, miniaturas y conflictos entre pestañas.

## Límites deliberados

El archivo final todavía necesita conservar referencias a todos los Blob exportados y la revisión conserva las miniaturas nuevas hasta la confirmación. Esto mantiene la compatibilidad con navegadores móviles sin interfaces de escritura de archivos en streaming y la restauración atómica; no se afirma que la memoria sea constante ni se estima una reducción porcentual de RAM. El cursor puede sumar latencia frente a la lectura masiva. No se modifica la versión de IndexedDB ni el formato de copia; las fotos siguen siendo las versiones reducidas almacenadas por Ollada, no originales RAW. Pendientes las pruebas en dispositivos físicos con historiales grandes y poco espacio.
