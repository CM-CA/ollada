<script>
  import {onDestroy,untrack} from "svelte";
  import {semanaMapa} from "../nucleo/semana.js";
  import {hoy,alternarSelector,listaActual,itemActual} from '../estado/hoy.svelte.js';
  import {fijarLugar,renombrarActual,cancelarGpsPendiente} from '../estado/hoy/lugar.svelte.js';
  import {coordenadas,nombreVisible,distanciaKm} from '../nucleo/lugar.js';
  let sinMapa=$state(false), lista=$state(false), mareasAbiertas=$state(false);
  let ancho=$state(0),alto=$state(0);
  import {leer,guardar,txt} from '../nucleo/salida.js';
  import Mareas from './Mareas.svelte';
  import SelectorLugar from './SelectorLugar.svelte';
  const plan=new URLSearchParams(location.hash.split("?")[1]);
  const semana=semanaMapa(plan.get("inicio")??listaActual()[0]?.fecha, plan.get("fecha")??itemActual()?.fecha);
  let zoomPlan=$state(12), dia=$state(semana.dia), fallo=$state(false);
  let intento=$state(0);
  let favoritos=$state([].concat(leer('lugares',[])).filter(l=>Number.isFinite(l?.lat)&&Number.isFinite(l?.lon)&&Math.abs(l.lat)<=90&&Math.abs(l.lon)<=180).map(l=>({lat:l.lat,lon:l.lon,nombre:typeof l.nombre==='string'&&l.nombre.trim()?l.nombre.slice(0,120):coordenadas(l.lat,l.lon)})));
  const l=$derived(hoy.lugar);
  import {puntoCardinal} from '../nucleo/astro.js';
  import {destinoMapa} from '../nucleo/planMapa.js';
  import {trayectoria} from '../nucleo/trayectoria.js';
  import {hm} from '../nucleo/formato.js';
  import {locale} from '../idioma/index.js';
  let lunar=$state(plan.get('modo')==='luna'||(hoy.pestanaElegida&&hoy.pestana==='luna'));
  const horaMapa=hora=>hm(+hora,hoy.prev?.zona);
  let paso=$state(0);
  function fecha(i){
    const d=new Date();
    d.setHours(12,0,0,0);
    d.setDate(d.getDate()+i);
    return d;
  }
  // La acción principal, la pestaña inferior y Volver deben recuperar el mismo día.
  onDestroy(()=>{
    if(typeof location!=="undefined" && l && ["#/hoy","#/","","#"].includes(location.hash.split("?")[0])) {
      hoy.planMapa=destinoMapa(fecha(dia),lunar);
    }
  });
  const puntos=$derived(lunar&&l?trayectoria(fecha(dia),l.lat,l.lon,hoy.prev):[]);
  const actual=$derived(puntos[paso]||puntos[0]);
  $effect(()=>{void puntos; paso=0;});

  import {proyectar,desplazar,distanciaX,teselasDeVista,radioPrecision,zoomUbicacion} from '../nucleo/cartografia.js';
  let vista=$state(null), gesto=null, movido=false;
  import {seguirGps} from '../proveedores/gps.js';

  // Solo cambia la vista del mapa. El pin, la Luna y la previsión siguen ligados a l.
  let activo=$state(false), visible=$state(!document.hidden);
  let ubicacion=$state.raw(null), errorGps=$state("");
  const vistaActual=$derived(vista?.origen===l ? vista : null);
  const siguiendo=$derived(!!vistaActual?.seguir);
  const centro=$derived(siguiendo ? ubicacion ?? l : vistaActual?.punto ?? l ?? ubicacion);
  const zoom=$derived(vistaActual?.zoom ?? zoomPlan);
  const n=$derived(2**zoom);
  const formatoKm=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const distancia=metros=>metros<1000 ? Math.ceil(metros)+" m" : formatoKm.format(metros/1000)+" km";
  const errores={
    denegado:txt("Permite el acceso a la ubicación en el navegador y vuelve a intentarlo.","Allow location access in your browser and try again."),
    tiempo:txt("El GPS tarda demasiado. Prueba de nuevo al aire libre.","GPS timed out. Try again outdoors."),
    "no-disponible":txt("Ubicación no disponible. Comprueba el GPS del dispositivo.","Location unavailable. Check your device’s GPS.")
  };

  function localizar(){
    lista=false;
    if(hoy.selectorAbierto) alternarSelector();
    cancelarGpsPendiente();
    errorGps="";
    activo=true;
    vista={origen:l,seguir:true,zoom:ubicacion ? zoomUbicacion(ubicacion) : null};
  }
  function detener(codigo){
    activo=false;
    ubicacion=null;
    if(vistaActual?.seguir || vistaActual?.zoom!=null) vista=null;
    errorGps=errores[codigo] ?? "";
  }
  $effect(()=>{
    if(!activo || !visible) return;
    return untrack(()=>seguirGps(p=>{
      ubicacion=p;
      if(siguiendo && vista.zoom==null) vista.zoom=zoomUbicacion(p);
    },detener));
  });
  function visibilidad(){
    visible=!document.hidden;
    if(!visible) ubicacion=null;
  }
  function ampliar(delta){
    if(siguiendo || vistaActual?.zoom!=null) vista.zoom=zoom+delta;
    else zoomPlan=zoom+delta;
  }
  const pos=$derived(centro?proyectar(centro,n):{x:0,y:0});
  const x=$derived(pos.x),y=$derived(pos.y);
  const pin=$derived(l?proyectar(l,n):pos);
  const azul=$derived(ubicacion && proyectar(ubicacion,n));
  const columna=$derived(Math.floor(x)),fila=$derived(Math.floor(y));
  const teselas=$derived(teselasDeVista(pos,ancho,alto,n));
  function iniciar(e){
    if(!e.isPrimary||e.button!==0||sinMapa)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    movido=false;
    gesto={id:e.pointerId,x:e.clientX,y:e.clientY,pos};
  }
  function mover(e){
    if(gesto?.id!==e.pointerId)return;
    const dx=gesto.x-e.clientX,dy=gesto.y-e.clientY;
    if(!movido&&Math.hypot(dx,dy)<7)return;
    movido=true;
    sinMapa=false;
    vista={origen:l,punto:desplazar(gesto.pos,dx,dy,n),zoom:vistaActual?.zoom};
  }
  function terminar(e){if(gesto?.id===e.pointerId)gesto=null}
  function favorito(f){
    vista=null;lista=false;
    if(hoy.selectorAbierto)alternarSelector();
    fijarLugar(f.lat,f.lon,f.nombre,'busqueda');
  }
  const indice=$derived(favoritos.findIndex(a=>a.lat===l?.lat&&a.lon===l?.lon));
  function marcar(){
    favoritos=indice<0?[{lat:l.lat,lon:l.lon,nombre:nombreVisible(l.nombre)||coordenadas(l.lat,l.lon)},...favoritos]:favoritos.filter((_,i)=>i!==indice);
    fallo=!guardar('lugares',favoritos);
  }
  function renombrar(e){
    e.preventDefault();
    const nombre=new FormData(e.currentTarget).get("nombre").trim();
    if(!nombre||indice<0)return;
    favoritos=favoritos.map((f,i)=>i===indice?{...f,nombre}:f);
    const persistido=renombrarActual(nombre);
    fallo=!guardar("lugares",favoritos)||!persistido;
    e.currentTarget.closest("details").open=false;
  }
  function punto(e){
    const r=e.currentTarget.getBoundingClientRect();
    if(movido||sinMapa)return;
    const {lat,lon}=desplazar(pos,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,n);
    vista=null;
    fijarLugar(lat,lon,coordenadas(lat,lon),'busqueda');
  }
