<script>
  import { onMount, untrack } from "svelte";
  import { txt } from "../nucleo/salida.js";
  import { locale } from "../idioma/index.js";
  import { nuevaSalida, soloCoordenadas } from "../estado/diario.js";
  import { prepararFoto, guardar, pintar, ConflictoSalida } from "../proveedores/diario.js";
  import { leerExif } from "../nucleo/exif.js";
  import { coincide } from "../nucleo/referenciaPlan.js";
  import PrevisionSalida from "./PrevisionSalida.svelte";
  import NombreSalida from "./NombreSalida.svelte";

  let { actual, foto, alGuardar, alCancelar } = $props();
  let ficha = $state(untrack(()=>actual ? { hora:"", objetivo:"", favorita:false, ...actual } : nuevaSalida()));
  let borrador = $state.raw(untrack(()=>foto));
  let ocupado = $state(false), preparando = $state(false), conflicto = $state(false);
  let error = $state(""), errorFoto = $state("");
  let edicion, galeria = $state(), ayudaFoto = $state(), zonaFoto = $state();
  let exif = $state.raw(null);
  // Al sustituir una foto guardada, retirar solo los valores que procedían del archivo.
  // Los datos corregidos a mano y la fecha del plan se conservan.
  const camposFoto = ["equipo","objetivo","hora","ajustes"];
  let autocompletados = untrack(()=>Object.fromEntries(
    camposFoto.filter(k=>actual?.deFoto?.includes(k)).map(k=>[k,{anterior:"",valor:ficha[k]}])
  ));
  const originales = untrack(()=>({
    equipo: !actual || (actual.estado === "planificada" && !actual.foto) ? ficha.equipo : null,
    fecha: !actual && !ficha.plan ? ficha.fecha : null
  }));
  const movil = $derived(/^(m[oó]vil|phone|mobile|smartphone|celular)$/i.test(ficha.equipo.trim()));
  const planValido = $derived(ficha.plan && coincide(ficha.plan, ficha));
  let detalles = $state(false);
  let revisar = $state(untrack(()=>!actual?.plan?.punto || soloCoordenadas(ficha.lugar)));
  const fecha = $derived(ficha.fecha && new Date(ficha.fecha+"T12:00:00").toLocaleDateString(locale,{dateStyle:"medium"}));
  let buscando = $state(false);
  const fallo = txt("No se pudo guardar. Comprueba el espacio disponible.","Could not save. Check the available storage.");
  const nueva = txt("Nueva salida","New outing");
  const favorita = txt("Salida favorita","Favorite outing");
  const escenas = { amanecer: txt("Amanecer","Sunrise"), atardecer: txt("Atardecer","Sunset"), luna: txt("Luna","Moon"), otra: txt("Otra","Other") };

  onMount(()=>{
    if (!actual && soloCoordenadas(ficha.lugar) && ficha.plan?.punto) nombrar("");
    edicion.showModal();
  });
  function cancelar() {
    if (ocupado) return;
    edicion.close();
    alCancelar(conflicto);
  }
  // Con coordenadas fijas, editar el nombre solo cambia la etiqueta del punto.
  function nombrar(nombre) {
    ficha.lugar = nombre;
    if (ficha.plan?.punto) ficha.plan.lugar = nombre;
  }

  function quitarFoto() {
    errorFoto = "";
    for (const [k,dato] of Object.entries(autocompletados)) {
      if (ficha[k] === dato.valor) ficha[k] = dato.anterior;
    }
    autocompletados = {};
    exif = null;
    ficha.foto = false;
    ficha.miniatura = null;
    borrador = null;
  }

  function completar(datos, reemplazar = false) {
    for (const [k,valor] of Object.entries(datos)) {
      if (ficha[k] === valor) continue;
      if (!reemplazar && ficha[k] && ficha[k] !== originales[k]) continue;
      autocompletados[k] = {anterior:autocompletados[k]?.anterior ?? ficha[k], valor};
      ficha[k] = valor;
    }
  }

  function mensajeFoto(error) {
    if (error.message === "tamano") return txt("La foto supera los 25 MB. Elige una copia más pequeña.", "This photo exceeds 25 MB. Choose a smaller copy.");
    if (error.message === "vacio") return txt("El archivo está vacío. Descarga la foto en el dispositivo y vuelve a intentarlo.", "The file is empty. Download the photo to your device and try again.");
    if (error.message === "formato") return txt("Formato no compatible. Elige una foto JPG, PNG o WebP.", "Unsupported format. Choose a JPG, PNG or WebP photo.");
    return txt("No se pudo leer la foto. Prueba con una copia JPG guardada en el dispositivo.", "Could not read the photo. Try a JPG copy saved on your device.");
  }

  async function adjuntar(seleccion) {
    if (!seleccion || ocupado || !ficha) return;
    preparando = ocupado = true;
    ayudaFoto.open = false;
    errorFoto = error = "";
    try {
      const datos = await prepararFoto(seleccion);
      const etiquetas = await leerExif(datos.original);
      // Solo sustituir la foto anterior cuando la nueva ya esté lista.
      quitarFoto();
      exif = etiquetas;
      completar(etiquetas);
      if (!etiquetas.equipo && originales.equipo && ficha.equipo === originales.equipo && !movil) {
        // El equipo previsto no identifica al autor de una foto sin modelo.
        completar({equipo:""});
      }
      borrador = datos.foto;
      ficha.miniatura = datos.miniatura;
      ficha.foto = true;
    } catch (causa) {
      errorFoto = mensajeFoto(causa);
    } finally { preparando = ocupado = false; }
  }

  async function desdeSelector(evento) {
    const selector = evento.currentTarget;
    try { await adjuntar(selector.files?.[0]); }
    finally { selector.value = ""; }
  }

  function pegarFoto(evento) {
    const imagen = Array.from(evento.clipboardData?.files || []).find(f => f.type.startsWith("image/"));
    if (!imagen) return;
    evento.preventDefault();
    adjuntar(imagen);
    zonaFoto.scrollIntoView({block:"center"});
  }

  function alAbrirGaleria() {
    // Si la vista integrada no abre el selector, las demás opciones quedan a la vista.
    if (window.self !== window.top) ayudaFoto.open = true;
  }

  async function guardarFicha(evento) {
    evento.preventDefault();
    if (ocupado || conflicto || buscando) return;
    if (!ficha.lugar.trim()) {
      error = txt("Indica el lugar de la salida.","Enter a location.");
      return;
    }
    if (ficha.plan && !planValido && !confirm(txt("La previsión es de otra salida. ¿Guardar sin ella?","The forecast belongs to another outing. Save without it?"))) return;
    ocupado = true;
    try {
      const datos = $state.snapshot(ficha);
      datos.lugar = datos.lugar.trim();
      if (planValido) datos.plan.lugar = datos.lugar;
      const deFoto = camposFoto.filter(k=>datos.foto && datos[k] && autocompletados[k]?.valor === datos[k]);
      if (deFoto.length) datos.deFoto = deFoto;
      else delete datos.deFoto;
      if (datos.estado === "planificada" && datos.foto) datos.estado = "realizada";
      if (!planValido) datos.plan = null;
      if (!datos.plan && datos.estado === "planificada") delete datos.estado;
      const fila = await guardar(datos, borrador === foto ? null : borrador, actual);
      edicion.close();
      alGuardar(fila, borrador);
    } catch (causa) {
      conflicto = causa instanceof ConflictoSalida;
      error = conflicto ? txt("La salida cambió o se eliminó en otra pestaña. Copia tus notas antes de volver al diario.",
        "The outing was changed or deleted in another tab. Copy your notes before returning to the journal.") : fallo;
    }
    finally { ocupado = false; }
  }
