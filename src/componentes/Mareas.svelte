<script>
  import {extremos,txt} from '../nucleo/salida.js';
  import {pedirJson} from '../proveedores/http.js';
  import {distanciaKm} from '../nucleo/lugar.js';
  let {lugar}=$props();
  let respuesta=$state(null), error=$state(false), intento=$state(0);
  $effect(()=>{
    const {lat,lon}=lugar;
    const c=new AbortController();
    intento;
    respuesta=null; error=false;
    const params=new URLSearchParams({latitude:lat,longitude:lon,hourly:'sea_level_height_msl',timezone:'auto',forecast_days:2,cell_selection:'sea'});
    pedirJson('https://marine-api.open-meteo.com/v1/marine?'+params,12000,c.signal).then(r=>{
      if(distanciaKm(lugar,{lat:r.latitude,lon:r.longitude})>35 || !r.hourly?.sea_level_height_msl?.some(Number.isFinite)) throw Error();
      if(!c.signal.aborted)respuesta=r.hourly;
    }).catch(()=>{if(!c.signal.aborted)error=true});
    return ()=>c.abort();
  });
</script>
<div class="box">
  <h2>{txt('Mareas · nivel estimado','Tides · estimated level')}</h2>
  {#if respuesta}
    {@const v=respuesta.sea_level_height_msl}
    {@const nums=v.filter(Number.isFinite)}
    {@const min=Math.min(...nums)}
    {@const y=x=>85-70*(x-min)/(Math.max(...nums)-min||1)}
    <svg viewBox="0 0 320 100" width="100%" aria-hidden="true">
      {#each v as x,i}
        {#if i && Number.isFinite(x) && Number.isFinite(v[i-1])}
          <line x1={(i-1)*320/(v.length-1)} x2={i*320/(v.length-1)} y1={y(v[i-1])} y2={y(x)} stroke="var(--violeta)" stroke-width="3" stroke-linecap="round"/>
        {/if}
      {/each}
    </svg>
    <div class="cols">
      {#each extremos(v).slice(0,8) as e}
        <p><b>{e.alta?txt('Pleamar','High tide'):txt('Bajamar','Low tide')}</b><br/>{respuesta.time[e.i].slice(8,16).replace('T',' · ')} · {e.v.toFixed(2)} m</p>
      {/each}
    </div>
    <small>{txt('Día y hora local. Nivel medio mundial como referencia. Precisión limitada en rías. No usar para navegar.','Local day and time. Relative to global mean sea level. Limited accuracy in estuaries. Not for navigation.')}</small>
  {:else if error}
    <p>{txt('No hay datos marinos cercanos o falta conexión.','No nearby marine data or offline.')}</p>
    <button onclick={()=>intento++}>{txt('Reintentar','Retry')}</button>
  {:else}<p role="status">{txt('Consultando el mar…','Loading sea levels…')}</p>{/if}
  <p><a href="https://open-meteo.com/en/docs/marine-weather-api">Open-Meteo · Copernicus Marine</a></p>
</div>
