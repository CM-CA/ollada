<script>
  import { hoy, hmLugar } from "../estado/hoy.svelte.js";
  import { fechaLugar } from "../nucleo/dias.js";
  import { tituloDeLaLuz } from "../nucleo/franja.js";
  import { t } from "../idioma/index.js";

  // «La luz de hoy»: la franja de la hora dorada a la hora azul, con la puesta en el cambio de color y, si es hoy y estamos
  // dentro, un marcador «●» donde estamos ahora. `luz` es lo que devuelve franja() (el que la usa ya sabe que no es null).
  //
  // Como las barras de nubes, los bloques son texto «█» y el color va en el color del texto, no en un fondo: los navegadores
  // que oscurecen las webs por su cuenta aplastan los fondos pero respetan el texto. La franja es solo visual (aria-hidden);
  // lo que cuenta lo dicen las tres horas de debajo, que son texto normal.
  import { txt } from "../nucleo/salida.js";
  let { item, principio, fin, alAmanecer, luz } = $props();

  const titulo = $derived(tituloDeLaLuz(item.fecha, fechaLugar(hoy.ahora, hoy.prev), fechaLugar(hoy.ahora + 24 * 3600000, hoy.prev)));
  const color = (b) => b.tramo === "dia"
    ? `color-mix(in srgb, var(--sol) ${Math.round(b.mezcla)}%, var(--oro))`
    : `color-mix(in srgb, var(--azul-hora) ${Math.round(b.mezcla)}%, var(--violeta))`;
</script>

<section class="luz-de-hoy">
  <h2 class="solo-lector">{titulo}</h2>
  <div class="franja" aria-hidden="true">
    <div class="bloques">{#each luz.bloques as b}<span style:color={color(alAmanecer ? {tramo:b.tramo==="dia"?"noche":"dia",mezcla:1-b.mezcla}:b)}>█</span>{/each}</div>
    {#if luz.ahora !== null}<i class="ahora" style:left="{luz.ahora * 100}%">●</i>{/if}
  </div>
  <div class="horas">
    <div><b>{hmLugar(principio)}</b>{alAmanecer?txt("Hora azul","Blue hour"):t("luz.horaDorada")}</div>
    <div><b>{hmLugar(item.evento)}</b>{alAmanecer?txt("Salida del sol","Sunrise"):t("luz.puesta")}</div>
    <div><b>{hmLugar(fin)}</b>{alAmanecer?txt("Fin hora dorada","Golden hour ends"):t("luz.horaAzul")}</div>
  </div>
</section>
