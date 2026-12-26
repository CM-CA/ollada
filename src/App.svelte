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
  import Ajustes from "./componentes/Ajustes.svelte";
  import NavInferior from "./componentes/NavInferior.svelte";

  const pantalla = $derived(analizarRuta(ruta.actual));
  // Las pantallas ponen su título de la pestaña al abrirse; la que no existe, aquí
  $effect(() => { if (pantalla.pantalla === "desconocida") ponerTitulo(t("app.noEncuentro")); });
</script>

<main>
  <div class="marca">
    <a class="logo" href="#/hoy"><svg width="32" height="32" viewBox="-16 -16 32 32" aria-hidden="true">{#each [0,60,120,180,240,300] as a}<path transform={'rotate('+a+')'} d="M-13 -6 A14.5 14.5 0 0 1 -2 -14.4 L5 -4.4 H-9Z" fill="var(--acento)" stroke="var(--fondo)" stroke-width="1.35"/>{/each}</svg>Ollada</a>
    <Ajustes />
  </div>
  <AvisoVersion />

  {#if pantalla.pantalla === "hoy"}
    <Hoy />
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
