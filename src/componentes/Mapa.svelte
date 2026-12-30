<script>
  import {onDestroy,untrack,tick} from "svelte";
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
  const diaBase=new Date();
  const semana=semanaMapa(plan.get("inicio")??listaActual()[0]?.fecha, plan.get("fecha")??itemActual()?.fecha,diaBase);
  let zoomPlan=$state(12), dia=$state(semana.dia), fallo=$state(false);
  let intento=$state(0);
  let favoritos=$state([].concat(leer('lugares',[])).filter(l=>Number.isFinite(l?.lat)&&Number.isFinite(l?.lon)&&Math.abs(l.lat)<=90&&Math.abs(l.lon)<=180).map(l=>({lat:l.lat,lon:l.lon,nombre:typeof l.nombre==='string'&&l.nombre.trim()?l.nombre.slice(0,120):coordenadas(l.lat,l.lon)})));
  const l=$derived(hoy.lugar);
  import Brujula from './Brujula.svelte';
  import {orientacion} from '../estado/orientacion.svelte.js';
  import {indiceFaseLuna} from '../nucleo/cielo.js';
  import {LUNAS} from '../imagenes/cielos.js';
  import {getMoonIllumination} from 'suncalc';
  import {destinoMapa} from '../nucleo/planMapa.js';
  import {trayectoria} from '../nucleo/trayectoria.js';
  import {hm,conZona} from '../nucleo/formato.js';
  import {locale} from '../idioma/index.js';
  let lunar=$state(plan.get('modo')==='luna'||(hoy.pestanaElegida&&hoy.pestana==='luna'));
  function fecha(i){
    const d=new Date(diaBase);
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
  const instante=$derived(plan.has("hora") && plan.get('fecha')===destinoMapa(fecha(dia),true).dia ? Number(plan.get('hora')) : null);
  const lugar=$derived(l && (nombreVisible(favoritos[indice]?.nombre||hoy.nombreLugar)||coordenadas(l.lat,l.lon)));
  const enLuna=$derived(lunar && !!l);
  import {proyectar,desplazar,distanciaX,teselasDeVista,radioPrecision,zoomUbicacion} from '../nucleo/cartografia.js';
  let vista=$state(null), gesto=null, movido=false;
  import {seguirGps} from '../proveedores/gps.js';

  // El seguimiento nunca reemplaza el punto fotográfico ni solicita otra previsión.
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
    vista={origen:l,gps:true,seguir:true,zoom:ubicacion ? zoomUbicacion(ubicacion) : null};
  }
  function detener(codigo){
    activo=false;
    ubicacion=null;
    seleccionGps=null;
    if(vistaActual?.gps) vista=null;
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
  // La consulta GPS es temporal. La órbita y la brújula comparten observador
  // y horario, sin aplicar la zona del destino a la ubicación del teléfono.
  const desdeGps=$derived(enLuna && !!vistaActual?.gps && !!ubicacion);
  const observador=$derived(desdeGps ? ubicacion : l);
  const prevision=$derived(desdeGps ? null : hoy.prev);
  const origen=$derived(desdeGps ? azul : pin);
  const horaMapa=hora=>hm(+hora,prevision?.zona);
  const horaCorta=$derived(conZona(prevision?.zona,z=>new Intl.DateTimeFormat(locale,{
    hour:"2-digit",minute:"2-digit",hourCycle:"h23",...z
  })));
  const puntos=$derived(enLuna ? trayectoria(fecha(dia),observador.lat,observador.lon,prevision,instante) : []);
  let horas=$state(), seleccionPlan=$state.raw(null), seleccionGps=$state.raw(null);
  const paso=$derived.by(()=>{
    const seleccion=desdeGps && seleccionGps?.lugar===l && seleccionGps.dia===dia ? seleccionGps : seleccionPlan;
    if(seleccion?.dia===dia && seleccion.lugar===l){
      // La salida y la puesta varían unos segundos entre lecturas GPS.
      const indice=puntos.findIndex(p=>+p.hora===seleccion.hora);
      if(indice>=0)return indice;
      if(seleccion.indice<puntos.length)return seleccion.indice;
    }
    return Math.max(0,puntos.findIndex(p=>+p.hora===instante));
  });
  const actual=$derived(puntos[paso]);
  // Explorar la órbita o volver con Atrás no cambia la hora de la salida.
  // Una lectura desde el GPS no corresponde necesariamente al punto de la foto.
  const usarHora=$derived(enLuna && !vistaActual?.gps && prevision?.zona && actual &&
    seleccionPlan?.dia===dia && seleccionPlan.lugar===l && seleccionPlan.hora===+actual.hora);
  function planificar(hora){
    hoy.horaMapa=lunar && l && !vistaActual?.gps ? {
      fecha:destinoMapa(fecha(dia),true).dia,lat:l.lat,lon:l.lon,zona:prevision?.zona,hora
    } : null;
  }
  function elegirHora(indice){
    const seleccion={dia,lugar:l,indice,hora:+puntos[indice].hora};
    if(desdeGps) seleccionGps=seleccion;
    else seleccionPlan=seleccion;
  }
  $effect(()=>{
    const boton=horas?.children[paso];
    if(!boton) return;
    if(boton.offsetLeft < horas.scrollLeft) horas.scrollLeft=boton.offsetLeft;
    else if(boton.offsetLeft+boton.offsetWidth>horas.scrollLeft+horas.clientWidth)
      horas.scrollLeft=boton.offsetLeft+boton.offsetWidth-horas.clientWidth;
  });

  let faltanTeselas=false;
  function reintentarMapa(){
    faltanTeselas=false;
    sinMapa=false;
    intento++;
  }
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
    vista={origen:l,gps:vistaActual?.gps,punto:desplazar(gesto.pos,dx,dy,n),zoom:vistaActual?.zoom};
  }
  function terminar(e){if(gesto?.id===e.pointerId)gesto=null}
  function favorito(f){
    vista=null;lista=false;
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
    vista=null;lista=false;
    fijarLugar(lat,lon,coordenadas(lat,lon),'busqueda');
  }
