<script>
 import {extremos,txt} from '../nucleo/salida.js';
 import {pedirJson} from '../proveedores/http.js';
 import {distanciaKm} from '../nucleo/lugar.js';
 import {hm} from '../nucleo/formato.js';
 import {intervaloMareas} from '../nucleo/intervaloMareas.js';
 import {locale} from '../idioma/index.js';
 let {lugar,fecha,lunar=false,zona=null}=$props();
 let respuesta=$state(null),error=$state(false),intento=$state(0),sinCosta=$state(false);
 const metros=v=>v.toLocaleString(locale,{maximumFractionDigits:2,minimumFractionDigits:2})+'\u00a0m';
 $effect(()=>{
   const {lat,lon}=lugar;
   const c=new AbortController();
   intento;
   respuesta=null;error=false;sinCosta=false;
   const params=new URLSearchParams({latitude:lat,longitude:lon,hourly:'sea_level_height_msl',timeformat:'unixtime',timezone:'GMT',past_days:1,forecast_days:8,cell_selection:'sea'});
   pedirJson('https://marine-api.open-meteo.com/v1/marine?'+params,12000,c.signal).then(r=>{
     if(c.signal.aborted)return;
     if(!Number.isFinite(r.latitude)||!Number.isFinite(r.longitude))throw Error();
     if(distanciaKm({lat,lon},{lat:r.latitude,lon:r.longitude})>12){sinCosta=true;return;}
     if(!Array.isArray(r.hourly?.time)||!Array.isArray(r.hourly?.sea_level_height_msl)||r.hourly.time.length!==r.hourly.sea_level_height_msl.length||!r.hourly.sea_level_height_msl.some(Number.isFinite))throw Error();
     if(!c.signal.aborted)respuesta=r.hourly;
   }).catch(()=>{if(!c.signal.aborted)error=true});
   return ()=>c.abort();
 });
 const datos=$derived.by(()=>{
   if(!respuesta)return null;
   const t=respuesta.time.map(x=>x*1000),v=respuesta.sea_level_height_msl;
   const {incluye:diaLocal,hora}=intervaloMareas(fecha,lunar,zona);

   const puntos=t.flatMap((x,i)=>diaLocal(x)&&Number.isFinite(v[i])?[{t:x,v:v[i]}]:[]);
   if(puntos.length<2)return null;
   const niveles=puntos.map(p=>p.v),min=Math.min(...niveles),max=Math.max(...niveles);
   const x=a=>12+296*(a-puntos[0].t)/(puntos.at(-1).t-puntos[0].t);
   const y=a=>max===min?55:96-76*(a-min)/(max-min);
   return {puntos,x,y,hora,eventos:extremos(v).filter(e=>diaLocal(t[e.i])).map(e=>({...e,t:t[e.i]}))};
 });
</script>
{#if datos || respuesta}
<div class="mar">
 {#if datos}
  {@const {x,y,puntos,eventos,hora}=datos}
  {#if lunar}<small>{txt("De mediodía a mediodía. ⁺¹ Día siguiente.","Noon to noon. ⁺¹ Next day.")}</small>{/if}
  <svg viewBox="0 0 320 128" width="100%" aria-hidden="true">
   {#each [20,58,96] as a}<path d={'M12 '+a+'h296'} stroke="currentColor" opacity=".17" stroke-dasharray="4 4"/>{/each}
   {#each puntos as p,i}
    {#if i&&p.t-puntos[i-1].t===3600000}
     {@const q=puntos[i-1]}
     <polygon points={[x(q.t),103,x(q.t),y(q.v),x(p.t),y(p.v),x(p.t),103].join(' ')} fill="#a674ed" opacity=".17"/>
     <line x1={x(q.t)} y1={y(q.v)} x2={x(p.t)} y2={y(p.v)} stroke="var(--acento)" stroke-width="3" stroke-linecap="round"/>
    {/if}
    {#if i===0||i===puntos.length-1||[6,12,18].includes(hora(p.t))&&i>3&&i<puntos.length-3}
     <text x={x(p.t)} y="121" text-anchor="middle" fill="currentColor" font-size="12">{hora(p.t)}h</text>
    {/if}
   {/each}
   {#each eventos as e}<circle cx={x(e.t)} cy={y(e.v)} r="4" fill="var(--acento)" stroke="white"/>{/each}
  </svg>
  <div class="extremos">
   {#each eventos as e}
    <div><em>{e.alta?txt('Pleamar','High tide'):txt('Bajamar','Low tide')}</em><time>{hm(e.t,zona)}{lunar&&hora(e.t)<12?" ⁺¹":""}</time><strong>{metros(e.v)}</strong></div>
   {/each}
  </div>
  <small>{txt('Estimaciones horarias respecto al nivel medio del mar. Pueden variar en las rías. No usar para navegar ni decidir accesos.','Hourly estimates relative to mean sea level. Estuaries may vary. Not for navigation or access decisions.')}</small>
 {:else}<p>{txt('Sin datos para este día','No data for this day')}</p>{/if}
 <a href="https://open-meteo.com/en/docs/marine-weather-api">Open-Meteo · Copernicus Marine</a>
</div>
{/if}
{#if sinCosta}<p role="status">{txt("No hay datos de mareas suficientemente cercanos a este lugar.","No tide data close enough to this location.")}</p>
{:else if !respuesta&&!error}<p role="status">{txt("Consultando mareas…","Loading tides…")}</p>{/if}
{#if error}
 <p role="status">{txt("No se pudieron consultar las mareas para este punto.","Could not load tides for this spot.")}</p>
 <button onclick={()=>intento++}>{txt('Reintentar consulta de mareas','Retry tides')}</button>{/if}
<style>
.mar{margin:10px 0;font-variant-numeric:tabular-nums}
.mar svg{display:block;max-height:160px}
.extremos div{display:grid;grid-template-columns:1.4fr 1fr 1fr;border-top:1px solid var(--borde);padding:7px 0;font-size:clamp(.84rem,4vw,1.05rem)}
.extremos strong{text-align:right}
em{font-style:normal}
small,a{display:block;font-size:.8rem;color:var(--suave);margin-top:7px}
</style>
