<script lang="ts">
  // Las capacidades especiales se muestran en creación y hoja de personaje.
  import { onMount } from 'svelte';
  import OBR from '@owlbear-rodeo/sdk';
  import { PartyStore, currentPlayerId, isGM } from '../services/OBRHelper';
  import { getNameOptions, getSurnameOptions } from '../data/name-library';
  import { getConceptOptions, getConceptEquipment } from '../data/concept-library';
  import { APPEARANCE_AGES, getRandomAppearance, type AppearanceAge, type AppearanceGender } from '../data/appearance-library';
  import { GM_NPC_GENRES, getRandomGmNpcPersonality, type GmNpcGenre } from '../data/gm-npc-library';
  import { getRandomGmNpcName, type GmNpcNameGender } from '../data/gm-npc-name-library';
  import PlayerCharacterSheet from './PlayerCharacterSheet.svelte';

  const DATA_KEY = 'com.heunithen.dummysheet-mimprov/sheet';
  const STATE_KEY = 'com.heunithen.dummysheet-mimprov/player-states';
  const STATE_SYNC_CHANNEL = 'com.heunithen.dummysheet-mimprov/state-sync';
  const CONFLICT_SYNC_CHANNEL = 'com.heunithen.dummysheet-mimprov/conflict-sync';
  const CONFLICT_KEY = 'com.heunithen.dummysheet-mimprov/conflict';
  const WILL_ADJUST_CHANNEL = 'com.heunithen.dummysheet-mimprov/will-adjust';
  const RESOURCE_UPDATE_CHANNEL = 'com.heunithen.dummysheet-mimprov/resource-update';
  const PLAYER_RESOURCE_SYNC_CHANNEL = 'com.heunithen.dummysheet-mimprov/player-resource-sync';
  const EFFORT_GIFT_REQUEST_CHANNEL = 'com.heunithen.dummysheet-mimprov/effort-gift-request';
  const WILL_SYNC_KEY = 'com.heunithen.dummysheet-mimprov/will-sync';
  const SESSION_RESET_CHANNEL = 'com.heunithen.dummysheet-mimprov/session-reset';
  const DICE_PLUS_SOURCE = 'com.heunithen.dummysheet-mimprov';
  const ROLL_NOTICE_CHANNEL = 'com.heunithen.dummysheet-mimprov/roll-notification';
  const ROLL_NOTICE_KEY = 'com.heunithen.dummysheet-mimprov/roll-notice';
  const SESSION_LOG_CHANNEL = 'com.heunithen.dummysheet-mimprov/session-log';
  const CONFLICT_ROLL_CHANNEL = 'com.heunithen.dummysheet-mimprov/conflict-roll';
  const SINGLE_RISK_ROLL_CHANNEL = 'com.heunithen.dummysheet-mimprov/single-risk-roll';
  const DELETE_CHARACTER_CHANNEL = 'com.heunithen.dummysheet-mimprov/delete-character';
  const EFFORT_STATE_REQUEST_CHANNEL = 'com.heunithen.dummysheet-mimprov/effort-state-request';
  const PLAYER_NOTES_KEY = 'com.heunithen.dummysheet-mimprov/player-notes';
  const SHARED_GM_NPCS_KEY = 'com.heunithen.dummysheet-mimprov/shared-important-npcs';
  const STATES = [
    { name: 'Mermado', enfoque: 'Instinto', detail: 'Lesión o limitación física.' },
    { name: 'Debilitado', enfoque: 'Tenacidad', detail: 'Enfermedad, intoxicación o debilidad física.' },
    { name: 'Ansioso', enfoque: 'Disciplina', detail: 'Miedo, terror o intimidación.' },
    { name: 'Confundido', enfoque: 'Ingenio', detail: 'Percepción o pensamiento alterados.' },
    { name: 'Abrumado', enfoque: 'Todos', detail: 'Siempre tira 2d6 y conserva el menor. ' },
  ];
  const APPROACHES = ['Tenacidad', 'Disciplina', 'Instinto', 'Ingenio'];
  let ARCHETYPES: Record<string, { description: string; approaches: Record<string, number>; traits: string[]; ability: string; abilityName: string }> = {
    'Valiente': { description: 'Se enfrenta a los peligros sin retroceder. Actúa con decisión cuando otros dudan, soporta la presión y está dispuesto a ponerse en riesgo para proteger o defender aquello que considera importante.', approaches: { Tenacidad: 2, Disciplina: 0, Instinto: 0, Ingenio: 0 }, traits: ['Peleador', 'Superviviente'], abilityName: 'Inspirar', ability: "Una vez por sesión, puedes inspirar a alguien con tus palabras o acciones y eliminar un Estado tuyo o de un compañero." },
    'Místico': { description: 'Tiene una intuición especialmente aguda. Percibe señales de peligro, amenazas que otros pasan por alto y fenómenos sobrenaturales que escapan a los sentidos ordinarios.', approaches: { Tenacidad: 0, Disciplina: 0, Instinto: 2, Ingenio: 0 }, traits: ['Magia', 'Observador'], abilityName: 'Sexto sentido', ability: "Una vez por sesión, puedes agudizar tu intuición para percibir una señal de peligro cercano, una amenaza oculta o una presencia, influencia o fenómeno sobrenatural que normalmente pasaría inadvertido. El Narrador te advierte mediante una señal relevante, sin revelar necesariamente qué es ni cómo evitarlo." },
    'Académico': { description: 'Busca comprender el mundo mediante el estudio, la observación y el análisis. Reúne información, examina pruebas, reconstruye acontecimientos y conecta indicios.', approaches: { Tenacidad: 0, Disciplina: 0, Instinto: 0, Ingenio: 2 }, traits: ['Investigador', 'Conocedor de...'], abilityName: 'Una pista', ability: "Una vez por sesión, puedes encontrar una pista sin necesidad de investigar. El Narrador te revela una pista relevante que tu personaje habría podido descubrir." },
    'Líder': { description: 'Organiza, coordina y mantiene unido al grupo. Su presencia permite que los demás sigan adelante incluso cuando la presión amenaza con quebrarlos.', approaches: { Tenacidad: 0, Disciplina: 2, Instinto: 0, Ingenio: 0 }, traits: ['Persuasivo', 'Liderazgo'], abilityName: 'Liderazgo', ability: "Puedes ignorar la condición Abrumado mientras al menos otro personaje distinto de ti que esté en la escena conserve Voluntad." }
  };

  const LEGACY_MYSTIC_DESCRIPTION = "Percibe aquello que escapa a los sentidos ordinarios y mantiene una conexión intuitiva con lo inexplicable. Reconoce señales sobrenaturales que otros no advierten.";
  const LEGACY_MYSTIC_ABILITY = "Una vez por sesión, puedes percibir una presencia, influencia o fenómeno sobrenatural cercano que normalmente pasaría inadvertido. El Narrador revela una señal relevante, sin necesariamente explicar su origen.";
  function migrateMysticArchetype(archetypes: any) {
    const migrated = clone(archetypes || {});
    if (migrated['Místico']?.description === LEGACY_MYSTIC_DESCRIPTION) migrated['Místico'].description = "Tiene una intuición especialmente aguda. Percibe señales de peligro, amenazas que otros pasan por alto y fenómenos sobrenaturales que escapan a los sentidos ordinarios.";
    if (migrated['Místico']?.ability === LEGACY_MYSTIC_ABILITY) migrated['Místico'].ability = "Una vez por sesión, puedes agudizar tu intuición para percibir una señal de peligro cercano, una amenaza oculta o una presencia, influencia o fenómeno sobrenatural que normalmente pasaría inadvertido. El Narrador te advierte mediante una señal relevante, sin revelar necesariamente qué es ni cómo evitarlo.";
    return migrated;
  }

  let TRAITS = [
    'Atlético', 'Conocedor de...', 'Espadachín', 'Investigador', 'Furtivo',
'Intimidante', 'Liderazgo', 'Maestro Chasquilla', 'Magia', 'Observador',
    'Peleador', 'Persuasivo', 'Sanador', 'Superviviente', 'Tirador', 'Personalizado'
  ];
  const GENRE_KEY = 'com.heunithen.dummysheet-mimprov/genre';
  const ARCHETYPE_CONFIG_KEY = 'com.heunithen.dummysheet-mimprov/archetype-config';
  const SESSION_KEY = 'com.heunithen.dummysheet-mimprov/session';
  const GPO_CLASSES: Record<string, string[]> = { 'Valiente': ['Guardián', 'Duelista'], 'Místico': ['Asesino', 'Señor de las Bestias'], 'Académico': ['Alquimista', 'Conjurador'], 'Líder': ['Clérigo', 'Bardo'] };
  const GPO_ARCHETYPE_DESCRIPTIONS: Record<string, string> = { 'Valiente': '', 'Místico': '', 'Académico': '', 'Líder': '' };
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
  let TRAIT_DESCRIPTIONS: Record<string, { long: string; short: string }> = {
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
    'Magia': {
      long: 'Conoces y puedes manipular fuerzas sobrenaturales mediante talento, estudio, intuición o práctica. Reconoces fenómenos mágicos y puedes intentar producir efectos extraordinarios cuando la ficción y el Narrador lo permitan. Este Rasgo no concede una lista de conjuros ni efectos automáticos: su alcance se resuelve como cualquier otro Rasgo, según la situación y sus consecuencias.',
      short: 'Comprender y manipular fuerzas sobrenaturales.'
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
    'Magia': ['Amuleto o foco arcano', 'Libro de símbolos', 'Componentes rituales'],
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
    name: string; archetype: string; concept: string; conceptEquipment?: string[]; characterClass?: string; age: string; appearance: string; experience: string; notes: string; portrait?: string;
    approaches: Record<string, number>; traits: string[]; inventory: Item[]; customTraits?: Record<string, string>;
    will: number; maxWill: number; created: boolean;
  };
  const blankCharacter = (): Character => ({
    name: '', archetype: '', concept: '', conceptEquipment: [], characterClass: '', age: '', appearance: '', experience: '', notes: '', portrait: '',
    approaches: { Tenacidad: 0, Disciplina: 0, Instinto: 0, Ingenio: 0 },
    traits: [], inventory: [], customTraits: {}, will: 4, maxWill: 4, created: false
  });

  function normalizeApproaches(value: any, archetypeName = ''): Record<string, number> {
    const source = value && typeof value === 'object' ? value : {};
    const base = ARCHETYPES[archetypeName]?.approaches || {};
    const normalized: Record<string, number> = {
      Tenacidad: Math.max(0, Math.min(2, Number(source.Tenacidad) || 0)),
      Disciplina: Math.max(0, Math.min(2, Number(source.Disciplina ?? source.Control) || 0)),
      Instinto: Math.max(0, Math.min(2, Number(source.Instinto ?? source.Rapidez) || 0)),
      Ingenio: Math.max(0, Math.min(2, Number(source.Ingenio ?? source.Astucia) || 0))
    };
    if (!ARCHETYPES[archetypeName]) return normalized;
    const migrated: Record<string, number> = { ...base };
    let freePoints = 2;
    const extras = APPROACHES.filter((name) => !base[name]).map((name, index) => ({ name, index, points: normalized[name] })).sort((a, b) => b.points - a.points || a.index - b.index);
    extras.forEach(({ name, points }) => { const add = Math.min(points, 1, freePoints); if (add > 0) { migrated[name] = add; freePoints -= add; } });
    APPROACHES.filter((name) => !base[name]).forEach((name) => { if (freePoints > 0 && !migrated[name]) { migrated[name] = 1; freePoints -= 1; } });
    return migrated;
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
  $: conceptOptions = getConceptOptions(conceptGenre, character.archetype);
  $: conceptEquipmentOptions = getConceptEquipment(conceptGenre, character.archetype, character.concept).filter((name) => !character.inventory.some((item) => item.trait !== 'Concepto' && item.name.trim().toLowerCase() === name.trim().toLowerCase()));
  let appearanceAge: AppearanceAge = 'young';
  let appearanceGender: AppearanceGender = 'male';
  function syncAppearanceAge() {
    character.age = APPEARANCE_AGES.find((age) => age.value === appearanceAge)?.label || '';
  }
  function generateRandomAppearance() {
    character.appearance = getRandomAppearance(appearanceAge, appearanceGender);
    updateCharacter();
  }
  function selectConcept(name: string) { if (!conceptOptions.some((option) => option.name === name)) return; character.concept = name; character.conceptEquipment = []; character.inventory = character.inventory.filter((item) => item.trait !== 'Concepto'); updateCharacter(); }
  function toggleConceptEquipment(name: string) { const selected = [...(character.conceptEquipment || [])]; character.conceptEquipment = selected.includes(name) ? selected.filter((item) => item !== name) : selected.length < 3 ? [...selected, name] : selected; character.inventory = character.inventory.filter((item) => item.trait !== 'Concepto'); (character.conceptEquipment || []).forEach((item,index) => character.inventory.push({id:Date.now()+index,name:item,trait:'Concepto'})); updateCharacter(); }
  let approachDraft: Record<string, number> = { Tenacidad: 0, Disciplina: 0, Instinto: 0, Ingenio: 0 };
  let traitDraft = '';
  let customTraitField = '';
  let customTraitDescription = '';
  let equipmentDraft: string[] = [];
  let editingCharacter = false;
  let activeTab = 'hoja';
  let archetypeEditorName = 'Valiente';
  let traitEditorName = 'Atlético';
  let newTraitName = '';
  let newTraitDescription = '';
  let archetypeConfigStatus = '';
  type SavedCharacter = { id: string; name: string; savedAt: number; character: Character; states: string[] };
  let savedCharacters: SavedCharacter[] = [];
  let activeSavedCharacterId: string | null = null;
  const savedCharactersKey = 'mimprov-saved-characters-v1';
  let gmTracker: any = { players: {}, conflict: { active: false, danger: 'Bajo' } };
  let conflictActive = false;
  let conflictDanger = 'Bajo';
  let singleRollRisk: { id: string; danger: string } | null = null;
  let gmLoaded = false;
  type GmNpc = { genre: GmNpcGenre; name: string; appearance: string; personality: string; nameGender?: GmNpcNameGender; appearanceAge?: AppearanceAge; appearanceGender?: AppearanceGender };
  let gmNpcCharacters: GmNpc[] = [];
  let selectedGmNpcGenre: GmNpcGenre = 'fantasy';
  type GmSavedNote = { id: string; text: string; savedAt: number };
  let gmNpcNoteDraft = '';
  let gmNpcNotes: GmSavedNote[] = [];
  let sharedGmNpcs: Array<{ id: string; npc: GmNpc; hidden?: boolean }> = [];
  let selectedGenre = 'fantasy';
  let gameMode: 'mimprov' | 'gpo' = 'mimprov'; // Fijado en MIMPROV; no existe selector de modos.
  let classBonusActive = false;
  // Los jugadores pueden entrar y usar sus fichas sin esperar a que el Narrador active una sesión.
  let sessionStarted = true;
  let playerNotes = '';
  let playerNotesStorageKey = '';
  let effortCoinsStorageKey = 'mimprov-effort-coins-v1-local-local';
  let visibleStates: string[] = [];
  let activeStates: string[] = [];
  let selectedEquipmentIds: number[] = [];
  const ACTIVE_STATES_KEY = 'com.heunithen.dummysheet-mimprov/active-states';
  const SELECTED_EQUIPMENT_KEY = 'com.heunithen.dummysheet-mimprov/selected-equipment';
  let visibleEffortCoins = 3;
  let giftTargetId = '';
  let sharedEffortCoins: Record<string, number> = {};
  let visibleConflictActive = false;
  let effortDiceBonus = 0;
  let lastRiskLossAvailable = 0;
  let rollHelp = false;
  let selectedPlayerId = '';
  let gmSheetApproach = '';
  let gmSheetTrait = '';
  let gmSheetClassBonusActive = false;
  let gmSheetEquipmentIds: number[] = [];
  let gmSheetEffortBonus = 0;
  let gmSheetRiskLossAvailable = 0;
  let gmSheetLastRoll: any = null;
  let gmFailedRollForEffort: { notation: string; pool: number; approach: string; level: number; playerId: string; playerName: string } | null = null;
  let gmSheetError = '';
  let selectedApproach = '';
  let sheetApproachSelected = false;
  let selectedTrait = '';
  let selectedState = '';
  let lastWillSyncRequestId = '';
  let lastRoll: { dice: number[]; kept: number; pool: number; result: string; critical: boolean; notation?: string; summary?: string; approach?: string; retryNotation?: string; retryPool?: number; riskLevel?: string; effortRerollLevel?: number; rerollCount?: number } | null = null;
  let failedRollForEffort: { notation: string; pool: number; approach: string; level: number } | null = null;
  let rollToast: { text: string; type: 'success' | 'consequence' | 'failure' } | null = null;
  let rollToastTimer: ReturnType<typeof setTimeout> | null = null;
  let lastDisplayedRollNoticeId = '';
  let rollHistory: Array<{ id: string; timestamp: number; approach: string; dice: number[]; kept: number; result: string; critical: boolean; notation: string }> = [];
  let rollHistoryKey = '';
  let sessionLog: Array<{ id: string; timestamp: number; playerId: string; playerName: string; type: string; title: string; detail: string; result?: string; dice?: number[]; kept?: number }> = [];
  let sessionLogKey = '';
  let sessionLogCopyStatus = '';
  let pendingRerollWillRecovery = 0;
  let dicePlusError = '';
  let pendingDiceRoll: { rollId: string; pool: number; notation: string; approach: string; effortReroll: boolean; effortRerollLevel: number; rerollCount: number; conflictActive: boolean; danger: string; riskLevel: string; singleRiskId?: string; targetPlayerId?: string; targetPlayerName?: string; purpose?: 'rest' } | null = null;

  function savePlayerNotes(event: Event) {
    playerNotes = (event.currentTarget as HTMLTextAreaElement).value;
    if (playerNotesStorageKey) localStorage.setItem(playerNotesStorageKey, playerNotes);
    if (OBR.isAvailable) {
      OBR.player.setMetadata({ [PLAYER_NOTES_KEY]: playerNotes }).catch((error) => {
        console.error('No se pudieron guardar las notas del jugador en Owlbear:', error);
      });
    }
  }

  function riskValue(level: string | undefined) { const text = String(level || ''); const numeric = Number(text); if (Number.isFinite(numeric) && text.trim() !== '') return Math.min(3, Math.max(0, numeric)); return ({ Bajo: 1, Medio: 2, Alto: 3 } as Record<string, number>)[text] || 0; }
  function combinedRisk(first: string | undefined, second: string | undefined) { return String(Math.max(riskValue(first), riskValue(second))); }
  function resetSheetRollSelection() {
    selectedApproach = '';
    sheetApproachSelected = false;
    selectedTrait = '';
    rollHelp = false;
    // El objeto se consume como selección de esta tirada y debe elegirse de nuevo.
    selectedEquipmentIds = [];
    localStorage.setItem(`${SELECTED_EQUIPMENT_KEY}-${$currentPlayerId}`, '[]');
    if (OBR.isAvailable) {
      OBR.player.setMetadata({ [SELECTED_EQUIPMENT_KEY]: [] }).catch((error) => console.error('No se pudo limpiar la selección de equipo tras la tirada', error));
    }
  }

  $: approachTotal = APPROACHES.reduce((sum, name) => sum + (Number(approachDraft[name]) || 0), 0);
  $: approachValid = approachTotal === 4 && APPROACHES.every(name => {
    const value = Number(approachDraft[name]) || 0;
    const fixed = ARCHETYPES[character.archetype]?.approaches[name] || 0;
    return value >= fixed && value <= (fixed ? 2 : 1);
  });
  $: myPlayer = $PartyStore.find(p => p.id === $currentPlayerId);
  // El rol llega de forma asíncrona desde Owlbear. Asegura una pestaña válida al cambiar de rol.
  $: if ($isGM && activeTab !== 'gm' && activeTab !== 'reglamento' && activeTab !== 'lore' && activeTab !== 'pnj' && activeTab !== 'pnj-notas' && activeTab !== 'pnj-fichas') activeTab = 'gm';
  $: if (!$isGM && activeTab === 'gm') activeTab = 'hoja';
  // Permite crear la ficha antes de que el Narrador inicie la sesión.
  $: if (!$isGM && !sessionStarted && !character.created) activeTab = 'personaje';
  $: if (!$isGM && $currentPlayerId) loadSavedCharacters();
  $: partyMembers = $PartyStore.filter(p => p.role !== 'GM' && getPlayerCharacter(p)?.created === true);
  // Incluye la ficha local del jugador actual aunque PartyStore aún no haya refrescado sus metadatos.
  $: playerImportantMembers = (() => {
    const members = [...partyMembers];
    if (!$isGM && character?.created === true && $currentPlayerId && !members.some((player) => player.id === $currentPlayerId)) {
      const ownPlayer = myPlayer || { id: $currentPlayerId, name: '', role: 'PLAYER', metadata: {} };
      members.push({ ...ownPlayer, metadata: { ...(ownPlayer.metadata || {}), [DATA_KEY]: clone(character) } });
    }
    return members;
  })();
  $: if ($isGM && partyMembers.length && !partyMembers.some(p => p.id === selectedPlayerId)) selectedPlayerId = partyMembers[0].id;
  $: selectedPlayer = partyMembers.find(p => p.id === selectedPlayerId);
  $: selectedCharacter = selectedPlayer?.metadata?.[DATA_KEY] as Character;
  $: gmSheetCharacter = selectedPlayer ? (() => { const stored = getPlayerCharacter(selectedPlayer); const current = Number(gmTracker.players?.[selectedPlayerId]?.will ?? stored?.will ?? 0); return { ...stored, maxWill: 4, will: Math.max(0, Math.min(4, current)) }; })() : undefined;
  $: gmSheetStates = selectedPlayerId ? [...(gmTracker.players?.[selectedPlayerId]?.states || [])] : [];
  $: gmSheetEffortCoins = Math.max(0, Math.min(3, Number(gmTracker.players?.[selectedPlayerId]?.effortCoins ?? 3)));
  $: gmSheetSelectedEquipment = gmSheetEquipmentIds.filter((id) => gmSheetCharacter?.inventory?.some((item: any) => Number(item.id) === id));
  $: gmSheetStatePenalty = gmSheetStates.some((stateName) => { const state = STATES.find((item) => item.name === stateName); return stateName !== 'Abrumado' && !!state && (state.enfoque === gmSheetApproach || state.enfoque === 'Todos'); }) ? 1 : 0;
  $: gmSheetLeaderHasAllyWithWill = gmSheetCharacter?.archetype === 'Líder' && partyMembers.some((player) => player.id !== selectedPlayerId && Number(gmTracker.players?.[player.id]?.will ?? getPlayerCharacter(player)?.will ?? 0) > 0);
  $: gmSheetForcedLow = !gmSheetLeaderHasAllyWithWill && (gmSheetStates.includes('Abrumado') || Number(gmSheetCharacter?.will || 0) <= 0);
  $: gmSheetClassBonus = 0;
  $: gmSheetBaseDicePool = Number(gmSheetCharacter?.approaches?.[gmSheetApproach] || 0) + (gmSheetTrait && gmSheetCharacter?.traits?.includes(gmSheetTrait) ? 1 : 0) + gmSheetSelectedEquipment.length - gmSheetStatePenalty;
  $: gmSheetZeroPoolRoll = gmSheetBaseDicePool <= 0;
  $: gmSheetDicePool = gmSheetForcedLow || gmSheetZeroPoolRoll ? 2 : gmSheetBaseDicePool;
  $: gmSheetNotation = gmSheetForcedLow || gmSheetZeroPoolRoll ? '2d6kl1' : `${gmSheetDicePool}d6kh1`;
  $: createdCharacterCount = partyMembers.filter(p => getPlayerCharacter(p)?.created).length;
  $: conflictParticipants = partyMembers;


  function saveArchetypeConfig() {
    for (const [name, archetype] of Object.entries(ARCHETYPES)) {
      if (!Array.isArray(archetype.traits) || archetype.traits.length !== 2 || !archetype.traits[0] || !archetype.traits[1] || archetype.traits[0] === archetype.traits[1]) {
        alert(`El Arquetipo ${name} debe tener dos Rasgos fijos distintos.`);
        return;
      }
      const mainApproaches = APPROACHES.filter((approach) => Number(archetype.approaches?.[approach]) === 2);
      if (mainApproaches.length !== 1) {
        alert(`El Arquetipo ${name} debe tener exactamente un Enfoque principal con 2 puntos.`);
        return;
      }
    }
    const payload = { archetypes: clone(ARCHETYPES), traits: [...TRAITS], traitDescriptions: clone(TRAIT_DESCRIPTIONS) };
    localStorage.setItem('mimprov-archetype-config-v1', JSON.stringify(payload));
    if (OBR.isAvailable && $isGM) {
      OBR.room.setMetadata({ [ARCHETYPE_CONFIG_KEY]: payload }).then(() => { archetypeConfigStatus = 'Cambios guardados y sincronizados con la sala.'; }).catch((error) => { console.error('No se pudo guardar la configuración de arquetipos', error); archetypeConfigStatus = 'No se pudo sincronizar. Los cambios quedan guardados localmente.'; });
    } else archetypeConfigStatus = 'Cambios guardados en este dispositivo.';
    ARCHETYPES = clone(ARCHETYPES);
    TRAITS = [...TRAITS];
    TRAIT_DESCRIPTIONS = clone(TRAIT_DESCRIPTIONS);
  }
  function setArchetypeMainApproach(approach: string) {
    if (!APPROACHES.includes(approach) || !ARCHETYPES[archetypeEditorName]) return;
    ARCHETYPES[archetypeEditorName].approaches = Object.fromEntries(APPROACHES.map((name) => [name, name === approach ? 2 : 0]));
    ARCHETYPES = { ...ARCHETYPES };
  }
  function addEditableTrait() {
    const name = newTraitName.trim();
    if (!name || TRAITS.includes(name) || name === 'Personalizado') return;
    TRAITS = [...TRAITS.filter((trait) => trait !== 'Personalizado'), name, 'Personalizado'];
    TRAIT_DESCRIPTIONS = { ...TRAIT_DESCRIPTIONS, [name]: { long: newTraitDescription.trim(), short: newTraitDescription.trim() } };
    traitEditorName = name;
    newTraitName = '';
    newTraitDescription = '';
  }
  function removeEditableTrait(name: string) {
    if (Object.values(ARCHETYPES).some((archetype) => archetype.traits.includes(name))) { alert('No puedes eliminar un Rasgo que esté asignado a un Arquetipo. Primero reemplázalo en ese Arquetipo.'); return; }
    if (name === 'Personalizado' || name === 'Conocedor de...') return;
    TRAITS = TRAITS.filter((trait) => trait !== name);
    delete TRAIT_DESCRIPTIONS[name];
    traitEditorName = TRAITS[0] || '';
  }

  function traitLabel(trait: string, genre: string = selectedGenre): string {
    const base = trait.startsWith('Conocedor de ') ? 'Conocedor de...' : trait;
    const label = GENRE_TRAIT_LABELS[genre]?.[base] || base;
    return trait.startsWith('Conocedor de ') ? label.replace(/\.\.\.$/, '') + ' ' + trait.slice('Conocedor de '.length) : label;
  }
  function knowledgeOptions(genre: string = selectedGenre): string[] { return KNOWLEDGE_BY_GENRE[genre] || KNOWLEDGE_BY_GENRE.fantasy; }
  function equipmentForTrait(trait: string): string[] {
    const base = trait.startsWith('Conocedor de ') ? 'Conocedor de...' : trait;
    const items = GENRE_EQUIPMENT[selectedGenre]?.[base] || EQUIPMENT[base] || []; return items.length ? [items[0]] : ['Herramienta principal'];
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
    if (!confirm(`¿Iniciar una nueva sesión? Todas las fichas recuperarán 4 puntos de Voluntad y eliminarán sus Estados.`)) return;
    try {
      const players = await OBR.party.getPlayers();
      players.filter((player: any) => player.role !== 'GM').forEach((player: any) => {
        const tracker = playerTracker(player.id);
        tracker.states = []; tracker.will = 4; tracker.effortCoins = 3;
      });
      Object.values(gmTracker.players || {}).forEach((tracker: any) => {
        tracker.states = []; tracker.will = 4; tracker.effortCoins = 3;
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
  function appendSessionLog(entry: any, broadcast = true) {
    const normalized = { id: entry.id || `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, timestamp: Number(entry.timestamp) || Date.now(), playerId: String(entry.playerId || $currentPlayerId || ''), playerName: String(entry.playerName || character.name || 'Jugador'), type: String(entry.type || 'roll'), title: String(entry.title || 'Actividad'), detail: String(entry.detail || ''), result: entry.result, dice: Array.isArray(entry.dice) ? [...entry.dice] : undefined, kept: Number.isFinite(Number(entry.kept)) ? Number(entry.kept) : undefined };
    if (sessionLog.some(item => item.id === normalized.id)) return;
    sessionLog = [normalized, ...sessionLog].slice(0, 250);
    if (sessionLogKey) { try { localStorage.setItem(sessionLogKey, JSON.stringify(sessionLog)); } catch (error) { console.error('No se pudo guardar el registro de sesión', error); } }
    if (broadcast && OBR.isAvailable) OBR.broadcast.sendMessage(SESSION_LOG_CHANNEL, normalized, { destination: 'ALL' }).catch(error => console.error('No se pudo compartir el registro de sesión', error));
  }
  async function copySessionLog() {
    const entries = sessionLog.filter(entry => $isGM || entry.playerId === $currentPlayerId).slice().sort((a, b) => a.timestamp - b.timestamp);
    if (!entries.length) return;
    const lines = ['REGISTRO DE PARTIDA', ''];
    entries.forEach(entry => {
      const date = new Date(entry.timestamp).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });
      lines.push(`[${date}] ${$isGM ? entry.playerName + ' — ' : ''}${entry.title}`);
      if (entry.detail) lines.push(entry.detail);
      if (entry.result) lines.push(`Resultado: ${entry.result}`);
      if (entry.dice?.length) lines.push(`Dados: ${entry.dice.join(', ')} · Conservado: ${entry.kept ?? '—'}`);
      lines.push('');
    });
    const text = lines.join('\n').trim();
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        textarea.remove();
        if (!copied) throw new Error('No se pudo copiar el registro');
      }
      sessionLogCopyStatus = 'Registro copiado';
    } catch (error) {
      console.error('No se pudo copiar el registro', error);
      sessionLogCopyStatus = 'No se pudo copiar';
    }
    setTimeout(() => sessionLogCopyStatus = '', 2500);
  }
  function loadSessionLog() {
    if (!sessionLogKey) return;
    try { const saved = JSON.parse(localStorage.getItem(sessionLogKey) || '[]'); sessionLog = Array.isArray(saved) ? saved.slice(0, 250) : []; } catch { sessionLog = []; }
  }
  function clearRollHistory() {
    if (!rollHistory.length) return;
    if (!window.confirm('¿Borrar todo el registro de tiradas?')) return;
    rollHistory = [];
    saveRollHistory();
  }
  function clearSessionLog() {
    const visibleEntries = sessionLog.filter(entry => $isGM || entry.playerId === $currentPlayerId);
    if (!visibleEntries.length) return;
    if (!window.confirm($isGM ? '¿Borrar todo el registro de la sesión en tu vista?' : '¿Borrar todas las entradas de tu registro personal?')) return;
    sessionLog = $isGM ? [] : sessionLog.filter(entry => entry.playerId !== $currentPlayerId);
    if (sessionLogKey) {
      try { localStorage.setItem(sessionLogKey, JSON.stringify(sessionLog)); }
      catch (error) { console.error('No se pudo limpiar el registro de sesión', error); }
    }
  }
  function resultDescription(result: string) {
    if (result === 'Éxito con consecuencia') return 'Tienes éxito en lo que intentaste, pero algo empeora o surge una complicación.';
    if (result === 'Éxito limpio') return 'Consigues lo que intentaste sin sufrir una consecuencia adicional.';
    if (result === 'Éxito crítico') return 'Resultado excepcional: obtienes un éxito crítico al conseguir dos o más seises.';
    if (result === 'Fracaso') return 'No consigues lo que intentaste y la situación puede empeorar.';
    return '';
  }
  function stripLegacyArcaneTrait(source: any): any {
    return {
      ...source,
      traits: Array.isArray(source?.traits) ? source.traits.filter((trait: string) => trait !== 'Iniciado en lo arcano') : [],
      inventory: Array.isArray(source?.inventory) ? source.inventory.filter((item: any) => item?.trait !== 'Iniciado en lo arcano') : []
    };
  }

  function getStoredCharacter(): Character {
    try {
      const raw = localStorage.getItem('mimprov-character-v1');
      if (!raw) return blankCharacter();
      const saved = stripLegacyArcaneTrait(JSON.parse(raw));
      const oldWill = Number(saved.will ?? 4); return { ...blankCharacter(), ...saved, maxWill: 4, will: Number.isFinite(oldWill) ? Math.max(0, Math.min(4, oldWill)) : 4, approaches: normalizeApproaches(saved.approaches, saved.archetype) };
    } catch { return blankCharacter(); }
  }
  function saveLocalCharacter() {
    localStorage.setItem('mimprov-character-v1', JSON.stringify(character));
  }
  function loadSavedCharacters() {
    try {
      const parsed = JSON.parse(localStorage.getItem(savedCharactersKey) || '[]');
      savedCharacters = Array.isArray(parsed) ? parsed.filter((item: any) => item?.id && item?.character?.created).map((item: any) => ({ ...item, character: stripLegacyArcaneTrait(item.character) })) : [];
    } catch { savedCharacters = []; }
  }
  function persistSavedCharacters() {
    try { localStorage.setItem(savedCharactersKey, JSON.stringify(savedCharacters)); }
    catch (error) { console.error('No se pudieron guardar los personajes', error); }
  }
  function saveCharacterToLibrary() {
    if (!character.created) return;
    const savedAt = Date.now();
    const snapshot: SavedCharacter = { id: activeSavedCharacterId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: character.name || 'Sin nombre', savedAt, character: clone(character), states: [...(visibleStates || [])] };
    const existingIndex = savedCharacters.findIndex((item) => item.id === snapshot.id);
    if (existingIndex >= 0) savedCharacters = savedCharacters.map((item, index) => index === existingIndex ? snapshot : item);
    else savedCharacters = [...savedCharacters, snapshot];
    activeSavedCharacterId = snapshot.id;
    persistSavedCharacters();
    if (OBR.isAvailable) OBR.notification.show('Personaje guardado en Mis personajes.', 'SUCCESS');
  }
  async function useSavedCharacter(saved: SavedCharacter) {
    if (!confirm(`¿Cargar a ${saved.name} como tu personaje activo? La ficha actual de esta sala será reemplazada.`)) return;
    activeSavedCharacterId = saved.id;
    classBonusActive = false;
    const cleanSavedCharacter = stripLegacyArcaneTrait(clone(saved.character));
    const oldWill = Number(cleanSavedCharacter.will ?? 4); character = { ...blankCharacter(), ...cleanSavedCharacter, maxWill: 4, will: Number.isFinite(oldWill) ? Math.max(0, Math.min(4, oldWill)) : 4, approaches: normalizeApproaches(cleanSavedCharacter.approaches, cleanSavedCharacter.archetype) };
    visibleStates = [...(saved.states || [])];
    approachDraft = { ...character.approaches };
    updateCharacter();
    editingCharacter = false;
    if (OBR.isAvailable) {
      try {
        await OBR.player.setMetadata({ [DATA_KEY]: clone(character) });
        const metadata = await OBR.room.getMetadata();
        await OBR.room.setMetadata({ [STATE_KEY]: { ...(metadata?.[STATE_KEY] || {}), [$currentPlayerId]: [...visibleStates] } });
      } catch (error) { console.error('No se pudo activar el personaje guardado', error); }
    }
    activeTab = 'hoja';
  }
  function deleteSavedCharacter(id: string) {
    const saved = savedCharacters.find((item) => item.id === id);
    if (!saved || !confirm(`¿Eliminar ${saved.name} de Mis personajes? Esto no elimina la ficha activa de la sala.`)) return;
    savedCharacters = savedCharacters.filter((item) => item.id !== id);
    if (activeSavedCharacterId === id) activeSavedCharacterId = null;
    persistSavedCharacters();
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
      if (false && !(GPO_CLASSES[incoming.archetype] || []).includes(incoming.characterClass)) {
        throw new Error('En modo GPO, la ficha importada debe incluir una Clase válida para su Arquetipo. Crea el personaje en modo GPO o exporta una ficha GPO.');
      }
      const normalizedInventory = incoming.inventory.map((item: any, index: number) => ({
        id: Number(item?.id) || Date.now() + index,
        name: String(item?.name ?? '').trim(),
        trait: String(item?.trait ?? 'Personal')
      })).filter((item: Item) => item.name && item.trait !== 'Iniciado en lo arcano');
      character = {
        ...blankCharacter(),
        ...incoming,
        approaches: normalizeApproaches(incoming.approaches, incoming.archetype),
        traits: incoming.traits.map((trait: any) => String(trait)).filter((trait: string) => trait !== 'Iniciado en lo arcano'),
        inventory: normalizedInventory,
        will: Number.isFinite(Number(incoming.will)) ? Math.max(0, Math.min(4, Number(incoming.will))) : 4,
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
  $: selectedClassBonus = 0;
  $: validSelectedEquipmentIds = selectedEquipmentIds.filter((id) => character.inventory?.some((item: Item) => Number(item.id) === id));
  $: selectedEquipmentBonus = validSelectedEquipmentIds.length;
  $: selectedState = activeStates.find((stateName) => {
    const state = STATES.find((item) => item.name === stateName);
    return stateName !== 'Abrumado' && !!state && (state.enfoque === selectedApproach || state.enfoque === 'Todos');
  }) || '';
  $: selectedStatePenalty = selectedState ? 1 : 0;
  $: displayedStates = [...visibleStates.filter((stateName) => stateName !== 'Incapacitado' && stateName !== 'Abrumado'), ...(activeStates.includes('Abrumado') || Number(character.will) <= 0 ? ['Abrumado'] : [])];
  $: characterApproachTotal = APPROACHES.reduce((sum, name) => sum + (Number(character.approaches?.[name]) || 0), 0);
  $: characterApproachesValid = characterApproachTotal === 4 && APPROACHES.every(name => {
    const value = Number(character.approaches?.[name]) || 0;
    const fixed = ARCHETYPES[character.archetype]?.approaches[name] || 0;
    return value >= fixed && value <= (fixed ? 2 : 1);
  });
  $: inventoryValid = character.traits.length === 3 && character.traits.every(trait => {
    const items = character.inventory.filter(item => item.trait === trait);
    return items.length === 1 && items.every(item => typeof item.name === 'string' && item.name.trim().length > 0);
  }) && (character.conceptEquipment || []).length === 3 && character.inventory.filter(item => item.trait === 'Personal').every(item => typeof item.name === 'string' && item.name.trim().length > 0);
  $: helpDiceBonus = rollHelp && selectedTraitBonus > 0 ? 1 : 0;
  $: baseDicePool = selectedApproachScore + selectedTraitBonus + selectedClassBonus + selectedEquipmentBonus + helpDiceBonus - selectedStatePenalty;
  $: leaderHasAllyWithWill = character.archetype === 'Líder' && partyMembers.some((player) => player.id !== $currentPlayerId && Number(getPlayerCharacter(player)?.will || 0) > 0);
  $: forcedLowRoll = !leaderHasAllyWithWill && (activeStates.includes('Abrumado') || Number(character.will) <= 0);
  $: zeroPoolRoll = baseDicePool <= 0;
  $: dicePool = forcedLowRoll || zeroPoolRoll ? 2 : baseDicePool;
  $: diceNotation = forcedLowRoll || zeroPoolRoll ? '2d6kl1' : `${dicePool}d6kh1`;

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

  async function sendDiceRoll(notation: string, pool: number, approach: string, effortReroll = false, retryNotation = notation, retryPool = pool, targetPlayerId = '', targetPlayerName = '', effortRerollLevel = 0, rerollCount = 0) {
    if (!OBR.isAvailable || !loaded || pendingDiceRoll) return;
    dicePlusError = '';
    try {
      const rollId = `mimprov_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      const sceneRisk = Math.max(riskValue(singleRollRisk?.danger), riskValue(gmTracker.conflict?.singleRollRisk?.active ? gmTracker.conflict.singleRollRisk.danger : 'Ninguno'), riskValue(gmTracker.conflict?.active ? gmTracker.conflict.danger : 'Ninguno'));
      const appliedRiskLevel = effortReroll ? Math.min(3, Math.max(1, Number(effortRerollLevel) || 0)) : Math.min(3, sceneRisk);
      pendingDiceRoll = {
        rollId, pool, notation, approach, effortReroll, effortRerollLevel, rerollCount, retryNotation, retryPool,
        conflictActive: conflictActive || !!singleRollRisk || sceneRisk > 0,
        riskLevel: String(appliedRiskLevel), danger: String(appliedRiskLevel),
        singleRiskId: singleRollRisk?.id || (gmTracker.conflict?.singleRollRisk?.active ? gmTracker.conflict.singleRollRisk.id : undefined), targetPlayerId, targetPlayerName
      };
      if (singleRollRisk) visibleConflictActive = true;
      lastRoll = { dice: [], kept: 0, pool, result: effortReroll ? 'Repitiendo todos los dados…' : 'Tirando en Dice+…', critical: false, notation };
      await OBR.broadcast.sendMessage('dice-plus/roll-request', {
        rollId,
        playerId: await OBR.player.getId(),
        playerName: targetPlayerName || await OBR.player.getName(),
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

  async function requestRestRoll(targetPlayerId = '', targetPlayerName = '') {
    if (!OBR.isAvailable || !loaded || pendingDiceRoll) {
      if (!OBR.isAvailable || !loaded) dicePlusError = 'Descansar necesita Owlbear Rodeo y la extensión Dice+.';
      return;
    }
    dicePlusError = '';
    const rollId = `mimprov_rest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    pendingDiceRoll = {
      rollId, pool: 1, notation: '1d4', approach: 'Descanso', effortReroll: false,
      effortRerollLevel: 0, rerollCount: 0, conflictActive: false, danger: '0',
      riskLevel: '0', targetPlayerId: targetPlayerId || undefined,
      targetPlayerName: targetPlayerName || undefined, purpose: 'rest'
    };
    try {
      await OBR.broadcast.sendMessage('dice-plus/roll-request', {
        rollId, playerId: await OBR.player.getId(),
        playerName: targetPlayerName || await OBR.player.getName(),
        rollTarget: 'everyone', diceNotation: '1d4 # MIMPROV · DESCANSO',
        showResults: false, timestamp: Date.now(), source: DICE_PLUS_SOURCE
      }, { destination: 'ALL' });
      setTimeout(() => {
        if (pendingDiceRoll?.rollId === rollId) {
          pendingDiceRoll = null;
          dicePlusError = 'Dice+ no respondió al dado de descanso. Comprueba que esté instalado y activo en esta sala.';
        }
      }, 12000);
    } catch (error) {
      pendingDiceRoll = null;
      dicePlusError = 'No se pudo enviar el dado de descanso a Dice+.';
      console.error('No se pudo enviar el dado de descanso a Dice+', error);
    }
  }

  function updateGmSheetResources(will: number, effortCoins: number) {
    if (!$isGM || !selectedPlayerId) return;
    const tracker = playerTracker(selectedPlayerId);
    tracker.will = Math.max(0, Math.min(4, Math.floor(Number(will) || 0)));
    tracker.effortCoins = Math.max(0, Math.min(3, Math.floor(Number(effortCoins) || 0)));
    saveGmTracker();
    OBR.broadcast.sendMessage(RESOURCE_UPDATE_CHANNEL, { playerId: selectedPlayerId, will: tracker.will, effortCoins: tracker.effortCoins }, { destination: 'ALL' })
      .catch((error) => console.error('No se pudieron enviar los recursos a la ficha del jugador', error));
  }

  function adjustGmSheetWill(delta: number) {
    if (![-1, 1].includes(delta) || !gmSheetCharacter) return;
    updateGmSheetResources(Number(gmSheetCharacter.will || 0) + delta, gmSheetEffortCoins);
  }

  function adjustGmSheetEffort(delta: number) {
    if (![-1, 1].includes(delta) || !gmSheetCharacter) return;
    const refund = 0;
    gmSheetEffortBonus = 0;
    updateGmSheetResources(gmSheetCharacter.will, Math.min(3, gmSheetEffortCoins + delta));
  }

  async function rollGmSheetDice() {
    gmSheetRiskLossAvailable = 0;
    gmFailedRollForEffort = null;
    if (!$isGM || !selectedPlayer || !gmSheetCharacter || !gmSheetApproach || pendingDiceRoll) return;
    const approachScore = Number(gmSheetCharacter.approaches?.[gmSheetApproach] || 0);
    const traitBonus = gmSheetTrait && gmSheetCharacter.traits.includes(gmSheetTrait) ? 1 : 0;
    const classBonus = 0;
    const pool = gmSheetForcedLow ? 2 : Math.max(1, approachScore + traitBonus + gmSheetSelectedEquipment.length - gmSheetStatePenalty);
    const notation = gmSheetForcedLow ? '2d6kl1' : `${Math.max(1, pool)}d6kh1`;
    const retryBasePool = approachScore + traitBonus + gmSheetSelectedEquipment.length - gmSheetStatePenalty;
    const retryPool = gmSheetForcedLow || retryBasePool <= 0 ? 2 : retryBasePool;
    const retryNotation = gmSheetForcedLow || retryBasePool <= 0 ? '2d6kl1' : `${retryPool}d6kh1`;
    gmSheetError = '';
    await sendDiceRoll(notation, pool, gmSheetApproach, false, retryNotation, retryPool, selectedPlayer.id, gmSheetCharacter.name || selectedPlayer.name);
    gmSheetEffortBonus = 0;
    gmSheetClassBonusActive = false;
  }

  async function rerollGmSheetDice() {
    const previous = gmSheetLastRoll;
    if (!$isGM || pendingDiceRoll || !previous?.notation || !previous?.targetPlayerId) return;
    gmSheetError = '';
    await sendDiceRoll(previous.notation, previous.pool, previous.approach, true, previous.notation, previous.pool, previous.targetPlayerId, previous.targetPlayerName || 'Personaje', riskValue(previous.riskLevel), Number(previous.rerollCount || 0) + 1);
  }

  async function rollDice() {
    pendingRerollWillRecovery = 0;
    lastRiskLossAvailable = 0;
    failedRollForEffort = null;
    if (!sheetApproachSelected || !selectedApproach) return;
    if (!OBR.isAvailable || !loaded) {
      dicePlusError = 'Esta tirada necesita Owlbear Rodeo y la extensión Dice+.';
      return;
    }
    if (pendingDiceRoll) return;
    // La reserva alternativa conserva los dados base y los recursos ya aplicados.
    const retryBasePool = selectedApproachScore + selectedTraitBonus + selectedEquipmentBonus + helpDiceBonus - selectedStatePenalty;
    const retryPool = forcedLowRoll || retryBasePool <= 0 ? 2 : retryBasePool;
    const retryNotation = forcedLowRoll || retryBasePool <= 0 ? '2d6kl1' : `${retryPool}d6kh1`;
    await sendDiceRoll(diceNotation, Math.max(1, dicePool), selectedApproach, false, retryNotation, retryPool);
    effortDiceBonus = 0;
    classBonusActive = false;
  }

  async function rerollLastRoll() {
    const previous = lastRoll;
    if (pendingDiceRoll || !previous?.notation) return false;
    dicePlusError = '';
    await sendDiceRoll(previous.notation, previous.pool, previous.approach, true, previous.notation, previous.pool, '', '', riskValue(previous.riskLevel), Number(previous.rerollCount || 0) + 1);
    return true;
  }

  function applyConflictFailure(active: boolean, danger: string) {
    if (!active) return 0;
    const requestedLoss = riskValue(danger) || 1;
    return 0;
  }

  function showRollNotification(result: string, rollId = '') {
    if (rollId && rollId === lastDisplayedRollNoticeId) return;
    if (rollId) lastDisplayedRollNoticeId = rollId;
    const type = result === 'Fracaso' ? 'failure' : result === 'Éxito con consecuencia' ? 'consequence' : 'success';
    const text = type === 'failure' ? '¡FALLO!' : type === 'consequence' ? '¡ÉXITO CON CONSECUENCIA!' : result === 'Éxito crítico' ? '¡ÉXITO CRÍTICO!' : '¡ÉXITO!';
    rollToast = { text, type };
    if (rollToastTimer) clearTimeout(rollToastTimer);
    rollToastTimer = setTimeout(() => { rollToast = null; rollToastTimer = null; }, 3500);
  }

  function handleDicePlusResult(event: any) {
    const data = event.data as any;
    if (!pendingDiceRoll || data?.rollId !== pendingDiceRoll.rollId || !data.result) return;
    const roll = { ...pendingDiceRoll };
    if (roll.purpose === 'rest') {
      const recovery = (data.result.groups || []).flatMap((group: any) => group.dice || [])
        .map((die: any) => Number(die.value)).find((value: number) => Number.isInteger(value) && value >= 1 && value <= 4);
      if (!recovery) {
        pendingDiceRoll = null;
        dicePlusError = 'Dice+ devolvió un resultado inválido para el d4 de descanso.';
        return;
      }
      if (roll.targetPlayerId) {
        const tracker = playerTracker(roll.targetPlayerId);
        tracker.will = Math.min(4, Number(tracker.will || 0) + recovery);
        tracker.states = [];
        saveGmTracker();
        OBR.broadcast.sendMessage(RESOURCE_UPDATE_CHANNEL, {
          playerId: roll.targetPlayerId, will: tracker.will
        }, { destination: 'ALL' }).catch((error) => console.error('No se pudo sincronizar la Voluntad tras descansar', error));
        OBR.broadcast.sendMessage(STATE_SYNC_CHANNEL, {
          states: { [roll.targetPlayerId]: [] }
        }, { destination: 'ALL' }).catch((error) => console.error('No se pudieron sincronizar los Estados tras descansar', error));
      } else {
        character.will = Math.min(4, Number(character.will || 0) + recovery);
        character.maxWill = 4;
        updateCharacter();
        activeStates = [];
        localStorage.setItem(`${ACTIVE_STATES_KEY}-${$currentPlayerId}`, JSON.stringify(activeStates));
        OBR.player.setMetadata({ [ACTIVE_STATES_KEY]: [] }).catch((error) => console.error('No se pudieron eliminar los Estados tras descansar', error));
      }
      pendingDiceRoll = null;
      dicePlusError = '';
      return;
    }
    const dice = (data.result.groups || []).flatMap((group: any) =>
      (group.dice || []).map((die: any) => Number(die.value)).filter((value: number) => Number.isFinite(value))
    );
    const keptDice = (data.result.groups || []).flatMap((group: any) =>
      (group.dice || []).filter((die: any) => die.kept !== false).map((die: any) => Number(die.value)).filter((value: number) => Number.isFinite(value))
    );
    const kept = keptDice.length ? (roll.notation.includes('kl1') ? Math.min(...keptDice) : Math.max(...keptDice)) : Number(data.result.totalValue);
    const critical = dice.filter((value: number) => value === 6).length >= 2;
    const failed = kept <= 3;
    const finalResult = critical ? 'Éxito crítico' : failed ? 'Fracaso' : kept <= 5 ? 'Éxito con consecuencia' : 'Éxito limpio';
    if (roll.targetPlayerId) {
      const tracker = playerTracker(roll.targetPlayerId);
      const target = partyMembers.find((player) => player.id === roll.targetPlayerId);
      const currentWill = Number(tracker.will ?? getPlayerCharacter(target)?.will ?? 0);
      const appliedRisk = riskValue(roll.riskLevel);
      const requestedRiskLoss = 0;
      gmSheetRiskLossAvailable = requestedRiskLoss;
      const nextWill = Math.max(0, Math.min(4, currentWill));
      gmFailedRollForEffort = null;
      gmSheetLastRoll = { dice, kept, pool: roll.pool, result: finalResult, critical, notation: roll.notation, summary: data.result.rollSummary, approach: roll.approach, riskLevel: roll.riskLevel, rerollCount: roll.rerollCount, targetPlayerId: roll.targetPlayerId, targetPlayerName: roll.targetPlayerName || target?.name || 'Personaje', canReroll: true };
      tracker.will = nextWill;
      if (roll.singleRiskId && gmTracker.conflict?.singleRollRisk?.id === roll.singleRiskId) { gmTracker.conflict.singleRollRisk.active = false; }
      saveGmTracker();
      OBR.broadcast.sendMessage(RESOURCE_UPDATE_CHANNEL, { playerId: roll.targetPlayerId, will: nextWill, dice, kept, result: finalResult, notation: roll.notation, approach: roll.approach }, { destination: 'ALL' }).catch((error) => console.error('No se pudieron sincronizar los recursos tras la tirada del narrador', error));
      appendSessionLog({ id: roll.rollId, playerId: roll.targetPlayerId, playerName: roll.targetPlayerName || 'Personaje', type: 'roll', title: 'Tirada del narrador', detail: `${roll.approach || 'Enfoque'} · ${roll.notation}`, result: finalResult, dice, kept, timestamp: Date.now() });
      pendingDiceRoll = null;
      gmSheetError = failed && requestedRiskLoss > 0 ? `Riesgo ${roll.riskLevel}: ${requestedRiskLoss} Voluntad perdida.` : '';
      showRollNotification(finalResult, roll.rollId);
      OBR.broadcast.sendMessage(ROLL_NOTICE_CHANNEL, { rollId: roll.rollId, result: finalResult }, { destination: 'ALL' }).catch((error) => console.error('No se pudo anunciar el resultado de la tirada', error));
      return;
    }
    lastRoll = {
      dice, kept, pool: roll.pool,
      result: finalResult,
      critical, notation: roll.notation, summary: data.result.rollSummary, approach: roll.approach,
      retryNotation: roll.retryNotation, retryPool: roll.retryPool, riskLevel: roll.riskLevel, effortRerollLevel: roll.effortRerollLevel, rerollCount: roll.rerollCount,
      canReroll: true
    };
    appendSessionLog({ id: roll.rollId, type: 'roll', title: 'Tirada', detail: `${roll.approach || 'Enfoque'} · ${roll.notation}`, result: finalResult, dice, kept, timestamp: Date.now() });
    // El riesgo reduce Voluntad cuando la tirada fracasa.
    const appliedRisk = riskValue(roll.riskLevel);
    const requestedRiskLoss = 0;
    if (requestedRiskLoss > 0) { adjustWill(-requestedRiskLoss); lastRiskLossAvailable = requestedRiskLoss; appendSessionLog({ type: 'will-lost', title: 'Voluntad perdida por riesgo', detail: `Riesgo ${roll.riskLevel}: perdiste ${requestedRiskLoss} Voluntad.`, timestamp: Date.now() }); }
    dicePlusError = failed && requestedRiskLoss > 0 ? `Riesgo ${roll.riskLevel}: pierdes ${requestedRiskLoss} Voluntad.` : '';
    failedRollForEffort = null;
    pendingDiceRoll = null;
    if (roll.singleRiskId) {
      visibleConflictActive = false;
      OBR.broadcast.sendMessage(CONFLICT_ROLL_CHANNEL, { rollId: roll.rollId, riskId: roll.singleRiskId, playerId: $currentPlayerId }, { destination: 'ALL' }).catch((error) => console.error('No se pudo cerrar la tirada con riesgo', error));
    }
    resetSheetRollSelection();
    showRollNotification(finalResult, roll.rollId);
    OBR.broadcast.sendMessage(ROLL_NOTICE_CHANNEL, { rollId: roll.rollId, result: finalResult }, { destination: 'ALL' }).catch((error) => console.error('No se pudo anunciar el resultado de la tirada', error));
    OBR.room.setMetadata({ [ROLL_NOTICE_KEY]: { rollId: roll.rollId, result: finalResult, timestamp: Date.now() } }).catch((error) => console.error('No se pudo sincronizar el aviso de resultado mediante la sala', error));
    OBR.broadcast.sendMessage(CONFLICT_ROLL_CHANNEL, { rollId: roll.rollId, playerId: $currentPlayerId }, { destination: 'ALL' }).catch((error) => console.error('No se pudo registrar la tirada del conflicto', error));


  }

  function handleDicePlusError(event: any) {
    const data = event.data as any;
    if (!pendingDiceRoll || data?.rollId !== pendingDiceRoll.rollId) return;
    dicePlusError = `Dice+ no pudo realizar la tirada: ${data.error || 'error desconocido'}`;
    pendingDiceRoll = null;
    visibleConflictActive = false;
  }

  onMount(() => {
    try {
      const savedConfig = JSON.parse(localStorage.getItem('mimprov-archetype-config-v1') || 'null');
      if (savedConfig?.archetypes) ARCHETYPES = { ...ARCHETYPES, ...migrateMysticArchetype(savedConfig.archetypes) };
      if (Array.isArray(savedConfig?.traits)) TRAITS = [...new Set(savedConfig.traits.map((item: any) => String(item).trim()).filter(Boolean))];
      if (savedConfig?.traitDescriptions) TRAIT_DESCRIPTIONS = { ...TRAIT_DESCRIPTIONS, ...savedConfig.traitDescriptions };
    } catch (error) { console.error('No se pudo cargar la configuración local de arquetipos', error); }
    character = getStoredCharacter();
    if (OBR.isAvailable) {
      OBR.onReady(async () => {
        try {
          const role = await OBR.player.getRole();
          const roomId = OBR.room.id || 'default';
          const playerId = await OBR.player.getId();
          rollHistoryKey = `mimprov-roll-history-v1-${roomId}-${playerId}`;
          effortCoinsStorageKey = `mimprov-effort-coins-v1-${roomId}-${playerId}`;
          const savedEffortCoins = localStorage.getItem(effortCoinsStorageKey);
          visibleEffortCoins = savedEffortCoins === null ? 3 : Math.max(0, Math.min(3, Number(savedEffortCoins) || 0));
          sessionLogKey = `mimprov-session-log-v1-${roomId}-${playerId}`;
          loadSessionLog();
          playerNotesStorageKey = `mimprov-player-notes-v1-${roomId}-${playerId}`;
          loadRollHistory();
          const savedNotes = localStorage.getItem(playerNotesStorageKey);
          if (savedNotes !== null) playerNotes = savedNotes;
          const syncSharedNpcs = (metadata: any) => syncSharedGmNpcs(metadata);
          syncSharedNpcs(await OBR.room.getMetadata());
          OBR.room.onMetadataChange(syncSharedNpcs);
          const syncGenre = (metadata: any) => { const genre = metadata?.[GENRE_KEY]; selectedGenre = GENRES.some(item => item.id === genre) ? genre : 'fantasy'; };
          const syncArchetypeConfig = (metadata: any) => {
            const config = metadata?.[ARCHETYPE_CONFIG_KEY];
            if (!config || typeof config !== 'object') return;
            if (config.archetypes && typeof config.archetypes === 'object') ARCHETYPES = { ...ARCHETYPES, ...migrateMysticArchetype(config.archetypes) };
            if (Array.isArray(config.traits)) TRAITS = [...new Set(config.traits.map((item: any) => String(item).trim()).filter(Boolean))];
            if (config.traitDescriptions && typeof config.traitDescriptions === 'object') TRAIT_DESCRIPTIONS = { ...TRAIT_DESCRIPTIONS, ...clone(config.traitDescriptions) };
            if (!ARCHETYPES[archetypeEditorName]) archetypeEditorName = Object.keys(ARCHETYPES)[0] || 'Valiente';
            if (!TRAITS.includes(traitEditorName)) traitEditorName = TRAITS[0] || '';
          };
          const initialRoomConfig = await OBR.room.getMetadata();
          syncArchetypeConfig(initialRoomConfig);
          OBR.room.onMetadataChange(syncArchetypeConfig);
          syncGenre(await OBR.room.getMetadata());
          OBR.room.onMetadataChange(syncGenre);
          const syncSession = (_metadata: any) => { sessionStarted = true; };
          const syncRollNotice = (metadata: any, initial = false) => {
            const notice = metadata?.[ROLL_NOTICE_KEY];
            if (!notice?.rollId || !notice?.result || notice.rollId === lastDisplayedRollNoticeId) return;
            if (initial) {
              lastDisplayedRollNoticeId = String(notice.rollId);
              return;
            }
            showRollNotification(String(notice.result), String(notice.rollId));
          };
          syncRollNotice(await OBR.room.getMetadata(), true);
          OBR.room.onMetadataChange((metadata) => syncRollNotice(metadata));
          syncSession(await OBR.room.getMetadata());
          OBR.room.onMetadataChange(syncSession);
          const syncConflict = (metadata: any) => {
            const conflict = metadata?.[CONFLICT_KEY] || {};
            const conflictIsActive = conflict.active === true && (!Array.isArray(conflict.participantIds) || conflict.participantIds.includes(playerId)) && !(conflict.exemptIds || []).includes(playerId);
            visibleConflictActive = conflictIsActive || conflict.singleRollRisk?.active === true;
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
          if (role === 'PLAYER') {
            const metadata = await OBR.player.getMetadata();
            if (typeof metadata[PLAYER_NOTES_KEY] === 'string') {
              playerNotes = metadata[PLAYER_NOTES_KEY] as string;
              if (playerNotesStorageKey) localStorage.setItem(playerNotesStorageKey, playerNotes);
            }
            if (metadata[DATA_KEY]) {
              const incoming = stripLegacyArcaneTrait(metadata[DATA_KEY] as Character);
              const oldWill = Number(incoming.will ?? 4); character = { ...blankCharacter(), ...incoming, maxWill: 4, will: Number.isFinite(oldWill) ? oldWill : 4, approaches: normalizeApproaches(incoming.approaches, incoming.archetype) };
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
                  const savedActiveStates = (await OBR.player.getMetadata())?.[ACTIVE_STATES_KEY]
              ?? JSON.parse(localStorage.getItem(`${ACTIVE_STATES_KEY}-${$currentPlayerId}`) || '[]');
            activeStates = Array.isArray(savedActiveStates) ? savedActiveStates.filter((name: string) => STATES.some((state) => state.name === name)) : [];
            const savedEquipment = (await OBR.player.getMetadata())?.[SELECTED_EQUIPMENT_KEY]
              ?? JSON.parse(localStorage.getItem(`${SELECTED_EQUIPMENT_KEY}-${$currentPlayerId}`) || '[]');
            selectedEquipmentIds = Array.isArray(savedEquipment) ? savedEquipment.map(Number).filter((id: number) => character.inventory.some((item: Item) => Number(item.id) === id)) : [];
            const syncStates = (metadata: any) => {
              
              const allStates = metadata?.[STATE_KEY] || {};
              visibleStates = Array.isArray(allStates[$currentPlayerId]) ? allStates[$currentPlayerId].filter((stateName: string) => stateName !== 'Incapacitado' && stateName !== 'Abrumado').map((stateName: string) => stateName === 'Deprimido' ? 'Debilitado' : stateName) : [];
              const conflict = metadata?.[CONFLICT_KEY] || {};
              conflictActive = conflict.active === true && (!Array.isArray(conflict.participantIds) || conflict.participantIds.includes($currentPlayerId)) && !(conflict.exemptIds || []).includes($currentPlayerId);
              conflictDanger = ['Bajo', 'Medio', 'Alto'].includes(conflict.danger) ? conflict.danger : 'Bajo';
              singleRollRisk = conflict.singleRollRisk?.active === true && typeof conflict.singleRollRisk.id === 'string'
                ? { id: conflict.singleRollRisk.id, danger: ['Bajo', 'Medio', 'Alto'].includes(conflict.singleRollRisk.danger) ? conflict.singleRollRisk.danger : conflictDanger }
                : null;
              visibleConflictActive = conflictActive || singleRollRisk !== null;
              const willUpdates = metadata?.[WILL_SYNC_KEY] || {};
              const willUpdate = willUpdates[$currentPlayerId];
              if (willUpdate && Number.isFinite(Number(willUpdate.value)) && willUpdate.requestId !== lastWillSyncRequestId) {
                lastWillSyncRequestId = willUpdate.requestId;
                character = { ...character, maxWill: 4, will: Math.max(0, Math.min(4, Number(willUpdate.value))) };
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
            });
          }

          OBR.broadcast.onMessage(SESSION_LOG_CHANNEL, async (event) => {
            const data = event.data as any;
            if (!data?.id || !data?.playerId) return;
            // El aviso visual no debe depender de que Owlbear pueda resolver
            // connectionId: esa comprobación puede fallar aunque el mensaje sí llegue.
            // La validación de identidad se mantiene para guardar el registro compartido.
            if (role === 'GM' && data.type === 'roll' && data.result) {
              showRollNotification(String(data.result), String(data.id));
            }
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((player: any) => player.connectionId === event.connectionId);
              if (!sender) return;
              if (role === 'GM') {
                if (sender.role !== 'PLAYER' || sender.id !== data.playerId) return;
              } else if (sender.role !== 'GM' || data.playerId !== $currentPlayerId) return;
              appendSessionLog({ ...data, playerName: sender.role === 'GM' ? data.playerName : (sender.name || data.playerName) }, false);
            } catch (error) { console.error('No se pudo recibir el registro de sesión', error); }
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
              saveGmTracker();
            } catch (error) {
              console.error('No se pudo registrar la tirada con riesgo del conflicto', error);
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
              const requestedWill = Number.isFinite(Number(data.targetWill)) ? Number(data.targetWill) : (Number(character.will) || 0) + Number(data.delta || 0);
              character = { ...character, maxWill: 4, will: Math.max(0, Math.min(4, Math.floor(requestedWill))) };
              updateCharacter();
            } catch (error) {
              console.error('No se pudo ajustar la Voluntad', error);
            }
          });
          OBR.broadcast.onMessage(PLAYER_RESOURCE_SYNC_CHANNEL, async (event) => {
            if (role !== 'GM') return;
            const data = event.data as any;
            if (!data?.playerId || !Number.isFinite(Number(data.effortCoins))) return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((player: any) => player.connectionId === event.connectionId);
              if (!sender || sender.role !== 'PLAYER' || sender.id !== data.playerId) return;
              const tracker = playerTracker(sender.id);
              tracker.effortCoins = Math.max(0, Math.min(3, Math.floor(Number(data.effortCoins))));
              // La Voluntad se administra directamente en la ficha del jugador.
              // No se replica al registro del Narrador ni se retransmite a la sala.
              saveGmTracker();
            } catch (error) { console.error('No se pudo sincronizar el saldo de esfuerzo del jugador', error); }
          });
          OBR.broadcast.onMessage(EFFORT_GIFT_REQUEST_CHANNEL, async (event) => {
            if (role !== 'GM' || true) return;
            const data = event.data as any;
            if (!data?.playerId || !data?.targetPlayerId || data.playerId === data.targetPlayerId) return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((player: any) => player.connectionId === event.connectionId);
              const recipient = party.find((player: any) => player.id === data.targetPlayerId && player.role === 'PLAYER');
              if (!sender || sender.role !== 'PLAYER' || sender.id !== data.playerId || !recipient) return;
              const giverTracker = playerTracker(sender.id);
              const recipientTracker = playerTracker(recipient.id);
              const giverCoins = Math.max(0, Math.min(3, Number(giverTracker.effortCoins ?? 3)));
              const recipientCoins = Math.max(0, Math.min(3, Number(recipientTracker.effortCoins ?? 3)));
              if (giverCoins < 1 || recipientCoins > 0) return;
              giverTracker.effortCoins = 0;
              recipientTracker.effortCoins = 3;
              saveGmTracker();
              const giverCharacter = getPlayerCharacter(party.find((player: any) => player.id === sender.id));
              const recipientCharacter = getPlayerCharacter(recipient);
              OBR.broadcast.sendMessage(RESOURCE_UPDATE_CHANNEL, { playerId: sender.id, will: Number(giverTracker.will ?? giverCharacter?.will ?? 4), effortCoins: 0 }, { destination: 'ALL' }).catch((error) => console.error('No se pudo actualizar la moneda del jugador que la regaló', error));
              OBR.broadcast.sendMessage(RESOURCE_UPDATE_CHANNEL, { playerId: recipient.id, will: Number(recipientTracker.will ?? recipientCharacter?.will ?? 4), effortCoins: 3 }, { destination: 'ALL' }).catch((error) => console.error('No se pudo entregar la moneda al compañero', error));
              appendSessionLog({ playerId: sender.id, playerName: giverCharacter?.name || sender.name || 'Jugador', type: 'effort-gift', title: 'Moneda de esfuerzo compartida', detail: `Entregó su moneda de esfuerzo a ${recipientCharacter?.name || recipient.name || 'un compañero'}.` });
            } catch (error) { console.error('No se pudo procesar la transferencia de una moneda de esfuerzo', error); }
          });
          OBR.broadcast.onMessage(RESOURCE_UPDATE_CHANNEL, async (event) => {
            if (role !== 'PLAYER') return;
            const data = event.data as any;
            if (!data?.playerId) return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((player: any) => player.connectionId === event.connectionId);
              if (!sender || sender.role !== 'GM') return;
              if (Number.isFinite(Number(data.effortCoins))) sharedEffortCoins = { ...sharedEffortCoins, [data.playerId]: Math.max(0, Math.min(3, Math.floor(Number(data.effortCoins)))) };
              if (data.playerId !== $currentPlayerId) return;
              const will = Number.isFinite(Number(data.will)) ? Number(data.will) : Number(character.will) || 0;
              character = { ...character, maxWill: 4, will: Math.max(0, Math.min(4, will)) };
              if (Number.isFinite(Number(data.effortCoins))) {
                visibleEffortCoins = Math.max(0, Math.min(3, Math.floor(Number(data.effortCoins))));
                localStorage.setItem(effortCoinsStorageKey, String(visibleEffortCoins));
              }
              updateCharacter();
              if (data.criticalRoll === true) lastRoll = { dice: Array.isArray(data.dice) ? data.dice : [6, 6], kept: Number(data.kept) || 6, pool: 0, result: data.result || 'Éxito limpio', critical: true, canGiftEffort: data.canGiftEffort === true, notation: data.notation, approach: data.approach };
            } catch (error) {
              console.error('No se pudieron actualizar los recursos desde el narrador', error);
            }
          });
          OBR.broadcast.onMessage(SESSION_RESET_CHANNEL, async (event) => {
            if (role !== 'PLAYER' || (event.data as any)?.action !== 'RESET_SESSION') return;
            try {
              const party = await OBR.party.getPlayers();
              const sender = party.find((player: any) => player.connectionId === event.connectionId);
              if (!sender || sender.role !== 'GM') return;
              character = { ...character, will: 4, maxWill: 4 }; const startingEffort = 3; visibleEffortCoins = startingEffort; localStorage.setItem(effortCoinsStorageKey, String(startingEffort)); OBR.broadcast.sendMessage(PLAYER_RESOURCE_SYNC_CHANNEL, { playerId: $currentPlayerId, effortCoins: startingEffort }, { destination: 'ALL' }).catch((error) => console.error('No se pudo sincronizar el saldo de esfuerzo de la sesión', error));
              visibleStates = [];
              resetSheetRollSelection();
              pendingRerollWillRecovery = 0;
              pendingDiceRoll = null;
              updateCharacter();
            } catch (error) {
              console.error('No se pudo restablecer la ficha al iniciar la sesión', error);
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
            showRollNotification(String(notice.result), String(notice.rollId));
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
      const resourceMigrationKey = `mimprov-resource-rules-v2-${roomId}-${playerId}`;
      const savedEffortCoins = localStorage.getItem(effortCoinsStorageKey);
      if (!localStorage.getItem(resourceMigrationKey)) {
        visibleEffortCoins = 3;
        localStorage.setItem(effortCoinsStorageKey, '3');
        localStorage.setItem(resourceMigrationKey, '1');
      } else {
        visibleEffortCoins = savedEffortCoins === null ? 3 : Math.max(0, Math.min(3, Number(savedEffortCoins) || 0));
      }
      loaded = true;
    }
    if (OBR.isAvailable) {
      OBR.onReady(() => { loadGmTracker(); gmLoaded = true; });
    } else {
      loadGmTracker(); gmLoaded = true;
    }
  });

  function createGmNpc(genre: GmNpcGenre, selectedGender: GmNpcNameGender = 'masculine'): GmNpc {
    const appearanceGender: AppearanceGender = selectedGender === 'feminine' ? 'female' : 'male';
    const age = APPEARANCE_AGES[Math.floor(Math.random() * APPEARANCE_AGES.length)].value;
    return {
      genre,
      name: getRandomGmNpcName(genre, selectedGender),
      appearance: getRandomAppearance(age, appearanceGender),
      personality: getRandomGmNpcPersonality(genre),
      nameGender: selectedGender,
      appearanceAge: age,
      appearanceGender
    };
  }


  let gmNpcShareBusy = false;

  function updateGmNpc() {
    gmNpcCharacters = [...gmNpcCharacters];
    saveGmNpcCharacters();
  }

  async function saveCurrentGmNpc() {
    if (!$isGM || !OBR.isAvailable || gmNpcShareBusy) return;
    const npc = gmNpcCharacters[0];
    if (!npc?.name?.trim() || !npc.appearance?.trim() || !npc.personality?.trim()) {
      await OBR.notification.show('Completa nombre, aspecto y carácter antes de guardar.', 'WARNING');
      return;
    }
    gmNpcShareBusy = true;
    try {
      const metadata = await OBR.room.getMetadata();
      const current = normalizeSharedGmNpcs(metadata?.[SHARED_GM_NPCS_KEY]);
      const next = [...current, { id: `npc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, npc: clone(npc), hidden: false }];
      await OBR.room.setMetadata({ [SHARED_GM_NPCS_KEY]: next });
      syncSharedGmNpcs(await OBR.room.getMetadata());
      await OBR.notification.show('Personaje guardado en Personajes importantes.', 'SUCCESS');
      gmNpcCharacters = [createGmNpc(selectedGmNpcGenre, npc.nameGender || 'masculine')];
      saveGmNpcCharacters();
    } catch (error) {
      console.error('No se pudo guardar el PNJ importante', error);
      await OBR.notification.show('No se pudo guardar el personaje.', 'ERROR');
    } finally { gmNpcShareBusy = false; }
  }

  async function setGmNpcHidden(id: string, hidden: boolean) {
    if (!$isGM || !OBR.isAvailable || gmNpcShareBusy) return;
    gmNpcShareBusy = true;
    try {
      const metadata = await OBR.room.getMetadata();
      const current = normalizeSharedGmNpcs(metadata?.[SHARED_GM_NPCS_KEY]);
      await OBR.room.setMetadata({ [SHARED_GM_NPCS_KEY]: current.map((entry) => entry.id === id ? { ...entry, hidden } : entry) });
      syncSharedGmNpcs(await OBR.room.getMetadata());
    } catch (error) {
      console.error('No se pudo cambiar la visibilidad del PNJ', error);
      await OBR.notification.show('No se pudo actualizar la visibilidad.', 'ERROR');
    } finally { gmNpcShareBusy = false; }
  }

  async function deleteGmNpc(id: string) {
    if (!$isGM || !OBR.isAvailable || gmNpcShareBusy) return;
    gmNpcShareBusy = true;
    try {
      const metadata = await OBR.room.getMetadata();
      const current = normalizeSharedGmNpcs(metadata?.[SHARED_GM_NPCS_KEY]);
      await OBR.room.setMetadata({ [SHARED_GM_NPCS_KEY]: current.filter((entry) => entry.id !== id) });
      syncSharedGmNpcs(await OBR.room.getMetadata());
      await OBR.notification.show('Personaje eliminado de la lista.', 'SUCCESS');
    } catch (error) {
      console.error('No se pudo eliminar el PNJ', error);
      await OBR.notification.show('No se pudo eliminar el personaje.', 'ERROR');
    } finally { gmNpcShareBusy = false; }
  }

  function normalizeSharedGmNpcs(shared: any): Array<{ id: string; npc: GmNpc; hidden?: boolean }> {
    if (!Array.isArray(shared)) return [];
    return shared.flatMap((entry: any) => {
      if (!entry?.npc?.name || !entry.npc.appearance || !entry.npc.personality) return [];
      return [{ id: String(entry.id || `legacy-${entry.index ?? Math.random().toString(36).slice(2)}`), npc: entry.npc, hidden: entry.hidden === true }];
    });
  }

  function syncSharedGmNpcs(metadata: any) {
    sharedGmNpcs = normalizeSharedGmNpcs(metadata?.[SHARED_GM_NPCS_KEY]);
  }

  function gmNpcNotesStorageKey() {
    const room = OBR.isAvailable ? OBR.room.id : 'local';
    return 'mimprov-gm-npc-notes-v2-' + room;
  }

  function loadGmNpcNotes() {
    const stored = localStorage.getItem(gmNpcNotesStorageKey());
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        gmNpcNotes = Array.isArray(parsed) ? parsed.filter((note: any) => note && typeof note.text === 'string' && Number.isFinite(note.savedAt)) : [];
      } catch {
        gmNpcNotes = [];
      }
    } else {
      const room = OBR.isAvailable ? OBR.room.id : 'local';
      const legacyNote = localStorage.getItem('mimprov-gm-npc-notes-v1-' + room) || '';
      gmNpcNotes = legacyNote.trim() ? [{ id: 'legacy-' + Date.now(), text: legacyNote, savedAt: Date.now() }] : [];
      persistGmNpcNotes();
    }
    gmNpcNotes = [...gmNpcNotes].sort((a, b) => b.savedAt - a.savedAt);
  }

  function persistGmNpcNotes() {
    localStorage.setItem(gmNpcNotesStorageKey(), JSON.stringify(gmNpcNotes));
  }

  function saveGmNpcNote() {
    const text = gmNpcNoteDraft.trim();
    if (!text) return;
    gmNpcNotes = [{ id: String(Date.now()) + '-' + Math.random().toString(36).slice(2), text, savedAt: Date.now() }, ...gmNpcNotes];
    gmNpcNoteDraft = '';
    persistGmNpcNotes();
  }

  function deleteGmNpcNote(id: string) {
    gmNpcNotes = gmNpcNotes.filter(note => note.id !== id);
    persistGmNpcNotes();
  }

  function formatGmNpcNoteDate(timestamp: number) {
    return new Date(timestamp).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function saveGmNpcCharacters() {
    const room = OBR.isAvailable ? OBR.room.id : 'local';
    localStorage.setItem('mimprov-gm-npcs-v2-' + room, JSON.stringify(gmNpcCharacters));
    localStorage.setItem('mimprov-gm-npc-genre-v1-' + room, selectedGmNpcGenre);
  }

  function loadGmNpcCharacters() {
    const room = OBR.isAvailable ? OBR.room.id : 'local';
    const key = 'mimprov-gm-npcs-v2-' + room;
    try {
      const savedGenre = localStorage.getItem('mimprov-gm-npc-genre-v1-' + room) || 'fantasy';
      const migratedGenre: Record<string, GmNpcGenre> = {
        fantasy: 'fantasy', scifi: 'cyberpunk', horror: 'contemporary-horror',
        modern: 'contemporary-horror', postapocalyptic: 'cyberpunk'
      };
      const normalizedGenre = migratedGenre[savedGenre] || savedGenre;
      selectedGmNpcGenre = GM_NPC_GENRES.some((genre) => genre.id === normalizedGenre) ? normalizedGenre as GmNpcGenre : 'fantasy';
      const raw = localStorage.getItem(key) || localStorage.getItem('mimprov-gm-npcs-v1-' + room);
      const stored = raw ? JSON.parse(raw) : [];
      const previousDraft = Array.isArray(stored) ? stored.find((npc: any) => npc?.name && npc?.appearance && npc?.personality) : null;
      gmNpcCharacters = [previousDraft ? { ...previousDraft } : createGmNpc(selectedGmNpcGenre)];
      if (previousDraft?.genre && GM_NPC_GENRES.some((genre) => genre.id === previousDraft.genre)) selectedGmNpcGenre = previousDraft.genre;
    } catch {
      selectedGmNpcGenre = 'fantasy';
      gmNpcCharacters = [createGmNpc(selectedGmNpcGenre)];
    }
    saveGmNpcCharacters();
  }

  function changeGmNpcGenre() {
    
    gmNpcCharacters = [createGmNpc(selectedGmNpcGenre, gmNpcCharacters[0]?.nameGender || 'masculine')];
    saveGmNpcCharacters();
  }

  function changeGmNpcGender(index: number, gender: GmNpcNameGender) {
    const npc = gmNpcCharacters[0]; if (!npc) return;
    const appearanceGender: AppearanceGender = gender === 'feminine' ? 'female' : 'male';
    const age = npc.appearanceAge || APPEARANCE_AGES[Math.floor(Math.random() * APPEARANCE_AGES.length)].value;
    gmNpcCharacters = [{ ...npc, nameGender: gender, name: getRandomGmNpcName(npc.genre, gender), appearanceGender, appearanceAge: age, appearance: getRandomAppearance(age, appearanceGender) }];
    updateGmNpc();
  }

  function rerollGmNpcName(index: number) {
    const npc = gmNpcCharacters[0]; if (!npc) return;
    const gender = npc.nameGender || 'masculine';
    gmNpcCharacters = [{ ...npc, name: getRandomGmNpcName(npc.genre, gender), nameGender: gender }];
    updateGmNpc();
  }

  function rerollGmNpcAppearance(index: number) {
    const npc = gmNpcCharacters[0]; if (!npc) return;
    const age = npc.appearanceAge || 'adult';
    const gender = npc.appearanceGender || (npc.nameGender === 'feminine' ? 'female' : 'male');
    gmNpcCharacters = [{ ...npc, appearance: getRandomAppearance(age, gender) }];
    updateGmNpc();
  }

  function rerollGmNpcPersonality(index: number) {
    const npc = gmNpcCharacters[0]; if (!npc) return;
    gmNpcCharacters = [{ ...npc, personality: getRandomGmNpcPersonality(npc.genre) }];
    updateGmNpc();
  }

  async function rerollGmNpc(index: number) {
    gmNpcCharacters = [createGmNpc(selectedGmNpcGenre, gmNpcCharacters[0]?.nameGender || 'masculine')];
    saveGmNpcCharacters();
  }

  function loadGmTracker() {
    loadGmNpcCharacters();
    loadGmNpcNotes();
    try {
      const room = OBR.isAvailable ? OBR.room.id : 'local';
      const raw = localStorage.getItem('mimprov-gm-v1-' + room);
      gmTracker = raw ? JSON.parse(raw) : { players: {}, conflict: { danger: 'Bajo' } };
      if (!gmTracker || typeof gmTracker !== 'object') gmTracker = { players: {}, conflict: { danger: 'Bajo', resistance: null } };
      if (!gmTracker.players || typeof gmTracker.players !== 'object') gmTracker.players = {};
      const resourceMigrationKey = `mimprov-resource-rules-v3-gm-${room}`;
      if (!localStorage.getItem(resourceMigrationKey)) {
        Object.values(gmTracker.players || {}).forEach((tracker: any) => {
          tracker.effortCoins = 3;
          if (Number(tracker.will) >= 4) tracker.will = 4;
        });
        localStorage.setItem(resourceMigrationKey, '1');
      }
      if (!gmTracker.conflict || typeof gmTracker.conflict !== 'object') gmTracker.conflict = { active: false, danger: 'Bajo' };
      delete gmTracker.conflict.resistance;
      delete gmTracker.conflict.rollCounts;
      delete gmTracker.conflict.countedRollIds;
      delete gmTracker.conflict.result;
      if (typeof gmTracker.conflict.active !== 'boolean') gmTracker.conflict.active = false;
      if (!['Bajo', 'Medio', 'Alto'].includes(gmTracker.conflict.danger)) gmTracker.conflict.danger = 'Bajo';
    } catch { gmTracker = { players: {}, conflict: { active: false, danger: 'Bajo' } }; }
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
      Object.entries(gmTracker.players || {}).forEach(([id, tracker]: [string, any]) => {
        allStates[id] = Array.isArray(tracker.states) ? [...tracker.states] : [];
      });
      return OBR.room.setMetadata({ [STATE_KEY]: allStates, [CONFLICT_KEY]: clone(gmTracker.conflict) }).then(async () => {
        await OBR.broadcast.sendMessage(STATE_SYNC_CHANNEL, { states: allStates }, { destination: 'ALL' });
        await OBR.broadcast.sendMessage(CONFLICT_SYNC_CHANNEL, clone(gmTracker.conflict), { destination: 'ALL' });
      }).catch((error) => {
        console.error('No se pudieron publicar los datos de seguimiento de los personajes', error);
        throw error;
      });
    }
  }
  function playerTracker(id: string) {
    if (!gmTracker.players[id]) gmTracker.players[id] = { states: [], risk: 'Ninguno', effortCoins: 3 };
    const tracker = gmTracker.players[id];
    tracker.effortCoins = Math.max(0, Math.min(3, Math.floor(Number(tracker.effortCoins ?? 3))));
    if (Array.isArray(tracker.states)) tracker.states = tracker.states.map((stateName: string) => stateName === 'Deprimido' ? 'Debilitado' : stateName).filter((stateName: string) => stateName !== 'Abrumado' && stateName !== 'Incapacitado');
    return gmTracker.players[id];
  }
  function getPlayerCharacter(player: any): Character | undefined {
    const stored = player?.metadata?.[DATA_KEY] as Character | undefined;
    return stored ? (() => { const clean = stripLegacyArcaneTrait(stored); return { ...clean, approaches: normalizeApproaches(clean.approaches, clean.archetype) }; })() : undefined;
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
    character.characterClass = '';
    classBonusActive = false;
    customTraitField = '';
    character.approaches = { ...archetype.approaches };
    approachDraft = { ...archetype.approaches };
    character.traits = [...archetype.traits];
    character.inventory = [];
    character.conceptEquipment = [];
    character.traits.forEach((trait) => {
      const equipment = equipmentForTrait(trait);
      equipment.forEach((item, i) => character.inventory.push({ id: Date.now() + i + character.inventory.length, name: item, trait }));
    });
    updateCharacter();
  }
  function selectCharacterClass(name: string) {
    if (!(GPO_CLASSES[character.archetype] || []).includes(name)) return;
    character.characterClass = name;
    classBonusActive = false;
    updateCharacter();
  }
  function nextStep() {
    if (step === 1 && !character.archetype) return;
    if (step === 2 && (!character.concept || !conceptOptions.some((option) => option.name === character.concept))) return;
    if (step === 5 && !approachValid) return;
    if (step === 6 && character.traits.length !== 3) return;
    if (step === 7 && !inventoryValid) return;
    if (step === 5) character.approaches = { ...approachDraft };
    if (step < 8) step += 1;
    else { character.created = true; character.will = 4; character.maxWill = 4; updateCharacter(); editingCharacter = false; activeTab = 'hoja'; }
  }
  function previousStep() { if (step > 0) step -= 1; }
  function setApproach(name: string, value: number) {
    const fixedValue = ARCHETYPES[character.archetype]?.approaches[name] || 0;
    if (fixedValue > 0 && value < fixedValue) return;
    const nextValue = Math.max(fixedValue, Math.min(fixedValue > 0 ? 2 : 1, value));
    const currentValue = Number(approachDraft[name]) || 0;
    if (approachTotal - currentValue + nextValue > 4) return;
    approachDraft = { ...approachDraft, [name]: nextValue };
  }
  function setCharacterApproach(name: string, value: number) {
    const fixedValue = ARCHETYPES[character.archetype]?.approaches[name] || 0;
    const nextValue = Math.max(fixedValue, Math.min(fixedValue > 0 ? 2 : 1, value));
    const currentValue = Number(character.approaches[name]) || 0;
    if (characterApproachTotal - currentValue + nextValue > 4) return;
    character.approaches = { ...character.approaches, [name]: nextValue };
    updateCharacter();
  }
  function addTrait() {
    const trait = traitDraft === 'Conocedor de...' && customTraitField.trim()
      ? 'Conocedor de ' + customTraitField.trim()
      : traitDraft === 'Personalizado' ? customTraitField.trim() : traitDraft;
    if (!trait || character.traits.length >= 3 || character.traits.includes(trait)) return;
    if (traitDraft === 'Personalizado') {
      if (!customTraitDescription.trim()) return;
      character.customTraits = { ...(character.customTraits || {}), [trait]: customTraitDescription.trim() };
    }
    character.traits = [...character.traits, trait];
    const equipment = traitDraft === 'Personalizado' ? ['Herramienta principal por definir'] : equipmentForTrait(trait);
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
      alert('Los Enfoques deben sumar exactamente 4 puntos. El Arquetipo aporta 2 puntos y ningún Enfoque puede superar 2 puntos en total.');
      return;
    }
    updateCharacter(); editingCharacter = false;
  }
  function adjustWill(delta: number) {
    if (![-1, 1].includes(delta)) return;
    character.will = Math.max(0, Math.min(4, Number(character.will || 0) + delta));
    character.maxWill = 4;
    updateCharacter();
  }
  function adjustEffortCoins(delta: number) {
    if (![-1, 1].includes(delta)) return;
    visibleEffortCoins = Math.max(0, Math.min(3, visibleEffortCoins + delta));
    localStorage.setItem(effortCoinsStorageKey, String(visibleEffortCoins));
    if (OBR.isAvailable && !$isGM) OBR.broadcast.sendMessage(PLAYER_RESOURCE_SYNC_CHANNEL, { playerId: $currentPlayerId, effortCoins: visibleEffortCoins }, { destination: 'ALL' }).catch((error) => console.error('No se pudo sincronizar el saldo de esfuerzo', error));
  }
  function giftEffortCoin() {
    return;
    OBR.broadcast.sendMessage(EFFORT_GIFT_REQUEST_CHANNEL, { playerId: $currentPlayerId, targetPlayerId: giftTargetId }, { destination: 'ALL' }).catch((error) => console.error('No se pudo enviar la solicitud de regalo de moneda', error));
    giftTargetId = '';
  }
  function restCharacter() {
    if (!confirm('¿Confirmas que hubo un descanso suficiente o atención médica adecuada?')) return;
    const recovery = Math.floor(Math.random() * 4) + 1;
    adjustWill(recovery);
  }
  function toggleState(id: string, stateName: string) {
    const t = playerTracker(id);
    const player = partyMembers.find((member) => member.id === id);
    const playerName = getPlayerCharacter(player)?.name || player?.name || 'Jugador';
    const removing = t.states.includes(stateName);
    if (removing) t.states = t.states.filter((s: string) => s !== stateName);
    else t.states = [...t.states, stateName];
    appendSessionLog({ playerId: id, playerName, type: 'gm-state', title: removing ? 'Estado retirado' : 'Estado impuesto', detail: `${removing ? 'El narrador retiró' : 'El narrador impuso'} el estado «${stateName}».` });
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
      saveGmTracker();
    } catch (error) {
      console.error('No se pudo solicitar el borrado de la ficha', error);
      alert('No se pudo completar el borrado de la ficha. Comprueba la conexión con Owlbear Rodeo.');
    }
  }

  async function requestOwnCharacterDeletion() {
    if (!character.created) return;
    if (!confirm(`¿Eliminar tu personaje ${character.name || ''}?`)) return;
    activeSavedCharacterId = null;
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

  function resolveConflict() {
    const conflict = gmTracker.conflict || { active: false, danger: 'Bajo' };
    conflict.active = false;
    gmTracker.conflict = conflict;
    saveGmTracker();
  }

  function setSingleRollRisk(active: boolean) {
    if (!gmTracker.conflict) gmTracker.conflict = { active: false, danger: 'Bajo' };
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
    if (!gmTracker.conflict) gmTracker.conflict = { active: false, danger: 'Bajo' };
    const conflict = gmTracker.conflict;
    if (active) {
      const participants = partyMembers.map(player => player.id);
      if (!participants.length) { alert('No hay personajes creados para iniciar el conflicto.'); return; }
      conflict.participantIds = participants;
      conflict.exemptIds = [];
      conflict.active = true;
    } else {
      conflict.active = false;
    }
    saveGmTracker();
  }
  function setConflictDanger(danger: string) {
    if (!gmTracker.conflict) gmTracker.conflict = { active: false, danger: 'Bajo' };
    const previous = gmTracker.conflict.danger;
    gmTracker.conflict.danger = danger;
    if (previous !== danger && gmTracker.conflict.active) {
      (gmTracker.conflict.participantIds || []).filter((id: string) => !(gmTracker.conflict.exemptIds || []).includes(id)).forEach((id: string) => {
        const player = partyMembers.find((member) => member.id === id);
        appendSessionLog({ playerId: id, playerName: getPlayerCharacter(player)?.name || player?.name || 'Jugador', type: 'gm-state', title: 'Peligro del conflicto modificado', detail: `El narrador cambió el nivel de peligro de ${previous || 'Bajo'} a ${danger}.` });
      });
    }
    saveGmTracker();
  }
</script>

<svelte:head>
  <title>DummySheet MIMPROV</title>
</svelte:head>

<div class="app-shell">
  {#if rollToast}<div class="system-roll-toast {rollToast.type}" role="status" aria-live="assertive">{rollToast.text}</div>{/if}
  {#if !$isGM && sessionStarted}
    <nav class="main-tabs">
      <button class:active={activeTab === 'hoja' || activeTab === 'personaje'} on:click={() => { resetSheetRollSelection(); activeTab = character.created ? 'hoja' : 'personaje'; }}>Hoja de personaje</button>
      <button class:active={activeTab === 'pnj-importantes'} on:click={() => { activeTab = 'pnj-importantes'; }}>Personajes importantes</button>
      <button class:active={activeTab === 'notas'} on:click={() => { activeTab = 'notas'; }}>Notas</button>
      <button class:active={activeTab === 'mis-personajes'} on:click={() => { activeTab = 'mis-personajes'; }}>Personajes guardados</button>
      <button class:active={activeTab === 'registro'} on:click={() => { activeTab = 'registro'; }}>Registro</button>
      {#if gameMode === 'gpo'}<button class:active={activeTab === 'lore'} on:click={() => { activeTab = 'lore'; }}>Lore</button>{:else}<button class:active={activeTab === 'reglamento'} on:click={() => { activeTab = 'reglamento'; }}>Reglas y sistema</button>{/if}
    </nav>
  {:else if $isGM}
    <nav class="main-tabs">
      <button class:active={activeTab === 'gm'} on:click={() => { activeTab = 'gm'; }}>Controles</button>
      {#if gameMode === 'gpo'}<button class:active={activeTab === 'lore'} on:click={() => { activeTab = 'lore'; }}>Lore</button>{:else}<button class:active={activeTab === 'reglamento'} on:click={() => { activeTab = 'reglamento'; }}>Reglamento</button>{/if}
      <button class:active={activeTab === 'pnj'} on:click={() => { activeTab = 'pnj'; }}>Personajes importantes</button>
      <button class:active={activeTab === 'pnj-notas'} on:click={() => { activeTab = 'pnj-notas'; }}>Notas del narrador</button>
      <button class:active={activeTab === 'pnj-fichas'} on:click={() => { activeTab = 'pnj-fichas'; gmSheetApproach = ''; gmSheetTrait = ''; gmSheetLastRoll = null; }}>Hojas de personaje</button>
    </nav>
  {/if}

  {#if !$isGM && !sessionStarted && character.created}
    <main class="content"><section class="card wizard"><div class="eyebrow">PERSONAJE CREADO</div><h1>Ficha lista</h1><p>Tu personaje está guardado en esta sala. Podrás acceder a la ficha y al resto de herramientas cuando el Narrador inicie la partida.</p></section></main>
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
              <label>Ambientación<select bind:value={nameStyle} disabled={false}>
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
            {#if gameMode === 'gpo'}<p>El Arquetipo representa tu perfil de jugador y determina tus Enfoques iniciales. No es una profesión ni una especialización del personaje. En GPO eliges tres Rasgos libremente.</p>{:else}<p>Cada Arquetipo comienza con 2 puntos en su Enfoque principal. Además, recibes 2 puntos para distribuir entre los otros tres Enfoques: dos quedarán en 1 y uno en 0. También otorga dos Rasgos fijos y una capacidad especial.</p>{/if}
            <div class="trait-picker"><select value={character.archetype} on:change={(event) => selectArchetype(event.currentTarget.value)}><option value="">Seleccionar arquetipo...</option>{#each Object.keys(ARCHETYPES) as archetype}<option value={archetype}>{archetype}</option>{/each}</select></div>
            {#if character.archetype}<div class="selected-list"><strong>{character.archetype}</strong><p>{gameMode === 'gpo' ? GPO_ARCHETYPE_DESCRIPTIONS[character.archetype] : ARCHETYPES[character.archetype].description}</p><p>Enfoque principal: {APPROACHES.find(name => ARCHETYPES[character.archetype].approaches[name] === 2)} 2. Recibirás 2 puntos adicionales para distribuir entre los otros tres enfoques, con un máximo de 1 punto en cada uno.</p>{#if gameMode === 'gpo'}<p>Elige tres Rasgos libremente y una Clase en el siguiente paso.</p>{:else}<p>Rasgos fijos: {ARCHETYPES[character.archetype].traits.map(traitLabel).join(' · ')}</p><p><strong>Capacidad — {ARCHETYPES[character.archetype].abilityName}:</strong> {ARCHETYPES[character.archetype].ability}</p>{/if}</div>{/if}
          {:else if step === 2}
            {#if gameMode === 'gpo'}
              <h1>¿Cuál es su clase?</h1>
              <p>La Clase representa la especialización de tu personaje. Cuando realiza una acción característica de su Clase, añade +1d6 a la reserva. Elige una de las dos Clases disponibles para tu Arquetipo.</p>
              <div class="trait-picker"><select value={character.characterClass || ''} on:change={(event) => selectCharacterClass(event.currentTarget.value)} disabled={!character.archetype}><option value="">Seleccionar clase...</option>{#each (GPO_CLASSES[character.archetype] || []) as className}<option value={className}>{className}</option>{/each}</select></div>
              {#if character.characterClass}<div class="selected-list"><strong>{character.characterClass}</strong><p>+1d6 cuando realizas una acción característica de esta Clase. No limita las demás acciones que puede intentar tu personaje.</p></div>{/if}
            {:else}
              <h1>¿Cuál es su concepto?</h1>
              <p>Elige una identidad acorde con tu Arquetipo y la ambientación. El Concepto determina el equipo complementario.</p>
              <label>Género narrativo<select bind:value={conceptGenre} on:change={() => { character.concept=''; character.conceptEquipment=[]; character.inventory=character.inventory.filter((item)=>item.trait!=='Concepto'); updateCharacter(); }}><option value="fantasy">Fantasía</option><option value="scifi">Ciencia ficción</option><option value="horror">Terror</option><option value="modern">Contemporáneo / urbano</option><option value="postapocalyptic">Postapocalíptico</option></select></label>
              <label>Concepto<select value={character.concept} on:change={(event)=>selectConcept(event.currentTarget.value)} disabled={!character.archetype}><option value="">Seleccionar concepto...</option>{#each conceptOptions as option}<option value={option.name}>{option.name}</option>{/each}</select></label>
              {#if conceptOptions.find((option)=>option.name===character.concept)}<div class="selected-list"><strong>{character.concept}</strong><p>{conceptOptions.find((option)=>option.name===character.concept)?.description}</p></div>{/if}
            {/if}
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
            <p>Tu enfoque principal comienza en 2. Distribuye los otros 2 puntos entre los tres enfoques restantes: dos quedarán en 1 y uno en 0. Ningún enfoque secundario puede superar 1 punto.</p>
            {#each APPROACHES as name}
              <div class="approach-row"><div><strong>{name}</strong><small>{APPROACH_DESCRIPTIONS[name].long}{#if ARCHETYPES[character.archetype]?.approaches[name]} · Aporte del Arquetipo.{/if}</small></div><div class="stepper"><button on:click={() => setApproach(name, approachDraft[name] - 1)} disabled={approachDraft[name] <= (ARCHETYPES[character.archetype]?.approaches[name] || 0)}>−</button><b>{approachDraft[name]}</b><button on:click={() => setApproach(name, approachDraft[name] + 1)} disabled={approachDraft[name] >= (ARCHETYPES[character.archetype]?.approaches[name] ? 2 : 1) || approachTotal >= 4}>+</button></div></div>
            {/each}
            <div class:valid={approachValid} class="total-points">Puntos distribuidos: {approachTotal} / 4</div>
          {:else if step === 6}
            <h1>Completa tus tres Rasgos</h1>
            <p>El Arquetipo aporta dos Rasgos fijos. Escoge un Rasgo adicional de la lista disponible. </p>
            <div class="selected-list"><strong>Rasgos fijos del arquetipo</strong>{#each character.traits.slice(0, 2) as trait}<div class="selected-item"><span>{traitLabel(trait, selectedGenre)}</span><small>Fijo</small></div>{/each}</div>
            {#if ARCHETYPES[character.archetype]?.traits.includes('Conocedor de...')}<label>{traitLabel('Conocedor de...', selectedGenre)}<select value={character.traits.find((trait) => trait.startsWith('Conocedor de '))?.replace('Conocedor de ', '') || ''} on:change={(event) => updateArchetypeKnowledge(event.currentTarget.value)}><option value="">Selecciona un conocimiento...</option>{#each knowledgeOptions(selectedGenre) as option}<option value={option}>{option}</option>{/each}</select></label>{/if}
            <div class="trait-picker">
              <select bind:value={traitDraft}><option value="">Seleccionar Rasgo...</option>{#each TRAITS as trait}<option value={trait} disabled={character.traits.includes(trait) || character.traits.length >= 3}>{traitLabel(trait, selectedGenre)}</option>{/each}</select>
              {#if traitDraft === 'Conocedor de...'}<select bind:value={customTraitField}><option value="">Selecciona un conocimiento...</option>{#each knowledgeOptions(selectedGenre) as option}<option value={option}>{option}</option>{/each}</select>{:else if traitDraft === 'Personalizado'}<input bind:value={customTraitField} placeholder="Nombre del Rasgo"><textarea bind:value={customTraitDescription} rows="2" placeholder="Describe qué representa y cuándo se aplica."></textarea>{/if}
              <button on:click={addTrait} disabled={!traitDraft || (traitDraft === 'Conocedor de...' && !customTraitField.trim()) || (traitDraft === 'Personalizado' && (!customTraitField.trim() || !customTraitDescription.trim()))}>Añadir</button>
            </div>
            <div class="selected-list">{#each character.traits as trait}<div class="selected-item trait-description"><div><strong>{traitLabel(trait, selectedGenre)}</strong><small>{traitLabel(trait.startsWith('Conocedor de ') ? 'Conocedor de...' : trait, selectedGenre)} </small><p>{trait.startsWith('Conocedor de ') ? 'Posees conocimientos y experiencia en ' + trait.slice('Conocedor de '.length) + '. Puedes reconocer elementos propios de esa materia, comprender información especializada, recordar procedimientos y resolver problemas relacionados con ese ámbito.' : character.customTraits?.[trait] || TRAIT_DESCRIPTIONS[trait]?.long || 'Rasgo personalizado acordado con el Narrador.'}</p></div>{#if isFixedArchetypeTrait(trait)}<small>Fijo</small>{:else}<button class="remove" on:click={() => removeTrait(trait)}>Quitar</button>{/if}</div>{/each}</div>
            <div class="total-points" class:valid={character.traits.length === 3}>Rasgos seleccionados: {character.traits.length} / 3</div>
          {:else if step === 7}
            <h1>Prepara su equipo</h1>
            <p>Elige tres objetos de la lista del Concepto. Cada Rasgo entrega un objeto principal específico. Evita repetir objetos.</p>
            <div class="equipment-group"><h3>Equipo del Concepto · {character.concept}</h3><p class="muted">Seleccionados: {(character.conceptEquipment||[]).length} / 3</p>{#each conceptEquipmentOptions as item}<label class="check-row"><input type="checkbox" checked={(character.conceptEquipment||[]).includes(item)} disabled={!(character.conceptEquipment||[]).includes(item)&&(character.conceptEquipment||[]).length>=3} on:change={()=>toggleConceptEquipment(item)}><span>{item}</span></label>{/each}</div>
            {#each character.traits as trait}<div class="equipment-group"><h3>{traitLabel(trait,selectedGenre)}</h3>{#each character.inventory.filter(i=>i.trait===trait) as item}<div class="selected-item"><strong>{equipmentDisplayName(item,selectedGenre)}</strong><small>Objeto principal del Rasgo</small></div>{/each}</div>{/each}
            <button class="secondary" on:click={addInventoryItem}>Añadir objeto personal</button>
            {#each character.inventory.filter(i => i.trait === 'Personal') as item}
              <div class="inventory-row"><input bind:value={item.name} placeholder="Objeto personal"><button class="remove" on:click={() => removeInventoryItem(item.id)}>×</button></div>
            {/each}
            <div class="total-points" class:valid={inventoryValid}>El Concepto debe tener tres objetos y cada Rasgo un objeto principal. Los objetos personales también deben tener nombre. Total actual: {character.inventory.length}</div>
          {:else}
            <h1>Revisa el personaje</h1>
            <div class="summary"><p><strong>{character.name || 'Sin nombre'}</strong></p><p>{character.archetype} · {character.concept}</p><h3>Enfoques</h3>{#each APPROACHES as name}<p>{name}: {approachDraft[name]}</p>{/each}<h3>Rasgos</h3><p>{character.traits.map((trait) => traitLabel(trait, selectedGenre)).join(' · ')}</p><h3>Equipo</h3><p>{character.inventory.map(i => equipmentDisplayName(i, selectedGenre) || 'Objeto por definir').join(' · ')}</p><p>Voluntad inicial: 4 / 4</p><p>Relanzamientos ilimitados</p></div>
          {/if}
          <div class="wizard-actions">
            {#if step > 0}<button class="secondary" on:click={previousStep}>Anterior</button>{/if}
            <button on:click={nextStep} disabled={(step === 1 && !character.archetype) || (step === 2 && (gameMode === 'gpo' ? !character.characterClass : !character.concept.trim())) || (step === 5 && !approachValid) || (step === 6 && character.traits.length !== 3) || (step === 7 && !inventoryValid)}>{step === 8 ? 'Crear personaje' : 'Continuar'}</button>
          </div>
        </section>
      {:else}
        <section class="character-sheet">
          <header class="sheet-header"><div class="sheet-title-group"><div class="character-portrait-wrap">{#if character.portrait}<img class="character-portrait" src={character.portrait} alt="Retrato de {character.name || 'personaje'}">{:else}<div class="character-portrait character-portrait-empty" aria-label="Sin retrato">?</div>{/if}</div><div class="sheet-title"><div class="eyebrow">PERSONAJE MIMPROV</div><h1>{character.name || 'Sin nombre'}</h1><p>{character.archetype} · {character.concept}</p><div class="portrait-actions"><label class="import-button portrait-upload">Subir imagen<input type="file" accept="image/*" on:change={uploadCharacterPortrait}></label>{#if character.portrait}<button class="secondary" on:click={removeCharacterPortrait}>Quitar imagen</button>{/if}<small>Imagen cuadrada de 512 × 512 px.</small></div></div></div><div class="sheet-header-actions"><button class="secondary" on:click={() => editingCharacter = !editingCharacter}>{editingCharacter ? 'Cerrar edición' : 'Editar ficha'}</button><button class="danger-button" on:click={requestOwnCharacterDeletion}>Eliminar personaje</button></div></header>
          <section class="card extra-info"><h2>Datos del personaje</h2><p><strong>Edad:</strong> {character.age || '—'}</p><p><strong>Apariencia:</strong> {character.appearance || '—'}</p><p><strong>Experiencia:</strong> {character.experience || '—'}</p></section>
          {#if editingCharacter}
            <div class="card edit-card">
              <label>Nombre<input bind:value={character.name} on:input={updateCharacter}></label>
              {#if gameMode === 'gpo'}<label>Clase<select bind:value={character.characterClass} on:change={updateCharacter}><option value="">Seleccionar clase...</option>{#each (GPO_CLASSES[character.archetype] || []) as className}<option value={className}>{className}</option>{/each}</select></label>{:else}<label>Concepto<textarea bind:value={character.concept} on:input={updateCharacter}></textarea></label>{/if}
              <label>Edad<input bind:value={character.age} on:input={updateCharacter}></label>
              <label>Apariencia<textarea bind:value={character.appearance} on:input={updateCharacter}></textarea></label>
              <label>Experiencia<input bind:value={character.experience} on:input={updateCharacter}></label>
              <h3>Enfoques</h3><p class="muted">Puntos distribuidos: {characterApproachTotal} / 4. El Arquetipo aporta 2 puntos y se añaden 2 puntos libres. Ningún Enfoque puede superar 2 puntos en total.</p>{#each APPROACHES as name}<div class="approach-row"><strong>{name}</strong><div class="stepper"><button on:click={() => setCharacterApproach(name, character.approaches[name] - 1)} disabled={character.approaches[name] <= (ARCHETYPES[character.archetype]?.approaches[name] || 0)}>−</button><b>{character.approaches[name]}</b><button on:click={() => setCharacterApproach(name, character.approaches[name] + 1)} disabled={character.approaches[name] >= 2 || characterApproachTotal >= 4}>+</button></div></div>{/each}
              <h3>Rasgos</h3>{#if ARCHETYPES[character.archetype]?.traits.includes('Conocedor de...')}<label>{traitLabel('Conocedor de...', selectedGenre)}<input list="mimprov-knowledge-options" value={character.traits.find((trait) => trait.startsWith('Conocedor de '))?.replace('Conocedor de ', '') || ''} on:input={(event) => updateArchetypeKnowledge(event.currentTarget.value)} placeholder="Elige o escribe un conocimiento"></label><datalist id="mimprov-knowledge-options">{#each knowledgeOptions(selectedGenre) as option}<option value={option}></option>{/each}</datalist>{/if}{#each character.traits as trait}<div class="selected-item"><span>{traitLabel(trait, selectedGenre)}</span>{#if isFixedArchetypeTrait(trait)}<small>Fijo</small>{:else}<button class="remove" on:click={() => removeTrait(trait)}>Quitar</button>{/if}</div>{/each}<div class="trait-picker"><select bind:value={traitDraft}><option value="">Añadir Rasgo...</option>{#each TRAITS as trait}<option value={trait} disabled={character.traits.includes(trait) || character.traits.length >= 3}>{traitLabel(trait, selectedGenre)}</option>{/each}</select>{#if traitDraft === 'Conocedor de...'}<input bind:value={customTraitField} list="mimprov-knowledge-options" placeholder="Elige o escribe un conocimiento"><datalist id="mimprov-knowledge-options">{#each knowledgeOptions(selectedGenre) as option}<option value={option}></option>{/each}</datalist>{/if}<button on:click={addTrait} disabled={!traitDraft || (traitDraft === 'Conocedor de...' && !customTraitField.trim())}>Añadir</button></div>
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
            <section class="card"><h2>Voluntad</h2><div class="will-value">{character.will}<small> / {character.maxWill}</small></div><div class="will-controls"><button on:click={() => adjustWill(-1)} disabled={character.will <= 0}>−</button><button on:click={() => adjustWill(1)} disabled={character.will >= character.maxWill}>+</button></div><button class="secondary full" on:click={restCharacter}>Descansar</button><p class="muted">Recuperas 1d4 puntos de Voluntad (sin superar el máximo de 4). Con Abrumado, tiras 2d6 y conservas el menor, sin importar otros modificadores. </p></section>
            
            <section class="card"><h2>Estados</h2><div class="state-grid">{#each STATES as state}<label class="check-row"><input type="checkbox" checked={displayedStates.includes(state.name)} disabled><span><b>{state.name}</b><small>{state.enfoque}: {state.detail}</small></span></label>{/each}</div></section>
            {#if forcedLowRoll}<section class="card"><h2>Condición: Abrumado</h2><p>Mientras esté activo, tiras 2d6 y conservas el menor, sin importar otros modificadores.  Si se debe a tener 0 Voluntad, desaparece al recuperar al menos 1 punto.</p></section>{/if}
            <section class="card"><h2>Equipo</h2>{#each character.inventory as item}<div class="inventory-line"><input value={equipmentDisplayName(item, selectedGenre)} placeholder="Objeto por definir" on:input={(event) => { item.name = event.currentTarget.value; updateCharacter(); }}><small>{traitLabel(item.trait, selectedGenre)}</small><button class="remove" on:click={() => removeInventoryItem(item.id)}>×</button></div>{/each}<button class="secondary full" on:click={addInventoryItem}>Añadir objeto</button></section>
          </div>
          <p class="sync-note">{OBR.isAvailable ? 'La ficha se sincroniza con Owlbear Rodeo.' : 'Modo de vista previa: la ficha se guarda en este navegador.'}</p>
        </section>
      {/if}
    </main>
  {:else if !$isGM && activeTab === 'mis-personajes'}
    <main class="content character-sheet-content">
      <section class="card">
        <div class="history-heading"><div><h1>Mis personajes</h1><p class="muted">Guarda copias de tus personajes para volver a utilizarlos en esta u otras partidas desde este dispositivo.</p></div></div>
        {#if savedCharacters.length}
          <div class="saved-character-list">
            {#each savedCharacters as saved}
              <article class="saved-character-card">
                {#if saved.character.portrait}<img src={saved.character.portrait} alt="Retrato de {saved.name}">{:else}<div class="saved-character-placeholder">?</div>{/if}
                <div class="saved-character-info"><h2>{saved.name}</h2><p>{saved.character.archetype} · {saved.character.concept}</p><small>Guardado: {new Date(saved.savedAt).toLocaleDateString()}</small></div>
                <div class="saved-character-actions"><button on:click={() => useSavedCharacter(saved)}>Usar personaje</button><button class="danger-button" on:click={() => deleteSavedCharacter(saved.id)}>Eliminar</button></div>
              </article>
            {/each}
          </div>
        {:else}
          <p class="muted">Todavía no has guardado personajes. Abre una ficha creada y pulsa «Guardar en Mis personajes».</p>
        {/if}
      </section>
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
        onEditEquipment={(itemId, name) => {
          character.inventory = (character.inventory || []).map((item) => Number(item.id) === itemId ? { ...item, name } : item);
          updateCharacter();
        }}
        {gameMode}
        classBonusActive={classBonusActive}
        onToggleClassBonus={() => { classBonusActive = !classBonusActive; }}
        states={displayedStates}
        {activeStates}
        onToggleState={async (stateName) => {
          activeStates = activeStates.includes(stateName)
            ? activeStates.filter((name) => name !== stateName)
            : [...activeStates, stateName];
          localStorage.setItem(`${ACTIVE_STATES_KEY}-${$currentPlayerId}`, JSON.stringify(activeStates));
          try {
            if (OBR.isAvailable) await OBR.player.setMetadata({ [ACTIVE_STATES_KEY]: [...activeStates] });
          } catch (error) {
            console.error('No se pudo guardar la activación de Estados', error);
          }
        }}
        selectedEquipmentIds={validSelectedEquipmentIds}
        onToggleEquipment={async (itemId) => {
          selectedEquipmentIds = selectedEquipmentIds.includes(itemId)
            ? []
            : [itemId];
          localStorage.setItem(`${SELECTED_EQUIPMENT_KEY}-${$currentPlayerId}`, JSON.stringify(selectedEquipmentIds));
          try {
            if (OBR.isAvailable) await OBR.player.setMetadata({ [SELECTED_EQUIPMENT_KEY]: [...selectedEquipmentIds] });
          } catch (error) {
            console.error('No se pudo guardar la selección de objetos', error);
          }
        }}
        conflictActive={visibleConflictActive}
        {traitLabel}
        {equipmentDisplayName}
        traitDescription={(trait) => trait.startsWith('Conocedor de ') ? 'Conocimientos y experiencia en ' + trait.slice('Conocedor de '.length) + '.' : character.customTraits?.[trait] || TRAIT_DESCRIPTIONS[trait]?.long || TRAIT_DESCRIPTIONS[trait]?.short || 'Rasgo personalizado acordado con el Narrador.'}
        {selectedApproach}
        approachSelected={sheetApproachSelected}
        {selectedTrait}
        {dicePool}
        {forcedLowRoll}
        pendingRoll={!!pendingDiceRoll}
        rollError={dicePlusError}
        {lastRoll}
        onSelectApproach={(name) => { if (sheetApproachSelected && selectedApproach === name) { selectedApproach = ''; sheetApproachSelected = false; } else { selectedApproach = name; sheetApproachSelected = true; } }}
        onSelectTrait={(name) => { selectedTrait = selectedTrait === name ? '' : name; if (!selectedTrait) rollHelp = false; }}
        onRoll={rollDice}
        onReroll={rerollLastRoll}
                onAdjustWill={(delta) => adjustWill(delta)}
        onRest={() => requestRestRoll()}
        onUploadPortrait={uploadCharacterPortrait}
        onRemovePortrait={removeCharacterPortrait}
        onEdit={() => { activeTab = 'personaje'; editingCharacter = true; }}
        onSaveCharacter={saveCharacterToLibrary}
        onDeleteSavedCharacter={() => activeSavedCharacterId && deleteSavedCharacter(activeSavedCharacterId)}
        isSavedInLibrary={!!activeSavedCharacterId && savedCharacters.some((item) => item.id === activeSavedCharacterId)}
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
          <div class="pool-summary">
            <div><small>Notación enviada a Dice+</small><strong>{diceNotation}</strong></div>
            <ul>
              <li>{selectedApproach}: +{selectedApproachScore}d6</li>
              <li>{selectedTrait ? selectedTrait + ': +1d6' : 'Sin Rasgo: +0d6'}</li>
              <li>{forcedLowRoll ? 'Abrumado: tira 2d6 y conserva el menor' : 'Tirada normal: conserva el mayor'}</li>
            </ul>
          </div>
          {#if dicePlusError}<p class="error-message">{dicePlusError}</p>{/if}
          
          <button class="roll-button" disabled={!!pendingDiceRoll} on:click={rollDice}>{pendingDiceRoll ? 'Tirando…' : 'Tirar dados con Dice+'}</button>
        </section>
        {#if lastRoll}
          <section class="card roll-result" class:failure={lastRoll.result === 'Fracaso'} class:consequence={lastRoll.result === 'Éxito con consecuencia'} class:success={lastRoll.result === 'Éxito limpio'} class:critical={lastRoll.critical}>
            <div class="roll-result-heading">
              <div><span class="result-kicker">RESULTADO DE LA TIRADA</span><h2>{lastRoll.result}</h2></div>
              {#if lastRoll.approach}<span class="result-approach">{lastRoll.approach}</span>{/if}
            </div>
            <p class="result-description">{resultDescription(lastRoll.result)}</p>
            <div class="dice-results">{#each lastRoll.dice as die, i}<span class:kept={die === lastRoll.kept && (lastRoll.notation?.includes("kl1") ? die === Math.min(...lastRoll.dice) : die === Math.max(...lastRoll.dice))} class="die">{die}</span>{/each}</div>
            <div class="kept-result">Dado conservado: <strong>{lastRoll.kept}</strong></div>

            {#if lastRoll.canReroll}<button class="secondary full" on:click={rerollLastRoll} disabled={!!pendingDiceRoll}>Relanzar dados · Riesgo {Math.max(1, riskValue(lastRoll.riskLevel))}</button>{/if}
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
            <span><b>1–3</b> Fallo</span><span><b>4–5</b> Éxito con consecuencia</span><span><b>6</b> Éxito limpio</span><span><b>2 o más 6</b> Crítico narrativo</span>
          </div>
        </section>
      {/if}
    </main>
  {:else if $isGM && activeTab === 'gm'}
    <main class="content gm-content">
      {#if activeTab === 'gm'}
      <div class="eyebrow">HERRAMIENTAS DEL NARRADOR</div>
      <h1>Controles</h1>
      <p class="muted">Configura las reglas de la partida y los controles del conflicto.</p>
      <section class="gm-conflict-section">
        <h2>1. Configurar el conflicto</h2>
        <section class="card gm-conflict-card">
          <div class="gm-control-block">
            <div class="gm-control-copy">
              <h3>Riesgo de la situación</h3>
              <p>Define cuánto perderá el personaje si fracasa una tirada con riesgo: Bajo (1), Medio (2) o Alto (3) puntos de Voluntad.</p>
            </div>
            <div class="danger-levels">{#each ['Bajo', 'Medio', 'Alto'] as danger}<button class:active={gmTracker.conflict.danger === danger} class="secondary" on:click={() => setConflictDanger(danger)}>{danger}</button>{/each}</div>
          </div>
        </section>
      </section>
      <section class="gm-conflict-section">
        <h2>2. Tirada con riesgo</h2>
        <section class="card gm-conflict-card">
          <div class="gm-control-block">
            <div class="gm-control-copy">
              <h3>Tirada con riesgo</h3>
              <p>Activa esta opción para asignar el riesgo de la situación a la próxima tirada. Se consume al resolverse esa primera tirada.</p>
            </div>
            <button class="conflict-toggle-button" class:conflict-running={gmTracker.conflict.singleRollRisk?.active === true} on:click={() => setSingleRollRisk(!gmTracker.conflict.singleRollRisk?.active)}>{gmTracker.conflict.singleRollRisk?.active === true ? 'Cancelar tirada con riesgo' : 'Tirada con riesgo'}</button>
          </div>
          <p class="muted gm-conflict-status">{gmTracker.conflict.singleRollRisk?.active === true ? 'Tirada con riesgo pendiente: la asumirá quien realice la próxima tirada.' : 'No hay una tirada con riesgo pendiente.'}</p>
        </section>
      </section>

      <section class="gm-conflict-section gm-states-reference">
        <h2>3. Estados</h2>
        <p class="muted">Los Estados representan condiciones que dificultan las acciones del personaje. Cada Estado afecta a un Enfoque concreto y resta 1 dado cuando se realiza una tirada usando ese Enfoque.</p>
        <div class="gm-state-reference-grid">
          {#each STATES as state}
            <article class="card gm-state-reference-card state-reference-{state.name.toLowerCase()}">
              <div class="gm-state-reference-heading">
                <h3>{state.name}</h3>
                <span>{state.enfoque === 'Todos' ? 'Todos los Enfoques' : state.enfoque}</span>
              </div>
              <p>{state.detail}</p>
              {#if state.name === 'Abrumado'}
                <p class="gm-state-rule"><strong>Efecto:</strong> en lugar de la reserva normal, el personaje tira 2d6 y conserva el resultado menor.</p>
              {:else}
                <p class="gm-state-rule"><strong>Efecto:</strong> −1d6 al tirar con {state.enfoque}.</p>
              {/if}
            </article>
          {/each}
        </div>
        <div class="gm-state-general-note">
          <strong>Reglas generales</strong>
          <p>Un personaje puede tener varios Estados distintos. Cada uno aplica su penalización cuando corresponde. Al llegar a 0 de Voluntad, el personaje queda Abrumado automáticamente. El arquetipo Líder puede ignorar Abrumado mientras otro personaje de la escena conserve Voluntad. Recuperar al menos 1 punto de Voluntad elimina Abrumado.</p>
        </div>
      </section>

      {/if}
    </main>
  {:else if $isGM && activeTab === 'arquetipos'}
    <main class="content gm-content archetype-editor-content">
      <div class="eyebrow">CONFIGURACIÓN DEL SISTEMA</div>
      <h1>Arquetipos y Rasgos</h1>
      <p class="muted">Edita las descripciones, Enfoques principales, Rasgos fijos y capacidades especiales. Los cambios se aplican a las nuevas creaciones y se sincronizan con los jugadores de esta sala.</p>
      <section class="card archetype-editor-card">
        <h2>Arquetipos</h2>
        <label>Arquetipo<select bind:value={archetypeEditorName}><option value="" disabled>Selecciona...</option>{#each Object.keys(ARCHETYPES) as name}<option value={name}>{name}</option>{/each}</select></label>
        {#if ARCHETYPES[archetypeEditorName]}
          <label>Descripción<textarea rows="4" bind:value={ARCHETYPES[archetypeEditorName].description}></textarea></label>
          <label>Enfoque principal<select value={APPROACHES.find((name) => ARCHETYPES[archetypeEditorName].approaches[name] === 2) || 'Tenacidad'} on:change={(event) => setArchetypeMainApproach(event.currentTarget.value)}>{#each APPROACHES as approach}<option value={approach}>{approach}</option>{/each}</select></label>
          <div class="archetype-editor-two">
            <label>Rasgo fijo 1<select bind:value={ARCHETYPES[archetypeEditorName].traits[0]}>{#each TRAITS.filter((trait) => trait !== 'Personalizado') as trait}<option value={trait}>{trait}</option>{/each}</select></label>
            <label>Rasgo fijo 2<select bind:value={ARCHETYPES[archetypeEditorName].traits[1]}>{#each TRAITS.filter((trait) => trait !== 'Personalizado') as trait}<option value={trait}>{trait}</option>{/each}</select></label>
          </div>
          <label>Nombre de la capacidad especial<input bind:value={ARCHETYPES[archetypeEditorName].abilityName}></label>
          <label>Descripción de la capacidad especial<textarea rows="4" bind:value={ARCHETYPES[archetypeEditorName].ability}></textarea></label>
        {/if}
      </section>
      <section class="card archetype-editor-card">
        <h2>Biblioteca de Rasgos</h2>
        <p class="muted">Edita la descripción y el resumen de cada Rasgo. Los Rasgos personalizados también estarán disponibles al crear personajes.</p>
        <label>Rasgo<select bind:value={traitEditorName}>{#each TRAITS as trait}<option value={trait}>{trait}</option>{/each}</select></label>
        {#if traitEditorName && TRAIT_DESCRIPTIONS[traitEditorName]}
          <label>Descripción completa<textarea rows="5" bind:value={TRAIT_DESCRIPTIONS[traitEditorName].long}></textarea></label>
          <label>Resumen<textarea rows="2" bind:value={TRAIT_DESCRIPTIONS[traitEditorName].short}></textarea></label>
          <button class="secondary" type="button" on:click={() => removeEditableTrait(traitEditorName)} disabled={['Personalizado','Conocedor de...'].includes(traitEditorName)}>Eliminar Rasgo</button>
        {/if}
        <div class="archetype-editor-new-trait">
          <h3>Añadir Rasgo</h3>
          <label>Nombre<input bind:value={newTraitName} placeholder="Nombre del nuevo Rasgo"></label>
          <label>Descripción<textarea rows="3" bind:value={newTraitDescription} placeholder="Qué representa y cuándo resulta útil"></textarea></label>
          <button type="button" class="secondary" on:click={addEditableTrait} disabled={!newTraitName.trim() || !newTraitDescription.trim() || TRAITS.includes(newTraitName.trim())}>Añadir a la biblioteca</button>
        </div>
      </section>
      <div class="archetype-editor-save"><button type="button" on:click={saveArchetypeConfig}>Guardar cambios</button>{#if archetypeConfigStatus}<span class="sync-note" role="status">{archetypeConfigStatus}</span>{/if}</div>
    </main>
  {:else if !$isGM && activeTab === 'pnj-importantes'}
    <main class="content player-important-npcs">
      <div class="eyebrow">PERSONAJES DE LA PARTIDA</div>
      <h1>Personajes importantes</h1>
      <section class="important-protagonists-section">
        <h2>Protagonistas</h2>
        {#if playerImportantMembers.length}
          <div class="important-protagonists-grid">
            {#each playerImportantMembers as player (player.id)}
              {@const protagonist = getPlayerCharacter(player)}
              <article class="important-protagonist-card">
                {#if protagonist?.portrait}<img src={protagonist.portrait} alt="Retrato de {protagonist.name || 'personaje'}" />{/if}
                <div class="important-protagonist-copy">
                  <h3>{protagonist?.name || player.name || 'Personaje'}</h3>
                  {#if protagonist?.concept}<p>{protagonist.concept}</p>{/if}
                  {#if protagonist?.appearance}<p class="important-protagonist-appearance">{protagonist.appearance}</p>{/if}
                </div>
              </article>
            {/each}
          </div>
        {:else}
          <p class="muted">Todavía no hay protagonistas con personajes creados en la sala.</p>
        {/if}
      </section>
      <section class="important-others-section">
        <h2>Otros personajes</h2>
      {#if sharedGmNpcs.some((entry) => !entry.hidden)}
        <div class="gm-npc-list">
          {#each sharedGmNpcs.filter((entry) => !entry.hidden) as entry (entry.id)}
            <article class="gm-npc-card">
              <div class="gm-npc-heading">
                <div><small>Otro personaje</small><h3>{entry.npc.name}</h3></div>
              </div>
              <div class="gm-npc-details"><section><h4>Aspecto</h4><p>{entry.npc.appearance}</p></section><section><h4>Carácter</h4><p>{entry.npc.personality}</p></section></div>
            </article>
          {/each}
        </div>
      {:else}
        <section class="card"><p class="muted">El narrador todavía no ha compartido otros personajes.</p></section>
      {/if}
      </section>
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
  {:else if $isGM && activeTab === 'pnj-fichas'}
    <main class="content gm-content gm-character-sheets-content">
      <div class="eyebrow">FICHAS DE LA PARTIDA</div>
      <h1>Hojas de personaje</h1>
      {#if partyMembers.length}
        <section class="gm-sheet-picker" aria-label="Seleccionar personaje">
          {#each partyMembers as player (player.id)}
            {@const sheetCharacter = getPlayerCharacter(player)}
            <button type="button" class:active={selectedPlayerId === player.id} on:click={() => { selectedPlayerId = player.id; gmSheetApproach = ''; gmSheetTrait = ''; gmSheetClassBonusActive = false; gmSheetEquipmentIds = []; gmSheetLastRoll = null; gmSheetEffortBonus = 0; gmSheetError = ''; }}>
              <strong>{sheetCharacter?.name || player.name || 'Personaje sin nombre'}</strong>
              <small>{player.name || 'Jugador'}</small>
            </button>
          {/each}
        </section>
        {#if gmSheetCharacter?.created}
          <PlayerCharacterSheet
            character={gmSheetCharacter}
            {gameMode}
            classBonusActive={gmSheetClassBonusActive}
            onToggleClassBonus={() => { gmSheetClassBonusActive = !gmSheetClassBonusActive; }}
            states={gmSheetStates}
            activeStates={gmSheetStates}
            onToggleState={(stateName) => toggleState(selectedPlayerId, stateName)}
            selectedEquipmentIds={gmSheetSelectedEquipment}
            onToggleEquipment={(itemId) => { gmSheetEquipmentIds = gmSheetEquipmentIds.includes(itemId) ? [] : [itemId]; }}
            conflictActive={!!gmTracker.conflict?.active && (!Array.isArray(gmTracker.conflict?.participantIds) || gmTracker.conflict.participantIds.includes(selectedPlayerId))}
            {traitLabel}
            {equipmentDisplayName}
            traitDescription={(trait) => trait.startsWith('Conocedor de ') ? 'Conocimientos y experiencia en ' + trait.slice('Conocedor de '.length) + '.' : gmSheetCharacter.customTraits?.[trait] || TRAIT_DESCRIPTIONS[trait]?.long || TRAIT_DESCRIPTIONS[trait]?.short || 'Rasgo personalizado acordado con el Narrador.'}
            selectedApproach={gmSheetApproach}
            approachSelected={!!gmSheetApproach}
            selectedTrait={gmSheetTrait}
            dicePool={gmSheetDicePool}
            forcedLowRoll={gmSheetForcedLow}
            pendingRoll={!!pendingDiceRoll}
            rollError={gmSheetError}
            lastRoll={gmSheetLastRoll}
                        onSelectApproach={(name) => { gmSheetApproach = gmSheetApproach === name ? '' : name; }}
            onSelectTrait={(name) => { gmSheetTrait = gmSheetTrait === name ? '' : name; }}
            onRoll={rollGmSheetDice}
            onReroll={rerollGmSheetDice}
            onAdjustWill={adjustGmSheetWill}
            onRest={() => requestRestRoll(selectedPlayerId, gmSheetCharacter?.name || selectedPlayer?.name || 'Personaje')}
            onEdit={() => {}}
            onSaveCharacter={() => {}}
            onDeleteSavedCharacter={() => {}}
            onUploadPortrait={() => {}}
            onRemovePortrait={() => {}}
            showManagementActions={false}
          />
        {:else}
          <section class="card"><p class="muted">Selecciona un personaje con una ficha creada para visualizarla.</p></section>
        {/if}
      {:else}
        <section class="card"><p class="muted">Todavía no hay personajes creados en la sala.</p></section>
      {/if}
    </main>
  {:else if $isGM && activeTab === 'pnj'}
    <main class="content gm-content">
      <div class="eyebrow">HERRAMIENTAS DEL NARRADOR</div>
      <h1>Personajes importantes</h1>
      <section class="important-protagonists-section">
        <h2>Protagonistas</h2>
        {#if partyMembers.length}
          <div class="important-protagonists-grid">
            {#each partyMembers as player (player.id)}
              {@const protagonist = getPlayerCharacter(player)}
              <article class="important-protagonist-card">
                {#if protagonist?.portrait}<img src={protagonist.portrait} alt="Retrato de {protagonist.name || 'personaje'}" />{/if}
                <div class="important-protagonist-copy">
                  <h3>{protagonist?.name || player.name || 'Personaje'}</h3>
                  {#if protagonist?.concept}<p>{protagonist.concept}</p>{/if}
                  {#if protagonist?.appearance}<p class="important-protagonist-appearance">{protagonist.appearance}</p>{/if}
                </div>
              </article>
            {/each}
          </div>
        {:else}
          <p class="muted">Todavía no hay protagonistas con personajes creados en la sala.</p>
        {/if}
      </section>
      <section class="important-others-section">
        <h2>Otros personajes</h2>
        <h3>Personajes importantes guardados ({sharedGmNpcs.length})</h3>
        {#if sharedGmNpcs.length}
          <div class="gm-npc-list">
            {#each sharedGmNpcs as entry (entry.id)}
              <article class="gm-npc-card" class:gm-npc-hidden={entry.hidden}>
                <div class="gm-npc-heading">
                  <div><small>{entry.hidden ? 'Oculto para jugadores' : 'Visible para jugadores'}</small><h3>{entry.npc.name}</h3></div>
                  <div class="gm-npc-actions">
                    <button class="secondary" disabled={gmNpcShareBusy} on:click={() => setGmNpcHidden(entry.id, !entry.hidden)}>{entry.hidden ? 'Mostrar' : 'Ocultar'}</button>
                    <button class="secondary danger-button" disabled={gmNpcShareBusy} on:click={() => deleteGmNpc(entry.id)}>Eliminar</button>
                  </div>
                </div>
                <div class="gm-npc-details"><section><h4>Aspecto</h4><p>{entry.npc.appearance}</p></section><section><h4>Carácter</h4><p>{entry.npc.personality}</p></section></div>
              </article>
            {/each}
          </div>
        {:else}
          <p class="muted">Todavía no has guardado personajes importantes.</p>
        {/if}
      </section>
      <section class="card gm-npc-settings">
          <h3>Generación de personajes importantes</h3>
          <label for="gm-npc-genre">Ambientación</label>
          <select id="gm-npc-genre" bind:value={selectedGmNpcGenre} on:change={changeGmNpcGenre} disabled={false}>
            {#each GM_NPC_GENRES as genre}
              <option value={genre.id}>{genre.label}</option>
            {/each}
          </select>
          <p class="muted">Al cambiar la ambientación, se genera un nuevo personaje. Guarda los que quieras conservar antes de generar otro.</p>
        </section>
        <p class="muted">Genera un personaje cada vez, ajusta sus datos y guárdalo en la lista de Personajes importantes. Después podrás generar otro sin perder los anteriores.</p>
      <section class="card gm-npc-section">
        {#if gmNpcCharacters[0]}
          {@const npc = gmNpcCharacters[0]}
          <article class="gm-npc-card">
            <div class="gm-npc-heading">
              <div class="gm-npc-title"><small>{GM_NPC_GENRES.find((item) => item.id === selectedGmNpcGenre)?.label} · Generador de PNJ</small></div>
              <div class="gm-npc-actions">
                <button class="secondary gm-npc-reroll" aria-label="Generar otro personaje completo" title="Generar otro personaje completo" on:click={() => rerollGmNpc(0)}>↻</button>
                <button class="secondary gm-npc-share" disabled={gmNpcShareBusy} on:click={saveCurrentGmNpc}>{gmNpcShareBusy ? 'Guardando…' : 'Guardar en Personajes importantes'}</button>
              </div>
            </div>
            <div class="gm-npc-field">
              <label for="gm-npc-gender">Sexo</label>
              <select id="gm-npc-gender" value={npc.nameGender || 'masculine'} on:change={(event) => changeGmNpcGender(0, event.currentTarget.value === 'feminine' ? 'feminine' : 'masculine')}>
                <option value="masculine">Hombre</option>
                <option value="feminine">Mujer</option>
              </select>
            </div>
            <div class="gm-npc-field">
              <div class="gm-npc-field-heading"><label for="gm-npc-name">Nombre</label><button type="button" class="secondary gm-npc-field-reroll" on:click={() => rerollGmNpcName(0)}>🎲 Nombre</button></div>
              <input id="gm-npc-name" value={npc.name} on:input={(event) => { gmNpcCharacters[0].name = event.currentTarget.value; updateGmNpc(); }} />
            </div>
            <div class="gm-npc-details">
              <section class="gm-npc-field"><div class="gm-npc-field-heading"><label for="gm-npc-appearance">Aspecto</label><button type="button" class="secondary gm-npc-field-reroll" on:click={() => rerollGmNpcAppearance(0)}>🎲 Aspecto</button></div><textarea id="gm-npc-appearance" rows="3" value={npc.appearance} on:input={(event) => { gmNpcCharacters[0].appearance = event.currentTarget.value; updateGmNpc(); }}></textarea></section>
              <section class="gm-npc-field"><div class="gm-npc-field-heading"><label for="gm-npc-personality">Personalidad / carácter</label><button type="button" class="secondary gm-npc-field-reroll" on:click={() => rerollGmNpcPersonality(0)}>🎲 Personalidad</button></div><textarea id="gm-npc-personality" rows="3" value={npc.personality} on:input={(event) => { gmNpcCharacters[0].personality = event.currentTarget.value; updateGmNpc(); }}></textarea></section>
            </div>
          </article>
        {/if}
      </section>

    </main>
  {:else if $isGM && activeTab === 'pnj-notas'}
    <main class="content gm-content">
      <div class="eyebrow">HERRAMIENTAS DEL NARRADOR</div>
      <h1>Notas del narrador</h1>
      <p class="notes-intro">Notas privadas del narrador. Cada nota se guarda con su fecha y hora, y las más recientes aparecen primero.</p>
      <section class="card gm-npc-notes">
        <label for="gm-npc-note-draft">Nueva nota</label>
        <textarea id="gm-npc-note-draft" rows="5" bind:value={gmNpcNoteDraft} placeholder="Anota aquí ideas, detalles o información de la partida..."></textarea>
        <div class="gm-notes-actions"><button type="button" on:click={saveGmNpcNote} disabled={!gmNpcNoteDraft.trim()}>Guardar nota</button></div>
      </section>
      <section class="gm-saved-notes" aria-label="Notas guardadas">
        <h2>Notas guardadas <span>{gmNpcNotes.length}</span></h2>
        {#if gmNpcNotes.length === 0}
          <p class="muted">Todavía no has guardado ninguna nota.</p>
        {:else}
          {#each gmNpcNotes as note (note.id)}
            <article class="card gm-saved-note">
              <header><time datetime={new Date(note.savedAt).toISOString()}>{formatGmNpcNoteDate(note.savedAt)}</time><button type="button" class="secondary gm-note-delete" aria-label="Eliminar nota" on:click={() => deleteGmNpcNote(note.id)}>Eliminar</button></header>
              <p>{note.text}</p>
            </article>
          {/each}
        {/if}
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
  {:else if activeTab === 'registro'}
    <main class="content session-log-content">
      <div class="eyebrow">HISTORIAL DE PARTIDA</div><h1>Registro</h1>
      <p class="muted">Consulta las tiradas y los cambios de recursos registrados durante la sesión.</p>
      <div class="session-log-actions">
        <button class="primary-button" on:click={copySessionLog} disabled={!sessionLog.some(entry => $isGM || entry.playerId === $currentPlayerId)}>Copiar registro</button>
        <button class="secondary" on:click={clearSessionLog} disabled={!sessionLog.some(entry => $isGM || entry.playerId === $currentPlayerId)}>Limpiar registro</button>
        {#if sessionLogCopyStatus}<span class="muted" role="status">{sessionLogCopyStatus}</span>{/if}
      </div>
      {#if sessionLog.filter(entry => !$isGM ? entry.playerId === $currentPlayerId : true).length}
        <div class="session-log-list">
          {#each sessionLog.filter(entry => !$isGM ? entry.playerId === $currentPlayerId : true) as entry (entry.id)}
            <article class="session-log-entry log-{entry.type}">
              <div class="session-log-heading"><strong>{entry.title}</strong><time>{new Date(entry.timestamp).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</time></div>
              {#if $isGM}<small class="session-log-player">{entry.playerName}</small>{/if}
              <p>{entry.detail}</p>
              {#if entry.result}<span class="session-log-result">{entry.result}</span>{/if}
              {#if entry.dice?.length}<div class="history-dice">{#each entry.dice as die}<span class="die small-die">{die}</span>{/each}<span class="history-kept">Conservado: {entry.kept}</span></div>{/if}
            </article>
          {/each}
        </div>
      {:else}<section class="card"><p class="muted">Todavía no hay actividad registrada en esta sesión.</p></section>{/if}
    </main>
  {:else if activeTab === 'lore'}
        <main class="content lore-content">
          <div class="eyebrow">GAIA’S PRISON ONLINE</div>
          <h1>Lore</h1>
          <section class="card">
            <h2>El universo de SynMind Industries</h2>
            <p>Explora el universo, los proyectos y el trasfondo de Gaia’s Prison Online en el sitio oficial de SynMind Industries.</p>
            <a class="lore-link" href="https://heunithen.github.io/SynMind-Industries/" target="_blank" rel="noopener noreferrer">Visitar SynMind Industries</a>
          </section>
        </main>
      {:else if activeTab === 'reglamento'}
    <main class="content rules-content">
      <div class="eyebrow">SISTEMA DE JUEGO</div>
      <h1>Reglamento MIMPROV</h1>
      <p class="rules-intro">Reglas para crear personajes, resolver acciones y dirigir la partida. El Narrador aplica las reglas a partir de lo que sucede en la ficción.</p>

      <section class="intro" id="reglas">
        <div class="kicker">MIMPROV · Manual</div><h2>Reglas del juego</h2>
        <p>MIMPROV es un juego de rol narrativo y genérico. El grupo decide el mundo, el género y el tipo de historia. Los jugadores describen lo que hacen sus personajes; el Narrador presenta las situaciones, interpreta a los demás personajes y establece las consecuencias. Se tira cuando una acción es incierta y su resultado puede cambiar significativamente la situación.</p>
      </section>

      <section class="section" id="como-jugar">
        <div class="kicker">01 · La experiencia de juego</div><h2>Cómo se juega</h2>
        <p>Primero describe qué intenta hacer tu personaje y cómo lo hace. El Narrador determina si la acción es posible, qué está en juego y qué podría ocurrir si falla. Si el resultado es incierto y relevante, acuerden el Enfoque y los modificadores, establezcan el Riesgo cuando corresponda y realiza la tirada.</p>
        <p>Las reglas no sustituyen la ficción: una tirada no permite hacer algo que el personaje no podría intentar en esa situación. Tampoco es necesario tirar cuando el resultado es evidente o cuando fallar no tendría consecuencias interesantes.</p>
      </section>

      <section class="section" id="empezar">
        <div class="kicker">02 · Primeros pasos</div><h2>Creación de personajes</h2>
        <p>Un personaje se define por su Arquetipo, Concepto, Enfoques, Rasgos, equipo y Voluntad.</p>
        <ol class="steps">
          <li><div><b>Elige un Arquetipo.</b><br>En MIMPROV, el Arquetipo determina tu Enfoque principal, entrega dos Rasgos fijos y concede una capacidad especial.</div></li>
          {#if gameMode === 'gpo'}
            <li><div><b>Elige una Clase.</b><br>Escoge una de las dos Clases asociadas a tu Arquetipo. Obtienes +1d6 cuando realizas una acción característica de esa Clase.</div></li>
          {:else}
            <li><div><b>Define tu Concepto.</b><br>Resume en una frase quién es tu personaje, qué lo caracteriza y qué lo mueve. El Concepto completa la identidad que propone el Arquetipo.</div></li>
          {/if}
          <li><div><b>Distribuye tus Enfoques.</b><br>Tu Arquetipo aporta 2 puntos a un Enfoque. Distribuye otros 2 puntos entre los tres Enfoques restantes, con un máximo de 1 punto adicional en cada uno. La distribución final es 2, 1, 1 y 0.</div></li>
          {#if gameMode !== 'gpo'}
            <li><div><b>Completa tus Rasgos.</b><br>Conserva los dos Rasgos fijos del Arquetipo y elige un tercer Rasgo.</div></li>
            <li><div><b>Recibe tu equipo.</b><br>Cada uno de tus tres Rasgos entrega un objeto principal. Además, el Concepto ofrece cinco objetos sugeridos: elige tres. No puedes escoger como objeto del Concepto uno que ya recibiste como objeto principal de un Rasgo.</div></li>
          {/if}
          <li><div><b>Anota tus recursos.</b><br>Comienzas con 4 puntos de Voluntad. Tu máximo es 4.</div></li>
        </ol>
        <div class="callout">Cuando intentes algo incierto y con consecuencias relevantes, describe tu acción y acuerda con el Narrador cómo resolverla.</div>
      </section>

      <section class="section" id="personaje">
        <div class="kicker">03 · Tu protagonista</div><h2>Arquetipos</h2>
        <p>El Arquetipo representa una orientación general del personaje. No es una profesión ni limita lo que puedes intentar.</p>
        {#if gameMode === 'gpo'}
          <div class="grid2">
            <article class="card"><h3>Valiente</h3><p>Disfruta afrontar desafíos directos, asumir riesgos y actuar cuando la situación exige decisión.</p><p><b>Clases:</b> Guardián · Duelista</p><p><b>Enfoque:</b> Tenacidad 2.</p></article>
            <article class="card"><h3>Místico</h3><p>Se orienta a la percepción, la intuición y lo que escapa a una explicación ordinaria.</p><p><b>Clases:</b> Asesino · Señor de las Bestias</p><p><b>Enfoque:</b> Instinto 2.</p></article>
            <article class="card"><h3>Académico</h3><p>Disfruta estudiar el mundo, comprender sus sistemas y conectar información.</p><p><b>Clases:</b> Alquimista · Conjurador</p><p><b>Enfoque:</b> Ingenio 2.</p></article>
            <article class="card"><h3>Líder</h3><p>Prefiere la cooperación, la coordinación y mantener unido al grupo.</p><p><b>Clases:</b> Clérigo · Bardo</p><p><b>Enfoque:</b> Disciplina 2.</p></article>
          </div>
          <p>La Clase añade +1d6 cuando realizas una acción característica de ella. No limita las acciones que puedes intentar.</p>
        {:else}
          <div class="grid2">
            <article class="card"><h3>Valiente</h3><p>Se enfrenta a los peligros sin retroceder. Actúa con decisión, soporta la presión y se arriesga para proteger aquello que considera importante.</p><p><b>Rasgos fijos:</b> Peleador, Superviviente.</p><p><b>Enfoque principal:</b> Tenacidad 2.</p><p><b>Capacidad · Inspirar:</b> Una vez por sesión, inspira a alguien con tus palabras o acciones y elimina un Estado tuyo o de un compañero.</p></article>
            <article class="card"><h3>Místico</h3><p>Tiene una intuición especialmente aguda. Percibe señales de peligro, amenazas que otros pasan por alto y fenómenos sobrenaturales.</p><p><b>Rasgos fijos:</b> Magia, Observador.</p><p><b>Enfoque principal:</b> Instinto 2.</p><p><b>Capacidad · Sexto sentido:</b> Una vez por sesión, percibe una señal de peligro cercano, una amenaza oculta o una presencia o fenómeno sobrenatural. El Narrador entrega una señal relevante, sin revelar necesariamente qué es ni cómo evitarlo.</p></article>
            <article class="card"><h3>Académico</h3><p>Busca comprender el mundo mediante el estudio, la observación y el análisis. Reúne información, examina pruebas y conecta indicios.</p><p><b>Rasgos fijos:</b> Investigador, Conocedor de…</p><p><b>Enfoque principal:</b> Ingenio 2.</p><p><b>Capacidad · Una pista:</b> Una vez por sesión, recibe del Narrador una pista relevante que su personaje habría podido descubrir, sin necesidad de investigar.</p></article>
            <article class="card"><h3>Líder</h3><p>Organiza, coordina y mantiene unido al grupo. Su presencia permite que los demás sigan adelante bajo presión.</p><p><b>Rasgos fijos:</b> Persuasivo, Liderazgo.</p><p><b>Enfoque principal:</b> Disciplina 2.</p><p><b>Capacidad · Liderazgo:</b> Ignora Abrumado mientras haya en la escena otro personaje distinto de ti que conserve al menos 1 punto de Voluntad.</p></article>
          </div>
        {/if}
      </section>

      <section class="section" id="enfoques">
        <div class="kicker">04 · Cómo afrontas los desafíos</div><h2>Enfoques</h2>
        <p>Los Enfoques describen cómo aborda el personaje una situación, no qué conocimientos posee. Elige el que mejor represente la manera en que intentas resolver la acción; el jugador y el Narrador acuerdan cuál corresponde.</p>
        <div class="grid2">
          <article class="card"><h3>Tenacidad</h3><p>Resistir, soportar presión y mantener la determinación ante el dolor, el cansancio o la adversidad.</p></article>
          <article class="card"><h3>Disciplina</h3><p>Controlar emociones e impulsos, mantener la concentración y actuar con precisión y autocontrol.</p></article>
          <article class="card"><h3>Instinto</h3><p>Reaccionar de inmediato, guiarse por los reflejos y aprovechar oportunidades antes de que desaparezcan.</p></article>
          <article class="card"><h3>Ingenio</h3><p>Razonar, investigar, relacionar indicios, improvisar estrategias y encontrar soluciones.</p></article>
        </div>
        <div class="callout gold">Cada punto del Enfoque utilizado aporta 1d6. Puedes utilizar cualquier Enfoque, incluso si tienes 0 puntos en él.</div>
      </section>

      <section class="section" id="rasgos">
        <div class="kicker">05 · Lo que sabes hacer</div><h2>Rasgos</h2>
        <p>Los Rasgos representan experiencia, entrenamiento o conocimientos especiales. Si uno resulta directamente relevante para la acción, aporta +1d6. Solo puedes aplicar un Rasgo por tirada.</p>
        <p>Los Rasgos no garantizan el éxito ni permiten ignorar las limitaciones de la ficción. Algunos requieren herramientas, armas, conocimientos específicos o condiciones apropiadas para poder utilizarse.</p>
        <div class="grid2">
          <article class="card"><h3>Atlético</h3><p>Aprovechar tu condición física, fuerza, coordinación y resistencia para correr, saltar, trepar, nadar o superar obstáculos corporales.</p></article>
          <article class="card"><h3>Conocedor de…</h3><p>Aplicar conocimientos y experiencia en un campo específico que defines al escoger el Rasgo.</p></article>
          <article class="card"><h3>Espadachín</h3><p>Manejar espadas con técnica y experiencia. Requiere disponer de un arma apropiada.</p></article>
          <article class="card"><h3>Investigador</h3><p>Seguir pistas, interrogar testigos, comparar declaraciones, relacionar indicios y reconstruir hechos.</p></article>
          <article class="card"><h3>Furtivo</h3><p>Ocultarte, desplazarte en silencio, infiltrarte y evitar llamar la atención.</p></article>
          <article class="card"><h3>Intimidante</h3><p>Imponer temor o presión mediante tu presencia, reputación, actitud o palabras.</p></article>
          <article class="card"><h3>Liderazgo</h3><p>Dirigir, coordinar, distribuir tareas y mantener unido a un grupo.</p></article>
          <article class="card"><h3>Maestro Chasquilla</h3><p>Reparar, adaptar, construir e improvisar soluciones prácticas. Requiere herramientas apropiadas para el trabajo.</p></article>
          <article class="card"><h3>Magia</h3><p>Comprender y manipular fuerzas sobrenaturales cuando la ficción lo permite. El alcance de cada efecto se acuerda con el Narrador.</p></article>
          <article class="card"><h3>Observador</h3><p>Detectar detalles, movimientos, sonidos y señales que otros pasan por alto. Interpretar pistas corresponde a Investigador.</p></article>
          <article class="card"><h3>Peleador</h3><p>Enfrentarte a otros cuerpo a cuerpo, golpear, forcejear, derribar y defenderte sin depender de armas.</p></article>
          <article class="card"><h3>Persuasivo</h3><p>Convencer, negociar, generar confianza y conseguir la cooperación de otras personas.</p></article>
          <article class="card"><h3>Sanador</h3><p>Reconocer síntomas, atender heridas, estabilizar personas y aplicar cuidados dentro de tus conocimientos.</p></article>
          <article class="card"><h3>Superviviente</h3><p>Encontrar refugio, conseguir agua y alimento, orientarte y reconocer peligros en entornos hostiles.</p></article>
          <article class="card"><h3>Tirador</h3><p>Apuntar y acertar con armas de proyectiles. Requiere un arma adecuada y munición compatible.</p></article>
          <article class="card"><h3>Personalizado</h3><p>Define junto al Narrador una especialidad concreta y las situaciones en que puede aportar su dado.</p></article>
        </div>
      </section>

      <section class="section" id="equipo">
        <div class="kicker">06 · Herramientas y recursos</div><h2>Equipo</h2>
        <p>El equipo representa los objetos que el personaje lleva consigo. Cada uno de tus tres Rasgos entrega un objeto principal. Además, el Concepto presenta cinco objetos sugeridos, de los que eliges tres. Evita repetir entre estos tres objetos los objetos principales que ya entregan tus Rasgos.</p>
        <p>Un objeto puede aportar +1d6 cuando es directamente pertinente, está disponible y la situación permite utilizarlo. Solo puedes aplicar un objeto por tirada. No se suman varios objetos para obtener más dados.</p>
        <p>El Narrador determina si un objeto está a mano, si es apropiado para la tarea o si se ha perdido, roto, agotado o quedado fuera de alcance. Tener un objeto no sustituye los conocimientos o capacidades que exige una acción.</p>
      </section>

      <section class="section" id="tiradas">
        <div class="kicker">07 · Resolver acciones</div><h2>Tiradas</h2>
        <p>Realiza una tirada cuando el resultado de una acción sea incierto y pueda tener consecuencias relevantes. Describe lo que intentas, acuerda un Enfoque y determina qué Rasgo, objeto, ayuda o Estado se aplica.</p>
        <h3>Construir la reserva</h3>
        <div class="grid2">
          <article class="card"><h3>Enfoque</h3><p>1d6 por cada punto del Enfoque utilizado.</p></article>
          <article class="card"><h3>Rasgo</h3><p>+1d6 si un Rasgo es directamente pertinente. Solo uno por tirada.</p></article>
          <article class="card"><h3>Objeto</h3><p>+1d6 por un objeto pertinente y disponible. Solo uno por tirada.</p></article>
          <article class="card"><h3>Ayuda y Estados</h3><p>La ayuda pertinente puede aportar +1d6. Cada Estado aplicable resta 1d6 cuando utilizas el Enfoque que penaliza.</p></article>
        </div>
        <div class="formula">Dados de Enfoque + modificadores aplicables</div>
        <p>Lanza la reserva y conserva el resultado más alto. Si la reserva final queda en cero o menos, lanza 2d6 y conserva el resultado menor, en lugar de realizar una tirada normal. Esta regla también se aplica cuando una penalización de Estado reduce la reserva a cero o menos. Si estás Abrumado, siempre lanzas 2d6 y conservas el menor, independientemente de tu reserva y de los modificadores.</p>
        <h3>Interpretar el resultado</h3>
        <div class="grid2">
          <article class="card"><h3>1–3 · Fracaso</h3><p>No consigues lo que intentabas. Si la tirada tenía Riesgo, pierdes Voluntad según ese nivel. El Narrador describe cómo empeora o cambia la situación.</p></article>
          <article class="card"><h3>4–5 · Éxito con consecuencia</h3><p>Consigues lo que buscabas, pero aparece una complicación, un costo o un Estado cuando la ficción lo justifique.</p></article>
          <article class="card"><h3>6 · Éxito</h3><p>Consigues lo que intentabas sin una consecuencia adicional obligatoria.</p></article>
        </div>
        <p>El resultado que cuenta para la acción es el dado más alto. Los resultados de varios dados no se suman. Un 4 o 5 sigue siendo un éxito: la consecuencia no anula lo conseguido. Un Estado tampoco se aplica automáticamente; debe tener sentido en la ficción.</p>
      </section>

      <section class="section" id="relanzamientos">
        <div class="kicker">08 · Volver a intentarlo</div><h2>Relanzamientos</h2>
        <p>Después de una tirada puedes relanzar la reserva una vez. El relanzamiento no consume un recurso. Debes aceptar el nuevo resultado, aunque sea peor que el anterior.</p>
        <div class="trait"><h3>El Riesgo del relanzamiento</h3><p>Relanzar ya implica asumir un riesgo. Si la tirada original tenía Riesgo 0 o no tenía un Riesgo establecido, el relanzamiento pasa a tener Riesgo 1. Si el Riesgo original era superior a 1, conserva ese valor. El Riesgo nunca aumenta progresivamente por relanzar.</p><p>Si el nuevo resultado es un fracaso, pierdes Voluntad según el Riesgo aplicable. No se acumula una penalización adicional por haber fallado la tirada anterior.</p></div>
      </section>

      <section class="section" id="riesgos">
        <div class="kicker">09 · El coste de fracasar</div><h2>Riesgos</h2>
        <p>El Riesgo mide cuánta Voluntad se pierde al fracasar; no representa la dificultad de la acción. El Narrador lo establece antes de la tirada, de acuerdo con la gravedad de las consecuencias posibles. Una acción puede ser difícil sin poner en juego Voluntad, o sencilla y aun así tener un Riesgo importante.</p>
        <div class="tablewrap"><table><thead><tr><th>Nivel</th><th>Pérdida al fracasar</th></tr></thead><tbody><tr><td>Riesgo 1 · Bajo</td><td>1 punto de Voluntad</td></tr><tr><td>Riesgo 2 · Medio</td><td>2 puntos de Voluntad</td></tr><tr><td>Riesgo 3 · Alto</td><td>3 puntos de Voluntad</td></tr></tbody></table></div>
        <p>Procura que cada partida ofrezca al grupo al menos una situación de Riesgo 1, una de Riesgo 2 y una de Riesgo 3. Son oportunidades para el grupo, no una obligación de que cada personaje supere individualmente tres tiradas.</p>
      </section>

      <section class="section" id="conflictos">
        <div class="kicker">10 · Oposición sostenida</div><h2>Conflictos</h2>
        <p>Un Conflicto representa una oposición peligrosa o sostenida que necesita varias acciones relacionadas para resolverse: una pelea, persecución, infiltración, discusión decisiva u otro desafío similar.</p>
        <p>Un Conflicto dura como máximo <b>dos rondas</b>. Al comenzar, el Narrador establece un Riesgo inicial de 1, 2 o 3 para todo el Conflicto. Cada participante dispone de una acción por ronda y todas las tiradas de una misma ronda utilizan el Riesgo vigente.</p>
        <h3>Reloj de conflicto</h3>
        <p>El reloj representa el progreso colectivo necesario para superar la oposición. Tiene <b>dos segmentos por cada personaje que participa</b> y su tamaño queda fijado al comenzar el Conflicto. No cambia si un personaje pierde toda su Voluntad durante el enfrentamiento.</p>
        <p><b>Avance del reloj:</b> un fracaso (1–3) elimina 0 segmentos; un éxito con consecuencia (4–5) elimina 1; un éxito limpio (6) elimina 2; un crítico (dos o más resultados de 6) elimina 3 segmentos.</p>
        <p>Cuando se eliminan todos los segmentos, los personajes obtienen una <b>victoria limpia</b> y el Conflicto termina inmediatamente.</p>
        <h3>Riesgo y rondas</h3>
        <p>El Riesgo determina la pérdida de Voluntad al fracasar: Riesgo 1 causa 1 punto, Riesgo 2 causa 2 y Riesgo 3 causa 3. Si el Conflicto no termina durante la primera ronda, al comenzar la segunda el Riesgo aumenta en 1, hasta un máximo de 3. Un Conflicto que comienza en Riesgo 2 pasa a Riesgo 3; uno que comienza en Riesgo 3 permanece en Riesgo 3. El Riesgo no aumenta después de la segunda ronda.</p>
        <h3>Ayudar</h3>
        <p>Un personaje puede ayudar a otro cuando tiene sentido dentro de la ficción y puede colaborar con la acción. La ayuda aporta +1d6 a la tirada del personaje asistido y consume la acción de quien ayuda durante esa ronda. Solo una persona puede ayudar en cada tirada.</p>
        <h3>Desenlace del Conflicto</h3>
        <ul>
          <li><b>Victoria limpia:</b> se eliminan todos los segmentos del reloj. El Conflicto termina inmediatamente.</li>
          <li><b>Éxito con consecuencia:</b> termina la segunda ronda, aún quedan segmentos y al menos un personaje conserva 1 o más puntos de Voluntad. El grupo supera la oposición, pero el Narrador establece una consecuencia importante acorde con la situación.</li>
          <li><b>Derrota:</b> todos los personajes participantes llegan a 0 de Voluntad antes de resolver el Conflicto. La amenaza se impone y se aplican las consecuencias de una derrota.</li>
        </ul>
        <p>Un crítico sigue recuperando 1 punto de Voluntad para el personaje que lo obtiene, sin superar el máximo de 4. En acciones mágicas, los éxitos adicionales pueden ampliar el alcance o efecto del conjuro, según lo acordado con el Narrador.</p>
        <p>Las consecuencias de una derrota se establecen de acuerdo con la ficción y los acuerdos de la mesa; no implican necesariamente morir o perder permanentemente un dado de Enfoque.</p>
        <p>Las tiradas simples de Riesgo que no forman parte de un Conflicto siguen resolviéndose con las reglas habituales y no utilizan reloj ni rondas.</p>
      </section>

      <section class="section" id="voluntad">
        <div class="kicker">11 · Soportar la presión</div><h2>Voluntad</h2>
        <p>La Voluntad representa cuánto puede soportar un personaje antes de quebrarse ante la presión. Comienzas con 4 puntos. Tu máximo es siempre 4 y tu mínimo es 0.</p>
        <p>La Voluntad se pierde cuando una regla lo indica, principalmente al fracasar en una tirada con Riesgo. También puede recuperarse cuando una capacidad, un efecto o una regla lo permita. No se modifica automáticamente por realizar tiradas.</p>
        <h3>Voluntad en 0: Abrumado</h3>
        <p>Al llegar a 0 de Voluntad quedas Abrumado. No es un Estado que se asigne manualmente ni significa que pierdas la capacidad de actuar.</p>
        <p>Mientras estés Abrumado, tiras 2d6 y conservas el resultado menor, independientemente de los dados que aportarían tu Enfoque y modificadores. Esta misma tirada de 2d6 conservando el menor se utiliza cuando la reserva final de cualquier personaje queda en cero o menos, aunque no esté Abrumado. La condición Abrumado desaparece cuando recuperas al menos 1 punto de Voluntad.</p>
        <p>La capacidad del Arquetipo Líder permite ignorar Abrumado mientras haya en la escena otro personaje distinto de él que conserve Voluntad.</p>
      </section>

      <section class="section" id="estados">
        <div class="kicker">12 · Condiciones temporales</div><h2>Estados</h2>
        <p>Los Estados representan condiciones físicas o mentales que dificultan una parte de las acciones del personaje. Cada Estado penaliza un único Enfoque: cuando utilizas ese Enfoque, resta 1d6 de tu reserva.</p>
        <div class="grid2">
          <article class="card"><h3>Mermado</h3><p>Una lesión o limitación física entorpece tus movimientos y reacciones.</p><p><b>Penaliza:</b> Instinto.</p></article>
          <article class="card"><h3>Debilitado</h3><p>Una enfermedad, intoxicación o debilidad física reduce tu capacidad de esfuerzo.</p><p><b>Penaliza:</b> Tenacidad.</p></article>
          <article class="card"><h3>Ansioso</h3><p>El miedo, el terror o la intimidación dificultan mantener la calma y el control.</p><p><b>Penaliza:</b> Disciplina.</p></article>
          <article class="card"><h3>Confundido</h3><p>La percepción o el pensamiento están alterados por desorientación, desconcierto u otra causa.</p><p><b>Penaliza:</b> Ingenio.</p></article>
        </div>
        <p>Los Estados no se acumulan: no puedes recibir dos veces el mismo Estado. Sí puedes tener varios Estados diferentes, cada uno penalizando su propio Enfoque.</p>
        <p>El Narrador puede asignar un Estado cuando la ficción lo justifique, por ejemplo, como consecuencia de una acción o de una situación peligrosa. No se aplica automáticamente por obtener un resultado determinado.</p>
        <p>Un Estado desaparece cuando se atiende su causa o se supera la situación que lo provocó. Abrumado no forma parte de esta lista: es una condición automática vinculada a tener 0 Voluntad y desaparece al recuperar al menos 1 punto.</p>
      </section>
    </main>
  {/if}
</div>

<style lang="scss">
  :global(body) { background:#202124; color:#eee; min-width:320px; }
  :global(button), :global(input), :global(textarea), :global(select) { font:inherit; }
  .app-shell { height:100vh; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior-y:contain; -webkit-overflow-scrolling:touch; background:#202124; color:#eee; }
  .main-tabs { display:flex; flex-wrap:wrap; gap:2px; background:#141516; padding:0 1rem; position:sticky; top:0; z-index:5; }
  .main-tabs button { border:0; border-bottom:3px solid transparent; background:transparent; color:#aaa; padding:1rem 1.2rem; cursor:pointer; }
  .main-tabs button.active { color:#f2c879; border-bottom-color:#d5a64b; }
  .content { width:min(900px,92%); margin:0 auto; padding:2rem 0 4rem; }
  .archetype-editor-card { display:grid; gap:.8rem; margin:1rem 0; }
  .archetype-editor-card h2,.archetype-editor-new-trait h3 { margin:.1rem 0; color:#f2d9a4; }
  .archetype-editor-card label { display:grid; gap:.35rem; margin:.25rem 0; color:#d8b66f; font-weight:650; }
  .archetype-editor-card input,.archetype-editor-card textarea,.archetype-editor-card select { box-sizing:border-box; width:100%; padding:.7rem .75rem; border:1px solid #55595e; border-radius:6px; background:#1d1f21; color:#eee; font:inherit; }
  .archetype-editor-two { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.8rem; }
  .archetype-editor-new-trait { display:grid; gap:.65rem; margin-top:.8rem; padding-top:1rem; border-top:1px solid #414448; }
  .archetype-editor-save { display:flex; align-items:center; flex-wrap:wrap; gap:1rem; }
  @media(max-width:600px) { .archetype-editor-two { grid-template-columns:1fr; } }
  .player-personal-notes {
    display:block; width:100%; min-height:22rem; box-sizing:border-box; resize:vertical;
    padding:.85rem; border:1px solid rgba(213,166,75,.45); border-radius:.4rem;
    background:rgba(0,0,0,.22); color:#eee; font:inherit; line-height:1.5;
  }
  .player-personal-notes:focus { outline:1px solid #d5a64b; }
  .notes-intro { margin:.3rem 0 1.2rem; line-height:1.7; }
  .player-notes { min-height:24rem; line-height:1.65; resize:vertical; }
  .rules-content .rules-intro { margin:.2rem 0 1.2rem; }

  .rules-content .intro { padding:0 0 1.2rem; margin:0 0 1.5rem; border-bottom:1px solid #55595e; }
  .rules-content .intro h2 { font-size:1.45rem; margin:.45rem 0 .8rem; }
  .rules-content .intro p, .rules-content .section p { line-height:1.7; }
  .rules-content .kicker { color:#c19a54; font-size:.72rem; font-weight:750; letter-spacing:.13em; text-transform:uppercase; }
  .rules-content .section { padding:0 0 1.5rem; margin:0 0 1.6rem; border-bottom:1px solid #44474b; }
  .rules-content .section h2 { font-size:1.45rem; margin:.45rem 0 1rem; }
  .rules-content .section h3 { margin:1.2rem 0 .55rem; color:#e8c47f; }
  .rules-content .grid2, .rules-content .grid3 { display:grid; gap:.75rem; margin:1rem 0; }
  .rules-content .grid2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .rules-content .grid3 { grid-template-columns:repeat(3,minmax(0,1fr)); }
  .rules-content .card { padding:1rem 1.1rem; margin:.55rem 0; background:#292b2e; border:1px solid #44474b; border-radius:8px; }
  .rules-content .card h3 { margin:0 0 .5rem; color:#f2c879; font-size:1rem; }
  .rules-content .card p { margin:.4rem 0; }
  .rules-content .callout { margin:1rem 0; padding:.9rem 1rem; border-left:3px solid #d5a64b; border-radius:0 6px 6px 0; background:#302a20; color:#e8dfcf; line-height:1.65; }
  .rules-content .callout.gold { border-left-color:#d5a64b; }
  .rules-content .formula { margin:1rem 0; padding:.9rem 1rem; border:1px solid #806638; border-radius:6px; background:#202225; color:#f2c879; text-align:center; font-weight:750; }
  .rules-content .steps { list-style:none; padding:0; counter-reset:rule-step; }
  .rules-content .steps li { display:flex; gap:.8rem; margin:.8rem 0; counter-increment:rule-step; }
  .rules-content .steps li:before { content:counter(rule-step); flex:0 0 1.7rem; height:1.7rem; display:grid; place-items:center; border-radius:50%; background:#514126; color:#f2c879; font-weight:750; }
  .rules-content .trait { margin:.75rem 0; padding:1rem 1.1rem; border:1px solid #44474b; border-radius:8px; background:#292b2e; }
  .rules-content .trait h3 { margin:0 0 .4rem; color:#f2c879; }
  .rules-content .trait p { margin:.35rem 0; }
  .rules-content .equipment { color:#e8c47f!important; font-size:.85rem; }
  .rules-content .tag { display:inline-block; padding:.15rem .4rem; border:1px solid #806638; border-radius:4px; color:#e8c47f; font-size:.65rem; letter-spacing:.06em; text-transform:uppercase; }
  .rules-content .tablewrap { overflow-x:auto; margin:1rem 0; }
  .rules-content table { width:100%; border-collapse:collapse; font-size:.9rem; }
  .rules-content th, .rules-content td { padding:.7rem .8rem; border-bottom:1px solid #44474b; text-align:left; }
  .rules-content th { color:#e8c47f; font-size:.75rem; letter-spacing:.08em; text-transform:uppercase; }
  .rules-content td { color:#ddd; }
  @media(max-width:600px) { .rules-content .grid2, .rules-content .grid3 { grid-template-columns:1fr; } .rules-content .section h2 { font-size:1.25rem; } }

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
  .character-portrait-wrap { flex:0 1 512px; max-width:512px; }
  .character-portrait { display:block; width:512px; max-width:100%; height:auto; aspect-ratio:1; object-fit:cover; border-radius:9px; border:1px solid #806638; background:#202225; }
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
  .export-actions { display:flex; flex-wrap:wrap; gap:.5rem; }
  .import-button { display:inline-flex; align-items:center; margin:0; padding:.65rem 1rem; border:1px solid #55595e; border-radius:5px; background:#373a3e; color:#eee; cursor:pointer; font-weight:650; }
  .import-button input { display:none; }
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
  .gm-conflict-card { margin:0; display:grid; gap:1.1rem; }
  .gm-control-block { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:1.2rem; align-items:center; padding-bottom:1rem; border-bottom:1px solid #414448; }
  .gm-control-block:last-of-type { padding-bottom:0; border-bottom:0; }
  .gm-control-copy { min-width:0; }
  .gm-control-copy h3 { margin:0 0 .35rem; }
  .gm-control-copy p { margin:0; color:#b8bbc0; line-height:1.5; }
  .gm-conflict-top { display:grid; grid-template-columns:minmax(0,1fr) minmax(240px,1fr); gap:1.5rem; align-items:center; }
    .gm-conflict-card > p { margin:.8rem 0 .25rem; }
  .gm-conflict-status { margin-bottom:0 !important; }
  .gm-conflict-actions { display:flex; align-items:center; gap:.85rem; flex-wrap:wrap; margin-top:1rem; }
  .conflict-toggle-button { border:1px solid #b58d4c; border-radius:6px; background:#b58d4c; color:#171717; padding:.65rem 1rem; font-weight:750; cursor:pointer; transition:background .2s ease,border-color .2s ease; }
  .conflict-toggle-button.conflict-running { background:#a52b32; border-color:#e0525b; color:#fff; }
  .conflict-roll-progress { color:#f2c879; font-weight:700; margin-left:.3rem; }
  .gm-characters-section { margin-top:1.4rem; }
  .gm-sheet-picker { display:flex; flex-wrap:wrap; gap:.55rem; margin:1rem 0 1.3rem; }
  .gm-sheet-picker button { display:grid; gap:.2rem; min-width:150px; text-align:left; padding:.7rem .9rem; border:1px solid #484b50; border-radius:7px; background:#222427; color:#eee; cursor:pointer; }
  .gm-sheet-picker button.active { border-color:#d8b66f; background:#3b3223; }
  .gm-sheet-picker button small { color:#aaa; }
  .gm-character-list { display:grid; gap:.55rem; width:min(100%, 440px); margin-left:auto; }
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
  .gm-resource-edit { align-items:center; }
  .gm-resource-edit label { flex:1; margin:0; color:#ccc; font-size:.85rem; }
  .gm-resource-edit input { width:4.5rem; margin:0; padding:.35rem .45rem; text-align:center; }
  .gm-resource-send { display:block; margin:.45rem 0 0 auto; padding:.3rem .55rem; min-width:2rem; font-size:.85rem; line-height:1; border-color:#668e70; background:#24452e; color:#d9ffe2; }
  .gm-resource-control > span b { color:#f1d49d; }
  .gm-resources-column > small { display:block; line-height:1.45; margin-top:.7rem; }
  .gm-character-column .state-grid { grid-template-columns:1fr; }
  .gm-player-footer { display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-top:1rem; padding-top:.8rem; border-top:1px solid #414448; }
  .gm-player-footer .conflict-character-toggle { margin:0; }
  .gm-conflict-participants { margin:.9rem 0; padding:.8rem; border:1px solid #414448; border-radius:7px; }
  .gm-conflict-participants h3 { margin:0 0 .55rem; font-size:.95rem; }
  .gm-conflict-participant-list { display:grid; gap:.25rem; }
  .gm-conflict-participant { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.45rem .15rem; cursor:pointer; }
  .gm-conflict-participant input { width:1.1rem; height:1.1rem; margin:0; accent-color:#c19a54; }
  .gm-player-footer .danger-button { margin-left:auto; }

  .important-protagonists-section, .important-others-section { margin:1.2rem 0 1.5rem; }
  .important-protagonists-section > h2, .important-others-section > h2 { margin:0 0 .8rem; color:#f2d9a4; }
  .important-protagonists-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.8rem; }
  .important-protagonist-card { display:flex; align-items:flex-start; gap:.8rem; min-width:0; padding:.85rem; border:1px solid #484b50; border-radius:9px; background:linear-gradient(145deg,#292b2e,#202225); }
  .important-protagonist-card img { flex:0 0 88px; width:88px; height:88px; object-fit:cover; border:1px solid #806638; border-radius:7px; }
  .important-protagonist-copy { min-width:0; }
  .important-protagonist-copy h3 { margin:0 0 .4rem; color:#f2d9a4; overflow-wrap:anywhere; }
  .important-protagonist-copy p { margin:.25rem 0; color:#ddd; line-height:1.5; }
  .important-protagonist-copy .important-protagonist-appearance { color:#aaa; font-size:.85rem; }
  @media(max-width:600px) { .important-protagonists-grid { grid-template-columns:1fr; } }
  .gm-npc-list { display:grid; gap:.7rem; }
  .gm-npc-card { padding:1rem; border:1px solid #484b50; border-radius:9px; background:linear-gradient(145deg,#292b2e,#202225); box-shadow:0 3px 10px #0003; }
  .gm-npc-heading { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
  .gm-npc-title small { color:#c19a54; letter-spacing:.08em; text-transform:uppercase; font-size:.7rem; font-weight:700; }
  .gm-npc-actions { display:flex; align-items:center; gap:.4rem; flex-wrap:wrap; }
  .gm-npc-field { min-width:0; }
  .gm-npc-field-heading { display:flex; align-items:center; justify-content:space-between; gap:.6rem; margin-bottom:.35rem; }
  .gm-npc-field-heading label { margin:0; color:#d8b66f; font-weight:700; }
  .gm-npc-field input, .gm-npc-field textarea { width:100%; box-sizing:border-box; margin:0; background:#1d1f21; color:#eee; border:1px solid #55595e; border-radius:6px; padding:.65rem .75rem; line-height:1.5; }
  .gm-npc-field textarea { resize:vertical; min-height:5rem; }
  .gm-npc-field-reroll { flex:none; padding:.4rem .6rem; font-size:.78rem; white-space:nowrap; }
  .gm-npc-share { min-height:2.6rem; white-space:nowrap; border-color:#668e70; color:#d8f0dc; }
  .gm-npc-share.shared { background:#24452e; border-color:#70b982; color:#d9ffe2; }
  .gm-npc-heading small { color:#c19a54; letter-spacing:.08em; text-transform:uppercase; font-size:.7rem; font-weight:700; }
  .gm-npc-heading h3 { margin:.2rem 0 .5rem; font-size:1.25rem; color:#f2d9a4; }
  .gm-npc-details { display:grid; grid-template-columns:1fr 1fr; gap:.75rem; margin-top:.7rem; }
  .gm-npc-details section { min-width:0; padding:.75rem; border:1px solid #414448; border-radius:7px; background:#1d1f21; }
  .gm-npc-details h4 { margin:0 0 .35rem; color:#d8b66f; font-size:.82rem; letter-spacing:.04em; text-transform:uppercase; }
  .gm-npc-details p { margin:0; line-height:1.55; color:#ddd; }
  .gm-npc-details .gm-npc-field { padding:.75rem; }
  @media(max-width:600px) { .gm-npc-heading { align-items:flex-start; flex-direction:column; } .gm-npc-actions { width:100%; } }
  @media(max-width:600px) { .gm-npc-details { grid-template-columns:1fr; } }
  .gm-npc-card p { margin:.45rem 0 0; line-height:1.6; }
  .gm-npc-card p strong { color:#e8c47f; }
  .gm-npc-reroll { width:2.6rem; height:2.6rem; padding:0; font-size:1.2rem; }
  .gm-npc-token-button { width:100%; margin-top:.7rem; border:1px solid #c19a54; color:#e8c47f; background:#302a20; }
  .gm-npc-token-button:disabled { opacity:.55; cursor:wait; }
  .gm-npc-notes h3 { margin:0 0 .6rem; }
  .gm-npc-notes textarea { width:100%; min-height:5.5rem; resize:vertical; box-sizing:border-box; }
  .gm-notes-actions { display:flex; justify-content:flex-end; margin-top:.65rem; }
  .gm-notes-actions button:disabled { opacity:.45; cursor:not-allowed; }
  .gm-saved-notes { display:grid; gap:.7rem; margin-top:1.2rem; }
  .gm-saved-notes h2 { display:flex; align-items:center; gap:.55rem; margin:0 0 .2rem; font-size:1.1rem; }
  .gm-saved-notes h2 span { display:inline-flex; align-items:center; justify-content:center; min-width:1.5rem; height:1.5rem; padding:0 .25rem; border-radius:99px; background:#35302a; color:#e8c47f; font-size:.78rem; }
  .gm-saved-note { padding:.9rem 1rem; }
  .gm-saved-note header { display:flex; justify-content:space-between; align-items:center; gap:1rem; padding-bottom:.55rem; border-bottom:1px solid #414448; }
  .gm-saved-note time { color:#d8b66f; font-size:.82rem; }
  .gm-saved-note p { margin:.7rem 0 0; white-space:pre-wrap; overflow-wrap:anywhere; line-height:1.55; }
  .gm-note-delete { padding:.3rem .6rem; font-size:.78rem; }
  .character-tabs { display:flex; flex-wrap:wrap; gap:.4rem; margin:.8rem 0 1rem; border-bottom:1px solid #444; padding-bottom:.6rem; }
  .character-tabs button { background:#292929; color:#ddd; border:1px solid #555; border-radius:6px; padding:.55rem .8rem; cursor:pointer; }
  .character-tabs button.active { background:#6d542b; border-color:#d8b66f; color:#fff; }
  .gm-player { border-top:1px solid #444; padding:1rem 0; }
  .gm-player-head { display:flex; justify-content:space-between; align-items:center; gap:1rem; }
  .gm-player-actions { display:flex; align-items:center; flex-wrap:wrap; gap:.6rem; }
  .conflict-character-toggle { display:inline-flex; align-items:center; gap:.45rem; margin:0; padding:.5rem .7rem; border:1px solid #9b555d; border-radius:6px; background:#302124; color:#ffdede; cursor:pointer; }
  .conflict-character-toggle input { width:auto; margin:0; accent-color:#d64b55; }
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
  .danger-levels { display:flex; flex-wrap:wrap; gap:.5rem; }
  .participant-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.4rem; margin:.7rem 0; }
  .participant-list .check-row { margin:0; }
  .danger-levels button.active { background:#6d542b; border-color:#d8b66f; color:#fff; }
  .control-subcard { margin:1rem 0 0; padding:1rem; background:#222427; }
  .control-subcard h3 { margin:0 0 .5rem; }
  .control-subcard h4 { margin:.8rem 0 .4rem; color:#d8b66f; }
  .gm-adjust-row { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
  .gm-adjust-row .stepper { gap:.45rem; }
  .gm-adjust-row .stepper button { width:1.75rem; height:1.75rem; font-size:1rem; }
  .effort-adjust-row { justify-content:flex-start; }
  @media(max-width:600px) {
    .sheet-grid, .state-grid { grid-template-columns:1fr; }
    .sheet-header { display:block; } .sheet-title-group { align-items:flex-start; } .character-portrait-wrap { flex-basis:min(512px, 100%); width:100%; } .character-portrait { width:100%; max-width:512px; height:auto; aspect-ratio:1; }
    .sheet-header-actions { margin-top:.7rem; }
    .sheet-header button { margin-top:0; }
    .trait-picker { grid-template-columns:1fr; }
    .trait-picker button { grid-column:1; grid-row:auto; }
  }
  .system-roll-toast { position: fixed; z-index: 10000; top: 1.2rem; left: 50%; transform: translateX(-50%); padding: .9rem 1.6rem; border: 2px solid currentColor; border-radius: 8px; font-size: clamp(1.1rem, 3vw, 1.65rem); font-weight: 900; letter-spacing: .04em; text-align: center; box-shadow: 0 8px 28px #0009; animation: roll-toast-in .2s ease-out; pointer-events: none; }
  .system-roll-toast.success { color: #fff; background: #218b45; border-color: #55c878; }
  .system-roll-toast.consequence { color: #171717; background: #f2c533; border-color: #d5a900; }
  .system-roll-toast.failure { color: #171717; background: #d93636; border-color: #ff6666; }
  @keyframes roll-toast-in { from { opacity: 0; transform: translate(-50%, -12px); } to { opacity: 1; transform: translate(-50%, 0); } }


  .session-log-list { display:grid; gap:.6rem; }
  .session-log-entry { padding:.8rem 1rem; border:1px solid #555; border-left:4px solid #888; border-radius:8px; background:#222427; }
  .session-log-heading { display:flex; justify-content:space-between; align-items:center; gap:.8rem; }
  .session-log-heading strong { color:#eee; }
  .session-log-heading time,.session-log-player { color:#aaa; font-size:.78rem; }
  .session-log-entry p { margin:.45rem 0; color:#ddd; line-height:1.45; }
  .session-log-result { display:inline-block; margin-top:.2rem; padding:.2rem .5rem; border-radius:4px; font-size:.78rem; font-weight:700; background:#34383d; color:#eee; }
  .session-log-actions { display:flex; align-items:center; gap:12px; margin:14px 0 18px; }
  .session-log-entry.log-roll { border-left-color:#6b9bd2; }
  .session-log-entry.log-effort-spent { border-left-color:#c49a45; }
  .session-log-entry.log-will-lost { border-left-color:#d65353; background:#302124; }
  .session-log-entry.log-will-recovered,.session-log-entry.log-will-gained { border-left-color:#5ab879; background:#202c24; }
.session-log-entry.log-gm-state,.session-log-entry.log-gm-conflict { border-left-color:#b58d4c; background:#302a20; }
  .session-log-entry.log-gm-resource { border-left-color:#4caaa3; background:#202f30; }
  .session-log-entry.log-roll .session-log-result { background:#24486c; }
  .session-log-entry.log-will-lost .session-log-result { background:#762b32; }
  .session-log-entry.log-will-recovered .session-log-result,.session-log-entry.log-will-gained .session-log-result { background:#245b36; }
  .saved-character-list { display:grid; gap:.8rem; margin-top:1rem; }
  .saved-character-card { display:flex; align-items:center; gap:1rem; padding:1rem; border:1px solid #4b4b4b; border-radius:9px; background:#222427; }
  .saved-character-card > img,.saved-character-placeholder { flex:0 0 64px; width:64px; height:64px; object-fit:cover; border-radius:7px; background:#34383d; }
  .saved-character-placeholder { display:grid; place-items:center; color:#aaa; font-size:1.8rem; }
  .saved-character-info { flex:1; min-width:0; }
  .saved-character-info h2 { margin:0 0 .25rem; }
  .saved-character-info p { margin:.2rem 0; color:#ccc; }
  .saved-character-info small { color:#999; }
  .saved-character-actions { display:flex; flex-wrap:wrap; gap:.5rem; }
  @media(max-width:600px) { .saved-character-card { align-items:flex-start; flex-wrap:wrap; } .saved-character-actions { width:100%; } }

  /* Nombres de categorías y elementos de la ficha en mayúsculas. */
  .sheet-grid > .card > h2,
  .approach-row strong,
  .trait-line strong,
  .selected-item strong,
  .selected-item > span,
  .inventory-line input,
  .inventory-line small,
  .equipment-group > h3,
  .equipment-group .check-row span {
    text-transform: uppercase;
  }
  .sheet-grid > .card > h2,
  .will-value {
    text-transform: uppercase;
  }

  .gm-state-reference-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.75rem; margin-top:.8rem; }
  .gm-state-reference-card { padding:1rem 1.1rem; background:#222427; border-left:4px solid #777; }
  .gm-state-reference-heading { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:.5rem; }
  .gm-state-reference-heading h3 { margin:0; color:#f0d39a; font-size:1.05rem; }
  .gm-state-reference-heading span { color:#ddd; font-size:.78rem; font-weight:700; padding:.2rem .5rem; border-radius:4px; background:#35383d; }
  .gm-state-reference-card p { color:#ccc; line-height:1.45; margin:.65rem 0 0; }
  .gm-state-reference-card .gm-state-rule { color:#f0d39a; font-size:.9rem; }
  .state-reference-mermado { border-left-color:#49b8ad; }
  .state-reference-debilitado { border-left-color:#d98a43; }
  .state-reference-ansioso { border-left-color:#a77bd2; }
  .state-reference-confundido { border-left-color:#629bd5; }
  .state-reference-abrumado { border-left-color:#d65353; background:#302124; }
  .gm-state-general-note { margin-top:.8rem; padding:1rem 1.1rem; border:1px solid #665338; border-radius:8px; background:#29251f; }
  .gm-state-general-note strong { color:#f0d39a; }
  .gm-state-general-note p { color:#ddd; line-height:1.5; margin:.45rem 0 0; }
  @media(max-width:600px) { .gm-state-reference-grid { grid-template-columns:1fr; } }
</style>
