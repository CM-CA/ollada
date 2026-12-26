<script>
  import Instalacion from "./Instalacion.svelte";
  import SelectorIdioma from "./SelectorIdioma.svelte";
  import { txt } from "../nucleo/salida.js";
  import { t } from "../idioma/index.js";
  let ventana;
  const titulo = txt("Ajustes","Settings");
</script>

<button class="abrir" type="button" aria-label={titulo} aria-haspopup="dialog" onclick={()=>ventana.showModal()}>
  <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true">
    <path d="M10 2h4l.7 2.45 1.7 1 2.5-.6 2 3.5-1.8 1.8v3.7l1.8 1.8-2 3.5-2.5-.6-1.7 1L14 22h-4l-.7-2.45-1.7-1-2.5.6-2-3.5 1.8-1.8v-3.7L3.1 8.35l2-3.5 2.5.6 1.7-1Z"/><circle cx="12" cy="12" r="3.3"/>
  </svg>
</button>
<dialog bind:this={ventana} aria-labelledby="titulo-ajustes">
  <header>
    <h2 id="titulo-ajustes">{titulo}</h2>
    <button type="button" aria-label={txt("Cerrar","Close")} onclick={()=>ventana.close()}>×</button>
  </header>
  <SelectorIdioma/>
  <Instalacion/>
  <a class="legal" onclick={()=>ventana.close()} href="#/aviso-legal">{t("aviso.enlace")}</a>
</dialog>
<style>
  button{display:grid;place-items:center;min-width:44px;min-height:44px;border:0;border-radius:12px;background:none;color:var(--suave);font:500 1.7rem var(--cuerpo)}
  button:hover{background:var(--tarjeta);color:var(--acento)}
  dialog{width:min(92%,28rem);border-radius:18px;border:1px solid var(--borde);background:var(--fondo);color:var(--texto);padding:16px;max-height:88dvh}
  dialog::backdrop{background:#050a15c4}
  header{display:flex;align-items:center;justify-content:space-between}
  h2{margin:0}
  dialog .legal{display:inline-flex;font-size:.95rem;margin-top:12px;color:var(--acento)}
</style>
