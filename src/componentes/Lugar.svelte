<script>
  import { hoy, alternarSelector } from "../estado/hoy.svelte.js";
  import { nombreVisible } from "../nucleo/lugar.js";
  import { t } from "../idioma/index.js";
</script>

<!-- La pastilla del lugar, sobre el cielo. Al pulsarla se abre el selector (SelectorLugar), justo debajo de la cabecera. -->
<button type="button" id="cambiar" class="lugar" aria-expanded={hoy.selectorAbierto} aria-controls="selector" onclick={alternarSelector}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="var(--acento)" stroke-width="2" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/></svg><span id="nombreLugar">{nombreVisible(hoy.nombreLugar) || t("lugar.buscando")}</span><span class="solo-lector"> {t("lugar.cambiar")}</span><span class="flecha" aria-hidden="true">▾</span></button>
