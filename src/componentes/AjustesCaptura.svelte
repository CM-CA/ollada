<script>
  import { untrack } from "svelte";
  import { txt } from "../nucleo/salida.js";
  import { separarAjustes, reunirAjustes, valorValido } from "../nucleo/captura.js";

  let { valor, cambiar } = $props();
  const campos = [
    ["focal",txt("Focal","Focal length"),"mm"],
    ["apertura",txt("Apertura","Aperture"),"f/"],
    ["tiempo",txt("Tiempo","Shutter"),"s"],
    ["iso","ISO",""]
  ];
  let partes = $state(untrack(()=>separarAjustes(valor)));
  let ultimo = untrack(()=>valor);
  // Solo reconstruir los campos cuando cambia la fuente (foto, plan o dispositivo).
  $effect(()=>{
    if (valor !== ultimo) {
      partes = separarAjustes(valor);
      ultimo = valor;
    }
  });
  function editar(campo, input) {
    partes[campo] = input.value.trim();
    ultimo = reunirAjustes(partes);
    cambiar(ultimo);
  }
  function validar(input, campo) {
    $effect(()=>{
      const k = campo();
      input.setCustomValidity(!partes || valorValido(k,partes[k]) ? "" :
        k==="tiempo" ? txt("Indica segundos o una fracción como 1/125.","Enter seconds or a fraction like 1/125.") :
        txt("Introduce un valor positivo.","Enter a positive value."));
    });
  }
</script>

{#if partes}
  <div class="exposicion">
    {#each campos as [campo,titulo,unidad]}
      <label>{titulo}
        <span>
          {#if campo==="apertura"}<b>{unidad}</b>{/if}
          <input name={campo} value={partes[campo]} oninput={e=>editar(campo,e.currentTarget)}
            inputmode={campo==="tiempo" ? "text" : campo==="iso" ? "numeric" : "decimal"}
            use:validar={()=>campo} placeholder="—" maxlength="14"/>
          {#if unidad && campo!=="apertura"}<b>{unidad}</b>{/if}
        </span>
      </label>
    {/each}
  </div>
{:else}
  <label>{txt("Ajustes anotados","Recorded settings")}
    <input name="ajustes" value={valor} maxlength="150" oninput={e=>cambiar(e.currentTarget.value)}/>
  </label>
{/if}

<style>
  .exposicion {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  label {font-weight:600;min-width:0;font-size:.95rem}
  span,label>input {display:flex;align-items:center;margin-top:5px;border:1px solid var(--borde);border-radius:11px;background:var(--tarjeta);padding:0 10px;gap:6px}
  input {font:400 1rem var(--cuerpo);color:var(--texto);background:transparent;min-height:44px;width:100%;min-width:0;border:0;padding:0}
  span:focus-within {outline:2px solid var(--acento)}
  span input:focus {outline:none}
  b {white-space:nowrap;flex:none;color:var(--suave);font-weight:500}
</style>
