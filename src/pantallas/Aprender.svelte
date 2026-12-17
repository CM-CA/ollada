<script>
  import { onMount } from "svelte";
  import { ponerTitulo } from "../estado/titulo.js";
  import { config } from "../estado/datos.js";
  import { listaDeLecciones, empiezaAqui, textoProgreso, textoResultados, textoSinResultados } from "../nucleo/lecciones.js";
  import * as Perfil from "../nucleo/perfil.js";
  import { buscar } from "../nucleo/busqueda.js";
  import SelectorIdioma from "../componentes/SelectorIdioma.svelte";
  import PildoraAviso from "../componentes/PildoraAviso.svelte";
  import FilaLeccion from "../componentes/FilaLeccion.svelte";
  import { leccionVista } from "../estado/lecciones.svelte.js";
  import { INDICE, busqueda } from "../estado/busqueda.svelte.js";

  // Aprender se usa para consultar: arriba el buscador, luego «Empieza aquí» (lo básico, según el equipo que se respondió en Hoy) y los
  // grupos. Al buscar, los resultados (términos del glosario y lecciones con su idea clave) ocupan el lugar de la lista.
  const indice = config.lecciones.indice;
  const grupos = listaDeLecciones(config);
  const et = indice.etiquetas;
  const perfil = Perfil.cargar(config.perfil);
  // Solo se adapta si la persona respondió de verdad qué equipo tiene; si se saltó las preguntas, salen todas
  const empieza = empiezaAqui(config, perfil.respondidas.includes("equipo") ? perfil.equipo : null);
  const vistas = $derived(empieza.lecciones.filter((l) => leccionVista(l.id)).length);
  const resultado = $derived(buscar(INDICE, busqueda.consulta));
  const mensaje = $derived(!resultado.lecciones.length && !resultado.terminos.length ? textoSinResultados(config, busqueda.consulta.trim()) : textoResultados(config, resultado.lecciones.length));
  let titulo = $state();
  let campo = $state();

  const borrar = () => { busqueda.consulta = ""; campo.focus(); };
  // Intro cierra el teclado del móvil para ver los resultados (y, al no ser un formulario, no recarga la página)
  const alTeclear = (e) => { if (e.key === "Enter") e.currentTarget.blur(); };

  onMount(() => { window.scrollTo(0, 0); titulo.focus(); ponerTitulo(indice.titulo); });
</script>

<div class="pagina">
  <h1 class="apr-titulo" tabindex="-1" bind:this={titulo}>{indice.titulo}</h1>
  <p class="apr-meta">{indice.subtitulo}</p>

  <div class="buscador" role="search">
    <label class="solo-lector" for="buscar-aprender">{et.buscar}</label>
    <input id="buscar-aprender" type="search" bind:this={campo} bind:value={busqueda.consulta} placeholder={et.buscarAyuda}
      autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" onkeydown={alTeclear} />
    {#if busqueda.consulta}
      <button type="button" class="borrar-busqueda" aria-label={et.borrarBusqueda} onclick={borrar}><span aria-hidden="true">×</span></button>
    {/if}
  </div>

  {#if resultado.activa}
    <p class="apr-estado" role="status" data-testid="resultados-estado">{mensaje}</p>
    {#if resultado.terminos.length}
      <h2>{et.glosario}</h2>
      <dl class="glosario-res" data-testid="resultados-glosario">
        {#each resultado.terminos as t (t.id)}
          <div><dt>{t.termino}</dt><dd>{t.texto}</dd></div>
        {/each}
      </dl>
    {/if}
    {#if resultado.lecciones.length}
      <ol class="lecciones" data-grupo="resultados">
        {#each resultado.lecciones as l (l.id)}
          <FilaLeccion leccion={l} detalle={l.idea} rotulo={et.ideaClave} />
        {/each}
      </ol>
    {/if}
  {:else}
    <h2>{empieza.titulo}</h2>
    <p class="subtitulo">{empieza.subtitulo}</p>
    <p class="apr-progreso" data-testid="progreso-empieza">{textoProgreso(config, vistas, empieza.lecciones.length)}</p>
    <ol class="lecciones" data-grupo="empieza">
      {#each empieza.lecciones as l (l.id)}
        <FilaLeccion leccion={l} detalle={l.resumen} />
      {/each}
    </ol>

    {#each grupos as g (g.id)}
      <h2>{g.titulo}</h2>
      <p class="subtitulo">{g.subtitulo}</p>
      <ol class="lecciones" data-grupo={g.id}>
        {#each g.lecciones as l (l.id)}
          <FilaLeccion leccion={l} detalle={l.resumen} />
        {/each}
      </ol>
    {/each}
  {/if}

  <SelectorIdioma />
  <PildoraAviso />
</div>
