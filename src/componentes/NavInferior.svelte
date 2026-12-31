<script>
  import { ruta } from "../estado/ruta.svelte.js";
  import { config } from "../estado/datos.js";
  import { analizarRuta } from "../nucleo/rutas.js";
  import { txt } from "../nucleo/salida.js";
  import { t } from "../idioma/index.js";
  import { hayLeccionesNuevas } from "../estado/lecciones.svelte.js";

  // La barra de abajo, en todas las pantallas: Aprender (que sigue activo dentro de una lección).
  const pantalla = $derived(analizarRuta(ruta.actual).pantalla);
  let alto=$state(0);
  $effect(()=>{
    const raiz=document.documentElement;
    if(alto)raiz.style.setProperty('--alto-nav',alto+'px');
    return ()=>raiz.style.removeProperty('--alto-nav');
  });
</script>

<nav bind:offsetHeight={alto} class="nav-inferior" aria-label={t("nav.secciones")}>
  <a href="#/hoy" aria-label={t("nav.hoy")} aria-current={pantalla === "hoy" ? "page" : undefined}>
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18"/></svg>
    <span class="etiqueta-nav" data-breve={txt("Plan","Plan")}>{t("nav.hoy")}</span>
  </a>
  {#each [
    ["mapa", t("nav.mapa"), "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0"],
    ["equipo", t("nav.equipo"), "M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0"],
    ["herramientas", t("nav.herramientas"), "M3 6h5m4 0h9M3 18h9m4 0h5M8 3h4v6H8zM12 15h4v6h-4z"]
  ] as [id, etiqueta, dibujo]}
    <a href={"#/" + id} aria-label={id==="herramientas" ? txt("Herramientas · Cálculos","Tools") : etiqueta} aria-current={pantalla === id ? "page" : undefined}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d={dibujo}/></svg>
      <span class="etiqueta-nav" data-breve={id==="herramientas"?txt("Cálculos","Tools"):etiqueta}>{etiqueta}</span>
    </a>
  {/each}
  <a href="#/aprender" aria-current={pantalla === "aprender" || pantalla === "leccion" ? "page" : undefined}
     aria-label={hayLeccionesNuevas() ? config.lecciones.indice.titulo + ", " + config.lecciones.indice.etiquetas.hayNovedades : undefined}>
    <span class="nav-icono">
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5.6c3-1.2 6-1.1 9 .9 3-2 6-2.1 9-.9v13c-3-1.2-6-1.1-9 .9-3-2-6-2.1-9-.9z"/><path d="M12 6.5v13"/></svg>
    {#if hayLeccionesNuevas()}<span class="nav-punto" data-testid="punto-novedades" aria-hidden="true"></span>{/if}
    </span>
    <span>{config.lecciones.indice.titulo}</span>
  </a>
</nav>
