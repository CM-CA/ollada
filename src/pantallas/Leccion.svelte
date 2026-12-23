<script>
  import {txt} from "../nucleo/salida.js";
  import {portada} from "../portadas/index.js";
  import { onMount } from "svelte";
  import { ponerTitulo } from "../estado/titulo.js";
  import { config } from "../estado/datos.js";
  import { sinMovimiento } from "../estado/movimiento.js";
  import { leccionPorId, etiquetaMinutos, etiquetaPara, indiceDeLeccion, siguienteEnRuta, textoSiguienteNivel } from "../nucleo/lecciones.js";
  import * as Perfil from "../nucleo/perfil.js";
  import ConTerminos from "../componentes/ConTerminos.svelte";
  import Dibujo from "../componentes/Dibujo.svelte";
  import Foto from "../componentes/Foto.svelte";
  import Simulador from "../componentes/Simulador.svelte";
  import { abrirLeccion, leccionVista, cambiarVista } from "../estado/lecciones.svelte.js";

  // Una lección: sus bloques en orden. Cada tipo de bloque tiene su sitio abajo; los textos admiten términos del glosario tocables.
  let { id } = $props();

  const etiquetas = config.lecciones.indice.etiquetas;
  const leccion = $derived(leccionPorId(config, id));
  const indice = $derived(indiceDeLeccion(leccion));
  // «Siguiente»: la lección que va detrás en la ruta y sirve para el equipo de la persona (si lo respondió en Hoy); en la última, el final de la ruta
  const perfil = Perfil.cargar(config.perfil);
  const siguiente = $derived(leccion ? siguienteEnRuta(config, id, perfil.respondidas.includes("equipo") ? perfil.equipo : null) : null);
  let movil = $state(perfil.equipo==="movil" && perfil.respondidas.includes("equipo"));
  let titulo = $state();

  // Salta a un apartado: lo deja arriba y le da el foco, para quien navega con lector de pantalla o teclado. Con «reducir movimiento», sin deslizar.
  function irA(bloque) {
    const h = document.getElementById("apartado-" + bloque);
    if (!h) return;
    h.scrollIntoView({ block: "start", behavior: sinMovimiento() ? "auto" : "smooth" });
    h.focus({ preventScroll: true });
  }

  onMount(() => { window.scrollTo(0, 0); titulo.focus(); ponerTitulo(leccion ? leccion.titulo : etiquetas.noExiste); if (leccion) abrirLeccion(id); });
</script>

<div class="pagina">
  <a class="volver" href="#/aprender">{etiquetas.volver}</a>

  {#if !leccion}
    <h1 class="apr-titulo" tabindex="-1" bind:this={titulo}>{etiquetas.noExiste}</h1>
  {:else}
    <h1 class="apr-titulo" tabindex="-1" bind:this={titulo}>{leccion.titulo}</h1>
    <p class="leccion-meta apr-meta">{etiquetaMinutos(config, leccion.minutos)} · {etiquetaPara(config, leccion.para)}</p>

    <img class="portada" src={portada(leccion.id)} alt=""/>
    {#if id==="fotografiar-la-luna" || id==="astrofotografia"}
      <div class="nueva">
        <div class="pills">
          <button aria-pressed={!movil} onclick={()=>movil=false}>{txt("Cámara","Camera")}</button>
          <button aria-pressed={movil} onclick={()=>movil=true}>{txt("Móvil","Phone")}</button>
        </div>
        <div class="box">
          <h2>{txt("Ajustes de partida","Starting settings")}</h2>
          {#if id==="fotografiar-la-luna"}
            {movil?txt("Toca la Luna y baja el brillo hasta recuperar la textura.","Tap the Moon and lower the brightness until texture returns."):txt("Luna llena · ISO 100 · f/11 · 1/125 s","Full Moon · ISO 100 · f/11 · 1/125 s")}
          {:else}
            {movil?txt("Apoya el móvil y activa el modo noche.","Support your phone and enable night mode."):"18 mm · f/3,5 · 10 s · ISO 1600"}
          {/if}
        </div>
      </div>
    {/if}
    {#if indice.length}
      <nav class="indice-leccion" aria-label={etiquetas.indice}>
        <span class="rotulo" aria-hidden="true">{etiquetas.indice}</span>
        <ol>
          {#each indice as a}
            <li><button type="button" data-apartado={a.bloque} onclick={() => irA(a.bloque)}>{a.texto}</button></li>
          {/each}
        </ol>
      </nav>
    {/if}

    {#each leccion.bloques as b, i}
      {#if b.tipo === "subtitulo"}
        <h2 class="bloque-subtitulo" id={"apartado-" + i} tabindex="-1"><ConTerminos texto={b.texto} /></h2>
      {:else if b.tipo === "parrafo"}
        <p class="bloque-parrafo"><ConTerminos texto={b.texto} /></p>
      {:else if b.tipo === "lista"}
        <ul class="bloque-lista">
          {#each b.items as item}<li><ConTerminos texto={item} /></li>{/each}
        </ul>
      {:else if b.tipo === "dibujo"}
        <figure class="dibujo bloque-dibujo">
          <Dibujo id={b.id} alt={b.alt} />
          <!-- El pie es opcional: sobra cuando repite lo que ya pone el dibujo -->
          {#if b.pie}<figcaption>{b.pie}</figcaption>{/if}
        </figure>
      {:else if b.tipo === "foto"}
        <figure class="foto bloque-foto">
          <Foto id={b.id} alt={b.alt} />
          <figcaption>{b.pie}</figcaption>
        </figure>
      {:else if b.tipo === "simulador"}
        <figure class="dibujo bloque-simulador">
          <Simulador bloque={b} />
          <figcaption>{b.pie}</figcaption>
        </figure>
      {:else if b.tipo === "idea"}
        <aside class="idea bloque-idea">
          <span class="rotulo">{etiquetas.ideaClave}</span>
          <p><ConTerminos texto={b.texto} /></p>
        </aside>
      {:else if b.tipo === "pruebalo"}
        <aside class="pruebalo bloque-pruebalo">
          <span class="rotulo">{etiquetas.pruebalo}</span>
          <p><ConTerminos texto={b.texto} /></p>
        </aside>
      {/if}
    {/each}

    <div class="marcar-vista">
      {#if leccionVista(id)}<span class="marca-vista" data-testid="leccion-vista"><span aria-hidden="true">✓</span>{etiquetas.vista}</span>{/if}
      <button type="button" data-accion="marcar-vista" onclick={() => cambiarVista(id)}>
        {leccionVista(id) ? etiquetas.quitarVista : etiquetas.marcarVista}
      </button>
    </div>

    {#if siguiente}
      <a class="siguiente" href="#/aprender/{siguiente.id}" data-testid="siguiente">
        <span class="sig-rotulo">{siguiente.cambiaNivel ? textoSiguienteNivel(config, siguiente.nivel.titulo) : etiquetas.siguiente}</span>
        <span class="sig-t">{siguiente.titulo}</span>
        <span class="sig-min">{etiquetaMinutos(config, siguiente.minutos)}</span>
      </a>
    {:else}
      <p class="fin-ruta" data-testid="fin-ruta">{etiquetas.finRuta}</p>
    {/if}
  {/if}
</div>
