<script lang="ts">
  export let character: any;
  export let gameMode: 'mimprov' | 'gpo' = 'mimprov';
  export let classBonusActive = false;
  export let onToggleClassBonus: () => void = () => {};
  export let states: string[] = [];
  export let activeStates: string[] = [];
  export let onToggleState: (name: string) => void = () => {};
  export let selectedEquipmentIds: number[] = [];
  export let onToggleEquipment: (id: number) => void = () => {};
  export let conflictActive = false;
  export let onReroll: () => void = () => {};
  export let traitLabel: (trait: string) => string = (trait) => trait;
  export let equipmentDisplayName: (item: any) => string = (item) => item?.name || '';
  export let traitDescription: (trait: string) => string = () => '';
  export let onEdit: () => void = () => {};
  export let onSaveCharacter: () => void = () => {};
  export let onDeleteSavedCharacter: () => void = () => {};
  export let isSavedInLibrary = false;
  export let showManagementActions = true;
  export let onUploadPortrait: (event: Event) => void = () => {};
  export let onRemovePortrait: () => void = () => {};
  let portraitInput: HTMLInputElement;
  function choosePortrait() { portraitInput?.click(); }
  export let selectedApproach = 'Tenacidad';
  export let approachSelected = false;
  export let selectedTrait = '';
  export let dicePool = 0;
  export let forcedLowRoll = false;
  export let pendingRoll = false;
  export let rollError = '';
  export let lastRoll: any = null;
  export let onSelectApproach: (name: string) => void = () => {};
  export let onSelectTrait: (name: string) => void = () => {};
  export let onRoll: () => void = () => {};
  export let onAdjustWill: (delta: number) => void = () => {};
  export let onRest: () => void = () => {};
  function rest() {
    if (pendingRoll) return;
    onRest();
  }
  export let onEditEquipment: (id: number, name: string) => void = () => {};
  let editingEquipmentId: number | null = null;
  let equipmentDraft = '';
  function beginEquipmentEdit(item: any) {
    editingEquipmentId = Number(item.id);
    equipmentDraft = String(item.name || '');
  }
  function commitEquipmentEdit(item: any) {
    const name = equipmentDraft.trim();
    if (name && name !== String(item.name || '')) onEditEquipment(Number(item.id), name);
    editingEquipmentId = null;
  }
  let cursorX = 0;
  let cursorY = 0;
  let cursorVisible = false;
  let holdActive = false;
  let holdX = 0;
  let holdY = 0;
  let holdTimer: ReturnType<typeof setTimeout> | null = null;
  const HOLD_DURATION = 850;
  $: cursorDiceCount = !approachSelected ? 0 : Math.max(1, dicePool);
  $: canStartRoll = approachSelected && !pendingRoll;
  function trackPointer(event: MouseEvent) {
    cursorX = event.clientX;
    cursorY = event.clientY;
    cursorVisible = true;
  }
  function startHold(event: PointerEvent) {
    if (event.button !== 0 || !canStartRoll) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea, [contenteditable="true"], [role="button"]')) return;
    cancelHold();
    holdX = event.clientX;
    holdY = event.clientY;
    holdActive = true;
    holdTimer = setTimeout(() => {
      holdTimer = null;
      holdActive = false;
      if (canStartRoll) onRoll();
    }, HOLD_DURATION);
  }
  function cancelHold() {
    if (holdTimer) clearTimeout(holdTimer);
    holdTimer = null;
    holdActive = false;
  }

  const approaches = [
    { name: 'Tenacidad', meaning: 'Resistir', detail: 'Soportar presión, dolor, cansancio y mantenerse firme.' },
    { name: 'Disciplina', meaning: 'Controlar', detail: 'Mantener el control, actuar con precisión y dominar impulsos.' },
    { name: 'Instinto', meaning: 'Reaccionar', detail: 'Responder con rapidez, percibir peligros y actuar espontáneamente.' },
    { name: 'Ingenio', meaning: 'Razonar', detail: 'Analizar, comprender, recordar y encontrar soluciones.' }
  ];
  const stateDetails: Record<string, string> = {
    Mermado: 'Lesión o limitación física. Afecta al Enfoque Instinto.',
    Debilitado: 'Enfermedad, intoxicación o debilidad física. Afecta al Enfoque Tenacidad.',
    Ansioso: 'Miedo, terror o intimidación. Afecta al Enfoque Disciplina.',
    Confundido: 'Percepción o pensamiento alterados. Afecta al Enfoque Ingenio.',
    Abrumado: 'Siempre tira 2d6 y conserva el menor.'
  };
  const stateVisuals: Record<string, { approach: string; color: string; label: string }> = {
    Mermado: { approach: 'Instinto', color: '#55c6b2', label: 'Mermado' },
    Debilitado: { approach: 'Tenacidad', color: '#e3a04f', label: 'Debilitado' },
    Ansioso: { approach: 'Disciplina', color: '#bd8be8', label: 'Ansioso' },
    Confundido: { approach: 'Ingenio', color: '#72a9ed', label: 'Confundido' }
  };
  $: activeApproachStates = Object.entries(stateVisuals)
    .filter(([state]) => activeStates.includes(state))
    .map(([state, visual]) => ({ state, ...visual }));
  $: overwhelmedActive = activeStates.includes('Abrumado') || forcedLowRoll;
  const archetypeAbilities: Record<string, { name: string; description: string }> = {
    'Valiente': { name: 'Inspirar', description: "Una vez por sesión, puedes inspirar a alguien con tus palabras o acciones y eliminar un Estado tuyo o de un compañero." },
    'Místico': { name: 'Sexto sentido', description: "Una vez por sesión, puedes agudizar tu intuición para percibir una señal de peligro cercano, una amenaza oculta o una presencia, influencia o fenómeno sobrenatural que normalmente pasaría inadvertido. El Narrador te advierte mediante una señal relevante, sin revelar necesariamente qué es ni cómo evitarlo." },
    'Académico': { name: 'Una pista', description: "Una vez por sesión, puedes encontrar una pista sin necesidad de investigar. El Narrador te revela una pista relevante que tu personaje habría podido descubrir." },
    'Líder': { name: 'Liderazgo', description: "Puedes ignorar la condición Abrumado mientras al menos otro personaje distinto de ti que esté en la escena conserve Voluntad." }
  };
  $: archetypeAbility = archetypeAbilities[character?.archetype] || null;
  $: groupedEquipment = character?.inventory || [];
