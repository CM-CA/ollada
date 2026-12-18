<script>
  import { FOTOS } from "../fotos/index.js";
  import { direccionDeFoto } from "../fotos/direcciones.js";

  // Una foto de una lección (src/fotos/). Con sus medidas puestas, la página no salta cuando se carga; con loading="lazy", las de más abajo no se
  // descargan hasta que se acercan (y, con la app instalada, ya están guardadas en el móvil). El texto alternativo es el del bloque.
  // Como mucho, el 80 % del alto de la ventana: en un PC, las verticales medían más que la pantalla. Se limita el ancho según la proporción de
  // la foto (no el alto con width: auto), así el hueco se reserva antes de que cargue; en el móvil el límite queda por encima del ancho de la columna
  let { id, alt } = $props();
  const foto = $derived(FOTOS[id]);
  const src = $derived(foto ? direccionDeFoto(id) : "");
  const anchoMaximo = $derived(foto ? "min(100%, calc(80vh * " + foto.ancho + " / " + foto.alto + "))" : "100%");
</script>

{#if src}
  <img class="foto-img" {src} {alt} width={foto.ancho} height={foto.alto} loading="lazy" decoding="async" style:max-width={anchoMaximo}>
{/if}
