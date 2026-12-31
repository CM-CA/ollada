<script>
  import { untrack } from "svelte";
  import { guardarMargen } from "../proveedores/diario.js";
  import { hm, fechaEnZona } from "../nucleo/formato.js";
  import { txt } from "../nucleo/salida.js";
  import { puntoDeSalida } from "../nucleo/referenciaPlan.js";
  import { locale } from "../idioma/index.js";
  import { comoLlegar, destino, horario, margenInicial, margenValido, enlaceCalendar, archivoCalendar } from "../nucleo/agenda.js";
  let {salida, escena, alMargen} = $props();
  const punto = $derived(destino(puntoDeSalida(salida)));
  // Un pin sin alias puede tener como nombre las propias coordenadas.
  const nombre = $derived(/^\s*[+-]?\d+(?:\.\d+)?\s*,\s*[+-]?\d+(?:\.\d+)?\s*$/.test(salida.lugar)
    ? txt("Punto fotográfico","Photo spot") : salida.lugar);
  const conocido = $derived(Number.isFinite(salida.plan?.instante) && !!salida.plan?.zona);
  const zona = $derived(conocido ? salida.plan.zona : Intl.DateTimeFormat().resolvedOptions().timeZone);
  const fechaHora = $derived(new Intl.DateTimeFormat(locale,{timeZone:zona,dateStyle:"medium"}));
  const cuando = t => fechaHora.format(t)+", "+hm(t,zona);
  const etiquetas = [txt("Prepararse","Get ready"),txt("Salir","Leave")];
  const manual = $state({lugar:"",fecha:null,hora:""});
  // Solo proponemos el día de la ficha. Una hora EXIF no es una cita.
  const fechaPropuesta = $derived(manual.fecha ?? salida.fecha);
  const lugarManual = $derived(manual.lugar.trim());
  let incluirPunto = $state(false), incluirToma = $state(false);
  const diaHora = t => {
    const fecha = fechaEnZona(t,zona);
    const dia = fecha===salida.fecha ? "" : new Date(t).toLocaleDateString(locale,{day:"numeric",month:"short",timeZone:zona})+" · ";
    return dia + hm(t,zona);
  };
  let escritura=0, falloMargen=$state(false);
  let margen = $state(untrack(()=>salida.margen ?? margenInicial)), opciones = $state([60,30]), minutos = $state([90,45]);
  async function cambiarMargen(e) {
    const valor = e.currentTarget.valueAsNumber;
    margen = Number.isFinite(valor) ? valor : undefined;
    if (!margenValido(valor)) return;
    const turno = ++escritura;
    const ficha = salida;
    try {
      await guardarMargen(ficha,valor);
      if (turno===escritura) {
        falloMargen=false;
        alMargen(ficha,valor);
      }
    } catch { if (turno===escritura) falloMargen=true; }
  }
  let anterior = $state(false);
  const anticipacion = i => opciones[i]===-1 ? (minutos[i] || null) : opciones[i];
  const horaManual = $derived(fechaPropuesta && manual.hora ? new Date(fechaPropuesta+"T"+manual.hora) : null);
  const instante = $derived(conocido ? salida.plan.instante : horaManual &&
    horaManual.getHours()===Number(manual.hora.slice(0,2)) ? +horaManual : null);
  const cita = $derived(horario(instante,margen,0,0));
  const h = $derived(horario(instante,margen,anticipacion(0),anticipacion(1)));
  const evento = $derived.by(()=>{
    if (!h) return null;
    const lugar = incluirPunto && punto ? punto : nombre;
    const detalle = [txt("Foto","Photo")+" · "+cuando(h.instante)+" ("+zona+")",
      ...h.avisos.map((t,i)=> t==null ? "" : etiquetas[i]+" · "+cuando(t)+" (−"+anticipacion(i)+" min)"),
      incluirToma && salida.plan?.sugerencia].filter(Boolean).join("\n");
    return {id:salida.id, titulo:escena+" · "+nombre, lugar, detalle, horario:h, zona, etiquetas};
  });
  function marcar() {
    anterior=true;
    try { sessionStorage.setItem("ollada:agenda:"+salida.id,"1"); } catch { /* modo privado */ }
  }
  function confirmar(e) {
    let visto=anterior;
    try { visto ||= !!sessionStorage.getItem("ollada:agenda:"+salida.id); } catch { /* sin almacenamiento */ }
    if (visto && !confirm(txt("Ya has abierto o descargado este evento. ¿Continuar aunque podría duplicarse?",
        "You already opened or downloaded this event. Continue even though it could be duplicated?"))) {
      e.preventDefault();return false;
    }
    marcar();
    return true;
  }
  function descargar(e) {
    if (!confirmar(e)) return;
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([archivoCalendar(evento)],{type:"text/calendar;charset=utf-8"}));
    a.download="Ollada-"+salida.fecha+".ics";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
