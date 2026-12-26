<script>
  import { txt } from "../nucleo/salida.js";
  import { config } from "../estado/datos.js";
  import { leccionPorId, etiquetaMinutos } from "../nucleo/lecciones.js";
  import { hoy, resultadoDe, hmLugar } from "../estado/hoy.svelte.js";
  import { lunaDe, fechaLugar } from "../nucleo/dias.js";
  import { indiceFaseLuna } from "../nucleo/cielo.js";
  import { LUNAS } from "../imagenes/cielos.js";
  import { pct, decimal, unida } from "../nucleo/formato.js";
  import { puntoCardinal } from "../nucleo/astro.js";
  import { t,locale } from "../idioma/index.js";
  import { momentoDeLaLuna, punos } from "../nucleo/rumbo.js";
  import Condiciones from "./Condiciones.svelte";
  import Veredicto from "./Veredicto.svelte";
  import Avisos from "./Avisos.svelte";
  import Brujula from "./Brujula.svelte";
  import Plantilla from "./Plantilla.svelte";
  import Receta from "./Receta.svelte";
  import DatosPrevision from "./DatosPrevision.svelte";

  // Género de «mejor hora de la noche» (luna): fase, salida y puesta, y las horas con la luna alta
  let { g, item } = $props();

  const lunaDia = $derived(lunaDe(item, hoy.lat, hoy.lon, hoy.prev));
  const fase = $derived(g.fases[lunaDia.faseId]);
  const imagenLuna=$derived(LUNAS[indiceFaseLuna(lunaDia.fase)]);
  const r = $derived(resultadoDe(g, item));
  const conHoras = $derived(r.nivel !== "ninguno" && !r.sinUtiles);
  // Con la luna casi nueva no se enseña la brújula, la receta ni el consejo de la fase (no hay nada que apuntar): se manda a la lección de las estrellas
  const casiNueva = $derived(!!r.casiNueva);
  const leccionSinLuna = $derived(casiNueva && g.casiNueva ? leccionPorId(config, g.casiNueva.leccion) : null);
  const horaNoche = ms => hmLugar(ms) + (ms && fechaLugar(+ms,hoy.prev)>item.fecha ? " ⁺¹" : "");
  const manana = $derived(new Date(Date.parse(item.fecha+"T12:00:00Z")+86400000).toLocaleDateString(locale,{day:"numeric",month:"long",timeZone:"UTC"}));
  const cruza = $derived(lunaDia.saleAlDiaSiguiente || lunaDia.seSituaAlDiaSiguiente || (conHoras && fechaLugar(r.mejorHora,hoy.prev)>item.fecha));
  const nota = $derived(conHoras ? t("nocturno.nota", { hora: horaNoche(r.mejorHora) }) : "");

  // La brújula: a qué momento de la noche apunta la flecha (ahora, la mejor hora, el anochecer o la salida de la luna). «Ahora» es el
  // reloj del dispositivo, no la hora de la previsión, y se recalcula cada minuto mientras el panel está en pantalla.
  let reloj = $state(Date.now());
  $effect(() => {
    const id = setInterval(() => { reloj = Date.now(); }, 60000);
    return () => clearInterval(id);
  });
  const momento = $derived(momentoDeLaLuna({ inicio: item.inicio, fin: item.fin, ahora: reloj, mejorHora: conHoras ? r.mejorHora : null, lat: hoy.lat, lon: hoy.lon }));
  const nPunos = $derived(momento ? punos(momento.alt) : 0);
  const textoAltura = $derived(nPunos === 0 ? g.brujula.alturaBaja : nPunos === 1 ? g.brujula.alturaUnPuno : g.brujula.altura);
</script>

<Veredicto nivel={r.nivel} titulo={r.titulo} {nota} texto={r.resumen} />
<Avisos lista={r.avisos} />
<div class="luna-cab">
  <img class:sur={hoy.lat < 0} src={imagenLuna} alt="" width="66" height="66">
  <p><span class="luna-nombre">{fase.nombre}</span><span class="luna-detalle">{pct(lunaDia.fraccion * 100)} {txt("iluminada","illuminated")}</span></p>
</div>
{#if !lunaDia.sinTramo}
<dl class="sale">
  <dt>{t("nocturno.sale")}</dt>
  <dd>{#if lunaDia.sale}{horaNoche(lunaDia.sale)}<small>{t("nocturno.haciaEl", { direccion: unida(lunaDia.palabraSale) })}</small>{:else}—<small>{t("nocturno.noSale")}</small>{/if}</dd>
  <dt>{t("nocturno.sePone")}</dt>
  <dd>{#if lunaDia.seSitua}{horaNoche(lunaDia.seSitua)}<small>{t("nocturno.haciaEl", { direccion: unida(lunaDia.palabraSeSitua) })}</small>{:else}—{/if}</dd>
</dl>
{/if}
{#if cruza && !lunaDia.sinTramo}
  <small class="cambio-dia">⁺¹ {txt("Día siguiente","Next day")} · {manana}</small>
{/if}
{#if conHoras}<Condiciones {r} fecha={item.fecha} hora={r.mejorHora} />{/if}
{#if leccionSinLuna}
  <a class="aprende-por-que" id="sinLuna" href="#/aprender/{leccionSinLuna.id}">
    <span>
      <span class="apq-t">{g.casiNueva.enlace}</span>
      <span class="apq-s">{leccionSinLuna.titulo} · <span class="sin-corte">{etiquetaMinutos(config, leccionSinLuna.minutos)}</span></span>
    </span>
    <span aria-hidden="true">›</span>
  </a>
{/if}
{#if momento && !casiNueva}
  <Brujula az={momento.az}>
    <p><Plantilla texto={g.brujula.texto} valores={{ direccion: unida(puntoCardinal(momento.az)), grados: Math.round(momento.az) }} negrita={["direccion"]} /></p>
    <p><Plantilla texto={textoAltura} valores={{ altura: Math.round(momento.alt), punos: nPunos }} /></p>
    {#if !conHoras || momento.t!==r.mejorHora}<p><Plantilla texto={g.brujula.momentos[momento.tipo]} valores={{ hora: horaNoche(momento.t) }} negrita={["hora"]} /></p>{/if}
  </Brujula>
{/if}
{#if !casiNueva}<Receta {g} nivel={r.nivel} iluminacion={lunaDia.fraccion} {imagenLuna} />{/if}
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
