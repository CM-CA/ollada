<script>
  import { hoy, generoActual, listaActual, indiceActual, elegirDia, resultadoDe, hmLugar } from "../estado/hoy.svelte.js";
  import { etiquetaDia, numeroDia, fechaLugar } from "../nucleo/dias.js";
  import { SIMBOLO } from "../nucleo/niveles.js";
  import { t, locale } from "../idioma/index.js";
  import { txt } from "../nucleo/salida.js";
  import { horaCercana, mejorDia } from "../nucleo/comparacion.js";

  const g = $derived(generoActual());
  const noche = $derived(g?.motor === "mejor-hora-nocturna");
  const corto = new Intl.DateTimeFormat(locale, {weekday:"short"});
  const calendario = new Intl.DateTimeFormat(locale, {day:"numeric",month:"long"});
  const breve = new Intl.DateTimeFormat(locale, {day:"numeric",month:"short"});
  const valor = (v,u="%") => Number.isFinite(v) ? Math.round(v)+u : "—";
  const dias = $derived(g && hoy.listas && hoy.prev ? listaActual().map(x=>{
    const r = resultadoDe(g,x);
    const hora = noche ? r?.mejorHora : x.evento;
    const m = hora ? horaCercana(hoy.prev.horas,hora) : null;
    const fecha = new Date(x.fecha+"T12:00:00");
    return { r,hora,m,fecha:x.fecha,numero:numeroDia(x),nivel:r?.nivel??"ninguno",
      corto:x.fecha===fechaLugar(hoy.ahora,hoy.prev)?txt("Hoy","Today"):corto.format(fecha).slice(0,3),
      etiqueta:etiquetaDia(g,x,hoy.prev,hoy.ahora), larga:calendario.format(fecha),fechaCorta:breve.format(fecha),
      siguiente:noche && hora && fechaLugar(hora,hoy.prev)>x.fecha,
      enCurso:noche && x.inicio<=hoy.ahora, titulo:r?.titulo??t("dias.sinPrevision") };
  }) : []);
  const mejor = $derived(hoy.sinConexion ? -1 : mejorDia(dias,hoy.ahora));
  const opcion = $derived(dias[mejor]);
  const actual = $derived(dias[indiceActual()]);
  let comparando = $state(false);
  let fila = $state();
  // Con la letra ampliada la semana se desplaza dentro de su fila.
  $effect(()=>{
    const boton = fila?.children[indiceActual()];
    if(boton && fila.scrollWidth>fila.clientWidth) fila.scrollLeft = boton.offsetLeft-(fila.clientWidth-boton.clientWidth)/2;
  });
  function seleccionar(i) {
    elegirDia(i);
    if(comparando) {
      comparando=false;
      fila.children[i]?.focus({preventScroll:true});
    }
  }
</script>

