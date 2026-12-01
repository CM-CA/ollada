<script>
  import { FOTOS } from "../fotos/index.js";
  import { direccionDeFoto } from "../fotos/direcciones.js";

  // Una foto de una lección (src/fotos/). Con sus medidas puestas, la página no salta cuando se carga; con loading="lazy", las de más abajo no se
  // descargan hasta que se acercan (y, con la app instalada, ya están guardadas en el móvil). El texto alternativo es el del bloque.
  let { id, alt } = $props();
  const foto = $derived(FOTOS[id]);
  const src = $derived(foto ? direccionDeFoto(id) : "");
</script>

{#if src}
  <img class="foto-img" {src} {alt} width={foto.ancho} height={foto.alto} loading="lazy" decoding="async">
{/if}
