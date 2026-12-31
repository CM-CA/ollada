<script module>
  // La primera vez que se abre Hoy (al cargar la página) el foco se queda donde está; al volver desde otra pantalla va al título
  let vecesAbierta = 0;
</script>

<script>
  import { onMount, untrack } from "svelte";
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
  import { planDisponible } from "../estado/diario.js";
  import SalidaPlan from "../componentes/SalidaPlan.svelte";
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
      <p role="status">{txt("No hay previsión para la fecha elegida. Se muestra la primera fecha disponible.","No forecast for the selected date. Showing the first available date.")}</p>
    {/if}
    {#if hoy.pestana!=="luna"}<Dias />{/if}
    <SalidaPlan>
      {#snippet children(accionSalida,planSalida)}
        <Panel {accionSalida} {planSalida} />
      {/snippet}
    </SalidaPlan>
    <SinPrevision />
    {#if hoy.pestana==="luna"}<Dias />{/if}

    {#if hoy.lugar && !hoy.sinPrevision && !planDisponible()}
      <p role="status">{txt("Selecciona un lugar, una fecha y una escena con previsión.","Select a place, date and scene with a forecast.")}</p>
    {/if}
    {#if hoy.prev}
      <Reglas />
      {#if !hoy.sinConexion && !hoy.consultando}<p class="fuente">{hoy.estado} · <a href="https://open-meteo.com/">Open-Meteo</a></p>{/if}
    {/if}
  {/if}
  <details class="informacion">
    <summary>{txt("Fuentes y privacidad","Sources and privacy")}</summary>

    <p class="pie">{#each trozosDePlantilla(crudo("hoy.pie"), { enlace: "Open-Meteo" }, ["enlace"]) as tr}{#if tr.negrita}<a href="https://open-meteo.com/">{tr.texto}</a>{:else}{tr.texto}{/if}{/each}</p>
    <PildoraAviso />
  </details>
</div>
