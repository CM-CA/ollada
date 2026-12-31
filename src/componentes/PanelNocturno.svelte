<script>
  import { txt } from "../nucleo/salida.js";
  import { config } from "../estado/datos.js";
  import { leccionPorId, etiquetaMinutos } from "../nucleo/lecciones.js";
  import { hoy, resultadoDe, lunaActual, hmLugar, listaActual } from "../estado/hoy.svelte.js";
  import { fechaLugar } from "../nucleo/dias.js";
  import { indiceFaseLuna } from "../nucleo/cielo.js";
  import { LUNAS } from "../imagenes/cielos.js";
  import { pct, decimal, fechaEnZona } from "../nucleo/formato.js";
  import { puntoCardinal } from "../nucleo/astro.js";
  import { t,locale } from "../idioma/index.js";
  import { momentoDeLaLuna, posicionLuna } from "../nucleo/rumbo.js";
  import Condiciones from "./Condiciones.svelte";
  import Veredicto from "./Veredicto.svelte";
  import Avisos from "./Avisos.svelte";
  import Receta from "./Receta.svelte";
  import DatosPrevision from "./DatosPrevision.svelte";

  // Género de «mejor hora de la noche» (luna): fase, salida y puesta, y las horas con la luna alta
  let { g, item, accionSalida, planSalida } = $props();

  const lunaDia = $derived(lunaActual());
  const fase = $derived(g.fases[lunaDia.faseId]);
  const imagenLuna=$derived(LUNAS[indiceFaseLuna(lunaDia.fase)]);
  const r = $derived(resultadoDe(g, item));
  const conHoras = $derived(r.nivel !== "ninguno" && !r.sinUtiles);
  // Con la luna casi nueva no se enseña la brújula, la receta ni el consejo de la fase (no hay nada que apuntar): se manda a la lección de las estrellas
  const casiNueva = $derived(!!r.casiNueva);
  const leccionSinLuna = $derived(casiNueva && g.casiNueva ? leccionPorId(config, g.casiNueva.leccion) : null);
  const horaNoche = ms => hmLugar(ms) + (ms && (hoy.prev.zona ? fechaEnZona(+ms,hoy.prev.zona) : fechaLugar(+ms,hoy.prev)) > item.fecha ? " ⁺¹" : "");
  const dias = $derived(listaActual());
  // La indicación, el mapa y la agenda deben referirse al mismo instante.
  const recomendado = $derived(conHoras && Number.isFinite(r.mejorHora));
  const horaPlan = $derived(planSalida?.instante ?? (recomendado ? r.mejorHora : null));
  const personalizada = $derived(planSalida?.horaElegida || (horaPlan!=null && horaPlan!==r.mejorHora));
  const momento = $derived(casiNueva ? null : horaPlan!=null ?
    {t:horaPlan,...posicionLuna(horaPlan,hoy.lat,hoy.lon)} :
    momentoDeLaLuna({inicio:item.inicio,fin:item.fin,ahora:hoy.ahora,mejorHora:null,lat:hoy.lat,lon:hoy.lon}));
  const enlace = $derived("#/mapa?fecha="+item.fecha+"&inicio="+dias[0].fecha+"&modo=luna"+(momento?"&hora="+momento.t:""));
</script>

<section class="ficha-luna">
  <div class="luna-cab">
    <span class="astro" class:llena={imagenLuna===LUNAS[8]}><img class:sur={hoy.lat < 0} src={imagenLuna} alt="" width="58" height="58"></span>
    <div><h2 class="luna-nombre">{fase.nombre}</h2><span class="luna-detalle">{pct(lunaDia.fraccion * 100)} {txt("iluminada","illuminated")}</span></div>
  </div>
  {#if momento}
    <div class="hora-foto">
      {personalizada ? txt("Hora elegida","Selected time") : recomendado?txt("Hora recomendada","Recommended time"):txt("Hora de referencia","Reference time")}
      <strong>{horaNoche(momento.t)}</strong>
    </div>
  {/if}
  {#if momento || !lunaDia.sinTramo}
  <dl class="sale">
    {#if momento}
      <div><dt>{txt("Dirección","Direction")}</dt><dd>{puntoCardinal(momento.az)} · {Math.round(momento.az)%360}°</dd></div>
      <div><dt>{txt("Altura","Altitude")}</dt><dd>{Math.max(0,Math.round(momento.alt))}°</dd></div>
    {/if}
    {#if !lunaDia.sinTramo}
      <div><dt>{txt("Salida","Moonrise")}</dt><dd>{lunaDia.sale?horaNoche(lunaDia.sale):"—"}</dd></div>
      <div><dt>{txt("Puesta","Moonset")}</dt><dd>{lunaDia.seSitua?horaNoche(lunaDia.seSitua):"—"}</dd></div>
    {/if}
  </dl>
  {/if}
</section>
{@render accionSalida()}
{#if !casiNueva}<Receta {g} nivel={r.nivel} iluminacion={lunaDia.fraccion} {imagenLuna} />{/if}
<a class="ir-luna" href={enlace}>
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/></svg>
  {txt("Ver mapa de la Luna","View Moon map")}
</a>
<div class="informe-luna">
  <Veredicto nivel={r.nivel} titulo={r.titulo} texto={r.resumen} />
  <Avisos lista={r.avisos} />
  {#if horaPlan!=null}<Condiciones hora={horaPlan} />{/if}
  {#if leccionSinLuna}
    <a class="aprende-por-que" id="sinLuna" href="#/aprender/{leccionSinLuna.id}">
      <span><span class="apq-t">{g.casiNueva.enlace}</span><span class="apq-s">{leccionSinLuna.titulo} · {etiquetaMinutos(config, leccionSinLuna.minutos)}</span></span>
    </a>
  {/if}
  {#if !casiNueva}<p class="consejo">{fase.consejo}</p>{/if}
{#if conHoras}
  <DatosPrevision>
  <div class="tabla-desplazable"><table>
    <tbody>
      <tr><td>{t("nocturno.nubesMejorHora", { nubes: pct(r.nubes) })}</td><td>{r.fraseNubes}</td></tr>
      <tr><td>{t("nocturno.lluvia", { mm: decimal(r.lluvia, 1) })}</td><td>{r.fraseLluvia}</td></tr>
      <tr><td>{t("nocturno.lunaAlta")}</td><td>{t("nocturno.entreLas", { desde: horaNoche(r.primera), hasta: horaNoche(r.ultima) })}</td></tr>
    </tbody>
  </table></div>
  <h2>{t("nocturno.horasLunaAlta")}</h2>
  <table class="horas" style="--columnas: 2">
    <thead><tr><th>{t("tabla.hora")}</th><th class="num">{t("tabla.nubes")}</th><th class="num">{t("tabla.mmh")}</th><th class="num">{t("tabla.prob")}</th><th class="num">{t("tabla.visib")}</th></tr></thead>
    <tbody>
      {#each r.horas as x}
        <tr class:mejor={x.t === r.mejorHora}>
          <td>{horaNoche(x.t)}</td>
          <td class="num" data-label={t("tabla.nubes")}>{pct(x.total)}</td>
          <td class="num" data-label={t("tabla.mmh")}>{decimal(x.lluvia, 1)}</td>
          <td class="num" data-label={t("tabla.prob")}>{pct(x.prob)}</td>
          <td class="num" data-label={t("tabla.visib")}>{decimal(x.vis, 0)}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  </DatosPrevision>
{/if}

</div>
