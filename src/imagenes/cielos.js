// Las 16 fases de la luna, en orden: el índice es el que da indiceFaseLuna() (0 nueva, 4 cuarto creciente, 8 llena, 12 cuarto menguante)
const lunas = import.meta.glob("./luna-*.webp", { eager: true, import: "default" });
export const LUNAS = Object.keys(lunas).sort().map((archivo) => lunas[archivo]);
