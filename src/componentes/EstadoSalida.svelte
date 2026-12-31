<script>
  import { txt } from "../nucleo/salida.js";
  let { estado } = $props();
  const realizada = $derived(estado==="realizada");
</script>

{#if realizada || estado==="planificada"}
  <span class="estado-salida" class:realizada>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {#if realizada}
        <circle cx="12" cy="12" r="10"/><path d="m7 12 3 3 7-7"/>
      {:else}
        <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>
      {/if}
    </svg>
    {realizada ? txt("Realizada","Completed") : txt("Planificada","Planned")}
  </span>
{/if}

<style>
  .estado-salida {display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:4px 9px;border-radius:20px;
    background:var(--lila);color:var(--acento);font:700 .88rem/1.3 var(--cuerpo);vertical-align:middle}
  .realizada {background:var(--verde-fondo);color:var(--verde)}
  svg {flex:none}
</style>
