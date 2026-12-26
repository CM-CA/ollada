<script>
  import {txt} from '../nucleo/salida.js';
  import { onMount } from "svelte";
  import { ponerTitulo } from "../estado/titulo.js";
  import { config } from "../estado/datos.js";
  import { rutaPorNiveles, nivelDeInicio, textoNivel, textoProgreso, textoResultados, textoSinResultados } from "../nucleo/lecciones.js";
  import {hoy} from "../estado/hoy.svelte.js";
  import * as Perfil from "../nucleo/perfil.js";
  import { buscar } from "../nucleo/busqueda.js";
  import FilaLeccion from "../componentes/FilaLeccion.svelte";
  import { leccionVista, etiquetaDeLeccion } from "../estado/lecciones.svelte.js";
  import { INDICE, busqueda } from "../estado/busqueda.svelte.js";

  // Aprender es una ruta de principiante a experto: arriba el buscador y debajo los tres niveles del perfil, en orden. El de la persona va
  // marcado («Tu nivel»). Cada nivel tiene su contador y se despliega a demanda. Los resultados (términos del glosario y
  // lecciones con su idea clave) ocupan el lugar de la ruta.
  const indice = config.lecciones.indice;
  const et = indice.etiquetas;
  const perfil = hoy.perfil || Perfil.cargar(config.perfil);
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
  const todas=niveles.flatMap(n=>n.lecciones);
  const curso=niveles.find(n=>n.id===miNivel)??niveles[0];
  const siguiente=$derived(curso.lecciones.find(l=>!leccionVista(l.id))??todas.find(l=>!leccionVista(l.id))??todas[0]);
  const vistasTotal=$derived(niveles.reduce((s,n)=>s+vistasDe(n),0));
</script>

<div class="pagina">
  <h1 class="apr-titulo" tabindex="-1" bind:this={titulo}>{indice.titulo}</h1>
  <div class="buscador" role="search">
    <label class="solo-lector" for="buscar-aprender">{et.buscar}</label>
    <input id="buscar-aprender" type="search" bind:this={campo} bind:value={busqueda.consulta} placeholder={et.buscarAyuda}
      autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" onkeydown={alTeclear} />
    {#if busqueda.consulta}
      <button type="button" class="borrar-busqueda" aria-label={et.borrarBusqueda} onclick={borrar}><span aria-hidden="true">×</span></button>
    {/if}
  </div>

  {#if !resultado.activa && siguiente}
    <a class="continuar" href={"#/aprender/"+siguiente.id}>
      <div class="olas" aria-hidden="true"></div>
      <span class="avance">
        <span class="iniciar">{vistasTotal===todas.length?txt("Repasar","Review"):vistasTotal?txt("Continuar","Continue"):txt("Empezar","Get started")}</span>
        <span>{Math.round(vistasTotal*100/todas.length)} %</span>
      </span>
      <b>{siguiente.titulo}</b>
      <progress class="avanceBarra" aria-label={indice.titulo} value={vistasTotal} max={todas.length}></progress>
    </a>
  {/if}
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
      <details class="nivel" open={false} data-nivel={n.id}>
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

</div>

<style>
.buscador{margin-bottom:14px}
.continuar{position:relative;display:grid;min-height:156px;align-content:end;gap:10px;padding:18px;border-radius:16px;isolation:isolate;overflow:hidden;text-decoration:none;color:white;background:#1a2539;margin:0 0 18px}
.olas{position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,#060d20fa,#08142990 72%,#14254042),url('../portadas/curso.webp') 50% 23.7% / 324.05% auto}
.continuar b{font-size:clamp(1.28rem,4vw,1.65rem);line-height:1.18}
.avance{display:flex;justify-content:space-between;align-items:center;gap:14px;font-weight:750;color:#efe6ff;line-height:1.2}
.iniciar{color:#fff;text-decoration:underline;text-underline-offset:4px}
.avanceBarra{width:100%;display:block;height:6px;border:none;border-radius:6px;overflow:hidden;accent-color:var(--acento);margin:2px 0 0}
.avanceBarra::-webkit-progress-bar{background:#ffffff55}
.avanceBarra::-webkit-progress-value{background:var(--acento)}
details.nivel>summary{border-color:var(--linea)}
.nivel-t{font-size:1.23rem;font-weight:750}
.nivel-sub{font-size:.94rem}
.nivel-tuyo{background:var(--lila);color:var(--acento)}
@media(max-width:350px){.continuar{padding:14px}}
</style>
