// =============================================================================
// Configuración global de «Campaña de Helike (237–228 a. C.)»
// Todos los números, unidades, economía, moral, energía y campaña viven aquí.
// =============================================================================

export type FactionId = 'cartago' | 'ibero';

export type TerrainType =
  | 'llanura'
  | 'colina'
  | 'bosque'
  | 'rio'
  | 'vado'
  | 'poblado';

export type PhaseType = 'escaramuza' | 'posicion' | 'batalla';

export type UnitCategory =
  | 'infanteria_pesada'
  | 'infanteria_ligera'
  | 'lanceros'
  | 'distancia'
  | 'caballeria'
  | 'bestia'
  | 'carro'
  | 'general';

export type UnitFilterGroup = 'todas' | 'infanteria' | 'caballeria' | 'distancia' | 'bestias';

export const SHOP_FILTER_OPTIONS: { id: UnitFilterGroup; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'infanteria', label: 'Infantería' },
  { id: 'caballeria', label: 'Caballería' },
  { id: 'distancia', label: 'Distancia' },
  { id: 'bestias', label: 'Bestias y carros' },
];

export type UnitId =
  // Cartago
  | 'inf_libio'
  | 'inf_ibera'
  | 'honderos_bal'
  | 'lanceros_car'
  | 'cab_numida'
  | 'cab_pesada'
  | 'elefante'
  | 'amilcar'
  // Coalición íbera
  | 'falcata'
  | 'caetratos'
  | 'escutarios'
  | 'honderos_ib'
  | 'lanceros_ib'
  | 'cab_ibera'
  | 'carro_fuego'
  | 'orison';

export interface UnitDefinition {
  id: UnitId;
  faction: FactionId;
  name: string;
  shortName: string;
  category: UnitCategory;
  hp: number;
  atq: number;
  def: number;
  mov: number;
  alc: number;
  price: number;
  abilityName: string;
  abilityDesc: string;
  isGeneral?: boolean;
  isLight?: boolean;
  isCavalryOrBeast?: boolean;
  isRanged?: boolean;
  canAttackDiagonal?: boolean;
  isSingleUseCart?: boolean;
  usesFire?: boolean;
  evasionChance?: number;
  projectileReduction?: number;
  antiCavalryBeastBonus?: number;
  antiLightBonus?: number;
  antiRangedBonus?: number;
  firstStrikeBonus?: number;
  chargeLineBonus?: number;
  postAttackMove?: number;
  flankMoraleFactor?: number;
  mountainDefBonus?: number;
  auraRadius?: number;
  auraMoraleBonus?: number;
  auraDefBonus?: number;
  auraAtqBonus?: number;
  areaDamage?: boolean;
}

export const BOARD_CONFIG = {
  COLS: 12,
  ROWS: 8,
  MAX_DEPLOYED: 8,
  START_COINS: 200,
  ENEMY_SCALE_PER_LEVEL: 0.04, // +4 % estadísticas por nivel
  HOLD_KEY_POINT_TURNS: 2,
  MAX_LEVEL: 20,
  PHASES_PER_LEVEL: 3,
} as const;

export const ECONOMY_CONFIG = {
  LEVEL_REWARD_BASE: 100,
  LEVEL_REWARD_PER_LEVEL: 20, // 100 + 20 * nivel
  REPLAY_REWARD_FACTOR: 0.5,
  RECOVER_COST_FACTOR: 0.5, // 50 % del precio
  HEAL_MAX_COST_FACTOR: 0.25, // hasta 25 % proporcional a HP perdido
  RANK_COSTS: [150, 300, 500] as const,
  RANK_STAT_BONUS: 0.1, // +10 % HP, ATQ y DEF por rango
  MAX_RANK: 3,
  MIN_ARMY_FOR_SAFETY: 3,
} as const;

export const ENERGY_CONFIG = {
  DAILY_GRANT: 20, // Se suma a las sobrantes, sin límite
  COST_PER_PHASE: 1,
  GUARANTEED_VICTORY_COST_PER_PHASE: 2, // Victoria asegurada en niveles completados
  REFUND_CHANCE: 0.1, // 10 % al ganar una fase
} as const;

