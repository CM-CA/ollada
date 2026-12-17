<script>
  import { hoy, generoActual, listaActual, indiceActual, itemActual, resultadoActual } from "../estado/hoy.svelte.js";
  import { avisoPanel } from "../nucleo/avisoPanel.js";
  import { t } from "../idioma/index.js";
  import PanelPuntos from "./PanelPuntos.svelte";
  import PanelNocturno from "./PanelNocturno.svelte";

  // Cada motor de cálculo tiene su panel: sirve para cualquier género que use ese motor
  const PANELES = { "puntos-ventana": PanelPuntos, "mejor-hora-nocturna": PanelNocturno };

  const g = $derived(generoActual());
  const lista = $derived(listaActual());
  // Lo que oye el lector de pantalla al cambiar de pestaña o de día: una frase, no el panel entero (que se lee bajando por él)
  const aviso = $derived(hoy.vistaLista ? avisoPanel({ g, item: itemActual(), r: resultadoActual(), prev: hoy.prev, ahora: hoy.ahora }) : "");
</script>

<section class="panel" id="panel" role="tabpanel" aria-labelledby={hoy.pestana ? "tab-" + hoy.pestana : undefined} hidden={!hoy.vistaLista}>
  {#if hoy.vistaLista && g}
    {#key hoy.pintado}
      {#if lista.length}
        {@const Contenido = PANELES[g.motor]}
        <Contenido {g} item={lista[indiceActual()]} />
      {:else}
        <p>{t("panel.sinPrevision")}</p>
      {/if}
    {/key}
  {/if}
</section>
<p class="solo-lector" id="aviso-panel" role="status">{aviso}</p>
