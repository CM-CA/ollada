<script>
  import { config } from "../estado/datos.js";
  import { hoy, elegirPestana } from "../estado/hoy.svelte.js";
  import { txt } from '../nucleo/salida.js';
  import { t } from "../idioma/index.js";

  // Pestañas de verdad para el teclado: las flechas pasan a la anterior o la siguiente (dando la vuelta) y la eligen, Inicio y Fin
  // van a la primera y la última, y solo la elegida es parada del tabulador (el tabulador sale de aquí al panel).
  const TECLAS = { ArrowRight: (i, n) => (i + 1) % n, ArrowLeft: (i, n) => (i - 1 + n) % n, Home: () => 0, End: (i, n) => n - 1 };

  function teclas(e, id) {
    const mover = TECLAS[e.key];
    if (!mover) return;
    e.preventDefault();
    const orden = config.indice.orden;
    const destino = orden[mover(orden.indexOf(id), orden.length)];
    elegirPestana(destino);
    document.getElementById("tab-" + destino)?.focus();
  }
</script>

<!-- Sin previsión no hay nada que elegir: las pestañas salen cuando llega (o cuando se enseña la guardada) -->
{#if hoy.listas}
<div class="pestanas" class:solapa={!hoy.selectorAbierto && !hoy.asistente} id="tabs" role="tablist" aria-label={t("pestanas.etiqueta")}>
  {#each config.indice.orden as id}
    <button role="tab" id="tab-{id}" aria-selected={hoy.pestana === id} aria-controls="panel" tabindex={hoy.pestana === id ? 0 : -1} data-tab={id} onclick={() => elegirPestana(id)} onkeydown={(e) => teclas(e, id)}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d={id==='luna'?'M21 15A10 10 0 0 1 9 3A10 10 0 1 0 21 15Z':'M2 17H22M5 21H19M6 17A6 6 0 0 1 18 17M3 8L5 10M21 8L19 10M12 2V8'}/>{#if id!=='luna'}<path d={id==='amanecer'?'M9 5L12 2L15 5':'M9 5L12 8L15 5'}/>{/if}</svg>{id==='luna'?txt('Luna','Moon'):config.generos[id].nombre}</button>
  {/each}
</div>
{/if}
