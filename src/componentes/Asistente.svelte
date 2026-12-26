<script>
  import { config } from "../estado/datos.js";
  import { hoy, elegirOpcion, accionAsistente } from "../estado/hoy.svelte.js";
  import { pasosEquipo, focalesValidas } from "../estado/hoy/equipo.svelte.js";
  import { txt, sensores } from "../nucleo/salida.js";
  import { validarFocal, TIPOS_OBJETIVO, etiquetaND } from "../nucleo/optica.js";
  import { t } from "../idioma/index.js";

  const bienvenida = config.perfil.bienvenida;
  const a = $derived(hoy.asistente);
  const pasos = $derived(a ? pasosEquipo(a.perfil) : []);
  const campo = $derived(a && pasos[a.paso]);
  const q = $derived(config.perfil.preguntas.find(x=>x.id===campo));
  const actual = $derived(q ? (q.multiple ? a.perfil[q.id] : [a.perfil[q.id]]) : []);
  const accesorios = $derived([txt('Filtro ND','ND filter'),txt('Polarizador','Polarizer'),'Flash',txt('Disparador remoto','Remote shutter')]);
  const etiqueta = (id,valor)=>config.perfil.preguntas.find(x=>x.id===id)?.opciones.find(o=>o.id===valor)?.texto||'';
  const foc = id=>id==='kit'?txt('Objetivo de kit','Kit lens'):id==='tele'?txt('Teleobjetivo','Telephoto'):id==='angular'?txt('Gran angular','Wide-angle lens'):txt('Otro objetivo','Other lens');
  const invalida=id=>!(['angular','otro'].includes(id)&&!a.detalle[id])&&!validarFocal(a.detalle[id]);
  let caja = $state();
  $effect(() => { if (a && caja) caja.scrollIntoView({ block: "nearest" }); });
  const enfocar = nodo => nodo.focus({preventScroll:true});
  function alternarAccesorio(i) {
    a.detalle.accesorios = a.detalle.accesorios.includes(i)?a.detalle.accesorios.filter(x=>x!==i):[...a.detalle.accesorios,i];
  }
</script>

