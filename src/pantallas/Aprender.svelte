<script>
  import { onMount } from "svelte";
  import { config } from "../estado/datos.js";
  import { listaDeLecciones, etiquetaMinutos } from "../nucleo/lecciones.js";
  import SelectorIdioma from "../componentes/SelectorIdioma.svelte";
  import PildoraAviso from "../componentes/PildoraAviso.svelte";
  import { etiquetaDeLeccion, leccionVista } from "../estado/lecciones.svelte.js";

  // La lista de lecciones, agrupadas, con lo justo para elegir: título, duración y de qué va.
  const indice = config.lecciones.indice;
  const grupos = listaDeLecciones(config);
  const et = indice.etiquetas;
  let titulo = $state();

  onMount(() => { window.scrollTo(0, 0); titulo.focus(); });
</script>

<div class="pagina">
  <h1 class="apr-titulo" tabindex="-1" bind:this={titulo}>{indice.titulo}</h1>
  <p class="apr-meta">{indice.subtitulo}</p>

  {#each grupos as g (g.id)}
    <h3>{g.titulo}</h3>
    <p class="subtitulo">{g.subtitulo}</p>
    <ol class="lecciones">
      {#each g.lecciones as l (l.id)}
        <li>
          <a href="#/aprender/{l.id}">
            {#if etiquetaDeLeccion(l.id) === "nueva"}
              <span class="lec-etq lec-nueva" data-etiqueta="nueva">{et.nueva}</span>
            {:else if etiquetaDeLeccion(l.id) === "actualizada"}
              <span class="lec-etq lec-actualizada" data-etiqueta="actualizada">{et.actualizada}</span>
            {:else if leccionVista(l.id)}
              <span class="lec-etq lec-vista" data-etiqueta="vista"><span aria-hidden="true">✓</span>{et.vista}</span>
            {/if}
            <span class="lec-t">{l.titulo}</span>
            <span class="lec-min">{etiquetaMinutos(config, l.minutos)}</span>
            <span class="lec-r">{l.resumen}</span>
          </a>
        </li>
      {/each}
    </ol>
  {/each}

  <SelectorIdioma />
  <PildoraAviso />
</div>