// Ciclo de 7 días de recompensas diarias (energía común + monedas para el bando activo)
export interface DailyRewardTier {
  day: number;
  energy: number;
  coins: number;
  label: string;
}

export const DAILY_REWARDS: DailyRewardTier[] = [
  { day: 1, energy: 20, coins: 40, label: 'Día 1' },
  { day: 2, energy: 10, coins: 80, label: 'Día 2' },
  { day: 3, energy: 20, coins: 60, label: 'Día 3' },
  { day: 4, energy: 12, coins: 110, label: 'Día 4' },
  { day: 5, energy: 22, coins: 80, label: 'Día 5' },
  { day: 6, energy: 15, coins: 140, label: 'Día 6' },
  { day: 7, energy: 30, coins: 200, label: 'Día 7' },
];

export const MORALE_CONFIG = {
  INITIAL: 80,
  MIN: 0,
  MAX: 100,
  FLANKED: -20,
  LOCAL_OUTNUMBERED_3_TO_1: -25,
  GLOBAL_OUTNUMBERED_3_TO_1: -15,
  ALLY_ADJACENT_DIED: -10,
  HIT_BY_FIRE: -15,
  KILL_ENEMY: 10,
  GENERAL_AURA: 15,
  NO_ADJACENT_ENEMIES: 5,
  // Umbrales
  FIRME_MIN: 70,
  VACILANTE_MIN: 30,
  QUEBRADA_MIN: 1,
  // Penalizaciones de combate
  VACILANTE_ATQ_MULT: 0.8, // -20 % ATQ
  QUEBRADA_ATQ_MULT: 0.6, // -40 % ATQ
  QUEBRADA_DEF_MULT: 0.8, // -20 % DEF
  ELEPHANT_PANIC_TURNS: 2,
} as const;

export interface TerrainRule {
  id: TerrainType;
  label: string;
  defBonus: number;
  rangedDefBonus: number;
  rangedAlcBonus: number;
  cavalryMoveCost: number;
  normalMoveCost: number;
  stopsMovement: boolean;
  description: string;
}

export const TERRAIN_RULES: Record<TerrainType, TerrainRule> = {
  llanura: {
    id: 'llanura',
    label: 'Llanura',
    defBonus: 0,
    rangedDefBonus: 0,
    rangedAlcBonus: 0,
    cavalryMoveCost: 1,
    normalMoveCost: 1,
    stopsMovement: false,
    description: 'Terreno despejado sin modificadores.',
  },
  colina: {
    id: 'colina',
    label: 'Colina',
    defBonus: 0.2,
    rangedDefBonus: 0,
    rangedAlcBonus: 1,
    cavalryMoveCost: 1,
    normalMoveCost: 1,
    stopsMovement: false,
    description: '+20 % DEF y +1 ALC a unidades a distancia.',
  },
  bosque: {
    id: 'bosque',
    label: 'Bosque / olivar',
    defBonus: 0,
    rangedDefBonus: 0.25,
    rangedAlcBonus: 0,
    cavalryMoveCost: 2,
    normalMoveCost: 1,
    stopsMovement: false,
    description: '+25 % DEF contra proyectiles. Caballería y elefantes gastan el doble de movimiento.',
  },
  rio: {
    id: 'rio',
    label: 'Río',
    defBonus: -0.1,
    rangedDefBonus: 0,
    rangedAlcBonus: 0,
    cavalryMoveCost: 1,
    normalMoveCost: 1,
    stopsMovement: true,
    description: 'Cruzarlo consume todo el movimiento restante, salvo por los vados.',
  },
  vado: {
    id: 'vado',
    label: 'Vado',
    defBonus: 0,
    rangedDefBonus: 0,
    rangedAlcBonus: 0,
    cavalryMoveCost: 1,
    normalMoveCost: 1,
    stopsMovement: false,
    description: 'Paso poco profundo que permite cruzar el río sin penalización.',
  },
  poblado: {
    id: 'poblado',
    label: 'Poblado',
    defBonus: 0.15,
    rangedDefBonus: 0.1,
    rangedAlcBonus: 0,
    cavalryMoveCost: 1,
    normalMoveCost: 1,
    stopsMovement: false,
    description: 'Asentamiento fortificado (+15 % DEF, +10 % vs proyectiles).',
  },
};

