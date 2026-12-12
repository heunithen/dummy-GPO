<script lang="ts">
  import { onMount } from 'svelte';
  import OBR from '@owlbear-rodeo/sdk';
  import { readClock, updateClock, removeClock, type ClockData, CLOCK_POPOVER_ID } from '../modules/scene-clocks';

  export let tokenId: string;

  let clock: ClockData | null = null;
  let isGM = false;
  let loading = true;
  let errorMessage = '';

  async function refresh() {
    if (!tokenId) return;
    try {
      const [token] = await OBR.scene.items.getItems([tokenId]);
      if (!token) {
        errorMessage = 'No se encontró el token asociado.';
        clock = null;
        return;
      }
      clock = readClock(token) ?? null;
      if (!clock) errorMessage = 'Este token ya no tiene un reloj activo.';
      else errorMessage = '';
    } catch (error) {
      console.error('No se pudo actualizar el reloj:', error);
    } finally {
      loading = false;
    }
  }

  async function change(action: (current: ClockData) => ClockData) {
    if (!clock || !isGM) return;
    await updateClock(tokenId, action);
    await refresh();
  }

  async function close() {
    await OBR.popover.close(CLOCK_POPOVER_ID);
  }

  async function deleteClock() {
    if (!isGM || !window.confirm('¿Eliminar el reloj de conflicto de este token?')) return;
    await removeClock(tokenId);
    await close();
  }

  onMount(() => {
    let unsubscribe = () => {};
    OBR.onReady(async () => {
      isGM = (await OBR.player.getRole()) === 'GM';
      await refresh();
      unsubscribe = OBR.scene.items.onChange(() => { void refresh(); });
    });
    return () => unsubscribe();
  });
</script>

<svelte:head>
  <title>Controles del reloj MIMPROV</title>
</svelte:head>

<main class="clock-panel">
  <header>
    <div>
      <span class="eyebrow">MIMPROV</span>
      <h1>Reloj de conflicto</h1>
    </div>
    <button class="close" aria-label="Cerrar controles" on:click={close}>×</button>
  </header>

  {#if loading}
    <p class="message">Cargando reloj…</p>
  {:else if !isGM}
    <p class="message">Solo el narrador puede modificar este reloj.</p>
  {:else if errorMessage}
    <p class="message">{errorMessage}</p>
  {:else if clock}
    <section class="control-row">
      <div class="control-copy">
        <strong>Progreso</strong>
        <span>{clock.filled} de {clock.segments} segmentos</span>
      </div>
      <div class="stepper">
        <button aria-label="Retroceder un segmento" disabled={clock.filled <= 0} on:click={() => change(c => ({ ...c, filled: c.filled - 1 }))}>−</button>
        <button aria-label="Avanzar un segmento" disabled={clock.filled >= clock.segments} on:click={() => change(c => ({ ...c, filled: c.filled + 1 }))}>+</button>
      </div>
    </section>

    <section class="control-row">
      <div class="control-copy">
        <strong>Tamaño del reloj</strong>
        <span>{clock.segments} segmentos</span>
      </div>
      <div class="stepper">
        <button aria-label="Reducir dos segmentos" disabled={clock.segments <= 2} on:click={() => change(c => ({ ...c, segments: c.segments - 2, filled: Math.min(c.filled, c.segments - 2) }))}>−</button>
        <button aria-label="Aumentar dos segmentos" disabled={clock.segments >= 24} on:click={() => change(c => ({ ...c, segments: c.segments + 2 }))}>+</button>
      </div>
    </section>

    <section class="control-row">
      <div class="control-copy">
        <strong>Riesgo</strong>
        <span>Nivel {clock.risk} · máximo 3</span>
      </div>
      <div class="stepper">
        <button aria-label="Reducir riesgo" disabled={clock.risk <= 1} on:click={() => change(c => ({ ...c, risk: c.risk - 1 }))}>−</button>
        <button aria-label="Aumentar riesgo" disabled={clock.risk >= 3} on:click={() => change(c => ({ ...c, risk: c.risk + 1 }))}>+</button>
      </div>
    </section>

    <div class="segments" aria-label="Progreso del reloj">
      {#each Array.from({ length: clock.segments }) as _, index}
        <span class:filled={index < clock.filled}></span>
      {/each}
    </div>

    <footer>
      <button class="delete" on:click={deleteClock}>Eliminar reloj</button>
      <button class="done" on:click={close}>Listo</button>
    </footer>
  {/if}
</main>

<style>
  :global(html), :global(body), :global(#app) { margin: 0; min-width: 0; min-height: 0; background: transparent; }
  :global(body) { overflow: hidden; }
  .clock-panel {
    box-sizing: border-box;
    width: 100%;
    padding: 16px;
    color: #f5f1e8;
    background: #211e29;
    border: 1px solid #6e5a43;
    border-radius: 12px;
    font-family: "Jost", sans-serif;
    box-shadow: 0 8px 24px #0008;
  }
  header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  .eyebrow { color: #d5ad69; font-size: 10px; font-weight: 800; letter-spacing: .16em; }
  h1 { margin: 1px 0 0; font-size: 18px; line-height: 1.15; }
  button { font: inherit; cursor: pointer; }
  .close { width: 28px; height: 28px; border: 0; border-radius: 7px; color: #ddd4c7; background: #37313f; font-size: 21px; line-height: 1; }
  .control-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid #ffffff18; }
  .control-copy { display: flex; flex-direction: column; gap: 1px; }
  .control-copy strong { font-size: 14px; font-weight: 700; }
  .control-copy span { color: #b9b0c0; font-size: 11px; }
  .stepper { display: flex; gap: 6px; }
  .stepper button { width: 34px; height: 32px; border: 1px solid #756044; border-radius: 7px; color: #f3d59f; background: #39303a; font-size: 20px; font-weight: 700; }
  button:disabled { opacity: .35; cursor: default; }
  .segments { display: flex; gap: 4px; margin: 11px 0 13px; }
  .segments span { flex: 1; height: 6px; min-width: 3px; border-radius: 5px; background: #5b5360; }
  .segments span.filled { background: #d4a65e; box-shadow: 0 0 7px #d4a65e66; }
  footer { display: flex; justify-content: space-between; gap: 8px; border-top: 1px solid #ffffff18; padding-top: 11px; }
  footer button { padding: 6px 10px; border-radius: 7px; font-size: 12px; font-weight: 700; }
  .delete { color: #e6a4a0; border: 1px solid #874d50; background: #432b32; }
  .done { margin-left: auto; color: #211e29; border: 1px solid #e0bd82; background: #d7b477; }
  .message { margin: 12px 0 4px; color: #d5cbdc; font-size: 13px; }
</style>
