<script>
  import { config } from "../estado/datos.js";
  import { hoy, reintentar } from "../estado/hoy.svelte.js";
  import * as Astro from "../nucleo/astro.js";
  import { hm, pct, unida } from "../nucleo/formato.js";
  import { diaDeCampo } from "../estado/diario.js";
  import { t, locale } from "../idioma/index.js";

  // Sin previsión y sin ninguna guardada que sirva (la primera visita sin red, el servicio caído o colgado): no hay semáforo, pero el
  // sol y la luna se calculan en el dispositivo y no necesitan red. Se enseñan los del día elegido en el lugar elegido, con un botón de reintentar.
  // El motivo del fallo ya lo dice el estado de la cabecera. Sin previsión no se sabe la zona horaria del lugar: las horas son las del dispositivo.
  const lugar = $derived(hoy.sinPrevision && hoy.lugar ? hoy.lugar : null);
  const fecha = $derived(lugar && diaDeCampo());
  const mediodia = $derived(fecha ? new Date(fecha+"T12:00:00") : null);
  const etiqueta = $derived(mediodia?.toLocaleDateString(locale,{day:"numeric",month:"short"}));
  const dia = $derived.by(() => {
    if (!mediodia) return null;
    return Astro.calcularDia(mediodia, lugar.lat, lugar.lon);
  });
  // Los nombres de las fases están en el género de la noche (el que usa el motor de la luna)
  const fases = Object.values(config.generos).find((g) => g.motor === "mejor-hora-nocturna")?.fases || {};
  const hora = (d) => hm(d && d.getTime());
  const hacia = (palabra) => palabra ? t("nocturno.haciaEl", { direccion: unida(palabra) }) : "";
</script>

{#if lugar}
  <section class="sin-prevision" data-testid="sin-prevision">
    {#if dia}
      <p><strong>{t("sinPrevision.titulo")}</strong> {t("sinPrevision.resto")}</p>

      <h2>{t("sinPrevision.sol")} · {etiqueta}</h2>
      <dl class="sale">
        <dt>{t("sinPrevision.amanecer")}</dt>
        <dd>{hora(dia.sol.amanecer)}{#if dia.sol.palabraAmanecer}<small>{hacia(dia.sol.palabraAmanecer)}</small>{/if}</dd>
        <dt>{t("luz.horaDorada")}</dt>
        <dd>{hora(dia.sol.horaDorada)}</dd>
        <dt>{t("luz.puesta")}</dt>
        <dd>{hora(dia.sol.puesta)}{#if dia.sol.palabraPuesta}<small>{hacia(dia.sol.palabraPuesta)}</small>{/if}</dd>
        <dt>{t("sinPrevision.finHoraAzul")}</dt>
        <dd>{hora(dia.sol.finHoraAzul)}</dd>
      </dl>

      <h2>{t("sinPrevision.luna")} · {etiqueta}</h2>
      <p class="fase"><b>{fases[dia.luna.faseId]?.nombre || ""}</b> · {t(dia.luna.creciente ? "nocturno.iluminadaCreciente" : "nocturno.iluminadaMenguante", { pct: pct(dia.luna.fraccion * 100) })}</p>
      <dl class="sale">
        <dt>{t("nocturno.sale")}</dt>
        <dd>{#if dia.luna.sale}{hora(dia.luna.sale)}<small>{hacia(dia.luna.palabraSale)}</small>{:else}—<small>{t("nocturno.noSale")}</small>{/if}</dd>
        <dt>{t("nocturno.sePone")}</dt>
        <dd>{#if dia.luna.seSitua}{hora(dia.luna.seSitua)}<small>{t(dia.luna.seSituaAlDiaSiguiente ? "nocturno.madrugadaHaciaEl" : "nocturno.haciaEl", { direccion: unida(dia.luna.palabraSeSitua) })}</small>{:else}—{/if}</dd>
      </dl>

    {/if}
    <button type="button" data-accion="reintentar" onclick={reintentar} disabled={hoy.consultando}>
      {hoy.consultando ? t("sinConexion.reintentando") : t("sinConexion.reintentar")}
    </button>
  </section>
{/if}
