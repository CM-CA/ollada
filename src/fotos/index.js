// Las fotos de las lecciones: una por archivo .webp de esta carpeta, con sus medidas (se ponen en la etiqueta <img> para que la página no salte al
// cargarla). Son fotos del autor, con todos los derechos reservados (no entran en las licencias del código ni de los textos: ver LICENSE) y su
// firma, «@un.vigues.con.camara», como marca de agua abajo a la derecha. Van recortadas y reducidas a 1000 px de ancho (las verticales, a 700, y la de la
// muralla, a 800, para que quepan en el peso), sin datos de la cámara ni del lugar; cada una pesa menos de 120 KB y todas juntas menos de 450 KB porque el service worker las guarda en el móvil con
// el resto de la app (lo comprueba test/nucleo/fotos.test.js).
// Una lección las usa con un bloque { "tipo": "foto", "id": …, "alt": …, "pie": … }; el texto alternativo y el pie van en cada idioma.
// Este archivo no importa las imágenes (lo hace direcciones.js, que solo entiende Vite): así lo puede leer también la validación de los datos.
export const FOTOS = {
  "flor-franja-nitida": { ancho: 700, alto: 875 },
  "fuente-agua-congelada": { ancho: 1000, alto: 670 },
  "fuente-agua-en-velo": { ancho: 1000, alto: 670 },
  "fuente-protegida": { ancho: 1000, alto: 663 },
  "fuente-quemada": { ancho: 1000, alto: 663 },
  "gaviota-horizontal": { ancho: 1000, alto: 667 },
  "gaviota-vertical": { ancho: 700, alto: 832 },
  "isla-espacio": { ancho: 1000, alto: 562 },
  "mirador-contraluz": { ancho: 1000, alto: 667 },
  "muralla-luz-lateral": { ancho: 800, alto: 533 },
  "ria-capas": { ancho: 1000, alto: 667 },
  "ria-serie": { ancho: 1000, alto: 1002 }
};