</script>
<svelte:document onvisibilitychange={visibilidad}/>
<div class="busca">
<button class="ubicacion" aria-expanded={hoy.selectorAbierto} onclick={()=>{lista=false;alternarSelector()}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>{txt('Buscar','Search')}</button>
  <button class="gps" class:activo={siguiendo} onclick={localizar} aria-label={txt("Mi ubicación","My location")}>
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>
      <path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>
    </svg>
    {txt("Mi ubicación","My location")}
  </button>
<button aria-expanded={lista} aria-label={txt('Lugares guardados','Saved places')} onclick={()=>{if(hoy.selectorAbierto)alternarSelector();lista=!lista}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 21V3H19V21L12 16Z"/></svg></button></div>
{#if activo}
  <div class="seguimiento">
    <div>
      {#if ubicacion}
        <strong>{txt("Precisión","Accuracy")} ±{distancia(ubicacion.precision)}</strong>
        {#if l}<span>{txt("Distancia al punto","Distance to pin")} · {distancia(distanciaKm(ubicacion,l)*1000)}</span>{/if}
      {:else}
        <span role="status">{txt("Buscando tu ubicación…","Finding your location…")}</span>
      {/if}
    </div>
    <button onclick={()=>detener()}>{txt("Detener","Stop")}</button>
  </div>
{:else if errorGps}
  <p class="error-gps" role="alert">{errorGps}</p>
{/if}
<SelectorLugar etiquetaGps={txt("Elegir mi ubicación como punto fotográfico","Set my location as the photo spot")}/>
{#if lista && !favoritos.length}<p>{txt('Aún no has guardado lugares.','No saved places yet.')}</p>{/if}
{#if lista && favoritos.length}
  <div class="fav">{#each favoritos as f}<button aria-pressed={l?.lat===f.lat&&l?.lon===f.lon} onclick={()=>favorito(f)}>★ {nombreVisible(f.nombre)}</button>{/each}</div>
{/if}
{#if l || ubicacion}
  <div class="espacio-mapa">
  <div class="mapa" class:sinMapa bind:clientWidth={ancho} bind:clientHeight={alto}>

    <button class="plano" onpointerdown={iniciar} onpointermove={mover} onpointerup={terminar} onpointercancel={terminar} onlostpointercapture={terminar} aria-label={txt('Toca para elegir un lugar','Tap to select a place')} onclick={e=>{if(e.detail)punto(e);else alternarSelector()}}>
      {#key intento}
      {#each teselas.columnas as a (a)}
        {#each teselas.filas as b (b)}
          {#if b>=0&&b<n}
            <img onload={e=>{e.currentTarget.style.visibility="";if(a===columna&&b===fila)sinMapa=false}} onerror={e=>{e.currentTarget.style.visibility="hidden";if(a===columna&&b===fila)sinMapa=true}} src={'https://tile.openstreetmap.org/'+zoom+'/'+(((a%n)+n)%n)+'/'+b+'.png'} alt="" width="256" height="256" style:left={'calc(50% + '+((a-x)*256)+'px)'} style:top={'calc(50% + '+((b-y)*256)+'px)'}/>
          {/if}
        {/each}
      {/each}
      {/key}
      {#if lunar && actual}
        <svg class="orbita" aria-hidden="true" viewBox="-100 -100 200 200" style:left={'calc(50% + '+distanciaX(pin.x,x,n)+'px)'} style:top={'calc(50% + '+((pin.y-y)*256)+'px)'}>
          <circle r="80" fill="none" stroke="#e8ecff99" stroke-dasharray="2 4"/>
          <line x2={actual.x} y2={actual.y} stroke="#b6ceff" stroke-width="2.5"/>
          {#each puntos as punto}
            <circle cx={punto.x} cy={punto.y} r="4" fill={punto.tipo==='sale'?'#ffcd75':'#e2ebff'} stroke="#122444" stroke-width="1.5"/>
          {/each}
          <g transform={'translate('+actual.x+' '+actual.y+')'}>
            <circle r="13" fill="#152848" stroke="#c1daff" stroke-width="1.5"/>
            <path fill="#fff1bc" d="M2 -9 A9 9 0 1 0 9 3 A8 8 0 0 1 2 -9"/>
          </g>
        </svg>
      {/if}
      {#if l}<span style:left={'calc(50% + '+distanciaX(pin.x,x,n)+'px)'} style:top={'calc(50% + '+((pin.y-y)*256)+'px)'} class="pin" aria-hidden="true"></span>{/if}
    </button>
    {#each favoritos as f,i}
      {#if i!==indice}
        {@const dx=distanciaX(proyectar(f,n).x,x,n)}
        {@const dy=(proyectar(f,n).y-y)*256}
        {#if Math.abs(dx)<400 && Math.abs(dy)<300}
          <button class="sitio" style:left={'calc(50% + '+dx+'px)'} style:top={'calc(50% + '+dy+'px)'} aria-label={nombreVisible(f.nombre)} onclick={()=>favorito(f)}>★</button>
        {/if}
      {/if}
    {/each}
    {#if azul}
      <svg class="posicion" aria-hidden="true" width="100%" height="100%">
        <g transform={'translate('+(ancho/2+distanciaX(azul.x,x,n))+' '+(alto/2+(azul.y-y)*256)+')'}>
          <circle class="precision" r={radioPrecision(ubicacion,n)} fill="#298aff" fill-opacity=".2" stroke="#429bff" stroke-width="1.5"/>
          <circle r="13" fill="#3091ff" fill-opacity=".24"/>
          <circle class="punto-azul" r="8" fill="#0978f7" stroke="white" stroke-width="3"/>
        </g>
      </svg>
    {/if}
    {#if l && vistaActual}<button class="centrar" onclick={()=>vista=null}>{txt('Volver al punto','Recenter')}</button>{/if}
    {#if l}<button class="modo" aria-pressed={lunar} onclick={()=>{lunar=!lunar;vista=null}}>
      <svg width="20" height="20" viewBox="-12 -12 24 24" fill="currentColor" aria-hidden="true"><path d="M2 -9 A9 9 0 1 0 9 3 A8 8 0 0 1 2 -9"/></svg>
      {txt('Luna','Moon')}
    </button>{/if}
    <span class="norte"  aria-hidden="true">↑ N</span>
    <div class="zoom"><button aria-label="Zoom +" disabled={zoom>=18} onclick={()=>ampliar(1)}>+</button><button aria-label="Zoom −" disabled={zoom<=3} onclick={()=>ampliar(-1)}>−</button></div>
    <a class="credito" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
  </div>
  {#if l}
  <section class="ficha">
    <div class="nombre">
      {#if Math.abs(l.lat-42.23094)<.0025 && Math.abs(l.lon+8.72546)<.003}<div class="castro" aria-hidden="true"></div>{/if}
      <h2 aria-live="polite">{nombreVisible(favoritos[indice]?.nombre||hoy.nombreLugar)||coordenadas(l.lat,l.lon)}</h2>
      <button aria-pressed={indice>=0} aria-label={indice<0?txt("Guardar lugar","Save place"):txt("Quitar de favoritos","Remove favorite")} onclick={marcar}>
        <svg width="22" height="24" viewBox="0 0 24 24" fill={indice>=0?'currentColor':'none'} stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 22V3H19V22L12 17Z"/></svg>
      </button>
    </div>
    {#if indice>=0}<details><summary>{txt('Editar nombre','Rename')}</summary>
    {#key favoritos[indice]}
      <form class="alias" onsubmit={renombrar}>
        <label>{txt("Nombre del favorito","Favorite name")}
          <input name="nombre" pattern=".*\S.*" required maxlength="54" value={nombreVisible(favoritos[indice].nombre)} />
        </label>
        <button type="submit">{txt("Guardar","Save")}</button>
      </form>
    {/key}</details>{/if}
    {#if sinMapa}
      <p role="status">{txt('No se pudo cargar el mapa. Puedes buscar por nombre.','Map unavailable. Search by name.')}</p>
      <button onclick={()=>{intento++;sinMapa=false;vista=null}}>{txt("Reintentar","Try again")}</button>
    {:else}
      <small>{txt('Arrastra para explorar o toca para cambiar el punto.','Drag to explore or tap to switch places.')}</small>
    {/if}
    <select class="fecha-mapa" aria-label={txt('Fecha del mapa','Map date')} bind:value={dia}>
      {#each semana.dias as i}
        <option value={i}>{lunar?txt('Noche del ','Night of '):''}{fecha(i).toLocaleDateString(locale,{weekday:lunar?undefined:'long',day:'numeric',month:'long'})}</option>
      {/each}
    </select>
    {#if lunar}
      <section class="lunar">
        {#if actual}
          <output aria-live="polite">{Math.round(actual.azimuth)%360}° {puntoCardinal(actual.azimuth)} · {txt('Altura','Altitude')} {Math.max(0,Math.round(actual.altitude))}°</output>
          <div class="horas">
            {#each puntos as punto,i}
              <button aria-pressed={actual===punto} onclick={()=>paso=i}>
                {punto.tipo==='sale'?txt('Salida','Rise'):punto.tipo==='puesta'?txt('Puesta','Set'):i?'+'+i*3+' h':txt('Inicio','Start')}
                <strong>{horaMapa(punto.hora)}{punto.siguiente?' ⁺¹':''}</strong>
              </button>
            {/each}
          </div>
          <small>{txt('Elige una hora para ver hacia dónde mirar.','Choose a time to see where to look.')} {hoy.prev?.zona?txt("Hora local del lugar.","Local time at this location."):txt("Hora del dispositivo.","Device time.")}{puntos.some(p=>p.siguiente)?txt(' ⁺¹ Día siguiente.',' ⁺¹ Next day.'):''}</small>
        {:else}
          <p>{txt('La Luna no aparece sobre el horizonte esta noche.','The Moon stays below the horizon tonight.')}</p>
        {/if}
      </section>
    {/if}
  <details class="mareas-plegadas" bind:open={mareasAbiertas}>
    <summary>{txt("Mareas","Tides")}</summary>
    {#if mareasAbiertas}<Mareas lugar={l} {dia} {lunar} zona={hoy.prev?.zona}/>{/if}
  </details>
  <a class="primaria" href="#/hoy">{txt('Planificar aquí','Plan here')}</a>
  </section>
  {:else}
    <p class="ficha">{sinMapa ? txt("Mapa no disponible. Busca un lugar por nombre.","Map unavailable. Search for a place by name.") :
      txt("Toca el mapa para elegir el punto fotográfico.","Tap the map to choose your photo spot.")}</p>
  {/if}
  </div>
  {#if fallo}<p role="status">{txt("Solo para esta sesión","Session only")}</p>{/if}

{:else if !activo && !errorGps}<p>{hoy.estado}</p>{/if}
<style>
  .orbita{position:absolute;width:min(78cqw,76cqh,370px);transform:translate(-50%,-50%);pointer-events:none;filter:drop-shadow(0 1px 2px #091427)}
  .modo{position:absolute;top:10px;left:64px;display:flex;align-items:center;gap:6px;border-radius:22px;background:#141a28;color:#fff;padding:6px 15px;min-height:44px}
  .modo[aria-pressed=true],.horas button[aria-pressed=true]{background:#c9dcff;color:#122342;border-color:#accaff}
  .ficha .fecha-mapa{margin:10px 0;width:100%;font-size:.98rem;padding-inline:12px;border-color:var(--linea)}
  .lunar output{display:block;font-size:1rem;font-weight:650;margin:6px 0;padding:4px;background:none}
  .horas{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:5px;margin:9px 0}
  .horas button{padding:7px 1px;background:transparent;border:1px solid var(--borde);font-size:.84rem;border-radius:12px}
  .horas strong{display:block;color:inherit;font-size:1rem}
  .norte{position:absolute;left:12px;top:12px;padding:6px 10px;background:#141a28;color:white;border-radius:12px;pointer-events:none}

  .alias{display:flex;align-items:end;gap:8px;flex-wrap:wrap;margin:12px 0}
  .alias label{flex:1 1 9rem;min-width:0;margin:0;font-size:.95rem}
  .alias label input{margin-bottom:0}
  .alias button{min-height:44px;background:var(--lila)}
  .fav button[aria-pressed=true]{background:var(--lila);border-color:var(--acento)}

  .busca,.nombre{display:flex;align-items:center;gap:10px;justify-content:space-between}
  .busca button,.nombre button{display:flex;align-items:center;gap:10px;background:transparent}
  .busca{gap:7px;flex-wrap:wrap}
  .busca button{justify-content:center;gap:6px;padding:8px;min-width:44px}
  .busca svg{flex-shrink:0}
  .busca .ubicacion{flex:1 1 auto;font-weight:500}
  .busca .gps{flex:1 1 auto;font-size:.96rem}
  .busca .gps svg{color:#2676d9}
  .busca .gps.activo{color:white;background:#1257ae;border-color:#1257ae}
  .busca .gps.activo svg{color:inherit}
  .seguimiento{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:.93rem}
  .seguimiento:before{content:"";flex:none;width:10px;height:10px;margin-left:5px;border-radius:50%;background:#0978f7;box-shadow:0 0 0 2px white,0 0 0 5px #278bff38}
  .seguimiento div{min-width:0}
  .seguimiento span{display:block;color:var(--suave)}
  .seguimiento button{margin-left:auto;background:transparent;font-size:.9rem}
  .error-gps{font-size:.95rem;margin-bottom:0}
  .posicion{position:absolute;inset:0;pointer-events:none;overflow:hidden}
  .punto-azul{filter:drop-shadow(0 1px 2px #001c5666)}
  .nombre button{color:var(--acento);border:0}
  .castro{flex:none;width:24%;aspect-ratio:1.23;background:url('../portadas/plan.webp') 38.3% 84.9% / 897% auto;border-radius:8px}
  .ficha small{display:block;color:var(--suave);margin-bottom:6px}
  .nombre h2{overflow-wrap:anywhere;flex:1;margin:0;min-width:0}
  .ficha{position:relative;background:var(--tarjeta);border-radius:20px 20px 0 0;border-top:1px solid var(--borde);padding:10px 16px 18px;margin:-20px -16px 0}
  .nombre{margin-bottom:6px}
  .nombre h2{font-size:1.21rem}
  .nombre .castro{width:55px}
  .mareas-plegadas{margin-top:10px;border-top:1px solid var(--linea)}
  .ficha details summary{padding:9px 0}
  .ficha .primaria{color:var(--fondo);margin-top:14px}
  .mapa{container-type:size;position:relative;overflow:hidden;background:var(--gris-fondo)}
  .centrar{position:absolute;bottom:51px;left:10px;font-size:.88rem}

  .plano:active{cursor:grabbing}
  .plano{touch-action:pinch-zoom;user-select:none;position:absolute;inset:0;width:100%;border:0;cursor:crosshair;background:transparent;overflow:hidden;padding:0}
  img{position:absolute;border-radius:0;pointer-events:none;max-width:none;width:256px;height:256px}
  .mapa{height:clamp(245px,39svh,470px);margin:14px -16px 0;border-radius:0}
  .mapa img{filter:invert(1) hue-rotate(180deg) saturate(.64) brightness(1.13) contrast(.82)}
  .mapa .pin,.mapa .sitio{position:absolute;left:50%;top:50%;width:32px;height:32px;min-height:0;padding:0;transform:translate(-50%,-100%);background:var(--acento);color:var(--fondo);border:2px solid #fff;border-radius:50%;box-shadow:0 3px 8px #0008}
  .mapa .pin{transform:translate(-50%,-110%) rotate(-45deg);border-bottom-left-radius:0;pointer-events:none}
  .pin:after{content:'';display:block;background:#121826;border-radius:50%;margin:8px;width:12px;height:12px}
  .sinMapa{background:linear-gradient(90deg,#ffffff10 1px,transparent 1px),linear-gradient(#ffffff10 1px,transparent 1px),#151e34;background-size:34px 34px}
  .sinMapa img{visibility:hidden!important}
  .sinMapa .plano{cursor:default;touch-action:pan-y}
  .mapa .sitio{width:44px;height:44px}
  .zoom{position:absolute;right:10px;top:10px;display:grid;gap:4px}
  .zoom button{font-size:22px;width:44px;background:var(--tarjeta)}
  .credito{position:absolute;bottom:24px;right:0;background:white;color:#243145;padding:3px;font-size:12px}
  .fav{display:flex;gap:5px;overflow:auto;margin-top:8px}.fav button{white-space:nowrap}
  .busca .ubicacion,.alias input,.nombre h2{min-width:0}
  .nombre button,.zoom button{min-width:44px;min-height:44px;padding:0;justify-content:center}
  .alias label{min-width:min(100%,10rem)}
  .ficha summary{display:flex;align-items:center;min-height:44px;color:var(--acento);cursor:pointer}
  .ficha summary:after{content:"＋";margin-left:auto}
  .ficha details[open] summary:after{content:"−"}
  .horas button{min-height:52px;font-variant-numeric:tabular-nums}
  @media(max-width:360px){.mapa,.ficha{margin-inline:-12px}}
  @media(min-width:740px) and (min-height:480px){
    .espacio-mapa{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(310px,1fr);gap:16px;align-items:start;margin-top:14px}
    .mapa{position:sticky;top:12px;margin:0;height:clamp(320px,calc(100svh - 235px),610px);border-radius:16px}
    .credito{bottom:0}
    .ficha{margin:0;border:1px solid var(--borde);border-radius:16px;padding:16px;min-width:0}

    .horas{grid-template-columns:repeat(3,minmax(0,1fr))}
  }
</style>
