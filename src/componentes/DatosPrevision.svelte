<script>
  import { t } from "../idioma/index.js";
  import { hoy } from "../estado/hoy.svelte.js";
  let { children } = $props();
</script>

<details class="datos" id="datos" bind:open={hoy.datosAbiertos}>
  <summary>{t("panel.quePesa")}</summary>
  {@render children()}
</details>
