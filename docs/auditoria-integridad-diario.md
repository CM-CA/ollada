# Auditoría de escala e integridad del diario (2.2.2)

Prueba de regresión ampliada sobre la versión 2.2.2 publicada. No modifica la base
de datos, el formato de copia ni el código de la aplicación.

## Prueba
Ejecutar tras `npm run build` y la instalación de Chromium de Playwright:
`node test/e2e/compilada/diario-integridad.e2e.cjs`. La CI la ejecuta junto
con las pruebas habituales. Variante de menor escala: `OLLADA_INTEGRIDAD_TOTAL=301`.
Por defecto: 1201 registros con fechas, notas largas, favoritos, equipo, móvil
y cámara, 800 fotos JPEG sintéticas diferenciadas, sin conexión, 360×800 px.

- Carga y paginación, acceso a favoritos, exportación desde el diario.
- Comparación de todos los campos exportables sembrados y SHA-256 por foto:
  verifica la asociación con su salida y que no cambian los bytes.
- Fallo deliberado al guardar la penúltima foto: ninguna escritura parcial ni foto
  huérfana; conserva una ficha que existía antes de la restauración.
- Restaurar, comprobar todas las claves y reexportar; una segunda restauración
  no duplica los registros ni sobrescribe la nota local.
- Medir carga, página, exportación, revisión y confirmación de la restauración;
  el ejecutor conserva las métricas de esta prueba en el registro de CI.

El fallo de escritura se simula abortando una transacción, no llenando el disco.
Las fotos son de 640×480; el tamaño total se informa, y no equivale a una
biblioteca de RAW. No mide memoria nativa, consumo energético, ni rendimiento
de un teléfono real. Los tiempos se informan sin umbral por variación del runner.
El escenario de escala y cualquier cambio de esquema se validan por separado;
no se autoriza elevar la versión de IndexedDB antes de evaluar estos resultados
y la convivencia con instalaciones anteriores.
