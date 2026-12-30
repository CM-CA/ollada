<script>
  import { txt } from "../nucleo/salida.js";
  import { horaDelPlan } from "../nucleo/referenciaPlan.js";
  let { plan } = $props();
  const hora = $derived(horaDelPlan(plan));
  const unidad = (x, u) => Number.isFinite(x) ? Math.round(x)+"\u00a0"+u : "—";
</script>
<div class="prevision">
    <strong>{txt("Previsión de Ollada","Ollada forecast")}</strong>
    <p>{plan.titulo}{hora ? " · "+hora : ""}</p>
    {#if plan.guardada}<small>{txt("Última previsión guardada","Last saved forecast")}</small>{/if}
    {#if [plan.nubes,plan.lluvia,plan.viento].some(Number.isFinite)}
      <dl>
        <div><dt>{txt("Nubes","Cloud cover")}</dt><dd>{unidad(plan.nubes,"%")}</dd></div>
        <div><dt>{txt("Prob. lluvia","Rain chance")}</dt><dd>{unidad(plan.lluvia,"%")}</dd></div>
        <div><dt>{txt("Viento","Wind")}</dt><dd>{unidad(plan.viento,"km/h")}</dd></div>
      </dl>
    {/if}
    {#if plan.equipo}<small>{txt("Equipo previsto","Planned gear")}</small><div>{[plan.equipo,plan.objetivo].filter(Boolean).join(" · ")}</div>{/if}
    {#if plan.sugerencia}<small>{txt("Ajustes sugeridos","Suggested settings")}</small><div>{plan.sugerencia}</div>{/if}
  </div>
<style>
  p {color:var(--acento);font-weight:700;margin:5px 0 10px}
  small {margin-top:8px;display:block;color:var(--suave);font-size:.92rem}
  strong {font-size:1.16rem;font-weight:800}
  .prevision dl {display:grid;grid-template-columns:repeat(3,1fr);margin:12px 0}
  .prevision dt {font-size:.85rem;color:var(--suave)}
  .prevision dd {margin:2px 0;font-weight:700}
</style>
