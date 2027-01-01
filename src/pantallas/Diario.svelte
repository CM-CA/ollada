<script>
  import ResumenToma from "../componentes/ResumenToma.svelte";
  import { puntoDeSalida, claveAgenda } from "../nucleo/referenciaPlan.js";
  import { soloEquipoPrevisto } from "../nucleo/captura.js";
  import { onMount, tick } from "svelte";
  import { ponerTitulo } from "../estado/titulo.js";
  import Borradores from "../componentes/Borradores.svelte";
  import { borrarBorradoresDe } from "../proveedores/borradores.js";
  import EditorSalida from "../componentes/EditorSalida.svelte";
  import PrevisionSalida from "../componentes/PrevisionSalida.svelte";
  import { txt } from "../nucleo/salida.js";
  import { locale } from "../idioma/index.js";
  import { consultarDiario, leerPagina, leerFoto, guardar, borrar, pintar, pintarMiniatura, ConflictoSalida } from "../proveedores/diario.js";

  import { resumenSalida, ordenarCatalogo, seleccionarPagina, POR_PAGINA } from "../nucleo/catalogoDiario.js";
  import EstadoSalida from "../componentes/EstadoSalida.svelte";
  import Agenda from "../componentes/Agenda.svelte";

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
  const fallo = txt("No se pudo acceder al diario. Revisa el espacio libre y los permisos de almacenamiento.","Cannot access the journal. Check storage permissions and free space.");
  let entradas = $state.raw([]); // catálogo ligero, no fichas completas
  let filasPagina = $state.raw([]);
  let actual = $state.raw(null);
  const punto = $derived(puntoDeSalida(actual));
  let editando = $state(false);
  let foto = $state.raw(null);
  let titulo;
  let confirmacion = $state();
  let errorCarga = $state(false);
  let errorBorrado = $state("");
  const guardada = txt("Salida guardada en este dispositivo.","Outing saved on this device.");
  let ocupado = $state(true);
  let aviso = $state("");
  let soloFavoritas = $state(false);
  // Conservar el acceso a todas las salidas sin montar miles de tarjetas a la vez.
  // El filtro se aplica antes del corte, y la copia de seguridad no depende de la página.
  const porPagina = POR_PAGINA;
  let pagina = $state(1);
  let inicioLista;
  const filtradas = $derived(soloFavoritas ? entradas.filter(s=>s.favorita) : entradas);
  const totalPaginas = $derived(Math.max(1, Math.ceil(filtradas.length / porPagina)));
  const paginaVisible = $derived(Math.min(pagina, totalPaginas));
  const desde = $derived((paginaVisible - 1) * porPagina);
  const hasta = $derived(Math.min(desde + porPagina, filtradas.length));
  const paginas = $derived(Array.from({length:totalPaginas}, (_,i)=>i+1));
  let copia = $state();
  let conLugares=$state(false), conEquipo=$state(false), revision=$state.raw(null);
  const extras=$derived.by(()=>{
    try {return extrasCopia(config.perfil,conLugares,conEquipo)}
    catch {return null}
  });
  let estadoCopia = $state("");
  let progresoCopia = $state.raw(null);
  let ultimaActualizacion = 0;
  const fasesCopia = {
    preparando:txt("Preparando copia…","Preparing backup…"),
    exportar:txt("Recogiendo salidas y fotos","Collecting outings and photos"),
    archivo:txt("Preparando el archivo…","Preparing the file…"),
    validar:txt("Comprobando la copia","Checking backup"),
    miniaturas:txt("Preparando miniaturas","Preparing thumbnails"),
    guardar:txt("Guardando salidas","Saving outings"),
    finalizar:txt("Finalizando…","Finishing…")
  };
  function mostrarProgreso(fase, hechas=0, total=null) {
    const ahora = performance.now();
    // Limitar las actualizaciones visuales durante una operación masiva.
    if (progresoCopia?.fase!==fase || hechas===total || ahora-ultimaActualizacion>=100) {
      progresoCopia={fase,hechas,total};
      ultimaActualizacion=ahora;
    }
  }
  let grupos = $derived.by(() => {
    const lista = [];
    for (const salida of filasPagina) {
      const mesClave = salida.fecha.slice(0,7);
      if (lista.at(-1)?.clave !== mesClave) lista.push({ clave: mesClave, titulo: mes.format(fecha(salida)), items: [] });
      lista.at(-1).items.push(salida);
    }
    return lista;
  });

  async function enfocar() {
    await tick();
    window.scrollTo(0,0);
    titulo?.focus({preventScroll:true});
  }
  async function aplicarPagina(numero, favoritas=soloFavoritas, id=null) {
    ocupado = true;
    aviso = "";
    errorCarga = false;
    filasPagina = [];
    try {
      const seleccion = seleccionarPagina(entradas,numero,favoritas,id);
      try {
        filasPagina = await leerPagina(seleccion.seleccion);
        pagina = seleccion.pagina;
      } catch (causa) {
        if (!(causa instanceof ConflictoSalida)) throw causa;
        const datos = await consultarDiario(numero,favoritas,id);
        entradas = datos.catalogo;
        filasPagina = datos.filas;
        pagina = datos.pagina;
      }
      soloFavoritas = favoritas;
    } catch { errorCarga = true; aviso = fallo; }
    finally { ocupado = false; }
  }
  async function cambiarPagina(numero) {
    if (ocupado || numero < 1 || numero > totalPaginas || numero === paginaVisible) return;
    await aplicarPagina(numero);
    await tick();
    inicioLista?.scrollIntoView({block:"start"});
    inicioLista?.querySelector("select")?.focus({preventScroll:true});
  }
  async function filtrarFavoritas() {
    if (!ocupado) await aplicarPagina(1,!soloFavoritas);
  }
  async function cargar() {
    aviso = "";
    ocupado = true;
    errorCarga = false;
    filasPagina = [];
    try {
      const datos=await consultarDiario(pagina,soloFavoritas);
      entradas=datos.catalogo;
      filasPagina=datos.filas;
      pagina=datos.pagina;
    }
    catch { errorCarga = true; aviso = fallo; }
    finally { ocupado = false; }
  }
  onMount(() => {
    ponerTitulo(diario);
    cargar();
    enfocar();
  });

  async function ver(salida) {
    if (ocupado) return;
    ocupado = true;
    aviso = "";
    try {
      foto = salida.foto ? await leerFoto(salida) : null;
      actual = salida;
      filasPagina = [];
      if (salida.foto && !foto) aviso = txt("La foto no está disponible.","Photo unavailable.");
      await enfocar();
    } catch (causa) {
      if (causa instanceof ConflictoSalida) await actualizarDiario();
      else aviso = fallo;
    }
    finally { ocupado = false; }
  }
  async function volver() {
    const id = actual?.id;
    // La edición puede cambiar la página; nunca conservar las 100 fichas anteriores.
    actual = foto = null;
    await aplicarPagina(paginaVisible,soloFavoritas,id);
    await tick();
    const fila = !errorCarga && id && [...document.querySelectorAll(".registro button.fila")].find(b=>b.dataset.salida===id);
    if (fila && !fila.disabled) {
      fila.scrollIntoView({block:"nearest"});
      fila.focus({preventScroll:true});
    } else await enfocar();
  }
  async function actualizarDiario() {
    actual = foto = null;
    await cargar();
    pagina = paginaVisible;
    await enfocar();
    if (!errorCarga) aviso = txt("La salida cambió o se eliminó en otra pestaña. Se ha actualizado el diario.",
      "The outing was changed or deleted in another tab. The journal has been refreshed.");
  }
  async function alternarFavorita() {
    if (ocupado) return;
    ocupado = true;
    aviso = "";
    try {
      const fila = await guardar({ ...actual, favorita:!actual.favorita }, null, actual);
      actual = fila;
      entradas = entradas.map(s => s.id === fila.id ? resumenSalida(fila) : s);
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
    mostrarProgreso("preparando");
    try {
      revision=null;
      const { descargarCopia, revisarCopia } = await import("../proveedores/copiaDiario.js");
      if (!archivoCopia) {
        await descargarCopia(extras,mostrarProgreso);
        estadoCopia = txt("Copia preparada. Comprueba tus descargas.","Backup prepared. Check your downloads.");
      } else {
        const datos=pendientes(config.perfil,await revisarCopia(archivoCopia,mostrarProgreso));
        if (!copia) return;
        if (datos.nuevas.length || datos.lugares.length || datos.equipo) revision=datos;
        else estadoCopia=txt("Ya tienes todas las salidas y favoritos. Se conserva tu equipo actual.","All outings and places are already saved. Your current gear stays unchanged.");
      }
    } catch {
      estadoCopia = archivoCopia ? txt("No se pudo restaurar. Revisa el archivo y el espacio disponible.","Could not restore. Check the file and available storage.") : fallo;
    } finally { progresoCopia = null; ocupado = false; }
  }

  async function confirmarCopia(){
    if(!revision || ocupado) return;
    ocupado=true;
    const datos=revision;
    revision=null;
    try{
      mostrarProgreso("guardar",0,datos.nuevas.length);
      if(datos.nuevas.length) await incorporar(datos.nuevas,(hechas,total)=>mostrarProgreso("guardar",hechas,total));
      mostrarProgreso("finalizar");
      const resultado=guardarExtras(config.perfil,datos);
      if(resultado.equipo){
        hoy.perfil=resultado.equipo;
        hoy.tomas={};
        hoy.tripodeHoy=null;
      }
      if(!copia) return;
      soloFavoritas=false;
      pagina=1;
      await cargar();
      estadoCopia=txt("Salidas añadidas","Outings added")+" · "+datos.nuevas.length+
        (resultado.completo ? txt(". Copia restaurada.",". Backup restored.") :
        txt(". No se han podido guardar todos los ajustes. Revisa el almacenamiento.",". Some settings could not be saved. Check storage."));
    }catch{
      estadoCopia=txt("No se pudo completar la restauración. Revisa el espacio disponible.","Restore could not be completed. Check available storage.");
    }finally{progresoCopia=null;ocupado=false}
  }

  function elegirCopia(evento) {
    const selector = evento.currentTarget;
    const archivo = selector.files[0];
    selector.value = "";
    if (archivo) gestionarCopia(archivo);
  }

  function editar() { editando = true; }
  function guardadaEnDiario(fila, imagen) {
    editando = false;
    entradas = ordenarCatalogo([resumenSalida(fila),...entradas.filter(e=>e.id!==fila.id)]);
    actual = fila;
    filasPagina = [];
    foto = imagen;
    aviso = guardada;
    enfocar();
  }
  function actualizarMargen(ficha,margen) {
    const aplicar = s=>s?.id===ficha.id && s.revision===ficha.revision ? {...s,margen} : s;
    actual = aplicar(actual);
    entradas = entradas.map(aplicar);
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
      try { await borrarBorradoresDe(id); }
      catch { errorBorrado = txt("No se pudo retirar el borrador local.","Could not remove the local draft."); }
      confirmacion.close();
      entradas = entradas.filter(e => e.id !== id);
      if (!entradas.length) { soloFavoritas = false; pagina = 1; }
      await volver();
      if (!errorCarga) aviso = errorBorrado || txt("Salida eliminada.","Outing deleted.");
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

{#snippet paginador(superior)}
  <nav class="paginar" aria-label={superior ? txt("Páginas del diario","Journal pages") : txt("Más páginas del diario","More journal pages")}>
    {#if superior}
      <small class="rango" aria-live="polite">{txt("Salidas","Outings")} {desde+1}–{hasta} {txt("de","of")} {filtradas.length}</small>
    {/if}
    <button class="anterior" type="button" disabled={ocupado || paginaVisible===1} onclick={()=>cambiarPagina(paginaVisible-1)}>{txt("Anterior","Previous")}</button>
    <select aria-label={txt("Página del diario","Journal page")} disabled={ocupado} value={paginaVisible} onchange={e=>cambiarPagina(Number(e.currentTarget.value))}>
      {#each paginas as n}
        <option value={n}>{n} / {totalPaginas}</option>
      {/each}
    </select>
    <button class="siguiente" type="button" disabled={ocupado || paginaVisible===totalPaginas} onclick={()=>cambiarPagina(paginaVisible+1)}>{txt("Siguiente","Next")}</button>
  </nav>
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
  {#if !editando}
    {#key actual?.id}
      <Borradores salida={actual} alGuardar={guardadaEnDiario} alCancelar={conflicto=>{if(conflicto) actualizarDiario();}}/>
    {/key}
  {/if}
  {#if aviso}<small role="status">{aviso}</small>{/if}
  {#if actual}
    {#if actual.foto && foto}{#key foto}<canvas class="grande" use:pintar={foto} aria-label={actual.lugar}></canvas>{/key}{/if}
    <p class="meta">{fecha(actual).toLocaleDateString(locale,{dateStyle:"medium"})} · {escenas[actual.escena]} <EstadoSalida estado={actual.estado}/></p>
    <ResumenToma salida={actual}/>
    {#if actual.notas}<p class="notas">{actual.notas}</p>{/if}
    {#if !actual.foto}
      <button class="principal" onclick={editar} disabled={ocupado}>{txt("Añadir foto","Add photo")}</button>
    {/if}
    {#if actual.plan || punto}
      <section>
        {#if actual.plan}
          <PrevisionSalida plan={soloEquipoPrevisto(actual) ? {...actual.plan,equipo:actual.equipo} : actual.plan}/>
        {/if}
        {#if punto}
          {@const plan = actual.plan}
          <details class="punto-plan">
            <summary>{txt("Datos del punto fotográfico","Photo spot details")}</summary>
            <div>{punto.lat.toFixed(6)}, {punto.lon.toFixed(6)}</div>
            {#if plan?.instante != null && plan.zona}
              {@const instante = new Date(plan.instante)}
              <time datetime={instante.toISOString()}>
                {instante.toLocaleString(locale,{timeZone:plan.zona,dateStyle:"medium",timeStyle:"short"})}
              </time>
              <small>{plan.zona}</small>
            {:else if plan?.zona}
              <small>{plan.zona}</small>
            {/if}
          </details>
        {/if}
      </section>
    {/if}
    {#key claveAgenda(actual)}<Agenda alMargen={actualizarMargen} salida={actual} escena={escenas[actual.escena]}/>{/key}
    <button type="button" class="borrar" aria-haspopup="dialog" disabled={ocupado} onclick={pedirBorrado}>{txt("Eliminar salida","Delete outing")}</button>
    <dialog class="confirmar-borrado" bind:this={confirmacion} aria-labelledby="titulo-borrar" aria-describedby="dato-borrar aviso-borrar"
            oncancel={e=>{ if (ocupado) e.preventDefault(); }}>
      <h2 id="titulo-borrar">{txt("¿Eliminar esta salida?", "Delete this outing?")}</h2>
      <p id="dato-borrar">{[actual.lugar, fecha(actual).toLocaleDateString(locale,{dateStyle:"medium"}), actual.fechaToma && actual.fechaToma !== actual.fecha ? "" : actual.hora, escenas[actual.escena]].filter(Boolean).join(" · ")}</p>
      <p id="aviso-borrar">{actual.foto
        ? txt("También se borrarán la foto y los borradores de esta salida. Esta acción no se puede deshacer.","The photo and drafts for this outing will also be deleted. This cannot be undone.")
        : txt("También se borrarán los borradores de esta salida. Esta acción no se puede deshacer.","Drafts for this outing will also be deleted. This cannot be undone.")}</p>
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
    {#if ocupado && !filasPagina.length && !progresoCopia}<small role="status">{txt("Cargando salidas…","Loading outings…")}</small>{/if}
    {#if errorCarga && !ocupado}
      <button class="editar" onclick={cargar}>{txt("Reintentar","Try again")}</button>
    {/if}
    {#if !entradas.length && !ocupado && !errorCarga}
        <section class="vacio">
          <svg width="50" height="50" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">
            <rect x="7" y="5" width="34" height="38" rx="5"/><path d="M14 5v38M18 33l6-9 4 5 4-4 5 8Z"/><circle cx="31" cy="16" r="4"/>
          </svg>
          <h2>{txt("Tu primera salida","Your first outing")}</h2>
          <p>{txt("Elige lugar, día y escena en Planificar y pulsa Guardar salida en el diario. Podrás añadir tus fotos más tarde.","Choose a place, day and scene in Plan, then tap Save outing to journal. Add your photos later.")}</p>
          <a href="#/hoy">{txt("Ir a Planificar","Go to Plan")}</a>
        </section>
    {/if}
    {#if entradas.length}
      <button class="filtro" disabled={ocupado} aria-pressed={soloFavoritas} onclick={filtrarFavoritas}>
        <span aria-hidden="true">{soloFavoritas ? "★" : "☆"}</span> {txt("Solo favoritas","Favorites only")}
      </button>
      {#if soloFavoritas && !grupos.length && !ocupado && !errorCarga}
        <p>{txt("Abre una salida y toca la estrella para guardarla aquí.","Open an outing and tap the star to save it here.")}</p>
      {/if}
    {/if}
    {#if totalPaginas>1}
      <div bind:this={inicioLista} class="inicio-lista">{@render paginador(true)}</div>
    {/if}
    {#each grupos as grupo (grupo.clave)}
      <h2>{grupo.titulo}</h2>
      {#each grupo.items as salida (salida.id)}
        <button class="fila" data-salida={salida.id} class:destacada={salida===grupos[0].items[0] && salida.miniatura} onclick={()=>ver(salida)} disabled={ocupado}>
          {#if salida.miniatura}
            {#key salida.miniatura}<canvas use:pintarMiniatura={salida.miniatura} aria-hidden="true"></canvas>{/key}
          {:else}
            <span class="fecha">{fecha(salida).getDate()}</span>
          {/if}
          <span class="datos">
            <strong>{salida.lugar}</strong>
            <small>{dia.format(fecha(salida))} · {escenas[salida.escena]}</small>
            <EstadoSalida estado={salida.estado}/>
          </span>
          {#if salida.favorita}<span class="marcada" role="img" aria-label={favorita}>★</span>{:else}<span aria-hidden="true">›</span>{/if}
        </button>
      {/each}
    {/each}
    {#if totalPaginas>1}{@render paginador(false)}{/if}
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
        <label class="incluir"><input type="checkbox" bind:checked={conLugares} disabled={ocupado}/>{txt("Incluir lugares favoritos","Include saved places")}</label>
        <label class="incluir"><input type="checkbox" bind:checked={conEquipo} disabled={ocupado}/>{txt("Incluir equipo","Include gear")}</label>
        {#if !extras}<small role="alert">{txt("Revisa los favoritos o desmarca la opción para continuar.","Review saved places or uncheck the option to continue.")}</small>{/if}
        <div class="opcionesDiario">
          <button class="exportar" disabled={ocupado || !extras || !(entradas.length || extras.lugares?.length || extras.equipo)} onclick={()=>gestionarCopia()}>{txt("Descargar copia","Download backup")}</button>
          <button disabled={ocupado} onclick={()=>copia.click()}>{txt("Restaurar","Restore")}</button>
        </div>
      {/if}
      <input hidden type="file" bind:this={copia} onchange={elegirCopia}>
      {#if progresoCopia}
        <div class="progreso-copia">
          <strong role="status">{fasesCopia[progresoCopia.fase]}</strong>
          {#if progresoCopia.total > 0}
            <progress aria-label={fasesCopia[progresoCopia.fase]} max={progresoCopia.total} value={progresoCopia.hechas}></progress>
            <small>{progresoCopia.hechas} / {progresoCopia.total}</small>
          {:else}
            <progress aria-label={fasesCopia[progresoCopia.fase]}></progress>
          {/if}
          <small>{txt("Mantén Ollada abierta hasta que termine.","Keep Ollada open until finished.")}</small>
        </div>
      {/if}
      {#if estadoCopia}<small role="status">{estadoCopia}</small>{/if}
    </details>
    <small class="privacidad">{txt("El diario se guarda en este navegador. Descarga una copia antes de borrar los datos o cambiar de móvil.","Your journal stays in this browser. Download a backup before clearing site data or changing phones.")}</small>
  {/if}
</div>

{#if editando}
  <EditorSalida {actual} {foto} {entradas} alGuardar={guardadaEnDiario}
    alCancelar={conflicto=>{editando=false; if (conflicto) actualizarDiario();}}/>
{/if}

<style>
  .registro {overflow-wrap:anywhere;line-height:1.4}
  .registro header {display:flex;align-items:center;gap:6px;margin:0 0 14px}
  .registro header {flex-wrap:wrap}
  .registro header h1 {margin:0;flex:1 0 min(100%,7rem);font-size:clamp(1.43rem,6.6vw,2rem);font-weight:800;line-height:1.12;letter-spacing:-.03em}
  .registro:has(.editar) {container-type:inline-size}
  @container (max-width:19rem) {
    .registro header:has(.editar) h1 {order:4;flex-basis:100%}
    .registro header .estrella {margin-left:auto}
  }
  .registro button,.atras {min-height:44px;font-weight:650}
  .atras,.editar,.borrar {background:none;border:0;padding:4px;color:var(--acento)}
  .atras {display:grid;place-content:center;text-decoration:none;color:var(--texto);font:2.5rem/1 var(--cuerpo);min-width:44px;margin-left:-10px}
  .registro header .editar {padding:6px 10px;border-radius:10px;border:1px solid var(--accion-borde);background:var(--accion-fondo);color:var(--accion-texto)}
  .registro .principal {width:100%;min-height:50px;border:none;border-radius:13px;font-size:1.16rem;font-weight:800;background:var(--acento);color:var(--fondo)}
  .registro small {display:block;color:var(--suave);font-size:.92rem}
  .registro h2 {font-size:1.23rem;margin:20px 0 10px;color:var(--acento)}
  .registro h2::first-letter {text-transform:uppercase}
  .registro section,.fila {border:1px solid var(--linea);border-radius:16px;background:var(--tarjeta);margin:14px 0;padding:15px}
  .registro .vacio {padding:32px 18px;text-align:center;color:var(--suave)}
  .vacio svg,.vacio a,.meta {color:var(--acento);font-weight:700}
  .vacio a {display:inline-flex;align-items:center;min-height:44px}
  .fila {display:grid;grid-template-columns:28% minmax(0,1fr) auto;align-items:center;text-align:left;overflow:hidden;padding:0 12px 0 0;width:100%;gap:10px;margin:0 0 12px}
  .fila canvas,.fecha {width:100%;height:78px;object-fit:cover}
  .fecha {display:grid;place-content:center;font-size:1.6rem;color:var(--acento);background:var(--lila)}
  .datos {padding:10px 0}
  .datos strong {font-size:1.16rem;font-weight:800}
  .fila.destacada {grid-template-columns:minmax(0,1fr) auto;padding:0;gap:0}
  .destacada canvas {grid-column:1/-1;height:auto;aspect-ratio:2}
  .destacada .datos {padding:12px}
  .destacada>:last-child {margin-right:12px}
  .estrella, .marcada {color:#ffd58b;font-size:1.55rem}
  .estrella {background:none;border:0;padding:0;min-width:44px}
  .estrella[aria-pressed=false] {color:var(--suave)}
  .filtro {margin:14px 0 0;border-radius:22px}
  .filtro[aria-pressed=true] {color:var(--fondo);background:var(--acento)}
  .inicio-lista {scroll-margin-top:12px}
  .paginar {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);align-items:center;gap:6px;margin:12px 0}
  .paginar .rango {grid-column:1/-1;color:var(--suave);text-align:center}
  .paginar button,.paginar select {min-width:0;min-height:44px;width:100%;padding:6px 4px;font-size:.95rem;text-align:center;border-radius:10px}
  .paginar button:not(:disabled) {border-color:var(--accion-borde);background:var(--accion-fondo);color:var(--accion-texto)}
  .paginar button:disabled {opacity:.55}
  .paginar select {font:inherit;background:var(--tarjeta);color:var(--texto);border:1px solid var(--borde)}
  .incluir{display:flex;align-items:center;gap:8px;min-height:44px}
  .incluir input{width:21px;height:21px;accent-color:var(--acento)}
  .progreso-copia {display:grid;gap:6px;padding:12px;border:1px solid var(--borde);border-radius:12px;margin:12px 0;color:var(--texto)}
  .progreso-copia progress {width:100%;height:12px;accent-color:var(--acento)}
  .progreso-copia small {color:var(--suave)}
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
  .notas {white-space:pre-wrap}
  .borrar,.registro [role=alert] {color:#ffacab}
  .registro [role=status] {color:var(--acento);margin:0 0 12px}
  .opcionesDiario {display:flex;clear:both;gap:5px}
  .opcionesDiario button {flex:1;padding:6px 2px;font-size:.95rem}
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

</style>
