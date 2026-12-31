<script>
  import { ruta } from "./estado/ruta.svelte.js";
  import { t } from "./idioma/index.js";
  import { analizarRuta } from "./nucleo/rutas.js";
  import { ponerTitulo } from "./estado/titulo.js";
  import Seccion from "./pantallas/Seccion.svelte";
  import Hoy from "./pantallas/Hoy.svelte";
  import Aprender from "./pantallas/Aprender.svelte";
  import Leccion from "./pantallas/Leccion.svelte";
  import AvisoLegal from "./pantallas/AvisoLegal.svelte";
  import AvisoVersion from "./componentes/AvisoVersion.svelte";
  import Diario from "./pantallas/Diario.svelte";
  import { txt } from "./nucleo/salida.js";
  import Ajustes from "./componentes/Ajustes.svelte";
  import NavInferior from "./componentes/NavInferior.svelte";

  const pantalla = $derived(analizarRuta(ruta.actual));
  // Las pantallas ponen su título de la pestaña al abrirse; la que no existe, aquí
  $effect(() => { if (pantalla.pantalla === "desconocida") ponerTitulo(t("app.noEncuentro")); });
</script>

<main>
  <div class="marca">
    <a class="logo" href="#/hoy">
      <img src="{import.meta.env.BASE_URL}favicon.svg" width="32" height="32" alt="">
      Ollada
    </a>
    <a class="diario" href="#/diario" aria-current={pantalla.pantalla === "diario" ? "page" : undefined}
       aria-label={txt("Diario fotográfico", "Photo journal")}>
      <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 3v18M12 8h4M12 12h3"/>
      </svg>
      <span>{txt("Diario", "Journal")}</span>
    </a>
    <Ajustes />
  </div>
  <AvisoVersion />

  {#if pantalla.pantalla === "hoy"}
    <Hoy />
  {:else if pantalla.pantalla === "diario"}
    <Diario />
  {:else if pantalla.pantalla === "aprender"}
    <Aprender />
  {:else if pantalla.pantalla === "leccion"}
    {#key pantalla.id}<Leccion id={pantalla.id} />{/key}
  {:else if pantalla.pantalla === "aviso-legal"}
    <AvisoLegal />
  {:else if ["mapa", "equipo", "herramientas"].includes(pantalla.pantalla)}
    {#key pantalla.pantalla}<Seccion nombre={pantalla.pantalla} />{/key}
  {:else}
    <div class="pagina">
      <h1>{t("app.noEncuentro")}</h1>
      <p><a href="#/hoy">{t("app.volverAHoy")}</a></p>
    </div>
  {/if}
</main>

<NavInferior />

<style>
  /* Diario es un destino. El lila sólido se reserva para la acción principal. */
  main .marca {flex-wrap:wrap;row-gap:5px;container-type:inline-size}
  .marca .logo {min-width:0;overflow-wrap:anywhere}
  .marca a.diario {
    background:var(--diario);color:#08252a;border:2px solid transparent;
    border-radius:14px;gap:7px;min-height:44px;padding:6px 13px;
    font:750 1rem/1.15 var(--cuerpo);overflow-wrap:anywhere;
  }
  .marca a.diario:hover {background:#aaf3e9}
  .marca a.diario[aria-current] {color:var(--diario);border-color:currentColor;background:#103139}
  .marca a.diario:focus-visible {outline-color:var(--diario)}
  .marca a.diario svg {flex:none}
  @container(max-width:13rem) {
    .marca .logo {flex-basis:100%;justify-content:flex-start}
    .marca a.diario {flex:1}
  }
  @media(max-width:360px) {
    .marca a.diario {gap:5px;padding-inline:9px}
  }
</style>
