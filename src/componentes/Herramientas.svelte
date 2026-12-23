<script>
  import {hoy} from '../estado/hoy.svelte.js';
  import {txt,equipo,hiperfocal,celeste,factores,sensores} from '../nucleo/salida.js';
  import {puntoCardinal} from '../nucleo/astro.js';
  import {locale} from "../idioma/index.js";
  import {hm} from '../nucleo/formato.js';
  import * as Lugar from '../nucleo/lugar.js';
  import {config} from '../estado/datos.js';
  import {cargar} from '../nucleo/perfil.js';
  import Mareas from './Mareas.svelte';
  import costa from '../portadas/faro.webp';
  import cielo from '../portadas/noche.webp';
  import foto from '../fotos/gaviota-horizontal.webp';
  const p=hoy.perfil||cargar(config.perfil), d=equipo(p);
  const items=[
    [txt('Hiperfocal','Hyperfocal'),txt('Distancia y zona de enfoque','Focus distance and range'),'M2 19L10 5L15 14L18 10L23 19ZM7 11L10 13L12 9'],
    [txt('Estrellas','Stars'),txt('Tiempo máximo sin trazas','Shutter speed for sharp stars'),'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z'],
    [txt('Filtros ND','ND filters'),txt('Tiempo con filtro','Filtered exposure time'),'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M18 12a6 6 0 1 1-12 0a6 6 0 1 1 12 0'],
    [txt('Encuadre','Framing'),txt('Simula tu distancia focal','Simulate focal length'),'M2 9V3H9M15 3H22V9M22 15V21H15M9 21H2V15'],
    [txt('Exposición','Exposure'),txt('Apertura, velocidad e ISO','Aperture, shutter and ISO'),'M18 12a6 6 0 1 1-12 0a6 6 0 1 1 12 0M12 1V3M12 21V23M1 12H3M21 12H23M4 4L5 5M19 19L20 20M4 20L5 19M19 5L20 4'],
    [txt('Mareas','Tides'),txt('Nivel del mar en la costa','Coastal sea levels'),'M2 8Q7 4 12 8T22 8M2 13Q7 9 12 13T22 13M2 18Q7 14 12 18T22 18'],
    [txt('Vía Láctea','Milky Way'),txt('Planifica una noche de fotografía','Plan a night shoot'),'M20 17A10 10 0 0 1 7 3A10 10 0 1 0 20 17M16 3V11M12 7H20']
  ];
  let modo=$state(-1),sensor=$state(d.sensor),f=$state(18),ap=$state(8),iso=$state(400),vel=$state(125),pasos=$state(10),dia=$state(0);
  const crop=$derived(factores[sensor]);
  const h=$derived(hiperfocal(f,ap,crop));
  const l=$derived(hoy.lugar||Lugar.cargar());
  const inicio=$derived.by(()=>{const a=new Date();a.setHours(12,0,0,0);a.setDate(a.getDate()+dia);return a});
  const centro=$derived(modo===6&&l?celeste(inicio,l.lat,l.lon):null);
  const nube=$derived(centro?hoy.prev?.horas.find(x=>Math.abs(x.t-centro.fecha.getTime())<=1800000)?.total:null);
  const ev=$derived(Math.log2(iso/400*125/vel*(8/ap)**2));
  const tiempo=$derived(Math.max(0.1,Math.floor(3000/(f*crop))/10));
  const num=x=>x.toLocaleString(locale,{maximumSignificantDigits:4});
  const aperturas=[1.4,1.8,2,2.8,3.5,4,5.6,8,11,16,22];
  function abrir(i){modo=i;window.scrollTo(0,0);if(i===1||i===6)ap=3.5}
