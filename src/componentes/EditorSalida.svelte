<script>
  import { onMount, untrack } from "svelte";
  import { leer, txt } from "../nucleo/salida.js";
  import { locale } from "../idioma/index.js";
  import { equipoDelPerfil, fechaLocal, nuevaSalida, soloCoordenadas } from "../estado/diario.js";
  import { prepararFoto, guardar, pintar, ConflictoSalida, SalidaRepetida } from "../proveedores/diario.js";
  import { escribirBorrador } from "../proveedores/borradores.js";
  import { leerExif } from "../nucleo/exif.js";
  import AjustesCaptura from "./AjustesCaptura.svelte";
  import { modeloReal, tipoEquipo, soloEquipoPrevisto, combinarAjustes, revisarAjustes } from "../nucleo/captura.js";
  import { cargar as lugarPlanificado } from "../nucleo/lugar.js";
  import { coincide, mismaSalida, puntoDeSalida, referenciaPlan } from "../nucleo/referenciaPlan.js";
  import PrevisionSalida from "./PrevisionSalida.svelte";
  import NombreSalida from "./NombreSalida.svelte";

  let { actual, foto, alGuardar, alCancelar, entradas = [], recuperar = null } = $props();
  const perfil = equipoDelPerfil();
  function borradorInicial() {
    const salida = actual ? structuredClone(actual) : nuevaSalida();
    // Nueva salida no debe copiar la ruta de un plan que ya tiene ficha.
    if (!actual && entradas.some(f=>mismaSalida(f,salida))) {
      salida.plan = null;
      salida.lugar = "";
      salida.escena = "otra";
      salida.fecha = fechaLocal();
    }
    // Una ficha anterior al editor guardaba el equipo previsto en la toma.
    if (salida.plan && salida.plan.equipo == null) {
      if (soloEquipoPrevisto(salida)) {
        salida.plan.equipo = salida.equipo;
        salida.equipo = "";
      }
    }
    const dispositivo = salida.dispositivo || tipoEquipo(salida.equipo);
    return {hora:"",objetivo:"",favorita:false,fechaToma:"",...salida,dispositivo,equipo:modeloReal(salida.equipo)};
  }
  const previo = untrack(()=>recuperar);
  let ficha = $state(previo?.ficha ?? untrack(borradorInicial));
  let realizada = $state(previo?.realizada ?? null);
  const punto = $derived(puntoDeSalida(ficha));
  const conPlan = $derived(!!(punto || ficha.plan || actual?.estado || actual?.plan));
  const hayToma = $derived(!!(ficha.ajustes?.trim() || ficha.hora || ficha.fechaToma));
  const completada = $derived(hayToma || (realizada ?? actual?.estado === "realizada"));
  const fechaVisible = dia => dia && new Date(dia+"T12:00:00").toLocaleDateString(locale,{dateStyle:"medium"});
  const fechaReal = $derived(ficha.fechaToma && ficha.fechaToma !== ficha.fecha ? fechaVisible(ficha.fechaToma) : "");
  const tipo = $derived(ficha.dispositivo || tipoEquipo(ficha.plan?.equipo) || perfil.tipo || "camara");
  const movil = $derived(tipo==="movil");
  const tituloTipo = $derived(movil ? txt("Móvil","Phone") : txt("Cámara","Camera"));
  const resumenToma = $derived([ficha.dispositivo && tituloTipo,fechaReal,ficha.hora,ficha.ajustes].filter(Boolean).join(" · "));
  const deEquipo = ["dispositivo","equipo","objetivo","ajustes"];
  let alternativas = previo?.alternativas ?? {};
  let borrador = $state.raw(untrack(()=>foto));
  let ocupado = $state(false), preparando = $state(false), conflicto = $state(false);
  let error = $state(""), errorFoto = $state("");
  let edicion, galeria = $state(), ayudaFoto = $state(), zonaFoto = $state();
  let exif = $state.raw(previo?.exif ?? null);
  // Al sustituir una foto guardada, retirar solo los valores que procedían del archivo.
  // Los datos corregidos a mano y la fecha del plan se conservan.
  const camposFoto = [...deEquipo,"hora","fechaToma"];
  let autocompletados = $state(previo?.autocompletados ?? untrack(()=>{
    const origen = Object.fromEntries(camposFoto.filter(k=>actual?.deFoto?.includes(k)).map(k=>[k,{anterior:"",valor:ficha[k]}]));
    if (actual?.ajustesFoto) origen.ajustes = {anterior:"",valor:actual.ajustesFoto};
    return origen;
  }));
  function procedencia() {
    const origen = autocompletados.ajustes;
    return revisarAjustes(ficha.ajustes,origen?.valor,origen?.anterior);
  }
  function difiere([k,v]) {
    return k==="ajustes" ? combinarAjustes(ficha.ajustes,v,true).texto !== ficha.ajustes : ficha[k]!==v;
  }
  const originales = previo?.originales ?? untrack(()=>({
    fecha: !actual && !ficha.plan ? ficha.fecha : null
  }));
  const pendiente = $derived(exif && Object.entries(exif).some(difiere));
  const leidos = $derived(procedencia().deFoto || camposFoto.some(k=>autocompletados[k]?.valor && ficha[k]===autocompletados[k].valor));
  // Las fichas antiguas pueden tener la fecha de la toma de madrugada.
  // Al elegir otro día manualmente se cambia la noche del plan.
  const planValido = $derived(ficha.plan && (ficha.fecha===ficha.plan.fecha || ficha.fecha===actual?.fecha)
    && coincide(ficha.plan, ficha));
  let detalles = $state(previo?.detalles ?? false);
  let revisar = $state(previo?.revisar ?? untrack(()=>!puntoDeSalida(actual) || soloCoordenadas(ficha.lugar)));
  const fecha = $derived(fechaVisible(ficha.fecha));
  let buscando = $state(false);
  const fallo = txt("No se pudo guardar. Comprueba el espacio disponible.","Could not save. Check the available storage.");
  const nueva = txt("Nueva salida","New outing");
  const favorita = txt("Salida favorita","Favorite outing");
  const escenas = { amanecer: txt("Amanecer","Sunrise"), atardecer: txt("Atardecer","Sunset"), luna: txt("Luna","Moon"), otra: txt("Otra","Other") };

  // La edición nunca escribe en el diario hasta que se pulsa Guardar salida.
  const clave = previo?.clave ?? crypto.randomUUID();
  const base = untrack(()=>actual ? {...actual,miniatura:null} : null);
  const imagenInicial = untrack(()=>foto);
  let token = previo?.token ?? null, ultimaImagen = imagenInicial;
  let ultimoGuardado = Promise.resolve(), terminado = false;
  let falloBorrador = $state(false), protegido = $state(!!previo);
  const avisoFallo = txt("No se pudo conservar el borrador. Guarda la salida antes de salir.",
    "Could not keep the draft. Save the outing before leaving.");

  if (!previo && !base && soloCoordenadas(ficha.lugar) && puntoDeSalida(ficha)) nombrar("");
  function datosEdicion() {
    const {miniatura, ...campos} = ficha;
    const datos = $state.snapshot(campos);
    return {ficha:datos,realizada,exif,autocompletados:$state.snapshot(autocompletados),
      alternativas:$state.snapshot(alternativas),originales};
  }
  const inicio = JSON.stringify(datosEdicion());
  let anterior = inicio;
  $effect(()=>{
    const datos = datosEdicion();
    const texto = JSON.stringify(datos);
    const imagen = borrador;
    if (terminado || (anterior===texto && imagen===ultimaImagen)) return;
    anterior = texto;
    const limpio = !previo && texto===inicio && imagen===imagenInicial;
    const adjunto = imagen && (!token || imagen!==ultimaImagen) ? {foto:imagen,miniatura:ficha.miniatura} : null;
    const fila = limpio ? null : {...datos,clave,base,token:crypto.randomUUID(),modificado:Date.now(),
      revisar,detalles,fotoCambiada:imagen!==imagenInicial || !!previo?.fotoCambiada};
    ultimaImagen = imagen;
    const escritura = escribirBorrador(clave,token,fila,adjunto);
    token = fila?.token ?? null;
    ultimoGuardado = escritura.then(()=>{
      if ((fila?.token ?? null) === token) protegido = !!fila;
    }).catch(()=>{ falloBorrador = true; });
  });
  onMount(()=>{
    edicion.showModal();
  });
  async function cancelar() {
    if (ocupado) return;
    ocupado = true;
    await ultimoGuardado;
    if (falloBorrador && !confirm(txt("No se pudo conservar el borrador. ¿Salir y perder los cambios?",
      "Could not keep the draft. Leave and lose your changes?"))) {
      ocupado = false;
      return;
    }
    terminado = true;
    edicion.close();
    alCancelar(conflicto);
  }
  // Con coordenadas fijas, editar el nombre solo cambia la etiqueta del punto.
  function nombrar(nombre) {
    ficha.lugar = nombre;
    if (ficha.plan?.punto) ficha.plan.lugar = nombre;
  }

  const elegido = lugarPlanificado();
  const favoritos = leer("lugares",[]);
  const destinos = [elegido,...(Array.isArray(favoritos) ? favoritos : [])].filter(l=>
    l && typeof l.nombre==="string" && l.nombre.trim() && l.nombre.length<=120 &&
    Number.isFinite(l.lat) && Math.abs(l.lat)<=90 && Number.isFinite(l.lon) && Math.abs(l.lon)<=180)
    .filter((l,i,todos)=>todos.findIndex(p=>p.lat===l.lat && p.lon===l.lon)===i);
  let cambiando = $state(false);
  function cambiarPunto(destino) {
    ficha.plan = null;
    if (destino) ficha.punto = referenciaPlan({punto:destino}).punto;
    else delete ficha.punto;
    ficha.lugar = destino?.nombre ?? "";
    cambiando = false;
  }

  function cambiarTipo(nuevo) {
    if (tipo===nuevo) { ficha.dispositivo=nuevo; return; }
    // El borrador conserva ambos dispositivos. Al diario va el activo.
    alternativas[tipo] = Object.fromEntries(deEquipo.map(k=>[k,{valor:ficha[k],origen:autocompletados[k]}]));
    for (const k of deEquipo) {
      const dato = alternativas[nuevo]?.[k];
      ficha[k] = dato?.valor || "";
      if (dato?.origen) autocompletados[k] = dato.origen;
      else delete autocompletados[k];
    }
    ficha.dispositivo=nuevo;
  }

  function quitarFoto() {
    errorFoto = "";
    for (const [k,dato] of Object.entries(autocompletados)) {
      if (k==="ajustes") ficha.ajustes = procedencia().manual;
      else if (ficha[k] === dato.valor) ficha[k] = dato.anterior;
    }
    for (const alternativa of Object.values(alternativas)) {
      for (const [k,dato] of Object.entries(alternativa)) {
        if (k==="ajustes" && dato.origen) dato.valor = revisarAjustes(dato.valor,dato.origen.valor,dato.origen.anterior).manual;
        else if (dato.origen && dato.valor === dato.origen.valor) dato.valor = dato.origen.anterior;
        delete dato.origen;
      }
    }
    autocompletados = {};
    exif = null;
    ficha.foto = false;
    ficha.miniatura = null;
    borrador = null;
  }

  function completar(datos, reemplazar = false) {
    const distinto = datos.dispositivo && datos.dispositivo !== tipo;
    const manual = deEquipo.some(k=>ficha[k] && !autocompletados[k]);
    if (distinto && reemplazar) cambiarTipo(datos.dispositivo);
    for (const [k,valor] of Object.entries(datos)) {
      if (distinto && manual && !reemplazar && deEquipo.includes(k)) continue;
      if (k==="ajustes") {
        const anterior = procedencia().manual;
        const {texto,origen} = combinarAjustes(ficha.ajustes,valor,reemplazar);
        if (origen) autocompletados.ajustes = {anterior,valor:origen};
        ficha.ajustes = texto;
        continue;
      }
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
      if ((conPlan || actual?.fechaToma) && etiquetas.fecha) {
        etiquetas.fechaToma = etiquetas.fecha;
        delete etiquetas.fecha;
      }
      const dispositivo = tipoEquipo(etiquetas.equipo);
      if (dispositivo) etiquetas.dispositivo = dispositivo;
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
    if (ocupado || conflicto || buscando) return;
    if (!ficha.lugar.trim()) {
      error = txt("Indica el lugar de la salida.","Enter a location.");
      return;
    }
    if (ficha.plan && !planValido && !confirm(punto
      ? txt("Se conservará la ruta. ¿Guardar sin la previsión ni la hora del plan anterior?","Keep the route and save without the previous forecast and event time?")
      : txt("La previsión es de otra salida. ¿Guardar sin ella?","The forecast belongs to another outing. Save without it?"))) return;
    ocupado = true;
    try {
      const datos = $state.snapshot(ficha);
      datos.lugar = datos.lugar.trim();
      if (planValido) datos.plan.lugar = datos.lugar;
      if (!datos.fechaToma) delete datos.fechaToma;
      if (!datos.dispositivo && (datos.equipo || datos.objetivo || datos.ajustes)) datos.dispositivo=tipo;
      if (!datos.dispositivo) delete datos.dispositivo;
      const deFoto = camposFoto.filter(k=>datos.foto && datos[k] && autocompletados[k]?.valor === datos[k]);
      const origen = procedencia().deFoto;
      if (datos.foto && origen && origen!==datos.ajustes) datos.ajustesFoto = origen;
      else delete datos.ajustesFoto;
      if (deFoto.length) datos.deFoto = deFoto;
      else delete datos.deFoto;
      if (datos.foto || completada) datos.estado = "realizada";
      else if (conPlan) datos.estado = "planificada";
      else delete datos.estado;
      if (!planValido) {
        if (datos.plan?.punto) datos.punto = datos.plan.punto;
        datos.plan = null;
      }

      const imagen = borrador !== foto || previo?.fotoCambiada ? borrador : null;
      let fila;
      try { fila = await guardar(datos, imagen, actual); }
      catch (causa) {
        if (!(causa instanceof SalidaRepetida)) throw causa;
        if (!confirm(txt("Ya hay una salida en ese punto para la misma fecha y escena. ¿Guardar ambas por separado?",
          "An outing already exists for this spot, date and scene. Save both separately?"))) return;
        fila = await guardar(datos, imagen, actual, true);
      }
      terminado = true;
      await ultimoGuardado;
      if (token) {
        // Si hay otra versión en otra pestaña, no eliminarla ni repetir el guardado.
        try { await escribirBorrador(clave,token,null); } catch { /* La ficha ya está confirmada. */ }
      }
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
        <button type="button" class="atras" aria-label={txt("Volver","Back")} onclick={cancelar}>‹</button>
        <h2 id="titulo-salida">{actual ? txt("Editar salida","Edit outing") : nueva}</h2>
        <button type="button" class="estrella" aria-label={favorita} disabled={ocupado} aria-pressed={ficha.favorita} onclick={()=>ficha.favorita=!ficha.favorita}>{ficha.favorita ? "★" : "☆"}</button>
      </header>
      <div class="contenido" inert={ocupado && !preparando}>
      {#if falloBorrador}
        <small role="alert">{avisoFallo}</small>
      {/if}
      {#if puntoDeSalida(actual)}
        <button class="resumen" type="button" aria-expanded={revisar} onclick={()=>revisar=!revisar} disabled={revisar && (!ficha.lugar.trim() || !ficha.fecha || buscando)}>
          <span><strong>{ficha.lugar}</strong><small>{escenas[ficha.escena]} · {fecha}</small></span>
          <span>{revisar ? txt("Cerrar","Close") : txt("Editar","Edit")}</span>
        </button>
      {/if}
      <div class="cuando" hidden={!revisar}>
      {#key punto}
        <NombreSalida nombre={ficha.lugar} {punto} alCambiar={nombrar} bind:buscando/>
      {/key}
      {#if punto || destinos.length}
        <div class="destino">
          {#if punto}<small>{txt("Renombrar conserva la ruta.","Renaming keeps the route.")}</small>{/if}
          <button type="button" class="opcion cambiar-punto" disabled={buscando} aria-expanded={cambiando} onclick={()=>cambiando=!cambiando}>
            {punto ? txt("Cambiar punto","Change spot") : txt("Elegir punto","Choose spot")}
          </button>
        </div>
        {#if cambiando}
          <div class="destinos">
            {#if ficha.plan}<small>{txt("Al cambiar de punto se quitarán la previsión y la hora anteriores.","Changing spots removes the previous forecast and time.")}</small>{/if}
            {#each destinos as destino}
              {#if destino.lat!==punto?.lat || destino.lon!==punto?.lon}
                <button type="button" class="opcion" disabled={buscando} onclick={()=>cambiarPunto(destino)}>
                  {destino===elegido ? txt("Planificar","Plan") : "★"} · {destino.nombre}
                </button>
              {/if}
            {/each}
            {#if punto}
              <button type="button" class="opcion sin-punto" disabled={buscando} onclick={()=>cambiarPunto(null)}>
                {txt("Escribir otro lugar sin ruta","Enter another place without a route")}
              </button>
            {/if}
          </div>
        {/if}
      {/if}
      <div class="par">
        <label>{txt("Fecha","Date")}<input type="date" name="fecha" required min="1900-01-01" max="9999-12-31" bind:value={ficha.fecha}></label>

        <label>{txt("Escena","Scene")}
          <select name="escena" bind:value={ficha.escena}>
            {#each Object.entries(escenas) as [id,nombre]}<option value={id}>{nombre}</option>{/each}
          </select>
        </label>
      </div>
      </div>
      {#if planValido}
        <details class="toma prevista">
          <summary>{txt("Plan original","Original plan")}</summary>
          <PrevisionSalida plan={ficha.plan}/>
        </details>
      {:else if ficha.plan}
        <p role="status">{punto
          ? txt("Se mantiene la ruta. La previsión y la hora anteriores ya no corresponden a esta salida.","The route stays. The old forecast and time no longer match this outing.")
          : txt("Al guardar estos cambios se desvinculará la previsión original.","Saving these changes will detach the original forecast.")}</p>
      {:else}
        <small>{txt("Sin previsión asociada. Puedes guardar la salida igualmente.","No linked forecast. You can still save the outing.")}</small>
      {/if}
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

          <details bind:this={ayudaFoto}>
            <summary>{txt("Opciones de foto","Photo options")}</summary>
            <small id="formatos-foto">{txt("JPG, PNG o WebP · Hasta 25 MB","JPG, PNG or WebP · Up to 25 MB")}</small>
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
      {#if exif && !exif.ajustes}
        <small role="status">{txt("No se pudieron leer los ajustes. Puedes anotarlos en Datos de la toma.","Could not read the settings. You can enter them in Capture details.")}</small>
      {/if}
      <details class="toma datos-toma" bind:open={detalles}>
        <summary>
          {txt("Datos de la toma","Capture details")}
          {#if !detalles && resumenToma}<small>{resumenToma}</small>{/if}
        </summary>
        <div class="captura">
          <div class="tipos" role="group" aria-label={txt("Dispositivo utilizado","Device used")}>
            <button type="button" aria-pressed={!movil} onclick={()=>cambiarTipo("camara")}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v13H2V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/></svg>
              {txt("Cámara","Camera")}
            </button>
            <button type="button" aria-pressed={movil} onclick={()=>cambiarTipo("movil")}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 19h4"/></svg>
              {txt("Móvil","Phone")}
            </button>
          </div>
          <div class="par">
            {#if conPlan || actual?.fechaToma}
              <label>{txt("Fecha de toma","Shot date")}<input type="date" name="fechaToma" min="1900-01-01" max="9999-12-31" bind:value={ficha.fechaToma}/></label>
            {/if}
            <label>{txt("Hora de toma","Shot time")}<input type="time" name="hora" bind:value={ficha.hora}/></label>
          </div>
          <AjustesCaptura valor={ficha.ajustes} cambiar={v=>ficha.ajustes=v}/>
          {#if planValido && ficha.plan.sugerencia && !movil && !ficha.ajustes && !exif?.ajustes}
            <button type="button" class="opcion" onclick={()=>ficha.ajustes=ficha.plan.sugerencia}>
              {txt("Usé los ajustes del plan","I used the planned settings")}
            </button>
          {/if}
        </div>
      </details>
      {#if leidos}
        <small class="exif">{txt("Datos leídos de la foto","Details read from photo")}</small>
      {/if}
      {#if pendiente}
        <div class="diferencias">
          <small>{txt("La foto indica","The photo reports")} · {Object.entries(exif).filter(par=>par[0]!=="dispositivo" && difiere(par)).map(([,v])=>v).join(" · ") || exif.equipo}</small>
          <button type="button" class="opcion" onclick={()=>completar(exif,true)}>{txt("Usar los datos de la foto","Use photo details")}</button>
        </div>
      {/if}
      <label>{txt("Notas","Notes")}<textarea name="notas" rows="2" maxlength="4000" bind:value={ficha.notas} placeholder={txt("¿Qué luz encontraste?","What was the light like?")}></textarea></label>
      {#if conPlan && !ficha.foto}
        <label class="realizada"><input type="checkbox" checked={completada} disabled={hayToma} onchange={e=>realizada=e.currentTarget.checked}/>{txt("Salida realizada","Outing completed")}</label>
        {#if hayToma}<small>{txt("Los datos de la toma confirman la salida.","Capture details confirm the outing.")}</small>{/if}
      {/if}
      {#if protegido && !falloBorrador}
        <small class="protegido">{txt("Borrador en este dispositivo","Draft on this device")}</small>
      {/if}
      {#if error}<p role="alert">{error}</p>{/if}
      </div>
      {#if conflicto}
        <button type="button" class="principal" onclick={cancelar}>{txt("Volver al diario","Back to journal")}</button>
      {:else}
        <button type="submit" class="principal" disabled={ocupado || buscando}>{txt("Guardar salida","Save outing")}</button>
      {/if}
  </form>
</dialog>

<style>
  .destino {display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
  .destinos {display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
  .destinos button,.destino button {min-height:44px;max-width:100%;overflow-wrap:anywhere}
  .destinos button {text-align:left;width:100%}
  .protegido {color:var(--diario);font-size:.92rem}
  .cuando:not([hidden]) {display:grid;gap:12px;min-width:0}
  .resumen {display:flex;flex-wrap:wrap;align-items:center;text-align:left;gap:8px;justify-content:space-between;padding:12px;border:1px solid var(--linea);border-radius:12px;background:var(--tarjeta);color:var(--texto)}
  .resumen span {min-width:0}
  .resumen span:first-child {flex:1 1 11rem}
  .resumen span:last-child {color:var(--acento);flex-shrink:0}
  .exif {color:var(--suave);margin-top:-6px}
  .captura {display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding-bottom:12px}
  .tipos {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:4px;border-radius:14px;background:var(--tarjeta)}
  .tipos button {display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px;border-radius:10px;padding:6px;color:var(--suave);background:none;border:none}
  .tipos button[aria-pressed=true] {font-weight:750}
  .opcion {width:fit-content;padding:6px 12px;border:1px solid var(--borde);border-radius:12px;background:transparent;color:var(--acento);font-size:.94rem}
  .diferencias {display:grid;gap:6px}
  .datos-toma {border-bottom:1px solid var(--linea)}
  .datos-toma summary small {font-weight:400;margin-top:6px}
  .realizada {display:flex;align-items:center;gap:10px;min-height:44px}
  .registro label.realizada input {min-height:20px;width:20px;height:20px;margin:0;accent-color:var(--acento)}

  .registro {overflow-wrap:anywhere;line-height:1.4}
  .registro header {display:flex;align-items:center;gap:6px}
  .registro h2 {margin:0;flex:1;font-size:clamp(1.43rem,6.6vw,2rem);line-height:1.12}
  button {min-height:44px;font-weight:650}
  .atras,.estrella {background:none;border:0;padding:4px;color:var(--acento)}
  .atras {font:2.5rem/1 var(--cuerpo);min-width:44px;margin-left:-10px;color:var(--texto)}
  .estrella {color:#ffd58b;font-size:1.55rem;min-width:44px}
  .estrella[aria-pressed=false] {color:var(--suave)}
  .principal {margin:0 16px;min-height:50px;border:none;border-radius:13px;font-size:1.1rem;font-weight:800;background:var(--acento);color:var(--fondo)}
  .principal:disabled {opacity:.65}
  small {display:block;color:var(--suave);font-size:.92rem}
  .grande {display:block;width:100%;height:auto;object-fit:contain;background:var(--tarjeta);border-radius:14px}
  .toma {border-top:1px solid var(--linea)}
  .toma summary {padding:12px 0;color:var(--acento);font-weight:650;cursor:pointer}
  .toma label {display:block}
  [role=alert] {color:var(--rojo)}
  dialog {color:var(--texto);background:var(--fondo);border:1px solid var(--linea);border-radius:18px;padding:0;width:min(100%,33rem);max-width:100%;max-height:94dvh;overscroll-behavior:contain}
  dialog::backdrop {background:#040916c9}
  form.registro {padding-bottom:12px;max-height:93dvh;display:grid;gap:10px;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}
  .contenido {display:grid;grid-template-columns:minmax(0,1fr);grid-auto-rows:max-content;gap:13px;align-content:start;overflow-y:auto;overscroll-behavior:contain;padding:4px 16px;scroll-padding:8px}
  form.registro header {padding:10px 16px 5px}
  form .grande {max-height:28dvh}
  .par {display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,8.6rem),1fr))}
  label {font-size:.95rem;font-weight:650}
  label {min-width:0}
  label :is(input:not([type=file]),textarea,select) {display:block;font:400 1rem/1.35 var(--cuerpo);min-width:0;width:100%;min-height:44px;margin-top:4px;padding:10px 8px;border-radius:10px;color:var(--texto);border:1px solid var(--borde);background:var(--tarjeta);color-scheme:dark}
  label ::placeholder {color:var(--suave);opacity:1}
  @media(max-width:34rem) {
    dialog {max-height:100dvh;height:100dvh;border:0;border-radius:0}
    form.registro {height:100%;max-height:100dvh;padding-bottom:calc(10px + env(safe-area-inset-bottom))}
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
  .acciones-foto > .elegir-foto { color:var(--accion-texto);background:var(--accion-fondo);border-color:var(--accion-borde) }
  .foto-diario:not(.con-foto) .elegir-foto {
    padding: .8rem;
    font-weight:750;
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
