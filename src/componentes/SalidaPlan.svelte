<script>
  import ResumenToma from "./ResumenToma.svelte";
  import { tick, untrack } from "svelte";
  import { txt } from "../nucleo/salida.js";
  import { locale } from "../idioma/index.js";
  import { hoy, resultadoActual } from "../estado/hoy.svelte.js";
  import { llegadaSugerida } from "../nucleo/comparacion.js";
  import { fechaEnZona, hm } from "../nucleo/formato.js";
  import { planDisponible, seleccionLunar, nuevaSalida, soloCoordenadas } from "../estado/diario.js";
  import { buscarPlan, leerFoto, guardar as guardarFicha, ConflictoSalida } from "../proveedores/diario.js";
  import { horaDelPlan, mismaSalida, claveAgenda } from "../nucleo/referenciaPlan.js";
  import Agenda from "./Agenda.svelte";
  import Borradores from "./Borradores.svelte";
  import EditorSalida from "./EditorSalida.svelte";
  import NombreSalida from "./NombreSalida.svelte";

  let { children } = $props();
  const escenas = {amanecer:txt("Amanecer","Sunrise"),atardecer:txt("Atardecer","Sunset"),luna:txt("Luna","Moon")};
  const propuesta = $derived(planDisponible() ? nuevaSalida() : null);
  let fichas = $state.raw([]), elegida = $state(""), edicion = $state.raw(null);
  const guardada = $derived(fichas.length===1 ? fichas[0] : fichas.find(f=>f.id===elegida));
  const llegada = $derived(propuesta?.plan.zona && !hoy.sinConexion &&
    llegadaSugerida(resultadoActual(),propuesta.plan.instante,hoy.ahora));
  const alternativa = $derived(guardada && guardada.estado!=="realizada" && seleccionLunar() &&
    propuesta?.plan.instante!=null && propuesta.plan.instante!==guardada.plan?.instante);
  const formato = new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"short"});
  function mostrar(lista) {
    fichas = lista;
    if (!lista.some(f=>f.id===elegida)) elegida = "";
  }
  let nombrando = $state(false), ocupado = $state(false), buscando = $state(false);
  let nombre = $state(null), error = $state(""), aviso = $state("");
  let titulo = $state(), turno = 0;
  const inicial = $derived(!propuesta || soloCoordenadas(propuesta.lugar) ? "" : propuesta.lugar);
  const lugar = $derived(nombre ?? inicial);
  const fecha = $derived(propuesta ? new Date(propuesta.fecha+"T12:00:00").toLocaleDateString(locale,{day:"numeric",month:"short"}) : "");
  const fallo = txt("No se pudo acceder al diario. Revisa el almacenamiento y vuelve a intentarlo.","Cannot access the journal. Check storage and try again.");

  // Recuperar el plan al volver sin crear otra ficha ni leer fotos completas.
  async function recuperar(salida) {
    const actual = ++turno;
    fichas = [];
    aviso = error = "";
    ocupado = true;
    try {
      const resultado = await buscarPlan(salida);
      if (turno === actual) mostrar(resultado.fichas);
    } catch {
      if (turno === actual) error = fallo;
    } finally { if (turno === actual) ocupado = false; }
  }
  // Antes de crear la ficha, el alias solo pertenece a este punto y a esta pestaña.
  const claveNombre = $derived(hoy.lugar && "luz-y-foto:alias:" + hoy.lugar.lat + "," + hoy.lugar.lon);
  function cambiarNombre(valor) {
    nombre = valor;
    error = "";
    try {
      if (valor) sessionStorage.setItem(claveNombre,valor);
      else sessionStorage.removeItem(claveNombre);
    } catch { /* Se sigue editando en memoria. */ }
  }
  $effect(()=>{
    const clave = claveNombre;
    nombre = null;
    nombrando = false;
    try {
      const texto = clave && sessionStorage.getItem(clave);
      if (texto) {
        nombre = texto.slice(0,120);
        nombrando = true;
      }
    } catch { /* Sin acceso al almacenamiento de sesión. */ }
  });
  $effect(()=>{
    const salida = propuesta;
    buscando = false;
    if (!salida) {
      fichas = [];
      ocupado = false;
      return;
    }
    untrack(()=>recuperar(salida));
    return ()=>{ turno++; };
  });

  async function guardar(evento) {
    evento.preventDefault();
    if (!propuesta || ocupado || buscando) return;
    if (!lugar.trim()) {
      error = txt("Escribe un nombre o busca la calle.","Enter a name or find the street.");
      return;
    }
    const actual = ++turno;
    ocupado = true;
    error = "";
    try {
      const salida = {...propuesta,lugar:lugar.trim(),plan:{...propuesta.plan,lugar:lugar.trim()}};
      const clave = claveNombre;
      const {fichas:lista,existente} = await buscarPlan(salida,true);
      try { sessionStorage.removeItem(clave); } catch { /* El plan ya está guardado. */ }
      if (actual !== turno) return;
      mostrar(lista);
      aviso = existente ? txt("Esta salida ya estaba guardada.","This outing was already saved.") : txt("Salida guardada","Outing saved");
      await tick();
      titulo?.focus({preventScroll:true});
    } catch { if (actual === turno) error = fallo; }
    finally { if (actual === turno) ocupado = false; }
  }
  function actualizarMargen(ficha,margen) {
    fichas = fichas.map(f=>f.id===ficha.id && f.revision===ficha.revision ? {...f,margen} : f);
  }
  async function cambiarHora() {
    if (!alternativa || ocupado) return;
    const actual = ++turno;
    ocupado = true;
    aviso = error = "";
    try {
      const plan = {...propuesta.plan,lugar:guardada.lugar};
      const fila = await guardarFicha({...guardada,plan},null,guardada);
      if (turno===actual) actualizado(fila);
    } catch (causa) {
      if (turno===actual && causa instanceof ConflictoSalida) {
        await recuperar(propuesta);
        aviso = txt("La salida cambió en otra pestaña. Revisa la hora.","Outing changed in another tab. Check the time.");
      } else if (turno===actual) error=fallo;
    } finally { if (turno===actual) ocupado=false; }
  }
  async function editar() {
    if (ocupado) return;
    ocupado = true;
    error = "";
    const actual = turno;
    try {
      const salida = guardada;
      const foto = salida.foto ? await leerFoto(salida) : null;
      if (turno === actual) edicion = {salida,foto};
    } catch { if (turno === actual) error = fallo; }
    finally { if (turno === actual) ocupado = false; }
  }
  function actualizado(fila) {
    edicion = null;
    if (guardada?.id !== fila.id) {
      if (propuesta) recuperar(propuesta);
      return;
    }
    if (!mismaSalida(fila,propuesta)) {
      mostrar(fichas.filter(f=>f.id!==fila.id));
      aviso = txt("Salida actualizada en el diario. Ya no corresponde a este plan.","Outing updated in the journal. It no longer matches this plan.");
    } else {
      fichas = fichas.map(f=>f.id===fila.id ? fila : f);
      aviso = txt("Cambios guardados","Changes saved");
    }
  }
