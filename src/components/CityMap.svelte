<script lang="ts">
  import { onMount } from 'svelte';
  import OBR from '@owlbear-rodeo/sdk';
  import cityMapImage from '../../CIUDAD DE ANTIGUA.WEBP';

  const CITY_MAP_KEY = 'com.heunithen.dummysheet-mimprov/city-map';
  type CityPin = { id: string; x: number; y: number; color: string; label: string; size: number };

  export let isGM = false;

  let mapFrame: HTMLDivElement;
  let mapImage: HTMLImageElement;
  let stageWidth = 0;
  let stageHeight = 0;
  let stageLeft = 0;
  let stageTop = 0;
  let zoomLevel = 1;
  let offsetX = 0;
  let offsetY = 0;
  let dragging = false;
  let lastPointer = { x: 0, y: 0 };
  let addingPin = false;
  let newPinColor = '#d52b2b';
  let pins: CityPin[] = [];
  let shared = false;
  let selectedPinId: string | null = null;
  let draggingPinId: string | null = null;
  let saving = false;
  let imageLoadError = false;

  $: imageTransform = `translate(${offsetX}px, ${offsetY}px) scale(${zoomLevel})`;
  $: stageStyle = `width:${stageWidth}px;height:${stageHeight}px;left:${stageLeft}px;top:${stageTop}px;transform:${imageTransform};`;
  $: selectedPin = pins.find(pin => pin.id === selectedPinId) || null;

  function updateImageBounds() {
    if (!mapFrame || !mapImage?.naturalWidth || !mapImage?.naturalHeight) return;
    const frameWidth = mapFrame.clientWidth;
    const frameHeight = mapFrame.clientHeight;
    const ratio = mapImage.naturalWidth / mapImage.naturalHeight;
    stageWidth = Math.min(frameWidth, frameHeight * ratio);
    stageHeight = stageWidth / ratio;
    stageLeft = (frameWidth - stageWidth) / 2;
    stageTop = (frameHeight - stageHeight) / 2;
  }

  function syncMap(metadata: any) {
    const state = metadata?.[CITY_MAP_KEY] || {};
    pins = Array.isArray(state.pins) ? state.pins.filter((pin: any) =>
      pin && typeof pin.id === 'string' && Number.isFinite(Number(pin.x)) && Number.isFinite(Number(pin.y))
    ).map((pin: any) => ({
      id: pin.id,
      x: Math.max(0, Math.min(100, Number(pin.x))),
      y: Math.max(0, Math.min(100, Number(pin.y))),
      color: /^#[0-9a-f]{6}$/i.test(pin.color) ? pin.color : '#d52b2b',
      label: String(pin.label || 'Lugar sin nombre'),
      size: 0.2
    })) : [];
    shared = state.shared === true;
    if (!pins.some(pin => pin.id === selectedPinId)) selectedPinId = null;
  }

  async function saveMapState() {
    if (!isGM) return;
    const state = { shared, pins: pins.map(pin => ({ ...pin })) };
    if (!OBR.isAvailable) {
      try { localStorage.setItem('mimprov-city-map-local', JSON.stringify(state)); } catch {}
      return;
    }
    saving = true;
    try {
      const metadata = await OBR.room.getMetadata();
      await OBR.room.setMetadata({ ...metadata, [CITY_MAP_KEY]: state });
    } catch (error) {
      console.error('No se pudo guardar el mapa compartido', error);
    } finally {
      saving = false;
    }
  }

  function toggleShare() {
    if (!isGM) return;
    shared = !shared;
    void saveMapState();
  }

  function zoomAt(factor: number, clientX?: number, clientY?: number) {
    if (!mapFrame) return;
    const rect = mapFrame.getBoundingClientRect();
    const focusX = clientX ?? rect.left + rect.width / 2;
    const focusY = clientY ?? rect.top + rect.height / 2;
    const localX = focusX - rect.left - rect.width / 2;
    const localY = focusY - rect.top - rect.height / 2;
    const nextZoom = Math.min(5, Math.max(1, zoomLevel * factor));
    if (nextZoom === zoomLevel) return;
    if (nextZoom === 1) {
      zoomLevel = 1;
      offsetX = 0;
      offsetY = 0;
      return;
    }

    // Mantiene el punto situado bajo el cursor en la misma posición de pantalla.
    const ratio = nextZoom / zoomLevel;
    offsetX = localX - (localX - offsetX) * ratio;
    offsetY = localY - (localY - offsetY) * ratio;
    zoomLevel = nextZoom;
  }

  function zoom(factor: number) {
    zoomAt(factor);
  }

  function resetView() {
    zoomLevel = 1;
    offsetX = 0;
    offsetY = 0;
  }

  function handleWheel(event: WheelEvent) {
    event.preventDefault();
    const factor = Math.exp(-event.deltaY * 0.0015);
    zoomAt(factor, event.clientX, event.clientY);
  }

  function getMapPoint(clientX: number, clientY: number) {
    const rect = mapFrame.getBoundingClientRect();
    const frameX = (clientX - rect.left - rect.width / 2 - offsetX) / zoomLevel + rect.width / 2;
    const frameY = (clientY - rect.top - rect.height / 2 - offsetY) / zoomLevel + rect.height / 2;
    return {
      x: Math.max(0, Math.min(100, ((frameX - stageLeft) / stageWidth) * 100)),
      y: Math.max(0, Math.min(100, ((frameY - stageTop) / stageHeight) * 100))
    };
  }

  function placePin(event: MouseEvent, force = false) {
    if (!isGM || (!addingPin && !force) || (event.target as HTMLElement)?.closest('.map-pin')) return;
    if (force) event.preventDefault();
    const point = getMapPoint(event.clientX, event.clientY);
    const pin: CityPin = {
      id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...point,
      color: newPinColor,
      label: 'Nuevo lugar',
      size: 0.2
    };
    pins = [...pins, pin];
    selectedPinId = pin.id;
    addingPin = false;
    void saveMapState();
  }

  function updatePin(id: string, changes: Partial<CityPin>, persist = true) {
    if (!isGM) return;
    pins = pins.map(pin => pin.id === id ? { ...pin, ...changes } : pin);
    if (persist) void saveMapState();
  }

  function deleteSelectedPin() {
    if (!isGM || !selectedPinId) return;
    pins = pins.filter(pin => pin.id !== selectedPinId);
    selectedPinId = null;
    void saveMapState();
  }

  function pointerDown(event: PointerEvent) {
    if (event.button !== 0 || addingPin || (event.target as HTMLElement)?.closest('.map-pin')) return;
    dragging = true;
    lastPointer = { x: event.clientX, y: event.clientY };
    mapFrame.setPointerCapture(event.pointerId);
  }

  function startPinDrag(event: PointerEvent, pin: CityPin) {
    event.stopPropagation();
    selectedPinId = pin.id;
    if (!isGM || addingPin) return;
    draggingPinId = pin.id;
    mapFrame.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: PointerEvent) {
    if (draggingPinId && isGM) {
      const point = getMapPoint(event.clientX, event.clientY);
      pins = pins.map(pin => pin.id === draggingPinId ? { ...pin, ...point } : pin);
      return;
    }
    if (!dragging) return;
    offsetX += event.clientX - lastPointer.x;
    offsetY += event.clientY - lastPointer.y;
    lastPointer = { x: event.clientX, y: event.clientY };
  }

  function pointerUp() {
    dragging = false;
    if (draggingPinId) {
      draggingPinId = null;
      void saveMapState();
    }
  }

  onMount(() => {
    const observer = mapFrame ? new ResizeObserver(updateImageBounds) : null;
    if (mapFrame) observer?.observe(mapFrame);
    if (mapImage?.complete) updateImageBounds();
    if (OBR.isAvailable) {
      OBR.onReady(async () => {
        try {
          syncMap(await OBR.room.getMetadata());
          OBR.room.onMetadataChange(syncMap);
        } catch (error) {
          console.error('No se pudo cargar el mapa de la sala', error);
        }
      });
    } else if (isGM) {
      try {
        const saved = JSON.parse(localStorage.getItem('mimprov-city-map-local') || '{}');
        pins = Array.isArray(saved.pins) ? saved.pins : [];
        shared = saved.shared === true;
      } catch {}
    }
    mapFrame?.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      observer?.disconnect();
      mapFrame?.removeEventListener('wheel', handleWheel);
    };
  });
