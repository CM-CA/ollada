<script>
  import { onDestroy } from "svelte";
  import { txt } from "../nucleo/salida.js";
  import { buscarCalle } from "../proveedores/nominatim.js";
  let { nombre, punto, alCambiar, buscando = $bindable(false) } = $props();
  let aviso = $state("");
  let turno = 0;
  onDestroy(()=>{ turno++; });
  function escribir(e) {
    turno++;
    buscando = false;
    aviso = "";
    alCambiar(e.currentTarget.value);
  }
  async function localizar() {
    const peticion = ++turno;
    buscando = true;
    aviso = "";
    const calle = await buscarCalle(punto);
    if (turno !== peticion) return;
    buscando = false;
    if (calle) {
      alCambiar(calle);
      aviso = txt("Nombre aproximado. Compruébalo antes de guardar.","Approximate name. Check it before saving.");
    } else {
      aviso = txt("No se encontró la calle. Puedes escribir el nombre del sitio.","Street not found. You can enter a place name.");
    }
  }
</script>

<div class="nombre-salida">
  <label>{punto ? txt("Nombre del punto","Spot name") : txt("Lugar","Location")}
    <input name="lugar" required maxlength="120" value={nombre} oninput={escribir}
      placeholder={txt("Calle, mirador o lugar","Street, viewpoint or place")}/>
  </label>
  {#if punto}
    <button type="button" disabled={buscando} onclick={localizar}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
      {buscando ? txt("Buscando…","Searching…") : txt("Buscar calle","Find street")}
    </button>
    <small>© OpenStreetMap · {txt("Punto aproximado","Approximate spot")} <span>(10 m)</span></small>
  {/if}
  {#if aviso}<small role="status">{aviso}</small>{/if}
</div>

<style>
  .nombre-salida {min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px}
  label {width:100%;font-size:.95rem;font-weight:650}
  input {display:block;width:100%;min-height:44px;min-width:0;margin-top:5px;padding:10px;border:1px solid var(--borde);border-radius:10px;background:var(--fondo);color:var(--texto);font:400 1rem/1.35 var(--cuerpo)}
  input::placeholder {color:var(--suave);opacity:1}
  button {display:flex;align-items:center;gap:6px;min-height:44px;background:none;border:0;padding:0;color:var(--acento);font:650 .96rem var(--cuerpo);cursor:pointer}
  small {font-size:.88rem;color:var(--suave);line-height:1.35}
  small span {white-space:nowrap}
  small[role=status] {width:100%;color:var(--texto)}
</style>
