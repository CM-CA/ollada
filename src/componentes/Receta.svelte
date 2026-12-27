<script>
  import {equipo,txt} from "../nucleo/salida.js";
  import { config } from "../estado/datos.js";
  import { hoy, abrirAsistente, elegirTripode, resumenEquipo } from "../estado/hoy.svelte.js";
  import * as Perfil from "../nucleo/perfil.js";
  import { construir } from "../nucleo/recetas.js";
  import { leccionPorId, etiquetaMinutos } from "../nucleo/lecciones.js";
  import {ajustesDeToma} from "../nucleo/toma.js";
  import AjustesToma from "./AjustesToma.svelte";
  import { t } from "../idioma/index.js";
  import ConTerminos from "./ConTerminos.svelte";

  let { g, nivel, iluminacion=1, imagenLuna=null } = $props();

  const T = config.recetas.comun;
  const detalle=$derived(equipo(hoy.perfil));
  const toma=$derived(ajustesDeToma(hoy.perfil,detalle,g.id,hoy,iluminacion));
  const efectivo=$derived.by(()=>{
    const perfil=Perfil.efectivo(hoy.perfil,hoy.tripodeHoy);
    if(toma) {
      perfil.lente=toma.equivalente>=105?"tele":"angular";
      perfil.tripode=toma.tripode?"si":"no";
    }
    return perfil;
  });
  const receta=$derived(construir(config,g.id,efectivo,nivel));
  const titulo=$derived(toma?txt("Ajustes para tu cámara","Settings for your camera"):receta?.titulo);
  // La lección a la que enlaza la receta (solo las de cámara llevan una)
  const leccion = $derived(receta && receta.leccion ? leccionPorId(config, receta.leccion) : null);
  const sinPerfil = $derived(!hoy.perfil || !Perfil.estaConfigurado(hoy.perfil));
</script>

{#if sinPerfil}
  <section class="invitacion">
    <p><strong id="resumenEquipo">{t("receta.sinConfigurar")}</strong> · {t("receta.cuentame")}</p>
    <button type="button" id="editarEquipo" data-accion="equipo" class="principal" onclick={() => abrirAsistente(false)}>{t("receta.configurar")}</button>
  </section>
{:else if receta}
  <details class="receta" id="receta" bind:open={hoy.recetaAbierta}>
    <summary>
      {#if g.id==="luna"}
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0"/></svg>
        <span class="receta-texto">{txt("Ajustes de cámara","Camera settings")}</span>
      {:else}
        <span class="receta-texto">{t("receta.ver", { titulo })}</span>
      {/if}
    </summary>
    {#if toma}
      <AjustesToma {toma} {detalle} {imagenLuna}/>
    {:else}
      {#if hoy.perfil.equipo==="camara"}
        <p>{txt("Añade la focal de un objetivo para personalizar estos ajustes.","Add a lens focal length to personalise these settings.")}</p>
      {/if}
      <p id="resumenEquipo">{#if hoy.perfil.equipo==="camara" && detalle.modelo}{detalle.modelo} · {/if}{resumenEquipo()}</p>
      <button type="button" id="editarEquipo" class="enlace" onclick={() => abrirAsistente(false)}>{t("receta.editar")}</button>
      {#if hoy.perfil.tripode === "aveces"}
        <div class="tripode" role="group" aria-label={T.tripodeHoy.pregunta}>
          <span>{T.tripodeHoy.pregunta}:</span>
          <button type="button" data-tripode="si" aria-pressed={hoy.tripodeHoy === "si"} onclick={() => elegirTripode("si")}>{T.tripodeHoy.si}</button>
          <button type="button" data-tripode="no" aria-pressed={hoy.tripodeHoy !== "si"} onclick={() => elegirTripode("no")}>{T.tripodeHoy.no}</button>
        </div>
      {/if}
    {/if}
    {#if receta.segunSemaforo}
      <p class="consejo"><ConTerminos texto={receta.segunSemaforo} /></p>
    {/if}
    {#if !toma}
      {#if receta.buscar}
        <h2>{T.titulos.buscar}</h2>
        <p id="buscar-hoy"><ConTerminos texto={receta.buscar} /></p>
      {/if}
      <h2>{T.titulos.pasos}</h2>
      <ol>
        {#each receta.pasos as paso}
          <li><strong>{paso.titulo}.</strong> <ConTerminos texto={paso.texto} /></li>
        {/each}
      </ol>
    {/if}
    {#if leccion}
      <a class="aprende-por-que" href="#/aprender/{leccion.id}">
        <span>
          <span class="apq-t">{config.lecciones.indice.etiquetas.aprendePorQue}</span>
          <span class="apq-s">{leccion.titulo} · <span class="sin-corte">{etiquetaMinutos(config, leccion.minutos)}</span></span>
        </span>
        <span aria-hidden="true">›</span>
      </a>
    {/if}
    {#if !toma && receta.nota}
      <p class="consejo"><ConTerminos texto={receta.nota} /></p>
    {/if}
    <h2>{T.titulos.avisos}</h2>
    {#each receta.avisos as aviso}
      <p class="aviso-fijo">⚠ <ConTerminos texto={aviso} /></p>
    {/each}
  </details>
{/if}
