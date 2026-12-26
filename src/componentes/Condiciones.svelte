<script>
  import { hoy, hmLugar } from "../estado/hoy.svelte.js";
  import { horaCercana, llegadaSugerida } from "../nucleo/comparacion.js";
  import { txt } from "../nucleo/salida.js";
  import { fechaLugar } from "../nucleo/dias.js";
  import { pct } from "../nucleo/formato.js";

  let { r, hora, inicio=hora, fecha=null } = $props();
  const tiempo = $derived(hora ? horaCercana(hoy.prev.horas,hora) : null);
  const llegada = $derived(!hoy.sinConexion && llegadaSugerida(r,inicio,hoy.ahora));
</script>

{#if llegada}
  <p class="llegada">
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
    {txt("Llega a las","Arrive at")} <b>{hmLugar(llegada)}{fecha && fechaLugar(llegada,hoy.prev)>fecha ? " ⁺¹":""}</b>
  </p>
{/if}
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
  .llegada{margin:10px 0 0;display:flex;align-items:center;gap:5px;font-size:.95rem;color:var(--suave)}
  .llegada b{color:var(--texto)}
</style>
