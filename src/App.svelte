<script lang="ts">
  import { onMount } from 'svelte';
  import OBR from '@owlbear-rodeo/sdk';
  import GPOApp from './components/GPOApp.svelte';
  import SceneClockControls from './components/SceneClockControls.svelte';
  import * as OBRHelper from './services/OBRHelper';
  import { setupSceneClocks } from './modules/scene-clocks';

  const params = new URLSearchParams(window.location.search);
  const isClockControls = params.get('clockControls') === '1';
  const clockTokenId = params.get('tokenId') ?? '';

  onMount(() => {
    if (isClockControls) return;

    if (!OBR.isAvailable) return;

    OBRHelper.init();
    setupSceneClocks();

    let openingFullScreen = false;
    const unsubscribe = OBR.action.onOpenChange(async (isOpen) => {
      if (!isOpen || openingFullScreen) return;
      openingFullScreen = true;
      try {
        await OBR.modal.open({
          id: 'heunithen.dummy-gpo/full-screen',
          url: window.location.href,
          fullScreen: true,
        });
        await OBR.action.close();
      } catch (error) {
        console.error('No se pudo abrir Gaia Prison en pantalla completa:', error);
      } finally {
        openingFullScreen = false;
      }
    });

    return () => unsubscribe();
  });
</script>

{#if isClockControls && clockTokenId}
  <SceneClockControls tokenId={clockTokenId} />
{:else}
  <GPOApp />
{/if}

<style lang="scss">
  :global(html), :global(body), :global(#app) {
    min-height: 100%;
    margin: 0;
  }
</style>
