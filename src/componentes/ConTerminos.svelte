<script>
  import { config } from "../estado/datos.js";
  import { partes } from "../nucleo/recetas.js";

  // Texto con términos del glosario tocables. Al tocar uno se abre su definición justo debajo, dentro
  // del mismo párrafo o elemento de lista; tocarlo otra vez la cierra, y tocar otro cambia de definición.
  // Para el lector de pantalla, cada término dice si está abierto y qué controla, y la definición va en una
  // zona que se anuncia sola: al abrirla se lee, sin tener que ir a buscarla.
  let { texto } = $props();
  const uid = $props.id();
  const zona = uid + "-def";

  let abierto = $state(null);
  const definicion = $derived(abierto && config.glosario[abierto]);

  const alternar = (id) => { abierto = abierto === id ? null : id; };
</script>

{#each partes(texto) as p}{#if p.id}<button type="button" class="termino" data-t={p.id} aria-expanded={abierto === p.id} aria-controls={zona} onclick={() => alternar(p.id)}>{p.etiqueta}</button>{:else}{p.texto}{/if}{/each}<span id={zona} aria-live="polite">{#if definicion}<span class="def" data-id={abierto} role="note"><strong>{definicion.termino}.</strong> {definicion.texto}</span>{/if}</span>