</script>

<svelte:window on:pointerup={cancelHold} />

{#if !character?.created}
  <section class="sheet-empty">
    <span class="eyebrow">MIMPROV · PERSONAJE</span>
    <h1>Hoja de personaje</h1>
    <p>Todavía no has creado tu personaje.</p>
    <button on:click={onEdit}>Crear personaje</button>
  </section>
{:else}
  <section class="mimprov-sheet" class:conflict-active={conflictActive} on:mousemove={trackPointer} on:mouseleave={() => cursorVisible = false} on:pointerdown={startHold} on:pointercancel={cancelHold}>
    <header class="sheet-head">
      <div class="sheet-identity">
        <div class="portrait">
          {#if character.portrait}
            <img src={character.portrait} alt="Retrato de {character.name}">
          {:else}
            <span>✦</span>
          {/if}
        </div>
        <div class="identity-copy">
          <span class="eyebrow">PERSONAJE MIMPROV</span>
          <h1>{character.name || 'Sin nombre'}</h1>
          <p>{character.archetype || 'Sin arquetipo'} · {character.concept || 'Sin concepto'}</p>
          {#if archetypeAbility}<div class="archetype-ability"><strong>Capacidad · {archetypeAbility.name}</strong><p>{archetypeAbility.description}</p></div>{/if}
          <div class="identity-details">
            <span>Edad: <strong>{character.age || '—'}</strong></span>
            <span>Apariencia: <strong>{character.appearance || '—'}</strong></span>
            <span>Experiencia: <strong>{character.experience || '—'}</strong></span>
          </div>
        </div>
      </div>
      {#if showManagementActions}
      <div class="sheet-head-actions">
        <input bind:this={portraitInput} class="portrait-file-input" type="file" accept="image/*" aria-label="Seleccionar imagen del personaje" on:change={onUploadPortrait}>
        <button type="button" class="portrait-button" on:click={choosePortrait}>{character.portrait ? 'Cambiar imagen' : 'Subir imagen'}</button>
        {#if character.portrait}<button type="button" class="portrait-remove-button" on:click={onRemovePortrait}>Quitar imagen</button>{/if}
        
        <button class="edit-button" on:click={onEdit}>Editar ficha</button>
        <button type="button" class="library-save-button" on:click={onSaveCharacter}>Guardar</button>
        {#if isSavedInLibrary}<button type="button" class="library-delete-button" on:click={onDeleteSavedCharacter}>Eliminar guardado</button>{/if}
      </div>
      {/if}
      <div class="sheet-rest-action">
        <button type="button" class="rest-button" on:click={rest} disabled={pendingRoll}>{pendingRoll ? 'Lanzando d4 en Dice+…' : 'Descansar'}</button>
      </div>
    </header>

    <div class="sheet-grid">
      <section class="sheet-panel">
        <h2>Enfoques</h2>
        <div class="approach-grid">
          {#each approaches as approach}
            <button type="button" class="approach" class:selected={approachSelected && selectedApproach === approach.name} class:muted-approach={approachSelected && selectedApproach !== approach.name} aria-pressed={approachSelected && selectedApproach === approach.name} on:click={() => onSelectApproach(approach.name)}>
              <span>{approach.meaning}</span><strong>{approach.name}</strong><b>{Number(character.approaches?.[approach.name]) || 0}</b>
              {#each activeApproachStates.filter((state) => state.approach === approach.name) as state}
                <span class="approach-state-mark" style={`--state-color:${state.color}`} title={state.label} aria-label={`Estado activo: ${state.label}`}>☠</span>
              {/each}
              {#if overwhelmedActive}<span class="approach-state-mark approach-overwhelmed-mark" title="Abrumado" aria-label="Estado activo: Abrumado">☠</span>{/if}
              <small>{approach.detail}</small>
            </button>
          {/each}
        </div>
        <p class="hold-roll-hint" class:hold-roll-disabled={!canStartRoll}>{canStartRoll ? 'Mantén presionada cualquier zona libre de la hoja para lanzar los dados.' : 'Selecciona un Enfoque para habilitar la tirada.'}</p>
      </section>

      <section class="sheet-panel">
        <h2>Rasgos</h2>
        {#if character.traits?.length}
          <div class="trait-list">
            {#each character.traits.filter((trait) => trait && trait.trim()) as trait}
              <button type="button" class="trait" class:selected={selectedTrait === trait} class:muted-trait={!!selectedTrait && selectedTrait !== trait} aria-pressed={selectedTrait === trait} on:click={() => onSelectTrait(trait)}>
                <strong>{traitLabel(trait)}</strong><p>{traitDescription(trait)}</p><small class="trait-die">{selectedTrait === trait ? '+1d6 seleccionado' : 'Seleccionar +1d6'}</small>
              </button>
            {/each}
          </div>
        {:else}<p class="empty-copy">No hay Rasgos registrados.</p>{/if}
      </section>

      {#if lastRoll}
        <section class="sheet-panel resource-panel last-roll-panel">
          <h2>Última tirada</h2>
          <strong>{lastRoll.result}</strong>
          {#if lastRoll.dice?.length}<div class="dice-results">{#each lastRoll.dice as die}<span class="die">{die}</span>{/each}</div>{/if}
          <p class="hint">Puedes relanzar cualquier resultado. Cada relanzamiento tiene Riesgo 1 como mínimo; si la escena tiene un riesgo superior, se aplica el mayor.</p>
          {#if lastRoll.canReroll}<button type="button" class="effort-reroll" disabled={pendingRoll} on:click={onReroll}>Relanzar dados · Riesgo {Math.max(1, Number(lastRoll.riskLevel) || 0)}</button>{/if}
        </section>
      {/if}

      <section class="sheet-panel full">
        <h2>Equipo</h2>
        {#if groupedEquipment.length}
          <div class="equipment-grid">
            {#each groupedEquipment as item}
              <article class="equipment-item" class:equipment-selected={selectedEquipmentIds.includes(Number(item.id))}>
                {#if editingEquipmentId === Number(item.id)}
                  <input class="equipment-name-input" aria-label="Editar nombre del objeto" bind:value={equipmentDraft} maxlength="80" on:keydown={(event) => { if (event.key === 'Enter') commitEquipmentEdit(item); if (event.key === 'Escape') editingEquipmentId = null; }} on:blur={() => commitEquipmentEdit(item)}>
                {:else}
                  <button type="button" class="equipment-select-button" aria-pressed={selectedEquipmentIds.includes(Number(item.id))} on:click={() => onToggleEquipment(Number(item.id))}>
                    <strong>{equipmentDisplayName(item) || 'Objeto sin nombre'}</strong>
                    <small>{traitLabel(item.trait || 'Personal')}</small>
                    <span class="equipment-select-label">{selectedEquipmentIds.includes(Number(item.id)) ? '+1d6 seleccionado · Pulsar para quitar' : 'Seleccionar +1d6'}</span>
                  </button>
                  <button type="button" class="equipment-edit-button" aria-label="Editar {equipmentDisplayName(item)}" title="Editar objeto" on:click={() => beginEquipmentEdit(item)}>✎</button>
                {/if}
              </article>
            {/each}
          </div>
          <p class="hint">Selecciona un único objeto útil y disponible para esta acción. Añade +1d6 y se desmarcará automáticamente después de la tirada.</p>
        {:else}<p class="empty-copy">No hay equipo registrado.</p>{/if}
      </section>

      <section class="sheet-panel">
        <h2>Estados</h2>
        <div class="state-list">
          {#each Object.keys(stateDetails) as state}
            <button type="button" class="state-card state-toggle" class:state-active={activeStates.includes(state) || (state === 'Abrumado' && forcedLowRoll)} class:state-mermado={state === 'Mermado'} class:state-debilitado={state === 'Debilitado'} class:state-ansioso={state === 'Ansioso'} class:state-confundido={state === 'Confundido'} class:state-abrumado={state === 'Abrumado'} aria-pressed={activeStates.includes(state) || (state === 'Abrumado' && forcedLowRoll)} disabled={state === 'Abrumado' && Number(character.will) <= 0} on:click={() => onToggleState(state)}>
              <strong class="state-title">{state}</strong>
              <span class="state-description">{stateDetails[state]}</span>
              <span class="state-select-label">{activeStates.includes(state) || (state === 'Abrumado' && forcedLowRoll) ? 'Activado · Pulsar para desactivar' : 'Desactivado · Pulsar para activar'}</span>
            </button>
          {/each}
        </div>
      </section>
      <section class="sheet-panel resource-panel will-panel">
        <h2>Voluntad</h2>
        <div class="resource-row">
          <div class="resource-dots" aria-label="Voluntad actual">
            {#each Array.from({ length: 4 }) as _, index}
              <span class:filled={index < Math.max(0, Math.min(4, Number(character.will) || 0))} class="resource-dot">♥</span>
            {/each}
          </div>
          <strong class="resource-value">{Math.max(0, Math.min(4, Number(character.will) || 0))} / 4</strong>
        </div>
        <div class="will-adjust-controls" aria-label="Ajustar Voluntad">
          <button type="button" on:click={() => onAdjustWill(-1)} disabled={Number(character.will) <= 0} aria-label="Bajar 1 punto de Voluntad">−</button>
          <span>Ajustar Voluntad · máximo 4</span>
          <button type="button" on:click={() => onAdjustWill(1)} disabled={Number(character.will) >= 4} aria-label="Subir 1 punto de Voluntad">+</button>
        </div>
        {#if forcedLowRoll}
          <p class="condition-note">Abrumado: todas las tiradas se realizan con 2d6 y se conserva el resultado menor.</p>
        {:else}<p class="hint">Ajusta la Voluntad manualmente según lo que decida el jugador.</p>{/if}
      </section>
    </div>
    <p class="sheet-footnote">Hoja de personaje · MIMPROV</p>
    {#if cursorVisible}
      <div class="cursor-dice" style={`left:${cursorX + 14}px;top:${cursorY + 14}px`} aria-hidden="true">
        {#if cursorDiceCount === 0}<span class="cursor-zero">0</span>{:else}
          {#each Array.from({ length: Math.min(cursorDiceCount, 8) }) as _, index}<span>⚄</span>{/each}
          {#if cursorDiceCount > 8}<span>+{cursorDiceCount - 8}</span>{/if}
        {/if}
      </div>
    {/if}
    {#if holdActive}
      <div class="hold-roll-indicator" style={`left:${holdX}px;top:${holdY}px`} aria-hidden="true">
        <svg viewBox="0 0 60 60"><circle class="hold-track" cx="30" cy="30" r="25" /><circle class="hold-progress" cx="30" cy="30" r="25" /></svg>
        <span>⚄</span>
      </div>
    {/if}
  </section>
{/if}

<style lang="scss">
  .mimprov-sheet, .sheet-empty {
    --sheet-bg: #202124;
    --sheet-panel: #292b2e;
    --sheet-panel-inner: #202225;
    --sheet-line: #44474b;
    --sheet-text: #eeeeee;
    --sheet-muted: #b8b8b8;
    --sheet-accent: #f2c879;
    --sheet-gold: #d5a64b;
    color: var(--sheet-text);
    font-family: 'DM Sans', sans-serif;
  }
  .mimprov-sheet {
    margin: 1.5rem auto 3rem;
    padding: clamp(1rem, 3vw, 2.1rem);
    max-width: 1120px;
    border: 1px solid #806638;
    border-radius: 16px;
    background: linear-gradient(145deg, #292b2e, #202124);
    box-shadow: 0 18px 55px #0004, inset 0 0 0 999px rgba(120, 12, 24, .10);
    transition: background-color .7s ease, border-color .7s ease, box-shadow .8s ease, color .7s ease;
  }
  .mimprov-sheet.conflict-active {
    --sheet-bg:#050505;
    --sheet-panel:#111214;
    --sheet-panel-inner:#1b1c1f;
    --sheet-line:#71343a;
    --sheet-text:#f5f5f5;
    --sheet-muted:#b8b8b8;
    --sheet-accent:#f0eeee;
    --sheet-gold:#c7c7c7;
    border-color:#a52b36;
    background:linear-gradient(145deg,#101012,#030303);
    color:#f5f5f5;
  }
  .mimprov-sheet .sheet-panel,
  .mimprov-sheet .effort-controls,
  .mimprov-sheet .trait,
  .mimprov-sheet .state,
  .mimprov-sheet .data-grid div,
  .mimprov-sheet .approach,
  .mimprov-sheet .effort-coin,
  .mimprov-sheet .sheet-roll-button,
  .mimprov-sheet .edit-button {
    transition: background-color .65s ease, border-color .65s ease, color .65s ease, box-shadow .65s ease;
  }
  .mimprov-sheet.conflict-active .sheet-panel,
  .mimprov-sheet.conflict-active .effort-controls,
  .mimprov-sheet.conflict-active .trait,
  .mimprov-sheet.conflict-active .state,
  .mimprov-sheet.conflict-active .data-grid div {
    background:#111214;
    border-color:#71343a;
    color:#f5f5f5;
  }
  .mimprov-sheet.conflict-active h1,
  .mimprov-sheet.conflict-active h2,
  .mimprov-sheet.conflict-active h3,
  .mimprov-sheet.conflict-active .trait strong,
  .mimprov-sheet.conflict-active .state strong,
  .mimprov-sheet.conflict-active .approach b,
  .mimprov-sheet.conflict-active .resource-value {
    color:#f2f2f2;
  }
  .mimprov-sheet.conflict-active .approach,
  .mimprov-sheet.conflict-active .effort-coin,
  .mimprov-sheet.conflict-active .sheet-roll-button,
  .mimprov-sheet.conflict-active .edit-button {
    background:#252629;
    color:#fff;
    border-color:#a52b36;
  }
  .mimprov-sheet.conflict-active .approach.selected,
  .mimprov-sheet.conflict-active .trait.selected {
    background:#3a2024;
    border-color:#d34b56;
    box-shadow:inset 0 0 0 1px #d34b56;
  }
  .mimprov-sheet.conflict-active .portrait { background:#151515; border-color:#a52b36; color:#ddd; }
  .mimprov-sheet.conflict-active .sheet-head { border-bottom-color:#71343a; }
  .mimprov-sheet.conflict-active .state { box-shadow:inset 3px 0 0 #a52b36; }
  .mimprov-sheet.conflict-active .identity-copy p,
  .mimprov-sheet.conflict-active .trait p,
  .mimprov-sheet.conflict-active .hint,
  .mimprov-sheet.conflict-active .empty-copy { color:#c5c5c5; }
  .approach { position:relative; }
  .approach-state-mark {
    display:inline-grid;
    place-items:center;
    width:1.8rem;
    height:1.8rem;
    margin:.35rem auto 0;
    border:1px solid var(--state-color);
    border-radius:50%;
    background:color-mix(in srgb, var(--state-color) 20%, #202225);
    color:var(--state-color);
    font-size:1.05rem;
    line-height:1;
    box-shadow:0 0 0 2px color-mix(in srgb, var(--state-color) 18%, transparent);
  }
  .approach-overwhelmed-mark {
    --state-color:#e36b70;
    display:inline-grid;
    margin-left:.25rem;
  }
  .state-toggle { border-left:4px solid var(--state-color, #666); }
  .state-mermado { --state-color:#55c6b2; }
  .state-debilitado { --state-color:#e3a04f; }
  .state-ansioso { --state-color:#bd8be8; }
  .state-confundido { --state-color:#72a9ed; }
  .state-abrumado { --state-color:#e36b70; }
  .state-toggle .state-title { color:var(--state-color); }
  .state-toggle.state-active {
    border-color:var(--state-color);
    background:color-mix(in srgb, var(--state-color) 15%, #242629);
    box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--state-color) 40%, transparent), 0 0 12px color-mix(in srgb, var(--state-color) 16%, transparent);
  }
  .state-toggle.state-active .state-select-label { color:var(--state-color); font-weight:800; }
  .sheet-head { display:flex; justify-content:space-between; align-items:center; gap:1.2rem; flex-wrap:wrap; margin-bottom:1.5rem; padding-bottom:1.3rem; border-bottom:1px solid var(--sheet-line); }
  .sheet-head-actions { display:flex; align-items:center; flex-wrap:wrap; gap:.5rem; }
  .portrait-file-input { display:none; }
  .portrait-button, .portrait-remove-button { border:1px solid var(--sheet-line); border-radius:7px; padding:.65rem .85rem; background:var(--sheet-panel-inner); color:var(--sheet-text); font-weight:650; cursor:pointer; }
  .portrait-button { border-color:var(--sheet-gold); color:var(--sheet-accent); }
  .portrait-remove-button { color:#e4aaaa; }
  .sheet-identity { display:flex; align-items:center; gap:1rem; min-width:0; }
  .portrait { width:150px; height:200px; max-width:100%; flex:0 0 150px; display:grid; place-items:center; overflow:hidden; border:1px solid #806638; border-radius:10px; background:var(--sheet-panel-inner); color:var(--sheet-gold); font-size:2rem; }
  .portrait img { width:100%; height:100%; object-fit:cover; }
  .identity-copy { min-width:0; }
  .eyebrow { color:var(--sheet-accent); font: .68rem 'DM Mono', monospace; letter-spacing:.15em; }
  h1 { margin:.25rem 0; color:var(--sheet-accent); font:800 clamp(1.5rem, 4vw, 2.2rem) Manrope, sans-serif; line-height:1.1; overflow-wrap:anywhere; }
  .identity-copy p { margin:.25rem 0 0; color:#c7c7c7; }
  .edit-button, .sheet-empty button { border:1px solid var(--sheet-accent); border-radius:7px; padding:.65rem 1rem; background:var(--sheet-accent); color:#171717; font-weight:700; cursor:pointer; }
  .rest-button { border:1px solid #8fbc8f; border-radius:7px; padding:.65rem .9rem; background:#26372d; color:#b8e2b8; font-weight:800; cursor:pointer; }
  .rest-button:disabled { opacity:.5; cursor:not-allowed; }
  .rest-result { color:#b8e2b8; font-size:.78rem; font-weight:700; }
  .library-save-button, .library-delete-button { border:1px solid var(--sheet-gold); border-radius:7px; padding:.65rem .85rem; background:var(--sheet-panel-inner); color:var(--sheet-accent); font-weight:750; cursor:pointer; }
  .library-delete-button { border-color:#a95b5b; color:#f0aaaa; }
  .sheet-grid { display:grid; grid-template-columns:1fr; gap:1rem; }
  .identity-details { display:flex; flex-wrap:wrap; gap:.35rem .9rem; margin-top:.55rem; color:var(--sheet-muted); font-size:.72rem; }
  .identity-details strong { color:var(--sheet-text); font-weight:650; }
  .resource-pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; }
  .resource-panel { min-width:0; }
  .last-roll-panel, .will-panel { grid-column:1/-1; }
  .resource-panel h2 { min-height:2.2em; }
  .sheet-panel { min-width:0; padding:1.15rem; border:1px solid var(--sheet-line); border-radius:10px; background:#202225; }
  .sheet-panel.full { grid-column:1/-1; }
  h2 { margin:0 0 1rem; color:var(--sheet-accent); font:700 1rem Manrope,sans-serif; }
  .data-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.8rem; }
  .data-grid div { min-width:0; padding:.75rem; border:1px solid var(--sheet-line); border-radius:7px; background:var(--sheet-panel-inner); }
  .data-grid span, .approach>span { display:block; margin-bottom:.35rem; color:var(--sheet-muted); font: .62rem 'DM Mono',monospace; letter-spacing:.1em; text-transform:uppercase; }
  .data-grid strong { display:block; color:var(--sheet-text); overflow-wrap:anywhere; font-size:.9rem; }
  .data-grid .wide { grid-column:1/-1; }
  .approach-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem; }
  .approach { width:100%; text-align:left; color:inherit; cursor:pointer; font:inherit; display:grid; grid-template-columns:1fr auto; gap:.25rem .5rem; align-items:center; padding:.8rem; border:1px solid #806638; border-radius:8px; background:#303236; box-shadow:inset 0 0 0 1px rgba(213,166,75,.12); }
  .approach>span { grid-column:1/-1; margin:0; color:var(--sheet-gold); }
  .approach.selected, .trait.selected { opacity:1 !important; filter:none !important; border-color:var(--sheet-accent); background:#373a3e; box-shadow:inset 0 0 0 1px var(--sheet-accent); }
  .approach.muted-approach { opacity:.42; filter:grayscale(1); }
  .trait.muted-trait { opacity:.72 !important; filter:none !important; }
  .effort-controls { margin-top:.8rem; padding:.8rem; border:1px solid var(--sheet-line); border-radius:8px; background:var(--sheet-panel-inner); }
  .effort-controls h3 { margin:0 0 .6rem; color:var(--sheet-gold); font:700 .78rem Manrope,sans-serif; }
  .effort-coins { display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; }
  .effort-coin { width:38px; height:38px; border:1px solid var(--sheet-gold); border-radius:50%; background:var(--sheet-gold); color:#171717; font-size:1.25rem; cursor:pointer; }
  .effort-coin.spent { opacity:.25; filter:grayscale(1); cursor:not-allowed; }
  .effort-reroll { margin-top:.65rem; padding:.5rem .7rem; border:1px solid var(--sheet-line); border-radius:7px; background:#373a3e; color:var(--sheet-text); font-size:.78rem; cursor:pointer; }
  .approach-roll-button { width:100%; margin-top:.85rem; }
  .hold-roll-hint { margin:.85rem 0 0; padding:.75rem .85rem; border:1px dashed var(--sheet-gold); border-radius:8px; color:var(--sheet-accent); background:var(--sheet-panel-inner); text-align:center; font-size:.78rem; line-height:1.45; }
  .hold-roll-hint.hold-roll-disabled { color:var(--sheet-muted); border-color:var(--sheet-line); }
  .hold-roll-indicator { position:fixed; z-index:10000; width:60px; height:60px; transform:translate(-50%,-50%); pointer-events:none; filter:drop-shadow(0 2px 5px #000c); }
  .hold-roll-indicator svg { width:100%; height:100%; transform:rotate(-90deg); }
  .hold-roll-indicator circle { fill:none; stroke-width:4; }
  .hold-track { stroke:#ffffff55; }
  .hold-progress { stroke:var(--sheet-accent); stroke-linecap:round; stroke-dasharray:157.1; stroke-dashoffset:157.1; animation:hold-charge .85s linear forwards; }
  .hold-roll-indicator span { position:absolute; inset:0; display:grid; place-items:center; color:var(--sheet-accent); font-size:1.25rem; }
  @keyframes hold-charge { to { stroke-dashoffset:0; } }
  .effort-bonus { margin:.7rem 0 0; color:var(--sheet-gold); font-size:.8rem; line-height:1.45; }
  .approach:focus-visible, .trait:focus-visible { outline:2px solid var(--sheet-gold); outline-offset:2px; }
  .approach strong { color:var(--sheet-text); font-size:.86rem; }
  .approach b { color:var(--sheet-accent); font:800 1.4rem Manrope,sans-serif; }
  .approach small { grid-column:1/-1; color:var(--sheet-muted); font-size:.72rem; line-height:1.4; }
  .trait-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem; }
  .state-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.65rem; }
  button.state-toggle { display:flex; flex-direction:column; align-items:stretch; width:100%; min-width:0; min-height:8rem; padding:.9rem; border:1px solid #806638; border-radius:9px; background:#303236; color:var(--sheet-text); text-align:left; cursor:pointer; font:inherit; appearance:none; transition:border-color .15s ease,background .15s ease,box-shadow .15s ease; }
  button.state-toggle.state-active { border-color:var(--sheet-accent); background:#373a3e; box-shadow:inset 0 0 0 1px var(--sheet-accent); }
  button.state-toggle:not(.state-active) { opacity:1; filter:none; }
  button.state-toggle:disabled { opacity:.45; cursor:not-allowed; }
  .state-title { display:block; margin:0 0 .45rem; color:var(--sheet-text); font-size:1rem; font-weight:800; line-height:1.25; }
  .state-description { display:block; flex:1; color:var(--sheet-muted); font-size:.82rem; line-height:1.5; overflow-wrap:anywhere; }
  .state-select-label { display:block; margin-top:.8rem; padding-top:.55rem; border-top:1px solid var(--sheet-line); color:var(--sheet-gold); font-size:.72rem; font-weight:700; line-height:1.35; }
  button.trait { width:100%; min-width:0; min-height:7rem; display:block; padding:.8rem; border:1px solid #806638; border-radius:8px; background:#303236; color:var(--sheet-text); text-align:left; cursor:pointer; font:inherit; appearance:none; }
  button.trait:not(.muted-trait) { opacity:1; filter:none; border-color:#806638; background:#303236; box-shadow:inset 0 0 0 1px rgba(213,166,75,.12); }
  button.trait.selected { border-color:var(--sheet-accent); background:#373a3e; box-shadow:inset 0 0 0 1px var(--sheet-accent); }
  .trait strong { display:block; margin-bottom:.5rem; color:var(--sheet-text); font-size:.9rem; }
  .trait p { margin:.25rem 0; color:var(--sheet-muted); font-size:.8rem; line-height:1.45; }
  .trait-die { display:block; margin-top:.5rem; color:var(--sheet-gold); font-size:.72rem; }
  .class-bonus { width:100%; text-align:left; }
  .class-bonus.selected { border-color:var(--sheet-gold); box-shadow:inset 0 0 0 1px rgba(213,166,75,.2); }
  .roll-modifier-controls button:focus-visible { outline:2px solid var(--sheet-gold); outline-offset:2px; }
  .roll-panel { display:grid; gap:.85rem; }
  .roll-selection-summary { display:flex; flex-wrap:wrap; gap:.6rem; }
  .roll-selection-summary>span { display:grid; gap:.2rem; padding:.65rem .8rem; border:1px solid var(--sheet-line); border-radius:7px; background:var(--sheet-panel-inner); }
  .roll-selection-summary small, .pool-readout small { color:var(--sheet-muted); font-size:.68rem; }
  .roll-selection-summary strong { color:var(--sheet-text); font-size:.84rem; }
  .penalty-tag strong { color:#f2c879; }
  .help-toggle { display:flex; align-items:flex-start; gap:.65rem; padding:.75rem; border:1px solid var(--sheet-line); border-radius:7px; background:var(--sheet-panel-inner); cursor:pointer; }
  .help-toggle input { margin-top:.2rem; accent-color:var(--sheet-accent); }
  .help-toggle span { display:grid; gap:.25rem; }
  .help-toggle strong { color:var(--sheet-text); font-size:.84rem; }
  .help-toggle small { color:var(--sheet-muted); font-size:.72rem; line-height:1.4; }
  .modifier-picker { display:grid; gap:.5rem; }
  .modifier-options, .effort-actions { display:flex; flex-wrap:wrap; gap:.5rem; }
  .modifier-options button, .effort-actions button { padding:.55rem .75rem; border:1px solid var(--sheet-line); border-radius:7px; background:var(--sheet-panel-inner); color:var(--sheet-text); cursor:pointer; }
  .modifier-options button.active { border-color:var(--sheet-accent); background:#373a3e; }
  .pool-readout { display:flex; flex-wrap:wrap; align-items:center; gap:.7rem; padding:.8rem; border:1px solid var(--sheet-line); border-radius:8px; background:var(--sheet-panel-inner); }
  .pool-readout span { color:var(--sheet-muted); font-size:.78rem; }
  .pool-readout strong { color:var(--sheet-accent); font:800 1.25rem Manrope,sans-serif; }
  .pool-readout small { flex-basis:100%; }
  .sheet-roll-button { padding:.8rem 1rem; border:1px solid var(--sheet-accent); border-radius:7px; background:var(--sheet-accent); color:#171717; font-weight:800; cursor:pointer; }
  .sheet-roll-button:disabled, .effort-actions button:disabled { opacity:.45; cursor:not-allowed; }
  .roll-error { margin:0; color:#ff9c91; font-size:.8rem; }
  .sheet-roll-result { padding:.85rem; border:1px solid var(--sheet-line); border-radius:8px; background:var(--sheet-panel-inner); }
  .result-title { display:flex; justify-content:space-between; gap:.5rem; flex-wrap:wrap; color:var(--sheet-accent); }
  .sheet-dice-results { display:flex; flex-wrap:wrap; gap:.4rem; margin:.7rem 0; }
  .sheet-dice-results span { display:grid; place-items:center; width:34px; height:34px; border:1px solid var(--sheet-line); border-radius:7px; color:var(--sheet-text); }
  .sheet-dice-results span.kept { border-color:var(--sheet-accent); background:var(--sheet-accent); color:#171717; font-weight:800; }
  .cursor-dice { position:fixed; z-index:9999; display:flex; gap:2px; pointer-events:none; filter:drop-shadow(0 2px 3px #000b); }
  .cursor-dice span { display:grid; place-items:center; width:22px; height:22px; border:1px solid #d2a954; border-radius:5px; background:#373a3e; color:#f4f4f4; font-size:15px; font-weight:800; }
  .cursor-dice .cursor-zero { width:auto; min-width:22px; padding:0 5px; font-size:14px; }
  .resource-row { display:flex; justify-content:space-between; align-items:center; gap:.8rem; flex-wrap:wrap; }
  .resource-dots { display:flex; gap:.35rem; flex-wrap:wrap; }
  .resource-dot { width:44px; height:44px; display:grid; place-items:center; border:1px solid #806638; border-radius:50%; background:var(--sheet-panel-inner); color:#888888; font-size:1.15rem; }
  .resource-dot.filled { border-color:var(--sheet-accent); background:var(--sheet-accent); color:#171717; }
  .effort-dots .resource-dot.filled { border-color:var(--sheet-gold); background:var(--sheet-gold); }
  .resource-value { color:var(--sheet-gold); font:800 1.65rem Manrope,sans-serif; white-space:nowrap; }
  .will-panel { padding:1.6rem; border-width:2px; }
  .will-panel h2 { margin:0 0 1rem; text-align:center; font-size:1.55rem; }
  .will-panel .resource-row { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.45rem; }
  .will-panel .resource-dots { justify-content:center; gap:.5rem; }
  .will-panel .resource-dot { width:54px; height:54px; font-size:1.75rem; }
  .will-panel .resource-value { font-size:1.8rem; line-height:1.1; text-align:center; }
  .will-adjust-controls { display:flex; align-items:center; justify-content:center; gap:1rem; margin-top:1.1rem; font-size:1rem; }
  .will-adjust-controls button { width:2.6rem; height:2.6rem; padding:0; border:1px solid var(--sheet-gold); border-radius:6px; background:#373a3e; color:var(--sheet-accent); font-size:1.2rem; font-weight:800; cursor:pointer; }
  .will-adjust-controls button:disabled { opacity:.3; cursor:not-allowed; }
  .effort-adjust-controls { margin-top:.65rem; }
  .effort-gift-controls { display:grid; gap:.55rem; margin-top:.8rem; padding:.85rem; border:1px solid var(--sheet-line); border-radius:8px; background:var(--sheet-panel-inner); }
  .effort-gift-controls label { margin:0; color:var(--sheet-muted); font-size:.75rem; }
  .will-adjust-controls span { color:var(--sheet-muted); font-size:.75rem; }
  .hint, .empty-copy, .condition-note { margin:.8rem 0 0; color:var(--sheet-muted); font-size:.8rem; line-height:1.5; }
  .condition-note { color:#f2c879; }
  .equipment-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.55rem; }
  .equipment-item { position:relative; min-width:0; min-height:6rem; padding:.8rem; border:1px solid #806638; border-radius:8px; background:#303236; }
  button.equipment-item { width:100%; text-align:left; color:inherit; cursor:pointer; font:inherit; }
  .equipment-select-button { display:grid; width:100%; min-height:4.4rem; gap:.2rem; padding:0 1.8rem 0 0; border:0; background:transparent; color:inherit; text-align:left; cursor:pointer; font:inherit; }
  .equipment-edit-button { position:absolute; top:.45rem; right:.45rem; width:1.8rem; height:1.8rem; padding:0; border:1px solid var(--sheet-line); border-radius:5px; background:var(--sheet-panel-inner); color:var(--sheet-accent); cursor:pointer; }
  .equipment-name-input { width:100%; box-sizing:border-box; padding:.55rem; border:1px solid var(--sheet-gold); border-radius:5px; background:var(--sheet-panel-inner); color:var(--sheet-text); font:inherit; }
  .equipment-item.equipment-selected {
    border:2px solid var(--sheet-accent);
    background:linear-gradient(145deg,#514126,#373a3e 78%);
    box-shadow:inset 0 0 0 1px rgba(242,200,121,.55),0 0 0 2px rgba(242,200,121,.18),0 0 16px rgba(242,200,121,.2);
  }
  .equipment-item.equipment-selected .equipment-select-button { padding-left:.45rem; }
  .equipment-item.equipment-selected .equipment-select-label {
    color:#171717;
    background:var(--sheet-accent);
    border-radius:4px;
    padding:.35rem .45rem;
    font-weight:800;
  }
  .equipment-item:not(.equipment-selected) { opacity:.82; filter:none; }
  .equipment-select-label { display:block; margin-top:.5rem; color:var(--sheet-gold); font-size:.7rem; }
  .equipment-item strong { display:block; color:var(--sheet-text); font-size:.82rem; overflow-wrap:anywhere; }
  .notes { min-height:3rem; margin:0; color:#c7c7c7; white-space:pre-wrap; overflow-wrap:anywhere; }
  .sheet-footnote { margin:1rem 0 0; color:var(--sheet-muted); text-align:center; font-size:.68rem; }
  .sheet-empty { margin:2rem auto; max-width:650px; padding:2rem; border:1px solid #806638; border-radius:12px; background:linear-gradient(145deg,#292b2e,#202124); text-align:center; }
  .sheet-empty h1 { font-size:1.8rem; }
  .sheet-empty p { color:var(--sheet-muted); }
  @media(max-width:430px) { .resource-pair { grid-template-columns:1fr; } .resource-panel h2 { min-height:0; } .equipment-grid { grid-template-columns:1fr; } .portrait { width:min(150px, 100%); height:auto; aspect-ratio:3 / 4; flex:0 1 150px; } }

  .archetype-ability{margin-top:.65rem;padding:.7rem .85rem;border-left:3px solid var(--accent,#c4dc8b);background:rgba(196,220,139,.07);border-radius:0 .45rem .45rem 0;max-width:42rem}
  .archetype-ability strong{display:block;font-size:.78rem;letter-spacing:.04em;text-transform:uppercase;color:var(--accent,#c4dc8b);margin-bottom:.25rem}
  .archetype-ability p{margin:0;font-size:.86rem;line-height:1.45}

  .approach > .approach-state-mark {
    grid-column:1/-1;
    justify-self:center;
    margin:.35rem auto 0;
    color:var(--state-color);
  }
  button.state-toggle.state-mermado .state-title { color:#55c6b2; }
  button.state-toggle.state-debilitado .state-title { color:#e3a04f; }
  button.state-toggle.state-ansioso .state-title { color:#bd8be8; }
  button.state-toggle.state-confundido .state-title { color:#72a9ed; }
  button.state-toggle.state-abrumado .state-title { color:#e36b70; }
  button.state-toggle.state-active.state-mermado { border-color:#55c6b2; background:#243b39; box-shadow:inset 0 0 0 1px #55c6b2; }
  button.state-toggle.state-active.state-debilitado { border-color:#e3a04f; background:#3d3023; box-shadow:inset 0 0 0 1px #e3a04f; }
  button.state-toggle.state-active.state-ansioso { border-color:#bd8be8; background:#352b40; box-shadow:inset 0 0 0 1px #bd8be8; }
  button.state-toggle.state-active.state-confundido { border-color:#72a9ed; background:#263548; box-shadow:inset 0 0 0 1px #72a9ed; }
  button.state-toggle.state-active.state-abrumado { border-color:#e36b70; background:#402629; box-shadow:inset 0 0 0 1px #e36b70; }


  /* Colores por categoría: Enfoques, Rasgos, objetos y Voluntad. */
  .approach strong { color:#a9d77c; }
  .trait strong { color:#65d6c7; }
  .equipment-select-button > strong { color:#f2c879; }
  .equipment-select-button > small { color:#65d6c7; font-weight:700; }
  .will-panel h2,
  .will-panel .resource-value { color:#b99ae8; }
  .will-panel .resource-dot.filled {
    border-color:#b99ae8;
    background:#b99ae8;
    color:#21192b;
  }
  .mimprov-sheet.conflict-active .approach strong { color:#a9d77c; }
  .mimprov-sheet.conflict-active .trait strong { color:#65d6c7; }
  .mimprov-sheet.conflict-active .equipment-select-button > strong { color:#f2c879; }
  .mimprov-sheet.conflict-active .equipment-select-button > small { color:#65d6c7; }
  .mimprov-sheet.conflict-active .will-panel h2,
  .mimprov-sheet.conflict-active .will-panel .resource-value { color:#b99ae8; }


  /* Mayúsculas visibles en todas las etiquetas y nombres de la ficha del jugador. */
  .mimprov-sheet .sheet-panel > h2,
  .mimprov-sheet .approach > strong,
  .mimprov-sheet .trait > strong,
  .mimprov-sheet .equipment-select-button > strong,
  .mimprov-sheet .equipment-select-button > small,
  .mimprov-sheet .equipment-select-label,
  .mimprov-sheet .state-title,
  .mimprov-sheet .will-panel .resource-value {
    text-transform: uppercase;
  }

</style>
