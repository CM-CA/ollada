<script module>
  // La primera vez que se abre Hoy (al cargar la página) el foco se queda donde está; al volver desde otra pantalla va al título
  let vecesAbierta = 0;
</script>

<script>
  import { onMount, onDestroy, untrack } from "svelte";
  import { ponerTitulo } from "../estado/titulo.js";
  import { hoy, arrancar, elegirPestana, elegirDia } from "../estado/hoy.svelte.js";
  import Cabecera from "../componentes/Cabecera.svelte";
  import SelectorLugar from "../componentes/SelectorLugar.svelte";
  import Asistente from "../componentes/Asistente.svelte";
  import Pestanas from "../componentes/Pestanas.svelte";
  import Dias from "../componentes/Dias.svelte";
  import Panel from "../componentes/Panel.svelte";
  import Reglas from "../componentes/Reglas.svelte";
  import PildoraAviso from "../componentes/PildoraAviso.svelte";
  import { crudo } from "../idioma/index.js";
  import { trozosDePlantilla } from "../nucleo/formato.js";
  import AvisoSinConexion from "../componentes/AvisoSinConexion.svelte";
  import SinPrevision from "../componentes/SinPrevision.svelte";

  import {resolverPlan} from "../nucleo/planMapa.js";
  import {txt} from "../nucleo/salida.js";
  import { planDisponible, guardarPlan, anunciarGuardado } from "../estado/diario.js";

  let presente = true;
  onDestroy(() => { presente = false; });
  let guardando = $state(false);
  let errorPlan = $state("");
  let disponible = $derived(planDisponible());
  async function guardarEnDiario() {
    if (guardando || !disponible) return;
    guardando = true;
    errorPlan = "";
    try {
      const resultado = await guardarPlan();
      if (!presente) return;
      anunciarGuardado(resultado);
      location.hash = "#/diario";
    } catch {
      errorPlan = txt("No se pudo guardar la salida. Revisa el almacenamiento y vuelve a intentarlo.", "Could not save the outing. Check storage and try again.");
    } finally { guardando = false; }
  }

  let aviso=$state(null);
  $effect(()=>{
    const destino=resolverPlan(hoy.planMapa,hoy.listas,hoy.pestana);
    if(!destino)return;
    untrack(()=>{
      hoy.planMapa=null;
      elegirPestana(destino.pestana);
      elegirDia(destino.indice);
      aviso=destino.sinFecha?hoy.pintado:null;
    });
  });
  onMount(() => {
    arrancar();
    ponerTitulo(null);
    if (vecesAbierta++ > 0) { window.scrollTo(0, 0); document.querySelector("header.cabecera h1")?.focus({ preventScroll: true }); }
  });
</script>

<Cabecera />

<div class="cuerpo">
  <SelectorLugar />
  {#if !hoy.selectorAbierto}<Asistente />{/if}
  {#if !hoy.asistente && !hoy.selectorAbierto}

    <Pestanas />
    <AvisoSinConexion />
    {#if aviso===hoy.pintado}
      <p role="status">{txt("No hay previsión para la fecha del mapa. Se muestra la primera fecha disponible.","No forecast for the map date. Showing the first available date.")}</p>
    {/if}
    {#if hoy.pestana!=="luna"}<Dias />{/if}
    <SinPrevision />
    <Panel />
    {#if hoy.pestana==="luna"}<Dias />{/if}

    {#if hoy.prev}
      <Reglas />
      {#if !hoy.sinConexion && !hoy.consultando}<p class="fuente">{hoy.estado} · <a href="https://open-meteo.com/">Open-Meteo</a></p>{/if}
    {/if}
    {#if hoy.lugar}
      <section class="guardar-plan">
        <button type="button" class="principal" data-testid="guardar-plan-diario"
                disabled={guardando || !disponible} onclick={guardarEnDiario}>
          {guardando ? txt("Guardando…","Saving…") : txt("Guardar salida en el diario","Save outing to journal")}
        </button>
        {#if errorPlan || !disponible}
          <p role="status">{errorPlan || txt("Selecciona un lugar, una fecha y una escena con previsión.","Select a place, date and scene with a forecast.")}</p>
        {/if}
      </section>
    {/if}
  {/if}
  <details class="informacion">
    <summary>{txt("Fuentes y privacidad","Sources and privacy")}</summary>

    <p class="pie">{#each trozosDePlantilla(crudo("hoy.pie"), { enlace: "Open-Meteo" }, ["enlace"]) as tr}{#if tr.negrita}<a href="https://open-meteo.com/">{tr.texto}</a>{:else}{tr.texto}{/if}{/each}</p>
    <PildoraAviso />
  </details>
</div>

<style>
  .guardar-plan {margin:18px 0;padding:16px;border:1px solid var(--borde);border-radius:14px;background:var(--tarjeta)}
  .guardar-plan button {width:100%;min-height:48px;font:inherit;font-weight:700;cursor:pointer}
  .guardar-plan button:disabled {opacity:.6;cursor:not-allowed}
  .guardar-plan p {margin:8px 0 0;color:var(--texto);font-size:.9rem}
</style>
