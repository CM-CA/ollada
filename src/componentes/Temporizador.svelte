<script>
  import {cuenta} from "../nucleo/optica.js";
  import {txt} from "../nucleo/salida.js";
  let {duracion, contando=$bindable(false)}=$props();
  let fin=$state(0), ahora=$state(0), total=$state(0);
  const falta=$derived(Math.max(0,(fin-ahora)/1000));
  const activo=$derived(falta>0);
  function iniciar(){
    ahora=Date.now();
    total=duracion;
    fin=ahora+total*1000;
  }
  $effect(()=>{
    contando=activo;
    if(!activo)return;
    const reloj=setInterval(()=>ahora=Date.now(),200);
    return ()=>clearInterval(reloj);
  });
</script>
{#if duracion>=1 || fin}
  <div class="temporizador">
    {#if fin}
      <p role="status">{activo?txt('Exposición en curso','Exposure in progress'):txt('Tiempo cumplido','Time is up')}</p>
      <b role="timer">{cuenta(falta)}</b>
      <progress aria-label={txt('Tiempo transcurrido','Elapsed time')} max={total} value={total-falta}></progress>
    {/if}
    {#if activo}
      <button onclick={()=>fin=0}>{txt('Cancelar temporizador','Cancel timer')}</button>
    {:else if duracion>=1}
      <button class="accion" onclick={iniciar}>{txt('Iniciar temporizador','Start timer')}</button>
    {/if}
    <small>{txt('Mantén esta pantalla abierta. El temporizador no controla el obturador.','Keep this screen open. The timer does not control the shutter.')}</small>
  </div>
{/if}
<style>
  .temporizador{text-align:center;margin-top:1rem}
  b{font:700 2.2rem var(--cuerpo);font-variant-numeric:tabular-nums}
  progress,button{display:block;width:100%;margin:.6rem 0;accent-color:var(--acento)}
  small{display:block;color:var(--suave);line-height:1.35}
</style>
