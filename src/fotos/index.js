// Las fotos de las lecciones: una por archivo .webp de esta carpeta, con sus medidas (se ponen en la etiqueta <img> para que la página no salte al
// cargarla). Son fotos del autor, recortadas y reducidas a unos 1000 px y sin datos de la cámara ni del lugar; cada una pesa menos de 120 KB porque
// el service worker las guarda todas en el móvil con el resto de la app (lo comprueba test/nucleo/fotos.test.js).
// Una lección las usa con un bloque { "tipo": "foto", "id": …, "alt": …, "pie": … }; el texto alternativo y el pie van en cada idioma.
// Este archivo no importa las imágenes (lo hace direcciones.js, que solo entiende Vite): así lo puede leer también la validación de los datos.
export const FOTOS = {
  "fuente-agua-congelada": { ancho: 1000, alto: 670 },
  "fuente-agua-en-velo": { ancho: 1000, alto: 670 },
  "fuente-protegida": { ancho: 1000, alto: 663 },
  "fuente-quemada": { ancho: 1000, alto: 663 }
};