</script>

<section class="city-map-panel">

  {#if isGM && addingPin}
    <p class="map-instruction">Haz clic en el mapa para colocar un pin. Puedes elegir su color antes de colocarlo.</p>
  {/if}

  <div
    class:dragging
    class:placing-pin={addingPin}
    class="city-map-frame"
    bind:this={mapFrame}
    on:pointerdown={pointerDown}
    on:pointermove={pointerMove}
    on:pointerup={pointerUp}
    on:pointercancel={pointerUp}
    on:lostpointercapture={pointerUp}
    on:click={placePin}
    on:dblclick={(event) => placePin(event, true)}
  >
    <div class="map-stage" style={stageStyle}>
      <img
        bind:this={mapImage}
        class="city-map-image"
        src={cityMapImage}
        alt="Mapa ilustrado de la Ciudad de Antigua"
        draggable="false"
        on:load={() => { imageLoadError = false; updateImageBounds(); }}
        on:error={() => { imageLoadError = true; console.error('No se pudo cargar la imagen del mapa de Antigua:', cityMapImage); }}
      />
      {#each pins as pin (pin.id)}
        <button
          type="button"
          class="map-pin"
          class:selected={selectedPinId === pin.id}
          style:left={pin.x + '%'}
          style:top={pin.y + '%'}
          style:--pin-scale={pin.size}
          aria-label={pin.label}
          title={pin.label}
          on:pointerdown={(event) => startPinDrag(event, pin)}
          on:click|stopPropagation={() => { selectedPinId = pin.id; }}
          on:pointerup|stopPropagation={() => { selectedPinId = pin.id; }}
        >
          <svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 1C5.9 1 1 5.9 1 12c0 8.1 11 19 11 19s11-10.9 11-19C23 5.9 18.1 1 12 1Z" fill={pin.color} stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="12" r="4" fill="#fff"/></svg>
          <span>{pin.label}</span>
        </button>
      {/each}
    </div>
    {#if imageLoadError}
      <div class="map-image-error" role="alert">No se pudo cargar la imagen del mapa. Recarga la pestaña o comprueba la conexión.</div>
    {/if}
    <div class="map-compass" aria-hidden="true">N<span>▲</span></div>
    <div class="map-scale">CIUDAD DE ANTIGUA · CARTOGRAFÍA</div>
  </div>

  <div class="map-actions map-actions-below">
    {#if isGM}
      <label class="pin-color-picker">Color del nuevo pin <input type="color" bind:value={newPinColor} aria-label="Color del nuevo pin"></label>
      <button type="button" class:active={addingPin} class="secondary" on:click={() => { addingPin = !addingPin; }}>＋ Añadir pin</button>
      <button type="button" class="secondary share-map-button" on:click={toggleShare}>{shared ? 'Dejar de compartir' : 'Compartir con jugadores'}</button>
    {/if}
    <button type="button" class="secondary" aria-label="Acercar mapa" on:click={() => zoom(1.25)}>＋</button>
    <button type="button" class="secondary" aria-label="Alejar mapa" on:click={() => zoom(0.8)}>−</button>
    <button type="button" class="secondary" on:click={resetView}>Vista completa</button>
  </div>

  {#if isGM}
    <section class="pin-list card">
      <h2>Ubicaciones del mapa</h2>
      {#if pins.length}
        <div class="pin-list-items">
          {#each pins as pin (pin.id)}
            <button type="button" class="pin-list-item" class:selected={selectedPinId === pin.id} on:click={() => { selectedPinId = pin.id; }}>
              <span class="pin-list-swatch" style:background={pin.color}></span>
              <span class="pin-list-name">{pin.label}</span>
              <span class="pin-list-action">{selectedPinId === pin.id ? 'Seleccionado' : 'Editar'}</span>
            </button>
          {/each}
        </div>
      {:else}
        <p class="muted">Todavía no hay ubicaciones. Añade un pin en el mapa para comenzar.</p>
      {/if}
    </section>
  {/if}

  {#if isGM && selectedPin}
    <section class="pin-editor card">
      <div class="pin-editor-heading"><h2>Editar ubicación</h2><button type="button" class="secondary danger-button" on:click={deleteSelectedPin}>Eliminar pin</button></div>
      <label>Nombre del lugar
        <input type="text" maxlength="70" value={selectedPin.label} on:input={(event) => updatePin(selectedPin.id, { label: event.currentTarget.value }, false)} on:change={() => saveMapState()} placeholder="Ej. Mercado central">
      </label>
      <label>Color del pin
        <input type="color" value={selectedPin.color} on:input={(event) => updatePin(selectedPin.id, { color: event.currentTarget.value })}>
      </label>
      <small class="muted">Arrastra el pin para cambiar su ubicación. El tamaño de los pines y sus etiquetas se mantiene fijo al 20%.</small>
    </section>
  {/if}
  {#if isGM}
    <p class="map-share-status">{shared ? 'Mapa compartido: los jugadores pueden abrir la pestaña Mapa y ver todas las ubicaciones.' : 'Mapa privado: solo el Narrador puede verlo.'}{#if saving} Guardando…{/if}</p>
  {/if}
</section>

<style>
  .city-map-panel { display:grid; gap:1rem; }
  .city-map-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; }
  .city-map-heading h1 { margin:.2rem 0; font-family:Georgia,serif; letter-spacing:.025em; }
  .city-map-heading p { margin:.25rem 0; color:#aaa; }
  .map-actions { display:flex; align-items:center; gap:.45rem; flex-wrap:wrap; }
  .map-actions button { min-height:38px; }
  .pin-color-picker { display:flex; align-items:center; gap:.45rem; color:#d9d1c4; font-size:.85rem; }
  .pin-color-picker input,.pin-editor input[type=color] { width:42px; height:34px; padding:2px; border:1px solid #655c4f; border-radius:5px; background:#202226; cursor:pointer; }
  .map-actions .active { border-color:#d5b46c; color:#f1d99f; }
  .share-map-button { border-color:#8c7448; }
  .map-instruction { margin:0; padding:.65rem .85rem; border:1px solid #8c7448; border-radius:6px; color:#f1d99f; background:#342c20; }
  .city-map-frame {
    position:relative; width:100%; height:calc(100vh - 230px); min-height:540px;
    overflow:hidden; border:1px solid #75674e; border-radius:8px; background:#d9cba7;
    box-shadow:0 8px 28px #0005; cursor:grab; touch-action:none; user-select:none;
  }
  .city-map-frame.dragging { cursor:grabbing; }
  .city-map-frame.placing-pin { cursor:crosshair; }
  .map-stage { position:absolute; transform-origin:center center; will-change:transform; }
  .map-image-error { position:absolute; inset:auto 1rem 1rem; z-index:5; padding:.8rem 1rem; border:1px solid #81514a; border-radius:6px; color:#54251f; background:#f5d8d2; font-size:.9rem; text-align:center; }
  .city-map-image { display:block; width:100%; height:100%; object-fit:fill; pointer-events:none; }
  .map-pin {
    position:absolute; z-index:2; display:flex; flex-direction:column; align-items:center; gap:2px;
    width:max-content; max-width:180px; padding:0; border:0; background:transparent; cursor:grab;
    transform:translate(-50%,-100%); touch-action:none;
  }
  .map-pin svg { display:block; width:calc(25px * var(--pin-scale, 1)); height:calc(33px * var(--pin-scale, 1)); filter:drop-shadow(0 2px 2px #0009); }
  .map-pin span {
    max-width:calc(180px * var(--pin-scale, 1)); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    padding:calc(3px * var(--pin-scale, 1)) calc(6px * var(--pin-scale, 1)); border:0.5px solid #76694f; border-radius:4px;
    color:#30291f; background:#f0e5c9ed; font-size:calc(12px * var(--pin-scale, 1)); font-weight:400; line-height:1.2;
    box-shadow:0 1px 4px #0006;
  }
  .map-pin.selected span { border-color:#fff; box-shadow:0 0 0 2px #29231c,0 1px 5px #0008; }
  .map-compass { position:absolute; top:16px; right:18px; display:grid; justify-items:center; gap:0; width:34px; padding:5px 0; color:#423827; border:1px solid #77684d; border-radius:3px; background:#e5d8b9d9; font:700 .72rem Georgia,serif; pointer-events:none; }
  .map-compass span { font-size:1rem; line-height:1; }
  .map-scale { position:absolute; right:12px; bottom:10px; padding:4px 7px; color:#514633; border:1px solid #887957; background:#e4d7b8d9; font:700 .62rem Georgia,serif; letter-spacing:.12em; pointer-events:none; }
  .pin-list { display:grid; gap:.65rem; }
  .pin-list h2 { margin:0; font-size:1rem; }
  .pin-list-items { display:grid; gap:.35rem; }
  .pin-list-item { display:flex; align-items:center; gap:.65rem; width:100%; min-height:40px; padding:.45rem .65rem; text-align:left; color:#e8e1d5; background:#202226; border:1px solid #49443b; border-radius:5px; cursor:pointer; }
  .pin-list-item.selected { border-color:#d5b46c; background:#342c20; }
  .pin-list-swatch { flex:0 0 12px; width:12px; height:12px; border:1px solid #fff8; border-radius:50%; }
  .pin-list-name { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .pin-list-action { color:#c9b27e; font-size:.78rem; }
  .pin-editor { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:.8rem 1rem; align-items:end; }
  .pin-editor-heading { grid-column:1/-1; display:flex; align-items:center; justify-content:space-between; gap:1rem; }
  .pin-editor-heading h2 { margin:0; }
  .pin-editor label { display:grid; gap:.35rem; }
  .pin-editor input[type=text] { width:100%; min-height:38px; }
  .pin-size-control { min-width:180px; }
  .pin-size-row { display:flex; align-items:center; gap:.65rem; }
  .pin-size-row input { flex:1; min-width:100px; accent-color:#d5b46c; }
  .pin-size-row output { min-width:42px; color:#e5d3a8; font-variant-numeric:tabular-nums; }
  .pin-editor input[type=color] { justify-self:start; }
  .pin-editor small { grid-column:1/-1; }
  .danger-button { color:#f1b5a9; border-color:#81514a; }
  .map-share-status { margin:0; color:#aaa; font-size:.85rem; }
  @media(max-width:760px) {
    .city-map-heading { flex-wrap:wrap; }
    .city-map-frame { height:calc(100vh - 260px); min-height:420px; }
    .pin-editor { grid-template-columns:1fr; }
    .pin-editor-heading,.pin-editor small { grid-column:1; }
  }
</style>
