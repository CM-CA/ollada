<script>
  import { onMount, tick } from "svelte";
  import { ponerTitulo } from "../estado/titulo.js";
  import { nuevaSalida, coincide } from "../estado/diario.js";
  import { txt } from "../nucleo/salida.js";
  import { locale } from "../idioma/index.js";
  import { listar, leerFoto, guardar, borrar, prepararFoto, pintar } from "../proveedores/diario.js";

  const diario = txt("Diario fotográfico", "Photo journal");
  const nueva = txt("Nueva salida", "New outing");
  const escenas = { amanecer: txt("Amanecer","Sunrise"), atardecer: txt("Atardecer","Sunset"), luna: txt("Luna","Moon"), otra: txt("Otra","Other") };
  const valoraciones = { si: txt("Sí","Yes"), parcial: txt("En parte","Partly"), no: txt("No","No") };
  const resultados = { si: txt("Acertó","Accurate"), parcial: txt("En parte","Partly"), no: txt("Falló","Missed") };
  const mes = new Intl.DateTimeFormat(locale, {month:"long",year:"numeric"});
  const dia = new Intl.DateTimeFormat(locale, {day:"numeric",month:"short"});
  const fecha = s => new Date(s.fecha+"T12:00:00");
  const unidad = (x, u) => Number.isFinite(x) ? Math.round(x)+"\u00a0"+u : "—";
  const fallo = txt("No se pudo acceder al diario. Revisa el espacio libre y los permisos de almacenamiento.","Cannot access the journal. Check storage permissions and free space.");
  let entradas = $state.raw([]);
  let actual = $state.raw(null);
  let ficha = $state(null);
  let foto = $state.raw(null);
  let borrador = $state.raw(null);
  let edicion, titulo, archivo = $state();
  let ocupado = $state(true);
  let aviso = $state("");
  let error = $state("");
  let planValido = $derived(ficha && coincide(ficha.plan, ficha));
  let grupos = $derived.by(() => {
    const lista = [];
    for (const salida of entradas) {
      const mesClave = salida.fecha.slice(0,7);
      if (lista.at(-1)?.clave !== mesClave) lista.push({ clave: mesClave, titulo: mes.format(fecha(salida)), items: [] });
      lista.at(-1).items.push(salida);
    }
    return lista;
  });
  const ordenar = items => items.sort((a,b) => b.fecha.localeCompare(a.fecha) || b.creada-a.creada);

  async function enfocar() {
    await tick();
    window.scrollTo(0,0);
    titulo?.focus({preventScroll:true});
  }
  async function cargar() {
    aviso = "";
    ocupado = true;
    try { entradas = ordenar(await listar()); }
    catch { aviso = fallo; }
    finally { ocupado = false; }
  }
  onMount(() => { ponerTitulo(diario); enfocar(); cargar(); });

  async function ver(salida) {
    if (ocupado) return;
    ocupado = true;
    aviso = "";
    try {
      foto = salida.foto ? await leerFoto(salida.id) : null;
      actual = salida;
      if (salida.foto && !foto) aviso = txt("La foto no está disponible.","Photo unavailable.");
      await enfocar();
    } catch { aviso = fallo; }
    finally { ocupado = false; }
  }
  function volver() {
    actual = foto = null;
    aviso = "";
    enfocar();
  }
  async function editar() {
    error = "";
    borrador = foto;
    ficha = actual ? { ...actual } : nuevaSalida();
    await tick();
    edicion.showModal();
    edicion.scrollTop = 0;
  }
  function cancelar() {
    if (ocupado) return;
    edicion.close();
    ficha = null;
    borrador = null;
  }
  async function adjuntar() {
    const seleccion = archivo.files[0];
    if (!seleccion) return;
    ocupado = true;
    error = "";
    try {
      const datos = await prepararFoto(seleccion);
      borrador = datos.foto;
      ficha.miniatura = datos.miniatura;
      ficha.foto = true;
    } catch {
      error = txt("Elige una imagen JPG, PNG o WebP de hasta 25 MB.","Choose a JPG, PNG or WebP up to 25 MB.");
    } finally { archivo.value = ""; ocupado = false; }
  }
  async function guardarFicha(evento) {
    evento.preventDefault();
    if (ocupado) return;
    if (!ficha.lugar.trim()) {
      error = txt("Indica el lugar de la salida.","Enter a location.");
      return;
    }
    if (ficha.plan && !planValido && !confirm(txt("La previsión es de otra salida. ¿Guardar sin ella?","The forecast belongs to another outing. Save without it?"))) return;
    ocupado = true;
    try {
      const fila = $state.snapshot(ficha);
      fila.lugar = fila.lugar.trim();
      if (!planValido) { fila.plan = null; fila.acierto = ""; }
      await guardar(fila, borrador);
      foto = borrador;
      borrador = null;
      entradas = ordenar([fila,...entradas.filter(e=>e.id!==fila.id)]);
      actual = fila;
      edicion.close();
      ficha = null;
      aviso = txt("Salida guardada en este dispositivo.","Outing saved on this device.");
      await enfocar();
    } catch { error = fallo; }
    finally { ocupado = false; }
  }
  async function eliminar() {
    if (!confirm(txt("¿Eliminar esta salida y su foto del diario? No se puede deshacer.","Delete this outing and its photo? This cannot be undone."))) return;
    ocupado = true;
    try {
      await borrar(actual.id);
      entradas = entradas.filter(e => e.id !== actual.id);
      volver();
    } catch { aviso = fallo; }
    finally { ocupado = false; }
  }