</script>

<dialog bind:this={edicion} aria-labelledby="titulo-salida" oncancel={e=>{e.preventDefault();cancelar();}}>
  <form onsubmit={guardarFicha} onpaste={pegarFoto} class="registro">
      <header>
        <button type="button" class="atras" aria-label={txt("Cancelar","Cancel")} onclick={cancelar}>‹</button>
        <h2 id="titulo-salida">{actual ? txt("Editar salida","Edit outing") : nueva}</h2>
        <button type="button" class="estrella" aria-label={favorita} aria-pressed={ficha.favorita} onclick={()=>ficha.favorita=!ficha.favorita}>{ficha.favorita ? "★" : "☆"}</button>
      </header>
      {#if ficha.foto && borrador}
        {#key borrador}<canvas class="grande" use:pintar={borrador} aria-label={txt("Foto elegida","Selected photo")}></canvas>{/key}
      {/if}
      <div class="foto-diario" class:con-foto={!!borrador} bind:this={zonaFoto}>
        <div class="acciones-foto">
          <label class="elegir-foto">
            <svg width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="17" height="16" rx="3"/><path d="m3 18 5-6 4 4 3-3 4 5M19 1v8m-4-4h8"/><circle cx="8" cy="9" r="1"/></svg>
            <span>{borrador ? txt("Cambiar foto","Change photo") : txt("Añadir foto","Add photo")}</span>
            <input type="file" accept="image/*" aria-describedby="formatos-foto" bind:this={galeria}
                   disabled={ocupado} onclick={alAbrirGaleria} onchange={desdeSelector}>
          </label>
          {#if borrador}
            <button type="button" disabled={ocupado} onclick={()=>{quitarFoto(); ayudaFoto.open=false; galeria.focus({preventScroll:true});}}>
              {txt("Quitar foto","Remove photo")}
            </button>
          {/if}
        </div>
        {#if preparando}<div role="status">{txt("Preparando foto…","Preparing photo…")}</div>{/if}
        {#if errorFoto}<div role="alert">{errorFoto}</div>{/if}
        <div class="ayuda-foto">
          <small id="formatos-foto">{txt("JPG, PNG o WebP · Hasta 25 MB","JPG, PNG or WebP · Up to 25 MB")}</small>
          <details bind:this={ayudaFoto}>
            <summary>{txt("¿No se abre la galería?","Gallery not opening?")}</summary>
            <div class="alternativas-foto">
              <div class="acciones-foto">
                <label>{txt("Elegir archivo","Choose file")}
                  <input type="file" aria-describedby="formatos-foto" disabled={ocupado} onchange={desdeSelector}>
                </label>
                <a href="{import.meta.env.BASE_URL}#/diario" target="_blank" rel="noopener noreferrer">{txt("Abrir en otra pestaña","Open in a new tab")}</a>
              </div>
              <small>{txt("También puedes pegar una foto en la ficha. Si sales de la vista previa, guarda antes los cambios. Cada navegador tiene su propio diario.",
                          "You can also paste a photo into the form. Save changes before leaving the preview. Each browser has its own journal.")}</small>
            </div>
          </details>
        </div>
      </div>
      {#if exif}
        {#if Object.keys(exif).length}
          <small class="exif">{txt("Datos de la foto","Photo details")} · {Object.values(exif).join(" · ")}</small>
          {#if Object.entries(exif).some(([k,v])=>ficha[k]!==v)}
            <button type="button" onclick={()=>completar(exif,true)}>{txt("Usar los datos de la foto","Use photo details")}</button>
          {/if}
        {/if}
        {#if !exif.ajustes}
          <small role="status">{txt("No se pudieron leer los ajustes. Prueba con la foto original de la galería o añádelos a mano.","Could not read the settings. Try the original from your gallery or enter them manually.")}</small>
        {/if}
      {/if}
      {#if actual?.plan?.punto}
        <button class="resumen" type="button" aria-expanded={revisar} onclick={()=>revisar=!revisar} disabled={revisar && (!ficha.lugar.trim() || !ficha.fecha || buscando)}>
          <span><strong>{ficha.lugar}</strong><small>{escenas[ficha.escena]} · {fecha} {ficha.hora}</small></span>
          <span>{revisar ? txt("Cerrar","Close") : txt("Editar","Edit")}</span>
        </button>
      {/if}
      <div class="cuando" hidden={!revisar}>
      <NombreSalida nombre={ficha.lugar} punto={ficha.plan?.punto} alCambiar={nombrar} bind:buscando/>
      <div class="par">
        <label>{txt("Fecha","Date")}<input type="date" name="fecha" required min="1900-01-01" max="9999-12-31" bind:value={ficha.fecha}></label>
        <label>{txt("Hora","Time")}<input type="time" name="hora" bind:value={ficha.hora}></label>
      </div>
      <div class="par">
        <label>{txt("Escena","Scene")}
          <select name="escena" bind:value={ficha.escena}>
            {#each Object.entries(escenas) as [id,nombre]}<option value={id}>{nombre}</option>{/each}
          </select>
        </label>
      </div>
      </div>
      <label>{txt("Notas","Notes")}<textarea name="notas" rows="2" maxlength="4000" bind:value={ficha.notas} placeholder={txt("¿Qué luz encontraste?","What was the light like?")}></textarea></label>
      <details class="toma datos-toma" bind:open={detalles}>
        <summary>{txt("Datos de la toma","Capture details")}{ficha.equipo ? " · "+ficha.equipo : ""}</summary>
        <label>{txt("Cámara o móvil","Camera or phone")}<input name="equipo" maxlength="100" bind:value={ficha.equipo} placeholder={txt("Modelo opcional","Optional model")}></label>
        {#if !movil && !exif?.equipo}
          <button type="button" class="editar" onclick={()=>ficha.equipo=txt("Móvil","Phone")}>{txt("La hice con el móvil","Taken with my phone")}</button>
        {/if}
        {#if !movil || ficha.objetivo}
          <label>{txt("Objetivo","Lens")}<input name="objetivo" maxlength="100" bind:value={ficha.objetivo}></label>
        {/if}
        <label>{txt("Ajustes utilizados","Actual settings")}<input name="ajustes" maxlength="150" bind:value={ficha.ajustes} placeholder={txt("Opcional","Optional")}></label>
      </details>
      {#if planValido}
        <details class="toma prevista">
          <summary>{txt("Previsión y ajustes previstos","Forecast and planned settings")}</summary>
        <section>
          <PrevisionSalida plan={ficha.plan}/>
          {#if ficha.plan.sugerencia && !borrador && !movil && !ficha.ajustes}
            <button type="button" class="editar" onclick={()=>{ficha.ajustes=ficha.plan.sugerencia; detalles=true;}}>{txt("Usé estos ajustes","I used these settings")}</button>
          {/if}
        </section>
        </details>
      {:else if ficha.plan}
        <p role="status">{txt("Esta previsión corresponde a otro lugar, día o escena. Si guardas, se quitará de la ficha.","The forecast is for another place, date or scene. Saving will remove it.")}</p>
      {:else}
        <small>{txt("Sin previsión asociada. Puedes guardar la salida igualmente.","No linked forecast. You can still save the outing.")}</small>
      {/if}
      {#if error}<p role="alert">{error}</p>{/if}
      {#if conflicto}
        <button type="button" class="principal" onclick={cancelar}>{txt("Volver al diario","Back to journal")}</button>
      {:else}
        <button type="submit" class="principal" disabled={ocupado || buscando}>{txt("Guardar salida","Save outing")}</button>
      {/if}
  </form>
</dialog>

<style>
  .cuando:not([hidden]) {display:grid;gap:12px;min-width:0}
  .resumen {display:flex;align-items:center;text-align:left;gap:8px;justify-content:space-between;padding:12px;border:1px solid var(--linea);border-radius:12px;background:var(--tarjeta);color:var(--texto)}
  .resumen span {min-width:0}
  .resumen span:last-child {color:var(--acento);flex-shrink:0}
  .exif {color:var(--texto);background:var(--tarjeta);border-radius:12px;padding:12px}
  .registro {overflow-wrap:anywhere;line-height:1.4}
  .registro header {display:flex;align-items:center;gap:6px}
  .registro h2 {margin:0;flex:1;font-size:clamp(1.43rem,6.6vw,2rem);line-height:1.12}
  button {min-height:44px;font-weight:650}
  .atras,.editar,.estrella {background:none;border:0;padding:4px;color:var(--acento)}
  .atras {font:2.5rem/1 var(--cuerpo);min-width:44px;margin-left:-10px;color:var(--texto)}
  .estrella {color:#ffd58b;font-size:1.55rem;min-width:44px}
  .estrella[aria-pressed=false] {color:var(--suave)}
  .principal {position:sticky;bottom:calc(10px + env(safe-area-inset-bottom));z-index:2;width:100%;min-height:50px;border:none;border-radius:13px;font-size:1.1rem;font-weight:800;background:var(--acento);color:var(--fondo);box-shadow:0 16px 0 4px var(--fondo)}
  .principal:disabled {opacity:.65}
  small {display:block;color:var(--suave);font-size:.92rem}
  .grande {display:block;width:100%;height:auto;object-fit:contain;background:var(--tarjeta);border-radius:14px}
  .toma {border-top:1px solid var(--linea)}
  .toma summary {padding:12px 0;color:var(--acento);font-weight:650;cursor:pointer}
  .toma label {display:block;margin-bottom:10px}
  [role=alert] {color:var(--rojo)}
  dialog {scroll-padding:66px 0 74px}
  dialog {color:var(--texto);background:var(--fondo);border:1px solid var(--linea);border-radius:18px;padding:0;width:min(100%,33rem);max-width:100%;max-height:94dvh;overscroll-behavior:contain}
  dialog::backdrop {background:#040916c9}
  form.registro {padding:0 16px 18px;display:grid;gap:13px;grid-template-columns:minmax(0,1fr)}
  form.registro header {position:sticky;top:0;background:var(--fondo);margin:0;padding:10px 0 5px;z-index:1}
  form.registro section {margin:0}
  form .grande {max-height:28dvh}
  .par {display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,9.25rem),1fr))}
  label {font-size:.95rem;font-weight:650}
  label {min-width:0}
  label :is(input:not([type=file]),textarea,select) {display:block;font:400 1rem/1.35 var(--cuerpo);min-width:0;width:100%;min-height:44px;margin-top:4px;padding:10px 8px;border-radius:10px;color:var(--texto);border:1px solid var(--borde);background:var(--tarjeta);color-scheme:dark}
  label ::placeholder {color:var(--suave);opacity:1}
  @media(max-width:34rem) {
    dialog {max-height:100dvh;height:100dvh;border:0;border-radius:0}
    form.registro {padding-bottom:calc(18px + env(safe-area-inset-bottom))}
  }

  /* Selección nativa de fotos del diario */
  .foto-diario { min-width: 0 }
  .acciones-foto { display: flex; flex-wrap: wrap; gap: .6rem }
  .acciones-foto > :is(label, button, a) {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1 1 7rem;
    gap: .35rem;
    min-height: 46px;
    min-width: 0;
    padding: .5rem;
    color: var(--texto);
    background: var(--tarjeta);
    border: 1px solid var(--borde);
    border-radius: 12px;
    font: 650 1rem/1.3 var(--cuerpo);
    text-align: center;
    text-decoration: none;
  }
  .acciones-foto label { position: relative; overflow: hidden }
  .acciones-foto input[type=file] {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    opacity: 0;
    cursor: pointer;
  }
  .acciones-foto input::file-selector-button { cursor: pointer }
  .acciones-foto label:focus-within { outline: 3px solid var(--acento); outline-offset: 3px }
  .acciones-foto > .elegir-foto { color: var(--acento) }
  .foto-diario:not(.con-foto) .elegir-foto {
    flex-direction: column;
    padding: 1rem;
    border: 1px dashed var(--suave);
    border-radius: 14px;
    font-size: 1.08rem;
  }
  .con-foto .elegir-foto svg { display: none }
  .acciones-foto label:has(input:disabled), .acciones-foto button:disabled { opacity: .65 }
  .foto-diario [role]:empty { display: none }
  .foto-diario [role] { margin-top: .65rem; font-size: 1rem }
  .foto-diario [role=status] { color: var(--acento) }
  .foto-diario [role=alert] { color: var(--rojo) }
  .ayuda-foto { text-align: center; margin-top: .55rem }
  .ayuda-foto small { display: block; color: var(--suave); font-size: .9rem }
  .ayuda-foto summary {
    width: fit-content;
    max-width: 100%;
    margin: 0 auto;
    padding: .65rem .25rem;
    min-height: 44px;
    cursor: pointer;
    font-size: .95rem;
    color: var(--acento);
    font-weight: 650;
  }
  .ayuda-foto details:not([open]) { margin-bottom: -.65rem }
  .alternativas-foto { text-align: left; padding-bottom: .35rem }
  .alternativas-foto small { margin-top: .65rem; line-height: 1.45 }
  @media (hover: hover) {
    .acciones-foto > :is(label, a):hover { background: var(--lila); border-color: var(--acento) }
  }
</style>
