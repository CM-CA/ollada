<script>
  import { onMount, tick } from "svelte";
  import { ponerTitulo } from "../estado/titulo.js";
  import { nuevaSalida, consumirAvisoGuardado } from "../estado/diario.js";
  import { txt } from "../nucleo/salida.js";
  import { locale } from "../idioma/index.js";
  import { listar, leerFoto, guardar, borrar, prepararFoto, pintar, pintarMiniatura, ConflictoSalida } from "../proveedores/diario.js";

  import { coincide, horaDelPlan } from "../nucleo/referenciaPlan.js";
  import Agenda from "../componentes/Agenda.svelte";
  import { leerExif } from "../nucleo/exif.js";
  import { descargarCopia, revisarCopia } from "../proveedores/copiaDiario.js";

  import { incorporar } from "../proveedores/diario.js";
  import { extrasCopia, pendientes, guardarExtras } from "../proveedores/copiaAjustes.js";
  import { config } from "../estado/datos.js";
  import { hoy } from "../estado/hoy.svelte.js";
  import { resumen } from "../nucleo/perfil.js";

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
  let edicion, titulo;
  let confirmacion = $state(), galeria = $state(), ayudaFoto = $state(), zonaFoto = $state();
  let conflicto = $state(false);
  let errorCarga = $state(false);
  let errorBorrado = $state("");
  let errorFoto = $state("");
  let preparando = $state(false);
  const repetida = txt("Esta salida ya estaba guardada. Se conservan tus cambios.","This outing was already saved. Your changes are intact.");
  let existente = $state.raw(null);
  const guardada = txt("Salida guardada en este dispositivo.","Outing saved on this device.");
  function estadoSalida(salida) {
    if (salida.estado === "planificada") return " · " + txt("Planificada","Planned");
    if (salida.estado === "realizada") return " · " + txt("Realizada","Completed");
    return "";
  }
  let ocupado = $state(true);
  let aviso = $state("");
  let error = $state("");
  let soloFavoritas = $state(false);
  let copia = $state();
  let conLugares=$state(false), conEquipo=$state(false), revision=$state.raw(null);
  const extras=$derived.by(()=>{
    try {return extrasCopia(config.perfil,conLugares,conEquipo)}
    catch {return null}
  });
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
    errorCarga = false;
    try { entradas = ordenar(await listar()); }
    catch { errorCarga = true; aviso = fallo; }
    finally { ocupado = false; }
  }
  onMount(() => {
    ponerTitulo(diario);
    enfocar();
    const vieneDePlan = consumirAvisoGuardado();
    cargar().then(() => {
      if (!vieneDePlan || errorCarga) return;
      const fila = entradas.find(s => s.id === vieneDePlan.id);
      if (!fila) return;
      if (vieneDePlan.existente) existente = fila;
      aviso = existente ? repetida : guardada;
    });
  });

  async function ver(salida) {
    if (ocupado) return;
    ocupado = true;
    aviso = "";
    try {
      foto = salida.foto ? await leerFoto(salida) : null;
      actual = salida;
      if (salida.foto && !foto) aviso = txt("La foto no está disponible.","Photo unavailable.");
      await enfocar();
    } catch (causa) {
      if (causa instanceof ConflictoSalida) await actualizarDiario();
      else aviso = fallo;
    }
    finally { ocupado = false; }
  }
  function volver() {
    actual = foto = null;
    aviso = "";
    enfocar();
  }
  async function actualizarDiario() {
    volver();
    await cargar();
    if (!errorCarga) aviso = txt("La salida cambió o se eliminó en otra pestaña. Se ha actualizado el diario.",
      "The outing was changed or deleted in another tab. The journal has been refreshed.");
  }
  async function editar() {
    conflicto = false;
    error = "";
    errorFoto = "";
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
    if (conflicto) actualizarDiario();
  }
  async function alternarFavorita() {
    if (ocupado) return;
    ocupado = true;
    aviso = "";
    try {
      const fila = await guardar({ ...actual, favorita:!actual.favorita }, null, actual);
      actual = fila;
      entradas = entradas.map(s => s.id === fila.id ? fila : s);
    } catch (causa) {
      if (causa instanceof ConflictoSalida) await actualizarDiario();
      else aviso = fallo;
    }
    finally { ocupado = false; }
  }

  async function gestionarCopia(archivoCopia) {
    if (ocupado) return;
    ocupado = true;
    estadoCopia = "";
    try {
      revision=null;
      if (!archivoCopia) {
        await descargarCopia(extras);
        estadoCopia = txt("Copia preparada. Comprueba tus descargas.","Backup prepared. Check your downloads.");
      } else {
        const datos=pendientes(config.perfil,await revisarCopia(archivoCopia));
        if (!copia) return;
        if (datos.nuevas.length || datos.lugares.length || datos.equipo) revision=datos;
        else estadoCopia=txt("Ya tienes todas las salidas y favoritos. Se conserva tu equipo actual.","All outings and places are already saved. Your current gear stays unchanged.");
      }
    } catch {
      estadoCopia = archivoCopia ? txt("No se pudo restaurar. Revisa el archivo y el espacio disponible.","Could not restore. Check the file and available storage.") : fallo;
    } finally { ocupado = false; }
  }

  async function confirmarCopia(){
    if(!revision || ocupado) return;
    ocupado=true;
    const datos=revision;
    revision=null;
    try{
      if(datos.nuevas.length) await incorporar(datos.nuevas);
      const resultado=guardarExtras(config.perfil,datos);
      if(resultado.equipo){
        hoy.perfil=resultado.equipo;
        hoy.tomas={};
        hoy.tripodeHoy=null;
      }
      if(!copia) return;
      soloFavoritas=false;
      await cargar();
      estadoCopia=txt("Salidas añadidas","Outings added")+" · "+datos.nuevas.length+
        (resultado.completo ? txt(". Copia restaurada.",". Backup restored.") :
        txt(". No se han podido guardar todos los ajustes. Revisa el almacenamiento.",". Some settings could not be saved. Check storage."));
    }catch{
      estadoCopia=txt("No se pudo completar la restauración. Revisa el espacio disponible.","Restore could not be completed. Check available storage.");
    }finally{ocupado=false}
  }

  function elegirCopia(evento) {
    const selector = evento.currentTarget;
    const archivo = selector.files[0];
    selector.value = "";
    if (archivo) gestionarCopia(archivo);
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
      autocompletados[k] = {anterior:ficha[k], valor};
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
    if (ocupado || conflicto) return;
    if (!ficha.lugar.trim()) {
      error = txt("Indica el lugar de la salida.","Enter a location.");
      return;
    }
    if (ficha.plan && !planValido && !confirm(txt("La previsión es de otra salida. ¿Guardar sin ella?","The forecast belongs to another outing. Save without it?"))) return;
    ocupado = true;
    try {
      const datos = $state.snapshot(ficha);
      datos.lugar = datos.lugar.trim();
      if (datos.estado === "planificada" && datos.foto) datos.estado = "realizada";
      if (!planValido) datos.plan = null;
      const fila = await guardar(datos, borrador === foto ? null : borrador, actual);
      foto = borrador;
      borrador = null;
      entradas = ordenar([fila,...entradas.filter(e=>e.id!==fila.id)]);
      actual = fila;
      edicion.close();
      ficha = null;
      aviso = guardada;
      await enfocar();
    } catch (causa) {
      conflicto = causa instanceof ConflictoSalida;
      error = conflicto ? txt("La salida cambió o se eliminó en otra pestaña. Copia tus notas antes de volver al diario.",
        "The outing was changed or deleted in another tab. Copy your notes before returning to the journal.") : fallo;
    }
    finally { ocupado = false; }
  }
  function pedirBorrado() {
    if (!actual || ocupado || confirmacion.open) return;
    errorBorrado = "";
    confirmacion.showModal();
  }
  async function eliminar() {
    if (!actual || ocupado || !confirmacion.open) return;
    const id = actual.id;
    ocupado = true;
    errorBorrado = "";
    try {
      await borrar(actual);
      confirmacion.close();
      entradas = entradas.filter(e => e.id !== id);
      if (!entradas.length) soloFavoritas = false;
      volver();
      aviso = txt("Salida eliminada.","Outing deleted.");
    } catch (causa) {
      if (causa instanceof ConflictoSalida) {
        confirmacion.close();
        await actualizarDiario();
        return;
      }
      errorBorrado = txt("No se pudo eliminar la salida. Comprueba los permisos de almacenamiento y vuelve a intentarlo.",
                         "Could not delete the outing. Check storage permissions and try again.");
    } finally { ocupado = false; }
  }
