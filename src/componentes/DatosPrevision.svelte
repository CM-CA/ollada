<script>
  import { hoy } from "../estado/hoy.svelte.js";
  import { t } from "../idioma/index.js";

  // «Ver los datos de la previsión»: los números del panel, plegados tras la receta. Empiezan cerrados y, abiertos, siguen así
  // al cambiar de día o de pestaña (hoy.datosAbiertos). Dentro va «Qué pesa en la nota» y, debajo, lo que pone cada panel.
  let { children } = $props();
</script>

<details class="datos" id="datos" bind:open={hoy.datosAbiertos}>
  <summary>{t("panel.verDatos")}</summary>
  <h2>{t("panel.quePesa")}</h2>
  {@render children()}
</details>
