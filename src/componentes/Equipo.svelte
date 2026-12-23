<script>
  import {config} from '../estado/datos.js';
  import {hoy,abrirAsistente} from '../estado/hoy.svelte.js';
  import {repintar} from '../estado/hoy/estado.svelte.js';
  import * as Perfil from '../nucleo/perfil.js';
  import {txt, equipo, leer, guardar, sensores} from '../nucleo/salida.js';
  import {t} from '../idioma/index.js';
  let p=$state($state.snapshot(hoy.perfil));
  let d=$state(equipo(hoy.perfil));
  let aviso=$state('');
  const q=id=>config.perfil.preguntas.find(x=>x.id===id);
  function actualizar(id,v){
    p=Perfil.responder(config.perfil,p,id,v);
    if(id==='marca'||id==='equipo') d=equipo(p);
    guardarTodo();
  }
  function guardarTodo(){
    hoy.asistente=null;
    hoy.perfil=$state.snapshot(p);
    if(hoy.listas) repintar();
    const ok=Perfil.guardar(hoy.perfil) && guardar('detalle',{...leer('detalle',{}),[p.marca]:d});
    aviso=ok?txt('Guardado en este dispositivo','Saved on this device'):txt('Solo para esta sesión','Session only');
  }
</script>
<div class="gear">
  <div class="pills">
    {#each q('equipo').opciones as o}
      <button aria-pressed={p.equipo===o.id} onclick={()=>actualizar('equipo',o.id)}>{o.texto}</button>
    {/each}
  </div>
  {#if p.equipo==='camara'}
    <div class="box">
      <svg viewBox="0 0 300 145" width="100%" height="135" aria-hidden="true">
        <defs>
          <linearGradient id="bodyCam" x2="0" y2="1"><stop stop-color="#4b5066"/><stop offset="1" stop-color="#121527"/></linearGradient>
          <radialGradient id="lensCam"><stop stop-color="#0b1120"/><stop offset=".52" stop-color="#192936"/><stop offset=".8" stop-color="#694b8a"/><stop offset="1" stop-color="#151724"/></radialGradient>
        </defs>
        <ellipse cx="149" cy="134" rx="109" ry="7" fill="#9485bc" opacity=".25"/>
        <rect x="61" y="24" width="40" height="15" rx="6" fill="#191c2e"/>
        <path d="M56 34H110L124 12H180L193 34H239Q252 34 252 47V115Q252 129 238 129H58Q45 129 45 116V47Q45 34 56 34" fill="url(#bodyCam)"/>
        <rect x="46" y="43" width="43" height="85" rx="13" fill="#282b3c"/>
        <rect x="137" y="19" width="30" height="7" rx="3" fill="#d2cddd"/>
        <circle cx="153" cy="84" r="52" stroke="#616376" stroke-width="2" fill="#16182a"/>
        <circle cx="153" cy="84" r="42" stroke="#424456" stroke-width="7" fill="#080a14"/>
        <circle cx="153" cy="84" r="31" fill="url(#lensCam)"/>
        <circle cx="143" cy="73" r="8" fill="#dbedfa" opacity=".45"/><circle cx="228" cy="52" r="4" fill="#ffb452"/>
      </svg>
      <div class="cols">
        <label>{txt('Marca','Brand')}<select value={p.marca} onchange={e=>actualizar('marca',e.currentTarget.value)}>
          {#each q('marca').opciones as o}<option value={o.id}>{o.texto}</option>{/each}
        </select></label>
        <label>{txt('Modelo opcional','Optional model')}<input maxlength="44" placeholder={p.marca==='nikon'?'D3500':p.marca==='canon'?'EOS 600D':'…'} bind:value={d.modelo} oninput={e=>{d.modelo=e.currentTarget.value;guardarTodo()}} /></label>
      </div>
      <label>Sensor<select bind:value={d.sensor} onchange={e=>{d.sensor=+e.currentTarget.value;guardarTodo()}}>{#each sensores as s,i}<option value={i}>{s}</option>{/each}</select></label>
    </div>
    <div class="box">
      <h2>{txt('Objetivos','Lenses')}</h2>
      {#each q('objetivos').opciones as o}
        {@const marcado=p.objetivos.includes(o.id)}
        <label class="check"><input type="checkbox" checked={marcado} onchange={()=>actualizar('objetivos',marcado?p.objetivos.filter(x=>x!==o.id):[...p.objetivos,o.id])} />
          {o.id==='kit'?txt('Objetivo de kit','Kit lens'):o.id==='tele'?txt('Teleobjetivo','Telephoto'):o.texto}
          {#if marcado && ['kit','tele'].includes(o.id)}<small>{d[o.id]} mm</small>{/if}
        </label>
      {/each}
      <details><summary>{txt('Ajustar distancias focales','Set focal lengths')}</summary>
        {#each ['kit','tele'] as k}
          <label>{k==='kit'?'Kit':'Tele'} · mm<input maxlength="15" value={d[k]} onchange={e=>{const v=e.currentTarget.value.trim(); if(/^\d{1,4}(-\d{1,4})?$/.test(v)&&v.split('-').every(x=>+x>0)&&+v.split('-')[0]<=+v.split('-').at(-1)){d[k]=v;guardarTodo()}else e.currentTarget.value=d[k]}} /></label>
        {/each}
      </details>
    </div>
  {/if}
  <div class="box">
    <h2>{txt('Accesorios','Accessories')}</h2>
    <label>{q('tripode').titulo}<select value={p.tripode} onchange={e=>actualizar('tripode',e.currentTarget.value)}>{#each q('tripode').opciones as o}<option value={o.id}>{o.texto}</option>{/each}</select></label>
    {#each [txt('Filtro ND','ND filter'),txt('Polarizador','Polarizer'),'Flash',txt('Disparador remoto','Remote shutter')] as a,i}
      <label class="check"><input type="checkbox" checked={d.accesorios.includes(i)} onchange={()=>{d.accesorios=d.accesorios.includes(i)?d.accesorios.filter(x=>x!==i):[...d.accesorios,i];guardarTodo()}}/>{a}</label>
    {/each}
    <label>{q('nivel').titulo}<select value={p.nivel} onchange={e=>actualizar('nivel',e.currentTarget.value)}>{#each q('nivel').opciones as o}<option value={o.id}>{o.texto}</option>{/each}</select></label>
  </div>
  <p role="status">{aviso}</p>
  <button class="accion" onclick={()=>abrirAsistente(false)}>{t("equipo.editar")} · {txt('Paso a paso','Step by step')}</button>
</div>