</script>

{#snippet prevision(plan)}
  {@const hora = horaDelPlan(plan)}
  <div class="prevision">
    <strong>{txt("Previsión de Ollada","Ollada forecast")}</strong>
    <p>{plan.titulo}{hora ? " · "+hora : ""}</p>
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
      <button class="atras" aria-label={diario} onclick={volver} disabled={ocupado}>‹</button>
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
  {#if aviso === repetida && existente}
    <button onclick={() => ver(existente)}>{txt("Ver salida","View outing")}</button>
  {/if}
  {#if actual}
    {#if actual.foto && foto}{#key foto}<canvas class="grande" use:pintar={foto} aria-label={actual.lugar}></canvas>{/key}{/if}
    <p class="meta">{fecha(actual).toLocaleDateString(locale,{dateStyle:"medium"})}{actual.hora ? " · "+actual.hora : ""} · {escenas[actual.escena]}{estadoSalida(actual)}</p>
    {#if actual.equipo}<strong>{actual.equipo}</strong>{/if}
    {#if actual.objetivo}<p>{actual.objetivo}</p>{/if}
    {#if actual.ajustes}<p>{actual.ajustes}</p>{/if}
    {#if actual.plan}
      <section>
        {@render prevision(actual.plan)}
        {#if actual.plan.punto}
          {@const plan = actual.plan}
          <details class="punto-plan">
            <summary>{txt("Datos del punto fotográfico","Photo spot details")}</summary>
            <div>{plan.punto.lat.toFixed(6)}, {plan.punto.lon.toFixed(6)}</div>
            {#if plan.instante != null && plan.zona}
              {@const instante = new Date(plan.instante)}
              <time datetime={instante.toISOString()}>
                {instante.toLocaleString(locale,{timeZone:plan.zona,dateStyle:"medium",timeStyle:"short"})}
              </time>
              <small>{plan.zona}</small>
            {:else if plan.zona}
              <small>{plan.zona}</small>
            {/if}
          </details>
        {/if}
      </section>
    {/if}
    {#if actual.notas}<p class="notas">{actual.notas}</p>{/if}
    {#key actual.id}<Agenda salida={actual} escena={escenas[actual.escena]}/>{/key}
    <button type="button" class="borrar" aria-haspopup="dialog" disabled={ocupado} onclick={pedirBorrado}>{txt("Eliminar salida","Delete outing")}</button>
    <dialog class="confirmar-borrado" bind:this={confirmacion} aria-labelledby="titulo-borrar" aria-describedby="dato-borrar aviso-borrar"
            oncancel={e=>{ if (ocupado) e.preventDefault(); }}>
      <h2 id="titulo-borrar">{txt("¿Eliminar esta salida?", "Delete this outing?")}</h2>
      <p id="dato-borrar">{[actual.lugar, fecha(actual).toLocaleDateString(locale,{dateStyle:"medium"}), actual.hora, escenas[actual.escena]].filter(Boolean).join(" · ")}</p>
      <p id="aviso-borrar">{actual.foto
        ? txt("También se borrará la foto del diario. Esta acción no se puede deshacer.","The photo will also be removed from the journal. This cannot be undone.")
        : txt("Esta acción no se puede deshacer.","This cannot be undone.")}</p>
      {#if errorBorrado}<p role="alert">{errorBorrado}</p>{/if}
      <div>
        <button type="button" disabled={ocupado} onclick={()=>confirmacion.close()}>{txt("Cancelar","Cancel")}</button>
        <button type="button" class="eliminar" disabled={ocupado} onclick={eliminar}>
          {ocupado ? txt("Eliminando…","Deleting…") : txt("Eliminar","Delete")}
        </button>
      </div>
    </dialog>
  {:else}
    <button class="principal" onclick={editar} disabled={ocupado}>＋ {nueva}</button>
    {#if !entradas.length && !ocupado}
      {#if errorCarga}
        <button class="editar" onclick={cargar}>{txt("Reintentar","Try again")}</button>
      {:else}
        <section class="vacio">
          <svg width="50" height="50" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">
            <rect x="7" y="5" width="34" height="38" rx="5"/><path d="M14 5v38M18 33l6-9 4 5 4-4 5 8Z"/><circle cx="31" cy="16" r="4"/>
          </svg>
          <h2>{txt("Tu primera salida","Your first outing")}</h2>
          <p>{txt("Elige lugar, día y escena en Planificar y pulsa Guardar salida en el diario. Podrás añadir tus fotos más tarde.","Choose a place, day and scene in Plan, then tap Save outing to journal. Add your photos later.")}</p>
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
            {#key salida.miniatura}<canvas use:pintarMiniatura={salida.miniatura} aria-hidden="true"></canvas>{/key}
          {:else}
            <span class="fecha">{fecha(salida).getDate()}</span>
          {/if}
          <span class="datos">
            <strong>{salida.lugar}</strong>
            <small>{dia.format(fecha(salida))} · {escenas[salida.escena]}{estadoSalida(salida)}</small>
          </span>
          {#if salida.favorita}<span class="marcada" role="img" aria-label={favorita}>★</span>{:else}<span aria-hidden="true">›</span>{/if}
        </button>
      {/each}
    {/each}
    <details class="copia">
      <summary>{txt("Copia de seguridad","Backup and restore")}</summary>
      <small>{txt("El archivo .ollada incluye notas, coordenadas de los puntos planificados y fotos reducidas. Guárdalo en privado. Al restaurar se añaden solo las salidas que faltan.","The .ollada file includes notes, planned photo spot coordinates and reduced photos. Keep it private. Restoring only adds missing outings.")}</small>
      {#if revision}
        <section class="revision" aria-live="polite">
          <h3>{txt("Revisar antes de restaurar","Review before restoring")}</h3>
          <p>{txt("Salidas nuevas","New outings")} · {revision.nuevas.length}</p>
          <p>{txt("Favoritos nuevos","New places")} · {revision.lugares.length}</p>
          {#if revision.equipo}
            <p>{txt("Equipo","Gear")} · {resumen(config.perfil,revision.equipo.perfil)} {revision.equipo.detalle.modelo}</p>
          {:else if revision.conservar}<p>{txt("Se conservará tu equipo actual.","Your current gear will be kept.")}</p>{/if}
          <div class="opcionesDiario">
            <button onclick={()=>revision=null}>{txt("Cancelar","Cancel")}</button>
            <button class="confirmar-copia" onclick={confirmarCopia}>{txt("Confirmar","Confirm")}</button>
          </div>
        </section>
      {:else}
        <label class="incluir"><input type="checkbox" bind:checked={conLugares}/>{txt("Incluir lugares favoritos","Include saved places")}</label>
        <label class="incluir"><input type="checkbox" bind:checked={conEquipo}/>{txt("Incluir equipo","Include gear")}</label>
        {#if !extras}<small role="alert">{txt("Revisa los favoritos o desmarca la opción para continuar.","Review saved places or uncheck the option to continue.")}</small>{/if}
        <div class="opcionesDiario">
          <button class="exportar" disabled={ocupado || !extras || !(entradas.length || extras.lugares?.length || extras.equipo)} onclick={()=>gestionarCopia()}>{txt("Descargar copia","Download backup")}</button>
          <button disabled={ocupado} onclick={()=>copia.click()}>{txt("Restaurar","Restore")}</button>
        </div>
      {/if}
      <input hidden type="file" bind:this={copia} onchange={elegirCopia}>
      {#if estadoCopia}<small role="status">{estadoCopia}</small>{/if}
    </details>
    <small class="privacidad">{txt("El diario se guarda en este navegador. Descarga una copia antes de borrar los datos o cambiar de móvil.","Your journal stays in this browser. Download a backup before clearing site data or changing phones.")}</small>
  {/if}
</div>

<dialog bind:this={edicion} aria-labelledby="titulo-salida" oncancel={e=>{e.preventDefault();cancelar();}}>
  {#if ficha}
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
      {#if conflicto}
        <button type="button" class="principal" onclick={cancelar}>{txt("Volver al diario","Back to journal")}</button>
      {:else}
        <button type="submit" class="principal" disabled={ocupado}>{txt("Guardar salida","Save outing")}</button>
      {/if}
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
  .incluir{display:flex;align-items:center;gap:8px;min-height:44px}
  .incluir input{width:21px;height:21px;accent-color:var(--acento)}
  .revision{border:1px solid var(--borde);border-radius:14px;padding:12px}
  .copia {margin:20px 0 0;border-top:1px solid var(--linea)}
  .punto-plan {overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
  .punto-plan small {display:block;color:var(--suave)}
  .punto-plan summary,.copia summary {padding:14px 0;cursor:pointer;font-weight:650}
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
  dialog:not(.confirmar-borrado) {color:var(--texto);background:var(--fondo);border:1px solid var(--linea);border-radius:18px;padding:0;width:min(100%,33rem);max-width:100%;max-height:94dvh;overscroll-behavior:contain}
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
  .opcionesDiario {display:flex;clear:both;gap:5px}
  .opcionesDiario button {flex:1;padding:6px 2px;font-size:.95rem}
  @media(max-width:34rem) {
    dialog:not(.confirmar-borrado) {max-height:100dvh;height:100dvh;border:0;border-radius:0}
    form.registro {padding-bottom:calc(18px + env(safe-area-inset-bottom))}
  }

  /* Confirmación de borrado del diario */
  .registro .borrar[aria-haspopup="dialog"] { display: block; margin-top: .75rem }
  .confirmar-borrado {
    width: min(25rem, calc(100% - 2rem));
    max-height: 90dvh;
    border: 1px solid var(--linea);
    border-radius: 18px;
    padding: clamp(1rem, 5vw, 1.5rem);
    background: var(--tarjeta);
    color: var(--texto);
    overflow-wrap: anywhere;
    overscroll-behavior: contain;
    box-shadow: 0 16px 48px #0005;
  }
  .confirmar-borrado::backdrop { background: #040916c9 }
  .confirmar-borrado h2 { margin: 0; font-size: 1.4rem; line-height: 1.2; letter-spacing: -.02em }
  .confirmar-borrado p { margin: .75rem 0 0; font-size: 1rem }
  #dato-borrar { color: var(--acento); font-weight: 700 }
  #aviso-borrar { color: var(--suave) }
  .confirmar-borrado [role=alert] { color: var(--rojo) }
  .confirmar-borrado [role=alert]:empty { display: none }
  .confirmar-borrado > div { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1.35rem }
  .confirmar-borrado button { flex: 1 1 7rem; min-height: 48px; border-radius: 12px; font-size: 1rem; padding: .6rem }
  .confirmar-borrado .eliminar { background: var(--rojo); color: var(--fondo); border-color: transparent; font-weight: 800 }
  .confirmar-borrado .eliminar:focus-visible { outline-color: var(--fondo); outline-offset: -5px }
  .confirmar-borrado button:disabled { opacity: .7; cursor: wait }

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