{#if actual}
<section class="plan">
  <div class="dias" id="dias" role="group" aria-label={t("dias.etiqueta")} bind:this={fila} style:--n={dias.length}>
    {#each dias as d,i (d.fecha)}
      <button type="button" data-i={i} data-nivel={d.nivel} aria-pressed={i===indiceActual()}
        aria-label={d.etiqueta+' '+d.larga+', '+d.titulo+(mejor===i?txt(", mejor opción",", best choice"):"")} onclick={()=>seleccionar(i)}>
        <span>{d.corto}</span><b>{d.numero}</b><i aria-hidden="true">{SIMBOLO[d.nivel]}</i>
      </button>
    {/each}
  </div>
  <div class="detalle">
    <strong>
      <span class="solo-lector">{noche ? t(actual.enCurso ? "nocturno.nocheEnCurso":"nocturno.noche",{fecha:actual.larga}):actual.larga}</span>
      <span aria-hidden="true">{noche?txt("Noche · ","Night · "):""}{actual.fechaCorta}</span>
    </strong>
    {#if dias.length>1}
      <button class="alternar" type="button" aria-expanded={comparando} onclick={()=>comparando=!comparando}>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 20h18M6 16v-6m6 6V3m6 13V7"/></svg>
        {comparando ? txt("Cerrar","Close") : txt("Comparar","Compare")}
      </button>
    {/if}
    <a aria-label={noche?txt("Mapa de la Luna","Moon map"):txt("Ver mapa","View map")} href={'#/mapa?fecha='+actual.fecha+'&inicio='+dias[0].fecha+(noche?'&modo=luna':'')}>
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/></svg>
      {txt("Mapa","Map")}
    </a>
  </div>
  {#if comparando}
    {#if opcion}
      <button class="recomendado" type="button" onclick={()=>seleccionar(mejor)}>
        {opcion.nivel==='verde'?txt("Mejor opción","Best choice"):txt("Con reservas","Uncertain")} · {opcion.etiqueta} {opcion.numero}
      </button>
    {/if}
    <div class="comparar">
      <div><span>{t("dias.etiqueta")}</span><span>{noche?txt("Mejor hora","Best time"):g.nombre}</span><span>{txt("Nubes","Clouds")}</span><span>{txt("Prob. lluvia","Rain chance")}</span><span>{txt("Viento","Wind")} km/h</span></div>
      {#each dias as d,i}
        <button type="button" aria-pressed={i===indiceActual()} onclick={()=>seleccionar(i)}>
          <b>{d.corto} {d.numero}</b><span>{hmLugar(d.hora)}{d.siguiente?" ⁺¹":""}</span><span>{valor(d.m?.total)}</span><span>{valor(d.m?.prob)}</span><span>{valor(d.m?.viento,"")}</span>
        </button>
      {/each}
    </div>
    {#if dias.some(d=>d.siguiente)}<small>⁺¹ {txt("Día siguiente","Next day")}</small>{/if}
  {/if}
</section>
{/if}

<style>
  .plan{font-variant-numeric:tabular-nums;container-type:inline-size}
  #dias{position:relative;display:grid;grid-template-columns:repeat(var(--n),minmax(2.2rem,1fr));gap:clamp(3px,1.3cqi,9px);overflow:auto;margin:0;scroll-margin-top:12px}
  #dias button{display:flex;flex-direction:column;justify-content:center;align-items:center;min-width:0;color:var(--suave);gap:3px;padding:7px 0;background:transparent;border:1px solid transparent;border-radius:12px;font-size:.875rem;line-height:1.13;font-weight:600;text-transform:capitalize}
  #dias b{font-size:1.12rem;color:var(--texto)}
  #dias i{font:normal .8rem/1.1 var(--cuerpo)}
  [data-nivel=verde] i{color:var(--verde)}
  [data-nivel=ambar] i{color:var(--ambar)}
  [data-nivel=rojo] i{color:var(--rojo)}
  #dias button[aria-pressed=true]{color:#e2d2ff;background:var(--lila);border-color:var(--acento)}
  .detalle{display:flex;align-items:center;justify-content:space-between;gap:0 10px;flex-wrap:wrap}
  .detalle{margin:3px 0}
  .detalle strong{font-size:1rem;margin-right:auto}
  .detalle a,.detalle button,.recomendado{display:inline-flex;align-items:center;gap:6px;min-height:44px;font:650 .94rem var(--cuerpo);text-decoration:none;color:var(--acento);border:0;background:none;padding:0}
  .detalle a{margin-left:7px}
  .recomendado{width:100%;justify-content:center;background:var(--lila)}
  @container(max-width:325px){.alternar svg{display:none}.detalle strong{font-size:.92rem}.detalle a{margin:0}.detalle{gap:0 6px}}
  @container(min-width:420px){.detalle{gap:24px}}
  .plan small{display:block;color:var(--suave);margin:0 0 12px}
  .comparar{overflow-x:auto;margin-bottom:12px}
  .comparar>*{min-width:17rem;display:grid;grid-template-columns:.94fr 1.24fr 1fr 1fr 1fr;align-items:center;width:100%;text-align:center;gap:2px;min-height:44px;color:var(--suave);background:none;border:0;border-bottom:1px solid var(--linea);font:500 clamp(.75rem,3.8cqi,.92rem)/1.2 var(--cuerpo);padding:4px 0}
  .comparar b{text-transform:capitalize}
  .comparar button{color:var(--texto);font-weight:600}
  .comparar button[aria-pressed=true]{background:var(--lila);color:var(--acento)}
</style>
