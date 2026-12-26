<script>
  import {config} from "../estado/datos.js";
  import {hoy,abrirAsistente,elegirObjetivo,elegirTripode,elegirEncuadre} from "../estado/hoy.svelte.js";
  import {txt,sensores} from "../nucleo/salida.js";
  import {pasosNDGuardados,etiquetaND} from "../nucleo/optica.js";
  import {nombreCamara,nombreObjetivo,nombreModo,composicion,diametroLunar,exposicion,enfoque} from "../nucleo/consejosToma.js";
  import {t} from "../idioma/index.js";
  import ConTerminos from "./ConTerminos.svelte";

  let {toma,detalle,imagenLuna}=$props();
  const niveles=config.perfil.preguntas.find(q=>q.id==="nivel").opciones;
  const nivel=$derived(niveles.find(op=>op.id===hoy.perfil.nivel)?.texto);
  const nd=$derived(pasosNDGuardados(detalle));
  const opciones=$derived(toma.luna?
    [["disco",txt("Disco lunar","Moon disc")],["entorno",txt("Con paisaje","With scenery")]]:
    [["paisaje",txt("Paisaje","Landscape")],["detalle",txt("Detalle","Detail")]]);
  const ajustes=$derived([
    [txt("Focal","Focal length"),toma.focal+" mm"],
    [txt("Apertura","Aperture"),"f/"+toma.apertura],
    [txt("Velocidad","Shutter"),"1/"+toma.velocidad+" s"],
    ["ISO",toma.iso]
  ]);
</script>

