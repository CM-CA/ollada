<script>
  import ResumenToma from "./ResumenToma.svelte";
  import { tick, untrack } from "svelte";
  import { txt } from "../nucleo/salida.js";
  import { locale } from "../idioma/index.js";
  import { nuevaSalida, soloCoordenadas } from "../estado/diario.js";
  import { buscarPlan, leerFoto } from "../proveedores/diario.js";
  import { horaDelPlan } from "../nucleo/referenciaPlan.js";
  import Agenda from "./Agenda.svelte";
  import EditorSalida from "./EditorSalida.svelte";
  import NombreSalida from "./NombreSalida.svelte";

  const escenas = {amanecer:txt("Amanecer","Sunrise"),atardecer:txt("Atardecer","Sunset"),luna:txt("Luna","Moon")};
  const propuesta = $derived(nuevaSalida());
  let guardada = $state.raw(null), foto = $state.raw(null);
  let editando = $state(false), ocupado = $state(false), buscando = $state(false);
  let nombre = $state(null), error = $state(""), aviso = $state("");
  let titulo = $state(), turno = 0;
  const inicial = $derived(soloCoordenadas(propuesta.lugar) ? "" : propuesta.lugar);
  const lugar = $derived(nombre ?? inicial);
  const fecha = $derived(new Date(propuesta.fecha+"T12:00:00").toLocaleDateString(locale,{day:"numeric",month:"short"}));
  const fallo = txt("No se pudo acceder al diario. Revisa el almacenamiento y vuelve a intentarlo.","Cannot access the journal. Check storage and try again.");

  // Recuperar el plan al volver sin crear otra ficha ni leer fotos completas.
  async function recuperar(salida) {
    const actual = ++turno;
    guardada = null;
    aviso = error = "";
    ocupado = true;
    try {
      const resultado = await buscarPlan(salida);
      if (turno === actual) guardada = resultado?.fila ?? null;
    } catch {
      if (turno === actual) error = fallo;
    } finally { if (turno === actual) ocupado = false; }
  }
  $effect(()=>{
    const salida = propuesta;
    untrack(()=>recuperar(salida));
    return ()=>{ turno++; };
  });

  async function guardar(evento) {
    evento.preventDefault();
    if (ocupado || buscando) return;
    if (!lugar.trim()) {
      error = txt("Escribe un nombre o busca la calle.","Enter a name or find the street.");
      return;
    }
    const actual = ++turno;
    ocupado = true;
    error = "";
    try {
      const salida = {...propuesta,lugar:lugar.trim(),plan:{...propuesta.plan,lugar:lugar.trim()}};
      const {fila,existente} = await buscarPlan(salida,true);
      if (actual !== turno) return;
      guardada = fila;
      aviso = existente ? txt("Esta salida ya estaba guardada.","This outing was already saved.") : txt("Salida guardada","Outing saved");
      await tick();
      titulo?.focus({preventScroll:true});
    } catch { if (actual === turno) error = fallo; }
    finally { if (actual === turno) ocupado = false; }
  }
  async function editar() {
    if (ocupado) return;
    ocupado = true;
    error = "";
    const actual = turno;
    try {
      foto = guardada.foto ? await leerFoto(guardada) : null;
      if (turno === actual) editando = true;
    } catch { if (turno === actual) error = fallo; }
    finally { if (turno === actual) ocupado = false; }
  }
  function actualizado(fila) {
    editando = false;
    foto = null;
    if (!fila.plan) {
      guardada = null;
      aviso = txt("Cambios guardados en el diario. Este plan queda disponible.","Journal updated. This plan is available again.");
    } else {
      guardada = fila;
      aviso = txt("Cambios guardados","Changes saved");
    }
  }
</script>

<section class="guardar-plan" aria-label={txt("Salida fotográfica","Photo outing")}>
  {#if aviso}<div role="status">{aviso}</div>{/if}
  {#if guardada}
    <h2 tabindex="-1" bind:this={titulo}>{guardada.lugar}</h2>
    <p>{escenas[guardada.escena]} · {fecha}{guardada.estado !== "realizada" ? " "+horaDelPlan(guardada.plan) : ""} · {guardada.estado === "realizada" ? txt("Realizada","Completed") : txt("Planificada","Planned")}</p>
    <ResumenToma salida={guardada}/>
    {#if guardada.notas}<p class="notas">{guardada.notas}</p>{/if}
    <button class="principal completar" type="button" disabled={ocupado} onclick={editar}>
      {guardada.estado === "realizada" ? txt("Editar salida","Edit outing") : txt("Añadir foto o notas","Add photo or notes")}
    </button>
    {#if guardada.estado !== "realizada"}
      <Agenda salida={guardada} escena={escenas[guardada.escena]}/>
    {/if}
  {:else}
    <form onsubmit={guardar}>
      <h2>{escenas[propuesta.escena]} · {fecha} {horaDelPlan(propuesta.plan)}</h2>
      <fieldset disabled={ocupado}>
        <NombreSalida nombre={lugar} punto={propuesta.plan.punto} alCambiar={v=>{nombre=v;error="";}} bind:buscando/>
      </fieldset>
      <button class="principal" type="submit" data-testid="guardar-plan-diario" disabled={ocupado || buscando}>
        {txt("Guardar salida en el diario","Save outing to journal")}
      </button>
    </form>
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
</section>
{#if editando}
  <EditorSalida actual={guardada} {foto} alGuardar={actualizado}
    alCancelar={conflicto=>{editando=false;foto=null;if(conflicto) recuperar(propuesta);}}/>
{/if}

<style>
  .guardar-plan {margin:18px 0;padding:16px;border:1px solid var(--borde);border-radius:16px;background:var(--tarjeta);overflow-wrap:anywhere}
  fieldset {border:0;padding:0;margin:0;min-width:0}
  h2 {margin:0 0 12px;font-size:1.28rem;line-height:1.24}
  .principal {width:100%;min-height:48px;margin-top:16px;border:0;border-radius:12px;background:var(--acento);color:var(--fondo);font:700 1rem var(--cuerpo);cursor:pointer}
  .principal:disabled {opacity:.65}
  [role=status] {color:var(--acento);font-weight:700;margin-bottom:8px}
  p {margin:6px 0;line-height:1.4;color:var(--suave)}
  .notas {white-space:pre-line;max-height:6em;overflow:auto;color:var(--texto)}
  [role=alert] {color:var(--rojo)}
</style>
