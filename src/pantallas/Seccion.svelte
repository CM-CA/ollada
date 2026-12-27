<script>
  import {onMount} from 'svelte';
  import {hoy,arrancar} from '../estado/hoy.svelte.js';
  import {ponerTitulo} from '../estado/titulo.js';
  import {config} from '../estado/datos.js';
  import {cargar} from '../nucleo/perfil.js';
  import {t} from '../idioma/index.js';
  import Asistente from '../componentes/Asistente.svelte';
  import Mapa from '../componentes/Mapa.svelte';
  import Equipo from '../componentes/Equipo.svelte';
  import Herramientas from '../componentes/Herramientas.svelte';
  let {nombre}=$props();
  const titulo=$derived(nombre==='mapa'?t("nav.mapa"):nombre==='equipo'?t("equipo.titulo"):t("nav.herramientas"));
  let encabezado;
  onMount(()=>{
    ponerTitulo(titulo);
    window.scrollTo(0,0);
    encabezado.focus({preventScroll:true});
    if(nombre==='mapa') arrancar({desdeMapa:true});
    if(nombre==='equipo'&&!hoy.perfil)hoy.perfil=cargar(config.perfil);
  });
</script>
<div class="pagina nueva">
  <h1 tabindex="-1" bind:this={encabezado}>{titulo}</h1>
  {#if nombre==='equipo'}
    {#if hoy.perfil}
      {#if hoy.asistente && hoy.asistente.paso>=0}<Asistente/>{:else}<Equipo/>{/if}
    {/if}
  {:else if nombre==='mapa'}<Mapa/>
  {:else}<Herramientas/>{/if}
</div>
