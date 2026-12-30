<script>
  import { hoy } from "../estado/hoy.svelte.js";
  import { horaCercana } from "../nucleo/comparacion.js";
  import { txt } from "../nucleo/salida.js";
  import { pct } from "../nucleo/formato.js";

  let { hora } = $props();
  const tiempo = $derived(hora ? horaCercana(hoy.prev.horas,hora) : null);
</script>

{#if tiempo}
  <dl class="condiciones" aria-label={txt("Tiempo en la hora más cercana al evento","Weather at the hour closest to the event")}>
    <div><dt>{txt("Nubes","Clouds")}</dt><dd>{Number.isFinite(tiempo.total)?pct(tiempo.total):"—"}</dd></div>
    <div><dt>{txt("Prob. lluvia","Rain chance")}</dt><dd>{Number.isFinite(tiempo.prob)?pct(tiempo.prob):"—"}</dd></div>
    <div><dt>{txt("Viento","Wind")}</dt><dd>{Number.isFinite(tiempo.viento)?Math.round(tiempo.viento)+" km/h":"—"}</dd></div>
  </dl>
{/if}
<style>
  .condiciones{display:flex;flex-wrap:wrap;gap:7px 0;margin:14px 0 0;padding:13px 0 0;border-top:1px solid var(--linea);font-variant-numeric:tabular-nums}
  .condiciones div{flex:1 1 4.7rem;text-align:center;padding:0 2px}
  .condiciones div+div{border-left:1px solid var(--linea)}
  dt{font-size:.84rem;color:var(--suave)}
  dd{margin:0;font-weight:700;font-size:1.04rem}
</style>