</script>

<section class="agenda" aria-label={txt("Organizar salida","Organise outing")}>
  {#if cita && salida.estado!=="realizada"}
    <dl class="cita">
      <div><dt>{txt("Llegada","Arrival")}</dt><dd class="llegada">{diaHora(cita.inicio)}</dd></div>
      <div><dt>{txt("Foto","Photo")}</dt><dd>{diaHora(cita.instante)}</dd></div>
    </dl>
  {/if}
  {#if falloMargen}
    <p role="alert">{txt("No se guardó el margen. Vuelve a abrir la salida y revisa los cambios.","Could not save the margin. Reopen the outing and review changes.")}</p>
  {/if}
  {#if punto}
    <a class="ruta" href={comoLlegar(punto)} target="_blank" rel="noopener noreferrer">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 2 22 12 12 22 2 12Z M9 15v-4h7m-3-3 3 3-3 3"/></svg>
      {txt("Cómo llegar","Get directions")} · Google Maps
    </a>
  {:else}
    <details>
      <summary>{txt("Cómo llegar","Get directions")}</summary>
      <label>{txt("Sin coordenadas. Confirma el destino en Google Maps.","No coordinates. Confirm your destination in Google Maps.")}
        <input bind:value={manual.lugar} placeholder={salida.lugar} maxlength="160"/>
      </label>
      {#if lugarManual}<a class="ruta" href={comoLlegar(lugarManual)} target="_blank" rel="noopener noreferrer">{txt("Abrir Google Maps","Open Google Maps")}</a>{/if}
    </details>
  {/if}
  {#if salida.estado!=="realizada"}
    <details class="calendar">
      <summary>{txt("Añadir a Google Calendar","Add to Google Calendar")}</summary>
      {#if !conocido}
        <p>{txt("Falta la hora exacta del plan. Indica el día y la hora de la foto en la zona del dispositivo.","No saved event time. Enter the photo date and time in your device’s time zone.")} ({zona})</p>
        <label>{txt("Fecha de la foto","Photo date")}<input type="date" min="0001-01-01" max="9999-12-31" value={fechaPropuesta} oninput={e=>manual.fecha=e.currentTarget.value}/></label>
        <label>{txt("Hora de la foto","Photo time")}<input type="time" bind:value={manual.hora}/></label>
      {/if}
      <label>{txt("Llegar antes de la foto (min)","Arrive before the photo (min)")}
        <input type="number" min="0" max="1440" step="1" value={margen} oninput={cambiarMargen}/>
      </label>
      {#each etiquetas as etiqueta,i}
        <label>{etiqueta} · {txt("antes de llegar","before arrival")}
          <select bind:value={opciones[i]}>
            <option value={0}>{txt("Sin aviso","No reminder")}</option>
            {#each [15,30,60,120] as m}<option value={m}>{m} min</option>{/each}
            <option value={-1}>{txt("Personalizado","Custom")}</option>
          </select>
        </label>
        {#if opciones[i]===-1}
          <label>{etiqueta} (min)<input type="number" min="1" max="1440" bind:value={minutos[i]}/></label>
        {/if}
      {/each}
      {#if punto}<label class="opcion"><input type="checkbox" bind:checked={incluirPunto}/>{txt("Incluir coordenadas","Include coordinates")}</label>{/if}
      {#if salida.plan?.sugerencia}<label class="opcion"><input type="checkbox" bind:checked={incluirToma}/>{txt("Incluir ajustes sugeridos","Include suggested settings")}</label>{/if}
      {#if evento && h}
        <div class="resumen-agenda" aria-live="polite">
          <strong>{evento.titulo}</strong>
          {#if incluirPunto}<div>{evento.lugar}</div>{/if}
          <div>{txt("Llegada","Arrival")} · {cuando(h.inicio)}</div>
          <div>{evento.detalle}</div>
        </div>
        {#if h.inicio < Date.now() || h.avisos.some(t=>t!==null && t<Date.now())}
          <p role="status">{txt("Hay horas que ya han pasado. Revísalas antes de guardar.","Some times have passed. Check before saving.")}</p>
        {/if}
        <p>{txt("Google Calendar abre un borrador. Añade allí las notificaciones indicadas antes de guardar. El sonido depende del móvil.","Google Calendar opens a draft. Add the listed notifications there before saving. Sound depends on your phone.")}</p>
        <a class="crear" href={enlaceCalendar(evento)} onclick={confirmar} target="_blank" rel="noopener noreferrer">{txt("Abrir Google Calendar","Open Google Calendar")}</a>
        <p>{txt("O descarga el evento con sus avisos. Comprueba que tu calendario los importe. Los cambios en Ollada no se sincronizan.","Or download the event with reminders. Check that your calendar imports them. Changes in Ollada do not sync.")}</p>
        <button onclick={descargar}>{txt("Descargar evento (.ics)","Download event (.ics)")}</button>
      {:else}
        <p role="status">{txt("Revisa la fecha y los minutos. El aviso para prepararse debe ser anterior al de salida.","Check the date and minutes. The preparation reminder must come before departure.")}</p>
      {/if}
    </details>
  {/if}
</section>
<style>
  .agenda{margin-block:18px;border-block:1px solid var(--linea);font-size:1rem}
  .cita{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0;padding:10px 0;border-block:1px solid var(--linea);text-align:center}
  .cita div+div{border-left:1px solid var(--linea)}
  .cita dt{color:var(--suave);font-size:.92rem}
  .cita dd{margin:2px 0 0;font-weight:700}
  .cita .llegada{color:var(--diario)}
  summary,.ruta,.crear,button{padding:12px 0;font-weight:700;color:var(--acento);cursor:pointer}
  .ruta,.crear,button,.opcion{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px}
  .ruta,.crear{text-decoration:none}
  .ruta{padding:10px 12px;border-radius:12px;color:var(--accion-texto);background:var(--accion-fondo);border:1px solid var(--accion-borde);margin-block:10px}
  .ruta svg{flex:none}
  .crear{border-radius:12px;background:var(--acento);color:var(--fondo)}
  details+details,.calendar{border-top:1px solid var(--linea)}
  label{display:block;margin-block:10px;font-weight:600}
  input:not([type=checkbox]),select,button{width:100%;padding:10px;border-radius:10px;background:var(--tarjeta);border:1px solid var(--borde);font:inherit;color:var(--texto);min-height:44px}
  input[type=checkbox]{width:21px;height:21px;accent-color:var(--acento)}
  .opcion{justify-content:flex-start;margin:0}
  .resumen-agenda{white-space:pre-line;background:var(--tarjeta);padding:12px;border-radius:12px;margin:12px 0}
  p{font-size:.94rem;color:var(--suave)}
  button{margin-bottom:14px;color:var(--acento)}
</style>
