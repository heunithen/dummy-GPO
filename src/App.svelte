<script lang="ts">
  import { onMount } from 'svelte';
  import OBR from '@owlbear-rodeo/sdk';
  import Themer from './components/Themer.svelte';
  import Mimprov from './components/Mimprov.svelte';
  import SceneClockControls from './components/SceneClockControls.svelte';
  import * as OBRHelper from './services/OBRHelper';
  import { setupSceneClocks } from './modules/scene-clocks';

  const params = new URLSearchParams(window.location.search);
  const isClockControls = params.get('clockControls') === '1';
  const clockTokenId = params.get('tokenId') ?? '';

  onMount(() => {
    if (isClockControls) return;

    const handlePointerOver = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (window.getComputedStyle(target).cursor === 'pointer') target.classList.add('mimprov-clickable-hover');
    };

    const handlePointerOut = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement) target.classList.remove('mimprov-clickable-hover');
    };

    document.addEventListener('pointerover', handlePointerOver);
    document.addEventListener('pointerout', handlePointerOut);

    if (!OBR.isAvailable) {
      return () => {
        document.removeEventListener('pointerover', handlePointerOver);
        document.removeEventListener('pointerout', handlePointerOut);
      };
    }

    OBRHelper.init();
    setupSceneClocks();

    let openingFullScreen = false;
    const unsubscribe = OBR.action.onOpenChange(async (isOpen) => {
      if (!isOpen || openingFullScreen) return;
      openingFullScreen = true;
      try {
        await OBR.modal.open({
          id: 'heunithen.dummysheet-mimprov/full-screen',
          url: window.location.href,
          fullScreen: true,
        });
        await OBR.action.close();
      } catch (error) {
        console.error('No se pudo abrir MIMPROV en pantalla completa:', error);
      } finally {
        openingFullScreen = false;
      }
    });

    return () => {
      unsubscribe();
      document.removeEventListener('pointerover', handlePointerOver);
      document.removeEventListener('pointerout', handlePointerOut);
    };
  });
</script>

{#if isClockControls && clockTokenId}
  <SceneClockControls tokenId={clockTokenId} />
{:else}
  <Themer>
    <Mimprov />
  </Themer>
{/if}

<style lang="scss">
  :global(html), :global(body), :global(#app) {
    min-height: 100%;
    margin: 0;
  }
</style>
