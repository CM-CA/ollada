<script>
  import Temporizador from './Temporizador.svelte';
  import {ruta} from '../estado/ruta.svelte.js';
  import {analizarRuta,herramientas} from '../nucleo/rutas.js';
  import {focalesDe,rangosDe,fracciones,segundos,estrellas,conFiltro,pasosNDGuardados,etiquetaND} from '../nucleo/optica.js';
  import {paisajeActual} from '../nucleo/toma.js';
  import {nombreCamara} from '../nucleo/consejosToma.js';
  import {hoy} from '../estado/hoy.svelte.js';
  import {txt,equipo,hiperfocal,factores,sensores} from '../nucleo/salida.js';
  import {locale} from "../idioma/index.js";
  import {config} from '../estado/datos.js';
  import {cargar} from '../nucleo/perfil.js';
  const p=hoy.perfil||cargar(config.perfil), d=equipo(p);
  const items=[
    [txt('Hiperfocal','Hyperfocal'),txt('Distancia y zona de enfoque','Focus distance and range'),'M2 19L10 5L15 14L18 10L23 19ZM7 11L10 13L12 9'],
    [txt('Estrellas','Stars'),txt('Tiempo orientativo sin trazas','Shutter speed for sharp stars'),'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z'],
    [txt('Filtros ND','ND filters'),txt('Tiempo con filtro','Filtered exposure time'),'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17'],
  ];
  const focales=focalesDe(p,d), rangos=rangosDe(p,d);
  const ndGuardado=pasosNDGuardados(d);
  const personalizado=p.equipo==='camara'&&p.respondidas?.includes('equipo');
  const modo=$derived(herramientas.indexOf(analizarRuta(ruta.actual).id));

  const paisaje=paisajeActual(p,d,hoy);
  const conTripode=(hoy.tripodeHoy??p.tripode)==='si';
  let contando=$state(false);
  let sensor=$state(d.sensor),ap=$state(paisaje?.apertura??8),pasos=$state(ndGuardado??10),baseND=$state(1/125);
  // Cambiar la focal en Estrellas no altera la elegida para Hiperfocal.
  const focalesPorUso=$state([paisaje?.focal??focales[0],focales[0]]);
  const f=$derived(focalesPorUso[modo]);
  const duracion=$derived(conFiltro(baseND,pasos));
  const cielo=$derived(estrellas(f,crop));
  const distancia=m=>m<0.1?num(m*1000)+' mm':m.toLocaleString(locale,{maximumFractionDigits:2})+' m';
  function reloj(t){
    if(t<60)return (t<0.1?'1/'+num(1/t):num(t))+' s';
    const n=Math.round(t);
    return [Math.floor(n/3600)+' h',Math.floor(n/60)%60+' min',n%60+' s'].filter(x=>!x.startsWith('0 ')).join(' ');
  }

  const num=x=>x.toLocaleString(locale,{maximumSignificantDigits:4});
  const camara=nombreCamara(config,p,d);
  const crop=$derived(factores[sensor]);
  const valido=$derived(Number.isFinite(f)&&f>=1&&f<=2000);
  const dentro=$derived(rangos.some(r=>f>=r.min&&f<=r.max));
  const fueraDeEquipo=$derived(rangos.length>0&&valido&&!dentro);
  const h=$derived(hiperfocal(f,ap,crop));
  const abierto=$derived(modo);
  const lecciones=["hiperfocal-y-apilado","astrofotografia","filtros-nd"];
  function alternar(i){
    location.hash=i===abierto?'#/herramientas':'#/herramientas/'+herramientas[i];
  }
  $effect(()=>{if(abierto!==2)contando=false});
