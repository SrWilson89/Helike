import { FactionId, PhaseType, TerrainType, UnitId } from './config';

// Unidad persistente del ejército del jugador (fuera de batalla)
export interface ArmyUnit {
  uid: string;
  defId: UnitId;
  rank: number; // 0..3 (+10 % HP/ATQ/DEF por rango)
  hp: number; // HP actual conservado entre fases
  maxHp: number;
  dead: boolean;
  deployed: boolean;
  kills: number;
  damageDealt: number;
  battles: number;
  nickname?: string;
}

// Unidad activa en la cuadrícula de batalla 12×8
export interface BattleUnit {
  uid: string;
  defId: UnitId;
  faction: FactionId;
  owner: 'player' | 'enemy';
  rank: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  morale: number;
  hasMoved: boolean;
  hasActed: boolean;
  firstStrikeReady: boolean; // Para guerreros con falcata
  moveLineDistance: number; // Distancia recta recorrida en este turno (carga cab. pesada)
  postAttackMovesLeft: number; // Retirada númida (2) o jabalineros (1)
  panicTurns: number; // Elefante en pánico por fuego
  routed: boolean; // Desbandada (huye al borde)
  escaped: boolean; // Salió del tablero (no muere)
  consumed: boolean; // Carro de fuego consumido tras impactar
  dead: boolean;
  isCaptain?: boolean; // Objetivo principal en fase 3
  kills: number;
  damageDealt: number;
  // Para animación visual/popups
  lastHitAt?: number;
}

export interface TilePos {
  x: number;
  y: number;
}

export interface LogEntry {
  id: number;
  turn: number;
  type: 'info' | 'combat' | 'morale' | 'fire' | 'panic' | 'objective' | 'phase';
  text: string;
}

export interface DamageModifier {
  label: string;
  value: string;
  positive: boolean;
}

export interface CombatPreview {
  attackerUid: string;
  defenderUid: string;
  predictedDamage: number;
  splashTargets: { uid: string; x: number; y: number; damage: number }[];
  attackModifiers: DamageModifier[];
  defenseModifiers: DamageModifier[];
  evasionChance: number;
  causesFire: boolean;
  willPanicElephant: boolean;
  consumesAttacker: boolean;
  defenderMoraleHit: number;
  willKill: boolean;
  chargeBonusActive: boolean;
}

export interface BattleEvent {
  type: 'damage' | 'evade' | 'kill' | 'morale' | 'fire' | 'panic' | 'rout' | 'rally' | 'escape' | 'move' | 'hold' | 'dialogue';
  x?: number;
  y?: number;
  text: string;
  color?: string;
  sound?: 'move' | 'melee' | 'ranged' | 'fire' | 'panic' | 'kill' | 'rout' | 'rally' | 'horn';
  dialogueCue?: 'general_danger' | 'elephant_panic' | 'rout';
  faction?: FactionId;
}

export interface BattleState {
  level: number;
  phaseIndex: 0 | 1 | 2;
  phaseType: PhaseType;
  isReplay: boolean;
  playerFaction: FactionId;
  enemyFaction: FactionId;
  terrain: TerrainType[][];
  units: BattleUnit[];
  turn: number;
  activeSide: 'player' | 'enemy';
  keyPoint: TilePos | null;
  keyPointLabel: string;
  keyPointHolder: 'player' | 'enemy' | null;
  keyPointHoldTurns: number; // Turnos mantenidos consecutivos por el jugador
  status: 'active' | 'victory' | 'defeat';
  defeatReason?: string;
  victoryReason?: string;
  logs: LogEntry[];
  nextLogId: number;
  dialogueCuesTriggered: Record<string, boolean>;
  events: BattleEvent[];
  // Instantánea de las estadísticas del ejército antes de entrar a esta fase
  prePhaseArmySnapshot: ArmyUnit[];
  rngSeed: number;
}

export interface CampaignStats {
  victories: number;
  defeats: number;
  totalKills: number;
  totalLosses: number;
  phasesCompleted: number;
  autoWins: number;
}

export interface FactionSave {
  faction: FactionId;
  coins: number;
  army: ArmyUnit[];
  highestUnlockedLevel: number; // 1..20
  completedLevels: number[]; // Niveles con las 3 fases superadas
  currentLevel: number;
  currentPhase: 0 | 1 | 2; // Fase pendiente actual del nivel en curso
  pendingPhaseArmy: ArmyUnit[] | null; // Heridas guardadas entre fases 1->2->3
  shopOpen: boolean; // True tras completar un nivel hasta empezar el siguiente
  lastCompletedLevel: number | null;
  stats: CampaignStats;
  seenDialogues: string[];
  uidCounter: number;
  campaignFinished: boolean;
}

export interface EnergyState {
  amount: number;
  lastGrantDate: string; // YYYY-MM-DD local
}

export interface DailyRewardState {
  lastClaimDate: string | null; // YYYY-MM-DD local
  streak: number; // 0..7 días consecutivos reclamados
}

export interface SaveSlotEntry {
  slot: 1 | 2 | 3;
  savedAt: string; // ISO string
  faction: FactionId;
  level: number;
  completedCount: number;
  coins: number;
  energy: number;
  data: GameSaveRoot;
}

export interface GameSaveRoot {
  version: number;
  energy: EnergyState;
  dailyReward?: DailyRewardState;
  lastSavedAt?: string;
  saves: {
    cartago: FactionSave;
    ibero: FactionSave;
  };
  muted: boolean;
}
