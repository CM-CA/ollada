<script>
  import { config } from "../estado/datos.js";
  import { partesConPegado } from "../nucleo/recetas.js";

  // Texto con términos del glosario tocables. Al tocar uno se abre su definición justo debajo, dentro
  // del mismo párrafo o elemento de lista; tocarlo otra vez la cierra, y tocar otro cambia de definición.
  // Para el lector de pantalla, cada término dice si está abierto y qué controla, y la definición va en una
  // zona que se anuncia sola: al abrirla se lee, sin tener que ir a buscarla.
  // Lo que va pegado al término (el punto, la coma, un paréntesis…) va con él en una caja (.termino-junto) que pasa
  // entera a la línea siguiente: al lado de un botón, el navegador puede partir la línea aunque haya un signo, que se quedaba solo.
  let { texto } = $props();
  const uid = $props.id();
  const zona = uid + "-def";

  let abierto = $state(null);
  const definicion = $derived(abierto && config.glosario[abierto]);

  const alternar = (id) => { abierto = abierto === id ? null : id; };
</script>

{#snippet termino(p)}<button type="button" class="termino" data-t={p.id} aria-expanded={abierto === p.id} aria-controls={zona} onclick={() => alternar(p.id)}>{p.etiqueta}</button>{/snippet}
{#each partesConPegado(texto) as p}{#if p.id && (p.antes || p.despues)}<span class="termino-junto">{p.antes}{@render termino(p)}{p.despues}</span>{:else if p.id}{@render termino(p)}{:else}{p.texto}{/if}{/each}<span id={zona} aria-live="polite">{#if definicion}<span class="def" data-id={abierto} role="note"><strong>{definicion.termino}.</strong> {definicion.texto}</span>{/if}</span>