</script>
{#each items as item,i}
  {#if abierto<0 || i===abierto}
  <section class:abierta={i===abierto}>
    <button class="abrir" aria-expanded={i===abierto} disabled={contando} onclick={()=>alternar(i)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--acento)" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d={item[2]}/></svg>
      <span><b>{item[0]}</b>{i===abierto?txt("Volver a herramientas","Back to tools"):item[1]}</span>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d={i===abierto?"M4 10h12":"M4 10h12M10 4v12"}/></svg>
    </button>
    {#if i===abierto}
      <div class="calculo">
      {#if i===2}
          {#if ndGuardado!==null}
            <p class="nota">{txt("Tu filtro guardado","Your saved filter")}: <b>{etiquetaND(ndGuardado)}</b>
              {#if pasos!==ndGuardado}<button class="restaurar" disabled={contando} onclick={()=>pasos=ndGuardado}>{txt("Usar mi filtro","Use my filter")}</button>{/if}
            </p>
          {:else}
            <p class="nota">{d.accesorios.includes(0)?txt("Tienes un filtro ND, pero falta su densidad. Selecciona la que indique el filtro.","You have an ND filter but its strength is unspecified. Select the strength printed on the filter."):txt("Sin filtro ND registrado. Selecciona una densidad para simular la exposición.","No ND filter saved. Select a strength to simulate an exposure.")}</p>
          {/if}
          <small>{txt("Mide el tiempo sin filtro en el lugar y usa ese valor para el cálculo.","Meter the scene without the filter and enter that shutter speed.")}</small>
          <fieldset disabled={contando}>
          <label>{txt('Tiempo sin filtro','Unfiltered time')}
            <select bind:value={baseND}>
              {#each fracciones as v}<option value={1/v}>1/{num(v)} s</option>{/each}
              {#each segundos as v}<option value={v}>{num(v)} s</option>{/each}
            </select>
          </label>
          <label>{txt('Densidad del filtro','Filter strength')}
            <select bind:value={pasos}>{#each Array.from({length:20},(_,i)=>i+1) as n}
              {#if n===10}<option value="x1000">ND1000 · ×1000</option>{/if}
              <option value={n}>ND{2**n} · {n} {n===1?txt('paso','stop'):txt('pasos','stops')}</option>
            {/each}</select>
          </label>
          </fieldset>
          <output>{txt('Tiempo con filtro','Filtered time')}<strong>{reloj(duracion)}</strong></output>
          <small>{txt('Mantén la apertura y el ISO.','Keep aperture and ISO fixed.')} {duracion>30?txt('Usa el modo Bulb.','Use Bulb mode.'):''}</small>
          {#if pasos===10||pasos==='x1000'}
            <p class="nota">{txt('Si el filtro indica 10 pasos, usa ×1024. Para un factor exacto de 1000, elige ×1000.','For 10 stops use ×1024. For an exact factor of 1000 choose ×1000.')}</p>
          {/if}
          {#key duracion}<Temporizador {duracion} bind:contando/>{/key}

      {:else}
<details class="cam">
  <summary>
    <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/></svg>
    <span>{personalizado?camara:txt('Calculadora genérica','General calculator')}<small class="sensor">{sensores[sensor]}</small></span>
    <svg class="flecha" aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 9 7 7 7-7"/></svg>
  </summary>
  <label>{txt("Sensor para este cálculo","Sensor for this calculation")}<select bind:value={sensor}>{#each sensores as s,i}<option value={i}>{s}</option>{/each}</select></label>
  {#if personalizado && sensor!==d.sensor}<button class="restaurar" onclick={()=>sensor=d.sensor}>{txt("Usar mi sensor","Use my sensor")}</button>{/if}
  {#if !personalizado}<p class="nota">{txt("Introduce un sensor y una focal reales de una cámara. No se presupone el sensor de tu móvil.","Enter a camera’s actual sensor and focal length. Your phone’s sensor is not assumed.")}</p>{/if}
  <a href="#/equipo">{txt('Editar equipo','Edit gear')}</a>
</details>
        <div class="optica">
          <label><span>{txt('Distancia focal','Focal length')}</span>
            <span class="medida">
            <input type="number" min="1" max="2000" step="any" list="focales" bind:value={focalesPorUso[modo]}/><span>mm</span></span>
            <datalist id="focales">{#each focales as v}<option value={v}></option>{/each}</datalist>
          </label>
          {#if i===0}<label><span>{txt('Apertura','Aperture')}</span>
            <select bind:value={ap}>{#each [1,1.2,1.4,1.8,2,2.8,3.5,4,5.6,6.3,8,11,16,22,32] as n}<option value={n}>f/{num(n)}</option>{/each}</select>
          </label>{/if}
        </div>
        <div class="focales">
          <span>{rangos.length?txt("Focales de tus objetivos","Your lens focal lengths"):txt("Focales de ejemplo","Example focal lengths")}</span>
          <div class="choices">{#each focales as v}<button type="button" aria-pressed={f===v} onclick={()=>focalesPorUso[modo]=v}>{v} mm</button>{/each}</div>
        </div>
        {#if valido}
          <p class="nota">{txt("Equivalente a formato completo","Full-frame equivalent")}: <b>{num(f*crop)} mm</b>{#if fueraDeEquipo} · {txt("Fuera de los rangos registrados","Outside your saved lens ranges")}{/if}</p>
        {/if}
        {#if !valido}<p>{txt('Introduce de 1 a 2000 mm.','Enter 1 to 2000 mm.')}</p>
        {:else if i===0}
          <output>{txt('Distancia hiperfocal','Hyperfocal distance')}<strong>{distancia(h)}</strong></output>
          <div class="rango"><span>{txt('Enfoque desde','Sharp from')}<br/><b>{distancia(h/2)}</b></span><span>{txt('hasta','to')}<br/><b>∞</b></span></div>
          <div class="escala"></div>
          <p class="nota">{txt('Enfoca a la distancia indicada o un poco más lejos. Círculo de confusión estimado de ','Focus at this distance or slightly beyond it. Estimated circle of confusion of ')}{num(0.03/crop)} mm.</p>
        {:else}
          <output>{txt('Tiempo máximo orientativo','Estimated longest exposure')}<strong>{reloj(cielo.limite)}</strong></output>
          <p class="nota">{txt('Prueba en la cámara con ','Try setting the camera to ')}<b>{cielo.ajuste<0.4?'1/'+Math.round(1/cielo.ajuste)+' s':reloj(cielo.ajuste)}</b></p>
          <small>{txt('Regla del 300. Es orientativa y depende de la resolución y de la zona del cielo. Acorta el tiempo si ves trazas.','300 rule. Approximate; it depends on resolution and sky position. Shorten exposure if stars trail.')}</small>
          {#if personalizado}<p class="nota">{conTripode?txt("Usa tu trípode y el temporizador.","Use your tripod and self-timer."):txt("Necesitarás un apoyo firme o un trípode para exposiciones largas.","Use a solid support or tripod for long exposures.")}</p>{/if}
        {/if}
      {/if}
      {#if !contando}
        <a class="curso" href={'#/aprender/'+lecciones[i]}>{[txt("Cómo usar la hiperfocal","Using hyperfocal distance"),txt("Cómo fotografiar estrellas","Photographing stars"),txt("Cómo usar un filtro ND","Using an ND filter")][i]}</a>
      {/if}
      </div>
    {/if}
  </section>
  {/if}
{/each}
<style>
  .cam,section{background:linear-gradient(115deg,#182032,#101725);border:1px solid var(--linea);border-radius:12px;margin:15px 0;overflow:hidden}
  .cam{padding:0 12px 0;margin:0 0 12px}
  .cam[open]{padding-bottom:12px}
  .curso{display:flex;align-items:center;min-height:44px;font-weight:650;margin-top:8px;font-size:.95rem}
  .abrir span{color:var(--suave)}
  .abrir b{color:var(--texto)}
  .abrir svg:first-child{width:34px;height:34px}
  .abierta .abrir{padding-block:12px}
  .abierta .abrir span{font-size:.87rem}
  .abierta .calculo{padding:12px 14px 6px}
  .abierta .calculo .nota{font-size:.95rem}
  .sensor{display:block;color:var(--suave);font-size:.83rem}
  .cam summary{color:inherit;list-style:none;padding:12px 0}
  .cam summary{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px}
  .cam[open] .flecha{transform:rotate(180deg)}
  .optica{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,7.25rem),1fr));gap:12px}
  .optica label{display:flex;flex-direction:column;justify-content:space-between;margin:6px 0;gap:8px;min-width:0;font-size:1rem;line-height:1.25}
  .optica .medida{position:relative;display:block}
  .optica .medida span{position:absolute;right:10px;top:50%;transform:translateY(-50%);pointer-events:none;color:var(--suave);font-weight:500;font-size:.92em}
  .calculo .optica .medida input[type=number],.calculo .optica label select{margin:0;height:max(46px,2.9em);font-size:1rem}
  .calculo .optica .medida input[type=number]{padding-right:2.8em;appearance:textfield}
  .medida input::-webkit-inner-spin-button{appearance:none}
  .abierta{border-color:var(--acento)}
  button.abrir{background:none;display:grid;grid-template-columns:32px minmax(0,1fr) 18px;gap:9px;width:100%;border:0;text-align:left;align-items:center;font-size:.95rem;font-weight:450;padding:16px}
  .abrir b{display:block;font-size:1.26rem;margin-bottom:4px;overflow-wrap:anywhere}
  .calculo{padding:10px 16px 16px;border-top:1px solid var(--borde)}
  .nota{margin:10px 0;color:var(--suave);line-height:1.45}
  .nota b{color:var(--texto)}
  .calculo output{background:none;margin:8px 0;padding:4px}
  .calculo output strong{color:var(--acento);font-weight:850;font-size:clamp(1.7rem,8vw,2.6rem);line-height:1.15;font-variant-numeric:tabular-nums}
  .rango{display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;font-size:.93rem}
  .rango span:last-child{text-align:right}
  .rango b{font-size:1.15rem}
  .escala{height:12px;margin:10px 0;background:linear-gradient(var(--acento),var(--acento)) center/100% 2px no-repeat,repeating-linear-gradient(90deg,var(--acento) 0 1px, transparent 1px 9.95%)}
  .escala:after{content:'';display:block;margin:auto;width:15px;height:15px;border-radius:50%;background:var(--acento)}
  .focales{margin:14px 0}
  .focales>span{display:block;color:var(--suave);margin-bottom:8px;font-size:.95rem}
  .choices{display:flex;flex-wrap:wrap;gap:8px}
  .choices button,.restaurar{min-height:44px;padding:8px 12px;font-size:.9rem}
  .choices button[aria-pressed=true]{border-color:var(--acento);color:var(--texto);background:var(--lila);box-shadow:inset 0 0 0 1px var(--acento);font-weight:750}
  .restaurar{display:block;margin:8px 0}
  fieldset{margin:0;padding:0;border:none;min-width:0}
</style>