<script>
  import { idioma } from "../idioma/index.js";
  import { guardarEleccion } from "../nucleo/idioma.js";

  // El rótulo va en los dos idiomas a propósito, para que quien no lea el que le sale lo encuentre igual; cada idioma va escrito en su idioma.
  // Solo hay dos botones y se marca el idioma que se ve (el elegido o, si nunca se ha elegido, el del teléfono).
  const OPCIONES = [
    { valor: "es", nombre: "Español" },
    { valor: "en", nombre: "English" }
  ];
  let sinGuardar = $state(false);

  // La app decide su idioma una sola vez al cargar: guardar la elección y recargar es lo que lo cambia de verdad
  function elegir(valor) {
    if (valor === idioma) return;
    if (guardarEleccion(valor)) location.reload();
    else sinGuardar = true;
  }
</script>

<section class="selector-idioma" lang={idioma}>
  <h2>Idioma / Language</h2>
  <div class="idiomas">
    {#each OPCIONES as o (o.valor)}
      <button type="button" data-idioma={o.valor} lang={o.valor} aria-pressed={o.valor === idioma} onclick={() => elegir(o.valor)}>{o.nombre}</button>
    {/each}
  </div>
  {#if sinGuardar}
    <p class="suave" role="status">Este navegador no deja guardar la elección. / This browser can't save your choice.</p>
  {/if}
</section>