// Catálogo de las 16 unidades históricas del juego
export const UNIT_DEFS: Record<UnitId, UnitDefinition> = {
  // ---- CARTAGO (8) ----
  inf_libio: {
    id: 'inf_libio',
    faction: 'cartago',
    name: 'Infantería libio-fenicia',
    shortName: 'Libio-fenicia',
    category: 'infanteria_pesada',
    hp: 110,
    atq: 28,
    def: 22,
    mov: 3,
    alc: 1,
    price: 120,
    abilityName: 'Línea firme',
    abilityDesc: 'Pierde la mitad de moral por flanqueo.',
    flankMoraleFactor: 0.5,
  },
  inf_ibera: {
    id: 'inf_ibera',
    faction: 'cartago',
    name: 'Infantería íbera mercenaria',
    shortName: 'Mercenaria',
    category: 'infanteria_ligera',
    hp: 95,
    atq: 32,
    def: 16,
    mov: 3,
    alc: 1,
    price: 100,
    abilityName: 'Equilibrada',
    abilityDesc: 'Tropa versátil sin penalizaciones.',
    isLight: true,
  },
  honderos_bal: {
    id: 'honderos_bal',
    faction: 'cartago',
    name: 'Honderos baleares',
    shortName: 'Baleares',
    category: 'distancia',
    hp: 65,
    atq: 30,
    def: 8,
    mov: 3,
    alc: 3,
    price: 100,
    abilityName: 'Plomo certero',
    abilityDesc: '+30 % daño a tropas ligeras.',
    isLight: true,
    isRanged: true,
    antiLightBonus: 0.3,
  },
  lanceros_car: {
    id: 'lanceros_car',
    faction: 'cartago',
    name: 'Lanceros cartagineses',
    shortName: 'Lanceros Car.',
    category: 'lanceros',
    hp: 100,
    atq: 28,
    def: 20,
    mov: 3,
    alc: 1,
    price: 120,
    abilityName: 'Muro de lanzas',
    abilityDesc: '+50 % daño a caballería y bestias. Ataca en las 8 direcciones (incluidas diagonales).',
    antiCavalryBeastBonus: 0.5,
    canAttackDiagonal: true,
  },
  cab_numida: {
    id: 'cab_numida',
    faction: 'cartago',
    name: 'Caballería númida',
    shortName: 'Númidas',
    category: 'caballeria',
    hp: 75,
    atq: 28,
    def: 10,
    mov: 6,
    alc: 2,
    price: 150,
    abilityName: 'Ataque y fuga',
    abilityDesc: 'Puede retirarse 2 casillas tras atacar.',
    isLight: true,
    isCavalryOrBeast: true,
    isRanged: true,
    postAttackMove: 2,
  },
  cab_pesada: {
    id: 'cab_pesada',
    faction: 'cartago',
    name: 'Caballería pesada',
    shortName: 'Cab. pesada',
    category: 'caballeria',
    hp: 105,
    atq: 36,
    def: 18,
    mov: 5,
    alc: 1,
    price: 180,
    abilityName: 'Carga cerrada',
    abilityDesc: '+40 % daño si avanza 3 casillas en línea antes de atacar.',
    isCavalryOrBeast: true,
    chargeLineBonus: 0.4,
  },
  elefante: {
    id: 'elefante',
    faction: 'cartago',
    name: 'Elefante de guerra',
    shortName: 'Elefante',
    category: 'bestia',
    hp: 220,
    atq: 45,
    def: 20,
    mov: 3,
    alc: 1,
    price: 350,
    abilityName: 'Bestia acorazada',
    abilityDesc: 'Daño en área (adyacentes al blanco). Entra en pánico 2 turnos con el fuego.',
    isCavalryOrBeast: true,
    areaDamage: true,
  },
  amilcar: {
    id: 'amilcar',
    faction: 'cartago',
    name: 'Amílcar y su guardia',
    shortName: 'Amílcar',
    category: 'general',
    hp: 160,
    atq: 34,
    def: 24,
    mov: 4,
    alc: 1,
    price: 0,
    abilityName: 'Aura de Barca',
    abilityDesc: 'Radio 2: +15 moral por turno y +15 % DEF a aliados. Nunca huye.',
    isGeneral: true,
    auraRadius: 2,
    auraMoraleBonus: 15,
    auraDefBonus: 0.15,
  },

  // ---- COALICIÓN ÍBERA / ORETANA (8) ----
  falcata: {
    id: 'falcata',
    faction: 'ibero',
    name: 'Guerreros con falcata',
    shortName: 'Falcata',
    category: 'infanteria_ligera',
    hp: 95,
    atq: 38,
    def: 14,
    mov: 3,
    alc: 1,
    price: 120,
    abilityName: 'Ímpetu',
    abilityDesc: '+20 % ATQ al atacar primero en la batalla.',
    isLight: true,
    firstStrikeBonus: 0.2,
  },
  caetratos: {
    id: 'caetratos',
    faction: 'ibero',
    name: 'Caetratos',
    shortName: 'Caetratos',
    category: 'infanteria_ligera',
    hp: 80,
    atq: 26,
    def: 14,
    mov: 4,
    alc: 1,
    price: 90,
    abilityName: 'Agilidad',
    abilityDesc: '25 % de probabilidad de evasión.',
    isLight: true,
    evasionChance: 0.25,
  },
  escutarios: {
    id: 'escutarios',
    faction: 'ibero',
    name: 'Escutarios',
    shortName: 'Escutarios',
    category: 'infanteria_pesada',
    hp: 115,
    atq: 26,
    def: 24,
    mov: 3,
    alc: 1,
    price: 120,
    abilityName: 'Escudo largo',
    abilityDesc: '-30 % daño recibido de proyectiles.',
    projectileReduction: 0.3,
  },
  honderos_ib: {
    id: 'honderos_ib',
    faction: 'ibero',
    name: 'Honderos y jabalineros',
    shortName: 'Jabalineros',
    category: 'distancia',
    hp: 65,
    atq: 28,
    def: 8,
    mov: 4,
    alc: 3,
    price: 100,
    abilityName: 'Hostigamiento',
    abilityDesc: 'Puede moverse 1 casilla después de atacar.',
    isLight: true,
    isRanged: true,
    postAttackMove: 1,
  },
  lanceros_ib: {
    id: 'lanceros_ib',
    faction: 'ibero',
    name: 'Lanceros de montaña',
    shortName: 'Lanceros Íb.',
    category: 'lanceros',
    hp: 100,
    atq: 28,
    def: 18,
    mov: 3,
    alc: 1,
    price: 120,
    abilityName: 'Pica serrana',
    abilityDesc: '+50 % a caballería y bestias; +25 % DEF en colina o bosque. Ataca en las 8 direcciones.',
    antiCavalryBeastBonus: 0.5,
    mountainDefBonus: 0.25,
    canAttackDiagonal: true,
  },
  cab_ibera: {
    id: 'cab_ibera',
    faction: 'ibero',
    name: 'Caballería íbera',
    shortName: 'Cab. íbera',
    category: 'caballeria',
    hp: 85,
    atq: 32,
    def: 14,
    mov: 6,
    alc: 1,
    price: 150,
    abilityName: 'Caza de hostigadores',
    abilityDesc: '+30 % daño a unidades a distancia.',
    isLight: true,
    isCavalryOrBeast: true,
    antiRangedBonus: 0.3,
  },
  carro_fuego: {
    id: 'carro_fuego',
    faction: 'ibero',
    name: 'Carro de bueyes incendiado',
    shortName: 'Carro fuego',
    category: 'carro',
    hp: 40,
    atq: 60,
    def: 5,
    mov: 4,
    alc: 1,
    price: 200,
    abilityName: 'Brulote terrestre',
    abilityDesc: 'Carga en línea recta, fuego en área, se consume al impactar. Un solo uso por batalla.',
    isSingleUseCart: true,
    usesFire: true,
    areaDamage: true,
  },
  orison: {
    id: 'orison',
    faction: 'ibero',
    name: 'Orisón y su guardia',
    shortName: 'Orisón',
    category: 'general',
    hp: 150,
    atq: 36,
    def: 20,
    mov: 4,
    alc: 1,
    price: 0,
    abilityName: 'Grito de la coalición',
    abilityDesc: 'Radio 2: +15 moral por turno y +15 % ATQ a aliados. Nunca huye.',
    isGeneral: true,
    auraRadius: 2,
    auraMoraleBonus: 15,
    auraAtqBonus: 0.15,
  },
};

