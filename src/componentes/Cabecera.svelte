<script>
  import { escenaDeCampo } from "../estado/diario.js";
  import { config } from "../estado/datos.js";
  import solFoto from "../portadas/sol.webp";
  import nocheFoto from "../portadas/noche.webp";
  import amanecerFoto from "../portadas/faro.webp";
  import { hoy, generoActual, itemActual, resultadoActual, lunaActual } from "../estado/hoy.svelte.js";
  import { elegirCielo, indiceFaseLuna } from "../nucleo/cielo.js";
  import { horaLugar } from "../nucleo/dias.js";
  import { LUNAS } from "../imagenes/cielos.js";
  import {txt} from "../nucleo/salida.js";
  import { t } from "../idioma/index.js";
  import Lugar from "./Lugar.svelte";

  // El cielo depende de la pestaña y del semáforo del día elegido. Mientras no hay elección se decide por la hora (la del lugar, o la del
  // dispositivo si aún no se sabe).
  // Los cielos de noche llevan la luna de la noche elegida, con su fase real (si esa noche no tiene datos, no hay luna).
  const genero = $derived(hoy.sinPrevision ? config.generos[escenaDeCampo()] : generoActual());
  const cielo = $derived(elegirCielo({
    motor: genero?.motor ?? null,
    evento: genero?.evento ?? null,
    nivel: resultadoActual()?.nivel ?? null,
    hora: horaLugar(hoy.ahora || Date.now(), hoy.prev) // la hora del lugar; sin previsión, la del dispositivo
  }));
  const item = $derived(itemActual());
  const luna = $derived(cielo.startsWith("noche") && item && generoActual()?.motor === "mejor-hora-nocturna" ? LUNAS[indiceFaseLuna(lunaActual().fase)] : null);
  const sur = $derived(hoy.lat < 0);

  const portada = $derived(cielo.startsWith("amanecer") ? amanecerFoto :
    cielo.startsWith("noche") ? nocheFoto : solFoto);
  const ria = $derived(cielo.startsWith("tarde") && Math.abs(hoy.lat-42.23)<0.3 && Math.abs(hoy.lon+8.72)<0.4);
</script>

<header class="cabecera" data-cielo={cielo}>
  <div class="panorama" class:ria>
    {#if !ria}
      {#key portada}
        <img class="cielo" src={portada} alt="" fetchpriority="high">
      {/key}
    {/if}
    {#if luna}<span class="astro" class:llena={luna===LUNAS[8]}><img class="luna-cielo" class:sur src={luna} alt="" width="64" height="64"></span>{/if}
  </div>
  <div class="fila">
    <div class="rotulo">
      <h1 tabindex="-1">{t("nav.hoy")}</h1>
      <p id="estado" class:solo-lector={!!hoy.prev && !hoy.consultando} aria-hidden={!!hoy.prev && !hoy.consultando} role="status" aria-live="polite">{hoy.estado}</p>
    </div>
    <Lugar />
  </div>
</header>
