<script>
  import { hoy, generoActual, listaActual, elegirDia, indiceActual, itemActual, resultadoActual } from "../estado/hoy.svelte.js";
  import { avisoPanel } from "../nucleo/avisoPanel.js";
  import { txt } from "../nucleo/salida.js";
  import { t,locale } from "../idioma/index.js";
  import PanelPuntos from "./PanelPuntos.svelte";
  import PanelNocturno from "./PanelNocturno.svelte";

  // Cada motor de cálculo tiene su panel: sirve para cualquier género que use ese motor
  const PANELES = { "puntos-ventana": PanelPuntos, "mejor-hora-nocturna": PanelNocturno };

  let { accionSalida, planSalida } = $props();
  const g = $derived(generoActual());
  const lista = $derived(listaActual());
  // Lo que oye el lector de pantalla al cambiar de pestaña o de día: una frase, no el panel entero (que se lee bajando por él)
  const aviso = $derived(hoy.vistaLista ? avisoPanel({ g, planSalida, item: itemActual(), r: resultadoActual(), prev: hoy.prev, ahora: hoy.ahora }) : "");
</script>

<div class="panel" class:plan-lunar={hoy.pestana==="luna"} id="panel" role="tabpanel" aria-labelledby={hoy.pestana ? "tab-" + hoy.pestana : undefined} hidden={!hoy.vistaLista}>
  {#if hoy.vistaLista && g}
    {#if hoy.pestana==="luna" && lista.length}
      <div class="dia-lunar">
        <button aria-label={txt("Noche anterior","Previous night")} disabled={indiceActual()===0} onclick={()=>elegirDia(indiceActual()-1)}>‹</button>
        <strong>{new Date(itemActual().fecha+"T12:00:00").toLocaleDateString(locale,{weekday:"long",day:"numeric",month:"long"})}</strong>
        <button aria-label={txt("Noche siguiente","Next night")} disabled={indiceActual()===lista.length-1} onclick={()=>elegirDia(indiceActual()+1)}>›</button>
      </div>
    {/if}
    {#key hoy.pintado}
      {#if lista.length}
        {@const Contenido = PANELES[g.motor]}
        <Contenido {planSalida} {accionSalida} {g} item={lista[indiceActual()]} />
      {:else}
        <p>{t("panel.sinPrevision")}</p>
      {/if}
    {/key}
  {/if}
</div>
<p class="solo-lector" id="aviso-panel" role="status">{aviso}</p>
