// La dirección de cada foto de src/fotos/. Vite copia cada .webp a dist/assets/ con una huella en el nombre y aquí da la dirección final;
// solo lo importa el componente Foto (la validación y las pruebas usan index.js, que no depende de Vite).
const archivos = import.meta.glob("./*.webp", { eager: true, query: "?url", import: "default" });

export const direccionDeFoto = (id) => archivos["./" + id + ".webp"] || "";