</script>
<svelte:window ononline={()=>{if(faltanTeselas || sinMapa)reintentarMapa()}}/>
<svelte:document onvisibilitychange={visibilidad}/>
{#snippet gps()}
  <button class="gps" class:activo={siguiendo} onclick={localizar} aria-label={txt("Mi ubicación","My location")}>
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>
      <path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>
    </svg>
    {#if !enLuna}{txt("Mi ubicación","My location")}{/if}
  </button>
{/snippet}
{#snippet cambiarModo()}
  {#if l}<button class="modo" aria-pressed={lunar} onclick={()=>{lunar=!lunar;if(!vistaActual?.gps)vista=null}}>
    <svg width="20" height="20" viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 -9 A9 9 0 1 0 9 3 A8 8 0 0 1 2 -9"/></svg>
    {txt('Luna','Moon')}
  </button>{/if}
{/snippet}
{#snippet guardarLugar()}
  <button aria-pressed={indice>=0} aria-label={indice<0?txt("Guardar lugar","Save place"):txt("Quitar de favoritos","Remove favorite")} onclick={marcar}>
    <svg width="22" height="24" viewBox="0 0 24 24" fill={indice>=0?'currentColor':'none'} stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 22V3H19V22L12 17Z"/></svg>
  </button>
{/snippet}
{#if enLuna}
  <div class="encabezado">
    {@render cambiarModo()}
    <div class="nombre">
      <h2 aria-live="polite"><button class="subtitulo" aria-expanded={hoy.selectorAbierto} onclick={async()=>{lista=false;alternarSelector();await tick();document.getElementById("ciudad")?.focus()}}>
        {desdeGps ? txt("Mi ubicación","My location") : lugar}
      </button></h2>
      {#if !desdeGps}{@render guardarLugar()}{/if}
    </div>
  </div>
{/if}
<div class="busca">
  <button class="ubicacion" aria-expanded={hoy.selectorAbierto} onclick={()=>{lista=false;alternarSelector()}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>{txt('Buscar','Search')}</button>
  {#if !enLuna}{@render gps()}{/if}
  <button aria-expanded={lista} aria-label={txt('Lugares guardados','Saved places')} onclick={()=>{if(hoy.selectorAbierto)alternarSelector();lista=!lista}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 5h9M3 11h7M3 17h7M15 4h6v15l-3-3-3 3Z"/></svg>
    {#if enLuna}{txt("Guardados","Saved")}{/if}
  </button>
</div>
{#if activo}
  <div class="seguimiento">
    <div>
      {#if ubicacion}
        {#if !enLuna}<strong>{txt("Precisión","Accuracy")} ±{distancia(ubicacion.precision)}</strong>{/if}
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
  <div class="espacio-mapa" class:mapa-lunar={enLuna}>
  <div class="mapa" class:sinMapa bind:clientWidth={ancho} bind:clientHeight={alto}>

    <button class="plano" onpointerdown={iniciar} onpointermove={mover} onpointerup={terminar} onpointercancel={terminar} onlostpointercapture={terminar} aria-label={txt('Toca para elegir un lugar','Tap to select a place')} onclick={e=>{if(e.detail)punto(e);else alternarSelector()}}>
      {#key intento}
      {#each teselas.columnas as a (a)}
        {#each teselas.filas as b (b)}
          {#if b>=0&&b<n}
            <img onload={e=>{e.currentTarget.style.visibility="";if(a===columna&&b===fila)sinMapa=false}} onerror={e=>{faltanTeselas=true;e.currentTarget.style.visibility="hidden";if(a===columna&&b===fila)sinMapa=true}} src={'https://tile.openstreetmap.org/'+zoom+'/'+(((a%n)+n)%n)+'/'+b+'.png'} alt="" width="256" height="256" style:left={'calc(50% + '+((a-x)*256)+'px)'} style:top={'calc(50% + '+((b-y)*256)+'px)'}/>
          {/if}
        {/each}
      {/each}
      {/key}
      {#if lunar && actual}
        <svg class="orbita" aria-hidden="true" viewBox="-100 -100 200 200" style:left={'calc(50% + '+distanciaX(origen.x,x,n)+'px)'} style:top={'calc(50% + '+((origen.y-y)*256)+'px)'}>
          <circle r="80" fill="none" stroke="#ffd170" stroke-dasharray="2.4 3.4"/>
          <g transform={'rotate('+actual.azimuth+')'} fill="#ffce65" stroke="#ffce65">
            <path d="M0 0 V-68" stroke-width="1.5"/><path d="M-3 -65 L0 -71 L3 -65Z"/>
          </g>
          {#each puntos as punto}
            <circle cx={punto.x} cy={punto.y} r="2.2" fill="#ffcd75"/>
          {/each}
          <g transform={'translate('+actual.x+' '+actual.y+')'} style="filter:drop-shadow(0 0 5px #ffbd52)">
            <circle r="8" fill="#142137"/>
            <image x="-11" y="-11" width="22" height="22" href={LUNAS[indiceFaseLuna(getMoonIllumination(actual.hora).phase)]}/>
          </g>
        </svg>
      {/if}
      {#if l}<span style:left={'calc(50% + '+distanciaX(pin.x,x,n)+'px)'} style:top={'calc(50% + '+((pin.y-y)*256)+'px)'} class="pin" aria-hidden="true">
        {#if lunar}<svg width="18" height="18" viewBox="0 0 24 24" fill="#110d21"><path d="M2 6h5l2-3h6l2 3h5v15H2Z"/><circle cx="12" cy="13" r="4" fill="none" stroke="var(--acento)" stroke-width="2"/></svg>{/if}
      </span>{/if}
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
          {#if enLuna && orientacion.estado==="activa"}
            <defs><linearGradient id="luz-rumbo" x1="0" x2="0" y1="1" y2="0"><stop stop-color="#1286ff" stop-opacity=".85"/><stop offset="1" stop-color="#1286ff" stop-opacity="0"/></linearGradient></defs>
            <path class="cono" d="M0 0L-35 -92H35Z" fill="url(#luz-rumbo)" transform={'rotate('+orientacion.rumbo+')'}/>
          {/if}
          <circle r="13" fill="#3091ff" fill-opacity=".24"/>
          <circle class="punto-azul" r="8" fill="#0978f7" stroke="white" stroke-width="3"/>
        </g>
      </svg>
    {/if}
    {#if l && vistaActual}<button class="centrar" onclick={()=>vista=null}>{txt('Volver al punto','Recenter')}</button>{/if}
    {#if !enLuna}{@render cambiarModo()}{:else}
      {@render gps()}
      {#if ubicacion}
        <span class="exactitud">{txt("Precisión","Accuracy")} ±{distancia(ubicacion.precision)}</span>
      {/if}
    {/if}
    <span class="norte" aria-hidden="true"><svg width="18" height="19" viewBox="0 0 18 19"><path d="M9 0 17 19 9 14 1 19Z" fill="white"/></svg>N</span>
    <div class="zoom"><button aria-label="Zoom +" disabled={zoom>=18} onclick={()=>ampliar(1)}>+</button><button aria-label="Zoom −" disabled={zoom<=3} onclick={()=>ampliar(-1)}>−</button></div>
    <a class="credito" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
  </div>
  {#if l}
  <section class="ficha">
    {#if !enLuna || desdeGps}
      <div class="nombre">
        {#if Math.abs(l.lat-42.23094)<.0025 && Math.abs(l.lon+8.72546)<.003}<div class="castro" aria-hidden="true"></div>{/if}
        <h2 aria-live="polite">{lugar}</h2>
        {@render guardarLugar()}
      </div>
    {/if}
    {#if enLuna && actual}
      <div class="horas" bind:this={horas}>
        {#each puntos as punto,i}
          {@const etiqueta=punto.tipo==='sale'?txt('Salida','Rise'):punto.tipo==='puesta'?txt('Puesta','Set'):punto.tipo==='plan'?txt('Plan','Plan'):''}
          <button aria-pressed={actual===punto} title={etiqueta} aria-label={etiqueta+" "+horaMapa(punto.hora)+(punto.siguiente?txt(" día siguiente"," next day"):"")} onclick={()=>elegirHora(i)}>
            {horaCorta.format(punto.hora)}{#if punto.siguiente}<sup>+1</sup>{/if}
          </button>
        {/each}
      </div>
    {/if}
    <div class="planificar">
      <div class="calendario">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18"/>
        </svg>
        <span aria-hidden="true">{fecha(dia).toLocaleDateString(locale,{day:"numeric",month:"short"})}</span>
        <select class="fecha-mapa" aria-label={txt('Fecha del mapa','Map date')} bind:value={dia}>
          {#each semana.dias as i}
            <option value={i}>{lunar?txt('Noche del ','Night of '):''}{fecha(i).toLocaleDateString(locale,{weekday:lunar?undefined:'long',day:'numeric',month:'long'})}</option>
          {/each}
        </select>
      </div>
      <a class="primaria" href="#/hoy" onclick={()=>planificar(usarHora ? +actual.hora : null)}>
        {#if usarHora}
          {txt("Usar las ","Use ")}{horaMapa(actual.hora)}{actual.siguiente ? " ⁺¹" : ""}
        {:else}
          {vistaActual?.gps ? txt("Planificar en ","Plan in ")+lugar : txt('Planificar aquí','Plan here')}
        {/if}
      </a>
      {#if usarHora}
        <a class="recomendada" href="#/hoy" onclick={()=>planificar(null)}>{txt("Usar hora recomendada","Use recommended time")}</a>
      {/if}
    </div>
    {#if lunar}
      <section class="lunar">
        {#if actual}
          <Brujula {actual}/>
          <small>{txt('Elige una hora para ver hacia dónde mirar.','Choose a time to see where to look.')} {prevision?.zona?txt("Hora local del lugar.","Local time at this location."):txt("Hora del dispositivo.","Device time.")}{puntos.some(p=>p.siguiente)?txt(' ⁺¹ Día siguiente.',' ⁺¹ Next day.'):''}</small>
        {:else}
          <p>{txt('La Luna no aparece sobre el horizonte esta noche.','The Moon stays below the horizon tonight.')}</p>
        {/if}
      </section>
    {/if}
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
      <button onclick={reintentarMapa}>{txt("Reintentar","Try again")}</button>
    {:else}
      <small>{txt('Arrastra para explorar o toca para cambiar el punto.','Drag to explore or tap to switch places.')}</small>
    {/if}
  <details class="mareas-plegadas" bind:open={mareasAbiertas}>
    <summary>{txt("Mareas","Tides")}</summary>
    {#if mareasAbiertas}<Mareas lugar={l} fecha={fecha(dia)} {lunar} zona={hoy.prev?.zona}/>{/if}
  </details>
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
  .planificar{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px}
  .recomendada{flex:1 0 100%;display:flex;align-items:center;justify-content:center;min-height:44px;color:var(--acento);font-weight:700}
  .calendario,.ficha .primaria{display:flex;align-items:center;justify-content:center;min-height:48px;min-width:0;border-radius:12px}
  .calendario{position:relative;flex:1 1 6.7rem;gap:6px;padding:6px;background:var(--accion-fondo);color:var(--accion-texto);border:1px solid var(--accion-borde);font-size:.95rem;font-weight:700}
  .calendario svg{flex:none}
  .calendario:focus-within{outline:3px solid var(--acento);outline-offset:2px}
  /* La fecha abre el selector nativo con los nombres completos de los siete días. */
  .calendario .fecha-mapa{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
  @media(forced-colors:active){.calendario .fecha-mapa{opacity:1}.calendario span,.calendario svg{display:none}}
  .ficha .primaria{flex:2 1 9.5rem;overflow-wrap:anywhere;color:var(--fondo);padding:10px;font-size:1.04rem}
  .encabezado .nombre{margin:2px 0 6px}
  .encabezado .nombre h2{line-height:1.2}
  .encabezado .nombre .subtitulo{display:block;width:100%;color:var(--texto);font-size:1rem;font-weight:650;text-align:left;background:none;border:0;padding:4px 6px;overflow-wrap:anywhere}
  .encabezado .nombre .subtitulo::after{content:"";display:inline-block;margin:0 0 3px 10px;width:7px;height:7px;border:solid var(--acento);border-width:0 2px 2px 0;transform:rotate(45deg)}
  .encabezado .modo{top:11px;right:13px;left:auto;min-width:110px;justify-content:center;gap:10px;font-weight:700;border-radius:11px;background:var(--acento);border:0;color:#100b20}
  .mapa-lunar .ficha{padding:0 2px 12px;border:0;background:none;margin:0}
  .mapa-lunar .mapa{margin:0;border-radius:12px;border:1px solid var(--linea);height:clamp(245px,calc(100svh - 445px),500px)}
  .mapa-lunar .mapa img{filter:invert(1) hue-rotate(192deg) saturate(.62) brightness(.9) contrast(.74)}
  .mapa-lunar .plano:before{content:"";position:absolute;inset:0;z-index:1;background:#0d2b583d;pointer-events:none}
  .mapa-lunar .orbita,.mapa-lunar .posicion,.mapa-lunar .norte,.mapa-lunar .credito,.mapa-lunar .centrar,.mapa-lunar .sitio{z-index:1}
  .mapa-lunar .mapa .pin{z-index:2}
  .mapa-lunar .mapa .punto-azul{filter:drop-shadow(0 0 4px #0978f7)}
  .mapa-lunar .pin{border:0;display:grid;place-items:center;width:27px;height:27px;transform:translate(-50%,-119%) rotate(-45deg)}
  .mapa-lunar .pin:after{display:none}
  .pin svg{transform:rotate(45deg)}
  .mapa-lunar .norte{background:transparent;text-shadow:0 1px 5px #000;top:7px;left:8px}
  .mapa-lunar .credito{bottom:0;background:#081222bb;color:#f5f6ff;font-size:10px;border-radius:4px}
  .mapa .gps,.mapa .exactitud,.mapa-lunar .zoom{z-index:2;position:absolute;background:#08101fee;border:1px solid var(--borde);border-radius:11px}
  .mapa .gps{right:9px;top:10px;color:#44a6ff;width:44px;height:44px;display:grid;place-items:center;padding:0}
  .mapa .gps svg{width:26px;height:26px}
  .mapa .gps.activo{border-color:#44a6ff}
  .mapa .exactitud{left:8px;bottom:15px;font-size:.85rem;max-width:42%;padding:5px 8px;min-height:30px;color:white}
  .mapa-lunar .centrar{bottom:15px;left:auto;right:8px;max-width:51%;padding:5px 8px}
  .mapa-lunar .zoom{top:65px;gap:0;overflow:hidden}
  .mapa-lunar .zoom button{border:0;border-radius:0;background:transparent;font-size:25px}
  .mapa-lunar .zoom button+button{border-top:1px solid var(--linea)}
  .horas{display:flex;position:relative;overflow-x:auto;border:1px solid var(--borde);border-radius:12px;padding:2px;margin:10px 0;scrollbar-width:thin}
  .horas button{padding:0;flex:0 0 max(25%,4.5rem);background:transparent;border:0;border-right:1px solid var(--linea);border-radius:0;font:650 clamp(.93rem,4.5vw,1.14rem) var(--cuerpo)}
  .horas button[aria-pressed=true]{background:var(--lila);border-radius:8px;color:var(--texto);box-shadow:inset 0 0 0 1.5px var(--acento);font-weight:800}
  .horas sup{font-size:.61em;margin-left:2px}
  .ficha .lunar small{margin:14px 4px}
  .espacio-mapa.mapa-lunar{margin-top:12px}
  @media(min-width:740px) and (min-height:480px){
    .mapa-lunar .mapa{height:clamp(310px,calc(100svh - 215px),610px)}
  }
  .norte{display:grid;justify-items:center;position:absolute;left:12px;top:12px;padding:6px 10px;background:#141a28;color:white;border-radius:12px;pointer-events:none}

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
  .busca .ubicacion{flex:1 1 auto;font-weight:700;color:var(--accion-texto);background:var(--accion-fondo);border-color:var(--accion-borde)}
  .busca button[aria-expanded=true]{border-color:var(--acento);background:var(--lila);color:var(--texto)}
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
  .nombre button[aria-pressed=true]{background:var(--lila);color:var(--acento)}
  .castro{flex:none;width:24%;aspect-ratio:1.23;background:url('../portadas/plan.webp') 38.3% 84.9% / 897% auto;border-radius:8px}
  .ficha small{display:block;color:var(--suave);margin-bottom:6px}
  .nombre h2{overflow-wrap:anywhere;flex:1;margin:0;min-width:0}
  .ficha{position:relative;background:var(--tarjeta);border-radius:20px 20px 0 0;border-top:1px solid var(--borde);padding:10px 16px 18px;margin:-20px -16px 0}
  .nombre{margin-bottom:6px}
  .nombre h2{font-size:1.21rem}
  .nombre .castro{width:55px}
  .mareas-plegadas{margin-top:10px;border-top:1px solid var(--linea)}
  .ficha details summary{padding:9px 0}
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
  .horas button{min-height:44px;font-variant-numeric:tabular-nums}
  @media(max-width:360px){.mapa,.ficha{margin-inline:-12px}}
  @media(min-width:740px) and (min-height:480px){
    .espacio-mapa{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(310px,1fr);gap:16px;align-items:start;margin-top:14px}
    .mapa{position:sticky;top:12px;margin:0;height:clamp(320px,calc(100svh - 235px),610px);border-radius:16px}
    .credito{bottom:0}
    .ficha{margin:0;border:1px solid var(--borde);border-radius:16px;padding:16px;min-width:0}

    .horas{margin-top:0}
  }
  @container(max-width:16rem) {
    .encabezado {display:flex;flex-direction:column;align-items:flex-start;gap:6px}
    .encabezado .modo {position:static;max-width:100%}
  }
</style>
