<script>
  import { txt } from "../nucleo/salida.js";
  import { locale } from "../idioma/index.js";
  import { modeloReal, tipoEquipo, soloEquipoPrevisto } from "../nucleo/captura.js";

  let { salida, compacto = false } = $props();
  const fecha = $derived(salida.fechaToma && salida.fechaToma !== salida.fecha
    ? new Date(salida.fechaToma+"T12:00:00").toLocaleDateString(locale,{dateStyle:"medium"}) : "");
  const tipo = $derived(salida.dispositivo || tipoEquipo(salida.equipo));
  const nombre = $derived(modeloReal(salida.equipo) || (tipo==="movil" ? txt("Móvil","Phone") : tipo ? txt("Cámara","Camera") : ""));
  const equipo = $derived(soloEquipoPrevisto(salida) ? "" : [nombre,salida.objetivo].filter(Boolean).join(" · "));
</script>
{#if equipo || salida.hora || fecha || salida.ajustes || (salida.foto && !compacto)}
  <div class="resumen-toma">
    <strong>{[txt("Toma","Shot"),fecha,salida.hora].filter(Boolean).join(" · ")}</strong>
    {#if equipo}<div>{equipo}</div>{/if}
    {#if salida.ajustes}<div>{salida.ajustes}</div>
    {:else if salida.foto && !compacto}<small>{txt("Sin ajustes de captura registrados.","No capture settings recorded.")}</small>{/if}
  </div>
{/if}
<style>
  .resumen-toma {display:grid;gap:4px;overflow-wrap:anywhere;line-height:1.45}
  strong,small {color:var(--suave);font-size:.92rem}
</style>
