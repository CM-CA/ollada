<script>
  import {portada} from "../portadas/index.js";
  import { config } from "../estado/datos.js";
  import { etiquetaMinutos } from "../nucleo/lecciones.js";
  import { etiquetaDeLeccion, leccionVista } from "../estado/lecciones.svelte.js";

  // Una fila de la lista de Aprender (en un nivel de la ruta o entre los resultados): la marca (Nueva, Actualizada o Vista), el título,
  // la duración y una línea de texto, que es el resumen de la lección o, en los resultados, su idea clave (con su rótulo).
  let { leccion, detalle, rotulo = "" } = $props();
  const et = config.lecciones.indice.etiquetas;
</script>

<li>
  <a class="conFoto" href="#/aprender/{leccion.id}">
    <img alt="" loading="lazy" src={portada(leccion.id)}/>
    {#if etiquetaDeLeccion(leccion.id) === "nueva"}
      <span class="lec-etq lec-nueva" data-etiqueta="nueva">{et.nueva}</span>
    {:else if etiquetaDeLeccion(leccion.id) === "actualizada"}
      <span class="lec-etq lec-actualizada" data-etiqueta="actualizada">{et.actualizada}</span>
    {:else if leccionVista(leccion.id)}
      <span class="lec-etq lec-vista" data-etiqueta="vista"><span aria-hidden="true">✓</span>{et.vista}</span>
    {/if}
    <span class="lec-t">{leccion.titulo}</span>
    <span class="lec-min">{etiquetaMinutos(config, leccion.minutos)}</span>
    <span class="lec-r">{#if rotulo}<strong>{rotulo}:</strong>{" "}{/if}{detalle}</span>
  </a>
</li>
