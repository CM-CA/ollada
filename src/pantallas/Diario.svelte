<script>
  import { onMount, tick } from "svelte";
  import { ponerTitulo } from "../estado/titulo.js";
  import { nuevaSalida, coincide } from "../estado/diario.js";
  import { txt } from "../nucleo/salida.js";
  import { locale } from "../idioma/index.js";
  import { listar, leerFoto, guardar, borrar, prepararFoto, pintar } from "../proveedores/diario.js";

  import { leerExif } from "../nucleo/exif.js";
  import { descargarCopia, restaurarCopia } from "../proveedores/copiaDiario.js";

  const diario = txt("Diario fotográfico", "Photo journal");
  const nueva = txt("Nueva salida", "New outing");
  const escenas = { amanecer: txt("Amanecer","Sunrise"), atardecer: txt("Atardecer","Sunset"), luna: txt("Luna","Moon"), otra: txt("Otra","Other") };
  const favorita = txt("Salida favorita","Favorite outing");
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
  let soloFavoritas = $state(false);
  let copia = $state();
  let estadoCopia = $state("");
  let exif = $state.raw(null);
  let originales = {};
  let autocompletados = {};
  let planValido = $derived(ficha && coincide(ficha.plan, ficha));
  let grupos = $derived.by(() => {
    const lista = [];
    for (const salida of entradas) {
      if (soloFavoritas && !salida.favorita) continue;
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
    ficha = actual ? { hora:"", objetivo:"", favorita:false, ...actual } : nuevaSalida();
    originales = actual ? {} : { equipo:ficha.equipo, fecha:ficha.plan ? null : ficha.fecha };
    autocompletados = {};
    exif = null;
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
  async function alternarFavorita() {
    if (ocupado) return;
    ocupado = true;
    aviso = "";
    try {
      const fila = { ...actual, favorita:!actual.favorita };
      await guardar(fila);
      actual = fila;
      entradas = entradas.map(s => s.id === fila.id ? fila : s);
    } catch { aviso = fallo; }
    finally { ocupado = false; }
  }

  async function gestionarCopia(archivoCopia) {
    if (ocupado) return;
    ocupado = true;
    estadoCopia = "";
    try {
      if (!archivoCopia) {
        await descargarCopia();
        estadoCopia = txt("Copia preparada. Comprueba tus descargas.","Backup prepared. Check your downloads.");
      } else {
        const cantidad = await restaurarCopia(archivoCopia);
        soloFavoritas = false;
        await cargar();
        estadoCopia = cantidad ? txt("Salidas añadidas","Outings added") + " · " + cantidad :
          txt("Ya tienes todas las salidas de esta copia.","All these outings are already in your journal.");
      }
    } catch {
      estadoCopia = archivoCopia ? txt("No se pudo restaurar. Revisa el archivo y el espacio disponible.","Could not restore. Check the file and available storage.") : fallo;
    } finally { copia.value = ""; ocupado = false; }
  }

  function quitarFoto() {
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
      autocompletados[k] = {anterior:ficha[k], valor};
      ficha[k] = valor;
    }
  }

  async function adjuntar() {
    const seleccion = archivo.files[0];
    if (!seleccion) return;
    ocupado = true;
    error = "";
    try {
      const datos = await prepararFoto(seleccion);
      const etiquetas = await leerExif(seleccion);
      quitarFoto();
      exif = etiquetas;
      completar(etiquetas);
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
      if (!planValido) fila.plan = null;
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
    {#if actual}
      <button class="estrella" aria-label={favorita} aria-pressed={!!actual.favorita} onclick={alternarFavorita} disabled={ocupado}>{actual.favorita ? "★" : "☆"}</button>
      <button class="editar" onclick={editar} disabled={ocupado}>{txt("Editar","Edit")}</button>
    {/if}
  </header>
  {#if aviso}<small role="status">{aviso}</small>{/if}
  {#if actual}
    {#if actual.foto && foto}{#key foto}<canvas class="grande" use:pintar={foto} aria-label={actual.lugar}></canvas>{/key}{/if}
    <p class="meta">{fecha(actual).toLocaleDateString(locale,{dateStyle:"medium"})}{actual.hora ? " · "+actual.hora : ""} · {escenas[actual.escena]}</p>
    {#if actual.equipo}<strong>{actual.equipo}</strong>{/if}
    {#if actual.objetivo}<p>{actual.objetivo}</p>{/if}
    {#if actual.ajustes}<p>{actual.ajustes}</p>{/if}
    {#if actual.plan}
      <section>
        {@render prevision(actual.plan)}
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
    {#if entradas.length}
      <button class="filtro" aria-pressed={soloFavoritas} onclick={()=>soloFavoritas=!soloFavoritas}>
        <span aria-hidden="true">{soloFavoritas ? "★" : "☆"}</span> {txt("Solo favoritas","Favorites only")}
      </button>
      {#if soloFavoritas && !grupos.length}
        <p>{txt("Abre una salida y toca la estrella para guardarla aquí.","Open an outing and tap the star to save it here.")}</p>
      {/if}
    {/if}
    {#each grupos as grupo}
      <h2>{grupo.titulo}</h2>
      {#each grupo.items as salida (salida.id)}
        <button class="fila" class:destacada={salida===grupos[0].items[0] && salida.miniatura} onclick={()=>ver(salida)} disabled={ocupado}>
          {#if salida.miniatura}
            <canvas use:pintar={salida.miniatura} aria-hidden="true"></canvas>
          {:else}
            <span class="fecha">{fecha(salida).getDate()}</span>
          {/if}
          <span class="datos">
            <strong>{salida.lugar}</strong>
            <small>{dia.format(fecha(salida))} · {escenas[salida.escena]}</small>
          </span>
          {#if salida.favorita}<span class="marcada" role="img" aria-label={favorita}>★</span>{:else}<span aria-hidden="true">›</span>{/if}
        </button>
      {/each}
    {/each}
    <details class="copia">
      <summary>{txt("Copia de seguridad","Backup and restore")}</summary>
      <small>{txt("El archivo .ollada contiene tus notas, lugares y fotos reducidas. Guárdalo en privado. Al restaurar se añaden solo las salidas que faltan.","The .ollada file includes notes, places and reduced photos. Keep it private. Restoring only adds missing outings.")}</small>
      <div class="opcionesDiario">
        <button class="exportar" disabled={ocupado || !entradas.length} onclick={()=>gestionarCopia()}>{txt("Descargar copia","Download backup")}</button>
        <button disabled={ocupado} onclick={()=>copia.click()}>{txt("Restaurar","Restore")}</button>
      </div>
      <input hidden type="file" bind:this={copia} onchange={()=>{if (copia.files[0]) gestionarCopia(copia.files[0]);}}>
      {#if estadoCopia}<small role="status">{estadoCopia}</small>{/if}
    </details>
    <small class="privacidad">{txt("El diario se guarda en este navegador. Descarga una copia antes de borrar los datos o cambiar de móvil.","Your journal stays in this browser. Download a backup before clearing site data or changing phones.")}</small>
  {/if}
</div>

<dialog bind:this={edicion} aria-labelledby="titulo-salida" oncancel={e=>{e.preventDefault();cancelar();}}>
  {#if ficha}
    <form onsubmit={guardarFicha} class="registro">
      <header>
        <button type="button" class="atras" aria-label={txt("Cancelar","Cancel")} onclick={cancelar}>‹</button>
        <h2 id="titulo-salida">{actual ? txt("Editar salida","Edit outing") : nueva}</h2>
        <button type="button" class="estrella" aria-label={favorita} aria-pressed={ficha.favorita} onclick={()=>ficha.favorita=!ficha.favorita}>{ficha.favorita ? "★" : "☆"}</button>
      </header>
      <input hidden type="file" accept="image/jpeg,image/png,image/webp" bind:this={archivo} onchange={adjuntar}>
      {#if ficha.foto && borrador}
        {#key borrador}<canvas class="grande" use:pintar={borrador} aria-label={txt("Foto elegida","Selected photo")}></canvas>{/key}
        <div class="opcionesDiario">
          <button type="button" disabled={ocupado} onclick={()=>archivo.click()}>{txt("Cambiar foto","Change photo")}</button>
          <button type="button" disabled={ocupado} onclick={quitarFoto}>{txt("Quitar foto","Remove photo")}</button>
        </div>
      {:else}
        <button type="button" class="adjuntar" disabled={ocupado} onclick={()=>archivo.click()}>
          <svg width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="17" height="16" rx="3"/><path d="m3 18 5-6 4 4 3-3 4 5M19 1v8m-4-4h8"/><circle cx="8" cy="9" r="1"/></svg>
          {txt("Añadir foto","Add photo")}
        </button>
      {/if}
      {#if exif}
        {#if Object.keys(exif).length}
          <small class="exif">EXIF · {Object.values(exif).join(" · ")}</small>
          {#if Object.entries(exif).some(([k,v])=>ficha[k]!==v)}
            <button type="button" onclick={()=>completar(exif,true)}>{txt("Usar los datos de la foto","Use photo details")}</button>
          {/if}
        {:else}
          <small>{txt("Sin datos EXIF disponibles. Puedes rellenar la ficha a mano.","No EXIF available. You can enter the details yourself.")}</small>
        {/if}
      {/if}
      <label>{txt("Lugar","Location")}<input name="lugar" required maxlength="120" bind:value={ficha.lugar} placeholder={txt("Nombre del lugar","Place name")}></label>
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
        <label>{txt("Cámara","Camera")}<input name="equipo" maxlength="100" bind:value={ficha.equipo} placeholder={txt("Cámara o móvil","Camera or phone")}></label>
      </div>
      <label>{txt("Objetivo","Lens")}<input name="objetivo" maxlength="100" bind:value={ficha.objetivo} placeholder="18–55 mm"></label>
      <label>{txt("Ajustes utilizados","Actual settings")}<input name="ajustes" maxlength="150" bind:value={ficha.ajustes} placeholder="18 mm · f/8 · 1/60 s · ISO 100"></label>
      {#if planValido}
        <section>
          {@render prevision(ficha.plan)}
          {#if ficha.plan.sugerencia}
            <button type="button" class="editar" onclick={()=>ficha.ajustes=ficha.plan.sugerencia}>{txt("Usé estos ajustes","I used these settings")}</button>
          {/if}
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
  .estrella, .marcada {color:#ffd58b;font-size:1.55rem}
  .estrella {background:none;border:0;padding:0;min-width:44px}
  .estrella[aria-pressed=false] {color:var(--suave)}
  .filtro {margin:14px 0 0;border-radius:22px}
  .filtro[aria-pressed=true] {color:var(--fondo);background:var(--acento)}
  .copia {margin:20px 0 0;border-top:1px solid var(--linea)}
  .copia summary {padding:14px 0;cursor:pointer;font-weight:650}
  .copia .opcionesDiario {margin:12px 0}
  .privacidad {margin:20px 0}
  .grande {display:block;width:100%;height:auto;max-height:58dvh;object-fit:contain;background:var(--tarjeta);border-radius:14px}
  .registro p {margin:5px 0 10px}
  .registro .meta {font-size:1.12rem;margin:12px 0}
  .prevision dl {display:grid;grid-template-columns:repeat(3,1fr);margin:12px 0}
  .prevision dt {font-size:.85rem;color:var(--suave)}
  .prevision dd {margin:2px 0;font-weight:700}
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
  label {font-size:.95rem;font-weight:650}
  label {min-width:0}
  label :is(input,textarea,select) {display:block;font:400 1rem/1.35 var(--cuerpo);min-width:0;width:100%;min-height:44px;margin-top:4px;padding:10px 8px;border-radius:10px;color:var(--texto);border:1px solid var(--borde);background:var(--tarjeta);color-scheme:dark}
  label ::placeholder {color:var(--suave);opacity:1}
  .opcionesDiario {display:flex;clear:both;gap:5px}
  .opcionesDiario button {flex:1;padding:6px 2px;font-size:.95rem}
  @media(max-width:34rem) {
    dialog {max-height:100dvh;height:100dvh;border:0;border-radius:0}
    form.registro {padding-bottom:calc(18px + env(safe-area-inset-bottom))}
  }
</style>
