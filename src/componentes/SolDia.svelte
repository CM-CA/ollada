<script>
 import {locale} from '../idioma/index.js';
 import {txt} from '../nucleo/salida.js';
 import {hm} from '../nucleo/formato.js';
 let {sol,dia=$bindable(),tarde=$bindable()}=$props();
 const dias=Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+i);return d});
</script>
<select aria-label={txt('Día de la foto','Shoot date')} bind:value={dia}>
 {#each dias as d,i}<option value={i}>{i===0?txt('Hoy · ','Today · '):i===1?txt('Mañana · ','Tomorrow · '):''}{d.toLocaleDateString(locale,{weekday:'long',day:'numeric',month:'short'})}</option>{/each}
</select>
<div class="momentos">
 {#each [false,true] as pm}
 <button aria-pressed={tarde===pm} onclick={()=>tarde=pm}>
 <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 24h28M5 28h22M8 24a8 8 0 0 1 16 0M3 15l3 2m20 0 3-2"/><path d={pm?'M16 3v9m-4-4 4 4 4-4':'M16 12V3m-4 4 4-4 4 4'}/></svg>
 <span>{pm?txt('Atardecer','Sunset'):txt('Amanecer','Sunrise')}<b>{hm(+(pm?sol.puesta:sol.amanecer)||null)}</b></span>
 </button>
 {/each}
</div>
<small>{txt('Horas del dispositivo','Device time')}</small>
<style>
 select{width:100%;margin-top:12px}
 .momentos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0 4px;container-type:inline-size}
 button{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 3px;background:var(--tarjeta);border:1px solid #9487b855;font-size:.88rem}
 button[aria-pressed=true]{background:#302451;color:white;border-color:#302451}
 svg{color:#df742e}button[aria-pressed=true] svg{color:#ffbf69}
 b{display:block;font-size:1.45rem;font-variant-numeric:tabular-nums}
 small{color:var(--suave)}
 @container(max-width:280px){button{flex-direction:column;gap:3px}svg{width:24px;height:24px}}
</style>
