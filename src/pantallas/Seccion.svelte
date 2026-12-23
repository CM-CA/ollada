<script>
  import { onMount } from "svelte";
  import { hoy, resumenEquipo, abrirAsistente } from "../estado/hoy.svelte.js";
  import { ponerTitulo } from "../estado/titulo.js";
  import { config } from "../estado/datos.js";
  import { cargar } from "../nucleo/perfil.js";
  import * as Lugar from "../nucleo/lugar.js";
  import { calcularDia } from "../nucleo/astro.js";
  import { hm } from "../nucleo/formato.js";
  import { t, locale } from "../idioma/index.js";
  import Asistente from "../componentes/Asistente.svelte";

  let { nombre } = $props();
  const titulo = $derived(nombre === "mapa" ? t("nav.mapa") : nombre === "equipo" ? t("equipo.titulo") : t("nav.herramientas"));
  let encabezado;
  let divisor = $state(125);
  let pasos = $state(10);
  const lugar = $derived(nombre === "mapa" ? hoy.lugar ?? Lugar.cargar() : null);
  const sol = $derived.by(() => {
    if (!lugar) return null;
    const dia = new Date();
    dia.setHours(12, 0, 0, 0);
    return calcularDia(dia, lugar.lat, lugar.lon).sol;
  });

  onMount(() => {
    ponerTitulo(titulo);
    window.scrollTo(0, 0);
    encabezado.focus({ preventScroll: true });
    if (nombre === "equipo" && !hoy.perfil) hoy.perfil = cargar(config.perfil);
  });
</script>

<div class="pagina">
  <h1 tabindex="-1" bind:this={encabezado}>{titulo}</h1>
  {#if nombre === "equipo"}
    {#if hoy.perfil}
      {#if hoy.asistente}
        <Asistente />
      {:else}
        <section>
          <p>{resumenEquipo()}</p>
          <button onclick={() => abrirAsistente(false)}>{t("equipo.editar")}</button>
        </section>
      {/if}
    {/if}
  {:else if nombre === "mapa"}
    <section>
      {#if lugar && sol}
        <h2>{lugar.nombre || Lugar.coordenadas(lugar.lat, lugar.lon)}</h2>
        <p>{t("mapa.hora")}</p>
        <dl>
          {#each [[t("sinPrevision.amanecer"), sol.amanecer, sol.azAmanecer], [t("luz.puesta"), sol.puesta, sol.azPuesta]] as [nombreEvento, fecha, az]}
            <dt>{nombreEvento}</dt>
            <dd>{hm(fecha?.getTime())} {#if Number.isFinite(az)} · {Math.round(az) % 360}°{/if}</dd>
          {/each}
        </dl>
        <a target="_blank" rel="noopener noreferrer" href={"https://www.openstreetmap.org/?mlat=" + lugar.lat + "&mlon=" + lugar.lon + "#map=14/" + lugar.lat + "/" + lugar.lon}>{t("mapa.abrir")} ↗</a>
      {:else}
        <a href="#/hoy">{t("mapa.elegir")}</a>
      {/if}
    </section>
  {:else}
    <section>
      <h2>{t("nd.titulo")}</h2>
      <label>{t("nd.base")}
        <select bind:value={divisor}>
          {#each [4000,2000,1000,500,250,125,60,30,15,8,4,2,1] as d}
            <option value={d}>{d === 1 ? "1" : "1/" + d} s</option>
          {/each}
        </select>
      </label>
      <label>{t("nd.pasos")} · {pasos}
        <input type="range" min="0" max="16" step="1" bind:value={pasos} />
      </label>
      <output>{t("nd.resultado")}<strong>{(2 ** pasos / divisor).toLocaleString(locale, { maximumSignificantDigits: 4 })} s</strong></output>
    </section>
  {/if}
</div>

<style>
  section { background:var(--tarjeta); border:1px solid var(--borde); border-radius:20px; padding:1.2rem; margin-top:1rem; overflow-wrap:anywhere }
  h2 { margin-top:0 }
  dl { display:grid; grid-template-columns:1fr auto; gap:1rem }
  dd { margin:0; font-weight:700 }
  label, strong { display:block; margin-top:1rem }
  select, input { display:block; width:100%; min-height:44px; margin:.4rem 0; font:inherit; accent-color:var(--violeta) }
  button, a, output { display:block; text-align:center; font:inherit; font-weight:700; color:var(--texto); background:var(--gris-fondo); border:1px solid var(--borde); padding:1rem; border-radius:14px; cursor:pointer }
  output { cursor:auto }
  strong { font:2rem var(--display) }
</style>
