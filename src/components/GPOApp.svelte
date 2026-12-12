<script lang="ts">
  import { onMount } from 'svelte';
  import OBR from '@owlbear-rodeo/sdk';
  const OBR_CHARACTER_KEY = 'com.heunithen.dummy-gpo/character';

  type Memory = { text: string; lost: boolean };
  type Item = { name: string; cost: number; description: string; kind: 'armor' | 'consumable' };
  const STORAGE_KEY = 'dummy-gpo-character-v1';

  const CLASSES: Record<string, any> = {
    'Espadachín': { stats: { Vigor: 3, Sabiduría: 1, Presencia: 2 }, hp: 10, attack: 'Vigor', traits: [
      ['Guardia protectora', 'Cuando un aliado adyacente va a recibir daño, puedes recibirlo en su lugar. Reacción.'],
      ['Bash', 'Ataque físico. Si aciertas, infliges 1 PV adicional de daño.'],
      ['Magnum Break', 'Ataque contra todos los enemigos adyacentes, incluidas las diagonales. Consume dos acciones.']
    ]},
    'Mago': { stats: { Vigor: 1, Sabiduría: 3, Presencia: 2 }, hp: 6, attack: 'Sabiduría', traits: [
      ['Fire Bolt', 'Ataque mágico de fuego a 24 cuadros. Si aciertas, el objetivo pierde 1 PV adicional al comienzo de su siguiente turno.'],
      ['Cold Bolt', 'Ataque mágico de hielo a 24 cuadros. Si aciertas, el objetivo no puede moverse hasta el comienzo de su siguiente turno.'],
      ['Lightning Bolt', 'Ataque mágico eléctrico a 24 cuadros. Si aciertas, reduces a la mitad el movimiento del monstruo durante su siguiente turno.']
    ]},
    'Arquero': { stats: { Vigor: 3, Sabiduría: 2, Presencia: 1 }, hp: 6, attack: 'Vigor', traits: [
      ['Vulture’s Eye', 'Pasivo: aumenta en 50 %, redondeando hacia arriba, el rango típico y máximo de tus ataques con arco.'],
      ['Double Strafe', 'Después de ver tu tirada de ataque con arco, puedes sumar +2 al resultado. Consume una acción.']
    ]},
    'Mercader': { stats: { Vigor: 1, Sabiduría: 2, Presencia: 3 }, hp: 8, attack: 'Vigor', traits: [
      ['Mammonite', 'Ataque cuerpo a cuerpo. Puedes gastar hasta 3 monedas; cada moneda añade 1 PV de daño.'],
      ['Cart Revolution', 'Ataque contra todos los enemigos adyacentes. Cada uno recibe 1 PV adicional de daño.'],
      ['Herrería', 'Puedes refinar armas en una forja utilizando metales y pagando el coste correspondiente.']
    ]},
    'Ladrón': { stats: { Vigor: 3, Sabiduría: 2, Presencia: 1 }, hp: 8, attack: 'Vigor', traits: [
      ['Detoxify', 'Eliminas el envenenamiento que te afecte. Consume una acción.'],
      ['Double Attack', 'Con dagas contra un monstruo enganchado con otro personaje, duplicas el daño del impacto.']
    ]},
    'Acólito': { stats: { Vigor: 1, Sabiduría: 2, Presencia: 3 }, hp: 6, attack: 'Presencia', traits: [
      ['Heal', 'Tienes 10 PV para repartir entre personajes visibles a un máximo de 6 cuadros. Se recupera con descanso corto.'],
      ['Blessing', 'Aumentas +1 las tres características de un personaje a un máximo de 6 cuadros durante 10 minutos. Descanso largo.']
    ]}
  };

  const LINEAGES: Record<string, any> = {
    'Humanos': { initiative: 3, stat: 'Elección', trait: 'Adaptabilidad', description: 'Una vez por descanso largo, puedes repetir una tirada de Riesgo fallida. Debes conservar el segundo resultado.' },
    'Elfos': { initiative: 4, stat: 'Sabiduría', trait: 'Maestría con el arco', description: 'Obtienes +1 al ataque cuando utilizas un arco.' },
    'Enanos': { initiative: 2, stat: 'Vigor', trait: 'Constitución pétrea', description: 'Una vez por descanso corto, reduces en 2 puntos el daño recibido.' },
    'Elemantis': { initiative: 2, stat: 'Sabiduría', trait: 'Naturaleza elemental', description: 'Puedes manifestar pequeñas expresiones elementales y obtienes +1 a las tiradas de ataque con rasgos de conjuro arcano.' },
    'Felidios': { initiative: 5, stat: 'Vigor', trait: 'Reflejos felinos', description: 'Una vez por descanso largo, evitas el daño de un ataque. Tu movimiento aumenta permanentemente en 2 cuadros.' },
    'Anuros': { initiative: 3, stat: 'Vigor', trait: 'Adaptación anfibia', description: 'Respiras bajo el agua, escalas paredes y techos como terreno difícil sin pruebas, no tienes Riesgo por ahogamiento y tienes ventaja al nadar o saltar.' },
    'Ursaros': { initiative: 2, stat: 'Vigor', trait: 'Fuerza brutal', description: 'Infliges 1 PV de daño físico adicional cuerpo a cuerpo. Tus garras son armas naturales con bonificador +1.' }
  };

  const WEAPONS: Record<string, any> = {
    'Espada': { bonus: 1, cost: 25, range: 'Cuerpo a cuerpo · 1 cuadro', classes: ['Espadachín', 'Ladrón'] },
    'Hacha': { bonus: 2, cost: 30, range: 'Cuerpo a cuerpo · 1 cuadro', classes: ['Espadachín'] },
    'Martillo': { bonus: 2, cost: 30, range: 'Cuerpo a cuerpo · 1 cuadro', classes: ['Espadachín', 'Acólito'] },
    'Lanza': { bonus: 1, cost: 20, range: 'Cuerpo a cuerpo · 2 cuadros', classes: ['Espadachín', 'Arquero'] },
    'Daga': { bonus: 1, cost: 10, range: 'Cuerpo a cuerpo · 1 cuadro', classes: ['Todas'] },
    'Arco': { bonus: 2, cost: 35, range: 'Distancia · 32/64 cuadros', classes: ['Arquero', 'Ladrón'] },
    'Ballesta': { bonus: 2, cost: 40, range: 'Distancia · 32/64 cuadros', classes: ['Arquero', 'Mercader'] },
    'Bastón': { bonus: 1, cost: 15, range: 'Cuerpo a cuerpo · 1 cuadro', classes: ['Mago', 'Acólito'] }
  };

  const SHOP: Item[] = [
    { name: 'Armadura ligera', cost: 40, description: '+2 PV máximos mientras esté equipada.', kind: 'armor' },
    { name: 'Armadura media', cost: 80, description: '+4 PV máximos mientras esté equipada.', kind: 'armor' },
    { name: 'Armadura pesada', cost: 120, description: '+6 PV máximos mientras esté equipada.', kind: 'armor' },
    { name: 'Poción pequeña', cost: 10, description: 'Recupera 3 PV.', kind: 'consumable' },
    { name: 'Poción mediana', cost: 25, description: 'Recupera 6 PV.', kind: 'consumable' },
    { name: 'Poción grande', cost: 50, description: 'Recupera 10 PV.', kind: 'consumable' },
    { name: 'Antídoto', cost: 20, description: 'Elimina el estado de envenenamiento.', kind: 'consumable' },
    { name: 'Tónico de vitalidad', cost: 30, description: 'Otorga 3 PV temporales durante 10 minutos.', kind: 'consumable' },
    { name: 'Poción de rapidez', cost: 35, description: '+5 cuadros de movimiento durante el próximo turno.', kind: 'consumable' },
    { name: 'Poción de concentración', cost: 35, description: 'Ventaja en el siguiente ataque antes del final del próximo turno.', kind: 'consumable' },
    { name: 'Bomba de humo', cost: 25, description: 'Bloquea la línea de visión a través de una nube hasta tu siguiente turno.', kind: 'consumable' }
  ];

  function blank() {
    return {
      player: { realName: '', description: '', memories: Array.from({ length: 4 }, () => ({ text: '', lost: false })) as Memory[] },
      avatarName: '', className: '', lineage: '', humanBonus: 'Vigor', weapon: '',
      goldDice: [] as number[], purchases: [] as Item[], currentHp: null as number | null, created: false
    };
  }
  let character: any = blank();
  let step = 0;
  let goldRolled = false;

  onMount(async () => {
    let loadedFromOwlbear = false;
    if (OBR.isAvailable) {
      try {
        const metadata = await OBR.player.getMetadata();
        const remote = metadata[OBR_CHARACTER_KEY] as any;
        if (remote && typeof remote === 'object') {
          character = { ...blank(), ...remote, player: { ...blank().player, ...(remote.player || {}) } };
          loadedFromOwlbear = true;
        }
      } catch (error) { console.warn('No se pudo recuperar la ficha de Owlbear Rodeo', error); }
    }
    if (!loadedFromOwlbear) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          character = { ...blank(), ...parsed, player: { ...blank().player, ...(parsed.player || {}) } };
          step = Number.isInteger(parsed.wizardStep) ? Math.max(0, Math.min(6, parsed.wizardStep)) : 0;
        }
      } catch (error) { console.warn('No se pudo cargar la ficha local de GPO', error); }
    }
    if (character.created) step = 7;
    goldRolled = character.goldDice.length > 0;
  });

  $: classInfo = CLASSES[character.className];
  $: lineageInfo = LINEAGES[character.lineage];
  $: weaponInfo = WEAPONS[character.weapon];
  $: allowedWeapons = Object.entries(WEAPONS).filter(([name, weapon]: [string, any]) => weapon.classes.includes('Todas') || weapon.classes.includes(character.className));
  $: baseStats = classInfo ? { ...classInfo.stats } : { Vigor: 0, Sabiduría: 0, Presencia: 0 };
  $: statBonus = character.lineage === 'Humanos' ? character.humanBonus : lineageInfo?.stat;
  $: finalStats = {
    Vigor: baseStats.Vigor + (statBonus === 'Vigor' ? 1 : 0),
    Sabiduría: baseStats.Sabiduría + (statBonus === 'Sabiduría' ? 1 : 0),
    Presencia: baseStats.Presencia + (statBonus === 'Presencia' ? 1 : 0)
  };
  $: armor = character.purchases.find((item: Item) => item.kind === 'armor');
  $: armorBonus = armor?.name === 'Armadura ligera' ? 2 : armor?.name === 'Armadura media' ? 4 : armor?.name === 'Armadura pesada' ? 6 : 0;
  $: maxHp = (classInfo?.hp || 0) + armorBonus;
  $: attackStat = classInfo?.attack === 'Sabiduría' ? finalStats.Sabiduría : classInfo?.attack === 'Presencia' ? finalStats.Presencia : finalStats.Vigor;
  $: lineageAttackBonus = character.lineage === 'Elfos' && character.weapon === 'Arco' ? 1 : 0;
  $: attackBonus = attackStat + (weaponInfo?.bonus || 0) + lineageAttackBonus;
  $: totalCost = (weaponInfo?.cost || 0) + character.purchases.reduce((sum: number, item: Item) => sum + item.cost, 0);
  $: startingGold = character.goldDice.reduce((sum: number, die: number) => sum + die, 0);
  $: remainingGold = startingGold - totalCost;
  $: slotsUsed = 1 + character.purchases.length;
  $: maxSlots = character.className === 'Mercader' ? 10 : 7;
  $: memoriesLeft = character.player.memories.filter((memory: Memory) => !memory.lost).length;
  $: progress = Math.round(((step + 1) / 7) * 100);

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...character, wizardStep: step }));
    if (OBR.isAvailable && character.created) {
      OBR.player.setMetadata({ [OBR_CHARACTER_KEY]: JSON.parse(JSON.stringify(character)) })
        .catch((error) => console.error('No se pudo sincronizar la ficha de Gaia Prison', error));
    }
  }
  function rollGold() {
    const count = character.className === 'Mercader' ? 3 : 2;
    character.goldDice = Array.from({ length: count }, () => Math.floor(Math.random() * 20) + 1);
    goldRolled = true;
    persist();
  }
  function togglePurchase(item: Item) {
    const exists = character.purchases.some((purchase) => purchase.name === item.name);
    if (exists) character.purchases = character.purchases.filter((purchase) => purchase.name !== item.name);
    else {
      if (remainingGold < item.cost || slotsUsed >= maxSlots) return;
      if (item.kind === 'armor' && armor) return;
      character.purchases = [...character.purchases, { ...item }];
    }
    persist();
  }
  function canContinue() {
    if (step === 0) return !!character.player.realName.trim() && character.player.memories.every((memory: Memory) => !!memory.text.trim());
    if (step === 1) return !!character.avatarName.trim();
    if (step === 2) return !!character.className;
    if (step === 3) return !!character.lineage;
    if (step === 4) return !!character.weapon;
    if (step === 5) return goldRolled && remainingGold >= 0 && slotsUsed <= maxSlots;
    return true;
  }
  function next() {
    if (!canContinue()) return;
    if (step < 6) { step += 1; persist(); }
    else {
      character.created = true;
      character.currentHp = maxHp;
      persist();
      step = 7;
    }
  }
  function previous() { if (step > 0 && step < 7) { step -= 1; persist(); } }
  function resetCharacter() {
    if (!confirm('¿Eliminar la ficha guardada y comenzar una nueva creación?')) return;
    character = blank(); step = 0; goldRolled = false; localStorage.removeItem(STORAGE_KEY);
  }
  function markMemoryLost(index: number, lost: boolean) { character.player.memories[index].lost = lost; persist(); }
  function updatePv(delta: number) {
    character.currentHp = Math.max(0, Math.min(maxHp, Number(character.currentHp ?? maxHp) + delta));
    persist();
  }
  function setPv(value: number) { character.currentHp = Math.max(0, Math.min(maxHp, Number(value) || 0)); persist(); }