<section class="toma">
  <div class="cab">
    <div id="resumenEquipo">
      <strong>{nombreCamara(config,hoy.perfil,detalle)}</strong>
      <small>{sensores[detalle.sensor]}{#if nivel} · {nivel}{/if}</small>
    </div>
    <button type="button" class="enlace" id="editarEquipo" onclick={()=>abrirAsistente(false)}>{t("receta.editar")}</button>
  </div>
  {#if toma.rangos.length>1}
    <select aria-label={txt("Objetivo para esta salida","Lens for this outing")} value={toma.automatico?"":toma.rango.id} onchange={e=>elegirObjetivo(e.currentTarget.value,toma.genero)}>
      <option value="">{txt("Sugerido","Suggested")} · {toma.sugerido.texto.replace("-","–")} mm</option>
      {#each toma.rangos as rango}
        <option value={rango.id}>{nombreObjetivo(rango)}</option>
      {/each}
    </select>
  {:else}
    <p class="unico">{nombreObjetivo(toma.rango)}</p>
  {/if}
  {#if toma.rangos.length<hoy.perfil.objetivos.length}
    <small>{txt("Solo se incluyen objetivos con focal registrada.","Only lenses with a saved focal length are included.")}</small>
  {/if}
  <div class="opciones" role="group" aria-label={txt("Encuadre","Framing")}>
    {#each opciones as opt}
      <button type="button" aria-pressed={toma.destino===opt[0]} onclick={()=>elegirEncuadre(toma.genero,opt[0])}>{opt[1]}</button>
    {/each}
  </div>
  <div class="opciones tripode" role="group" aria-label={txt("Apoyo de la cámara","Camera support")}>
    <button type="button" data-tripode="no" aria-pressed={!toma.tripode} onclick={()=>elegirTripode("no")}>{txt("A pulso","Handheld")}</button>
    <button type="button" data-tripode="si" aria-pressed={toma.tripode} onclick={()=>elegirTripode("si")}>{txt("Con trípode","Tripod")}</button>
  </div>
  <small class="sesion">{txt("Estos cambios solo se aplican a esta sesión.","These choices only apply to this session.")}</small>
  <div class="medidas" aria-live="polite" aria-atomic="true">
    <div class="titulo">
      <h2>{txt("Para tu equipo","For your gear")}</h2>
      <strong>{txt("Modo","Mode")} {nombreModo(config,hoy.perfil,toma)}</strong>
    </div>
    <dl>
      {#each ajustes as ajuste}
        <div><dt>{ajuste[0]}</dt><dd>{ajuste[1]}</dd></div>
      {/each}
    </dl>
    <small>{txt("Equivalente a","Equivalent to")} {toma.equivalente} mm · {txt("Valores orientativos. Comprueba la luz en el lugar.","Starting values. Check the light on location.")}</small>
  </div>

  {#if toma.luna}
    <figure>
      {#if toma.porcentaje<=55}
        {@const diametro=3.6*toma.porcentaje}
        {@const alto=Math.max(116,diametro+44)}
        {@const y=49-(alto-116)/2}
        <!-- Cada imagen de 132 px contiene un disco de 108 px. -->
        {@const lado=diametro*132/108}
        <svg viewBox={"0 "+(116-alto)+" 360 "+alto} aria-hidden="true">
          <defs>
            <linearGradient id="cieloEscala" x2="0" y2="1">
              <stop stop-color="#161931"/><stop offset=".65" stop-color="#534c7c"/><stop offset="1" stop-color="#bc8494"/>
            </linearGradient>
          </defs>
          <rect fill="url(#cieloEscala)" width="360" y={116-alto} height={alto}/>
          <path fill="#f3edff" d="M37 24h1v1h-1zm91 23h2v2h-2zm38-27h1v1h-1zm151 21h2v2h-2zm-159 25h1v1h-1zM74 46h2v2h-2z"/>
          {#if imagenLuna}
            <image href={imagenLuna} x={238-lado/2} y={y-lado/2} width={lado} height={lado} transform={hoy.lat<0?"translate(476 0) scale(-1 1)":undefined}/>
          {:else}
            <circle cx="238" cy={y} r={diametro/2} fill="#fff4dd"/>
          {/if}
          <path fill="#363350" d="m0 84 54 7 28-6 28 3 35-5 24 6 24 2 32 7 28 1 36-4 34-11 37-3v35H0z"/>
          <path fill="#1e213d" d="M0 98h360v18H0z"/>
          <path stroke="#b48eaf" d="M229 100h18m-23 3h29m-19 4h13m-22 4h23m-11 4h4"/>
          <path fill="#101426" d="M0 74l24 7 23-5 18 2 13-5 30 6 14 8 22 5 13 12 26 6 16 6H0zM87 80l3-25h10l3 25zM88 51l7-5 7 5zM88 54h14v2H88zm2-3h10v3H90z"/>
          <path stroke="#fff4dd" stroke-width="2" d="M92 53h6"/>
        </svg>
      {/if}
      <figcaption>{diametroLunar(toma)}</figcaption>
    </figure>
  {/if}
  <p class:limite={toma.limitado}>{composicion(toma)}</p>
  {#if toma.limitado && toma.rango.id!==toma.sugerido.id}
    <button type="button" class="enlace probar" onclick={()=>elegirObjetivo("",toma.genero)}>{txt("Probar","Try")} {nombreObjetivo(toma.sugerido)}</button>
  {/if}
  <ol>
    <li><ConTerminos texto={exposicion(toma,hoy.perfil.nivel)}/></li>
    <li>{enfoque(toma)} {toma.tripode?
    txt("Usa el temporizador de 2 s o un disparador.","Use a 2 s timer or a remote release."):
    txt("Apoya los codos y haz una ráfaga corta.","Brace your elbows and shoot a short burst.")}</li>
  </ol>
  {#if toma.destino==="paisaje"}
    <a href="#/herramientas/hiperfocal">{txt("Calcular la hiperfocal","Calculate hyperfocal distance")}</a>
  {/if}
  {#if !toma.luna && nd!==null}
    <a href="#/herramientas/nd">{txt("Larga exposición con trípode","Long exposure on a tripod")} · {etiquetaND(nd)}</a>
  {/if}
</section>

<style>
  .toma{overflow-wrap:anywhere;container-type:inline-size}
  .toma .cab,.titulo{display:flex;align-items:center;justify-content:space-between;gap:4px 12px;flex-wrap:wrap}
  .cab{border-top:1px solid #ffffff26;padding-top:10px}
  .toma #resumenEquipo{margin:0;color:var(--texto);font-size:1rem}
  .toma #editarEquipo{margin:0;padding:5px 0;font-size:.94rem}
  .toma small,dt,figcaption{display:block;color:var(--suave);font:500 .9rem/1.4 var(--cuerpo)}
  .toma select,.opciones{width:100%;margin-top:9px;border-radius:11px;background:var(--tarjeta);color:var(--texto)}
  .toma select{border:1px solid var(--borde);min-height:44px;padding:8px;font:550 1rem var(--cuerpo)}
  .toma p{font-size:.98rem;line-height:1.45;margin:12px 0 0}
  .toma .unico{color:var(--suave);margin:5px 0}
  .opciones{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:3px}
  .opciones button{text-align:center;justify-content:center;padding:5px;border:1px solid transparent;min-height:44px;min-width:0;border-radius:8px;background:transparent;color:var(--suave);font:650 .96rem/1.2 var(--cuerpo)}
  .toma .opciones button[aria-pressed=true]{font-weight:750;color:#1b102c;background:var(--acento);border:1px solid var(--acento)}
  .opciones button[aria-pressed=true]:before{content:"✓ " / ""}
  .toma ol{font-size:.98rem;line-height:1.45;margin:12px 0}
  .toma li::marker{font-weight:700;color:var(--acento)}
  .sesion{margin-top:7px}
  .medidas{background:var(--tarjeta);border-radius:12px;margin:12px 0;padding:13px}
  .titulo strong{color:var(--acento);font-size:.94rem}
  .titulo h2{margin:0;font:700 1rem var(--cuerpo)}
  dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 6px;margin:12px 0}
  dd{margin:0;font:700 1.24rem/1.3 var(--cuerpo);font-variant-numeric:tabular-nums}
  .medidas small{border-top:1px solid var(--linea);padding-top:9px}
  figure{margin:12px 0}
  figure svg{display:block;width:100%;height:auto;border-radius:10px;margin-bottom:6px}
  .limite{border-left:3px solid #f0c181;padding-left:10px}
  .toma a,.toma .probar{display:flex;align-items:center;min-height:44px;width:fit-content;color:var(--acento);font-weight:650;margin-top:5px}
  @container(min-width:28rem){dl{grid-template-columns:repeat(4,minmax(0,1fr))}}
</style>