export function getUnitFilterGroup(defId: UnitId): Exclude<UnitFilterGroup, 'todas'> {
  const cat = UNIT_DEFS[defId].category;
  if (cat === 'caballeria') return 'caballeria';
  if (cat === 'distancia') return 'distancia';
  if (cat === 'bestia' || cat === 'carro') return 'bestias';
  return 'infanteria';
}

export const FACTION_INFO: Record<
  FactionId,
  {
    id: FactionId;
    name: string;
    leader: string;
    subtitle: string;
    description: string;
    colorPrimary: string;
    colorAccent: string;
    generalId: UnitId;
    basicInfantryId: UnitId;
    startingUnits: UnitId[];
    shopUnits: UnitId[];
  }
> = {
  cartago: {
    id: 'cartago',
    name: 'Cartago',
    leader: 'Amílcar Barca',
    subtitle: 'Disciplina, caballería númida y elefantes',
    description:
      'Tras la pérdida de Sicilia, Amílcar desembarca en Gadir en el 237 a. C. para forjar un nuevo dominio en Iberia con tropas mercenarias, infantería libio-fenicia y bestias de guerra.',
    colorPrimary: '#622052',
    colorAccent: '#c9972c',
    generalId: 'amilcar',
    basicInfantryId: 'inf_ibera',
    startingUnits: [
      'amilcar',
      'inf_libio',
      'inf_ibera',
      'honderos_bal',
      'lanceros_car',
      'cab_numida',
    ],
    shopUnits: [
      'inf_libio',
      'inf_ibera',
      'honderos_bal',
      'lanceros_car',
      'cab_numida',
      'cab_pesada',
      'elefante',
    ],
  },
  ibero: {
    id: 'ibero',
    name: 'Coalición de Orisón',
    leader: 'Orisón, rey de los oretanos',
    subtitle: 'Agilidad, emboscadas y carros de fuego',
    description:
      'Los pueblos oretanos, bastetanos y contestanos unen sus falcatas contra el avance púnico. Su conocimiento del terreno y los brulotes de bueyes pueden desbaratar incluso a los elefantes.',
    colorPrimary: '#8f2424',
    colorAccent: '#c68524',
    generalId: 'orison',
    basicInfantryId: 'caetratos',
    startingUnits: [
      'orison',
      'falcata',
      'caetratos',
      'escutarios',
      'honderos_ib',
      'lanceros_ib',
    ],
    shopUnits: [
      'falcata',
      'caetratos',
      'escutarios',
      'honderos_ib',
      'lanceros_ib',
      'cab_ibera',
      'carro_fuego',
    ],
  },
};