</script>

<svelte:head>
  <title>Gaia Prison · Hoja de personaje</title>
  <meta name="description" content="Creador de personajes y hoja de personaje de Gaia Prison." />
</svelte:head>

<main class="gpo-app">
  {#if !character.created}
    <section class="creator">
      <header class="creator-header">
        <div class="eyebrow">GAIA PRISON · CREACIÓN DE PERSONAJE</div>
        <h1>Crear personaje</h1>
        <p>Primero registra al Player. Después crearás su Avatar dentro del juego.</p>
        <div class="progress-track"><span style="width: {progress}%"></span></div>
        <div class="step-label">Paso {step + 1} de 7</div>
      </header>

      {#if step === 0}
        <section class="step-card">
          <div class="section-index">01 · PLAYER</div>
          <h2>Identidad del jugador</h2>
          <p>Estos datos pertenecen a la persona real conectada al juego, no al Avatar.</p>
          <label>Nombre real<input bind:value={character.player.realName} on:input={persist} placeholder="Nombre de la persona" /></label>
          <label>Descripción de la persona<textarea bind:value={character.player.description} on:input={persist} rows="3" placeholder="Describe a la persona real."></textarea></label>
          <h3>Sus cuatro recuerdos</h3>
          <p class="muted">Cada recuerdo puede ser una frase. Cuando el Avatar muera, se perderá uno de estos recuerdos.</p>
          {#each character.player.memories as memory, index}
            <label>Recuerdo {index + 1}<textarea bind:value={memory.text} on:input={persist} rows="2" placeholder="¿Qué recuerda esta persona?"></textarea></label>
          {/each}
        </section>
      {:else if step === 1}
        <section class="step-card">
          <div class="section-index">02 · AVATAR</div>
          <h2>Nombre del Avatar</h2>
          <p>Este es el nombre que tendrá tu personaje dentro de Gaia Prison.</p>
          <label>Nombre del Avatar<input bind:value={character.avatarName} on:input={persist} placeholder="Nombre del personaje" /></label>
        </section>
      {:else if step === 2}
        <section class="step-card">
          <div class="section-index">03 · AVATAR</div>
          <h2>Elige una clase</h2>
          <p>La clase determina tus características iniciales, puntos de vida, característica de ataque y rasgos de nivel 1.</p>
          <div class="choice-grid">
            {#each Object.entries(CLASSES) as [name, data]}
              <button type="button" class="choice-card" class:chosen={character.className === name} on:click={() => { character.className = name; character.weapon = ''; character.purchases = []; character.goldDice = []; goldRolled = false; }}>
                <strong>{name}</strong><span>{data.hp} PV iniciales</span>
                <small>Vigor +{data.stats.Vigor} · Sabiduría +{data.stats.Sabiduría} · Presencia +{data.stats.Presencia}</small>
              </button>
            {/each}
          </div>
          {#if classInfo}
            <div class="details-box"><strong>Rasgos iniciales de {character.className}</strong>
              {#each classInfo.traits as trait}<p><b>{trait[0]}</b> — {trait[1]}</p>{/each}
            </div>
          {/if}
        </section>
      {:else if step === 3}
        <section class="step-card">
          <div class="section-index">04 · AVATAR</div>
          <h2>Elige un linaje</h2>
          <p>El linaje añade +1 a una característica, determina la Iniciativa y concede un rasgo propio.</p>
          <div class="choice-grid">
            {#each Object.entries(LINEAGES) as [name, data]}
              <button type="button" class="choice-card" class:chosen={character.lineage === name} on:click={() => character.lineage = name}>
                <strong>{name}</strong><span>Iniciativa {data.initiative} · +1 {data.stat === 'Elección' ? 'a elección' : data.stat}</span><small>{data.trait}</small>
              </button>
            {/each}
          </div>
          {#if character.lineage === 'Humanos'}
            <label>¿A qué característica aplicas el +1?
              <select bind:value={character.humanBonus}><option>Vigor</option><option>Sabiduría</option><option>Presencia</option></select>
            </label>
          {/if}
          {#if lineageInfo}<div class="details-box"><strong>{lineageInfo.trait}</strong><p>{lineageInfo.description}</p></div>{/if}
        </section>
      {:else if step === 4}
        <section class="step-card">
          <div class="section-index">05 · AVATAR</div>
          <h2>Elige tu arma</h2>
          <p>Solo puedes elegir armas permitidas para tu clase. El bonificador del arma se suma a la tirada de ataque.</p>
          <div class="weapon-list">
            {#each allowedWeapons as [name, weapon]}
              <button type="button" class="weapon-option" class:chosen={character.weapon === name} on:click={() => character.weapon = name}>
                <span><strong>{name}</strong><small>{weapon.range}</small></span><span class="weapon-stats">+{weapon.bonus} · {weapon.cost} oro</span>
              </button>
            {/each}
          </div>
          {#if weaponInfo}<div class="details-box"><strong>Bonificador calculado del ataque: +{attackBonus}</strong>
            <p>{classInfo.attack} {attackStat >= 0 ? '+' : ''}{attackStat} + arma +{weaponInfo.bonus}{lineageAttackBonus ? ' + linaje +' + lineageAttackBonus : ''}.</p>
            {#if character.lineage === 'Elemantis' && character.className === 'Mago'}<p>Con rasgos de conjuro arcano: +{attackBonus + 1}, incluye +1 de Naturaleza elemental.</p>{/if}
          </div>{/if}
        </section>
      {:else if step === 5}
        <section class="step-card">
          <div class="section-index">06 · ORO Y EQUIPO</div>
          <h2>Obtén tu oro inicial</h2>
          <p>{character.className === 'Mercader' ? 'El Mercader tira 3d20.' : 'Tu personaje tira 2d20.'} Puedes gastar ese oro en armaduras y consumibles.</p>
          {#if !goldRolled}
            <button class="primary-button" type="button" on:click={rollGold}>Tirar {character.className === 'Mercader' ? '3d20' : '2d20'} de oro</button>
          {:else}
            <div class="gold-result"><span>{character.goldDice.join(' + ')}</span><strong>{startingGold} oro</strong></div>
            <div class="shop-heading"><h3>Equipo disponible</h3><strong>{remainingGold} oro restante</strong></div>
            <p class="muted">El arma elegida ya está incluida en el coste. Cada objeto ocupa un espacio. Solo puedes equipar una armadura.</p>
            <div class="shop-list">
              {#each SHOP as item}
                <article class="shop-item"><div><strong>{item.name}</strong><small>{item.description}</small><span>{item.cost} oro</span></div>
                  <button type="button" class:added={character.purchases.some((purchase) => purchase.name === item.name)}
                    disabled={(!character.purchases.some((purchase) => purchase.name === item.name) && (remainingGold < item.cost || slotsUsed >= maxSlots || (item.kind === 'armor' && !!armor)))}
                    on:click={() => togglePurchase(item)}>{character.purchases.some((purchase) => purchase.name === item.name) ? 'Quitar' : 'Comprar'}</button>
                </article>
              {/each}
            </div>
            <div class="inventory-summary">Espacios ocupados: {slotsUsed} / {maxSlots} · Coste total: {totalCost} oro</div>
          {/if}
        </section>
      {:else}
        <section class="step-card">
          <div class="section-index">07 · REVISIÓN</div><h2>Revisa la creación</h2>
          <p>Al confirmar, se guardará la ficha completa con sus valores derivados.</p>
          <div class="review-block"><h3>Player</h3><p><b>{character.player.realName}</b></p><p>{character.player.description || 'Sin descripción.'}</p>
            <ol>{#each character.player.memories as memory, index}<li>Recuerdo {index + 1}: {memory.text}</li>{/each}</ol>
          </div>
          <div class="review-block"><h3>Avatar</h3><p><b>{character.avatarName}</b> · {character.className} · {character.lineage}</p>
            <p>PV: {maxHp} · Iniciativa: {lineageInfo?.initiative} · Oro restante: {remainingGold}</p>
            <p>Vigor +{finalStats.Vigor} · Sabiduría +{finalStats.Sabiduría} · Presencia +{finalStats.Presencia}</p>
            <p>Arma: {character.weapon} · Ataque calculado: +{attackBonus}</p>
            <p>Rasgo de linaje: {lineageInfo?.trait}</p>
            <p>Rasgos de clase: {classInfo?.traits.map((trait) => trait[0]).join(' · ')}</p>
            <p>Equipo: {character.purchases.map((item) => item.name).join(' · ') || 'Solo arma'}</p>
          </div>
        </section>
      {/if}

      <footer class="wizard-actions">
        {#if step > 0}<button type="button" class="secondary-button" on:click={previous}>Anterior</button>{/if}
        <button type="button" class="primary-button" disabled={!canContinue()} on:click={next}>{step === 6 ? 'Crear ficha de personaje' : 'Continuar'}</button>
      </footer>
    </section>
  {:else}
    <section class="character-sheet">
      <header class="sheet-top">
        <div><div class="eyebrow">GAIA PRISON · HOJA DE PERSONAJE</div><h1>{character.avatarName}</h1><p>{character.lineage} · {character.className} · Nivel 1</p></div>
        <div class="sheet-actions"><button class="secondary-button" on:click={resetCharacter}>Nueva ficha</button></div>
      </header>

      <section class="sheet-panel player-panel">
        <div class="panel-heading"><div><div class="section-index">PLAYER</div><h2>{character.player.realName}</h2></div><span class="memory-count">{memoriesLeft} / 4 recuerdos</span></div>
        <p>{character.player.description || 'Sin descripción registrada.'}</p>
        <div class="memories-grid">
          {#each character.player.memories as memory, index}
            <label class="memory-card" class:memory-lost={memory.lost}><span><b>Recuerdo {index + 1}</b><small>{memory.text}</small></span>
              <input type="checkbox" checked={memory.lost} on:change={(event) => markMemoryLost(index, event.currentTarget.checked)} /><em>{memory.lost ? 'Perdido' : 'Conservado'}</em>
            </label>
          {/each}
        </div>
      </section>

      <section class="sheet-panel">
        <div class="section-index">AVATAR</div>
        <div class="stat-cards">
          <div class="stat-card"><small>NIVEL</small><strong>1</strong><span>0 / 5 XP</span></div>
          <div class="stat-card"><small>PUNTOS DE VIDA</small><strong>{Number(character.currentHp ?? maxHp)} / {maxHp}</strong>
            <div class="hp-controls"><button on:click={() => updatePv(-1)} disabled={Number(character.currentHp ?? maxHp) <= 0}>−</button><button on:click={() => updatePv(1)} disabled={Number(character.currentHp ?? maxHp) >= maxHp}>+</button>
              <input aria-label="PV actuales" type="number" min="0" max={maxHp} value={Number(character.currentHp ?? maxHp)} on:change={(event) => setPv(Number(event.currentTarget.value))} /></div>
          </div>
          <div class="stat-card"><small>INICIATIVA</small><strong>{lineageInfo?.initiative}</strong><span>1d20 + iniciativa</span></div>
          <div class="stat-card"><small>ORO</small><strong>{remainingGold}</strong><span>{character.goldDice.length}d20 inicial</span></div>
        </div>

        <h3>Características</h3>
        <div class="attributes-grid">
          {#each Object.entries(finalStats) as [name, value]}
            <div class="attribute"><span>{name}</span><strong>{Number(value) >= 0 ? '+' : ''}{value}</strong><small>Base {baseStats[name]} {statBonus === name ? '+1 linaje' : ''}</small></div>
          {/each}
        </div>

        <div class="two-column">
          <section class="inner-panel"><h3>Linaje · {lineageInfo?.trait}</h3><p>{lineageInfo?.description}</p><small>Bonificación aplicada: +1 {statBonus}</small></section>
          <section class="inner-panel"><h3>Arma equipada</h3><p><b>{character.weapon}</b> · +{weaponInfo?.bonus} al ataque</p><p>{weaponInfo?.range}</p>
            <div class="calculation"><span>Bonificador total de ataque</span><strong>+{attackBonus}</strong><small>{attackStat} + arma {weaponInfo?.bonus} + linaje {lineageAttackBonus}</small>{#if character.lineage === 'Elemantis' && character.className === 'Mago'}<small>Con rasgos de conjuro arcano: +{attackBonus + 1} (incluye +1 de Naturaleza elemental).</small>{/if}</div>
          </section>
        </div>

        <h3>Rasgos de clase · Nivel 1</h3>
        <div class="trait-grid">{#each classInfo?.traits || [] as trait}<article class="trait-card"><strong>{trait[0]}</strong><p>{trait[1]}</p></article>{/each}</div>

        <h3>Inventario y equipo</h3>
        <div class="inventory-list">
          <article><div><b>{character.weapon}</b><small>Arma equipada</small></div><span>{weaponInfo?.cost} oro</span></article>
          {#each character.purchases as item}<article><div><b>{item.name}</b><small>{item.description}</small></div><span>{item.cost} oro</span></article>{/each}
        </div>
        <div class="inventory-summary">Espacios ocupados: {slotsUsed} / {maxSlots} · Oro inicial: {startingGold} · Gastado: {totalCost} · Restante: {remainingGold}</div>
      </section>
      <p class="sheet-footnote">Gaia Prison · Los valores mostrados incluyen las bonificaciones de clase, linaje, arma y equipo aplicables.</p>
    </section>
  {/if}
</main>

<style>
  :global(*) { box-sizing: border-box; }
  :global(body) { margin: 0; background: #111216; color: #ece9e1; font-family: Inter, system-ui, sans-serif; }
  .gpo-app { min-height: 100vh; padding: 24px 16px 48px; background: radial-gradient(ellipse at top, #29231b 0, #15161a 46%, #0d0e11 100%); }
  .creator, .character-sheet { width: min(100%, 960px); margin: 0 auto; }
  .creator-header { padding: 20px 4px 24px; }
  .eyebrow, .section-index { color: #cba45d; font-size: .72rem; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; }
  h1 { margin: 8px 0; font-family: Georgia, serif; font-size: clamp(2rem, 6vw, 3.2rem); font-weight: 600; }
  h2 { margin: 8px 0; font-family: Georgia, serif; font-size: 1.65rem; }
  h3 { margin: 22px 0 10px; font-size: 1rem; }
  p { line-height: 1.55; color: #c8c5bd; }
  .progress-track { height: 5px; margin-top: 20px; overflow: hidden; border-radius: 9px; background: #34353a; }
  .progress-track span { display: block; height: 100%; background: #c49b50; transition: width .2s ease; }
  .step-label { margin-top: 8px; color: #a9a7a0; font-size: .8rem; text-align: right; }
  .step-card, .sheet-panel { padding: clamp(18px, 4vw, 30px); border: 1px solid #51432d; border-radius: 13px; background: linear-gradient(145deg, #24252a, #1a1b20); box-shadow: 0 14px 38px #0005; }
  label { display: block; margin: 16px 0; color: #e7e2d8; font-size: .9rem; font-weight: 650; }
  input:not([type=checkbox]), textarea, select { display: block; width: 100%; margin-top: 7px; padding: 12px 13px; border: 1px solid #4b4d52; border-radius: 7px; background: #121318; color: #f3f0e9; font: inherit; }
  textarea { resize: vertical; }
  .muted, small { color: #a9a7a0; }
  .choice-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin: 18px 0; }
  .choice-card, .weapon-option { width: 100%; padding: 15px; border: 1px solid #45474c; border-radius: 9px; background: #191a1f; color: #eee; text-align: left; cursor: pointer; }
  .choice-card { display: flex; flex-direction: column; gap: 7px; }
  .choice-card strong { color: #e2c184; font-size: 1.05rem; }
  .choice-card span, .choice-card small { color: #b8b5ad; }
  .chosen { border-color: #c59d55 !important; background: #30291e !important; box-shadow: inset 0 0 0 1px #c59d5555; }
  .details-box, .review-block, .inner-panel { margin-top: 18px; padding: 16px; border: 1px solid #42444a; border-radius: 8px; background: #15161a; }
  .details-box p, .review-block p { margin: 8px 0; font-size: .9rem; }
  .weapon-list, .shop-list, .inventory-list { display: grid; gap: 8px; margin: 16px 0; }
  .weapon-option { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .weapon-option span:first-child { display: grid; gap: 5px; }
  .weapon-option small { display: block; }
  .weapon-stats { color: #e2c184; white-space: nowrap; }
  .gold-result { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 15px; border: 1px solid #6b5835; border-radius: 8px; background: #30291e; }
  .gold-result strong { color: #e4c47e; font-size: 1.4rem; }
  .shop-heading { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .shop-heading h3 { margin-bottom: 0; }
  .shop-heading strong { color: #e4c47e; }
  .shop-item, .inventory-list article { display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 12px; border: 1px solid #3d3f44; border-radius: 8px; background: #17181d; }
  .shop-item div, .inventory-list article div { display: grid; gap: 4px; }
  .shop-item span, .inventory-list article span { color: #d9b875; white-space: nowrap; font-size: .85rem; }
  button { font: inherit; }
  .shop-item button, .primary-button, .secondary-button { padding: 10px 15px; border: 1px solid #b38c4b; border-radius: 7px; background: #b38c4b; color: #17130d; font-weight: 750; cursor: pointer; }
  .shop-item button.added, .secondary-button { border-color: #5b5d63; background: #292b31; color: #eee; }
  button:disabled { opacity: .35; cursor: not-allowed; }
  .wizard-actions { display: flex; justify-content: space-between; gap: 12px; margin-top: 18px; }
  .wizard-actions .primary-button { margin-left: auto; min-width: 180px; }
  .inventory-summary { margin-top: 15px; padding-top: 12px; border-top: 1px solid #414248; color: #c9b17d; font-size: .88rem; }
  .sheet-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; margin: 10px 0 20px; }
  .sheet-top h1 { color: #e6c889; }
  .sheet-top p { margin-top: 0; }
  .sheet-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .sheet-panel { margin: 14px 0; }
  .player-panel { border-color: #6a5736; }
  .panel-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .memory-count { color: #e4c47e; font-weight: 800; }
  .memories-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-top: 16px; }
  .memory-card { display: flex; align-items: center; gap: 12px; margin: 0; padding: 12px; border: 1px solid #45474c; border-radius: 8px; background: #17181d; }
  .memory-card span { display: grid; flex: 1; gap: 5px; }
  .memory-card input { width: 18px; height: 18px; accent-color: #c49b50; }
  .memory-card em { color: #9ec9a2; font-size: .72rem; font-style: normal; }
  .memory-card.memory-lost { opacity: .55; }
  .memory-lost em { color: #d58c8c; }
  .stat-cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin: 18px 0 24px; }
  .stat-card { min-width: 0; padding: 14px; border: 1px solid #4c4537; border-radius: 8px; background: #17181d; }
  .stat-card small { display: block; font-size: .68rem; letter-spacing: .08em; }
  .stat-card strong { display: block; margin: 6px 0; color: #e4c47e; font-size: 1.55rem; }
  .hp-controls { display: flex; align-items: center; gap: 5px; }
  .hp-controls button { width: 26px; height: 26px; border: 1px solid #56585d; border-radius: 5px; background: #27292f; color: white; }
  .hp-controls input { width: 58px !important; margin: 0 !important; padding: 4px !important; }
  .attributes-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 18px; }
  .attribute { padding: 16px; border: 1px solid #45474c; border-radius: 8px; background: #17181d; }
  .attribute span, .attribute small { display: block; color: #bcb8ae; }
  .attribute strong { display: block; margin: 6px 0; color: #e5c681; font-size: 1.8rem; }
  .two-column { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .inner-panel { margin: 0; }
  .inner-panel h3 { margin-top: 0; }
  .calculation { display: grid; gap: 4px; margin-top: 12px; padding-top: 10px; border-top: 1px solid #414248; }
  .calculation strong { color: #e4c47e; font-size: 1.5rem; }
  .trait-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
  .trait-card { padding: 14px; border: 1px solid #45474c; border-radius: 8px; background: #17181d; }
  .trait-card strong { color: #e3c17c; }
  .trait-card p { margin-bottom: 0; font-size: .88rem; }
  .sheet-footnote { color: #8e8f94; font-size: .78rem; text-align: center; }
  @media (max-width: 650px) {
    .gpo-app { padding: 12px 10px 32px; }
    .sheet-top, .panel-heading { flex-direction: column; align-items: flex-start; }
    .stat-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .memories-grid, .two-column, .trait-grid { grid-template-columns: 1fr; }
    .shop-item { align-items: flex-start; }
    .gold-result { flex-wrap: wrap; }
  }
</style>