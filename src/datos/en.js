// Los datos de data/en/ incluidos en la compilación. Cada idioma va en su propio módulo para que la app solo cargue el del idioma que se ve
// (src/datos-incluidos.js lo pide con import()). Un idioma nuevo necesita su carpeta en data/ y un módulo igual a este; una prueba lo vigila.
export default import.meta.glob("../../data/en/**/*.json", { eager: true, import: "default" });
