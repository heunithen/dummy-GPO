<script lang="ts">
  import { onMount } from 'svelte';
  import OBR from '@owlbear-rodeo/sdk';
  import { PartyStore, currentPlayerId, isGM } from '../services/OBRHelper';
  import { getNameOptions, getSurnameOptions } from '../data/name-library';
  import { getConceptOptions } from '../data/concept-library';
  import { APPEARANCE_AGES, getRandomAppearance, type AppearanceAge, type AppearanceGender } from '../data/appearance-library';
  import { GM_NPC_GENRES, getRandomGmNpcPersonality, type GmNpcGenre } from '../data/gm-npc-library';
  import PlayerCharacterSheet from './PlayerCharacterSheet.svelte';

  const DATA_KEY = 'com.heunithen.dummysheet-mimprov/sheet';
  const STATE_KEY = 'com.heunithen.dummysheet-mimprov/player-states';
  const STATE_SYNC_CHANNEL = 'com.heunithen.dummysheet-mimprov/state-sync';
  const CONFLICT_SYNC_CHANNEL = 'com.heunithen.dummysheet-mimprov/conflict-sync';
  const OVEREXERTION_KEY = 'com.heunithen.dummysheet-mimprov/player-overexertion';
  const CONFLICT_KEY = 'com.heunithen.dummysheet-mimprov/conflict';
  const EFFORT_REQUEST_CHANNEL = 'com.heunithen.dummysheet-mimprov/spend-effort';
  const REST_REQUEST_CHANNEL = 'com.heunithen.dummysheet-mimprov/rest';
  const WILL_ADJUST_CHANNEL = 'com.heunithen.dummysheet-mimprov/will-adjust';
  const WILL_SYNC_KEY = 'com.heunithen.dummysheet-mimprov/will-sync';
  const ROLL_MODIFIER_SYNC_CHANNEL = 'com.heunithen.dummysheet-mimprov/roll-modifier-sync';
  const ROLL_MODIFIER_KEY = 'com.heunithen.dummysheet-mimprov/roll-modifiers';
  const SESSION_RESET_CHANNEL = 'com.heunithen.dummysheet-mimprov/session-reset';
  const DICE_PLUS_SOURCE = 'com.heunithen.dummysheet-mimprov';
  const ROLL_NOTICE_CHANNEL = 'com.heunithen.dummysheet-mimprov/roll-notification';
  const CONFLICT_RESULT_CHANNEL = 'com.heunithen.dummysheet-mimprov/conflict-result';
  const CONFLICT_ROLL_CHANNEL = 'com.heunithen.dummysheet-mimprov/conflict-roll';
  const SINGLE_RISK_ROLL_CHANNEL = 'com.heunithen.dummysheet-mimprov/single-risk-roll';
  const DELETE_CHARACTER_CHANNEL = 'com.heunithen.dummysheet-mimprov/delete-character';
  const LINES_VEILS_KEY = 'com.heunithen.dummysheet-mimprov/lines-veils';
  const LINES_VEILS_REQUEST_CHANNEL = 'com.heunithen.dummysheet-mimprov/lines-veils-update';
  const EFFORT_STATE_REQUEST_CHANNEL = 'com.heunithen.dummysheet-mimprov/effort-state-request';
  const PLAYER_NOTES_KEY = 'com.heunithen.dummysheet-mimprov/player-notes';
  const SHARED_GM_NPCS_KEY = 'com.heunithen.dummysheet-mimprov/shared-important-npcs';
  const STATES = [
    { name: 'Mermado', enfoque: 'Instinto', detail: 'Lesión o limitación física.' },
    { name: 'Debilitado', enfoque: 'Tenacidad', detail: 'Enfermedad, intoxicación o debilidad física.' },
    { name: 'Ansioso', enfoque: 'Disciplina', detail: 'Miedo, terror o intimidación.' },
    { name: 'Confundido', enfoque: 'Ingenio', detail: 'Percepción o pensamiento alterados.' },
  ];
  const APPROACHES = ['Tenacidad', 'Disciplina', 'Instinto', 'Ingenio'];
  const ARCHETYPES: Record<string, { description: string; approaches: Record<string, number>; traits: string[] }> = {
    'Valiente': { description: 'Se enfrenta a los peligros sin retroceder. Actúa con decisión cuando otros dudan, soporta la presión y está dispuesto a ponerse en riesgo para proteger o defender aquello que considera importante.', approaches: { Tenacidad: 1, Disciplina: 0, Instinto: 1, Ingenio: 0 }, traits: ['Peleador', 'Superviviente'] },
    'Investigador': { description: 'Se dedica a descubrir respuestas mediante el estudio, la observación y el análisis. Reúne información, examina pruebas, reconstruye acontecimientos y conecta indicios para comprender lo ocurrido.', approaches: { Tenacidad: 0, Disciplina: 1, Instinto: 0, Ingenio: 1 }, traits: ['Investigador', 'Conocedor de...'] },
    'Atlético': { description: 'Destaca por su preparación física y el dominio de su cuerpo. Confía en su fuerza, coordinación, velocidad y resistencia para superar obstáculos y realizar esfuerzos exigentes.', approaches: { Tenacidad: 1, Disciplina: 0, Instinto: 1, Ingenio: 0 }, traits: ['Atlético', 'Superviviente'] },
    'Sociable': { description: 'Se desenvuelve con facilidad entre otras personas. Sabe comunicarse, generar confianza, negociar y reunir voluntades para alcanzar objetivos compartidos.', approaches: { Tenacidad: 0, Disciplina: 1, Instinto: 0, Ingenio: 1 }, traits: ['Persuasivo', 'Liderazgo'] }
  };
  const TRAITS = [
    'Atlético', 'Conocedor de...', 'Espadachín', 'Investigador', 'Furtivo',
'Intimidante', 'Liderazgo', 'Maestro Chasquilla', 'Observador',
    'Peleador', 'Persuasivo', 'Sanador', 'Superviviente', 'Tirador', 'Personalizado'
  ];
  const GENRE_KEY = 'com.heunithen.dummysheet-mimprov/genre';
  const SESSION_KEY = 'com.heunithen.dummysheet-mimprov/session';
  const GENRES = [{id:'fantasy',label:'Fantasía'},{id:'scifi',label:'Ciencia ficción'},{id:'horror',label:'Terror'},{id:'modern',label:'Contemporánea'},{id:'postapoc',label:'Postapocalíptica'}];
  const GENRE_TRAIT_LABELS: Record<string, Record<string,string>> = {
    fantasy:{'Maestro Chasquilla':'Herrero','Tirador':'Arquero'},
    scifi:{'Espadachín':'Duelista','Investigador':'Analista','Furtivo':'Infiltrador','Liderazgo':'Coordinador','Maestro Chasquilla':'Técnico'},
    horror:{'Maestro Chasquilla':'Reparador'},
    modern:{'Maestro Chasquilla':'Técnico'},
    postapoc:{'Furtivo':'Merodeador','Maestro Chasquilla':'Mecánico'}
  };
  const KNOWLEDGE_BY_GENRE: Record<string,string[]> = {
    fantasy:["Historia","Geografía","Religión","Ocultismo","Naturaleza","Bestiario","Alquimia","Política","Sociedad","Tecnología","Guerra","Arte","Comercio"],
    scifi:["Historia","Geografía","Religión","Ocultismo","Naturaleza","Bestiario","Alquimia","Política","Sociedad","Tecnología","Guerra","Arte","Comercio"],
    horror:["Historia","Geografía","Religión","Ocultismo","Naturaleza","Bestiario","Alquimia","Política","Sociedad","Tecnología","Guerra","Arte","Comercio"],
    modern:["Historia","Geografía","Religión","Ocultismo","Naturaleza","Bestiario","Alquimia","Política","Sociedad","Tecnología","Guerra","Arte","Comercio"],
    postapoc:["Historia","Geografía","Religión","Ocultismo","Naturaleza","Bestiario","Alquimia","Política","Sociedad","Tecnología","Guerra","Arte","Comercio"]
  };
  const GENRE_EQUIPMENT: Record<string,Record<string,string[]>> = {
    fantasy:{'Atlético':['Cuerda de escalada','Botas de viaje','Guantes de cuero'],'Conocedor de...':['Libro de referencia','Notas de estudio','Instrumento de oficio'],'Espadachín':['Espada','Vaina','Piedra de afilar'],'Investigador':['Libreta','Lápiz de carbón','Lupa'],'Furtivo':['Capa con capucha','Ganzúas artesanales','Ropa discreta'],'Intimidante':['Armadura intimidante','Trofeo amenazador','Insignia de reputación'],'Liderazgo':['Estandarte','Cuerno de mando','Mapa de campaña'],'Maestro Chasquilla':['Martillo de herrero','Tenazas','Herramientas de forja'],'Observador':['Catalejo','Linterna','Espejo pequeño'],'Peleador':['Guantes reforzados','Vendas','Protección de cuero'],'Persuasivo':['Ropa elegante','Sello personal','Regalo de cortesía'],'Superviviente':['Cantimplora','Pedernal','Manta de viaje'],'Tirador':['Arco','Carcaj','Flechas']},
    scifi:{'Atlético':['Arnés de movilidad','Calzado magnético','Suero hidratante'],'Conocedor de...':['Terminal portátil','Base de datos','Kit de análisis'],'Espadachín':['Hoja de energía','Empuñadura de repuesto','Funda magnética'],'Investigador':['Terminal de análisis','Grabador','Escáner de evidencias'],'Furtivo':['Traje de camuflaje','Silenciador de pasos','Herramienta de acceso'],'Intimidante':['Armadura táctica','Insignia de rango','Máscara amenazante'],'Liderazgo':['Comunicador de escuadra','Proyector de mapas','Identificador de mando'],'Maestro Chasquilla':['Multiherramienta técnica','Escáner de circuitos','Kit de reparación'],'Observador':['Sensor óptico','Visor de largo alcance','Detector de movimiento'],'Peleador':['Guantes de impacto','Protector corporal','Refuerzo de nudillos'],'Persuasivo':['Identificación profesional','Traductor universal','Obsequio diplomático'],'Superviviente':['Filtro de aire','Ración compacta','Manta térmica'],'Tirador':['Rifle de precisión','Mira','Cargador adicional']},
    horror:{'Atlético':['Linterna frontal','Calzado resistente','Cuerda'],'Conocedor de...':['Archivo de recortes','Libro especializado','Grabadora de voz'],'Espadachín':['Espada antigua','Vaina','Piedra de afilar'],'Investigador':['Libreta de evidencias','Cámara','Lupa'],'Furtivo':['Ropa oscura','Guantes','Herramientas de apertura'],'Intimidante':['Vestimenta amenazante','Máscara inquietante','Objeto perturbador'],'Liderazgo':['Radio portátil','Plano del lugar','Silbato'],'Maestro Chasquilla':['Caja de herramientas','Alicates','Cinta aislante'],'Observador':['Linterna','Binoculares','Cámara compacta'],'Peleador':['Vendas','Guantes resistentes','Protección improvisada'],'Persuasivo':['Documentos de identidad','Grabadora','Objeto de confianza'],'Superviviente':['Botiquín','Agua embotellada','Manta'],'Tirador':['Arma a distancia apropiada','Linterna de montaje','Munición']},
    modern:{'Atlético':['Ropa deportiva','Zapatillas','Botella de agua'],'Conocedor de...':['Manual profesional','Computador portátil','Herramienta de medición'],'Espadachín':['Espada deportiva','Protección de entrenamiento','Bolso de transporte'],'Investigador':['Libreta','Grabadora','Cámara'],'Furtivo':['Ropa discreta','Guantes','Herramienta de apertura'],'Intimidante':['Vestimenta formal','Credencial de autoridad','Accesorio intimidante'],'Liderazgo':['Teléfono','Agenda de contactos','Presentación o plano'],'Maestro Chasquilla':['Caja de herramientas','Multímetro','Taladro'],'Observador':['Cámara','Binoculares','Linterna'],'Peleador':['Guantes de entrenamiento','Vendas','Protector bucal'],'Persuasivo':['Tarjetas de presentación','Teléfono','Obsequio de cortesía'],'Superviviente':['Botiquín','Botella de agua','Manta de emergencia'],'Tirador':['Equipo de tiro deportivo','Protección ocular','Protección auditiva']},
    postapoc:{'Atlético':['Botas resistentes','Cuerda','Mochila ligera'],'Conocedor de...':['Manual deteriorado','Cuaderno de apuntes','Herramienta especializada'],'Espadachín':['Machete','Piedra de afilar','Funda reforzada'],'Investigador':['Mapa usado','Libreta','Lupa improvisada'],'Furtivo':['Ropa de camuflaje','Máscara antipolvo','Herramienta de apertura'],'Intimidante':['Armadura improvisada','Trofeo amenazador','Emblema de banda'],'Liderazgo':['Radio reparada','Mapa de rutas','Silbato'],'Maestro Chasquilla':['Llave inglesa','Alicates','Piezas reutilizables'],'Observador':['Prismáticos','Espejo de señales','Linterna'],'Peleador':['Guantes reforzados','Vendas','Protección artesanal'],'Persuasivo':['Mercancía de trueque','Credencial antigua','Objeto de intercambio'],'Superviviente':['Cantimplora','Filtro de agua','Manta térmica'],'Tirador':['Arma a distancia apropiada','Mira artesanal','Munición']}
  };

  const APPROACH_DESCRIPTIONS: Record<string, { long: string; short: string }> = {
    Tenacidad: {
      long: 'Representa la resistencia física y mental, la determinación y la capacidad de soportar presión. Se utiliza para aguantar dolor, cansancio, privaciones o situaciones extremas, mantener el esfuerzo pese a las dificultades y no ceder ante amenazas, sufrimiento o adversidad.',
      short: 'Resistir, soportar presión y mantener la determinación.'
    },
    Disciplina: {
      long: 'Representa la capacidad de controlar conscientemente las propias emociones, impulsos y acciones. Se utiliza para mantener la compostura bajo presión, contener una reacción, sostener la concentración, seguir un plan y actuar con precisión sin dejarse dominar por el miedo, la ira o las distracciones.',
      short: 'Controlar las emociones, los impulsos y las propias acciones.'
    },
    Ingenio: {
      long: 'Representa la inteligencia práctica y la capacidad de comprender situaciones y encontrar soluciones. Se utiliza para deducir, investigar, recordar información útil, detectar patrones, relacionar indicios, improvisar estrategias y resolver problemas mediante el razonamiento.',
      short: 'Razonar, deducir y encontrar soluciones.'
    },
    Instinto: {
      long: 'Representa la capacidad de reaccionar de manera inmediata ante lo que sucede, guiándose por los reflejos y la percepción espontánea. Se utiliza para responder a peligros repentinos, esquivar, anticipar movimientos, actuar sin deliberar y aprovechar una oportunidad antes de que desaparezca.',
      short: 'Reaccionar de inmediato y actuar por reflejo.'
    }
  };
  const TRAIT_DESCRIPTIONS: Record<string, { long: string; short: string }> = {
    'Atlético': {
      long: 'Tienes una buena condición física y sabes aprovechar tu fuerza, resistencia y coordinación. Este Rasgo resulta útil al correr, saltar, trepar, nadar, mantener esfuerzos físicos prolongados o superar obstáculos que exigen preparación corporal.',
      short: 'Aprovechar tu condición física para superar desafíos corporales.'
    },
    'Conocedor de...': {
      long: 'Posees conocimientos y experiencia en un campo específico que defines al elegir el Rasgo. Puedes reconocer elementos propios de esa materia, comprender información especializada, recordar procedimientos y resolver problemas relacionados con ese ámbito.',
      short: 'Aplicar conocimientos y experiencia en el campo que definiste.'
    },
    'Espadachín': {
      long: 'Tienes entrenamiento y experiencia en el uso de espadas. Sabes manejar este tipo de arma, medir distancias, encontrar aperturas y aprovechar sus características en un enfrentamiento o en otras situaciones donde sea relevante tu dominio de la espada.',
      short: 'Usar espadas con técnica y experiencia.'
    },
    'Investigador': {
      long: 'Sigues pistas, interrogas testigos, comparas declaraciones, descubres mentiras y conectas indicios.',
      short: 'Seguir pistas, relacionar indicios y reconstruir hechos.'
    },
    'Furtivo': {
      long: 'Sabes evitar llamar la atención y desplazarte sin ser detectado. Puedes ocultarte, moverte en silencio, aprovechar sombras y coberturas, infiltrarte o pasar inadvertido cuando la situación permite actuar con discreción.',
      short: 'Ocultarte, infiltrarte y actuar sin llamar la atención.'
    },
    'Intimidante': {
      long: 'Proyectas una presencia amenazante y sabes utilizarla para imponer respeto o temor. Puedes presionar a otros mediante tu actitud, reputación, aspecto o palabras, haciendo evidente que enfrentarte o contrariarte puede tener consecuencias.',
      short: 'Imponer temor o presión mediante tu presencia.'
    },
    'Liderazgo': {
      long: 'Sabes organizar, dirigir y coordinar a otras personas. Puedes transmitir instrucciones, mantener unido a un grupo, distribuir responsabilidades, tomar la iniciativa y orientar los esfuerzos colectivos hacia un objetivo común.',
      short: 'Dirigir, coordinar y mantener unido a un grupo.'
    },
    'Maestro Chasquilla': {
      long: 'Tienes habilidad práctica para reparar, adaptar, montar y construir cosas con los materiales y herramientas disponibles. Puedes improvisar arreglos, comprender mecanismos sencillos y encontrar soluciones manuales cuando no cuentas con el equipo ideal.',
      short: 'Reparar, adaptar e improvisar soluciones prácticas.'
    },
    'Observador': {
      long: 'Percibes detalles fuera de lugar y detectas movimientos, sonidos o señales que otros pasan por alto. Observas lo que ocurre, pero no interpretas indicios ni reconstruyes hechos: eso corresponde a Investigador.',
      short: 'Detectar detalles, movimientos, sonidos y señales.'
    },
    'Peleador': {
      long: 'Tienes experiencia enfrentándote físicamente a otras personas, especialmente en combate cuerpo a cuerpo. Sabes golpear, forcejear, derribar, defenderte y aprovechar tu cuerpo en una pelea sin depender necesariamente de armas.',
      short: 'Enfrentarte a otros cuerpo a cuerpo.'
    },
    'Persuasivo': {
      long: 'Sabes comunicarte para convencer, negociar y conseguir la cooperación de otras personas. Puedes argumentar, generar confianza, presentar propuestas de manera convincente y adaptar tu discurso a lo que le importa a tu interlocutor.',
      short: 'Convencer, negociar y conseguir la cooperación de otros.'
    },
    'Sanador': {
      long: 'Sabes atender heridas, estabilizar a personas, reconocer síntomas y aplicar cuidados. Puedes prestar primeros auxilios y tratar lesiones dentro de tus conocimientos; los procedimientos complejos requieren instrumental y suministros adecuados.',
      short: 'Atender heridas, estabilizar y aplicar cuidados.'
    },
    'Superviviente': {
      long: 'Sabes desenvolverte en entornos difíciles y cubrir necesidades básicas cuando faltan comodidades o recursos. Puedes orientarte, encontrar refugio, reconocer peligros naturales, conseguir recursos y tomar precauciones para mantenerte a salvo.',
      short: 'Orientarte y mantenerte a salvo en entornos difíciles.'
    },
    'Tirador': {
      long: 'Tienes práctica con armas a distancia y sabes apuntar, calcular trayectorias y elegir el momento adecuado para disparar o lanzar. Este Rasgo representa tu experiencia al atacar objetivos que se encuentran fuera del alcance cuerpo a cuerpo.',
      short: 'Apuntar y atacar con armas a distancia.'
    }
  };
  const EQUIPMENT: Record<string, string[]> = {
    'Atlético': ['Cuerda', 'Guantes de agarre', 'Botella de agua'],
    'Conocedor de...': ['Cuaderno de referencia', 'Instrumento de medición', 'Kit básico de trabajo'],
    'Espadachín': ['Espada', 'Escudo', 'Vaina'],
    'Furtivo': ['Capa con capucha', 'Ropa oscura', 'Herramientas de apertura sencillas'],
    'Intimidante': ['Vestimenta intimidante', 'Insignia o símbolo de autoridad', 'Accesorio amenazante'],
    'Maestro Chasquilla': ['Juego de herramientas manuales', 'Alicates', 'Cinta métrica'],
    'Observador': ['Lupa', 'Linterna', 'Espejo de inspección'],
    'Peleador': ['Guantes de combate', 'Vendas para las manos', 'Protector corporal ligero'],
    'Persuasivo': ['Vestimenta apropiada para negociar', 'Documento o credencial de presentación', 'Objeto de intercambio o cortesía'],
    'Sanador': ['Botiquín', 'Vendas y apósitos', 'Instrumental médico básico'],
    'Tirador': ['Arco', 'Carcaj', 'Flechas'],
    'Investigador': ['Libreta de notas', 'Lápiz', 'Lupa'],
    'Liderazgo': ['Insignia de autoridad', 'Silbato', 'Mapa del grupo'],
    'Superviviente': ['Cantimplora', 'Pedernal y yesca', 'Manta de viaje']
  };

  type Item = { id: number; name: string; trait: string };
  type Character = {
    name: string; archetype: string; concept: string; age: string; appearance: string; experience: string; notes: string; portrait?: string;
    approaches: Record<string, number>; traits: string[]; inventory: Item[]; customTraits?: Record<string, string>;
    will: number; maxWill: number; created: boolean;
  };
  const blankCharacter = (): Character => ({
    name: '', archetype: '', concept: '', age: '', appearance: '', experience: '', notes: '', portrait: '',
    approaches: { Tenacidad: 0, Disciplina: 0, Instinto: 0, Ingenio: 0 },
    traits: [], inventory: [], customTraits: {}, will: 4, maxWill: 4, created: false
  });

  function normalizeApproaches(value: any): Record<string, number> {
    const source = value && typeof value === 'object' ? value : {};
    return {
      Tenacidad: Number(source.Tenacidad) || 0,
      Disciplina: Number(source.Disciplina ?? source.Control) || 0,
      Instinto: Number(source.Instinto ?? source.Rapidez) || 0,
      Ingenio: Number(source.Ingenio ?? source.Astucia) || 0
    };
  }

  let character: Character = blankCharacter();
  let loaded = false;
  let step = 0;
  let nameStyle = 'fantasy';
  let nameGender = 'masculine';
  $: nameOptions = getNameOptions(nameStyle, nameGender);
  function generateRandomName() {
    const surnames = getSurnameOptions(nameStyle);
    if (!nameOptions.length || !surnames.length) return;
    const firstName = nameOptions[Math.floor(Math.random() * nameOptions.length)];
    const surname = surnames[Math.floor(Math.random() * surnames.length)];
    character.name = `${firstName} ${surname}`;
    updateCharacter();
  }
  let conceptGenre = 'fantasy';
  $: conceptOptions = getConceptOptions(conceptGenre);
  let appearanceAge: AppearanceAge = 'young';
  let appearanceGender: AppearanceGender = 'male';
  function syncAppearanceAge() {
    character.age = APPEARANCE_AGES.find((age) => age.value === appearanceAge)?.label || '';
  }
  function generateRandomAppearance() {
    character.appearance = getRandomAppearance(appearanceAge, appearanceGender);
    updateCharacter();
  }
  function generateRandomConcept() {
    if (!conceptOptions.length) return;
    character.concept = conceptOptions[Math.floor(Math.random() * conceptOptions.length)];
  }
  let approachDraft: Record<string, number> = { Tenacidad: 0, Disciplina: 0, Instinto: 0, Ingenio: 0 };
  let traitDraft = '';
  let customTraitField = '';
  let customTraitDescription = '';
  let equipmentDraft: string[] = [];
  let editingCharacter = false;
  let activeTab = 'hoja';
  let gmTracker: any = { players: {}, conflict: { active: false, danger: 'Bajo', resistance: null } };
  let conflictActive = false;
  let conflictDanger = 'Bajo';
  let singleRollRisk: { id: string; danger: string } | null = null;
  let gmLoaded = false;
  type GmNpc = { genre: GmNpcGenre; gender: 'male' | 'female'; name: string; appearance: string; personality: string; portrait?: string };
  let gmNpcCharacters: GmNpc[] = [];
  let selectedGmNpcGenre: GmNpcGenre = 'fantasy';
  let selectedGmNpcGender: 'male' | 'female' = 'male';
  let gmNpcNotes = '';
  let sharedGmNpcs: Array<{ index: number; npc: GmNpc }> = [];
  let selectedGenre = 'fantasy';
  let sessionStarted = false;
  let linesVeils: { lines: string; veils: string } = { lines: '', veils: '' };
  let playerNotes = '';
  let playerNotesStorageKey = '';
  let visibleStates: string[] = [];
  let visibleEffortCoins = 3;
  let visibleConflictActive = false;
  let effortDiceBonus = 0;
  let rollHelp = false;
  let selectedPlayerId = '';
  let selectedApproach = '';
  let sheetApproachSelected = false;
  let selectedTrait = '';
  let selectedState = '';
  let rollModifier = 'normal';
  let lastWillSyncRequestId = '';
  let lastRoll: { dice: number[]; kept: number; pool: number; result: string; critical: boolean; notation?: string; summary?: string; approach?: string; retryNotation?: string; retryPool?: number } | null = null;
  let rollToast: { text: string; type: 'success' | 'consequence' | 'failure' } | null = null;
  let rollToastTimer: ReturnType<typeof setTimeout> | null = null;
  let conflictToast: { title: string; detail: string; type: 'victory-decisive' | 'victory-resistance' | 'defeat' } | null = null;
  let conflictToastTimer: ReturnType<typeof setTimeout> | null = null;
  let rollHistory: Array<{ id: string; timestamp: number; approach: string; dice: number[]; kept: number; result: string; critical: boolean; notation: string }> = [];
  let rollHistoryKey = '';
  let dicePlusError = '';
  let pendingDiceRoll: { rollId: string; pool: number; notation: string; approach: string; effortReroll: boolean; conflictActive: boolean; danger: string; singleRiskId?: string } | null = null;

  function savePlayerNotes(event: Event) {
    playerNotes = (event.currentTarget as HTMLTextAreaElement).value;
    if (playerNotesStorageKey) localStorage.setItem(playerNotesStorageKey, playerNotes);
    if (OBR.isAvailable) {
      OBR.player.setMetadata({ [PLAYER_NOTES_KEY]: playerNotes }).catch((error) => {
        console.error('No se pudieron guardar las notas del jugador en Owlbear:', error);
      });
    }
  }

  function resetSheetRollSelection() {
    selectedApproach = '';
    sheetApproachSelected = false;
    selectedTrait = '';
    rollHelp = false;
  }

  $: approachTotal = APPROACHES.reduce((sum, name) => sum + (Number(approachDraft[name]) || 0), 0);
  $: approachValid = approachTotal === 4 && APPROACHES.every(name => {
    const value = Number(approachDraft[name]) || 0;
    const fixed = ARCHETYPES[character.archetype]?.approaches[name] || 0;
    return value >= 0 && value <= 2 && (fixed === 0 || value === 1);
  });
  $: myPlayer = $PartyStore.find(p => p.id === $currentPlayerId);
  // El rol llega de forma asíncrona desde Owlbear. Asegura una pestaña válida al cambiar de rol.
  $: if ($isGM && activeTab !== 'gm' && activeTab !== 'reglamento' && activeTab !== 'lineas-velos' && activeTab !== 'pnj') activeTab = 'gm';
  $: if (!$isGM && activeTab === 'gm') activeTab = 'hoja';
  $: partyMembers = $PartyStore.filter(p => p.role !== 'GM' && getPlayerCharacter(p)?.created === true);
  $: if ($isGM && partyMembers.length && !partyMembers.some(p => p.id === selectedPlayerId)) selectedPlayerId = partyMembers[0].id;
  $: selectedPlayer = partyMembers.find(p => p.id === selectedPlayerId);
  $: selectedCharacter = selectedPlayer?.metadata?.[DATA_KEY] as Character;
  $: createdCharacterCount = partyMembers.filter(p => getPlayerCharacter(p)?.created).length;
  $: conflictParticipantIds = Array.isArray(gmTracker.conflict?.participantIds) ? gmTracker.conflict.participantIds : partyMembers.map(player => player.id);
  $: conflictExemptIds = Array.isArray(gmTracker.conflict?.exemptIds) ? gmTracker.conflict.exemptIds : [];
  $: conflictParticipants = partyMembers.filter(player => conflictParticipantIds.includes(player.id) && !conflictExemptIds.includes(player.id));
  $: initialConflictResistance = conflictParticipants.length * 2;
  $: conflictRoundsComplete = conflictParticipants.length > 0 && conflictParticipants.every(player => Number(gmTracker.conflict?.rollCounts?.[player.id] || 0) >= 2);
  $: if ($isGM && gmTracker.conflict?.active && conflictParticipants.length > 0 && conflictParticipants.every((player) => (Number(getPlayerCharacter(player)?.will) || 0) <= 0)) resolveConflict('defeat');


  function traitLabel(trait: string, genre: string = selectedGenre): string {
    const base = trait.startsWith('Conocedor de ') ? 'Conocedor de...' : trait;
    const label = GENRE_TRAIT_LABELS[genre]?.[base] || base;
    return trait.startsWith('Conocedor de ') ? label.replace(/\.\.\.$/, '') + ' ' + trait.slice('Conocedor de '.length) : label;
  }
  function knowledgeOptions(genre: string = selectedGenre): string[] { return KNOWLEDGE_BY_GENRE[genre] || KNOWLEDGE_BY_GENRE.fantasy; }
  function equipmentForTrait(trait: string): string[] {
    const base = trait.startsWith('Conocedor de ') ? 'Conocedor de...' : trait;
    return GENRE_EQUIPMENT[selectedGenre]?.[base] || EQUIPMENT[base] || ['', '', ''];
  }
  // Presenta el mismo objeto de equipo con el nombre de la ambientación activa.
  // Los nombres personalizados no se alteran; solo se traducen los objetos sugeridos por el sistema.
  function equipmentDisplayName(item: Item, genre: string = selectedGenre): string {
    const base = item.trait.startsWith('Conocedor de ') ? 'Conocedor de...' : item.trait;
    const matchingSets = [EQUIPMENT[base] || [], ...Object.values(GENRE_EQUIPMENT).map((genre) => genre[base] || [])];
    for (const set of matchingSets) {
      const index = set.indexOf(item.name);
      if (index >= 0) return GENRE_EQUIPMENT[genre]?.[base]?.[index] || item.name;
    }
    return item.name;
  }
  async function changeGenre(genre: string) {
    if (!GENRES.some(item => item.id === genre)) return;
    selectedGenre = genre;
    try { if (OBR.isAvailable) await OBR.room.setMetadata({ [GENRE_KEY]: genre }); }
    catch (error) { console.error('No se pudo guardar la ambientación', error); }
  }

  async function startNewSession() {
    if (!$isGM || !OBR.isAvailable) return;
    if (!confirm('¿Iniciar una nueva sesión? Todas las fichas recuperarán 4 puntos de Voluntad, eliminarán sus Estados y recibirán 3 monedas de esfuerzo.')) return;
    try {
      const players = await OBR.party.getPlayers();
      players.filter((player: any) => player.role !== 'GM').forEach((player: any) => {
        const tracker = playerTracker(player.id);
        tracker.states = [];
        tracker.effortCoins = 3;
      });
      Object.values(gmTracker.players || {}).forEach((tracker: any) => {
        tracker.states = [];
        tracker.effortCoins = 3;
      });
      saveGmTracker();
      await OBR.broadcast.sendMessage(SESSION_RESET_CHANNEL, {
        action: 'RESET_SESSION',
        requestedAt: Date.now()
      }, { destination: 'ALL' });
      await OBR.room.setMetadata({ [SESSION_KEY]: { active: true, startedAt: Date.now() } });
      sessionStarted = true;
    } catch (error) {
      console.error('No se pudo iniciar la sesión', error);
    }
  }

  function clone<T>(value: T): T { return JSON.parse(JSON.stringify(value)); }
  function loadRollHistory() {
    if (!rollHistoryKey) return;
    try {
      const saved = JSON.parse(localStorage.getItem(rollHistoryKey) || '[]');
      rollHistory = Array.isArray(saved) ? saved.slice(0, 50) : [];
    } catch { rollHistory = []; }
  }
  function saveRollHistory() {
    if (!rollHistoryKey) return;
    try { localStorage.setItem(rollHistoryKey, JSON.stringify(rollHistory.slice(0, 50))); }
    catch (error) { console.error('No se pudo guardar el registro de tiradas', error); }
  }
  function recordRoll(roll: { approach: string; notation: string }, dice: number[], kept: number, result: string, critical: boolean) {
    const entry = {
      id: `roll_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(), approach: roll.approach, dice: [...dice], kept, result, critical, notation: roll.notation
    };
    rollHistory = [entry, ...rollHistory].slice(0, 50);
    saveRollHistory();
  }
  function clearRollHistory() {
    if (!rollHistory.length) return;
    if (!window.confirm('¿Borrar todo el registro de tiradas?')) return;
    rollHistory = [];
    saveRollHistory();
  }
  function resultDescription(result: string) {
    if (result === 'Éxito con consecuencia') return 'Tienes éxito en lo que intentaste, pero algo empeora o surge una complicación.';
    if (result === 'Éxito limpio' || result === 'Éxito crítico') return 'Consigues lo que intentaste sin sufrir una consecuencia adicional.';
    if (result === 'Fracaso') return 'No consigues lo que intentaste y la situación puede empeorar.';
    return '';
  }
  function getStoredCharacter(): Character {
    try {
      const raw = localStorage.getItem('mimprov-character-v1');
      if (!raw) return blankCharacter();
      const saved = JSON.parse(raw);
      return { ...blankCharacter(), ...saved, approaches: normalizeApproaches(saved.approaches) };
    } catch { return blankCharacter(); }
  }
  function saveLocalCharacter() {
    localStorage.setItem('mimprov-character-v1', JSON.stringify(character));
  }
  let saveTimer: any;
  function publishCharacter() {
    saveLocalCharacter();
    if (!OBR.isAvailable || !loaded || !$currentPlayerId || $isGM) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try { await OBR.player.setMetadata({ [DATA_KEY]: clone(character) }); }
      catch (error) { console.error('No se pudo sincronizar la ficha MIMPROV', error); }
    }, 180);
  }
  function updateCharacter() { character = clone(character); publishCharacter(); }

  async function uploadCharacterPortrait(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (!file.type.startsWith('image/')) throw new Error('Selecciona un archivo de imagen.');
      const sourceUrl = URL.createObjectURL(file);
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('No se pudo leer la imagen.'));
        image.src = sourceUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No se pudo procesar la imagen.');
      const cropSize = Math.min(image.naturalWidth, image.naturalHeight);
      const sx = (image.naturalWidth - cropSize) / 2;
      const sy = (image.naturalHeight - cropSize) / 2;
      context.drawImage(image, sx, sy, cropSize, cropSize, 0, 0, 512, 512);
      character.portrait = canvas.toDataURL('image/webp', 0.86);
      URL.revokeObjectURL(sourceUrl);
      updateCharacter();
    } catch (error) {
      console.error('No se pudo cargar el retrato del personaje', error);
      alert(error instanceof Error ? error.message : 'No se pudo procesar la imagen.');
    } finally {
      input.value = '';
    }
  }

  function removeCharacterPortrait() {
    character.portrait = '';
    updateCharacter();
  }



  function exportCharacter() {
    const data = JSON.stringify({ format: 'MIMPROV-character', version: 2, character, states: visibleStates || [] }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = (character.name || 'personaje-mimprov').trim().replace(/[^a-z0-9_-]+/gi, '-').toLowerCase() + '.json';
    link.click();
    URL.revokeObjectURL(url);
  }
  async function importCharacter(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = parsed?.format === 'MIMPROV-character' ? parsed.character : parsed;
      if (!incoming || typeof incoming !== 'object' || !incoming.approaches || !Array.isArray(incoming.traits) || !Array.isArray(incoming.inventory)) {
        throw new Error('El archivo no contiene una ficha MIMPROV válida.');
      }
      const normalizedInventory = incoming.inventory.map((item: any, index: number) => ({
        id: Number(item?.id) || Date.now() + index,
        name: String(item?.name ?? '').trim(),
        trait: String(item?.trait ?? 'Personal')
      })).filter((item: Item) => item.name);
      character = {
        ...blankCharacter(),
        ...incoming,
        approaches: normalizeApproaches(incoming.approaches),
        traits: incoming.traits.map((trait: any) => String(trait)),
        inventory: normalizedInventory,
        will: Math.max(0, Math.min(4, Number(incoming.will ?? 4))),
        maxWill: 4,
        created: true
      };
      approachDraft = { ...character.approaches };
      visibleStates = Array.isArray(parsed?.states) ? parsed.states.filter((state: string) => STATES.some(item => item.name === state)) : [];
      updateCharacter();
      editingCharacter = false;
      step = 0;
      if (OBR.isAvailable) {
        await OBR.player.setMetadata({ [DATA_KEY]: clone(character) });
        const roomMetadata = await OBR.room.getMetadata();
        const allStates = { ...(roomMetadata?.[STATE_KEY] || {}) };
        allStates[$currentPlayerId] = [...visibleStates];
        await OBR.room.setMetadata({ [STATE_KEY]: allStates });
      }
    } catch (error) {
      console.error('No se pudo importar la ficha MIMPROV', error);
      alert('No se pudo importar el archivo. Selecciona una exportación JSON de MIMPROV.');
    } finally {
      input.value = '';
    }
  }
  $: selectedApproachScore = Number(character.approaches?.[selectedApproach] || 0);
  $: selectedTraitBonus = selectedTrait && character.traits.includes(selectedTrait) ? 1 : 0;
  $: selectedState = visibleStates.find((stateName) => {
    const state = STATES.find((item) => item.name === stateName);
    return !!state && (state.enfoque === selectedApproach || state.enfoque === 'Todos');
  }) || '';
  $: selectedStatePenalty = selectedState ? 1 : 0;
  $: displayedStates = [...visibleStates.filter((stateName) => stateName !== 'Incapacitado' && stateName !== 'Abrumado'), ...(Number(character.will) <= 0 ? ['Abrumado'] : [])];
  $: characterApproachTotal = APPROACHES.reduce((sum, name) => sum + (Number(character.approaches?.[name]) || 0), 0);
  $: characterApproachesValid = characterApproachTotal === 4 && APPROACHES.every(name => {
    const value = Number(character.approaches?.[name]) || 0;
    const fixed = ARCHETYPES[character.archetype]?.approaches[name] || 0;
    return value >= 0 && value <= 2 && (fixed === 0 || value === 1);
  });
  $: inventoryValid = character.traits.length === 4 && character.traits.every(trait => {
    const items = character.inventory.filter(item => item.trait === trait);
    return items.length === 3 && items.every(item => typeof item.name === 'string' && item.name.trim().length > 0);
  }) && character.inventory.filter(item => item.trait === 'Personal').every(item => typeof item.name === 'string' && item.name.trim().length > 0);
  $: helpDiceBonus = rollHelp && selectedTraitBonus > 0 ? 1 : 0;
  $: baseDicePool = selectedApproachScore + selectedTraitBonus + helpDiceBonus - selectedStatePenalty;
  $: dicePool = baseDicePool + effortDiceBonus + (rollModifier === 'advantage' ? 1 : rollModifier === 'disadvantage' ? -1 : 0);
  $: forcedLowRoll = Number(character.will) <= 0;
  $: diceNotation = forcedLowRoll || dicePool <= 0 ? '2d6kl1' : `${dicePool}d6kh1`;

  async function checkDicePlusReady(): Promise<boolean> {
    const requestId = `mimprov_ready_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return new Promise((resolve) => {
      const unsubscribe = OBR.broadcast.onMessage('dice-plus/isReady', (event) => {
        const data = event.data as any;
        if (data?.ready === true && data.requestId === requestId) {
          unsubscribe();
          resolve(true);
        }
      });
      OBR.broadcast.sendMessage('dice-plus/isReady', { requestId, timestamp: Date.now() }, { destination: 'ALL' })
        .catch(() => { unsubscribe(); resolve(false); });
      setTimeout(() => { unsubscribe(); resolve(false); }, 1500);
    });
  }

  async function sendDiceRoll(notation: string, pool: number, approach: string, effortReroll = false, retryNotation = notation, retryPool = pool) {
    if (!OBR.isAvailable || !loaded || pendingDiceRoll) return;
    dicePlusError = '';
    try {
      const rollId = `mimprov_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      pendingDiceRoll = {
        rollId, pool, notation, approach, effortReroll, retryNotation, retryPool,
        conflictActive: conflictActive || !!singleRollRisk, danger: singleRollRisk?.danger || conflictDanger,
        singleRiskId: singleRollRisk?.id
      };
      if (singleRollRisk) visibleConflictActive = true;
      lastRoll = { dice: [], kept: 0, pool, result: effortReroll ? 'Repitiendo todos los dados…' : 'Tirando en Dice+…', critical: false, notation };
      await OBR.broadcast.sendMessage('dice-plus/roll-request', {
        rollId,
        playerId: await OBR.player.getId(),
        playerName: await OBR.player.getName(),
        rollTarget: 'everyone',
        diceNotation: notation + ' # MIMPROV',
        showResults: false,
        timestamp: Date.now(),
        source: DICE_PLUS_SOURCE
      }, { destination: 'ALL' });
      setTimeout(() => {
        if (pendingDiceRoll?.rollId === rollId) {
          pendingDiceRoll = null;
          dicePlusError = 'Dice+ no respondió a la tirada. Comprueba que esté instalado y activo en esta sala.';
        }
      }, 12000);
    } catch (error) {
      console.error('No se pudo enviar la tirada a Dice+', error);
      pendingDiceRoll = null;
      const detail = error instanceof Error
        ? `${error.name}: ${error.message}`
        : (() => { try { return JSON.stringify(error); } catch { return String(error ?? 'Error desconocido'); } })();
      dicePlusError = `[MIMPROV 1.3.7] Error al enviar la solicitud a Dice+: ${detail || 'sin detalle'}.`;
    }
  }

  async function rollDice() {
    if (!sheetApproachSelected || !selectedApproach) return;
    if (!OBR.isAvailable || !loaded) {
      dicePlusError = 'Esta tirada necesita Owlbear Rodeo y la extensión Dice+.';
      return;
    }
    if (pendingDiceRoll) return;
    const retryPool = selectedApproachScore + selectedTraitBonus + helpDiceBonus + effortDiceBonus + (rollModifier === 'advantage' ? 1 : rollModifier === 'disadvantage' ? -1 : 0);
    const retryNotation = forcedLowRoll ? '2d6kl1' : retryPool <= 0 ? '2d6kl1' : `${retryPool}d6kh1`;
    await sendDiceRoll(diceNotation, dicePool, selectedApproach, false, retryNotation, retryPool);
    effortDiceBonus = 0;
  }

  async function spendEffort(mode: 'extra-die' | 'reroll') {
    if (visibleEffortCoins <= 0 || pendingDiceRoll) return false;
    if (mode === 'reroll' && (!lastRoll || !lastRoll.retryNotation || !Number.isFinite(lastRoll.retryPool))) return false;
    try {
      await OBR.broadcast.sendMessage(EFFORT_REQUEST_CHANNEL, {
        playerId: await OBR.player.getId(), mode, requestedAt: Date.now()
      }, { destination: 'ALL' });
      visibleEffortCoins = Math.max(0, visibleEffortCoins - 1);
      if (mode === 'extra-die') {
        effortDiceBonus = 1;
        dicePlusError = '';
      } else if (lastRoll) {
        dicePlusError = '';
        await sendDiceRoll(lastRoll.retryNotation!, lastRoll.retryPool!, lastRoll.approach || selectedApproach, true, lastRoll.retryNotation!, lastRoll.retryPool!);
      }
      return true;
    } catch (error) {
      console.error('No se pudo solicitar el gasto de una moneda de esfuerzo', error);
      dicePlusError = 'No se pudo registrar la moneda de esfuerzo con el narrador.';
      return false;
    }
  }

  function applyConflictFailure(active: boolean, danger: string) {
    if (!active) return;
    const willLoss: Record<string, number> = { Bajo: 1, Medio: 2, Alto: 3 };
    const loss = willLoss[danger] ?? 1;
    adjustWill(-loss);
  }

  function showRollNotification(result: string) {
    const type = result === 'Fracaso' ? 'failure' : result === 'Éxito con consecuencia' ? 'consequence' : 'success';
    const text = type === 'failure' ? '¡FALLO!' : type === 'consequence' ? '¡ÉXITO CON CONSECUENCIA!' : '¡ÉXITO!';
    rollToast = { text, type };
    if (rollToastTimer) clearTimeout(rollToastTimer);
    rollToastTimer = setTimeout(() => { rollToast = null; rollToastTimer = null; }, 3500);
  }

  function handleDicePlusResult(event: any) {
    const data = event.data as any;
    if (!pendingDiceRoll || data?.rollId !== pendingDiceRoll.rollId || !data.result) return;
    const roll = { ...pendingDiceRoll };
    const dice = (data.result.groups || []).flatMap((group: any) =>
      (group.dice || []).map((die: any) => Number(die.value)).filter((value: number) => Number.isFinite(value))
    );
    const keptDice = (data.result.groups || []).flatMap((group: any) =>
      (group.dice || []).filter((die: any) => die.kept !== false).map((die: any) => Number(die.value)).filter((value: number) => Number.isFinite(value))
    );
    const kept = keptDice.length ? (roll.notation.includes('kl1') ? Math.min(...keptDice) : Math.max(...keptDice)) : Number(data.result.totalValue);
    const critical = dice.filter((value: number) => value === 6).length >= 2;
    const failed = kept <= 3;
    const result = failed ? 'Fracaso' : kept <= 5 ? 'Éxito con consecuencia' : 'Éxito limpio';
    const finalResult = critical ? 'Éxito crítico' : result;
    lastRoll = {
      dice, kept, pool: roll.pool,
      result: finalResult,
      critical, notation: roll.notation, summary: data.result.rollSummary, approach: roll.approach,
      retryNotation: roll.retryNotation, retryPool: roll.retryPool
    };
    // El resultado se anuncia a toda la sala mediante un mensaje visual de sistema.
    pendingDiceRoll = null;
    if (roll.singleRiskId) {
      visibleConflictActive = false;
      OBR.broadcast.sendMessage(CONFLICT_ROLL_CHANNEL, { rollId: roll.rollId, riskId: roll.singleRiskId, playerId: $currentPlayerId }, { destination: 'ALL' }).catch((error) => console.error('No se pudo cerrar la tirada con riesgo', error));
    }
    resetSheetRollSelection();
    OBR.broadcast.sendMessage(ROLL_NOTICE_CHANNEL, { rollId: roll.rollId, result: finalResult }, { destination: 'ALL' }).catch((error) => console.error('No se pudo anunciar el resultado de la tirada', error));
    OBR.broadcast.sendMessage(CONFLICT_ROLL_CHANNEL, { rollId: roll.rollId, playerId: $currentPlayerId }, { destination: 'ALL' }).catch((error) => console.error('No se pudo registrar la tirada del conflicto', error));
    if (critical) {
      adjustWill(1);
      return;
    }
    if (!failed) return;
    applyConflictFailure(roll.conflictActive, roll.danger);
  }

  function handleDicePlusError(event: any) {
    const data = event.data as any;
    if (!pendingDiceRoll || data?.rollId !== pendingDiceRoll.rollId) return;
    dicePlusError = `Dice+ no pudo realizar la tirada: ${data.error || 'error desconocido'}`;
    pendingDiceRoll = null;
    visibleConflictActive = false;
  }

  onMount(() => {
    character = getStoredCharacter();
    if (OBR.isAvailable) {
      OBR.onReady(async () => {
        try {
          const role = await OBR.player.getRole();
          const roomId = OBR.room.id || 'default';
          const playerId = await OBR.player.getId();
          rollHistoryKey = `mimprov-roll-history-v1-${roomId}-${playerId}`;
          playerNotesStorageKey = `mimprov-player-notes-v1-${roomId}-${playerId}`;
          loadRollHistory();
          const savedNotes = localStorage.getItem(playerNotesStorageKey);
          if (savedNotes !== null) playerNotes = savedNotes;
          const syncSharedNpcs = (metadata: any) => syncSharedGmNpcs(metadata);
          syncSharedNpcs(await OBR.room.getMetadata());
          OBR.room.onMetadataChange(syncSharedNpcs);
          const syncLinesVeils = (metadata: any) => {
            const shared = metadata?.[LINES_VEILS_KEY] || { lines: '', veils: '' };
            linesVeils = { lines: String(shared.lines || ''), veils: String(shared.veils || '') };
            const room = OBR.room.id;
            localStorage.setItem('mimprov-lines-veils-v1-' + room, JSON.stringify(linesVeils));
          };
          const syncGenre = (metadata: any) => { const genre = metadata?.[GENRE_KEY]; selectedGenre = GENRES.some(item => item.id === genre) ? genre : 'fantasy'; };
          syncGenre(await OBR.room.getMetadata());
          OBR.room.onMetadataChange(syncGenre);
          const syncSession = (metadata: any) => { sessionStarted = metadata?.[SESSION_KEY]?.active === true; };
          syncSession(await OBR.room.getMetadata());
          OBR.room.onMetadataChange(syncSession);
          const syncConflict = (metadata: any) => {
            const conflict = metadata?.[CONFLICT_KEY];
            visibleConflictActive = conflict?.active === true && Array.isArray(conflict.participantIds) && conflict.participantIds.includes(playerId) && !(conflict.exemptIds || []).includes(playerId);
          };
          syncConflict(await OBR.room.getMetadata());
          OBR.room.onMetadataChange(syncConflict);
          OBR.broadcast.onMessage(CONFLICT_SYNC_CHANNEL, async (event) => {
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((p: any) => p.connectionId === event.connectionId);
              if (!sender || sender.role !== 'GM') return;
              syncConflict({ [CONFLICT_KEY]: event.data });
            } catch (error) {
              console.error('No se pudo sincronizar el estado del conflicto', error);
            }
          });

          syncLinesVeils(await OBR.room.getMetadata());
          OBR.room.onMetadataChange(syncLinesVeils);
          OBR.broadcast.onMessage(LINES_VEILS_REQUEST_CHANNEL, async (event) => {
            if (role !== 'GM') return;
            const data = event.data as any;
            if (!data || !['lines', 'veils'].includes(data.field) || typeof data.value !== 'string') return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((p: any) => p.connectionId === event.connectionId);
              if (!sender || (sender.role !== 'PLAYER' && sender.role !== 'GM')) return;
              const current = (await OBR.room.getMetadata())?.[LINES_VEILS_KEY] || { lines: '', veils: '' };
              await OBR.room.setMetadata({ [LINES_VEILS_KEY]: { ...current, [data.field]: data.value.slice(0, 20000) } });
            } catch (error) {
              console.error('No se pudieron sincronizar las líneas y velos', error);
            }
          });
          if (role === 'PLAYER') {
            const metadata = await OBR.player.getMetadata();
            if (typeof metadata[PLAYER_NOTES_KEY] === 'string') {
              playerNotes = metadata[PLAYER_NOTES_KEY] as string;
              if (playerNotesStorageKey) localStorage.setItem(playerNotesStorageKey, playerNotes);
            }
            if (metadata[DATA_KEY]) {
              const incoming = metadata[DATA_KEY] as Character;
              character = { ...blankCharacter(), ...incoming, approaches: normalizeApproaches(incoming.approaches) };
              saveLocalCharacter();
            } else if (character.created) {
              await OBR.player.setMetadata({ [DATA_KEY]: clone(character) });
            }
          }
          if (role === 'PLAYER') {
            // Las fichas incompletas se reinician para que el arquetipo siempre se elija explícitamente.
            if (!character.created) {
              step = 0;
              character = blankCharacter();
              approachDraft = { Tenacidad: 0, Disciplina: 0, Instinto: 0, Ingenio: 0 };
              localStorage.removeItem('mimprov-character-v1');
              await OBR.player.setMetadata({ [DATA_KEY]: clone(character) });
            }
            const syncStates = (metadata: any) => {
              const allStates = metadata?.[STATE_KEY] || {};
              visibleStates = Array.isArray(allStates[$currentPlayerId]) ? allStates[$currentPlayerId].filter((stateName: string) => stateName !== 'Incapacitado' && stateName !== 'Abrumado').map((stateName: string) => stateName === 'Deprimido' ? 'Debilitado' : stateName) : [];
              const allOverexertion = metadata?.[OVEREXERTION_KEY] || {};
              visibleEffortCoins = Math.max(0, Math.min(3, Number(allOverexertion[$currentPlayerId] ?? 3) || 0));
              const conflict = metadata?.[CONFLICT_KEY] || {};
              conflictActive = conflict.active === true && (!Array.isArray(conflict.participantIds) || conflict.participantIds.includes($currentPlayerId)) && !(conflict.exemptIds || []).includes($currentPlayerId);
              conflictDanger = ['Bajo', 'Medio', 'Alto'].includes(conflict.danger) ? conflict.danger : 'Bajo';
              singleRollRisk = conflict.singleRollRisk?.active === true && typeof conflict.singleRollRisk.id === 'string'
                ? { id: conflict.singleRollRisk.id, danger: ['Bajo', 'Medio', 'Alto'].includes(conflict.singleRollRisk.danger) ? conflict.singleRollRisk.danger : 'Bajo' }
                : null;
              const modifiers = metadata?.[ROLL_MODIFIER_KEY] || {};
              rollModifier = ['advantage', 'disadvantage'].includes(modifiers[$currentPlayerId]) ? modifiers[$currentPlayerId] : 'normal';
              const willUpdates = metadata?.[WILL_SYNC_KEY] || {};
              const willUpdate = willUpdates[$currentPlayerId];
              if (willUpdate && Number.isFinite(Number(willUpdate.value)) && willUpdate.requestId !== lastWillSyncRequestId) {
                lastWillSyncRequestId = willUpdate.requestId;
                character = { ...character, will: Math.max(0, Math.min(Number(character.maxWill) || 4, Number(willUpdate.value))) };
                updateCharacter();
              }
            };
            syncStates(await OBR.room.getMetadata());
            OBR.room.onMetadataChange(syncStates);
            OBR.broadcast.onMessage(STATE_SYNC_CHANNEL, (event) => {
              const update = event.data as any;
              if (update?.states && $currentPlayerId in update.states) {
                const nextStates = update.states[$currentPlayerId];
                visibleStates = Array.isArray(nextStates) ? nextStates.filter((stateName: string) => stateName !== 'Incapacitado' && stateName !== 'Abrumado').map((stateName: string) => stateName === 'Deprimido' ? 'Debilitado' : stateName) : [];
              }
              if (update?.effortCoins && $currentPlayerId in update.effortCoins) visibleEffortCoins = Math.max(0, Math.min(3, Number(update.effortCoins[$currentPlayerId]) || 0));
              if (update?.rollModifiers && $currentPlayerId in update.rollModifiers) rollModifier = ['advantage', 'disadvantage'].includes(update.rollModifiers[$currentPlayerId]) ? update.rollModifiers[$currentPlayerId] : 'normal';
            });
            OBR.broadcast.onMessage(ROLL_MODIFIER_SYNC_CHANNEL, (event) => {
              const update = event.data as any;
              if (update?.playerId === $currentPlayerId && ['normal', 'advantage', 'disadvantage'].includes(update.modifier)) rollModifier = update.modifier;
            });
          }
          OBR.broadcast.onMessage(EFFORT_REQUEST_CHANNEL, async (event) => {
            if (role !== 'GM') return;
            const data = event.data as any;
            if (!data?.playerId || !['extra-die', 'reroll'].includes(data.mode)) return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((p: any) => p.connectionId === event.connectionId);
              if (!sender || sender.role !== 'PLAYER' || sender.id !== data.playerId) return;
              const tracker = playerTracker(sender.id);
              if (Number(tracker.effortCoins ?? (3 - (Number(tracker.overexertionUsed) || 0))) <= 0) return;
              tracker.effortCoins = Math.max(0, Number(tracker.effortCoins ?? (3 - (Number(tracker.overexertionUsed) || 0))) - 1);
              saveGmTracker();
            } catch (error) {
              console.error('No se pudo registrar la moneda de esfuerzo', error);
            }
          });
          OBR.broadcast.onMessage(CONFLICT_ROLL_CHANNEL, async (event) => {
            if (role !== 'GM') return;
            const data = event.data as any;
            if (!data?.rollId || !data?.playerId) return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((player: any) => player.connectionId === event.connectionId);
              if (!sender || sender.role !== 'PLAYER' || sender.id !== data.playerId) return;
              const conflict = gmTracker.conflict;
              if (data.riskId && conflict?.singleRollRisk?.active === true && conflict.singleRollRisk.id === data.riskId) {
                conflict.singleRollRisk = { ...conflict.singleRollRisk, active: false };
                saveGmTracker();
              }
              if (!conflict?.active || !Array.isArray(conflict.participantIds) || !conflict.participantIds.includes(sender.id)) return;
              if ((conflict.exemptIds || []).includes(sender.id)) return;
              if (!conflict.countedRollIds || typeof conflict.countedRollIds !== 'object') conflict.countedRollIds = {};
              if (conflict.countedRollIds[data.rollId]) return;
              conflict.countedRollIds[data.rollId] = true;
              if (!conflict.rollCounts || typeof conflict.rollCounts !== 'object') conflict.rollCounts = {};
              conflict.rollCounts[sender.id] = Math.min(2, Number(conflict.rollCounts[sender.id] || 0) + 1);
              if (conflictParticipants.length > 0 && conflictParticipants.every((player) => Number(conflict.rollCounts[player.id] || 0) >= 2)) resolveConflict('resistance');
              else saveGmTracker();
            } catch (error) {
              console.error('No se pudo contabilizar la ronda del conflicto', error);
            }
          });
          OBR.broadcast.onMessage(WILL_ADJUST_CHANNEL, async (event) => {
            if (role !== 'PLAYER') return;
            const data = event.data as any;
            if (data?.playerId !== $currentPlayerId || ![-1, 1].includes(data.delta)) return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((player: any) => player.connectionId === event.connectionId);
              if (!sender || sender.role !== 'GM') return;
              const maximum = Math.max(1, Number(character.maxWill) || 4);
              character = { ...character, will: Math.max(0, Math.min(maximum, Number.isFinite(Number(data.targetWill)) ? Number(data.targetWill) : (Number(character.will) || 0) + data.delta)) };
              updateCharacter();
            } catch (error) {
              console.error('No se pudo ajustar la Voluntad', error);
            }
          });
          OBR.broadcast.onMessage(SESSION_RESET_CHANNEL, async (event) => {
            if (role !== 'PLAYER' || (event.data as any)?.action !== 'RESET_SESSION') return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((player: any) => player.connectionId === event.connectionId);
              if (!sender || sender.role !== 'GM') return;
              character = { ...character, will: Math.max(1, Number(character.maxWill) || 4), maxWill: 4 };
              visibleStates = [];
              visibleEffortCoins = 3;
              resetSheetRollSelection();
              effortDiceBonus = 0;
              pendingDiceRoll = null;
              updateCharacter();
            } catch (error) {
              console.error('No se pudo restablecer la ficha al iniciar la sesión', error);
            }
          });
          OBR.broadcast.onMessage(REST_REQUEST_CHANNEL, async (event) => {
            if (role !== 'GM') return;
            const data = event.data as any;
            if (!data?.playerId) return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((p: any) => p.connectionId === event.connectionId);
              if (!sender || sender.role !== 'PLAYER' || sender.id !== data.playerId) return;
              // El descanso recupera Voluntad, pero no repone monedas de esfuerzo.
              saveGmTracker();
            } catch (error) {
              console.error('No se pudo registrar el descanso', error);
            }
          });
          OBR.broadcast.onMessage(DELETE_CHARACTER_CHANNEL, async (event) => {
            const data = event.data as any;
            if (!data) return;
            if (role === 'GM' && data.action === 'PLAYER_DELETE_REQUEST' && data.playerId) {
              try {
                const party = await OBR.party.getPlayers();
                const sender = party.find((p: any) => p.connectionId === event.connectionId);
                if (sender && sender.role === 'PLAYER' && sender.id === data.playerId) {
                  await deletePlayerCharacter(sender, true);
                }
              } catch (error) {
                console.error('No se pudo procesar la solicitud de eliminación', error);
              }
              return;
            }
            if (data.action !== 'DELETE_CHARACTER' || data.playerId !== $currentPlayerId) return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((p: any) => p.connectionId === event.connectionId);
              if (!sender || sender.role !== 'GM') return;
              character = blankCharacter();
              editingCharacter = false;
              step = 0;
              localStorage.removeItem('mimprov-character-v1');
              await OBR.player.setMetadata({ [DATA_KEY]: clone(character) });
            } catch (error) {
              console.error('No se pudo borrar la ficha del personaje', error);
            }
          });
                    OBR.broadcast.onMessage(ROLL_NOTICE_CHANNEL, (event) => {
            const notice = event.data as any;
            if (!notice?.rollId || !notice?.result) return;
            showRollNotification(String(notice.result));
          });
          OBR.broadcast.onMessage(CONFLICT_RESULT_CHANNEL, (event) => {
            const notice = event.data as any;
            if (!notice?.id || !notice?.type || !notice?.title) return;
            showConflictNotification(notice);
          });
          OBR.broadcast.onMessage(`${DICE_PLUS_SOURCE}/roll-result`, handleDicePlusResult);
          OBR.broadcast.onMessage(`${DICE_PLUS_SOURCE}/roll-error`, handleDicePlusError);
          loaded = true;
        } catch (error) {
          console.error('Error al cargar la ficha MIMPROV', error);
          loaded = true;
        }
      });
    } else {
      loaded = true;
    }
    if (OBR.isAvailable) {
      OBR.onReady(() => { loadGmTracker(); gmLoaded = true; });
    } else {
      loadGmTracker(); gmLoaded = true;
    }
  });

  function getRandomGmNpcName(genre: GmNpcGenre, gender: 'male' | 'female'): string {
    const genreConfig = GM_NPC_GENRES.find((item) => item.id === genre) || GM_NPC_GENRES[0];
    const nameGender = gender === 'male' ? 'masculine' : 'feminine';
    const firstNames = getNameOptions(genreConfig.nameStyle, nameGender);
    const surnames = getSurnameOptions(genreConfig.nameStyle);
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)] || 'Alex';
    const surname = surnames[Math.floor(Math.random() * surnames.length)] || 'Silva';
    return `${firstName} ${surname}`;
  }

  function getRandomGmNpcAppearance(gender: 'male' | 'female'): string {
    const appearanceGender: AppearanceGender = gender === 'female' ? 'female' : 'male';
    const age = APPEARANCE_AGES[Math.floor(Math.random() * APPEARANCE_AGES.length)].value;
    return getRandomAppearance(age, appearanceGender);
  }

  function createGmNpc(genre: GmNpcGenre, gender: 'male' | 'female' = selectedGmNpcGender): GmNpc {
    return {
      genre,
      gender,
      name: getRandomGmNpcName(genre, gender),
      appearance: getRandomGmNpcAppearance(gender),
      personality: getRandomGmNpcPersonality(genre)
    };
  }


  async function uploadGmNpcPortrait(index: number, event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (!file.type.startsWith('image/')) throw new Error('Selecciona un archivo de imagen.');
      const sourceUrl = URL.createObjectURL(file);
      try {
        const image = new Image();
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () => reject(new Error('No se pudo leer la imagen.'));
          image.src = sourceUrl;
        });
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('No se pudo procesar la imagen.');
        const cropSize = Math.min(image.naturalWidth, image.naturalHeight);
        const sx = (image.naturalWidth - cropSize) / 2;
        const sy = (image.naturalHeight - cropSize) / 2;
        context.drawImage(image, sx, sy, cropSize, cropSize, 0, 0, 512, 512);
        gmNpcCharacters[index].portrait = canvas.toDataURL('image/webp', 0.82);
      } finally {
        URL.revokeObjectURL(sourceUrl);
      }
      await saveGmNpc(index);
    } catch (error) {
      console.error('No se pudo cargar la imagen del PNJ', error);
      alert(error instanceof Error ? error.message : 'No se pudo procesar la imagen.');
    } finally {
      input.value = '';
    }
  }

  async function removeGmNpcPortrait(index: number) {
    if (!gmNpcCharacters[index]) return;
    gmNpcCharacters[index].portrait = '';
    await saveGmNpc(index);
  }

  function isGmNpcShared(index: number) {
    return sharedGmNpcs.some((entry) => entry.index === index);
  }

  let gmNpcShareBusy = false;

  async function toggleGmNpcShare(index: number) {
    if (!$isGM || !OBR.isAvailable || gmNpcShareBusy) return;
    const currentNpc = gmNpcCharacters[index];
    if (!currentNpc) return;
    gmNpcShareBusy = true;
    try {
      // Leer siempre el estado persistido más reciente para no perder otros PNJ
      // cuando se comparten varios seguidos.
      const metadata = await OBR.room.getMetadata();
      const current = Array.isArray(metadata?.[SHARED_GM_NPCS_KEY])
        ? metadata[SHARED_GM_NPCS_KEY] as Array<{ index: number; npc: GmNpc }>
        : [];
      const alreadyShared = current.some((entry) => entry.index === index);
      const next = alreadyShared
        ? current.filter((entry) => entry.index !== index)
        : [...current.filter((entry) => entry.index !== index), { index, npc: clone(currentNpc) }];
      await OBR.room.setMetadata({ [SHARED_GM_NPCS_KEY]: next });

      // Confirmar el valor escrito en Owlbear antes de actualizar los botones.
      const confirmedMetadata = await OBR.room.getMetadata();
      syncSharedGmNpcs(confirmedMetadata);
      const confirmed = Array.isArray(confirmedMetadata?.[SHARED_GM_NPCS_KEY])
        ? confirmedMetadata[SHARED_GM_NPCS_KEY] as Array<{ index: number; npc: GmNpc }>
        : [];
      const confirmedState = confirmed.some((entry) => entry.index === index);
      if (confirmedState !== !alreadyShared) {
        throw new Error('Owlbear no confirmó el cambio de estado del PNJ.');
      }
      await OBR.notification.show(
        alreadyShared ? 'PNJ eliminado de PNJ importantes.' : 'PNJ compartido con los jugadores.',
        'SUCCESS'
      );
    } catch (error) {
      console.error('No se pudo actualizar la lista de PNJ importantes', error);
      let detail = error instanceof Error ? error.message : String(error);
      await OBR.notification.show('No se pudo actualizar el PNJ: ' + detail.slice(0, 160), 'ERROR');
    } finally {
      gmNpcShareBusy = false;
    }
  }

  function syncSharedGmNpcs(metadata: any) {
    const shared = metadata?.[SHARED_GM_NPCS_KEY];
    sharedGmNpcs = Array.isArray(shared)
      ? shared.filter((entry: any) =>
          Number.isInteger(entry?.index) && entry.index >= 0 && entry.index < 5 &&
          typeof entry.npc?.name === 'string' &&
          typeof entry.npc?.appearance === 'string' &&
          typeof entry.npc?.personality === 'string'
        )
      : [];
  }

  async function saveGmNpc(index: number) {
    saveGmNpcCharacters();
    if (!$isGM || !OBR.isAvailable || !isGmNpcShared(index)) return;
    try {
      const metadata = await OBR.room.getMetadata();
      const current = Array.isArray(metadata?.[SHARED_GM_NPCS_KEY])
        ? metadata[SHARED_GM_NPCS_KEY] as Array<{ index: number; npc: GmNpc }>
        : [];
      if (!current.some((entry) => entry.index === index)) return;
      const next = current.map((entry) =>
        entry.index === index ? { index, npc: clone(gmNpcCharacters[index]) } : entry
      );
      await OBR.room.setMetadata({ [SHARED_GM_NPCS_KEY]: next });
      syncSharedGmNpcs(await OBR.room.getMetadata());
    } catch (error) {
      console.error('No se pudo sincronizar la edición del PNJ', error);
      await OBR.notification.show('No se pudieron sincronizar los cambios del PNJ.', 'ERROR');
    }
  }

  async function randomizeGmNpcField(index: number, field: 'name' | 'appearance' | 'personality') {
    const npc = gmNpcCharacters[index];
    if (!npc) return;
    if (field === 'name') npc.name = getRandomGmNpcName(npc.genre, npc.gender);
    else if (field === 'appearance') npc.appearance = getRandomGmNpcAppearance(npc.gender);
    else npc.personality = getRandomGmNpcPersonality(npc.genre);
    await saveGmNpc(index);
  }

  function updateLinesVeils(field: 'lines' | 'veils', value: string) {
    linesVeils = { ...linesVeils, [field]: value };
    if (!OBR.isAvailable) {
      localStorage.setItem('mimprov-lines-veils-local', JSON.stringify(linesVeils));
      return;
    }
    if ($isGM) {
      OBR.room.setMetadata({ [LINES_VEILS_KEY]: { ...linesVeils } }).catch((error) => console.error('No se pudieron guardar las líneas y velos', error));
    } else {
      OBR.broadcast.sendMessage(LINES_VEILS_REQUEST_CHANNEL, { field, value }).catch((error) => console.error('No se pudo enviar el cambio de líneas y velos', error));
    }
  }

  function loadGmNpcNotes() {
    const room = OBR.isAvailable ? OBR.room.id : 'local';
    gmNpcNotes = localStorage.getItem('mimprov-gm-npc-notes-v1-' + room) || '';
  }

  function saveGmNpcNotes() {
    const room = OBR.isAvailable ? OBR.room.id : 'local';
    localStorage.setItem('mimprov-gm-npc-notes-v1-' + room, gmNpcNotes);
  }

  function saveGmNpcCharacters() {
    const room = OBR.isAvailable ? OBR.room.id : 'local';
    localStorage.setItem('mimprov-gm-npcs-v2-' + room, JSON.stringify(gmNpcCharacters));
    localStorage.setItem('mimprov-gm-npc-genre-v1-' + room, selectedGmNpcGenre);
    localStorage.setItem('mimprov-gm-npc-gender-v1-' + room, selectedGmNpcGender);
  }

  function loadGmNpcCharacters() {
    const room = OBR.isAvailable ? OBR.room.id : 'local';
    const key = 'mimprov-gm-npcs-v2-' + room;
    try {
      const savedGenre = localStorage.getItem('mimprov-gm-npc-genre-v1-' + room) as GmNpcGenre | null;
      selectedGmNpcGenre = GM_NPC_GENRES.some((genre) => genre.id === savedGenre) ? savedGenre! : 'fantasy';
      const savedGender = localStorage.getItem('mimprov-gm-npc-gender-v1-' + room);
      selectedGmNpcGender = savedGender === 'female' ? 'female' : 'male';
      const raw = localStorage.getItem(key) ?? localStorage.getItem('mimprov-gm-npcs-v1-' + room);
      const stored = raw ? JSON.parse(raw) : [];
      const valid = Array.isArray(stored) && stored.length === 5 && stored.every((npc: any) =>
        npc?.genre === selectedGmNpcGenre && (npc.gender === 'male' || npc.gender === 'female' || npc.gender === undefined) && typeof npc.name === 'string' && typeof npc.appearance === 'string' && typeof npc.personality === 'string'
      );
      gmNpcCharacters = valid
        ? stored.map((npc: any) => ({ ...npc, gender: npc.gender === 'female' ? 'female' : npc.gender === 'male' ? 'male' : selectedGmNpcGender }))
        : Array.from({ length: 5 }, () => createGmNpc(selectedGmNpcGenre, selectedGmNpcGender));
    } catch {
      selectedGmNpcGenre = 'fantasy';
      gmNpcCharacters = Array.from({ length: 5 }, () => createGmNpc(selectedGmNpcGenre, selectedGmNpcGender));
    }
    saveGmNpcCharacters();
  }

  function changeGmNpcGenre() {
    gmNpcCharacters = Array.from({ length: 5 }, () => createGmNpc(selectedGmNpcGenre, selectedGmNpcGender));
    saveGmNpcCharacters();
  }

  function changeGmNpcGender() {
    gmNpcCharacters = Array.from({ length: 5 }, () => createGmNpc(selectedGmNpcGenre, selectedGmNpcGender));
    saveGmNpcCharacters();
  }

  async function rerollGmNpc(index: number) {
    gmNpcCharacters = gmNpcCharacters.map((npc, i) => i === index ? createGmNpc(selectedGmNpcGenre, selectedGmNpcGender) : npc);
    saveGmNpcCharacters();
    if (OBR.isAvailable && isGmNpcShared(index)) {
      try {
        const metadata = await OBR.room.getMetadata();
        const current = Array.isArray(metadata?.[SHARED_GM_NPCS_KEY]) ? metadata[SHARED_GM_NPCS_KEY] : [];
        const next = current.map((entry: any) => entry.index === index ? { index, npc: clone(gmNpcCharacters[index]) } : entry);
        await OBR.room.setMetadata({ [SHARED_GM_NPCS_KEY]: next });
        sharedGmNpcs = next;
      } catch (error) { console.error('No se pudo actualizar el PNJ importante', error); }
    }
  }

  function loadGmTracker() {
    loadGmNpcCharacters();
    loadGmNpcNotes();
    try {
      const room = OBR.isAvailable ? OBR.room.id : 'local';
      const raw = localStorage.getItem('mimprov-gm-v1-' + room);
      gmTracker = raw ? JSON.parse(raw) : { players: {}, conflict: { danger: 'Bajo', resistance: null } };
      if (!gmTracker || typeof gmTracker !== 'object') gmTracker = { players: {}, conflict: { danger: 'Bajo', resistance: null } };
      if (!gmTracker.players || typeof gmTracker.players !== 'object') gmTracker.players = {};
      if (!gmTracker.conflict || typeof gmTracker.conflict !== 'object') gmTracker.conflict = { active: false, danger: 'Bajo', resistance: null };
      if (typeof gmTracker.conflict.active !== 'boolean') gmTracker.conflict.active = false;
      if (!['Bajo', 'Medio', 'Alto'].includes(gmTracker.conflict.danger)) gmTracker.conflict.danger = 'Bajo';
      if (gmTracker.conflict.resistance !== null && !Number.isFinite(Number(gmTracker.conflict.resistance))) gmTracker.conflict.resistance = null;
    } catch { gmTracker = { players: {}, conflict: { active: false, danger: 'Bajo', resistance: null } }; }
    conflictActive = gmTracker.conflict.active === true;
    conflictDanger = gmTracker.conflict.danger || 'Bajo';
    saveGmTracker();
  }
  function saveGmTracker() {
    const room = OBR.isAvailable ? OBR.room.id : 'local';
    localStorage.setItem('mimprov-gm-v1-' + room, JSON.stringify(gmTracker));
    gmTracker = clone(gmTracker);
    if (OBR.isAvailable && $isGM) {
      const allStates: Record<string, string[]> = {};
      const allOverexertion: Record<string, number> = {};
      const allRollModifiers: Record<string, string> = {};
      Object.entries(gmTracker.players || {}).forEach(([id, tracker]: [string, any]) => {
        allStates[id] = Array.isArray(tracker.states) ? [...tracker.states] : [];
        allOverexertion[id] = Math.max(0, Math.min(3, Number(tracker.effortCoins ?? (3 - (Number(tracker.overexertionUsed) || 0))) || 0));
        allRollModifiers[id] = ['advantage', 'disadvantage'].includes(tracker.rollModifier) ? tracker.rollModifier : 'normal';
      });
      OBR.room.setMetadata({ [STATE_KEY]: allStates, [OVEREXERTION_KEY]: allOverexertion, [ROLL_MODIFIER_KEY]: allRollModifiers, [CONFLICT_KEY]: clone(gmTracker.conflict) }).then(async () => {
        await OBR.broadcast.sendMessage(STATE_SYNC_CHANNEL, { states: allStates, effortCoins: allOverexertion, rollModifiers: allRollModifiers }, { destination: 'ALL' });
        await OBR.broadcast.sendMessage(CONFLICT_SYNC_CHANNEL, clone(gmTracker.conflict), { destination: 'ALL' });
      }).catch((error) => {
        console.error('No se pudieron publicar los datos de seguimiento de los personajes', error);
      });
    }
  }
  function playerTracker(id: string) {
    if (!gmTracker.players[id]) gmTracker.players[id] = { states: [], risk: 'Ninguno', effortCoins: 4 };
    const tracker = gmTracker.players[id];
    if (Array.isArray(tracker.states)) tracker.states = tracker.states.map((stateName: string) => stateName === 'Deprimido' ? 'Debilitado' : stateName).filter((stateName: string) => stateName !== 'Abrumado' && stateName !== 'Incapacitado');
    if (!Number.isFinite(Number(tracker.effortCoins))) tracker.effortCoins = Math.max(0, 3 - (Number(tracker.overexertionUsed) || 0));
    tracker.effortCoins = Math.max(0, Math.min(3, Number(tracker.effortCoins)));
    return gmTracker.players[id];
  }
  function getPlayerCharacter(player: any): Character | undefined {
    const stored = player?.metadata?.[DATA_KEY] as Character | undefined;
    return stored ? { ...stored, approaches: normalizeApproaches(stored.approaches) } : undefined;
  }

  function startCreation() {
    step = 0;
    character = blankCharacter();
    approachDraft = { Tenacidad: 0, Disciplina: 0, Instinto: 0, Ingenio: 0 };
    localStorage.removeItem('mimprov-character-v1');
    if (OBR.isAvailable && loaded && !$isGM) {
      OBR.player.setMetadata({ [DATA_KEY]: clone(character) }).catch((error) => console.error('No se pudo reiniciar la creación del personaje', error));
    }
  }
  function isFixedArchetypeTrait(trait: string): boolean {
    return (ARCHETYPES[character.archetype]?.traits || []).some((fixed) => fixed === trait || (fixed === 'Conocedor de...' && trait.startsWith('Conocedor de ')));
  }
  function updateArchetypeKnowledge(value: string) {
    const index = character.traits.findIndex((trait) => trait === 'Conocedor de...' || trait.startsWith('Conocedor de '));
    if (index < 0) return;
    const previous = character.traits[index];
    const next = value.trim() ? 'Conocedor de ' + value.trim() : 'Conocedor de...';
    character.traits[index] = next;
    character.inventory = character.inventory.map((item) => item.trait === previous ? { ...item, trait: next } : item);
    updateCharacter();
  }
  function selectArchetype(name: string) {
    const archetype = ARCHETYPES[name];
    if (!archetype) return;
    character.archetype = name;
    customTraitField = '';
    character.approaches = { ...archetype.approaches };
    approachDraft = { ...archetype.approaches };
    character.traits = [...archetype.traits];
    character.inventory = [];
    character.traits.forEach((trait) => {
      const equipment = equipmentForTrait(trait);
      equipment.forEach((item, i) => character.inventory.push({ id: Date.now() + i + character.inventory.length, name: item, trait }));
    });
    updateCharacter();
  }
  function nextStep() {
    if (step === 1 && !character.archetype) return;
    if (step === 2 && !character.concept.trim()) return;
    if (step === 5 && !approachValid) return;
    if (step === 6 && character.traits.length !== 4) return;
    if (step === 7 && !inventoryValid) return;
    if (step === 5) character.approaches = { ...approachDraft };
    if (step < 8) step += 1;
    else { character.created = true; character.will = 4; character.maxWill = 4; updateCharacter(); editingCharacter = false; activeTab = 'hoja'; }
  }
  function previousStep() { if (step > 0) step -= 1; }
  function setApproach(name: string, value: number) {
    const fixedValue = ARCHETYPES[character.archetype]?.approaches[name] || 0;
    if (fixedValue > 0 && value < fixedValue) return;
    const nextValue = fixedValue > 0 ? fixedValue : Math.max(0, Math.min(2, value));
    const currentValue = Number(approachDraft[name]) || 0;
    if (approachTotal - currentValue + nextValue > 4) return;
    approachDraft = { ...approachDraft, [name]: nextValue };
  }
  function setCharacterApproach(name: string, value: number) {
    const fixedValue = ARCHETYPES[character.archetype]?.approaches[name] || 0;
    const nextValue = fixedValue > 0 ? fixedValue : Math.max(0, Math.min(2, value));
    const currentValue = Number(character.approaches[name]) || 0;
    if (characterApproachTotal - currentValue + nextValue > 4) return;
    character.approaches = { ...character.approaches, [name]: nextValue };
    updateCharacter();
  }
  function addTrait() {
    const trait = traitDraft === 'Conocedor de...' && customTraitField.trim()
      ? 'Conocedor de ' + customTraitField.trim()
      : traitDraft === 'Personalizado' ? customTraitField.trim() : traitDraft;
    if (!trait || character.traits.length >= 4 || character.traits.includes(trait)) return;
    if (traitDraft === 'Personalizado') {
      if (!customTraitDescription.trim()) return;
      character.customTraits = { ...(character.customTraits || {}), [trait]: customTraitDescription.trim() };
    }
    character.traits = [...character.traits, trait];
    const equipment = traitDraft === 'Personalizado'
      ? ['Objeto o herramienta 1', 'Objeto o herramienta 2', 'Objeto o herramienta 3']
      : equipmentForTrait(trait);
    equipment.forEach((name, i) => character.inventory.push({ id: Date.now() + i + character.inventory.length, name, trait }));
    traitDraft = ''; customTraitField = ''; customTraitDescription = ''; updateCharacter();
  }
  function removeTrait(trait: string) {
    if (isFixedArchetypeTrait(trait)) return;
    character.traits = character.traits.filter(t => t !== trait);
    character.inventory = character.inventory.filter(i => i.trait !== trait);
    if (character.customTraits) { delete character.customTraits[trait]; }
    updateCharacter();
  }
  function addInventoryItem() {
    character.inventory = [...character.inventory, { id: Date.now(), name: '', trait: 'Personal' }];
    updateCharacter();
  }
  function removeInventoryItem(id: number) {
    character.inventory = character.inventory.filter(i => i.id !== id);
    updateCharacter();
  }
  function finishEdit() {
    if (!characterApproachesValid) {
      alert('Los Enfoques deben sumar exactamente 4 puntos y ninguno puede superar 2.');
      return;
    }
    updateCharacter(); editingCharacter = false;
  }
  function adjustWill(delta: number) { character.will = Math.max(0, Math.min(character.maxWill, character.will + delta)); updateCharacter(); }
  async function restCharacter() {
    if (!confirm('¿El Narrador ha confirmado que hubo un descanso suficiente o atención médica adecuada?')) return;
    try {
      if (OBR.isAvailable) {
        await OBR.broadcast.sendMessage(REST_REQUEST_CHANNEL, {
          playerId: await OBR.player.getId(),
          requestedAt: Date.now()
        }, { destination: 'ALL' });
      } else {
        visibleEffortCoins = Math.max(0, Math.min(3, Number(playerTracker('local').effortCoins ?? 3)));
      }
      adjustWill(2);
      if (!OBR.isAvailable) {
        const tracker = playerTracker('local');
        tracker.overexertionUsed = 0;
        saveGmTracker();
      }
    } catch (error) {
      console.error('No se pudo realizar el descanso', error);
      dicePlusError = 'No se pudo registrar el descanso. Inténtalo de nuevo.';
    }
  }
  function toggleState(id: string, stateName: string) {
    const t = playerTracker(id);
    if (t.states.includes(stateName)) t.states = t.states.filter((s: string) => s !== stateName);
    else t.states = [...t.states, stateName];
    saveGmTracker();
  }
  async function deletePlayerCharacter(player: any, alreadyConfirmed = false) {
    const stored = getPlayerCharacter(player);
    if (!stored?.created) return;
    const name = stored.name || player.name;
    if (!alreadyConfirmed && !confirm(`¿Borrar la ficha de ${name}? El personaje volverá al estado de creación y el jugador tendrá que crearlo nuevamente.`)) return;
    try {
      await OBR.broadcast.sendMessage(DELETE_CHARACTER_CHANNEL, {
        action: 'DELETE_CHARACTER',
        playerId: player.id,
        requestedAt: Date.now()
      }, { destination: 'ALL' });
      const tracker = playerTracker(player.id);
      tracker.states = [];
      tracker.effortCoins = 3;
      saveGmTracker();
    } catch (error) {
      console.error('No se pudo solicitar el borrado de la ficha', error);
      alert('No se pudo completar el borrado de la ficha. Comprueba la conexión con Owlbear Rodeo.');
    }
  }

  async function requestOwnCharacterDeletion() {
    if (!character.created) return;
    if (!confirm(`¿Eliminar tu personaje ${character.name || ''}? `)) return;
    if (!OBR.isAvailable || !$currentPlayerId) {
      character = blankCharacter();
      localStorage.removeItem('mimprov-character-v1');
      editingCharacter = false;
      step = 0;
      return;
    }
    try {
      await OBR.broadcast.sendMessage(DELETE_CHARACTER_CHANNEL, {
        action: 'PLAYER_DELETE_REQUEST',
        playerId: $currentPlayerId,
        requestedAt: Date.now()
      }, { destination: 'ALL' });
    } catch (error) {
      console.error('No se pudo solicitar la eliminación del personaje', error);
      alert('No se pudo enviar la solicitud. Comprueba tu conexión con Owlbear Rodeo.');
    }
  }

  function showConflictNotification(notice: { title: string; detail: string; type: 'victory-decisive' | 'victory-resistance' | 'defeat' }) {
    conflictToast = { title: notice.title, detail: notice.detail, type: notice.type };
    if (conflictToastTimer) clearTimeout(conflictToastTimer);
    conflictToastTimer = setTimeout(() => {
      conflictToast = null;
      conflictToastTimer = null;
    }, 6500);
  }

  function resolveConflict(outcome: 'decisive' | 'resistance' | 'defeat') {
    const conflict = gmTracker.conflict || { active: true, danger: 'Bajo', resistance: null };
    const resistance = Math.max(0, Number(conflict.resistance ?? initialConflictResistance) || 0);
    let type: 'victory-decisive' | 'victory-resistance' | 'defeat';
    let title: string;
    let detail: string;

    if (outcome === 'decisive' || resistance <= 0) {
      type = 'victory-decisive';
      title = 'VICTORIA DECISIVA';
      detail = 'La Resistencia llegó a 0.';
      conflict.result = 'Victoria decisiva: la Resistencia llegó a 0.';
    } else {
      const remainingWill = conflictParticipants.reduce((total, player) => {
        const will = Number(getPlayerCharacter(player)?.will) || 0;
        return total + Math.max(0, will);
      }, 0);
      detail = `${remainingWill} de Voluntad frente a ${resistance} de Resistencia.`;
      if (remainingWill >= resistance) {
        type = 'victory-resistance';
        title = 'VICTORIA POR RESISTENCIA';
        conflict.result = `Victoria por resistencia: ${detail}`;
      } else {
        type = 'defeat';
        title = 'DERROTA';
        detail += ' Los personajes con 0 Voluntad quedan Abrumados.';
        conflict.result = `Derrota: ${remainingWill} de Voluntad frente a ${resistance} de Resistencia. Los personajes con 0 Voluntad quedan Abrumados.`;
      }
    }
    conflict.active = false;
    gmTracker.conflict = conflict;
    saveGmTracker();

    const notice = { id: `conflict-${Date.now()}`, type, title, detail };
    showConflictNotification(notice);
    if (OBR.isAvailable) {
      OBR.broadcast.sendMessage(CONFLICT_RESULT_CHANNEL, notice, { destination: 'ALL' }).catch((error) => {
        console.error('No se pudo anunciar el resultado del conflicto', error);
      });
    }
  }

  function toggleCharacterConflict(id: string, exempt: boolean) {
    if (!gmTracker.conflict) gmTracker.conflict = { active: false, danger: 'Bajo', resistance: null, participantIds: [], exemptIds: [], rollCounts: {} };
    const conflict = gmTracker.conflict;
    const participantIds = Array.isArray(conflict.participantIds) ? [...conflict.participantIds] : partyMembers.map(player => player.id);
    const exemptIds = Array.isArray(conflict.exemptIds) ? [...conflict.exemptIds] : [];
    const rollCounts = { ...(conflict.rollCounts || {}) };
    if (exempt) {
      if (!exemptIds.includes(id)) exemptIds.push(id);
    } else {
      conflict.participantIds = [...new Set([...participantIds, id])];
      const index = exemptIds.indexOf(id);
      if (index >= 0) exemptIds.splice(index, 1);
      if (conflict.active) rollCounts[id] = 0;
    }
    conflict.exemptIds = exemptIds;
    conflict.rollCounts = rollCounts;
    const activeIds = conflict.participantIds.filter((playerId: string) => !conflict.exemptIds.includes(playerId));
    if (conflict.active && activeIds.length > 0 && activeIds.every((playerId: string) => Number(conflict.rollCounts[playerId] || 0) >= 2)) resolveConflict('resistance');
    else saveGmTracker();
  }

  function setPlayerRollModifier(id: string, modifier: 'normal' | 'advantage' | 'disadvantage') {
    const tracker = playerTracker(id);
    tracker.rollModifier = modifier;
    saveGmTracker();
    OBR.broadcast.sendMessage(ROLL_MODIFIER_SYNC_CHANNEL, { playerId: id, modifier, updatedAt: Date.now() }, { destination: 'ALL' }).catch((error) => console.error('No se pudo sincronizar la ventaja o desventaja', error));
  }
  function adjustEffortCoins(id: string, delta: number) {
    const tracker = playerTracker(id);
    tracker.effortCoins = Math.max(0, Math.min(3, Number(tracker.effortCoins || 0) + delta));
    saveGmTracker();
  }
  async function adjustPlayerWill(id: string, delta: number) {
    if (!OBR.isAvailable || ![-1, 1].includes(delta)) return;
    const player = partyMembers.find((member) => member.id === id);
    const current = Number(getPlayerCharacter(player)?.will ?? 0);
    const maximum = Number(getPlayerCharacter(player)?.maxWill) || 4;
    const value = Math.max(0, Math.min(maximum, current + delta));
    const requestId = `will_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      const metadata = await OBR.room.getMetadata();
      const updates = { ...(metadata?.[WILL_SYNC_KEY] || {}), [id]: { value, requestId } };
      await OBR.room.setMetadata({ [WILL_SYNC_KEY]: updates });
      await OBR.broadcast.sendMessage(WILL_ADJUST_CHANNEL, { playerId: id, delta, targetWill: value, requestId }, { destination: 'ALL' });
    } catch (error) {
      console.error('No se pudo enviar el ajuste de Voluntad', error);
    }
  }

  function setSingleRollRisk(active: boolean) {
    if (!gmTracker.conflict) gmTracker.conflict = { active: false, danger: 'Bajo', resistance: null };
    if (active) {
      gmTracker.conflict.singleRollRisk = {
        active: true,
        id: `risk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        danger: gmTracker.conflict.danger || 'Bajo'
      };
    } else {
      gmTracker.conflict.singleRollRisk = { ...(gmTracker.conflict.singleRollRisk || {}), active: false };
    }
    saveGmTracker();
  }

  function setConflictActive(active: boolean) {
    if (!gmTracker.conflict) gmTracker.conflict = { active: false, danger: 'Bajo', resistance: null };
    const conflict = gmTracker.conflict;
    if (active) {
      const participants = partyMembers.map(player => player.id);
      if (!participants.length) { alert('No hay personajes creados para iniciar el conflicto.'); return; }
      conflict.participantIds = participants;
      conflict.exemptIds = [];
      conflict.rollCounts = Object.fromEntries(participants.map(id => [id, 0]));
      conflict.countedRollIds = {};
      conflict.resistance = participants.length * 2;
      conflict.active = true;
      conflict.result = '';
      saveGmTracker();
      return;
    }
    if (conflict.active) resolveConflict('resistance');
    else saveGmTracker();
  }
  function adjustConflictResistance(delta: number) {
    if (!gmTracker.conflict) gmTracker.conflict = { danger: 'Bajo', resistance: null };
    const current = gmTracker.conflict.resistance ?? initialConflictResistance;
    gmTracker.conflict.resistance = Math.max(0, current + delta);
    if (gmTracker.conflict.active && gmTracker.conflict.resistance === 0) resolveConflict('decisive');
    else saveGmTracker();
  }
  function resetConflictResistance() {
    if (!gmTracker.conflict) gmTracker.conflict = { danger: 'Bajo', resistance: null };
    gmTracker.conflict.resistance = null;
    saveGmTracker();
  }
  function setConflictDanger(danger: string) {
    if (!gmTracker.conflict) gmTracker.conflict = { active: false, danger: 'Bajo', resistance: null };
    gmTracker.conflict.danger = danger;
    saveGmTracker();
  }
</script>

<svelte:head>
  <title>DummySheet MIMPROV</title>
</svelte:head>

<div class="app-shell">
  {#if conflictToast}
    <div class="system-conflict-toast {conflictToast.type}" role="status" aria-live="assertive">
      <strong>{conflictToast.title}</strong>
      <span>{conflictToast.detail}</span>
    </div>
  {/if}
  {#if rollToast}<div class="system-roll-toast {rollToast.type}" role="status" aria-live="assertive">{rollToast.text}</div>{/if}
  {#if !$isGM && sessionStarted}
    <nav class="main-tabs">
      <button class:active={activeTab === 'hoja' || activeTab === 'personaje'} on:click={() => { resetSheetRollSelection(); activeTab = character.created ? 'hoja' : 'personaje'; }}>Hoja de personaje</button>
      <button class:active={activeTab === 'reglamento'} on:click={() => { activeTab = 'reglamento'; }}>Reglamento</button>
      <button class:active={activeTab === 'lineas-velos'} on:click={() => { activeTab = 'lineas-velos'; }}>Líneas y velos</button>
      <button class:active={activeTab === 'notas'} on:click={() => { activeTab = 'notas'; }}>Notas</button>
      <button class:active={activeTab === 'pnj-importantes'} on:click={() => { activeTab = 'pnj-importantes'; }}>PNJ importantes</button>
    </nav>
  {:else if $isGM}
    <nav class="main-tabs">
      <button class:active={activeTab === 'gm'} on:click={() => { activeTab = 'gm'; }}>Controles</button>
      <button class:active={activeTab === 'reglamento'} on:click={() => { activeTab = 'reglamento'; }}>Reglamento</button>
      <button class:active={activeTab === 'lineas-velos'} on:click={() => { activeTab = 'lineas-velos'; }}>Líneas y velos</button>
      <button class:active={activeTab === 'pnj'} on:click={() => { activeTab = 'pnj'; }}>PNJ</button>
    </nav>
  {/if}

  {#if !$isGM && !sessionStarted}
    <main class="content"><section class="card wizard"><div class="eyebrow">SALA EN ESPERA</div><h1>La sesión aún no ha comenzado</h1><p>La creación de personajes y las demás funciones estarán disponibles cuando el Narrador pulse <strong>Iniciar nueva sesión</strong>.</p></section></main>
  {:else if !$isGM && activeTab === 'personaje'}
    <main class="content">
      {#if !character.created}
        <section class="card wizard">
          <div class="eyebrow">CREACIÓN DE PERSONAJE · PASO {step + 1} DE 9</div>
          <div class="progress"><span style="width:{(step + 1) * 11.111}%"></span></div>
          {#if step === 0}
            <h1>¿Cómo se llama tu personaje?</h1>
            <label>Nombre y apellido<input bind:value={character.name} list="mimprov-name-options" placeholder="Nombre del personaje"></label>
            <datalist id="mimprov-name-options">
              {#each nameOptions as option}<option value={option}></option>{/each}
            </datalist>
            <div class="name-generator">
              <label>Ambientación<select bind:value={nameStyle}>
                <option value="fantasy">Fantasía</option><option value="contemporary">Contemporánea</option><option value="futuristic">Futurista</option>
              </select></label>
              <label>Tipo de nombre<select bind:value={nameGender}>
                <option value="masculine">Hombre</option><option value="feminine">Mujer</option><option value="unisex">Unisex</option>
              </select></label>
              <button type="button" class="name-dice" on:click={generateRandomName} aria-label="Generar nombre aleatorio">🎲 Generar nombre</button>
            </div>
            <small class="muted">Puedes escribir el nombre completo o generar un nombre y apellido aleatorios.</small>
            <div class="card" style="margin-top:1rem">
              <strong>¿Ya tienes tu personaje creado en la página de MIMPROV?</strong>
              <p class="muted">Importa su archivo JSON para cargar la ficha completa y saltarte todos los pasos de creación.</p>
              <label class="import-button">Importar ficha MIMPROV desde JSON<input type="file" accept="application/json,.json" on:change={importCharacter}></label>
            </div>
          {:else if step === 1}
            <h1>¿Cuál es su arquetipo?</h1>
            <p>El arquetipo aporta 2 puntos de Enfoque y 2 Rasgos fijos. Junto con el concepto, también define cuándo puedes gastar monedas de esfuerzo.</p>
            <div class="trait-picker"><select value={character.archetype} on:change={(event) => selectArchetype(event.currentTarget.value)}><option value="">Seleccionar arquetipo...</option>{#each Object.keys(ARCHETYPES) as archetype}<option value={archetype}>{archetype}</option>{/each}</select></div>
            {#if character.archetype}<div class="selected-list"><strong>{character.archetype}</strong><p>{ARCHETYPES[character.archetype].description}</p><p>Enfoques: {APPROACHES.filter(name => ARCHETYPES[character.archetype].approaches[name]).join(' 1 · ')} 1.</p><p>Rasgos fijos: {ARCHETYPES[character.archetype].traits.map(traitLabel).join(' · ')}</p></div>{/if}
          {:else if step === 2}
            <h1>¿Cuál es su concepto?</h1>
            <p>Escribe una frase que describa quién es, qué lo caracteriza y qué guía sus acciones. El arquetipo y el concepto están unidos: la acción debe guardar relación con al menos uno de ellos para gastar una moneda de esfuerzo.</p>
            <label>Concepto<textarea bind:value={character.concept} rows="3" placeholder="Una exploradora que busca rutas seguras entre ciudades aisladas..."></textarea></label>
            <div class="name-generator concept-generator">
              <label>Género narrativo<select bind:value={conceptGenre}>
                <option value="fantasy">Fantasía</option><option value="scifi">Ciencia ficción</option><option value="horror">Terror</option><option value="modern">Contemporáneo / urbano</option><option value="postapocalyptic">Postapocalíptico</option>
              </select></label>
              <button type="button" class="name-dice" on:click={generateRandomConcept} aria-label="Generar concepto aleatorio">🎲 Generar concepto</button>
            </div>
            <small class="muted">Elige un género y genera una frase aleatoria. Puedes editarla libremente. </small>
          {:else if step === 3}
            <h1>¿Qué edad tiene?</h1>
            <label>Edad<input bind:value={character.age} placeholder="Edad o rango aproximado"></label>
          {:else if step === 4}
            <h1>¿Cómo es su apariencia?</h1>
            <p>Elige un rango de edad y si el personaje es hombre o mujer para recibir descripciones físicas generales que puedas usar o modificar.</p>
            <div class="name-generator">
              <label>Rango de edad<select bind:value={appearanceAge} on:change={syncAppearanceAge}>
                {#each APPEARANCE_AGES as age}<option value={age.value}>{age.label}</option>{/each}
              </select></label>
              <label>Género<select bind:value={appearanceGender}>
                <option value="male">Hombre</option><option value="female">Mujer</option>
              </select></label>
              <button type="button" class="name-dice" on:click={generateRandomAppearance}>🎲 Generar apariencia</button>
            </div>
            <label>Descripción física<textarea bind:value={character.appearance} rows="3" placeholder="La descripción completa aparecerá aquí. También puedes escribirla o modificarla."></textarea></label>
            <small class="muted">Cada generación combina al azar rasgos independientes —piel, ojos, cabello, rostro y complexión— en una sola descripción. La selección de rasgos ocurre internamente.</small>
          {:else if step === 5}
            <h1>Distribuye sus Enfoques</h1>
            <p>Los dos Enfoques del arquetipo quedan fijados en 1 punto. Distribuye los otros 2 entre los otros dos Enfoques, hasta 2 puntos en cada uno.</p>
            {#each APPROACHES as name}
              <div class="approach-row"><div><strong>{name}</strong><small>{APPROACH_DESCRIPTIONS[name].long}{#if ARCHETYPES[character.archetype]?.approaches[name]} · Punto asignado por el arquetipo.{/if}</small></div><div class="stepper"><button on:click={() => setApproach(name, approachDraft[name] - 1)} disabled={approachDraft[name] <= (ARCHETYPES[character.archetype]?.approaches[name] || 0)}>−</button><b>{approachDraft[name]}</b><button on:click={() => setApproach(name, approachDraft[name] + 1)} disabled={(ARCHETYPES[character.archetype]?.approaches[name] || 0) > 0 || approachDraft[name] >= 2 || approachTotal >= 4}>+</button></div></div>
            {/each}
            <div class:valid={approachValid} class="total-points">Puntos distribuidos: {approachTotal} / 4</div>
          {:else if step === 6}
            <h1>Completa tus cuatro Rasgos</h1>
            <p>El arquetipo aporta dos Rasgos fijos. Escoge otros dos de la lista disponible. </p>
            <div class="selected-list"><strong>Rasgos fijos del arquetipo</strong>{#each character.traits.slice(0, 2) as trait}<div class="selected-item"><span>{traitLabel(trait, selectedGenre)}</span><small>Fijo</small></div>{/each}</div>
            {#if ARCHETYPES[character.archetype]?.traits.includes('Conocedor de...')}<label>{traitLabel('Conocedor de...', selectedGenre)}<select value={character.traits.find((trait) => trait.startsWith('Conocedor de '))?.replace('Conocedor de ', '') || ''} on:change={(event) => updateArchetypeKnowledge(event.currentTarget.value)}><option value="">Selecciona un conocimiento...</option>{#each knowledgeOptions(selectedGenre) as option}<option value={option}>{option}</option>{/each}</select></label>{/if}
            <div class="trait-picker">
              <select bind:value={traitDraft}><option value="">Seleccionar Rasgo...</option>{#each TRAITS as trait}<option value={trait} disabled={character.traits.includes(trait) || character.traits.length >= 4}>{traitLabel(trait, selectedGenre)}</option>{/each}</select>
              {#if traitDraft === 'Conocedor de...'}<select bind:value={customTraitField}><option value="">Selecciona un conocimiento...</option>{#each knowledgeOptions(selectedGenre) as option}<option value={option}>{option}</option>{/each}</select>{:else if traitDraft === 'Personalizado'}<input bind:value={customTraitField} placeholder="Nombre del Rasgo"><textarea bind:value={customTraitDescription} rows="2" placeholder="Describe qué representa y cuándo se aplica."></textarea>{/if}
              <button on:click={addTrait} disabled={!traitDraft || (traitDraft === 'Conocedor de...' && !customTraitField.trim()) || (traitDraft === 'Personalizado' && (!customTraitField.trim() || !customTraitDescription.trim()))}>Añadir</button>
            </div>
            <div class="selected-list">{#each character.traits as trait}<div class="selected-item trait-description"><div><strong>{traitLabel(trait, selectedGenre)}</strong><small>{traitLabel(trait.startsWith('Conocedor de ') ? 'Conocedor de...' : trait, selectedGenre)} </small><p>{trait.startsWith('Conocedor de ') ? 'Posees conocimientos y experiencia en ' + trait.slice('Conocedor de '.length) + '. Puedes reconocer elementos propios de esa materia, comprender información especializada, recordar procedimientos y resolver problemas relacionados con ese ámbito.' : character.customTraits?.[trait] || TRAIT_DESCRIPTIONS[trait]?.long || 'Rasgo personalizado acordado con el Narrador.'}</p></div>{#if isFixedArchetypeTrait(trait)}<small>Fijo</small>{:else}<button class="remove" on:click={() => removeTrait(trait)}>Quitar</button>{/if}</div>{/each}</div>
            <div class="total-points" class:valid={character.traits.length === 4}>Rasgos seleccionados: {character.traits.length} / 4</div>
          {:else if step === 7}
            <h1>Prepara su equipo</h1>
            <p>Cada Rasgo entrega tres objetos asociados. Puedes editar los nombres de los objetos y añadir pertenencias personales.</p>
            {#each character.traits as trait}
              <div class="equipment-group"><h3>{traitLabel(trait, selectedGenre)}</h3>{#each character.inventory.filter(i => i.trait === trait) as item}
                <label class="inline-label"><input value={equipmentDisplayName(item, selectedGenre)} placeholder="Nombre del objeto" on:input={(e) => { item.name = e.currentTarget.value; updateCharacter(); }}></label>
              {/each}</div>
            {/each}
            <button class="secondary" on:click={addInventoryItem}>Añadir objeto personal</button>
            {#each character.inventory.filter(i => i.trait === 'Personal') as item}
              <div class="inventory-row"><input bind:value={item.name} placeholder="Objeto personal"><button class="remove" on:click={() => removeInventoryItem(item.id)}>×</button></div>
            {/each}
            <div class="total-points" class:valid={inventoryValid}>Cada Rasgo debe tener tres objetos con nombre. Los objetos personales también deben tener nombre. Total actual: {character.inventory.length}</div>
          {:else}
            <h1>Revisa el personaje</h1>
            <div class="summary"><p><strong>{character.name || 'Sin nombre'}</strong></p><p>{character.archetype} · {character.concept}</p><h3>Enfoques</h3>{#each APPROACHES as name}<p>{name}: {approachDraft[name]}</p>{/each}<h3>Rasgos</h3><p>{character.traits.map((trait) => traitLabel(trait, selectedGenre)).join(' · ')}</p><h3>Equipo</h3><p>{character.inventory.map(i => equipmentDisplayName(i, selectedGenre) || 'Objeto por definir').join(' · ')}</p><p>Voluntad inicial: 4 / 4</p><p>Monedas de esfuerzo iniciales: 3 / 3</p></div>
          {/if}
          <div class="wizard-actions">
            {#if step > 0}<button class="secondary" on:click={previousStep}>Anterior</button>{/if}
            <button on:click={nextStep} disabled={(step === 1 && !character.archetype) || (step === 2 && !character.concept.trim()) || (step === 5 && !approachValid) || (step === 6 && character.traits.length !== 4) || (step === 7 && !inventoryValid)}>{step === 8 ? 'Crear personaje' : 'Continuar'}</button>
          </div>
        </section>
      {:else}
        <section class="character-sheet">
          <header class="sheet-header"><div class="sheet-title-group"><div class="character-portrait-wrap">{#if character.portrait}<img class="character-portrait" src={character.portrait} alt="Retrato de {character.name || 'personaje'}">{:else}<div class="character-portrait character-portrait-empty" aria-label="Sin retrato">?</div>{/if}</div><div class="sheet-title"><div class="eyebrow">PERSONAJE MIMPROV</div><h1>{character.name || 'Sin nombre'}</h1><p>{character.archetype} · {character.concept}</p><div class="portrait-actions"><label class="import-button portrait-upload">Subir imagen<input type="file" accept="image/*" on:change={uploadCharacterPortrait}></label>{#if character.portrait}<button class="secondary" on:click={removeCharacterPortrait}>Quitar imagen</button>{/if}<small>Imagen cuadrada de 512 × 512 px.</small></div></div></div><div class="sheet-header-actions"><button class="secondary" on:click={() => editingCharacter = !editingCharacter}>{editingCharacter ? 'Cerrar edición' : 'Editar ficha'}</button><button class="danger-button" on:click={requestOwnCharacterDeletion}>Eliminar personaje</button></div></header>
          <section class="card extra-info"><h2>Datos del personaje</h2><p><strong>Edad:</strong> {character.age || '—'}</p><p><strong>Apariencia:</strong> {character.appearance || '—'}</p><p><strong>Experiencia:</strong> {character.experience || '—'}</p></section>
          {#if editingCharacter}
            <div class="card edit-card">
              <label>Nombre<input bind:value={character.name} on:input={updateCharacter}></label>
              <label>Concepto<textarea bind:value={character.concept} on:input={updateCharacter}></textarea></label>
              <label>Edad<input bind:value={character.age} on:input={updateCharacter}></label>
              <label>Apariencia<textarea bind:value={character.appearance} on:input={updateCharacter}></textarea></label>
              <label>Experiencia<input bind:value={character.experience} on:input={updateCharacter}></label>
              <h3>Enfoques</h3><p class="muted">Puntos distribuidos: {characterApproachTotal} / 4. Máximo 2 por Enfoque; los puntos del arquetipo son fijos.</p>{#each APPROACHES as name}<div class="approach-row"><strong>{name}</strong><div class="stepper"><button on:click={() => setCharacterApproach(name, character.approaches[name] - 1)} disabled={character.approaches[name] <= (ARCHETYPES[character.archetype]?.approaches[name] || 0)}>−</button><b>{character.approaches[name]}</b><button on:click={() => setCharacterApproach(name, character.approaches[name] + 1)} disabled={character.approaches[name] >= 2 || characterApproachTotal >= 4}>+</button></div></div>{/each}
              <h3>Rasgos</h3>{#if ARCHETYPES[character.archetype]?.traits.includes('Conocedor de...')}<label>{traitLabel('Conocedor de...', selectedGenre)}<input list="mimprov-knowledge-options" value={character.traits.find((trait) => trait.startsWith('Conocedor de '))?.replace('Conocedor de ', '') || ''} on:input={(event) => updateArchetypeKnowledge(event.currentTarget.value)} placeholder="Elige o escribe un conocimiento"></label><datalist id="mimprov-knowledge-options">{#each knowledgeOptions(selectedGenre) as option}<option value={option}></option>{/each}</datalist>{/if}{#each character.traits as trait}<div class="selected-item"><span>{traitLabel(trait, selectedGenre)}</span>{#if isFixedArchetypeTrait(trait)}<small>Fijo</small>{:else}<button class="remove" on:click={() => removeTrait(trait)}>Quitar</button>{/if}</div>{/each}<div class="trait-picker"><select bind:value={traitDraft}><option value="">Añadir Rasgo...</option>{#each TRAITS as trait}<option value={trait} disabled={character.traits.includes(trait) || character.traits.length >= 4}>{traitLabel(trait, selectedGenre)}</option>{/each}</select>{#if traitDraft === 'Conocedor de...'}<input bind:value={customTraitField} list="mimprov-knowledge-options" placeholder="Elige o escribe un conocimiento"><datalist id="mimprov-knowledge-options">{#each knowledgeOptions(selectedGenre) as option}<option value={option}></option>{/each}</datalist>{/if}<button on:click={addTrait} disabled={!traitDraft || (traitDraft === 'Conocedor de...' && !customTraitField.trim())}>Añadir</button></div>
              <button on:click={finishEdit}>Guardar cambios</button>
            </div>
          {/if}
          <section class="card export-tools">
            <h2>Exportar e importar ficha</h2>
            <p class="muted">Guarda una copia de tu personaje en un archivo JSON o carga una copia exportada anteriormente.</p>
            <div class="export-actions">
              <button on:click={exportCharacter}>Exportar personaje</button>
              <label class="import-button">Importar personaje<input type="file" accept="application/json,.json" on:change={importCharacter}></label>
            </div>
          </section>
          <div class="sheet-grid">
            <section class="card"><h2>Enfoques</h2>{#each APPROACHES as name}<div class="approach-row compact"><div><strong>{name}</strong><small>{APPROACH_DESCRIPTIONS[name].short}</small></div><span class="score">{character.approaches[name]}</span></div>{/each}</section>
            <section class="card"><h2>Rasgos</h2>{#each character.traits as trait}<div class="trait-line"><strong>{traitLabel(trait, selectedGenre)}</strong><small>{traitLabel(trait.startsWith('Conocedor de ') ? 'Conocedor de...' : trait, selectedGenre)} </small><p>{trait.startsWith('Conocedor de ') ? 'Conocimientos y experiencia en ' + trait.slice('Conocedor de '.length) + '.' : TRAIT_DESCRIPTIONS[trait]?.short || ''}</p></div>{/each}</section>
            <section class="card"><h2>Voluntad</h2><div class="will-value">{character.will}<small> / {character.maxWill}</small></div><div class="will-controls"><button on:click={() => adjustWill(-1)} disabled={character.will <= 0}>−</button><button on:click={() => adjustWill(1)} disabled={character.will >= character.maxWill}>+</button></div><button class="secondary full" on:click={restCharacter}>Descansar</button><p class="muted">Recuperas 2 puntos de Voluntad (sin superar el máximo). El descanso no recupera monedas de esfuerzo. Con 0 Voluntad, siempre tiras 2d6 y conservas el menor, sin importar ventaja o desventaja.</p></section>
            <section class="card extra-info"><h2>Monedas de esfuerzo</h2><div class="will-value">{visibleEffortCoins}<small> / 4 disponibles</small></div><p class="muted">Cada moneda permite añadir 1d6 a la próxima tirada sin adquirir un Estado, o repetir todos los dados de la última tirada ignorando los Estados o Desventajas que resten dados. Al repetir todos los dados, adquieres el Estado asociado al Enfoque utilizado. Se restablecen a 4 al comenzar cada sesión.</p><button class="secondary full" on:click={() => spendEffort('extra-die')} disabled={visibleEffortCoins <= 0 || !!pendingDiceRoll || effortDiceBonus > 0 || forcedLowRoll}>Gastar moneda: +1d6 a la próxima tirada</button>{#if forcedLowRoll}<p class="muted">Abrumado: añadir +1d6 no modifica la tirada. Puedes gastar una moneda para repetir los 2d6, conservando el menor.</p>{/if}{#if lastRoll}<button class="secondary full" on:click={() => spendEffort('reroll')} disabled={visibleEffortCoins <= 0 || !!pendingDiceRoll}>Gastar moneda: repetir última tirada</button>{/if}</section>
            <section class="card"><h2>Estados</h2><div class="state-grid">{#each STATES as state}<label class="check-row"><input type="checkbox" checked={displayedStates.includes(state.name)} disabled><span><b>{state.name}</b><small>{state.enfoque}: {state.detail}</small></span></label>{/each}</div></section>
            {#if Number(character.will) <= 0}<section class="card"><h2>Condición: Abrumado</h2><p>Automática por tener 0 Voluntad. Sigues actuando, pero tiras 2d6 y conservas el menor. Desaparece al recuperar al menos 1 punto.</p></section>{/if}
            <section class="card"><h2>Equipo</h2>{#each character.inventory as item}<div class="inventory-line"><input value={equipmentDisplayName(item, selectedGenre)} placeholder="Objeto por definir" on:input={(event) => { item.name = event.currentTarget.value; updateCharacter(); }}><small>{traitLabel(item.trait, selectedGenre)}</small><button class="remove" on:click={() => removeInventoryItem(item.id)}>×</button></div>{/each}<button class="secondary full" on:click={addInventoryItem}>Añadir objeto</button></section>
          </div>
          <p class="sync-note">{OBR.isAvailable ? 'La ficha se sincroniza con Owlbear Rodeo.' : 'Modo de vista previa: la ficha se guarda en este navegador.'}</p>
        </section>
      {/if}
    </main>
  {:else if !$isGM && activeTab === 'hoja'}
    <main class="content character-sheet-content">
      {#if !character.created}
        <section class="card wizard">
          <div class="eyebrow">CREACIÓN DE PERSONAJE</div>
          <h1>Creación de personaje</h1>
          <p>Responde las preguntas paso a paso. Al terminar, tu hoja de personaje aparecerá en esta misma pestaña.</p>
          <button on:click={() => { activeTab = 'personaje'; step = 0; editingCharacter = false; }}>Comenzar creación</button>
        </section>
      {:else}
      <PlayerCharacterSheet
        character={character}
        states={displayedStates}
        conflictActive={visibleConflictActive}
        effortCoins={visibleEffortCoins}
        {traitLabel}
        {equipmentDisplayName}
        traitDescription={(trait) => trait.startsWith('Conocedor de ') ? 'Conocimientos y experiencia en ' + trait.slice('Conocedor de '.length) + '.' : character.customTraits?.[trait] || TRAIT_DESCRIPTIONS[trait]?.long || TRAIT_DESCRIPTIONS[trait]?.short || 'Rasgo personalizado acordado con el Narrador.'}
        {selectedApproach}
        approachSelected={sheetApproachSelected}
        {selectedTrait}
        {dicePool}
        {forcedLowRoll}
        {effortDiceBonus}
        pendingRoll={!!pendingDiceRoll}
        rollError={dicePlusError}
        {lastRoll}
        onSelectApproach={(name) => { if (sheetApproachSelected && selectedApproach === name) { selectedApproach = ''; sheetApproachSelected = false; } else { selectedApproach = name; sheetApproachSelected = true; } }}
        onSelectTrait={(name) => { selectedTrait = selectedTrait === name ? '' : name; if (!selectedTrait) rollHelp = false; }}
        onRoll={rollDice}
        onSpendEffort={spendEffort}
        onAdjustWill={(delta) => adjustWill(delta)}
        onEdit={() => { activeTab = 'personaje'; editingCharacter = true; }}
      />
      {/if}
    </main>
  {:else if !$isGM && activeTab === 'tiradas'}
    <main class="content">
      <div class="eyebrow">CONSTRUCTOR DE POOL</div>
      <h1>Tiradas</h1>
      {#if !character.created}
        <section class="card"><p>Primero debes crear tu personaje para construir una reserva de dados.</p></section>
      {:else}
        <section class="card pool-builder">
          <h2>Construye tu pool</h2>
          <label>Enfoque
            <select bind:value={selectedApproach}>
              {#each APPROACHES as approach}
                <option value={approach}>{approach} · {character.approaches[approach] || 0}d6</option>
              {/each}
            </select>
          </label>          <label>Rasgo
            <select bind:value={selectedTrait}>
              <option value="">Sin Rasgo</option>
              {#each character.traits as trait}
                <option value={trait}>{traitLabel(trait, selectedGenre)}</option>
              {/each}
            </select>
          </label>
          <div class="modifier-picker">
            <span>Modificador</span>
            <div class="modifier-options">
              <button class:active={rollModifier === 'normal'} class="secondary" on:click={() => rollModifier = 'normal'}>Normal</button>
              <button class:active={rollModifier === 'advantage'} class="secondary" on:click={() => rollModifier = 'advantage'}>Ventaja (+1d6)</button>
              <button class:active={rollModifier === 'disadvantage'} class="secondary" on:click={() => rollModifier = 'disadvantage'}>Desventaja (−1d6)</button>
            </div>
          </div>
          <div class="pool-summary">
            <div><small>Notación enviada a Dice+</small><strong>{diceNotation}</strong></div>
            <ul>
              <li>{selectedApproach}: +{selectedApproachScore}d6</li>
              <li>{selectedTrait ? selectedTrait + ': +1d6' : 'Sin Rasgo: +0d6'}</li>
              <li>{forcedLowRoll ? 'Voluntad 0: siempre tira 2d6 y conserva el menor; se ignoran ventaja y desventaja' : rollModifier === 'advantage' ? 'Ventaja: añade 1d6 y conserva el mayor' : rollModifier === 'disadvantage' ? (dicePool <= 0 ? 'Desventaja: reduce 1d6; al quedar en 0 dados, tira 2d6 y conserva el menor' : 'Desventaja: resta 1d6 y conserva el mayor') : 'Tirada normal: conserva el mayor'}</li>
            </ul>
          </div>
          {#if dicePlusError}<p class="error-message">{dicePlusError}</p>{/if}
          
          <button class="roll-button" disabled={!!pendingDiceRoll} on:click={rollDice}>{pendingDiceRoll ? 'Tirando…' : effortDiceBonus > 0 ? 'Tirar dados con +1d6' : 'Tirar dados con Dice+'}</button>
          {#if visibleEffortCoins > 0}
            <button class="secondary full" on:click={() => spendEffort('extra-die')} disabled={!!pendingDiceRoll || effortDiceBonus > 0}>Gastar moneda: +1d6 a la próxima tirada</button>
            {#if lastRoll}
              <button class="secondary full" on:click={() => spendEffort('reroll')} disabled={!!pendingDiceRoll}>Gastar moneda: repetir última tirada</button>
            {/if}
          {/if}
        </section>
        {#if lastRoll}
          <section class="card roll-result" class:failure={lastRoll.result === 'Fracaso'} class:consequence={lastRoll.result === 'Éxito con consecuencia'} class:success={lastRoll.result === 'Éxito limpio'} class:critical={lastRoll.result === 'Éxito crítico'}>
            <div class="roll-result-heading">
              <div><span class="result-kicker">RESULTADO DE LA TIRADA</span><h2>{lastRoll.result}</h2></div>
              {#if lastRoll.approach}<span class="result-approach">{lastRoll.approach}</span>{/if}
            </div>
            <p class="result-description">{resultDescription(lastRoll.result)}</p>
            <div class="dice-results">{#each lastRoll.dice as die, i}<span class:kept={die === lastRoll.kept && (lastRoll.notation?.includes("kl1") ? die === Math.min(...lastRoll.dice) : die === Math.max(...lastRoll.dice))} class="die">{die}</span>{/each}</div>
            <div class="kept-result">Dado conservado: <strong>{lastRoll.kept}</strong></div>
            {#if lastRoll.critical}<p class="critical-reward">Éxito crítico: recuperas 1 punto de Voluntad.</p>{/if}
            {#if lastRoll.summary}<p class="muted">{lastRoll.summary}</p>{/if}          </section>
        {/if}
        <section class="card roll-history">
          <div class="history-heading"><div><h2>Registro de tiradas</h2><p class="muted">Se conservan las últimas 50 tiradas de este personaje en esta sala.</p></div><button class="secondary clear-history" on:click={clearRollHistory} disabled={!rollHistory.length}>Borrar registro</button></div>
          {#if rollHistory.length}
            <div class="history-list">
              {#each rollHistory as entry}
                <article class="history-entry">
                  <div class="history-meta"><strong>{entry.result}</strong><span>{entry.approach}</span><time>{new Date(entry.timestamp).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</time></div>
                  <div class="history-dice">{#each entry.dice as die}<span class:kept={die === entry.kept && (entry.notation?.includes('kl1') ? die === Math.min(...entry.dice) : die === Math.max(...entry.dice))} class="die small-die">{die}</span>{/each}<span class="history-kept">Conservado: {entry.kept}</span></div>
                </article>
              {/each}
            </div>
          {:else}
            <p class="muted">Todavía no hay tiradas registradas.</p>
          {/if}
          <div class="result-thresholds">
            <span><b>1–3</b> Fallo</span><span><b>4–5</b> Éxito con consecuencia</span><span><b>6</b> Éxito limpio</span><span><b>2 o más 6</b> Éxito crítico</span>
          </div>
        </section>
      {/if}
    </main>
  {:else if $isGM && activeTab === 'gm'}
    <main class="content gm-content">
      {#if activeTab === 'gm'}
      <div class="eyebrow">HERRAMIENTAS DEL NARRADOR</div><h1>Controles</h1>
      <p class="muted">Administra los conflictos y sus participantes durante la sesión.</p>
      <section class="gm-conflict-section">
        <h2>Gestión de conflictos</h2>
        <section class="card gm-conflict-card">
          <div class="gm-conflict-top">
            <div class="gm-conflict-danger">
              <h3>Peligro</h3>
              <div class="danger-levels">{#each ['Bajo', 'Medio', 'Alto'] as danger}<button class:active={gmTracker.conflict.danger === danger} class="secondary" on:click={() => setConflictDanger(danger)}>{danger}</button>{/each}</div>
            </div>
            <div class="gm-conflict-resistance">
              <span class="muted">Resistencia</span>
              <strong>{gmTracker.conflict.resistance ?? initialConflictResistance}</strong>
              <small>{conflictParticipants.length} participante(s) · Base: {initialConflictResistance}</small>
              <div class="resistance-controls compact-resistance-controls">
                <button class="secondary" on:click={() => adjustConflictResistance(-1)} disabled={gmTracker.conflict.active || (gmTracker.conflict.resistance ?? initialConflictResistance) <= 0}>−1</button>
                <button on:click={() => adjustConflictResistance(1)} disabled={gmTracker.conflict.active}>+1</button>
                <button class="secondary" on:click={resetConflictResistance} disabled={gmTracker.conflict.active}>Restablecer</button>
              </div>
            </div>
          </div>
          <div class="gm-conflict-participants">
            <h3>Personajes</h3>
            {#if gmTracker.conflict.active}<small class="muted">Marca para eximir del conflicto. Tiradas: dos por personaje para completar sus dos rondas.</small>{:else}<small class="muted">Al iniciar, todos entrarán en conflicto automáticamente.</small>{/if}
            {#if partyMembers.length === 0}
              <p class="muted">No hay personajes creados.</p>
            {:else}
              <div class="gm-conflict-participant-list">
                {#each partyMembers as player}
                  <label class="gm-conflict-participant">
                    <span>{getPlayerCharacter(player)?.name || player.name}{#if gmTracker.conflict.active && !conflictExemptIds.includes(player.id)} <small class="conflict-roll-progress">{Math.min(2, Number(gmTracker.conflict.rollCounts?.[player.id] || 0))}/2</small>{/if}</span>
                    <input type="checkbox" checked={gmTracker.conflict.active === true && conflictExemptIds.includes(player.id)} on:change={(event) => toggleCharacterConflict(player.id, event.currentTarget.checked)} disabled={!gmTracker.conflict.active}>
                  </label>
                {/each}
              </div>
            {/if}
          </div>
          <p class="muted">Todos los personajes participan al iniciar. Marca la casilla para eximir a alguien; si la desmarcas durante el conflicto, entra y comienza a contar sus dos tiradas. El peligro determina la pérdida de Voluntad al fracasar. Cada 6 reduce la Resistencia en 1; un 4 o 5 consigue la acción con una consecuencia, pero no reduce Resistencia. Fallo (1–3): Bajo −1 Voluntad · Medio −2 · Alto −3.</p>
          {#if gmTracker.conflict.result}<p class="conflict-result">{gmTracker.conflict.result}</p>{/if}
          <div class="gm-conflict-actions"><button class="conflict-toggle-button" class:conflict-running={gmTracker.conflict.active} on:click={() => setConflictActive(!gmTracker.conflict.active)}>{gmTracker.conflict.active ? 'Terminar conflicto' : 'Iniciar conflicto'}</button><button class="conflict-toggle-button" class:conflict-running={gmTracker.conflict.singleRollRisk?.active === true} on:click={() => setSingleRollRisk(!gmTracker.conflict.singleRollRisk?.active)}>{gmTracker.conflict.singleRollRisk?.active === true ? 'Cancelar tirada con riesgo' : 'Tirada con riesgo'}</button><p class="muted gm-conflict-status">{gmTracker.conflict.singleRollRisk?.active === true ? `Riesgo ${gmTracker.conflict.singleRollRisk.danger} pendiente: lo asumirá quien realice la primera tirada.` : (gmTracker.conflict.active ? 'Conflicto activo · finaliza cuando cada personaje no exento complete dos tiradas.' : 'No hay un conflicto activo.')}</p></div>
        </section>
      </section>

      {/if}
    </main>
  {:else if !$isGM && activeTab === 'pnj-importantes'}
    <main class="content player-important-npcs">
      <div class="eyebrow">PERSONAJES DE LA PARTIDA</div>
      <h1>PNJ importantes</h1>
      {#if sharedGmNpcs.length}
        <div class="gm-npc-list">
          {#each sharedGmNpcs as entry (entry.index)}
            <article class="gm-npc-card">
              <div class="gm-npc-heading">
                <div><small>PNJ importante</small><h3>{entry.npc.name}</h3></div>
              </div>
              {#if entry.npc.portrait}
                <img class="gm-npc-portrait" src={entry.npc.portrait} alt="Retrato de {entry.npc.name}" />
              {/if}
              <div class="gm-npc-details"><section><h4>Descripción</h4><p>{entry.npc.appearance}</p></section><section><h4>Carácter</h4><p>{entry.npc.personality}</p></section></div>
            </article>
          {/each}
        </div>
      {:else}
        <section class="card"><p class="muted">El narrador todavía no ha compartido ningún PNJ importante.</p></section>
      {/if}
    </main>
  {:else if !$isGM && activeTab === 'notas'}
    <main class="content notes-content">
      <div class="eyebrow">CUADERNO DE PARTIDA</div>
      <h1>Notas</h1>
      <p class="notes-intro">Anota pistas, nombres, lugares, acontecimientos o cualquier detalle importante de la partida. Tus notas se guardan automáticamente y quedan asociadas a tu jugador.</p>
      <section class="card">
        <label for="player-notes">Mis notas</label>
        <textarea id="player-notes" class="player-notes" bind:value={character.notes} on:input={updateCharacter} placeholder="Escribe aquí tus notas de la partida..." rows="18"></textarea>
        <small class="muted">Guardado automático.</small>
      </section>
    </main>
  {:else if $isGM && activeTab === 'pnj'}
    <main class="content gm-content">
      <div class="eyebrow">HERRAMIENTAS DEL NARRADOR</div>
      <h1>Personajes no jugadores</h1>
      <p class="muted">Elige una ambientación para generar cinco personajes no jugadores aleatorios de ese mismo estilo. Puedes reemplazar cada personaje de manera individual.</p>
      <section class="card gm-npc-section">
        <label for="gm-npc-genre">Ambientación</label>
        <select id="gm-npc-genre" bind:value={selectedGmNpcGenre} on:change={changeGmNpcGenre}>
          {#each GM_NPC_GENRES as genre}
            <option value={genre.id}>{genre.label}</option>
          {/each}
        </select>
        <label for="gm-npc-gender">Sexo de los PNJ</label>
        <select id="gm-npc-gender" bind:value={selectedGmNpcGender} on:change={changeGmNpcGender}>
          <option value="male">Hombre</option>
          <option value="female">Mujer</option>
        </select>
        <div class="gm-npc-list">
          {#each gmNpcCharacters as npc, index (index)}
            <article class="gm-npc-card">
              <div class="gm-npc-heading">
                <div><small>{GM_NPC_GENRES.find((item) => item.id === selectedGmNpcGenre)?.label} · PNJ {index + 1}</small></div>
                <div class="gm-npc-actions">
                  <button class="secondary gm-npc-reroll" aria-label="Regenerar todo el PNJ" title="Generar un PNJ completamente nuevo" on:click={() => rerollGmNpc(index)}>🎲</button>
                  <button class:shared={isGmNpcShared(index)} class="secondary gm-npc-share" disabled={gmNpcShareBusy} aria-pressed={isGmNpcShared(index)} title={isGmNpcShared(index) ? 'Dejar de compartir con los jugadores' : 'Compartir con los jugadores'} on:click={() => toggleGmNpcShare(index)}>{gmNpcShareBusy ? 'Guardando…' : isGmNpcShared(index) ? 'Compartido ✓' : 'Compartir'}</button>
                </div>
              </div>
              <div class="gm-npc-portrait-row">
                {#if npc.portrait}
                  <img class="gm-npc-portrait" src={npc.portrait} alt="Retrato de {npc.name}" />
                {:else}
                  <div class="gm-npc-portrait gm-npc-portrait-empty">Sin imagen</div>
                {/if}
                <div class="gm-npc-portrait-actions">
                  <label class="secondary gm-npc-upload"> {npc.portrait ? 'Cambiar imagen' : 'Subir imagen'}
                    <input type="file" accept="image/*" aria-label="Subir imagen del PNJ" on:change={(event) => uploadGmNpcPortrait(index, event)} />
                  </label>
                  {#if npc.portrait}
                    <button type="button" class="secondary" on:click={() => removeGmNpcPortrait(index)}>Quitar imagen</button>
                  {/if}
                </div>
              </div>
              <div class="gm-npc-editor">
                <section class="gm-npc-edit-field">
                  <div class="gm-npc-field-heading"><h4>Nombre</h4><button type="button" class="gm-npc-field-random" title="Generar otro nombre" aria-label="Generar otro nombre" on:click={() => randomizeGmNpcField(index, 'name')}>🎲</button></div>
                  <input aria-label="Nombre del PNJ" bind:value={npc.name} on:change={() => saveGmNpc(index)} />
                </section>
                <section class="gm-npc-edit-field">
                  <div class="gm-npc-field-heading"><h4>Descripción</h4><button type="button" class="gm-npc-field-random" title="Generar otra descripción" aria-label="Generar otra descripción" on:click={() => randomizeGmNpcField(index, 'appearance')}>🎲</button></div>
                  <textarea aria-label="Descripción del PNJ" rows="3" bind:value={npc.appearance} on:change={() => saveGmNpc(index)}></textarea>
                </section>
                <section class="gm-npc-edit-field">
                  <div class="gm-npc-field-heading"><h4>Carácter</h4><button type="button" class="gm-npc-field-random" title="Generar otro carácter" aria-label="Generar otro carácter" on:click={() => randomizeGmNpcField(index, 'personality')}>🎲</button></div>
                  <textarea aria-label="Carácter del PNJ" rows="3" bind:value={npc.personality} on:change={() => saveGmNpc(index)}></textarea>
                </section>
              </div>
            </article>
          {/each}
        </div>
      </section>
      <section class="card gm-npc-notes">
        <h3>Notas del narrador</h3>
        <textarea rows="4" bind:value={gmNpcNotes} on:input={saveGmNpcNotes} placeholder="Anota aquí ideas, detalles o información relacionada con estos personajes..."></textarea>
      </section>
    </main>
  {:else if !$isGM && activeTab === 'notas'}
    <main class="content player-notes-content">
      <div class="eyebrow">NOTAS PERSONALES</div>
      <h1>Notas</h1>
      <p class="notes-intro">Estas notas son privadas y solo tú puedes verlas. Se guardan automáticamente mientras escribes.</p>
      <section class="card">
        <label for="player-personal-notes">Tus notas</label>
        <textarea id="player-personal-notes" class="player-personal-notes" rows="18" bind:value={playerNotes} on:input={savePlayerNotes} placeholder="Escribe aquí tus notas de la partida..."></textarea>
        <small class="sync-note">Guardado automático activado.</small>
      </section>
    </main>
  {:else if activeTab === 'lineas-velos'}
    <main class="content lines-veils-content">
      <div class="eyebrow">ACUERDOS DE SEGURIDAD DE LA PARTIDA</div>
      <h1>Líneas y velos</h1>
      <p class="notes-intro">Estos acuerdos son compartidos por toda la mesa. Cualquier participante puede leerlos, añadir contenido, modificarlo o borrarlo en cualquier momento.</p>
      <section class="card">
        <h2>Líneas</h2>
        <p>Temas o contenidos que no deben aparecer en la partida. Se excluyen por completo.</p>
        <label for="shared-lines">Límites acordados</label>
        <textarea id="shared-lines" class="shared-safety-text" rows="8" bind:value={linesVeils.lines} on:input={(event) => updateLinesVeils('lines', event.currentTarget.value)} placeholder="Escribe aquí los temas que no deben aparecer en la partida..."></textarea>
      </section>
      <section class="card">
        <h2>Velos</h2>
        <p>Temas que pueden existir en la historia, pero que no se describen en detalle ni se representan directamente. Se dejan fuera de escena.</p>
        <label for="shared-veils">Contenidos que quedan fuera de escena</label>
        <textarea id="shared-veils" class="shared-safety-text" rows="8" bind:value={linesVeils.veils} on:input={(event) => updateLinesVeils('veils', event.currentTarget.value)} placeholder="Escribe aquí los temas que pueden existir, pero deben quedar fuera de escena..."></textarea>
      </section>
      <p class="sync-note">Los cambios se comparten con todos los participantes de la sala y cualquiera puede editarlos o eliminarlos.</p>
    </main>
  {:else if activeTab === 'reglamento'}
    <main class="content rules-content">
      <div class="eyebrow">SISTEMA DE JUEGO</div>
      <h1>Reglamento MIMPROV</h1>
      <p class="rules-intro">Resumen de las reglas para jugadores y narrador. Esta sección es de consulta y no modifica las fichas ni el seguimiento de la partida.</p>

      <section class="card">
        <h2>1. Creación de personajes</h2>
        <p>Cada personaje se define mediante su nombre, arquetipo, concepto, edad, apariencia, cuatro Enfoques, cuatro Rasgos y su equipo. Elige primero el arquetipo y después escribe el concepto.</p>
        <ul>
          <li><strong>Valiente:</strong> Tenacidad 1 e Instinto 1; Peleador y Superviviente.</li>
          <li><strong>Investigador:</strong> Disciplina 1 e Ingenio 1; Investigador y Conocedor de...</li>
          <li><strong>Atlético:</strong> Tenacidad 1 e Instinto 1; Atlético y Superviviente.</li>
          <li><strong>Sociable:</strong> Disciplina 1 e Ingenio 1; Persuasivo y Liderazgo.</li>
          <li><strong>Arquetipo:</strong> aporta 2 puntos de Enfoque, repartidos entre dos Enfoques distintos (1 punto en cada uno), y 2 Rasgos fijos.</li>
          <li><strong>Enfoques:</strong> distribuye los otros 2 puntos exclusivamente entre los dos Enfoques que no recibieron puntos del arquetipo. Puedes asignarlos ambos al mismo o repartirlos entre ambos. Los Enfoques del arquetipo permanecen en 1 y ninguno puede superar 2; empiezas con 4 puntos en total.</li>
          <li><strong>Rasgos:</strong> conserva los 2 Rasgos fijos y escoge otros 2. Cada Rasgo aporta +1 dado cuando resulta directamente relevante.  También puedes elegir «Personalizado», escribir un nombre y una descripción, y acordar su alcance con el Narrador.</li>
          <li><strong>Equipo:</strong> cada Rasgo proporciona tres espacios de objetos asociados. Debes completar al menos 12 objetos para terminar la creación.</li>
          <li><strong>Voluntad:</strong> comienzas con 4 puntos y tu máximo inicial también es 4.</li>
          <li><strong>Monedas de esfuerzo:</strong> comienzas cada sesión con 3 monedas. El arquetipo y el concepto forman juntos la identidad del personaje: puedes gastar una moneda cuando la acción esté relacionada con el arquetipo o con el concepto. Puedes añadir 1d6 a una tirada o volver a lanzar todos sus dados. Gastar una moneda no genera Estados.</li>
        </ul>
      </section>

      <section class="card">
        <h2>2. Resolución de acciones</h2>
        <p>Cuando una acción tiene un resultado incierto y relevante, el narrador pide una tirada. La reserva se calcula así:</p>
        <div class="rules-formula">Reserva base = Enfoque + Rasgo aplicable + Ayuda</div>
        <ul>
          <li><strong>Enfoque:</strong> aporta tantos dados como puntos tengas en el Enfoque elegido.</li>
          <li><strong>Rasgo:</strong> añade 1 dado si el Rasgo es pertinente para la acción. Solo se aplica un Rasgo por tirada.</li>
          <li><strong>Ayuda:</strong> añade 1 dado si otro personaje tiene el mismo Rasgo y puede colaborar. En un conflicto, ayudar consume la acción de quien ayuda; solo una persona puede ayudar por tirada.</li>
          <li><strong>Estado:</strong> resta 1 dado cuando el Estado correspondiente afecta al Enfoque utilizado.</li>
          <li><strong>Ventaja:</strong> añade 1 dado a la reserva.</li>
          <li><strong>Desventaja:</strong> resta 1 dado a la reserva. Ventaja y Desventaja se cancelan entre sí.</li>
          <li><strong>Equipo:</strong> no concede dados por sí mismo; puede ser necesario para usar un Rasgo o justificar Ventaja.</li>
          <li><strong>Monedas de esfuerzo:</strong> permiten añadir 1d6 o repetir la tirada ignorando penalizaciones de Estados y Desventaja.</li>
          <li><strong>Reserva de 0 o menos:</strong> tira 2d6 y conserva el resultado menor.</li>
        </ul>
        <p>En una tirada normal se conserva el dado más alto. Con desventaja también se conserva el más alto de los dados que se tiren.</p>
        <div class="rules-outcomes">
          <div><strong>1–3</strong><span>Fracaso</span></div>
          <div><strong>4–5</strong><span>Éxito con consecuencia</span></div>
          <div><strong>6</strong><span>Éxito limpio</span></div>
        </div>
        <p>Si en una tirada aparecen dos o más resultados de 6, obtienes un <strong>éxito crítico</strong> y recuperas 1 punto de Voluntad, sin superar tu máximo.</p>
        <p class="muted">Los Estados asignados por el narrador aplican automáticamente −1d6 cuando afectan al Enfoque utilizado. El jugador no puede seleccionar ni añadir Estados manualmente a la tirada.</p>
      </section>

      <section class="card">
        <h2>3. Voluntad</h2>
        <p>La Voluntad representa la capacidad del personaje para sostenerse frente a la presión. Su máximo es 4. El Narrador determina cuándo un descanso suficiente o una atención médica adecuada permite recuperar 2 puntos; la recuperación no se duplica por combinar ambos ni se repite sin un nuevo periodo de descanso o atención.</p>
        <ul>
          <li>Comienzas con 4 puntos de Voluntad.</li>
          <li>Un éxito crítico recupera 1 punto, sin superar el máximo.</li>
          <li>Al descansar recuperas 2 puntos, sin superar el máximo.</li>
          <li>Cuando llegas a 0 Voluntad, todas tus tiradas pasan a ser 2d6 conservando el resultado menor, independientemente de la reserva, la ventaja o la desventaja.</li>
        </ul>
      </section>

      <section class="card">
        <h2>4. Estados</h2>
        <p>Los Estados representan condiciones que dificultan determinadas acciones. Cada Estado aplica una penalización de −1 dado al Enfoque asociado.</p>
        <ul>
          <li><strong>Mermado — Instinto:</strong> lesión o limitación física.</li>
          <li><strong>Debilitado — Tenacidad:</strong> enfermedad, intoxicación o debilidad física.</li>
          <li><strong>Ansioso — Disciplina:</strong> miedo, terror o intimidación.</li>
          <li><strong>Confundido — Ingenio:</strong> percepción o pensamiento alterados.</li>
          <li><strong>Abrumado no es un Estado:</strong> es una condición automática al llegar a 0 Voluntad. El personaje sigue actuando, pero tira 2d6 y conserva el menor, incluso con Ventaja o Desventaja. Solo obtiene un crítico si ambos dados muestran 6. Desaparece al recuperar al menos 1 punto.</li>
        </ul>
        <p>Descansar no elimina Estados. Cada Estado debe resolverse mediante su propio procedimiento; quitar uno no elimina los demás. Abrumado no es un Estado seleccionable: aparece automáticamente al llegar a 0 Voluntad y desaparece al recuperar al menos 1 punto.</p>
      </section>

      <section class="card">
        <h2>5. Monedas de esfuerzo</h2>
        <p>Cada personaje recibe 3 monedas de esfuerzo al comienzo de cada sesión. Las monedas no gastadas no se acumulan: al iniciar una nueva sesión, todos vuelven a tener 3.</p>
        <ul>
          <li>El jugador señala brevemente cómo la acción se relaciona con su Arquetipo o Concepto; el Narrador decide si es pertinente para la ficción. No hace falta una justificación extensa.</li>
          <li>Antes de una tirada, puedes gastar una moneda para añadir 1d6 a la reserva. Si estás Abrumado, esta opción no modifica la tirada: debes respetar los 2d6 y conservar el menor.</li>
          <li>Después de una tirada, puedes gastar una moneda para repetir todos los dados ignorando las penalizaciones de Estados y Desventaja. Debes aceptar el nuevo resultado. Si estás Abrumado, repites 2d6 y conservas el menor.</li>
          <li>Gastar una moneda no genera Estados ni consecuencias automáticas adicionales.</li>
          <li>El descanso no recupera monedas de esfuerzo.</li>
        </ul>
      </section>

      <section class="card">
        <h2>6. Descanso</h2>
        <p>El Narrador determina cuándo ha transcurrido un periodo suficiente y seguro para descansar o cuándo la atención médica es adecuada. En ese caso recuperas 2 puntos de Voluntad en total, sin superar 4; no se acumulan ambas cosas ni se repite la recuperación sin un nuevo periodo de descanso o atención.</p>
        <ul>
          <li>El descanso no recupera monedas de esfuerzo.</li>
          <li>Conservas los Estados que tengas; el descanso no los elimina.</li>
        </ul>
      </section>

      <section class="card">
        <h2>7. Conflictos</h2>
        <p>El Narrador selecciona qué personajes participan. Solo ellos cuentan para la Resistencia y pueden contribuir a resolver el conflicto.</p>
        <ul>
          <li>El conflicto dura un máximo de dos rondas. Cada participante dispone de una acción por ronda.</li>
          <li>La Resistencia base equivale a 2 puntos por participante. El Narrador puede ajustarla antes de comenzar para representar la escala o fortaleza de la oposición.</li>
          <li>Cada dado que muestre un 6 reduce la Resistencia en 1. Un 4 o 5 logra la acción con una consecuencia, pero no reduce Resistencia. Un fracaso pierde Voluntad según el peligro: <strong>Bajo −1, Medio −2, Alto −3</strong>.</li>
          <li>Victoria decisiva: la Resistencia llega a 0. Victoria por resistencia: al terminar la segunda ronda, la Voluntad conjunta de los participantes, incluidos los Abrumados, iguala o supera la Resistencia restante. La igualdad es victoria.</li>
          <li>Derrota: todos los participantes llegan a 0 Voluntad o, al terminar la segunda ronda, la Voluntad conjunta es inferior a la Resistencia restante.</li>
          <li>El Narrador administra el nivel de peligro, la Resistencia y los Estados de los personajes. El Riesgo determina el coste del fracaso, no la dificultad de la oposición.</li>
        </ul>
      </section>

      <section class="card">
        <h2>9. Dirección de juego</h2>
        <p>El Narrador determina cuándo una acción requiere una tirada, qué Enfoque corresponde, si un Rasgo resulta aplicable y qué consecuencias tiene el resultado. Durante un conflicto, ayudar a otro participante consume la acción de quien ayuda; el ayudante debe tener el mismo Rasgo y solo una persona puede ayudar en cada tirada. Las reglas no establecen rondas, turnos, ataques ni movimientos automáticos: esos elementos se resuelven según la situación y la dirección del narrador.</p>
        <p>Las tiradas se realizan mediante Dice+. La aplicación sincroniza las fichas, la Voluntad, los Estados, las monedas de esfuerzo y el estado del conflicto con la sala de Owlbear Rodeo.</p>
      </section>
    </main>
  {/if}
</div>

<style lang="scss">
  :global(body) { background:#202124; color:#eee; min-width:320px; }
  :global(button), :global(input), :global(textarea), :global(select) { font:inherit; }
  .app-shell { min-height:100vh; background:#202124; color:#eee; }
  .main-tabs { display:flex; gap:2px; background:#141516; padding:0 1rem; position:sticky; top:0; z-index:5; }
  .main-tabs button { border:0; border-bottom:3px solid transparent; background:transparent; color:#aaa; padding:1rem 1.2rem; cursor:pointer; }
  .main-tabs button.active { color:#f2c879; border-bottom-color:#d5a64b; }
  .content { width:min(900px,92%); margin:0 auto; padding:2rem 0 4rem; }
  .player-personal-notes {
    display:block; width:100%; min-height:22rem; box-sizing:border-box; resize:vertical;
    padding:.85rem; border:1px solid rgba(213,166,75,.45); border-radius:.4rem;
    background:rgba(0,0,0,.22); color:#eee; font:inherit; line-height:1.5;
  }
  .player-personal-notes:focus { outline:1px solid #d5a64b; }
  .notes-intro { margin:.3rem 0 1.2rem; line-height:1.7; }
  .player-notes { min-height:24rem; line-height:1.65; resize:vertical; }
  .shared-safety-text { min-height:12rem; line-height:1.65; resize:vertical; }
  .rules-content .rules-intro { margin:.2rem 0 1.2rem; }
  .rules-content .card { padding:1.35rem 1.5rem; }
  .rules-content h2 { margin-bottom:.65rem; }
  .rules-content p { line-height:1.65; }
  .rules-content ul { color:#c7c7c7; padding-left:1.35rem; line-height:1.7; }
  .rules-content li { margin:.35rem 0; }
  .rules-content li strong, .rules-content p strong { color:#f1d49d; }
  .rules-formula { margin:1rem 0; padding:.9rem 1rem; border:1px solid #806638; border-radius:6px; background:#202225; color:#f2c879; text-align:center; font-weight:750; }
  .rules-outcomes { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.6rem; margin:1rem 0; }
  .rules-outcomes div { display:flex; flex-direction:column; gap:.25rem; align-items:center; padding:.8rem .4rem; border:1px solid #55595e; border-radius:6px; background:#202225; text-align:center; }
  .rules-outcomes strong { color:#f2c879; font-size:1.35rem; }
  .rules-outcomes span { color:#ccc; font-size:.82rem; }
  h1 { color:#f2c879; margin:.4rem 0 .8rem; font-size:1.8rem; }
  h2 { color:#f2c879; font-size:1.2rem; margin:0 0 1rem; }
  h3 { color:#e8c47f; font-size:1rem; }
  p { line-height:1.5; color:#c7c7c7; }
  .eyebrow { color:#c19a54; letter-spacing:.13em; font-size:.72rem; font-weight:700; }
  .card { background:#292b2e; border:1px solid #44474b; border-radius:9px; padding:1.2rem; margin:1rem 0; }
  label { display:block; color:#ddd; margin:1rem 0; font-size:.9rem; }
  input, textarea, select { box-sizing:border-box; display:block; width:100%; margin-top:.4rem; padding:.7rem .75rem; border-radius:5px; border:1px solid #55595e; background:#1e2022; color:#f4f4f4; }
  textarea { resize:vertical; }
  button { background:#bd9143; border:1px solid #d2a954; color:#171717; padding:.65rem 1rem; border-radius:5px; font-weight:650; cursor:pointer; }
  button:disabled { opacity:.35; cursor:not-allowed; }
  button.secondary { background:#373a3e; color:#eee; border-color:#55595e; }
  button.remove { background:transparent; color:#d9a4a4; border:0; padding:.3rem .6rem; }
  .progress { height:5px; background:#444; border-radius:4px; margin:1rem 0 1.8rem; overflow:hidden; }
  .progress span { display:block; height:100%; background:#d3a34d; transition:width .2s; }
  .wizard-actions { display:flex; justify-content:flex-end; gap:.6rem; margin-top:1.5rem; }
  .approach-row { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.8rem 0; border-bottom:1px solid #414448; }
  .approach-row small { display:block; color:#aaa; margin-top:.25rem; line-height:1.45; }
  .trait-description { align-items:flex-start; }
  .trait-description > div { flex:1; }
  .trait-description small { display:block; color:#aaa; margin-top:.2rem; }
  .trait-description p { margin:.35rem 0 .5rem; font-size:.85rem; }
  .trait-line strong { display:block; color:#eee; }
  .trait-line small { display:block; color:#aaa; margin-top:.2rem; }
  .trait-line p { margin:.25rem 0 .1rem; font-size:.82rem; }
  .stepper { display:flex; align-items:center; gap:.8rem; }
  .stepper button, .will-controls button { width:2rem; height:2rem; padding:0; font-size:1.1rem; }
  .stepper b { min-width:1rem; text-align:center; }
  .total-points { margin-top:1rem; color:#e1a5a5; font-weight:650; }
  .total-points.valid { color:#9bc99b; }
  .trait-picker { display:grid; grid-template-columns:1fr auto; gap:.5rem; align-items:end; }
  .name-generator { display:grid; grid-template-columns:1fr 1fr auto; gap:.55rem; align-items:end; margin:.2rem 0 .6rem; }
  .concept-generator { grid-template-columns:1fr auto; }
  .name-generator label { margin:.5rem 0; }
  .name-dice { min-height:2.65rem; white-space:nowrap; }
  .appearance-options { display:grid; gap:.45rem; max-height:18rem; overflow-y:auto; margin:.8rem 0 1rem; padding:.7rem; border:1px solid #484b50; border-radius:6px; background:#202225; }
  .appearance-options > strong { color:#e8c47f; font-size:.88rem; }
  .appearance-options button { width:100%; text-align:left; white-space:normal; line-height:1.4; background:#303338; color:#ddd; border-color:#55595e; font-weight:450; }
  .appearance-options button.chosen { background:#514126; border-color:#d8b66f; color:#fff0c9; }
  @media(max-width:600px) { .name-generator { grid-template-columns:1fr 1fr; } .concept-generator { grid-template-columns:1fr; } .name-dice { grid-column:1 / -1; } }
  .trait-picker select { grid-column:1; }
  .trait-picker input { grid-column:1; }
  .trait-picker button { grid-column:2; grid-row:1; }
  .selected-item, .inventory-row { display:flex; align-items:center; justify-content:space-between; gap:.5rem; border-bottom:1px solid #414448; padding:.35rem 0; }
  .equipment-group { padding:.2rem 0 .8rem; border-bottom:1px solid #444; }
  .equipment-group h3 { margin-bottom:.2rem; }
  .inline-label { margin:.45rem 0; }
  .inline-label input { margin:0; }
  .inventory-row input { flex:1; }
  .summary { background:#202225; border-radius:6px; padding:1rem; }
  .summary h3 { margin-bottom:.2rem; }
  .sheet-header { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; margin-bottom:1.2rem; }
  .sheet-title-group { display:flex; align-items:center; gap:1rem; min-width:0; }
  .sheet-title { min-width:0; }
  .sheet-title h1 { overflow-wrap:anywhere; }
  .character-portrait-wrap { flex:0 0 112px; }
  .character-portrait { display:block; width:112px; height:112px; object-fit:cover; border-radius:9px; border:1px solid #806638; background:#202225; }
  .character-portrait-empty { display:grid; place-items:center; color:#806638; font-size:2.2rem; font-weight:700; }
  .portrait-actions { display:flex; align-items:center; flex-wrap:wrap; gap:.5rem; margin-top:.5rem; }
  .portrait-actions small { color:#999; font-size:.75rem; }
  .portrait-upload { margin:0; }
  .gm-player-identity { display:flex; align-items:center; gap:.8rem; min-width:0; }
  .gm-player-portrait { width:52px; height:52px; object-fit:cover; border-radius:6px; border:1px solid #806638; }
  .sheet-header-actions { display:flex; flex-wrap:wrap; gap:.5rem; }
  button.danger-button { background:#4b292d; border-color:#9b555d; color:#ffd7d7; }
  .conflict-result { padding:.8rem 1rem; border:1px solid #8b713e; border-radius:6px; background:#30291d; color:#f2d18e; font-weight:650; }
  .sheet-header h1 { font-size:2rem; }
  .sheet-grid { display:grid; grid-template-columns:1fr; gap:1rem; }
  .export-actions, .modifier-options { display:flex; flex-wrap:wrap; gap:.5rem; }
  .import-button { display:inline-flex; align-items:center; margin:0; padding:.65rem 1rem; border:1px solid #55595e; border-radius:5px; background:#373a3e; color:#eee; cursor:pointer; font-weight:650; }
  .import-button input { display:none; }
  .modifier-picker { margin:1rem 0; color:#ddd; }
  .modifier-options { margin-top:.5rem; }
  .modifier-options button.active { background:#6d542b; border-color:#d8b66f; color:#fff; }
  .pool-summary { margin:1rem 0; padding:1rem; border:1px solid #555; border-radius:6px; background:#202225; }
  .pool-summary small { display:block; color:#aaa; }
  .pool-summary strong { display:block; color:#f2c879; font-size:1.5rem; margin:.2rem 0 .7rem; }
  .pool-summary ul { margin:.5rem 0 0; padding-left:1.2rem; color:#bbb; font-size:.85rem; line-height:1.7; }
  .roll-button { width:100%; margin-top:.5rem; font-size:1rem; }
  .roll-button:disabled { opacity:.6; cursor:wait; }
  .error-message { color:#f0a0a0; margin:.7rem 0; }

  .roll-result { border:1px solid #a88443; background:linear-gradient(145deg,#29251d,#222427 65%); }
  .roll-result.failure { border-color:#a65353; background:linear-gradient(145deg,#352123,#222427 70%); }
  .roll-result.consequence { border-color:#b58a43; }
  .roll-result.success, .roll-result.critical { border-color:#548b68; background:linear-gradient(145deg,#1e3027,#222427 70%); }
  .roll-result-heading,.history-heading,.history-meta { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
  .roll-result-heading h2 { margin:.2rem 0 0; font-size:1.55rem; }
  .result-kicker { color:#c5a66a; font-size:.68rem; font-weight:800; letter-spacing:.12em; }
  .result-approach { border:1px solid #555; border-radius:99px; padding:.3rem .7rem; color:#ccc; font-size:.78rem; }
  .result-description { margin:.65rem 0; color:#e2d7c4; line-height:1.55; }
  .roll-result.failure .result-description { color:#f0baba; }
  .roll-result.success .result-description,.roll-result.critical .result-description { color:#bce3c7; }
  .critical-reward { color:#bce3c7; font-weight:700; }
  .roll-history { margin-top:1rem; }
  .history-heading { align-items:flex-start; }
  .history-heading h2 { margin:0; }
  .history-heading p { margin:.25rem 0 0; }
  .clear-history { white-space:nowrap; padding:.5rem .7rem; font-size:.78rem; }
  .clear-history:disabled { opacity:.4; cursor:not-allowed; }
  .history-list { display:grid; gap:.65rem; margin-top:1rem; }
  .history-entry { border-top:1px solid #414448; padding:.7rem 0 .2rem; }
  .history-meta { flex-wrap:wrap; }
  .history-meta strong { color:#e5c47f; }
  .history-meta span,.history-meta time { color:#999; font-size:.76rem; }
  .history-dice { display:flex; align-items:center; flex-wrap:wrap; gap:.35rem; margin-top:.55rem; }
  .small-die { width:1.8rem; height:1.8rem; border-radius:5px; font-size:.95rem; }
  .history-kept { margin-left:.35rem; color:#aaa; font-size:.76rem; }
  .result-thresholds { display:flex; flex-wrap:wrap; gap:.5rem 1rem; border-top:1px solid #414448; margin-top:1rem; padding-top:.8rem; color:#aaa; font-size:.75rem; }
  .result-thresholds b { color:#e2c27d; }

  .dice-results { display:flex; flex-wrap:wrap; gap:.5rem; margin:1rem 0; }
  .die { display:grid; place-items:center; width:2.7rem; height:2.7rem; border:1px solid #777; border-radius:7px; background:#202225; color:#eee; font-size:1.3rem; font-weight:750; }
  .die.kept { border:2px solid #e0b75e; color:#f2c879; background:#514126; }
  .kept-result { color:#ccc; margin:.5rem 0; }
  .kept-result strong { color:#f2c879; font-size:1.5rem; }
  .roll-result h3 { margin:.8rem 0 .2rem; }
  .sheet-grid .card { margin:0; }
  .will-value { font-size:2.6rem; color:#f2c879; font-weight:700; }
  .will-value small { font-size:1rem; color:#aaa; }
  .will-controls { display:flex; gap:.5rem; margin:.5rem 0; }
  .muted, .sync-note { color:#999; font-size:.82rem; }
  .compact { padding:.55rem 0; }
  .compact small { display:block; max-width:26rem; color:#999; font-size:.76rem; margin-top:.2rem; line-height:1.35; }
  .score { color:#f2c879; font-weight:700; font-size:1.2rem; }
  .trait-line, .inventory-line { padding:.45rem 0; border-bottom:1px solid #414448; }
  .inventory-line small { display:block; color:#999; font-size:.72rem; }
  .full { width:100%; margin-top:.7rem; }
  .extra-info { margin:0 0 1rem; }
  .character-states { margin:0 0 1rem; }
  .state-badges { display:flex; flex-wrap:wrap; gap:.5rem; }
  .state-badge { display:inline-block; padding:.4rem .75rem; border:1px solid #9b6262; border-radius:5px; background:#492e32; color:#ffd6d6; font-weight:650; }
  .extra-info p { margin:.4rem 0; }
  .gm-content > h1 { margin-bottom:0; }

  .gm-session-section, .gm-conflict-section { margin:1.4rem 0; }
  .gm-session-section > h2, .gm-conflict-section > h2 { margin-bottom:.65rem; }
  .gm-session-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; }
  .gm-session-card { margin:0; min-width:0; }
  .gm-session-card h3, .gm-conflict-card h3 { margin:0 0 .55rem; }
  .gm-session-card p { margin:.35rem 0 .8rem; }
  .gm-session-card label { margin:.7rem 0 .35rem; }
  .gm-session-card select { margin-top:.25rem; }
  .gm-conflict-card { margin:0; }
  .gm-conflict-top { display:grid; grid-template-columns:minmax(0,1fr) minmax(240px,1fr); gap:1.5rem; align-items:center; }
  .gm-conflict-resistance { display:grid; grid-template-columns:auto auto 1fr; align-items:center; gap:.2rem .7rem; }
  .gm-conflict-resistance strong { color:#f2c879; font-size:2rem; }
  .gm-conflict-resistance small { color:#999; }
  .gm-conflict-resistance .resistance-controls { grid-column:1 / -1; margin-top:.35rem; }
  .gm-conflict-card > p { margin:.8rem 0 .25rem; }
  .gm-conflict-status { margin-bottom:0 !important; }
  .gm-conflict-actions { display:flex; align-items:center; gap:.85rem; flex-wrap:wrap; margin-top:1rem; }
  .conflict-toggle-button { border:1px solid #b58d4c; border-radius:6px; background:#b58d4c; color:#171717; padding:.65rem 1rem; font-weight:750; cursor:pointer; transition:background .2s ease,border-color .2s ease; }
  .conflict-toggle-button.conflict-running { background:#a52b32; border-color:#e0525b; color:#fff; }
  .conflict-roll-progress { color:#f2c879; font-weight:700; margin-left:.3rem; }
  .gm-characters-section { margin-top:1.4rem; }
  .gm-character-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.7rem; width:100%; margin:0; align-items:start; }
  .gm-character-list .gm-player { min-width:0; border:1px solid #484b50; border-radius:7px; background:#222427; overflow:hidden; }
  .gm-character-list .gm-player[open] { border-color:#8d7040; }
  .gm-character-list .gm-player-head { display:flex; align-items:center; justify-content:space-between; gap:.8rem; min-height:3.4rem; padding:.65rem .85rem; cursor:pointer; list-style:none; }
  .gm-character-list .gm-player-head::-webkit-details-marker { display:none; }
  .gm-character-list .gm-player-head::after { content:'＋'; flex:none; color:#d8b66f; font-size:1.1rem; }
  .gm-character-list .gm-player[open] > .gm-player-head::after { content:'−'; }
  .gm-character-list .gm-player > :not(summary) { margin-left:.85rem; margin-right:.85rem; }
  .gm-character-list .gm-player > .gm-character-information { margin-top:0; }
  .gm-character-list .gm-player > .gm-player-footer { margin-bottom:.85rem; }
  .gm-character-information { padding:.8rem 0; border-top:1px solid #414448; border-bottom:1px solid #414448; }
  .gm-character-information h4 { margin:.1rem 0 .45rem; }
  .gm-character-information .gm-stats { padding:0; }
  .gm-character-columns { display:grid; grid-template-columns:1fr 1.35fr 1fr; gap:.8rem; margin-top:.9rem; }
  .gm-character-list .gm-character-columns { grid-template-columns:1fr; }
  .gm-character-column { min-width:0; padding:.8rem; border:1px solid #414448; border-radius:7px; background:#222427; }
  .gm-character-column h4 { margin:.05rem 0 .7rem; }
  .gm-resource-control { display:flex; align-items:center; justify-content:space-between; gap:.5rem; margin:.65rem 0; color:#ccc; font-size:.85rem; }
  .gm-resource-control > span { display:grid; gap:.15rem; }
  .gm-resource-control > span b { color:#f1d49d; }
  .gm-resources-column > small { display:block; line-height:1.45; margin-top:.7rem; }
  .gm-character-column .state-grid { grid-template-columns:1fr; }
  .gm-modifiers-column .roll-modifier-toggle { width:100%; box-sizing:border-box; margin:.4rem 0; }
  .gm-modifiers-column > small { display:block; line-height:1.4; margin-top:.6rem; }
  .gm-player-footer { display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-top:1rem; padding-top:.8rem; border-top:1px solid #414448; }
  .gm-player-footer .conflict-character-toggle { margin:0; }
  .gm-conflict-participants { margin:.9rem 0; padding:.8rem; border:1px solid #414448; border-radius:7px; }
  .gm-conflict-participants h3 { margin:0 0 .55rem; font-size:.95rem; }
  .gm-conflict-participant-list { display:grid; gap:.25rem; }
  .gm-conflict-participant { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.45rem .15rem; cursor:pointer; }
  .gm-conflict-participant input { width:1.1rem; height:1.1rem; margin:0; accent-color:#c19a54; }
  .gm-player-footer .danger-button { margin-left:auto; }

  .gm-npc-portrait-row { display:flex; align-items:center; gap:1rem; margin:.7rem 0; }
  .gm-npc-portrait { display:block; width:112px; height:112px; flex:none; object-fit:cover; border:1px solid #806638; border-radius:8px; background:#202225; }
  .gm-npc-portrait-empty { display:grid; place-items:center; color:#999; font-size:.8rem; }
  .gm-npc-portrait-actions { display:flex; flex-wrap:wrap; align-items:center; gap:.5rem; }
  .gm-npc-upload { display:inline-flex; align-items:center; min-height:2.5rem; padding:.5rem .8rem; border:1px solid #55595e; border-radius:5px; background:#373a3e; color:#eee; cursor:pointer; font-weight:650; }
  .gm-npc-upload input { display:none; }
  @media(max-width:600px) { .gm-npc-portrait-row { align-items:flex-start; flex-direction:column; } }
  .gm-npc-list { display:grid; gap:.7rem; }
  .gm-npc-card { padding:1rem; border:1px solid #484b50; border-radius:9px; background:linear-gradient(145deg,#292b2e,#202225); box-shadow:0 3px 10px #0003; }
  .gm-npc-heading { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
  .gm-npc-actions { display:flex; align-items:center; gap:.4rem; }
  .gm-npc-share { min-height:2.6rem; white-space:nowrap; border-color:#668e70; color:#d8f0dc; }
  .gm-npc-share.shared { background:#24452e; border-color:#70b982; color:#d9ffe2; }
  .gm-npc-heading small { color:#c19a54; letter-spacing:.08em; text-transform:uppercase; font-size:.7rem; font-weight:700; }
  .gm-npc-heading h3 { margin:.2rem 0 .5rem; font-size:1.25rem; color:#f2d9a4; }
  .gm-npc-editor { display:grid; gap:.7rem; margin-top:.7rem; }
  .gm-npc-edit-field { min-width:0; padding:.75rem; border:1px solid #414448; border-radius:7px; background:#1d1f21; }
  .gm-npc-field-heading { display:flex; align-items:center; justify-content:space-between; gap:.5rem; margin-bottom:.4rem; }
  .gm-npc-field-heading h4 { margin:0; color:#d8b66f; font-size:.82rem; letter-spacing:.04em; text-transform:uppercase; }
  .gm-npc-field-random { flex:none; width:2rem; min-height:2rem; padding:.2rem; }
  .gm-npc-edit-field input,.gm-npc-edit-field textarea { width:100%; box-sizing:border-box; margin:0; }
  .gm-npc-edit-field textarea { min-height:4.5rem; resize:vertical; }
  .gm-npc-details { display:grid; grid-template-columns:1fr 1fr; gap:.75rem; margin-top:.7rem; }
  .gm-npc-details section { min-width:0; padding:.75rem; border:1px solid #414448; border-radius:7px; background:#1d1f21; }
  .gm-npc-details h4 { margin:0 0 .35rem; color:#d8b66f; font-size:.82rem; letter-spacing:.04em; text-transform:uppercase; }
  .gm-npc-details p { margin:0; line-height:1.55; color:#ddd; }
  @media(max-width:600px) { .gm-npc-details,.gm-npc-editor { grid-template-columns:1fr; } }
  .gm-npc-card p { margin:.45rem 0 0; line-height:1.6; }
  .gm-npc-card p strong { color:#e8c47f; }
  .gm-npc-reroll { width:2.6rem; height:2.6rem; padding:0; font-size:1.2rem; }
  .gm-npc-token-button { width:100%; margin-top:.7rem; border:1px solid #c19a54; color:#e8c47f; background:#302a20; }
  .gm-npc-token-button:disabled { opacity:.55; cursor:wait; }
  .gm-npc-notes h3 { margin:0 0 .6rem; }
  .gm-npc-notes textarea { width:100%; min-height:5.5rem; resize:vertical; box-sizing:border-box; }
  .character-tabs { display:flex; flex-wrap:wrap; gap:.4rem; margin:.8rem 0 1rem; border-bottom:1px solid #444; padding-bottom:.6rem; }
  .character-tabs button { background:#292929; color:#ddd; border:1px solid #555; border-radius:6px; padding:.55rem .8rem; cursor:pointer; }
  .character-tabs button.active { background:#6d542b; border-color:#d8b66f; color:#fff; }
  .gm-player { border-top:1px solid #444; padding:1rem 0; }
  .gm-player-head { display:flex; justify-content:space-between; align-items:center; gap:1rem; }
  .gm-player-actions { display:flex; align-items:center; flex-wrap:wrap; gap:.6rem; }
  .conflict-character-toggle { display:inline-flex; align-items:center; gap:.45rem; margin:0; padding:.5rem .7rem; border:1px solid #9b555d; border-radius:6px; background:#302124; color:#ffdede; cursor:pointer; }
  .conflict-character-toggle input { width:auto; margin:0; accent-color:#d64b55; }
  .roll-modifier-toggle { display:inline-flex; align-items:center; gap:.4rem; margin:0; padding:.5rem .65rem; border:1px solid #777; border-radius:6px; background:#292929; color:#eee; cursor:pointer; }
  .roll-modifier-toggle input { width:auto; margin:0; }
  .advantage-toggle { border-color:#668e70; background:#202b23; color:#d8f0dc; }
  .advantage-toggle input { accent-color:#6cbb7b; }
  .disadvantage-toggle { border-color:#9b555d; background:#302124; color:#ffdede; }
  .disadvantage-toggle input { accent-color:#d64b55; }
  .gm-player-head h3 { margin:.1rem 0; }
  .gm-player-head small { color:#999; }
  .gm-stats { display:grid; gap:.4rem; padding:.6rem 0; color:#ccc; font-size:.85rem; }
  .gm-stats b { color:#f1d49d; }
  .gm-player h4 { color:#d8b66f; margin:1.1rem 0 .4rem; }
  .approach-buttons { display:flex; flex-wrap:wrap; gap:.35rem; margin:.5rem 0; }
  .approach-buttons button { font-size:.75rem; padding:.45rem .6rem; }
  .state-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.4rem; }
  .check-row { display:flex; align-items:flex-start; gap:.6rem; margin:.4rem 0; padding:.5rem; background:#222427; border-radius:5px; }
  .check-row input { width:auto; margin:.2rem 0 0; }
  .check-row small { display:block; color:#999; margin-top:.2rem; }
  .danger-levels, .resistance-controls { display:flex; flex-wrap:wrap; gap:.5rem; }
  .participant-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.4rem; margin:.7rem 0; }
  .participant-list .check-row { margin:0; }
  .danger-levels button.active { background:#6d542b; border-color:#d8b66f; color:#fff; }
  .resistance-value { color:#f2c879; font-size:3rem; font-weight:750; margin:.4rem 0; }
  .control-subcard { margin:1rem 0 0; padding:1rem; background:#222427; }
  .control-subcard h3 { margin:0 0 .5rem; }
  .control-subcard h4 { margin:.8rem 0 .4rem; color:#d8b66f; }
  .resistance-card { max-width:520px; }
  .resistance-summary { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin:.7rem 0 .3rem; }
  .resistance-summary div { display:flex; align-items:baseline; gap:.65rem; }
  .resistance-summary strong { color:#f2c879; font-size:1.8rem; }
  .resistance-summary small { color:#999; }
  .compact-resistance-controls button { padding:.4rem .7rem; font-size:.82rem; }
  .gm-adjust-row { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
  .gm-adjust-row .stepper { gap:.45rem; }
  .gm-adjust-row .stepper button { width:1.75rem; height:1.75rem; font-size:1rem; }
  .effort-adjust-row { justify-content:flex-start; }
  @media(max-width:600px) {
    .sheet-grid, .state-grid { grid-template-columns:1fr; }
    .sheet-header { display:block; } .sheet-title-group { align-items:flex-start; } .character-portrait-wrap { flex-basis:76px; } .character-portrait { width:76px; height:76px; }
    .sheet-header-actions { margin-top:.7rem; }
    .sheet-header button { margin-top:0; }
    .trait-picker { grid-template-columns:1fr; }
    .trait-picker button { grid-column:1; grid-row:auto; }
  }
  .system-conflict-toast { position:fixed; z-index:10001; top:1.2rem; left:50%; transform:translateX(-50%); display:grid; gap:.25rem; width:min( min(90vw, 34rem), calc(100vw - 2rem)); box-sizing:border-box; padding:1rem 1.4rem; border:2px solid currentColor; border-radius:9px; text-align:center; box-shadow:0 8px 28px #000b; animation:conflict-toast-in .35s ease-out; pointer-events:none; }
  .system-conflict-toast strong { font-size:clamp(1.25rem, 4vw, 1.9rem); letter-spacing:.06em; }
  .system-conflict-toast span { font-size:.95rem; line-height:1.4; }
  .system-conflict-toast.victory-decisive { color:#d8ffe2; background:#145b32; border-color:#55c878; }
  .system-conflict-toast.victory-resistance { color:#fff0c4; background:#725019; border-color:#e2bd61; }
  .system-conflict-toast.defeat { color:#ffe0e0; background:#741f28; border-color:#ff6666; }
  @keyframes conflict-toast-in { from { opacity:0; transform:translate(-50%, -18px) scale(.97); } to { opacity:1; transform:translate(-50%, 0) scale(1); } }
  .system-roll-toast { position: fixed; z-index: 10000; top: 1.2rem; left: 50%; transform: translateX(-50%); padding: .9rem 1.6rem; border: 2px solid currentColor; border-radius: 8px; font-size: clamp(1.1rem, 3vw, 1.65rem); font-weight: 900; letter-spacing: .04em; text-align: center; box-shadow: 0 8px 28px #0009; animation: roll-toast-in .2s ease-out; pointer-events: none; }
  .system-roll-toast.success { color: #fff; background: #218b45; border-color: #55c878; }
  .system-roll-toast.consequence { color: #171717; background: #f2c533; border-color: #d5a900; }
  .system-roll-toast.failure { color: #171717; background: #d93636; border-color: #ff6666; }
  @keyframes roll-toast-in { from { opacity: 0; transform: translate(-50%, -12px); } to { opacity: 1; transform: translate(-50%, 0); } }

</style>