</script>

<!-- El editor vive fuera del panel que se vuelve a crear al actualizar la previsión. -->
{#if !edicion}
  <Borradores soloUltimo alGuardar={actualizado} alCancelar={conflicto=>{if(conflicto && propuesta) recuperar(propuesta);}}/>
{/if}
{@render children(accionSalida,guardada?.plan ?? propuesta?.plan)}

{#snippet accionSalida()}
  {#if propuesta}
    <section class="guardar-plan" class:conFicha={fichas.length>0} aria-label={txt("Salida fotográfica","Photo outing")}>
      {#if aviso}<div role="status">{aviso}</div>{/if}
      {#if fichas.length>1}
        <label class="elegir">
          {txt("Hay varias salidas para este plan","Several outings match this plan")}
          <select bind:value={elegida} disabled={ocupado}>
            <option value="">{txt("Elige una salida","Choose an outing")}</option>
            {#each fichas as ficha,i (ficha.id)}
              <option value={ficha.id}>{i+1} · {ficha.lugar} · {ficha.notas?.trim().slice(0,60) || formato.format(ficha.creada)}</option>
            {/each}
          </select>
        </label>
      {/if}
      {#if guardada}
        <h2 tabindex="-1" bind:this={titulo}>{guardada.lugar}</h2>
        <p>{escenas[guardada.escena]} · {fecha} · {guardada.estado === "realizada" ? txt("Realizada","Completed") : txt("Planificada","Planned")}</p>
        <ResumenToma salida={guardada}/>
        {#if guardada.notas}<p class="notas">{guardada.notas}</p>{/if}
        <button class="principal completar" type="button" disabled={ocupado} onclick={editar}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/></svg>
          {guardada.estado === "realizada" ? txt("Editar salida","Edit outing") : txt("Añadir foto o notas","Add photo or notes")}
        </button>
        {#if guardada.estado !== "realizada"}
          {#if alternativa}
            <button type="button" class="cambiar-hora" disabled={ocupado} onclick={cambiarHora}>
              {txt("Cambiar la foto a las ","Change photo time to ")}{horaDelPlan(propuesta.plan)}
            </button>
          {/if}
          {#key claveAgenda(guardada)}<Agenda alMargen={actualizarMargen} salida={guardada} escena={escenas[guardada.escena]}/>{/key}
        {/if}
      {:else if !fichas.length}
        <form onsubmit={guardar}>
          {#if nombrando || !inicial}
            <fieldset disabled={ocupado}>
              <NombreSalida nombre={lugar} punto={propuesta.plan.punto} alCambiar={cambiarNombre} bind:buscando/>
            </fieldset>
          {:else if nombre && nombre !== inicial}
            <p>{nombre}</p>
          {/if}
          <div class="acciones">
            <button class="principal" type="submit" data-testid="guardar-plan-diario" disabled={ocupado || buscando}
              aria-label={txt("Guardar salida en el diario","Save outing to journal")}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h14v18l-7-5-7 5ZM8.5 9.5h7M12 6v7"/></svg>
              {txt("Guardar salida","Save outing")}
            </button>
            {#if inicial}
              {@const editarNombre = txt("Editar nombre o buscar calle","Edit name or find street")}
              <button type="button" class="renombrar" title={editarNombre} aria-label={editarNombre} aria-expanded={nombrando} disabled={ocupado || buscando}
                onclick={()=>{nombrando=!nombrando;if(!lugar.trim()) cambiarNombre(null);error="";}}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m3 21 5-1L21 7l-4-4L4 16ZM14 6l4 4"/></svg>
              </button>
            {/if}
          </div>
        </form>
        {#if llegada}
          {@const zona = propuesta.plan.zona}
          <p class="llegada">{txt("Llegada","Arrival")} · <b>{hm(llegada,zona)}</b>
            {#if fechaEnZona(llegada,zona)!==propuesta.fecha}
              ({new Date(llegada).toLocaleDateString(locale,{day:"numeric",month:"short",timeZone:zona})})
            {/if}
          </p>
        {/if}
      {/if}
      {#if error}<p role="alert">{error}</p>{/if}
    </section>
  {/if}
{/snippet}

{#if edicion}
  <EditorSalida actual={edicion.salida} foto={edicion.foto} alGuardar={actualizado}
    alCancelar={conflicto=>{edicion=null;if(conflicto && propuesta) recuperar(propuesta);}}/>
{/if}

<style>
  .guardar-plan {margin:12px 0;overflow-wrap:anywhere}
  .conFicha {padding:14px;border:1px solid var(--borde);border-radius:16px;background:var(--tarjeta)}
  .elegir {display:grid;grid-template-columns:minmax(0,1fr);gap:8px;color:var(--diario);font-weight:700;margin-bottom:12px}
  .elegir select {min-width:0;width:100%;min-height:46px;color:var(--texto);background:var(--fondo);font:inherit;border:1px solid var(--borde);border-radius:10px;padding:8px}
  .llegada b {color:var(--diario)}
  .cambiar-hora {display:block;width:100%;margin-top:8px;min-height:44px;background:var(--accion-fondo);color:var(--accion-texto);border:1px solid var(--accion-borde);border-radius:12px;font-weight:700}
  .acciones {display:flex;gap:8px}
  .acciones .principal {flex:1;min-width:0;margin:0}
  .renombrar {flex:none;width:48px;display:grid;place-items:center;border:1px solid var(--accion-borde);border-radius:12px;color:var(--accion-texto);background:var(--accion-fondo);cursor:pointer}
  .renombrar[aria-expanded=true] {border-color:var(--acento);background:var(--lila)}
  fieldset {border:0;padding:0;margin:0 0 12px;min-width:0}
  svg {flex:none}
  h2 {margin:0 0 12px;font-size:1.28rem;line-height:1.24}
  .principal {display:flex;align-items:center;justify-content:center;gap:8px;padding:8px;width:100%;min-height:48px;margin-top:16px;border:0;border-radius:12px;background:var(--acento);color:var(--fondo);font:700 1rem var(--cuerpo);cursor:pointer}
  .principal:disabled {opacity:.65}
  [role=status] {color:var(--diario);font-weight:700;margin-bottom:8px}
  p {margin:6px 0;line-height:1.4;color:var(--suave)}
  .notas {white-space:pre-line;max-height:6em;overflow:auto;color:var(--texto)}
  [role=alert] {color:var(--rojo)}
</style>
