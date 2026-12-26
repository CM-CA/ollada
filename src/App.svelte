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
    <a class="logo" href="#/hoy">
      <img src="{import.meta.env.BASE_URL}favicon.svg" width="32" height="32" alt="">
      Ollada
    </a>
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
