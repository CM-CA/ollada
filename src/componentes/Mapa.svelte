<script>
  import {hoy,alternarSelector} from '../estado/hoy.svelte.js';
  import {fijarLugar} from '../estado/hoy/lugar.svelte.js';
  import {calcularDia} from '../nucleo/astro.js';
  import {coordenadas} from '../nucleo/lugar.js';
  import {locale} from "../idioma/index.js";
  import {hm} from '../nucleo/formato.js';
  import {leer,guardar,txt} from '../nucleo/salida.js';
  import Mareas from './Mareas.svelte';
  import SelectorLugar from './SelectorLugar.svelte';
  let zoom=$state(12), tarde=$state(true), dia=$state(0), fallo=$state(false);
  let favoritos=$state([].concat(leer('lugares',[])).filter(l=>Number.isFinite(l?.lat)&&Number.isFinite(l?.lon)&&Math.abs(l.lat)<=90&&Math.abs(l.lon)<=180));
  const l=$derived(hoy.lugar);
  const sol=$derived.by(()=>{
    if(!l)return null;
    const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+dia);
    return calcularDia(d,l.lat,l.lon).sol;
  });
  const az=$derived(sol&&(tarde?sol.azPuesta:sol.azAmanecer));
  const n=$derived(2**zoom);
  const x=$derived(l?(l.lon+180)/360*n:0);
  const y=$derived(l?(1-Math.asinh(Math.tan(Math.max(-85.05,Math.min(85.05,l.lat))*Math.PI/180))/Math.PI)/2*n:0);
  const indice=$derived(favoritos.findIndex(a=>a.lat===l?.lat&&a.lon===l?.lon));
  function marcar(){
    favoritos=indice<0?[{lat:l.lat,lon:l.lon,nombre:l.nombre||coordenadas(l.lat,l.lon)},...favoritos]:favoritos.filter((_,i)=>i!==indice);
    fallo=!guardar('lugares',favoritos);
  }
  function punto(e){
    const r=e.currentTarget.getBoundingClientRect();
    const u=x+(e.clientX-r.left-r.width/2)/256, v=y+(e.clientY-r.top-r.height/2)/256;
    const lon=((u/n*360)%360+360)%360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*v/n)))*180/Math.PI;
    fijarLugar(lat,lon,coordenadas(lat,lon),'busqueda');
  }
</script>
<button class="accion" onclick={alternarSelector}>{hoy.nombreLugar||txt('Buscar lugar','Search location')} · {txt('Cambiar','Change')}</button>
<SelectorLugar/>
{#if favoritos.length}
  <div class="fav">{#each favoritos as f}<button onclick={()=>fijarLugar(f.lat,f.lon,f.nombre,'busqueda')}>★ {f.nombre}</button>{/each}</div>
{/if}
{#if l && sol}
  <div class="mapa">
    <button class="plano" aria-label={txt('Toca para elegir un lugar','Tap to select a place')} onclick={e=>{if(e.detail)punto(e);else alternarSelector()}}>
      {#each [-2,-1,0,1,2] as i}
        {#each [-1,0,1] as j}
          {@const a=Math.floor(x)+i}
          {@const b=Math.floor(y)+j}
          {#if b>=0&&b<n}
            <img src={'https://tile.openstreetmap.org/'+zoom+'/'+((a+n)%n)+'/'+b+'.png'} alt="" width="256" height="256" style:left={'calc(50% + '+((a-x)*256)+'px)'} style:top={'calc(50% + '+((b-y)*256)+'px)'}/>
          {/if}
        {/each}
      {/each}
      {#if Number.isFinite(az)}<span class="rayo" style:transform={'rotate('+(az-90)+'deg)'}></span>{/if}
      <span class="pin"></span>
    </button>
    <div class="zoom"><button aria-label="Zoom +" disabled={zoom>=18} onclick={()=>zoom++}>+</button><button aria-label="Zoom −" disabled={zoom<=3} onclick={()=>zoom--}>−</button></div>
    <a class="credito" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
  </div>
  <small>{txt('Toca el mapa para mover el punto. Norte arriba.','Tap to move the pin. North is up.')}</small>
  <div class="box">
    <div class="pills">
      <button aria-pressed={!tarde} onclick={()=>tarde=false}>{txt('Amanecer','Sunrise')}</button>
      <button aria-pressed={tarde} onclick={()=>tarde=true}>{txt('Puesta de sol','Sunset')}</button>
    </div>
    <select aria-label={txt('Día','Day')} bind:value={dia}>{#each [0,1,2,3,4,5,6] as i}<option value={i}>{new Date(Date.now()+i*86400000).toLocaleDateString(locale,{weekday:'long',day:'numeric',month:'short'})}</option>{/each}</select>
    <output>{hm((tarde?sol.puesta:sol.amanecer)?.getTime())} · {Number.isFinite(az)?Math.round(az)%360+'°':'—'} {tarde?sol.palabraPuesta||'':sol.palabraAmanecer||''}</output>
    <p>{txt('Hora del dispositivo','Device time')} · {coordenadas(l.lat,l.lon)}</p>
    <button class="accion" onclick={marcar}>{indice<0?txt('☆ Guardar lugar','☆ Save place'):txt('★ Quitar de favoritos','★ Remove favorite')}</button>
    {#if fallo}<p>{txt('Solo para esta sesión','Session only')}</p>{/if}
    <p><a href={'https://www.openstreetmap.org/?mlat='+l.lat+'&mlon='+l.lon}>{txt('Abrir en OpenStreetMap','Open in OpenStreetMap')}</a></p>
  </div>
  <Mareas lugar={l}/>
{:else}<p>{hoy.estado}</p>{/if}
<style>
  .mapa{height:285px;position:relative;margin:15px 0 6px;border-radius:20px;overflow:hidden;background:var(--gris-fondo)}
  .plano{position:absolute;inset:0;width:100%;border:0;cursor:crosshair;background:transparent;overflow:hidden}
  img{position:absolute;max-width:none;width:256px;height:256px}
  .pin,.rayo{position:absolute;left:50%;top:50%}
  .pin{background:#6334ad;box-shadow:0 2px 6px #0007;border:4px solid white;width:22px;height:22px;border-radius:50%;transform:translate(-50%,-50%)}
  .rayo{width:125px;height:4px;background:orange;transform-origin:left center;box-shadow:0 0 3px #584125}
  .rayo:after{content:'';position:absolute;right:0;top:-9px;width:22px;height:22px;background:#ffb121;border-radius:50%;box-shadow:0 0 0 5px #ffba3355}
  .zoom{position:absolute;right:10px;top:10px;display:grid;gap:4px}
  .zoom button{font-size:22px;width:44px;background:var(--tarjeta)}
  .credito{position:absolute;bottom:0;right:0;background:white;color:#243145;padding:3px;font-size:12px}
  .fav{display:flex;gap:5px;overflow:auto;margin-top:8px}.fav button{white-space:nowrap}
</style>
