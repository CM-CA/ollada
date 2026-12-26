<script>
  import {config} from "../estado/datos.js";
  import {hoy} from "../estado/hoy.svelte.js";
  import {equipo,txt,hiperfocal} from "../nucleo/salida.js";
  import {pasosNDGuardados,etiquetaND,estrellas} from "../nucleo/optica.js";
  import {ajustesDeToma,encuadre,paisajeActual} from "../nucleo/toma.js";
  import {nombreCamara,diametroLunar,nombreModo,composicion} from "../nucleo/consejosToma.js";
  import {locale} from "../idioma/index.js";

  let {id,perfil}=$props();
  const detalle=$derived(equipo(perfil));
  const filtro=$derived(pasosNDGuardados(detalle));
  const lunar=$derived(id==="fotografiar-la-luna");
  const astro=$derived(id==="astrofotografia");
  const conSelector=$derived(lunar||astro);
  let eleccion=$state(null);
  const movil=$derived(eleccion??(perfil.equipo==="movil" && perfil.respondidas.includes("equipo")));
  const toma=$derived(lunar?ajustesDeToma(perfil,detalle,"luna",hoy,1):paisajeActual(perfil,detalle,hoy));
  const solar=$derived(id==="atardecer-y-amanecer");
  const esND=$derived(id==="filtros-nd"&&filtro!==null&&perfil.equipo==="camara");
  const mostrar=$derived(conSelector || esND || (toma && (solar||id==="hiperfocal-y-apilado"||id==="distancias-focales"||id==="la-rueda-de-modos")));
  const numero=n=>n.toLocaleString(locale,{maximumFractionDigits:2});
  const segundos=t=>t<0.4?"1/"+Math.round(1/t)+" s":numero(t)+" s";
</script>
{#if mostrar}
  <section class="nueva">
    {#if conSelector}
      <div class="pills">
        <button aria-pressed={!movil} onclick={()=>eleccion=false}>{txt("Cámara","Camera")}</button>
        <button aria-pressed={movil} onclick={()=>eleccion=true}>{txt("Móvil","Phone")}</button>
      </div>
    {/if}
    <div class="box practica">
      {#if movil}
        <h2>{txt("Con el móvil","With a phone")}</h2>
        {lunar?txt("Toca la Luna y baja el brillo hasta recuperar la textura.","Tap the Moon and lower the brightness until texture returns."):txt("Apoya el móvil y activa el modo noche.","Support your phone and enable night mode.")}
      {:else if esND}
        <h2>{txt("Con tu filtro","With your filter")} · {etiquetaND(filtro)}</h2>
        <p>{txt("Mide primero sin filtro. Mantén la apertura y el ISO al colocarlo y multiplica el tiempo por ","Meter without the filter first. Keep aperture and ISO fixed when fitting it and multiply the exposure time by ")}{numero(filtro==="x1000"?1000:2**filtro)}.</p>
      {:else if toma}
        <h2>{txt("Con tu equipo","With your gear")} · {nombreCamara(config,perfil,detalle)}</h2>
        {#if astro}
          {@const angular=encuadre(perfil,detalle,"atardecer")}
          {@const cielo=estrellas(angular.focal,angular.recorte)}
          <strong>{angular.focal}&nbsp;mm · {segundos(cielo.ajuste)} · ISO 1600</strong>
          <p>{txt("Empieza con la mayor apertura disponible. Amplía una estrella y acorta el tiempo si deja traza.","Start with the widest available aperture. Zoom in on a star and shorten the exposure if it trails.")}</p>
          <p>{toma.tripode?txt("Usa el trípode y el temporizador.","Use the tripod and self-timer."):txt("Apoya la cámara en una superficie estable.","Rest the camera on a stable surface.")}</p>
        {:else if lunar||solar}
          <strong>{lunar?txt("Luna llena","Full Moon"):txt("Luz baja","Low light")} · {toma.focal}&nbsp;mm · f/{toma.apertura} · 1/{toma.velocidad}&nbsp;s · ISO {toma.iso}</strong>
          <p>{txt("Referencia","Starting point")} {toma.tripode?txt("con trípode","with a tripod"):txt("a pulso","handheld")}. {lunar?diametroLunar(toma)+".":""}</p>
          <p>{composicion(toma)}</p>
        {:else if id==="hiperfocal-y-apilado"}
          <strong>{toma.focal}&nbsp;mm · f/{toma.apertura} · {numero(hiperfocal(toma.focal,toma.apertura,toma.recorte))}&nbsp;m</strong>
          <p>{txt("Enfoca a esa distancia o un poco más lejos y comprueba el horizonte al ampliar.","Focus at this distance or a little farther and zoom in to check the horizon.")}</p>
        {:else if id==="distancias-focales"}
          <strong>{toma.rangos.map(r=>r.texto.replace("-","–")+"\u00a0mm").join(" · ")}</strong>
          <p>{toma.focal}&nbsp;mm {txt("en tu sensor equivalen en encuadre a","on your sensor give the same view as")} {toma.equivalente}&nbsp;mm {txt("en formato completo.","on full frame.")}</p>
        {:else}
          <p>{txt("Para practicar con la luz del atardecer, busca en la rueda el modo","To practise in sunset light, find this mode on the dial")} <strong>{nombreModo(config,perfil,toma)}</strong>.</p>
        {/if}
      {:else}
        <h2>{txt("Ejemplo con cámara","Camera example")}</h2>
        {lunar?txt("Luna llena · ISO 100 · f/8 · 1/250 s","Full Moon · ISO 100 · f/8 · 1/250 s"):txt("Usa un gran angular, la mayor apertura disponible y un apoyo firme.","Use a wide-angle lens, its widest aperture and a firm support.")}
      {/if}
    </div>
  </section>
{/if}

<style>
  .nueva .practica h2{font-size:1.07rem;line-height:1.4;color:var(--acento);margin:0 0 8px}
  .practica p{margin:7px 0 0;line-height:1.45}
</style>
