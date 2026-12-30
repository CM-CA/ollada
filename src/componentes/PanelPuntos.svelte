<script>
  import { hoy, resultadoDe, hmLugar } from "../estado/hoy.svelte.js";
  import { diaDe, fechaLugar } from "../nucleo/dias.js";
  import { pct, decimal, unida } from "../nucleo/formato.js";
  import { unidadesJuntas } from "../nucleo/unidades.js";
  import { resumenSalida } from "../nucleo/comparacion.js";
  import { franja } from "../nucleo/franja.js";
  import { t } from "../idioma/index.js";
  import Condiciones from "./Condiciones.svelte";
  import Veredicto from "./Veredicto.svelte";
  import Avisos from "./Avisos.svelte";
  import Receta from "./Receta.svelte";
  import DatosPrevision from "./DatosPrevision.svelte";
  import LuzDeHoy from "./LuzDeHoy.svelte";
  import Barra from "./Barra.svelte";
  import Plantilla from "./Plantilla.svelte";

  // Género de «puntos en una ventana de horas» (atardecer): nota por factores y capas de nubes
  let { g, item, accionSalida } = $props();

  const r = $derived(resultadoDe(g, item));
  const sol = $derived(diaDe(item.fecha, hoy.lat, hoy.lon, hoy.prev).sol);
  const alAmanecer = $derived(g.evento === "amanecer");
  const az = $derived(alAmanecer ? sol.azAmanecer : sol.azPuesta);
  const palabra = $derived(alAmanecer ? sol.palabraAmanecer : sol.palabraPuesta);
  // La franja del alba recorre en orden inverso los tonos del atardecer.
  const principio = $derived(alAmanecer ? sol.inicioAzul : sol.horaDorada);
  const fin = $derived(alAmanecer ? sol.finDorada : sol.finHoraAzul);
  const luz = $derived(franja({
    dorada: principio?.getTime(), puesta: item.evento, azul: fin?.getTime(),
    ahora: hoy.ahora, esHoy: item.fecha === fechaLugar(hoy.ahora, hoy.prev)
  }));
  // El valor de un factor: la lluvia, en mm/h y con el número y su unidad juntos («0,0 mm/h»); lo demás, en %
  const valorDe = (f) => (f.nivel ? unidadesJuntas(decimal(f.valor, 1) + " " + t("tabla.mmh")) : pct(f.valor));
</script>

{#if !r}
  <p>{t("puntos.sinPrevision")}</p>
{:else}
  {#if !luz}<p class="subtitulo"><Plantilla texto={g.textoEvento} valores={{ hora: hmLugar(item.evento), dorada: hmLugar(sol.horaDorada), finAzul: hmLugar(sol.finHoraAzul) }} negrita={["hora"]} /></p>{/if}
  <Veredicto nivel={r.nivel} titulo={r.titulo} nota={t("puntos.nota", { total: r.total })} puntos={r.total} texto={resumenSalida(r)} />
  <Avisos lista={r.avisos} />
  {#if luz}<LuzDeHoy {item} {principio} {fin} {alAmanecer} {luz} />{/if}
  {@render accionSalida()}
  <Condiciones {r} hora={item.evento} inicio={principio?.getTime() ?? item.evento} />
  <div class="brujula direccion-sol">
    <p><Plantilla texto={g.textoBrujula} valores={{ direccion: unida(palabra), grados: Math.round(az) }} negrita={["direccion"]} /></p>
  </div>
  <Receta {g} nivel={r.nivel} />

  <DatosPrevision>
  <div class="tabla-desplazable"><table>
    <thead><tr><th>{t("puntos.factor")}</th><th>{t("puntos.queSignifica")}</th><th class="num">{t("puntos.puntos")}</th></tr></thead>
    <tbody>
      {#each r.factores as f}
        <tr><td>{f.etiqueta} ({valorDe(f)})</td><td>{f.frase}</td><td class="num">{f.puntos} / {f.max}</td></tr>
      {/each}
    </tbody>
  </table></div>

  <h2>{t("puntos.capasNubes")}</h2>
  <div class="capas">
    <Barra etiqueta={t("tabla.bajas")} valor={r.capas.bajas} color="var(--barra-baja)" />
    <Barra etiqueta={t("tabla.medias")} valor={r.capas.medias} color="var(--barra-media)" />
    <Barra etiqueta={t("tabla.altas")} valor={r.capas.altas} color="var(--barra-alta)" />
  </div>

  <h2>{t("puntos.horasAnalizadas")}</h2>
  <table class="horas">
    <thead><tr><th>{t("tabla.hora")}</th><th class="num">{t("tabla.bajas")}</th><th class="num">{t("tabla.medias")}</th><th class="num">{t("tabla.altas")}</th><th class="num">{t("tabla.mmh")}</th><th class="num">{t("tabla.prob")}</th><th class="num">{t("tabla.visib")}</th></tr></thead>
    <tbody>
      {#each r.horas as x}
        <tr>
          <td>{hmLugar(x.t)}</td>
          <td class="num" data-label={t("tabla.bajas")}>{pct(x.bajas)}</td>
          <td class="num" data-label={t("tabla.medias")}>{pct(x.medias)}</td>
          <td class="num" data-label={t("tabla.altas")}>{pct(x.altas)}</td>
          <td class="num" data-label={t("tabla.mmh")}>{decimal(x.lluvia, 1)}</td>
          <td class="num" data-label={t("tabla.prob")}>{pct(x.prob)}</td>
          <td class="num" data-label={t("tabla.visib")}>{decimal(x.vis, 0)}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  </DatosPrevision>
{/if}
