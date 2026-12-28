<script>
  import {onMount} from 'svelte';
  import {orientacion, hayBrujula, encender, apagar, montar, desmontar} from '../estado/orientacion.svelte.js';
  import {giro} from '../nucleo/rumbo.js';
  import {puntoCardinal} from '../nucleo/astro.js';
  import {txt} from '../nucleo/salida.js';

  let {actual}=$props();
  const compatible=hayBrujula();
  const activa=$derived(orientacion.estado==='activa');
  const esperando=$derived(orientacion.estado==='pidiendo');
  const az=$derived(Math.round(actual.azimuth)%360);
  const rumbo=$derived(activa ? Math.round(orientacion.rumbo)%360 : null);
  const vuelta=$derived(giro(az,rumbo));
  const grados=$derived(Math.min(vuelta,360-vuelta));
  const izquierda=$derived(vuelta>180);
  const alineada=$derived(activa && grados<=3);
  onMount(()=>{montar();return desmontar});
</script>

<svelte:document onvisibilitychange={()=>{if(document.hidden) apagar()}}/>
<div class="guia" class:activa>
  <div class="estado">
    <strong>{activa?txt("Brújula activa","Compass on"):esperando?txt("Buscando rumbo…","Finding heading…"):txt("Brújula","Compass")}</strong>
    <button id="brujulaMovil" role="switch" aria-checked={activa||esperando} aria-label={txt("Brújula del móvil","Phone compass")}
      disabled={!compatible} onclick={()=>activa||esperando ? apagar() : encender()}><span></span></button>
  </div>
  <div class="giro" class:alineada>
    {#if alineada}
      ✓ {txt("En la dirección correcta","Facing the right way")}
    {:else if activa}
      <svg class:izquierda width="35" height="32" viewBox="0 0 36 32" fill="currentColor" aria-hidden="true"><path d="M1 30 Q3 9 23 8 V2 L35 11 L23 20 V14 Q9 15 7 30 Z"/></svg>
      {txt("Gira "+grados+"° a la "+(izquierda?"izquierda":"derecha"),"Turn "+grados+"° "+(izquierda?"left":"right"))}
    {:else}
      {puntoCardinal(actual.azimuth)}
    {/if}
  </div>
  <output>{#if activa}<span>{txt("Tu rumbo","Heading")} <b>{rumbo}°</b></span>{/if}
    <span>{txt("Luna","Moon")} {az}° · {txt("Altura","Altitude")} {Math.max(0,Math.round(actual.altitude))}°</span></output>
  {#if !compatible || orientacion.estado==='sinSensor'}
    <p role="status">{txt("Sin lectura del sensor. Usa el norte del mapa.","No sensor reading. Use north on the map.")}</p>
  {:else if orientacion.estado==='sinPermiso'}
    <p role="status">{txt("Sin permiso de orientación. Puedes usar el norte del mapa.","Orientation permission denied. Use north on the map.")}</p>
  {/if}
</div>
<style>
  .guia{background:linear-gradient(115deg,#121c2d,#0c1424);border:1px solid var(--borde);padding:3px 4.3% 0;border-radius:13px;font-size:clamp(.86rem,4vw,1.04rem)}
  .estado,.giro,output{display:flex;align-items:center;gap:10px}
  .estado:before{content:"";height:10px;width:10px;background:var(--suave);border-radius:50%}
  .activa .estado:before{background:#96f075}
  .estado button{display:grid;align-items:center;background:none;border:0;margin-left:auto;min-width:44px;min-height:44px;padding:0}
  button span{width:44px;border-radius:20px;background:#62738e;padding:2px}
  button span:after{content:"";display:block;width:20px;height:20px;border-radius:50%;background:white}
  button[aria-checked=true] span{background:var(--acento)}
  button[aria-checked=true] span:after{margin-left:auto}
  .giro{font:400 clamp(1.13rem,5.78vw,1.7rem)/1.22 var(--display);min-height:40px;padding:0 0 9px;gap:4%}
  svg{flex-shrink:0;width:10%}
  .izquierda{transform:scaleX(-1)}
  .alineada{color:#96f075}
  .guia output{display:flex;background:none;text-align:left;border-radius:0;font-weight:550;justify-content:space-between;border-top:1px solid var(--borde);padding:11px 1%;margin:0;gap:0;line-height:1.35}
  .activa output span:first-child{width:42%;padding-right:5px;border-right:1px solid var(--borde);color:var(--suave)}
  output span+span{padding-left:6px}
  b{color:var(--texto)}
  p{margin:0 0 10px}
</style>