</script>
{#if modo===-1}
  <img class="portada" src={costa} alt=""/>
  <div class="listaUtil">
    {#each items as item,i}
      <button onclick={()=>abrir(i)}>
        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d={item[2]}/></svg>
        <span><b>{item[0]}</b><small>{item[1]}</small></span>
      </button>
    {/each}
  </div>
{:else}
  <button onclick={()=>abrir(-1)}>{txt('Todas las herramientas','All tools')}</button>
  <h2>{items[modo][0]}</h2>
  {#if [1,6].includes(modo)}<img class="portada" src={cielo} alt=""/>{/if}
  {#if [5,6].includes(modo)}
    {#if l}
      <p>{l.nombre||Lugar.coordenadas(l.lat,l.lon)} · <a href="#/mapa">{txt('Cambiar lugar','Change place')}</a></p>
      {#if modo===5}
        <Mareas lugar={l}/>
      {:else}
        <div class="box">
          <label>{txt('Noche · hora del dispositivo','Night · device time')}
            <select bind:value={dia}>{#each Array.from({length:365},(_,i)=>i) as i}<option value={i}>{new Date(Date.now()+i*86400000).toLocaleDateString(locale,{day:'numeric',month:'long',year:'numeric'})}</option>{/each}</select>
          </label>
          {#if centro}
            <output>{txt('Centro galáctico','Galactic center')} · {centro.fecha.toLocaleDateString(locale)}<strong>{hm(+centro.fecha)} · {Math.round(centro.az)}° {puntoCardinal(centro.az)}</strong></output>
            <p>{txt('Altura','Altitude')} {Math.round(centro.altura)}° · {txt('Luna','Moon')} {Math.round(centro.luna*100)}% · {txt('Nubes','Clouds')} {nube==null?'—':nube+'%'}</p>
          {:else}
            <p>{txt('El centro galáctico no está sobre el horizonte durante la noche astronómica. Prueba otra fecha.','The galactic center is below the horizon during astronomical darkness. Try another date.')}</p>
          {/if}
          <small>{txt('Estimación cada 15 min según altura y luz lunar. No considera obstáculos ni contaminación lumínica.','15-minute estimate based on altitude and moonlight. Terrain and light pollution are excluded.')}</small>
          <button class="accion" onclick={()=>abrir(1)}>{items[1][0]}</button>
        </div>
      {/if}
    {:else}<a href="#/mapa">{txt('Elige un lugar','Pick a location')}</a>{/if}
  {:else}
    {#if modo===3||modo===4}
      <div class="visor">
        <img src={foto} alt={txt('Gaviota en la costa','Seagull on the coast')} style:transform={'scale('+f*crop/10+')'} style:filter={'brightness('+2**(Math.max(-5,Math.min(5,ev))*.55)+')'}/>
      </div>
      <p>{txt('Encuadre simulado','Simulated framing')} · {num(f*crop)} mm {txt('equivalentes','equivalent')} · {ev>0?'+':''}{ev.toFixed(1)} EV</p>
    {/if}
    <div class="box">
      {#if modo!==2}
        <label>Sensor<select bind:value={sensor}>{#each sensores as s,i}<option value={i}>{s}</option>{/each}</select></label>
        <label>{txt('Distancia focal','Focal length')} · {f} mm<input type="range" min="10" max="600" bind:value={f}/></label>
        <div class="pills">{#each [18,35,55,200,300] as v}<button aria-pressed={f===v} onclick={()=>f=v}>{v}</button>{/each}</div>
        <label>{txt('Apertura','Aperture')}<select bind:value={ap}>{#each aperturas as a}<option value={a}>f/{a}</option>{/each}</select></label>
      {/if}
      {#if [2,3,4].includes(modo)}
        <label>{txt('Velocidad','Shutter speed')}<select bind:value={vel}>{#each [8000,4000,2000,1000,500,250,125,60,30,15,8,4,2,1] as v}<option value={v}>{v===1?'1':'1/'+v} s</option>{/each}</select></label>
        {#if modo===2}
          <label>{txt('Pasos','Stops')} · {pasos}<input type="range" min="0" max="16" bind:value={pasos}/></label>
          <output>{txt('Tiempo con filtro','Filtered time')}<strong>{num(2**pasos/vel)} s</strong></output>
        {:else}
          <label>ISO<select bind:value={iso}>{#each [100,200,400,800,1600,3200,6400,12800] as v}<option value={v}>{v}</option>{/each}</select></label>
          <small>{txt('Referencia de brillo: f/8, 1/125 s, ISO 400. La simulación muestra recorte y brillo.','Brightness reference: f/8, 1/125 s, ISO 400. Simulates crop and brightness.')}</small>
        {/if}
      {:else if modo===0}
        <output>{items[0][0]}<strong>{num(h)} m</strong>{txt('Desde','From')} {num(h/2)} m {txt('hasta infinito','to infinity')}</output>
        <img class="portada" src={costa} alt=""/>
        <small>{txt('Nitidez aproximada con círculo de confusión de','Approximate sharpness with circle of confusion')} {num(.03/crop)} mm.</small>
      {:else}
        <output>{txt('Regla del 300 · valor orientativo','300 rule · starting point')}<strong>{num(tiempo)} s</strong>f/{ap} · ISO {Math.min(12800,Math.max(100,1600*2**Math.round(Math.log2((ap/3.5)**2*10/tiempo))))}</output>
        <p>{txt('Usa trípode. Amplía la foto y acorta el tiempo si ves trazas.','Use a tripod. Zoom in and shorten the exposure if stars trail.')}</p>
        <a href="#/aprender/astrofotografia">{txt('Aprender a fotografiar estrellas','Learn star photography')}</a>
      {/if}
    </div>
  {/if}
{/if}
<style>
  .listaUtil{display:grid;gap:8px;margin-top:12px}
  .listaUtil button{display:flex;align-items:center;text-align:left;gap:16px;padding:14px;background:var(--tarjeta)}
  .listaUtil svg{flex-shrink:0;color:var(--violeta)}
  .listaUtil b{font:1.2rem var(--display)}
  small{display:block;color:var(--suave);font-weight:400;margin:4px 0}
  .visor{overflow:hidden;position:relative;aspect-ratio:1.6;border-radius:20px}
  .visor img{width:100%;height:100%;object-fit:cover}
  .visor:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent 99%,#fff8 99%),linear-gradient(transparent 99%,#fff8 99%);background-size:33.333% 33.333%}
</style>
