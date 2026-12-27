<script>
  import { SIMBOLO } from "../nucleo/niveles.js";
  import Medidor from "./Medidor.svelte";

  // El semáforo: nivel (verde, ambar, rojo o ninguno), título, nota corta y explicación.
  // `puntos` (de 0 a 100) añade el medidor de puntos; solo lo lleva el atardecer, la luna no puntúa.
  let { nivel, titulo, nota = "", texto, puntos = null } = $props();
</script>

<div class="veredicto {nivel}">
  <h2 class="titulo"><i aria-hidden="true">{SIMBOLO[nivel]}</i> {titulo}</h2>
  {#if nota}<div class="nota">{#if Number.isFinite(puntos)}<span aria-hidden="true">{puntos} / 100</span><span class="solo-lector">{nota}</span>{:else}{nota}{/if}</div>{/if}
  {#if Number.isFinite(puntos)}<Medidor valor={puntos} color="currentColor" />{/if}
  <p>{texto}</p>
</div>
