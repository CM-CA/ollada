<script>
  import {equipo,txt} from "../nucleo/salida.js";
  import { config } from "../estado/datos.js";
  import { hoy, abrirAsistente, elegirTripode, elegirObjetivo, resumenEquipo } from "../estado/hoy.svelte.js";
  import * as Perfil from "../nucleo/perfil.js";
  import { construir } from "../nucleo/recetas.js";
  import { leccionPorId, etiquetaMinutos } from "../nucleo/lecciones.js";
  import { t } from "../idioma/index.js";
  import ConTerminos from "./ConTerminos.svelte";

  // La receta del género elegido, adaptada al equipo y al semáforo de ese día. Lleva el resumen del equipo y el botón para editarlo:
  // el equipo no tiene tarjeta propia. Sin el equipo configurado no se muestra la receta (se invita a configurarlo): una receta
  // de móvil para quien tiene una cámara no sirve.
  let { g, nivel } = $props();

  const T = config.recetas.comun;
  const receta = $derived(construir(config, g.id, Perfil.efectivo(hoy.perfil, hoy.tripodeHoy, hoy.objetivoHoy), nivel));
  // Con teleobjetivo y otro objetivo, hay que saber cuál se lleva hoy: cambia la receta (paisaje o detalles)
  const variosObjetivos = $derived(Perfil.variosObjetivos(hoy.perfil));
  // La lección a la que enlaza la receta (solo las de cámara llevan una)
  const leccion = $derived(receta && receta.leccion ? leccionPorId(config, receta.leccion) : null);
  const sinPerfil = $derived(!hoy.perfil || !Perfil.estaConfigurado(hoy.perfil));
  // Para qué nivel está explicada (principiante, medio o experto): el texto de la opción elegida en la pregunta «nivel»
  const nivelDeLaReceta = $derived.by(() => {
    const q = config.perfil.preguntas.find((x) => x.id === "nivel");
    const o = q && q.opciones.find((x) => x.id === hoy.perfil.nivel);
    return o ? (o.resumen || o.texto).toLowerCase() : "";
  });
</script>

{#if sinPerfil}
  <section class="invitacion">
    <p><strong id="resumenEquipo">{t("receta.sinConfigurar")}</strong> · {t("receta.cuentame")}</p>
    <button type="button" id="editarEquipo" data-accion="equipo" class="principal" onclick={() => abrirAsistente(false)}>{t("receta.configurar")}</button>
  </section>
{:else if receta}
  {#if hoy.perfil.equipo==="camara"}
    {@const d=equipo(hoy.perfil)}
    {@const tele=Perfil.efectivo(hoy.perfil,hoy.tripodeHoy,hoy.objetivoHoy).lente==="tele"}
    {#if tele || hoy.perfil.objetivos.includes("kit")}
      <div class="ajustes">
        <b>{d.modelo || txt("Cámara","Camera")} · {tele?"Tele":"Kit"} {tele?d.tele:d.kit} mm</b>
        <div>{g.motor==="mejor-hora-nocturna" ? txt("Luna llena · ISO 100 · f/11 · 1/125 s","Full Moon · ISO 100 · f/11 · 1/125 s") : txt("Punto de partida · f/8 · ISO 100 · velocidad automática","Start at f/8 · ISO 100 · auto shutter")}</div>
      </div>
    {/if}
  {/if}
  <details class="receta" id="receta" bind:open={hoy.recetaAbierta}>
    <summary>
      <span class="receta-texto">{t("receta.ver", { titulo: receta.titulo })}<small id="resumenEquipo">{resumenEquipo()}</small>{#if nivelDeLaReceta}<small class="nivel-receta">{t("receta.explicadaPara", { nivel: nivelDeLaReceta })}</small>{/if}</span>
    </summary>
    <button type="button" id="editarEquipo" class="enlace" onclick={() => abrirAsistente(false)}>{t("receta.editar")}</button>
    {#if hoy.perfil.tripode === "aveces"}
      <div class="tripode" role="group" aria-label={T.tripodeHoy.pregunta}>
        <span>{T.tripodeHoy.pregunta}:</span>
        <button type="button" data-tripode="si" aria-pressed={hoy.tripodeHoy === "si"} onclick={() => elegirTripode("si")}>{T.tripodeHoy.si}</button>
        <button type="button" data-tripode="no" aria-pressed={hoy.tripodeHoy !== "si"} onclick={() => elegirTripode("no")}>{T.tripodeHoy.no}</button>
      </div>
    {/if}
    {#if variosObjetivos}
      <div class="tripode objetivo-hoy" role="group" aria-label={T.objetivoHoy.pregunta}>
        <span>{T.objetivoHoy.pregunta}:</span>
        <button type="button" data-objetivo="angular" aria-pressed={hoy.objetivoHoy !== "tele"} onclick={() => elegirObjetivo("angular")}>{T.objetivoHoy.angular}</button>
        <button type="button" data-objetivo="tele" aria-pressed={hoy.objetivoHoy === "tele"} onclick={() => elegirObjetivo("tele")}>{T.objetivoHoy.tele}</button>
      </div>
    {/if}
    {#if receta.segunSemaforo}
      <p class="consejo"><ConTerminos texto={receta.segunSemaforo} /></p>
    {/if}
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
    {#if leccion}
      <a class="aprende-por-que" href="#/aprender/{leccion.id}">
        <span>
          <span class="apq-t">{config.lecciones.indice.etiquetas.aprendePorQue}</span>
          <span class="apq-s">{leccion.titulo} · <span class="sin-corte">{etiquetaMinutos(config, leccion.minutos)}</span></span>
        </span>
        <span aria-hidden="true">›</span>
      </a>
    {/if}
    {#if receta.nota}
      <p class="consejo"><ConTerminos texto={receta.nota} /></p>
    {/if}
    <h2>{T.titulos.avisos}</h2>
    {#each receta.avisos as aviso}
      <p class="aviso-fijo">⚠ <ConTerminos texto={aviso} /></p>
    {/each}
  </details>
{/if}