export interface LevelMeta {
  level: number;
  title: string;
  region: string;
  act: 1 | 2 | 3 | 4;
  actName: string;
  mapX: number; // Porcentaje 0-100 en el mapa de campaña SVG
  mapY: number;
  templateId: number;
  enemyCountBase: number;
  hasKeyPoint: boolean;
  keyPointLabel: string;
  phaseTitles: [string, string, string];
}

export const CAMPAIGN_ACTS = [
  { id: 1, name: 'Llegada a Gadir y primeros choques', range: 'Niveles 1–5' },
  { id: 2, name: 'Minas y pasos de la sierra', range: 'Niveles 6–10' },
  { id: 3, name: 'Akra Leuké y la coalición', range: 'Niveles 11–15' },
  { id: 4, name: 'Asedio y batalla de Helike', range: 'Niveles 16–20' },
] as const;

export const LEVELS_META: LevelMeta[] = [
  // Acto I: Niveles 1–5 (Gadir y valle del Guadalquivir)
  { level: 1, title: 'Desembarco en Gadir', region: 'Bahía de Gadir', act: 1, actName: 'Gadir', mapX: 15, mapY: 75, templateId: 0, enemyCountBase: 5, hasKeyPoint: true, keyPointLabel: 'Vado del salar', phaseTitles: ['Vanguardia costera', 'Paso del salar', 'Playa de Gadir'] },
  { level: 2, title: 'Salinas de Tartessos', region: 'Bajo Guadalquivir', act: 1, actName: 'Gadir', mapX: 18, mapY: 66, templateId: 1, enemyCountBase: 5, hasKeyPoint: true, keyPointLabel: 'Colina del viento', phaseTitles: ['Exploradores', 'Colina del viento', 'Emboscada en las salinas'] },
  { level: 3, title: 'El vado del Betis', region: 'Río Betis', act: 1, actName: 'Gadir', mapX: 23, mapY: 59, templateId: 2, enemyCountBase: 5, hasKeyPoint: true, keyPointLabel: 'Vado de piedra', phaseTitles: ['Patrulla fluvial', 'Cruce del vado', 'Ribera disputada'] },
  { level: 4, title: 'Torre de Turdetania', region: 'Campiña bética', act: 1, actName: 'Gadir', mapX: 27, mapY: 69, templateId: 3, enemyCountBase: 6, hasKeyPoint: true, keyPointLabel: 'Torre vigía', phaseTitles: ['Hostigamiento', 'Dominio de la torre', 'Llano de olivos'] },
  { level: 5, title: 'Pacto de los régulos', region: 'Carmo', act: 1, actName: 'Gadir', mapX: 32, mapY: 57, templateId: 4, enemyCountBase: 6, hasKeyPoint: true, keyPointLabel: 'Poblado fortificado', phaseTitles: ['Choque de lanzas', 'Puerta de Carmo', 'Batalla de la campiña'] },

  // Acto II: Niveles 6–10 (Minas y pasos de la sierra)
  { level: 6, title: 'Camino de las minas', region: 'Sierra Morena', act: 2, actName: 'Sierra', mapX: 38, mapY: 48, templateId: 5, enemyCountBase: 6, hasKeyPoint: true, keyPointLabel: 'Alto del cobre', phaseTitles: ['Centinelas serranos', 'Alto del cobre', 'Desfiladero del metal'] },
  { level: 7, title: 'Vetas de Cástulo', region: 'Cástulo', act: 2, actName: 'Sierra', mapX: 45, mapY: 44, templateId: 1, enemyCountBase: 7, hasKeyPoint: true, keyPointLabel: 'Fundición antigua', phaseTitles: ['Rastreo en el olivar', 'Control de la fundición', 'Cercanías de Cástulo'] },
  { level: 8, title: 'Paso de los buitres', region: 'Sierra Oretana', act: 2, actName: 'Sierra', mapX: 50, mapY: 36, templateId: 6, enemyCountBase: 7, hasKeyPoint: true, keyPointLabel: 'Collado estrecho', phaseTitles: ['Jabalineros en altura', 'Collado estrecho', 'Garganta de roca'] },
  { level: 9, title: 'El puente quemado', region: 'Río Guadarmena', act: 2, actName: 'Sierra', mapX: 56, mapY: 47, templateId: 2, enemyCountBase: 7, hasKeyPoint: true, keyPointLabel: 'Vado del fresno', phaseTitles: ['Escaramuza en la orilla', 'Vado del fresno', 'Cruce al amanecer'] },
  { level: 10, title: 'Fortín de Oretania', region: 'Altiplano oretano', act: 2, actName: 'Sierra', mapX: 61, mapY: 39, templateId: 7, enemyCountBase: 8, hasKeyPoint: true, keyPointLabel: 'Muralla del poblado', phaseTitles: ['Avance en cuesta', 'Plaza del fortín', 'Choque de la sierra'] },

  // Acto III: Niveles 11–15 (Akra Leuké y formación de la coalición)
  { level: 11, title: 'Costa de los contestanos', region: 'Litoral levantino', act: 3, actName: 'Akra Leuké', mapX: 66, mapY: 60, templateId: 0, enemyCountBase: 8, hasKeyPoint: true, keyPointLabel: 'Cerro de la bahía', phaseTitles: ['Desembarco rápido', 'Cerro de la bahía', 'Llanura seca'] },
  { level: 12, title: 'Cimientos de Akra Leuké', region: 'Promontorio blanco', act: 3, actName: 'Akra Leuké', mapX: 73, mapY: 58, templateId: 3, enemyCountBase: 8, hasKeyPoint: true, keyPointLabel: 'Ciudadela blanca', phaseTitles: ['Asalto a la obra', 'Colina blanca', 'Defensa del campamento'] },
  { level: 13, title: 'Emisarios del norte', region: 'Valle del Vinalopó', act: 3, actName: 'Akra Leuké', mapX: 72, mapY: 47, templateId: 4, enemyCountBase: 9, hasKeyPoint: true, keyPointLabel: 'Encrucijada', phaseTitles: ['Emboscada en pinares', 'Cruce de caminos', 'Encuentro de clanes'] },
  { level: 14, title: 'Senda del esparto', region: 'Interior bastetano', act: 3, actName: 'Akra Leuké', mapX: 65, mapY: 50, templateId: 5, enemyCountBase: 9, hasKeyPoint: true, keyPointLabel: 'Pozo seco', phaseTitles: ['Caballería ligera', 'Pozo de la estepa', 'Borde del olivar'] },
  { level: 15, title: 'La liga de Orisón', region: 'Santuario del monte', act: 3, actName: 'Akra Leuké', mapX: 73, mapY: 34, templateId: 7, enemyCountBase: 9, hasKeyPoint: true, keyPointLabel: 'Altar de piedra', phaseTitles: ['Lanceros juramentados', 'Altar de la coalición', 'Campo de la alianza'] },

  // Acto IV: Niveles 16–20 (Asedio y batalla de Helike)
  { level: 16, title: 'Aproximación a Helike', region: 'Campo de Elche', act: 4, actName: 'Helike', mapX: 79, mapY: 43, templateId: 1, enemyCountBase: 9, hasKeyPoint: true, keyPointLabel: 'Loma de los almendros', phaseTitles: ['Choque de vanguardias', 'Loma de los almendros', 'Llano previo'] },
  { level: 17, title: 'Líneas de asedio', region: 'Arrabal oeste', act: 4, actName: 'Helike', mapX: 82, mapY: 33, templateId: 6, enemyCountBase: 10, hasKeyPoint: true, keyPointLabel: 'Trinchera de fuego', phaseTitles: ['Salida nocturna', 'Baluarte de madera', 'Asalto al arrabal'] },
  { level: 18, title: 'Los vados del Vinalopó', region: 'Ribera de Helike', act: 4, actName: 'Helike', mapX: 87, mapY: 25, templateId: 2, enemyCountBase: 10, hasKeyPoint: true, keyPointLabel: 'Vado principal', phaseTitles: ['Fuego en la orilla', 'Cruce bajo dardos', 'Ribera de sangre'] },
  { level: 19, title: 'El bosque de teas', region: 'Colinas de Helike', act: 4, actName: 'Helike', mapX: 93, mapY: 30, templateId: 4, enemyCountBase: 10, hasKeyPoint: true, keyPointLabel: 'Loma de señales', phaseTitles: ['Brulotes en marcha', 'Loma de señales', 'Víspera de la batalla'] },
  { level: 20, title: 'Batalla de Helike', region: 'Helike (228 a. C.)', act: 4, actName: 'Helike', mapX: 89, mapY: 39, templateId: 7, enemyCountBase: 10, hasKeyPoint: true, keyPointLabel: 'Estandarte de Helike', phaseTitles: ['Choque de alas', 'El paso del fuego', 'Duelo final en Helike'] },
];

export const PHASE_LABELS: Record<PhaseType, string> = {
  escaramuza: 'Fase 1 · Escaramuza',
  posicion: 'Fase 2 · Posición',
  batalla: 'Fase 3 · Batalla principal',
};
