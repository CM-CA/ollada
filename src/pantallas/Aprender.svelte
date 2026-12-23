<script>
  import { onMount } from "svelte";
  import { ponerTitulo } from "../estado/titulo.js";
  import { config } from "../estado/datos.js";
  import { rutaPorNiveles, nivelDeInicio, textoNivel, textoProgreso, textoResultados, textoSinResultados } from "../nucleo/lecciones.js";
  import * as Perfil from "../nucleo/perfil.js";
  import { buscar } from "../nucleo/busqueda.js";
  import SelectorIdioma from "../componentes/SelectorIdioma.svelte";
  import PildoraAviso from "../componentes/PildoraAviso.svelte";
  import FilaLeccion from "../componentes/FilaLeccion.svelte";
  import { leccionVista, etiquetaDeLeccion } from "../estado/lecciones.svelte.js";
  import { INDICE, busqueda } from "../estado/busqueda.svelte.js";

  // Aprender es una ruta de principiante a experto: arriba el buscador y debajo los tres niveles del perfil, en orden. El de la persona va
  // abierto y marcado («Tu nivel»); los demás, plegados y con su contador de vistas. Al buscar, los resultados (términos del glosario y
  // lecciones con su idea clave) ocupan el lugar de la ruta.
  const indice = config.lecciones.indice;
  const et = indice.etiquetas;
  const perfil = Perfil.cargar(config.perfil);
  // Solo se adapta al equipo si la persona respondió de verdad cuál tiene; si se saltó las preguntas, salen todas
  const niveles = rutaPorNiveles(config, perfil.respondidas.includes("equipo") ? perfil.equipo : null);
  const miNivel = nivelDeInicio(config, perfil);
  const vistasDe = (n) => n.lecciones.filter((l) => leccionVista(l.id)).length;
  // Si un nivel tiene lecciones nuevas o actualizadas, su cabecera lo dice (se ve aunque esté plegado): «nueva» antes que «actualizada»
  const novedadDe = (n) => { const e = n.lecciones.map((l) => etiquetaDeLeccion(l.id)); return e.includes("nueva") ? "nueva" : e.includes("actualizada") ? "actualizada" : null; };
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

  <div class="progreso">
    <span>{niveles.reduce((s,n)=>s+vistasDe(n),0)} / {niveles.reduce((s,n)=>s+n.lecciones.length,0)}</span>
    <progress aria-label={indice.titulo} value={niveles.reduce((s,n)=>s+vistasDe(n),0)} max={niveles.reduce((s,n)=>s+n.lecciones.length,0)}></progress>
  </div>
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
      <ol class="lecciones" data-lista="resultados">
        {#each resultado.lecciones as l (l.id)}
          <FilaLeccion leccion={l} detalle={l.idea} rotulo={et.ideaClave} />
        {/each}
      </ol>
    {/if}
  {:else}
    {#each niveles as n (n.id)}
      {@const vistas = vistasDe(n)}
      {@const novedad = novedadDe(n)}
      <details class="nivel" open={n.id === miNivel} data-nivel={n.id}>
        <summary>
          <span class="nivel-cab">
            <span class="nivel-num">{textoNivel(config, n.numero)}</span>
            {#if n.id === miNivel}<span class="nivel-tuyo">{et.tuNivel}</span>{/if}
            {#if novedad}<span class="lec-etq lec-{novedad} nivel-novedad" data-etiqueta={novedad}>{novedad === "nueva" ? et.nueva : et.actualizada}</span>{/if}
          </span>
          <span class="nivel-t">{n.titulo}</span>
          <span class="nivel-sub">{n.subtitulo}</span>
          <span class="nivel-progreso" data-testid={"progreso-" + n.id}>
            <span class="nivel-barra" aria-hidden="true"><span style:width={(n.lecciones.length ? (100 * vistas) / n.lecciones.length : 0) + "%"}></span></span>
            {textoProgreso(config, vistas, n.lecciones.length)}
          </span>
        </summary>
        <ol class="lecciones" data-lista={n.id}>
          {#each n.lecciones as l (l.id)}
            <FilaLeccion leccion={l} detalle={l.resumen} />
          {/each}
        </ol>
      </details>
    {/each}
  {/if}

  <SelectorIdioma />
  <PildoraAviso />
</div>
