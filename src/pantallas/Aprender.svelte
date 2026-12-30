<script>
  import {txt} from '../nucleo/salida.js';
  import { portada } from "../portadas/index.js";
  import { onMount } from "svelte";
  import { ponerTitulo } from "../estado/titulo.js";
  import { config } from "../estado/datos.js";
  import { rutaPorNiveles, nivelDeInicio, recomendacion, etiquetaMinutos, textoNivel, textoProgreso, textoResultados, textoSinResultados } from "../nucleo/lecciones.js";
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

  const paso = $derived(recomendacion(niveles, miNivel, leccionVista));
  const acciones = {
    empezar: txt("Empezar", "Get started"),
    continuar: txt("Continuar", "Continue"),
    repasar: txt("Repasar", "Review")
  };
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

  {#if !resultado.activa && paso}
    <a class="continuar" href={"#/aprender/"+paso.leccion.id}>
      <img class="imagen-curso" src={portada(paso.leccion.id)} alt=""/>
      <span class="avance">
        <span>{paso.nivel.titulo}</span>
        <span class="duracion">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>
          </svg>
          {etiquetaMinutos(config, paso.leccion.minutos)}
        </span>
      </span>
      <b>{paso.leccion.titulo}</b>
      <span class="iniciar">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>
        </svg>
        {acciones[paso.accion]}
      </span>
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
      <details class="nivel" class:propio={n.id===miNivel} open={false} data-nivel={n.id}>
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
.continuar{position:relative;display:grid;grid-template-columns:minmax(0,1fr);align-content:end;gap:12px;padding:16px;border-radius:16px;isolation:isolate;overflow:hidden;text-decoration:none;color:white;background:#1a2539;margin:0 0 18px}
.imagen-curso,.continuar::before{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
.imagen-curso{object-fit:cover;object-position:right bottom;z-index:-2}
.continuar::before{content:"";background:linear-gradient(65deg,#060d20f2,#081429ad 70%,#142540aa)}
.continuar b{font-size:clamp(1.35rem,4vw,1.7rem);line-height:1.2;text-wrap:balance}
.avance{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 12px;font-weight:700;line-height:1.25}
.duracion,.iniciar{display:flex;align-items:center;justify-content:center;gap:7px}
.duracion{font-size:.94rem}
.iniciar{min-height:48px;color:var(--fondo);background:var(--acento);border-radius:12px;font-weight:800;line-height:1.25;padding:10px}
.continuar:focus-visible{outline:3px solid var(--acento);outline-offset:3px}
.continuar:hover .iniciar{background:#d6bcff}
.continuar svg{flex:none}
details.nivel>summary{border-color:var(--linea)}
details.propio>summary{border-color:var(--acento)}
.nivel-progreso{flex-wrap:wrap;row-gap:4px}
.nivel-t{font-size:1.23rem;font-weight:750}
.nivel-sub{font-size:.94rem}
.nivel-tuyo{background:var(--lila);color:var(--acento)}
@media(max-width:350px){.continuar{padding-inline:14px}}
/* Las fotos de las lecciones llevan la firma en la parte inferior derecha. */
.continuar{padding-bottom:clamp(25px,3.8vw,34px)}
</style>
