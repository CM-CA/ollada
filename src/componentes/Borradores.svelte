<script>
  import { tick, onMount } from "svelte";
  import { txt } from "../nucleo/salida.js";
  import { locale } from "../idioma/index.js";
  import { listarBorradores, leerBorrador, escribirBorrador } from "../proveedores/borradores.js";
  import EditorSalida from "./EditorSalida.svelte";

  let { alGuardar, alCancelar, salida = null, soloUltimo = false } = $props();
  let lista = $state.raw([]), abierto = $state.raw(null);
  let confirmar = $state(null), ocupado = $state(false), error = $state("");
  let turno = 0, conservar = $state();
  const visibles = $derived(salida ? lista.filter(b=>b.base?.id===salida.id) : soloUltimo ? lista.slice(0,1) : lista);
  const fecha = new Intl.DateTimeFormat(locale,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
  const fechaSalida = new Intl.DateTimeFormat(locale,{dateStyle:"medium"});
  const fallo = txt("No se pudo acceder al borrador. Vuelve a abrir el Diario.","Cannot access the draft. Reopen the journal.");

  async function actualizar() {
    const actual = ++turno;
    try {
      const datos = await listarBorradores();
      if (actual===turno) lista = datos;
    } catch { if (actual===turno && lista.length) error = fallo; }
  }
  onMount(()=>{
    actualizar();
    const volver = () => { if (!document.hidden && !abierto) actualizar(); };
    document.addEventListener("visibilitychange",volver);
    return () => { turno++; document.removeEventListener("visibilitychange",volver); };
  });

  async function continuar(b) {
    ocupado = true;
    error = "";
    try { abierto = await leerBorrador(b.clave); }
    catch { error = fallo; await actualizar(); }
    finally { ocupado = false; }
  }
  async function descartar(b) {
    ocupado = true;
    error = "";
    try { await escribirBorrador(b.clave,b.token,null); }
    catch { error = fallo; }
    finally { confirmar = null; await actualizar(); ocupado = false; }
  }
  function cerrar() {
    abierto = null;
    actualizar();
  }
  async function preguntar(clave) {
    confirmar = clave;
    await tick();
    conservar?.focus();
  }
</script>

{#if visibles.length || error}
  <section class="borradores" aria-label={txt("Borradores","Drafts")}>
    {#each visibles as b (b.clave)}
      <div class="retomar">
        <strong>{txt("Borrador","Draft")} · {b.ficha.lugar || txt("Nueva salida","New outing")}</strong>
        <small>{b.ficha.fecha ? fechaSalida.format(new Date(b.ficha.fecha+"T12:00:00")) : txt("Sin fecha","No date")} · {txt("Editado","Edited")} {fecha.format(b.modificado)}{b.ficha.foto ? txt(" · Con foto"," · With photo") : ""}</small>
        {#if b.ficha.notas}<span class="extracto">{b.ficha.notas}</span>{/if}
        {#if confirmar===b.clave}
          <span role="alert">{txt("¿Descartar estos cambios? La salida guardada no se modificará.","Discard these changes? The saved outing will not change.")}</span>
          <div>
            <button type="button" class="conservar" bind:this={conservar} onclick={()=>confirmar=null}>{txt("Conservar","Keep")}</button>
            <button type="button" class="confirmar-descarte" disabled={ocupado} onclick={()=>descartar(b)}>{txt("Sí, descartar","Yes, discard")}</button>
          </div>
        {:else}
          <div>
            <button type="button" class="continuar-borrador" disabled={ocupado} onclick={()=>continuar(b)}>{txt("Continuar","Continue")}</button>
            <button type="button" class="descartar-borrador" disabled={ocupado} onclick={()=>preguntar(b.clave)}>{txt("Descartar","Discard")}</button>
          </div>
        {/if}
      </div>
    {/each}
    {#if soloUltimo && lista.length>1}
      <a href="#/diario">{txt("Ver todos los borradores","View all drafts")} ({lista.length})</a>
    {/if}
    {#if error}<span role="alert">{error}</span>{/if}
  </section>
{/if}
{#if abierto}
  <EditorSalida actual={abierto.base} foto={abierto.foto} recuperar={abierto}
    alCancelar={conflicto=>{cerrar();alCancelar(conflicto);}}
    alGuardar={(fila,foto)=>{cerrar();alGuardar(fila,foto);}}/>
{/if}

<style>
  .borradores {margin:12px 0;display:grid;gap:12px;overflow-wrap:anywhere;grid-template-columns:minmax(0,1fr)}
  .retomar {display:grid;grid-template-columns:minmax(0,1fr);gap:4px;padding:12px;background:var(--tarjeta);border:1px solid var(--diario);border-radius:14px}
  small {font-size:.92rem;color:var(--suave)}
  .extracto {white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .retomar div {display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
  button {min-height:44px;padding:7px 12px;flex:auto;background:none;border:1px solid var(--borde);color:var(--texto);font:700 1rem var(--cuerpo);border-radius:10px;cursor:pointer}
  a {display:flex;align-items:center;min-height:44px;color:var(--acento);font-weight:700}
  .confirmar-descarte {color:var(--rojo)}
  .continuar-borrador,.conservar {background:var(--acento);color:var(--fondo);border-color:transparent}
</style>