<section class="asistente" id="asistente" aria-live="polite" hidden={!a} bind:this={caja}>
  {#if a && a.paso < 0}
    <h2 tabindex="-1" use:enfocar>{bienvenida.titulo}</h2>
    <p class="ayuda">{txt('Configura tu cámara o móvil para personalizar las herramientas y las recetas.','Set up your camera or phone to personalise tools and recipes.')}</p>
    <div class="acciones">
      <button type="button" class="enlace" data-asis="saltar-todo" onclick={() => accionAsistente("saltar-todo")}>{bienvenida.saltar}</button>
      <button type="button" class="principal" data-asis="empezar" onclick={() => accionAsistente("empezar")}>{bienvenida.empezar}</button>
    </div>
  {:else if a && campo}
    {#key campo}
      <progress aria-label={txt("Progreso de configuración","Setup progress")} value={a.paso+1} max={pasos.length}></progress>
      <p class="paso">{t("asistente.pregunta", { n: a.paso + 1, total: pasos.length })}</p>
      {#if q}
        <h2 tabindex="-1" use:enfocar>{q.titulo}</h2>
        {#if q.ayuda}<p class="ayuda">{q.ayuda}</p>{/if}
        <div class="opciones" role="group" aria-label={q.titulo}>
          {#each q.opciones as o}
            <button type="button" data-op={o.id} aria-pressed={actual.includes(o.id)} onclick={() => elegirOpcion(o.id)}>{o.texto}</button>
          {/each}
        </div>
        {#if campo==='objetivos'}
          {#each TIPOS_OBJETIVO.filter(id=>a.perfil.objetivos.includes(id)) as id}
            <label>{foc(id)} · mm<input maxlength="15" bind:value={a.detalle[id]} aria-invalid={invalida(id)} placeholder={['angular','otro'].includes(id)?txt('Opcional','Optional'):'18-55'}/></label>
            {#if invalida(id)}<small role="alert">{txt('Indica una focal o un rango entre 1 y 2000 mm, por ejemplo 18-55.','Enter a focal length or range from 1 to 2000 mm, e.g. 18-55.')}</small>{/if}
          {/each}
        {/if}
      {:else if campo==='camara'}
        <h2 tabindex="-1" use:enfocar>{txt('Tu cámara','Your camera')}</h2>
        <p>{etiqueta('marca',a.perfil.marca)}</p>
        <label>{txt('Modelo opcional','Optional model')}<input maxlength="44" placeholder={a.perfil.marca==='nikon'?'D3500':a.perfil.marca==='canon'?'EOS 600D':'…'} bind:value={a.detalle.modelo}/></label>
        <label>Sensor<select bind:value={a.detalle.sensor}>{#each sensores as s,i}<option value={i}>{s}</option>{/each}</select></label>
      {:else if campo==='accesorios'}
        <h2 tabindex="-1" use:enfocar>{txt('¿Qué accesorios tienes?','What accessories do you have?')}</h2>
        <div class="opciones">
          {#each accesorios as nombre,i}
            <button type="button" aria-pressed={a.detalle.accesorios.includes(i)} onclick={()=>alternarAccesorio(i)}>{nombre}</button>
          {/each}
        </div>
        {#if a.detalle.accesorios.includes(0)}
          <label>{txt('Densidad de tu filtro ND','Your ND filter strength')}
            <select bind:value={a.detalle.nd}>
              <option value={null}>{txt('No la sé / elegir después','Unknown / choose later')}</option>
              {#each Array.from({length:20},(_,i)=>i+1) as n}
                {#if n===10}<option value={'x1000'}>{etiquetaND('x1000')}</option>{/if}
                <option value={n}>{etiquetaND(n)}</option>
              {/each}
            </select>
          </label>
        {/if}
      {:else if campo==='guardar'}
        <h2 tabindex="-1" use:enfocar>{txt('Revisa tu equipo','Review your gear')}</h2>
        <dl>
          <dt>{txt('Equipo','Gear')}</dt><dd>{etiqueta('equipo',a.perfil.equipo)}{#if a.perfil.equipo==='camara'} · {etiqueta('marca',a.perfil.marca)} {a.detalle.modelo} · {sensores[a.detalle.sensor]}{/if}</dd>
          {#if a.perfil.equipo==='camara'}
            <dt>{txt('Objetivos','Lenses')}</dt>
            <dd>{a.perfil.objetivos.map(id=>a.detalle[id]?foc(id)+' '+a.detalle[id]+' mm':foc(id)).join(' · ')||txt('Ninguno seleccionado','None selected')}</dd>
          {/if}
          <dt>{txt('Trípode','Tripod')}</dt><dd>{etiqueta('tripode',a.perfil.tripode)}</dd>
          <dt>{txt('Accesorios','Accessories')}</dt><dd>{a.detalle.accesorios.map(i=>i===0&&a.detalle.nd?accesorios[i]+' ('+etiquetaND(a.detalle.nd)+')':accesorios[i]).filter(Boolean).join(', ')||txt('Ninguno','None')}</dd>
          <dt>{txt('Nivel','Level')}</dt><dd>{etiqueta('nivel',a.perfil.nivel)}</dd>
        </dl>
      {/if}
      <div class="acciones">
        <button type="button" class="enlace" data-asis="atras" hidden={a.paso===0&&!a.conBienvenida} onclick={()=>accionAsistente('atras')}>{t("asistente.atras")}</button>
        {#if campo==='guardar'}
          <button type="button" class="principal" data-asis="guardar" disabled={!focalesValidas(a)} onclick={()=>accionAsistente('guardar')}>{txt('Guardar equipo','Save gear')}</button>
        {:else}
          <button type="button" class="principal" data-asis="siguiente" disabled={campo==='objetivos'&&!focalesValidas(a)} onclick={()=>accionAsistente('siguiente')}>{t("asistente.siguiente")}</button>
        {/if}
      </div>
      <button type="button" class="enlace cancelar" onclick={()=>accionAsistente('cancelar')}>{txt('Cancelar sin guardar','Cancel without saving')}</button>
    {/key}
  {/if}
</section>
<style>
  label{display:grid;gap:6px;margin:12px 0;font-weight:600}
  input,select{width:100%;min-height:44px;padding:10px;border:1px solid var(--borde);border-radius:8px;background:var(--tarjeta);color:var(--texto);font:inherit;box-sizing:border-box}
  input[aria-invalid=true]{border-color:#e66}
  small[role=alert]{color:var(--texto)}
  .cancelar{display:block;margin:10px auto 0}
  dl{margin:16px 0}
  dt{font-weight:600;margin-top:12px}
  dd{margin:4px 0;color:var(--suave);overflow-wrap:anywhere}
</style>
