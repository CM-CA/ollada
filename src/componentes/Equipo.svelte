<script>
  import {config} from '../estado/datos.js';
  import {hoy,abrirAsistente} from '../estado/hoy.svelte.js';
  import {t} from "../idioma/index.js";
  import * as Perfil from '../nucleo/perfil.js';
  import {txt, equipo, sensores} from '../nucleo/salida.js';
  const p=$derived(hoy.perfil);
  const d=$derived(equipo(p));
  import {etiquetaND} from '../nucleo/optica.js';
  const q=id=>config.perfil.preguntas.find(x=>x.id===id);
  const marca=$derived(q('marca').opciones.find(o=>o.id===p.marca)?.texto||'');
  const configurado=$derived(Perfil.estaConfigurado(p));
  const fotos=import.meta.glob('../portadas/equipo/*.webp',{eager:true,import:'default'});
  function foto(marca,pieza){
    return fotos['../portadas/equipo/'+marca+'-'+pieza+'.webp'];
  }
  const cuerpo=$derived(foto(p.marca,'camara'));
  const firma=$derived(({nikon:'NIKKOR',canon:'Canon',sony:'Sony'})[p.marca]||'');
</script>
<div class="gear">
  <button class="editar" onclick={()=>abrirAsistente(false)}>{configurado?t("equipo.editar"):txt("Configurar paso a paso","Set up step by step")}</button>
  {#if !configurado}
    <p>{txt("Elige tu cámara o móvil para adaptar los ajustes y las calculadoras a tu equipo.","Choose your camera or phone to personalise settings and calculators.")}</p>
  {:else if p.equipo==='camara'}
    <div class="camara">
    {#if cuerpo}
      <img class="cuerpo-equipo" src={cuerpo} alt={txt('Cámara de referencia','Reference camera')+' · '+marca}/>
    {:else}
      <svg viewBox="0 0 300 145" width="100%" height="135" aria-hidden="true">
        <defs>
          <linearGradient id="bodyCam" x2="0" y2="1"><stop stop-color="#4b5066"/><stop offset="1" stop-color="#121527"/></linearGradient>
          <radialGradient id="lensCam"><stop stop-color="#0b1120"/><stop offset=".52" stop-color="#192936"/><stop offset=".8" stop-color="#694b8a"/><stop offset="1" stop-color="#151724"/></radialGradient>
        </defs>
        <ellipse cx="149" cy="134" rx="109" ry="7" fill="#9485bc" opacity=".25"/>
        <rect x="61" y="24" width="40" height="15" rx="6" fill="#191c2e"/>
        <path d="M56 34H110L124 12H180L193 34H239Q252 34 252 47V115Q252 129 238 129H58Q45 129 45 116V47Q45 34 56 34" fill="url(#bodyCam)"/>
        <rect x="46" y="43" width="43" height="85" rx="13" fill="#282b3c"/>
        <rect x="137" y="19" width="30" height="7" rx="3" fill="#d2cddd"/>
        <circle cx="153" cy="84" r="52" stroke="#616376" stroke-width="2" fill="#16182a"/>
        <circle cx="153" cy="84" r="42" stroke="#424456" stroke-width="7" fill="#080a14"/>
        <circle cx="153" cy="84" r="31" fill="url(#lensCam)"/>
        <circle cx="143" cy="73" r="8" fill="#dbedfa" opacity=".45"/><circle cx="228" cy="52" r="4" fill="#ffb452"/>
      </svg>
    {/if}
    <div><h2>{marca} {d.modelo}</h2><p>{sensores[d.sensor]}</p></div>
    </div>
    {#if cuerpo}<small class="referencia">{txt('Imágenes orientativas de la marca','Illustrative images for this brand')}</small>{/if}
    {#each q('objetivos').opciones.filter(o=>p.objetivos?.includes(o.id)) as o}
      {@const imagen=foto(p.marca,o.id+'-'+d[o.id])}
      <div class="objetivo">
        {#if imagen}
          <img class="lente" src={imagen} alt=""/>
        {:else}
          <span class="sin-foto" aria-hidden="true">
            <svg viewBox="0 0 64 72" width="56" height="62" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="11" y="6" width="42" height="54" rx="6"/>
              <path d="M11 17H53M11 36H53M11 51H53M18 60V66H46V60M18 21V32M25 21V32M32 21V32M39 21V32M46 21V32"/>
            </svg>
          </span>
        {/if}
        <span>{o.id==='kit'?txt('Objetivo de kit','Kit lens'):o.id==='tele'?txt('Teleobjetivo','Telephoto'):o.texto}
        {#if d[o.id]}<br/><span class="mm">{d[o.id]} mm</span>{/if}
        {#if imagen}<small class="firma">{firma}</small>{:else}<small class="firma">{txt("Ilustración","Illustration")}</small>{/if}</span>
      </div>
    {/each}
  {:else}
    <h2>{txt('Fotografía con móvil','Mobile photography')}</h2>
  {/if}
  {#if configurado}
    <dl class="perfil">
      <div><dt>{txt("Trípode","Tripod")}</dt><dd>{q('tripode').opciones.find(o=>o.id===p.tripode)?.texto}</dd></div>
      <div><dt>{txt("Nivel","Level")}</dt><dd>{q('nivel').opciones.find(o=>o.id===p.nivel)?.texto}</dd></div>
    {#if d.accesorios.length}
      <div><dt>{txt('Accesorios','Accessories')}</dt><dd>{d.accesorios.map(i=>i===0&&d.nd?txt('Filtro ND','ND filter')+' ('+etiquetaND(d.nd)+')':[txt('Filtro ND','ND filter'),txt('Polarizador','Polarizer'),'Flash',txt('Disparador remoto','Remote shutter')][i]).filter(Boolean).join(', ')}</dd></div>
    {/if}
    </dl>
  {/if}
  {#if hoy.equipoAviso}<p role="status">{hoy.equipoAviso}</p>{/if}
</div>
<style>
.gear p{color:var(--suave);line-height:1.35}
.cuerpo-equipo{display:block;width:100%;height:auto;max-height:195px;object-fit:contain;mask-image:radial-gradient(ellipse 66% 70%,black 65%,transparent 99%)}
.referencia,.firma{display:block;color:var(--suave);font-size:.84rem;font-weight:500}
.referencia{margin:8px 0 14px;font-size:.81rem}
.firma{margin-top:5px;letter-spacing:.04em}
.mm{font-variant-numeric:tabular-nums}
.gear .objetivo{display:grid;grid-template-columns:clamp(64px,18vw,86px) minmax(0,1fr);align-items:center;text-align:left;width:100%;gap:16px;background:none;border:0;border-top:1px solid var(--linea);border-radius:0;padding:12px 0;font-size:1.05rem}
.lente,.sin-foto{display:grid;place-items:center;justify-self:center;width:100%;max-width:118px;aspect-ratio:1;object-fit:contain;border-radius:12px;background:#0c1320}
.gear .sin-foto svg{height:auto;max-width:82%;background:none;color:var(--suave)}
.gear .editar{margin:0 0 14px;min-height:48px;width:100%;background:var(--acento);color:var(--fondo);border-color:var(--acento)}
.gear .camara{display:grid;grid-template-columns:43% minmax(0,1fr);align-items:center;padding:12px;gap:14px;border:1px solid var(--linea);border-radius:16px;background:linear-gradient(120deg,#1d273b,#141e2d)}
.gear .camara svg{max-height:130px}
.gear .camara h2{margin:0;font:750 clamp(1.13rem,5vw,1.65rem)/1.16 var(--cuerpo)}
.gear .camara p{margin:6px 0 0;font-size:.95rem}
.gear .mm{display:inline-block;font-size:1.12rem;font-weight:700}
.gear .firma{margin-top:0}
.perfil{margin:4px 0 0}
.perfil div{display:flex;justify-content:space-between;align-items:baseline;gap:8px;border-top:1px solid var(--linea);padding:11px 0;font-size:.98rem}
.perfil dt{color:var(--suave)}
.perfil dd{text-align:right;font-weight:600;margin:0}
</style>