</script>

{#snippet prevision(plan)}
  <div class="prevision">
    <strong>{txt("Previsión de Ollada","Ollada forecast")}</strong>
    <p>{plan.titulo}{plan.hora ? " · "+plan.hora : ""}</p>
    {#if plan.guardada}<small>{txt("Última previsión guardada","Last saved forecast")}</small>{/if}
    {#if [plan.nubes,plan.lluvia,plan.viento].some(Number.isFinite)}
      <dl>
        <div><dt>{txt("Nubes","Cloud cover")}</dt><dd>{unidad(plan.nubes,"%")}</dd></div>
        <div><dt>{txt("Prob. lluvia","Rain chance")}</dt><dd>{unidad(plan.lluvia,"%")}</dd></div>
        <div><dt>{txt("Viento","Wind")}</dt><dd>{unidad(plan.viento,"km/h")}</dd></div>
      </dl>
    {/if}
    {#if plan.sugerencia}<small>{txt("Ajustes sugeridos","Suggested settings")}</small><div>{plan.sugerencia}</div>{/if}
  </div>
{/snippet}

<div class="pagina registro">
  <header>
    {#if actual}
      <button class="atras" aria-label={diario} onclick={volver}>‹</button>
    {:else}
      <a class="atras" aria-label={txt("Volver a Planificar","Back to Plan")} href="#/hoy">‹</a>
    {/if}
    <h1 tabindex="-1" bind:this={titulo}>{actual?.lugar || diario}</h1>
    {#if actual}<button class="editar" onclick={editar} disabled={ocupado}>{txt("Editar","Edit")}</button>{/if}
  </header>
  {#if aviso}<small role="status">{aviso}</small>{/if}
  {#if actual}
    {#if actual.foto && foto}{#key foto}<canvas class="grande" use:pintar={foto} aria-label={actual.lugar}></canvas>{/key}{/if}
    <p class="meta">{fecha(actual).toLocaleDateString(locale,{dateStyle:"medium"})} · {escenas[actual.escena]}</p>
    {#if actual.equipo}<strong>{actual.equipo}</strong>{/if}
    {#if actual.ajustes}<p>{actual.ajustes}</p>{/if}
    {#if actual.plan}
      <section>
        {@render prevision(actual.plan)}
        <p class="resultado">{txt("¿Acertó la previsión?","Was the forecast right?")}
          <b class:acierto={actual.acierto==="si"}>{valoraciones[actual.acierto] || txt("Sin valorar","Unrated")}</b>
        </p>
        {#if !actual.acierto}<button class="editar" onclick={editar}>{txt("Valorar la previsión","Rate the forecast")}</button>{/if}
      </section>
    {/if}
    {#if actual.notas}<p class="notas">{actual.notas}</p>{/if}
    <button class="borrar" disabled={ocupado} onclick={eliminar}>{txt("Eliminar salida","Delete outing")}</button>
  {:else}
    <button class="principal" onclick={editar} disabled={ocupado}>＋ {nueva}</button>
    {#if !entradas.length && !ocupado}
      {#if aviso}
        <button class="editar" onclick={cargar}>{txt("Reintentar","Try again")}</button>
      {:else}
        <section class="vacio">
          <svg width="50" height="50" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">
            <rect x="7" y="5" width="34" height="38" rx="5"/><path d="M14 5v38M18 33l6-9 4 5 4-4 5 8Z"/><circle cx="31" cy="16" r="4"/>
          </svg>
          <h2>{txt("Tu primera salida","Your first outing")}</h2>
          <p>{txt("Elige lugar, día y escena en Planificar. Al crear una salida aquí, guardaremos esa previsión para que puedas compararla con tu foto.","Choose a place, day and scene in Plan. Create an outing here to compare the forecast with your photo.")}</p>
          <a href="#/hoy">{txt("Ir a Planificar","Go to Plan")}</a>
        </section>
      {/if}
    {/if}
    {#each grupos as grupo}
      <h2>{grupo.titulo}</h2>
      {#each grupo.items as salida (salida.id)}
        <button class="fila" class:destacada={salida===entradas[0] && salida.miniatura} onclick={()=>ver(salida)} disabled={ocupado}>
          {#if salida.miniatura}
            <canvas use:pintar={salida.miniatura} aria-hidden="true"></canvas>
          {:else}
            <span class="fecha">{fecha(salida).getDate()}</span>
          {/if}
          <span class="datos">
            <strong>{salida.lugar}</strong>
            <small>{dia.format(fecha(salida))} · {escenas[salida.escena]}</small>
          </span>
          {#if salida.acierto}<small class:acierto={salida.acierto==="si"}>{resultados[salida.acierto]}</small>{:else}<span aria-hidden="true">›</span>{/if}
        </button>
      {/each}
    {/each}
    <small class="privacidad">{txt("El diario y las copias reducidas de tus fotos solo se guardan en este navegador. Si borras los datos del sitio, se perderán.","Your journal and smaller photo copies stay in this browser. Clearing site data deletes them.")}</small>
  {/if}
</div>

<dialog bind:this={edicion} aria-labelledby="titulo-salida" oncancel={e=>{e.preventDefault();cancelar();}}>
  {#if ficha}
    <form onsubmit={guardarFicha} class="registro">
      <header>
        <button type="button" class="atras" aria-label={txt("Cancelar","Cancel")} onclick={cancelar}>‹</button>
        <h2 id="titulo-salida">{actual ? txt("Editar salida","Edit outing") : nueva}</h2>
      </header>
      <input hidden type="file" accept="image/jpeg,image/png,image/webp" bind:this={archivo} onchange={adjuntar}>
      {#if ficha.foto && borrador}
        {#key borrador}<canvas class="grande" use:pintar={borrador} aria-label={txt("Foto elegida","Selected photo")}></canvas>{/key}
        <div class="opcionesDiario">
          <button type="button" disabled={ocupado} onclick={()=>archivo.click()}>{txt("Cambiar foto","Change photo")}</button>
          <button type="button" disabled={ocupado} onclick={()=>{ficha.foto=false;ficha.miniatura=null;borrador=null;}}>{txt("Quitar foto","Remove photo")}</button>
        </div>
      {:else}
        <button type="button" class="adjuntar" disabled={ocupado} onclick={()=>archivo.click()}>
          <svg width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="17" height="16" rx="3"/><path d="m3 18 5-6 4 4 3-3 4 5M19 1v8m-4-4h8"/><circle cx="8" cy="9" r="1"/></svg>
          {txt("Añadir foto","Add photo")}
        </button>
      {/if}
      <label>{txt("Lugar","Location")}<input name="lugar" required maxlength="120" bind:value={ficha.lugar} placeholder={txt("Nombre del lugar","Place name")}></label>
      <div class="par">
        <label>{txt("Fecha","Date")}<input type="date" name="fecha" required min="1900-01-01" max="9999-12-31" bind:value={ficha.fecha}></label>
        <label>{txt("Escena","Scene")}
          <select name="escena" bind:value={ficha.escena}>
            {#each Object.entries(escenas) as [id,nombre]}<option value={id}>{nombre}</option>{/each}
          </select>
        </label>
      </div>
      <label>{txt("Equipo","Gear")}<input name="equipo" maxlength="100" bind:value={ficha.equipo} placeholder={txt("Cámara o móvil","Camera or phone")}></label>
      <label>{txt("Ajustes utilizados","Actual settings")}<input name="ajustes" maxlength="150" bind:value={ficha.ajustes} placeholder="18 mm · f/8 · 1/60 s · ISO 100"></label>
      {#if planValido}
        <section>
          {@render prevision(ficha.plan)}
          {#if ficha.plan.sugerencia}
            <button type="button" class="editar" onclick={()=>ficha.ajustes=ficha.plan.sugerencia}>{txt("Usé estos ajustes","I used these settings")}</button>
          {/if}
          <fieldset>
            <legend>{txt("¿Acertó la previsión?","Was the forecast right?")}</legend>
            <div class="opcionesDiario">
              {#each Object.entries(valoraciones) as [id,nombre]}
                <button type="button" aria-pressed={ficha.acierto===id} onclick={()=>ficha.acierto=ficha.acierto===id?"":id}>{nombre}</button>
              {/each}
            </div>
          </fieldset>
        </section>
      {:else if ficha.plan}
        <p role="status">{txt("Esta previsión corresponde a otro lugar, día o escena. Si guardas, se quitará de la ficha.","The forecast is for another place, date or scene. Saving will remove it.")}</p>
      {:else}
        <small>{txt("Sin previsión asociada. Puedes guardar la salida igualmente.","No linked forecast. You can still save the outing.")}</small>
      {/if}
      <label>{txt("Notas","Notes")}<textarea name="notas" rows="3" maxlength="4000" bind:value={ficha.notas} placeholder={txt("¿Qué luz encontraste?","What was the light like?")}></textarea></label>
      {#if error}<p role="alert">{error}</p>{/if}
      <button type="submit" class="principal" disabled={ocupado}>{txt("Guardar salida","Save outing")}</button>
    </form>
  {/if}
</dialog>

<style>
  .registro {overflow-wrap:anywhere;line-height:1.4}
  .registro header {display:flex;align-items:center;gap:6px;margin:0 0 14px}
  .registro header :is(h1,h2) {margin:0;flex:1;font-size:clamp(1.43rem,6.6vw,2rem);font-weight:800;line-height:1.12;letter-spacing:-.03em}
  .registro button,.atras {min-height:44px;font-weight:650}
  .atras,.editar,.borrar {background:none;border:0;padding:4px;color:var(--acento)}
  .atras {display:grid;place-content:center;text-decoration:none;color:var(--texto);font:2.5rem/1 var(--cuerpo);min-width:44px;margin-left:-10px}
  .registro .principal {width:100%;min-height:50px;border:none;border-radius:13px;font-size:1.16rem;font-weight:800;background:var(--acento);color:var(--fondo)}
  .registro small {display:block;color:var(--suave);font-size:.92rem}
  .registro h2:not(header h2) {font-size:1.23rem;margin:20px 0 10px;color:var(--acento)}
  .registro h2::first-letter {text-transform:uppercase}
  .registro section,.fila {border:1px solid var(--linea);border-radius:16px;background:var(--tarjeta);margin:14px 0;padding:15px}
  .registro .vacio {padding:32px 18px;text-align:center;color:var(--suave)}
  .vacio svg,.vacio a,.meta,.prevision p {color:var(--acento);font-weight:700}
  .vacio a {display:inline-flex;align-items:center;min-height:44px}
  .fila {display:grid;grid-template-columns:28% minmax(0,1fr) auto;align-items:center;text-align:left;overflow:hidden;padding:0 12px 0 0;width:100%;gap:10px;margin:0 0 12px}
  .fila canvas,.fecha {width:100%;height:78px;object-fit:cover}
  .fecha {display:grid;place-content:center;font-size:1.6rem;color:var(--acento);background:var(--lila)}
  .datos {padding:10px 0}
  .datos strong,.registro section strong {font-size:1.16rem;font-weight:800}
  .fila.destacada {grid-template-columns:minmax(0,1fr) auto;padding:0;gap:0}
  .destacada canvas {grid-column:1/-1;height:auto;aspect-ratio:2}
  .destacada .datos {padding:12px}
  .destacada>:last-child {margin-right:12px}
  .registro .acierto {color:var(--verde)}
  .acierto::before,[aria-pressed=true]::before {content:"✓ "}
  .privacidad {margin:20px 0}
  .grande {display:block;width:100%;height:auto;max-height:58dvh;object-fit:contain;background:var(--tarjeta);border-radius:14px}
  .registro p {margin:5px 0 10px}
  .registro .meta {font-size:1.12rem;margin:12px 0}
  .prevision dl {display:grid;grid-template-columns:repeat(3,1fr);margin:12px 0}
  .prevision dt {font-size:.85rem;color:var(--suave)}
  .prevision dd {margin:2px 0;font-weight:700}
  .registro .resultado,fieldset {padding:14px 0 0;margin:14px 0 0;border:0;border-top:1px solid var(--linea)}
  .resultado {display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px}
  .notas {white-space:pre-wrap}
  .borrar,.registro [role=alert] {color:#ffacab}
  .registro [role=status] {color:var(--acento);margin:0 0 12px}
  dialog {color:var(--texto);background:var(--fondo);border:1px solid var(--linea);border-radius:18px;padding:0;width:min(100%,33rem);max-width:100%;max-height:94dvh;overscroll-behavior:contain}
  dialog::backdrop {background:#040916c9}
  form.registro {padding:0 16px 18px;display:grid;gap:13px;grid-template-columns:minmax(0,1fr)}
  form.registro header {position:sticky;top:0;background:var(--fondo);margin:0;padding:10px 0 5px;z-index:1}
  form.registro section {margin:0}
  form .grande {max-height:28dvh}
  .adjuntar {display:grid;place-items:center;gap:6px;padding:20px;color:var(--acento);border:1px dashed var(--suave);border-radius:14px}
  .par {display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,9.25rem),1fr))}
  label,legend {font-size:.95rem;font-weight:650}
  label {min-width:0}
  label :is(input,textarea,select) {display:block;font:400 1rem/1.35 var(--cuerpo);min-width:0;width:100%;min-height:44px;margin-top:4px;padding:10px 8px;border-radius:10px;color:var(--texto);border:1px solid var(--borde);background:var(--tarjeta);color-scheme:dark}
  label ::placeholder {color:var(--suave);opacity:1}
  fieldset {min-width:0;padding:0}
  legend {float:left;padding:12px 0}
  .opcionesDiario {display:flex;clear:both;gap:5px}
  .opcionesDiario button {flex:1;padding:6px 2px;font-size:.95rem}
  button[aria-pressed=true] {background:var(--acento);color:var(--fondo)}
  button:first-child[aria-pressed=true] {background:var(--verde)}
  @media(max-width:34rem) {
    dialog {max-height:100dvh;height:100dvh;border:0;border-radius:0}
    form.registro {padding-bottom:calc(18px + env(safe-area-inset-bottom))}
  }
</style>
