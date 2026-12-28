// =============================================================================
// Motor puro de reglas tácticas de «Campaña de Helike»
// Separado de la interfaz: juego manual, IA y modo automático usan estas reglas.
// =============================================================================

import {
  BOARD_CONFIG,
  ECONOMY_CONFIG,
  ENERGY_CONFIG,
  FACTION_INFO,
  FactionId,
  LEVELS_META,
  MORALE_CONFIG,
  TERRAIN_RULES,
  TerrainType,
  UNIT_DEFS,
  UnitId,
} from './config';
import { buildEnemyRoster, generateBattleMap, getPhaseType, getSpawnPositions } from './maps';
import {
  ArmyUnit,
  BattleEvent,
  BattleState,
  BattleUnit,
  CombatPreview,
  DamageModifier,
  FactionSave,
  LogEntry,
  TilePos,
} from './types';

// Generador pseudoaleatorio determinista (LCG) para reproducibilidad y pruebas
export function nextRand(state: BattleState): number {
  state.rngSeed = (state.rngSeed * 1664525 + 1013904223) >>> 0;
  return state.rngSeed / 4294967296;
}

export function manhattan(a: TilePos, b: TilePos): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function inBounds(x: number, y: number): boolean {
  return x >= 0 && x < BOARD_CONFIG.COLS && y >= 0 && y < BOARD_CONFIG.ROWS;
}

export function isUnitActive(u: BattleUnit): boolean {
  return !u.dead && !u.escaped && !u.consumed && u.hp > 0;
}

export function getUnitStatsWithRank(defId: UnitId, rank: number, levelScale = 1): {
  maxHp: number;
  atq: number;
  def: number;
  mov: number;
  alc: number;
} {
  const def = UNIT_DEFS[defId];
  const rankMult = 1 + Math.max(0, Math.min(ECONOMY_CONFIG.MAX_RANK, rank)) * ECONOMY_CONFIG.RANK_STAT_BONUS;
  return {
    maxHp: Math.round(def.hp * rankMult * levelScale),
    atq: Math.round(def.atq * rankMult * levelScale),
    def: Math.round(def.def * rankMult * levelScale),
    mov: def.mov,
    alc: def.alc,
  };
}

export function getMoraleStateLabel(morale: number): {
  label: 'Firme' | 'Vacilante' | 'Quebrada' | 'Desbandada';
  atqMult: number;
  defMult: number;
} {
  if (morale >= MORALE_CONFIG.FIRME_MIN) {
    return { label: 'Firme', atqMult: 1, defMult: 1 };
  }
  if (morale >= MORALE_CONFIG.VACILANTE_MIN) {
    return { label: 'Vacilante', atqMult: MORALE_CONFIG.VACILANTE_ATQ_MULT, defMult: 1 };
  }
  if (morale >= MORALE_CONFIG.QUEBRADA_MIN) {
    return { label: 'Quebrada', atqMult: MORALE_CONFIG.QUEBRADA_ATQ_MULT, defMult: MORALE_CONFIG.QUEBRADA_DEF_MULT };
  }
  return { label: 'Desbandada', atqMult: MORALE_CONFIG.QUEBRADA_ATQ_MULT, defMult: MORALE_CONFIG.QUEBRADA_DEF_MULT };
}

export function getEffectiveRange(unit: BattleUnit, terrain: TerrainType[][]): number {
  const def = UNIT_DEFS[unit.defId];
  const tile = terrain[unit.y]?.[unit.x] ?? 'llanura';
  const bonus = def.isRanged ? TERRAIN_RULES[tile].rangedAlcBonus : 0;
  return def.alc + bonus;
}

export function isInGeneralAura(unit: BattleUnit, allUnits: BattleUnit[]): BattleUnit | null {
  for (const ally of allUnits) {
    if (!isUnitActive(ally) || ally.owner !== unit.owner) continue;
    const allyDef = UNIT_DEFS[ally.defId];
    if (allyDef.isGeneral && allyDef.auraRadius) {
      if (manhattan(unit, ally) <= allyDef.auraRadius) {
        return ally;
      }
    }
  }
  return null;
}

export function addLog(
  state: BattleState,
  type: LogEntry['type'],
  text: string
): void {
  state.logs.push({ id: state.nextLogId++, turn: state.turn, type, text });
  if (state.logs.length > 80) {
    state.logs.shift();
  }
}

function pushEvent(state: BattleState, ev: BattleEvent): void {
  state.events.push(ev);
}

export function createArmyUnit(defId: UnitId, uidCounter: number, deployed = true): ArmyUnit {
  const stats = getUnitStatsWithRank(defId, 0, 1);
  return {
    uid: `u_${defId}_${uidCounter}`,
    defId,
    rank: 0,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    dead: false,
    deployed,
    kills: 0,
    damageDealt: 0,
    battles: 0,
  };
}

export function createInitialFactionSave(faction: FactionId): FactionSave {
  const info = FACTION_INFO[faction];
  let uidCounter = 1;
  const army = info.startingUnits.map((defId) => createArmyUnit(defId, uidCounter++, true));
  return {
    faction,
    coins: BOARD_CONFIG.START_COINS,
    army,
    highestUnlockedLevel: 1,
    completedLevels: [],
    currentLevel: 1,
    currentPhase: 0,
    pendingPhaseArmy: null,
    shopOpen: false,
    lastCompletedLevel: null,
    stats: {
      victories: 0,
      defeats: 0,
      totalKills: 0,
      totalLosses: 0,
      phasesCompleted: 0,
      autoWins: 0,
    },
    seenDialogues: [],
    uidCounter,
    campaignFinished: false,
  };
}

export function cloneArmy(army: ArmyUnit[]): ArmyUnit[] {
  return army.map((u) => ({ ...u }));
}

export function cloneBattleState(state: BattleState): BattleState {
  return {
    ...state,
    terrain: state.terrain.map((r) => [...r]),
    units: state.units.map((u) => ({ ...u })),
    logs: state.logs.map((l) => ({ ...l })),
    events: [...state.events],
    dialogueCuesTriggered: { ...state.dialogueCuesTriggered },
    prePhaseArmySnapshot: cloneArmy(state.prePhaseArmySnapshot),
    keyPoint: state.keyPoint ? { ...state.keyPoint } : null,
  };
}

// Garantiza que el jugador siempre disponga de su general y no se quede bloqueado
export function ensurePlayableArmy(save: FactionSave): FactionSave {
  const next = { ...save, army: cloneArmy(save.army) };
  const info = FACTION_INFO[next.faction];

  // El general y las tropas supervivientes recuperan la salud al completo
  let general = next.army.find((u) => u.defId === info.generalId);
  if (!general) {
    general = createArmyUnit(info.generalId, next.uidCounter++, true);
    next.army.unshift(general);
  } else if (general.dead) {
    general.dead = false;
    general.hp = general.maxHp;
    general.deployed = true;
  }

  for (const u of next.army) {
    if (!u.dead) {
      u.hp = u.maxHp;
    }
  }

  // Si no hay dinero y quedan muy pocas tropas vivas, dar infantería básica gratis
  const living = next.army.filter((u) => !u.dead);
  const basicPrice = UNIT_DEFS[info.basicInfantryId].price;
  if (living.length < ECONOMY_CONFIG.MIN_ARMY_FOR_SAFETY && next.coins < basicPrice * 0.5) {
    while (next.army.filter((u) => !u.dead).length < ECONOMY_CONFIG.MIN_ARMY_FOR_SAFETY) {
      const freeUnit = createArmyUnit(info.basicInfantryId, next.uidCounter++, true);
      next.army.push(freeUnit);
    }
  }

  // Asegurar que haya al menos el general desplegado y hasta 8 desplegados
  general.deployed = true;
  const deployed = next.army.filter((u) => !u.dead && u.deployed);
  if (deployed.length > BOARD_CONFIG.MAX_DEPLOYED) {
    let keep = BOARD_CONFIG.MAX_DEPLOYED;
    for (const u of next.army) {
      if (u.dead) continue;
      if (u.defId === info.generalId) {
        u.deployed = true;
        keep--;
      } else if (u.deployed && keep > 0) {
        keep--;
      } else {
        u.deployed = false;
      }
    }
  }

  return next;
}

export function createBattleState(
  save: FactionSave,
  level: number,
  phaseIndex: 0 | 1 | 2,
  isReplay: boolean,
  seed = Date.now()
): BattleState {
  const playerFaction = save.faction;
  const enemyFaction: FactionId = playerFaction === 'cartago' ? 'ibero' : 'cartago';
  const meta = LEVELS_META[Math.max(0, Math.min(LEVELS_META.length - 1, level - 1))];
  const { terrain, keyPoint } = generateBattleMap(level, phaseIndex);
  const phaseType = getPhaseType(phaseIndex);

  // Instantánea previa para restaurar si pierde o en repeticiones
  const baseArmySource =
    !isReplay && phaseIndex > 0 && save.pendingPhaseArmy
      ? save.pendingPhaseArmy
      : save.army;
  const prePhaseArmySnapshot = cloneArmy(baseArmySource);

  const playerArmyActive = cloneArmy(baseArmySource).filter((u) => !u.dead && u.deployed).slice(0, BOARD_CONFIG.MAX_DEPLOYED);
  const playerSpawns = getSpawnPositions('player', playerArmyActive.length, terrain);

  const units: BattleUnit[] = [];

  playerArmyActive.forEach((au, idx) => {
    const pos = playerSpawns[idx] ?? { x: 1, y: idx % BOARD_CONFIG.ROWS };
    const stats = getUnitStatsWithRank(au.defId, au.rank, 1);
    const def = UNIT_DEFS[au.defId];
    // Todas las tropas desplegadas entran a cada batalla con la salud al completo
    const startHp = stats.maxHp;
    units.push({
      uid: au.uid,
      defId: au.defId,
      faction: playerFaction,
      owner: 'player',
      rank: au.rank,
      x: pos.x,
      y: pos.y,
      hp: startHp,
      maxHp: stats.maxHp,
      morale: MORALE_CONFIG.INITIAL,
      hasMoved: false,
      hasActed: false,
      firstStrikeReady: Boolean(def.firstStrikeBonus),
      moveLineDistance: 0,
      postAttackMovesLeft: 0,
      panicTurns: 0,
      routed: false,
      escaped: false,
      consumed: false,
      dead: false,
      kills: 0,
      damageDealt: 0,
    });
  });

  // Enemigos escalan +4 % por nivel (nivel 1 => 1.00, nivel 20 => 1.76)
  const levelScale = 1 + (level - 1) * BOARD_CONFIG.ENEMY_SCALE_PER_LEVEL;
  const enemyRoster = buildEnemyRoster(enemyFaction, level, phaseIndex);
  const enemySpawns = getSpawnPositions('enemy', enemyRoster.length, terrain);

  enemyRoster.forEach((entry, idx) => {
    const pos = enemySpawns[idx] ?? { x: BOARD_CONFIG.COLS - 2, y: idx % BOARD_CONFIG.ROWS };
    const stats = getUnitStatsWithRank(entry.defId, 0, levelScale);
    const def = UNIT_DEFS[entry.defId];
    units.push({
      uid: `enemy_${level}_${phaseIndex}_${idx}`,
      defId: entry.defId,
      faction: enemyFaction,
      owner: 'enemy',
      rank: 0,
      x: pos.x,
      y: pos.y,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      morale: MORALE_CONFIG.INITIAL,
      hasMoved: false,
      hasActed: false,
      firstStrikeReady: Boolean(def.firstStrikeBonus),
      moveLineDistance: 0,
      postAttackMovesLeft: 0,
      panicTurns: 0,
      routed: false,
      escaped: false,
      consumed: false,
      dead: false,
      isCaptain: entry.isCaptain,
      kills: 0,
      damageDealt: 0,
    });
  });

  const state: BattleState = {
    level,
    phaseIndex,
    phaseType,
    isReplay,
    playerFaction,
    enemyFaction,
    terrain,
    units,
    turn: 1,
    activeSide: 'player',
    keyPoint: phaseType === 'posicion' ? keyPoint : null,
    keyPointLabel: meta.keyPointLabel,
    keyPointHolder: null,
    keyPointHoldTurns: 0,
    status: 'active',
    logs: [],
    nextLogId: 1,
    dialogueCuesTriggered: {},
    events: [],
    prePhaseArmySnapshot,
    rngSeed: seed >>> 0,
  };

  addLog(
    state,
    'phase',
    `Nivel ${level} · ${meta.phaseTitles[phaseIndex]} (${phaseType === 'escaramuza' ? 'Eliminar vanguardia' : phaseType === 'posicion' ? `Mantener ${meta.keyPointLabel} 2 turnos` : level === 20 ? 'Derrotar al general rival' : 'Derrotar al capitán o al ejército enemigo'}).`
  );

  return state;
}

export function getUnitAt(state: BattleState, x: number, y: number): BattleUnit | undefined {
  return state.units.find((u) => isUnitActive(u) && u.x === x && u.y === y);
}

// Calcula las casillas alcanzables por movimiento (ortogonal, BFS) respetando terreno
export function getReachableTiles(state: BattleState, unit: BattleUnit, maxBudgetOverride?: number): Map<string, { x: number; y: number; cost: number; lineDist: number }> {
  const result = new Map<string, { x: number; y: number; cost: number; lineDist: number }>();
  if (!isUnitActive(unit)) return result;

  const def = UNIT_DEFS[unit.defId];
  const budget = maxBudgetOverride ?? def.mov;
  const startKey = `${unit.x},${unit.y}`;
  result.set(startKey, { x: unit.x, y: unit.y, cost: 0, lineDist: 0 });

  interface Node {
    x: number;
    y: number;
    cost: number;
    dir: string | null;
    lineDist: number;
  }

  const queue: Node[] = [{ x: unit.x, y: unit.y, cost: 0, dir: null, lineDist: 0 }];
  const bestCost = new Map<string, number>([[startKey, 0]]);
  const dirs = [
    { dx: 1, dy: 0, name: 'E' },
    { dx: -1, dy: 0, name: 'W' },
    { dx: 0, dy: 1, name: 'S' },
    { dx: 0, dy: -1, name: 'N' },
  ];

  // El carro de fuego solo carga en línea recta
  const isStraightCart = Boolean(def.isSingleUseCart) && maxBudgetOverride === undefined;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.cost >= budget) continue;

    for (const d of dirs) {
      if (isStraightCart && cur.dir !== null && cur.dir !== d.name) continue;

      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      if (!inBounds(nx, ny)) continue;

      const occupant = getUnitAt(state, nx, ny);
      // No se puede atravesar a un enemigo ni detenerse en casilla ocupada por aliado
      if (occupant && occupant.owner !== unit.owner) continue;

      const tile = state.terrain[ny][nx];
      const rule = TERRAIN_RULES[tile];
      let stepCost = def.isCavalryOrBeast ? rule.cavalryMoveCost : rule.normalMoveCost;

      let nextCost = cur.cost + stepCost;
      // Si entra a un río (no vado), gasta todo el movimiento restante
      if (rule.stopsMovement) {
        if (cur.cost >= budget) continue;
        nextCost = budget;
      }

      if (nextCost > budget) continue;

      const nextLineDist = cur.dir === d.name ? cur.lineDist + 1 : 1;
      const key = `${nx},${ny}`;
      const prev = bestCost.get(key);
      if (prev === undefined || nextCost < prev || (prev === nextCost && nextLineDist > (result.get(key)?.lineDist ?? 0))) {
        bestCost.set(key, nextCost);
        if (!occupant) {
          result.set(key, { x: nx, y: ny, cost: nextCost, lineDist: nextLineDist });
        }
        if (!rule.stopsMovement) {
          queue.push({ x: nx, y: ny, cost: nextCost, dir: d.name, lineDist: nextLineDist });
        }
      }
    }
  }

  // No devolver la casilla actual como destino de movimiento
  result.delete(startKey);
  return result;
}

// Función única de «está en rango de ataque» (usada por tablero, ataque, IA y modo automático)
// Los lanceros cartagineses y de montaña atacan también a las casillas diagonales adyacentes (8 direcciones).
export function isTargetInAttackRange(
  state: BattleState,
  attacker: BattleUnit,
  targetX: number,
  targetY: number
): boolean {
  const dx = Math.abs(attacker.x - targetX);
  const dy = Math.abs(attacker.y - targetY);
  if (dx === 0 && dy === 0) return false;
  const def = UNIT_DEFS[attacker.defId];
  if (def.canAttackDiagonal && Math.max(dx, dy) === 1) {
    return true;
  }
  const range = getEffectiveRange(attacker, state.terrain);
  return dx + dy <= range;
}

export function getAttackRangeTiles(state: BattleState, unit: BattleUnit): Set<string> {
  const tiles = new Set<string>();
  if (!isUnitActive(unit)) return tiles;
  const maxR = Math.max(getEffectiveRange(unit, state.terrain), UNIT_DEFS[unit.defId].canAttackDiagonal ? 1 : 0);
  for (let y = Math.max(0, unit.y - maxR); y <= Math.min(BOARD_CONFIG.ROWS - 1, unit.y + maxR); y++) {
    for (let x = Math.max(0, unit.x - maxR); x <= Math.min(BOARD_CONFIG.COLS - 1, unit.x + maxR); x++) {
      if (isTargetInAttackRange(state, unit, x, y)) {
        tiles.add(`${x},${y}`);
      }
    }
  }
  return tiles;
}

export function getAttackableTargets(state: BattleState, unit: BattleUnit): BattleUnit[] {
  if (!isUnitActive(unit) || unit.hasActed) return [];
  return state.units.filter((t) => {
    if (!isUnitActive(t) || t.owner === unit.owner) return false;
    return isTargetInAttackRange(state, unit, t.x, t.y);
  });
}

// Previsualización exacta de combate y modificadores
export function computeCombatPreview(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  simulatedLineDist?: number
): CombatPreview {
  const atkDef = UNIT_DEFS[attacker.defId];
  const defDef = UNIT_DEFS[defender.defId];
  const levelScaleAtk = attacker.owner === 'enemy' ? 1 + (state.level - 1) * BOARD_CONFIG.ENEMY_SCALE_PER_LEVEL : 1;
  const levelScaleDef = defender.owner === 'enemy' ? 1 + (state.level - 1) * BOARD_CONFIG.ENEMY_SCALE_PER_LEVEL : 1;

  const atkBase = getUnitStatsWithRank(attacker.defId, attacker.rank, levelScaleAtk).atq;
  const defBase = getUnitStatsWithRank(defender.defId, defender.rank, levelScaleDef).def;

  const attackModifiers: DamageModifier[] = [];
  const defenseModifiers: DamageModifier[] = [];

  let atkMult = 1;
  let defMult = 1;

  // Moral del atacante y defensor
  const atkMorale = getMoraleStateLabel(attacker.morale);
  if (atkMorale.atqMult !== 1) {
    atkMult *= atkMorale.atqMult;
    attackModifiers.push({
      label: `Moral ${atkMorale.label.toLowerCase()}`,
      value: `${Math.round((atkMorale.atqMult - 1) * 100)} % ATQ`,
      positive: false,
    });
  }

  const defMorale = getMoraleStateLabel(defender.morale);
  if (defMorale.defMult !== 1) {
    defMult *= defMorale.defMult;
    defenseModifiers.push({
      label: `Moral ${defMorale.label.toLowerCase()}`,
      value: `${Math.round((defMorale.defMult - 1) * 100)} % DEF`,
      positive: false,
    });
  }

  // Aura del general (Orisón +15 % ATQ, Amílcar +15 % DEF)
  const atkAura = isInGeneralAura(attacker, state.units);
  if (atkAura) {
    const gDef = UNIT_DEFS[atkAura.defId];
    if (gDef.auraAtqBonus) {
      atkMult *= 1 + gDef.auraAtqBonus;
      attackModifiers.push({
        label: `Aura de ${gDef.shortName}`,
        value: `+${Math.round(gDef.auraAtqBonus * 100)} % ATQ`,
        positive: true,
      });
    }
  }

  const defAura = isInGeneralAura(defender, state.units);
  if (defAura) {
    const gDef = UNIT_DEFS[defAura.defId];
    if (gDef.auraDefBonus) {
      defMult *= 1 + gDef.auraDefBonus;
      defenseModifiers.push({
        label: `Aura de ${gDef.shortName}`,
        value: `+${Math.round(gDef.auraDefBonus * 100)} % DEF`,
        positive: true,
      });
    }
  }

  // Terreno del defensor
  const defTile = state.terrain[defender.y]?.[defender.x] ?? 'llanura';
  const defRule = TERRAIN_RULES[defTile];
  if (defRule.defBonus !== 0) {
    defMult *= 1 + defRule.defBonus;
    defenseModifiers.push({
      label: defRule.label,
      value: `${defRule.defBonus > 0 ? '+' : ''}${Math.round(defRule.defBonus * 100)} % DEF`,
      positive: defRule.defBonus > 0,
    });
  }

  const isProjectile = Boolean(atkDef.isRanged) && manhattan(attacker, defender) > 1;
  if (isProjectile && defRule.rangedDefBonus > 0) {
    defMult *= 1 + defRule.rangedDefBonus;
    defenseModifiers.push({
      label: `Cobertura (${defRule.label})`,
      value: `+${Math.round(defRule.rangedDefBonus * 100)} % DEF`,
      positive: true,
    });
  }

  // Habilidad de lanceros de montaña (+25 % DEF en colina o bosque)
  if (defDef.mountainDefBonus && (defTile === 'colina' || defTile === 'bosque')) {
    defMult *= 1 + defDef.mountainDefBonus;
    defenseModifiers.push({
      label: defDef.abilityName,
      value: `+${Math.round(defDef.mountainDefBonus * 100)} % DEF`,
      positive: true,
    });
  }

  // Habilidades ofensivas por tipo de blanco
  if (atkDef.antiCavalryBeastBonus && defDef.isCavalryOrBeast) {
    atkMult *= 1 + atkDef.antiCavalryBeastBonus;
    attackModifiers.push({
      label: atkDef.abilityName,
      value: `+${Math.round(atkDef.antiCavalryBeastBonus * 100)} % vs caballería/bestia`,
      positive: true,
    });
  }

  if (atkDef.antiLightBonus && defDef.isLight) {
    atkMult *= 1 + atkDef.antiLightBonus;
    attackModifiers.push({
      label: atkDef.abilityName,
      value: `+${Math.round(atkDef.antiLightBonus * 100)} % vs ligeras`,
      positive: true,
    });
  }

  if (atkDef.antiRangedBonus && defDef.isRanged) {
    atkMult *= 1 + atkDef.antiRangedBonus;
    attackModifiers.push({
      label: atkDef.abilityName,
      value: `+${Math.round(atkDef.antiRangedBonus * 100)} % vs distancia`,
      positive: true,
    });
  }

  // Guerreros con falcata: +20 % ATQ al atacar primero
  if (atkDef.firstStrikeBonus && attacker.firstStrikeReady) {
    atkMult *= 1 + atkDef.firstStrikeBonus;
    attackModifiers.push({
      label: 'Ímpetu (primer golpe)',
      value: `+${Math.round(atkDef.firstStrikeBonus * 100)} % ATQ`,
      positive: true,
    });
  }

  // Caballería pesada: +40 % si avanza 3 casillas en línea antes de atacar
  const lineDist = simulatedLineDist ?? attacker.moveLineDistance;
  const chargeBonusActive = Boolean(atkDef.chargeLineBonus && lineDist >= 3);
  if (chargeBonusActive && atkDef.chargeLineBonus) {
    atkMult *= 1 + atkDef.chargeLineBonus;
    attackModifiers.push({
      label: 'Carga en línea (3+ cas.)',
      value: `+${Math.round(atkDef.chargeLineBonus * 100)} % ATQ`,
      positive: true,
    });
  }

  // Fórmula oficial: max(1, ATQ * modificadores - DEF * modificadores * 0.5)
  let rawDamage = Math.max(1, atkBase * atkMult - defBase * defMult * 0.5);

  // Reducción de proyectiles de escutarios (-30 %)
  if (isProjectile && defDef.projectileReduction) {
    rawDamage = Math.max(1, rawDamage * (1 - defDef.projectileReduction));
    defenseModifiers.push({
      label: 'Escudo largo',
      value: `-${Math.round(defDef.projectileReduction * 100)} % daño proyectil`,
      positive: true,
    });
  }

  const predictedDamage = Math.max(1, Math.round(rawDamage));

  // Daño en área (elefante o carro de fuego)
  const splashTargets: { uid: string; x: number; y: number; damage: number }[] = [];
  if (atkDef.areaDamage) {
    const splashFactor = atkDef.usesFire ? 0.65 : 0.45;
    for (const other of state.units) {
      if (!isUnitActive(other) || other.uid === defender.uid || other.uid === attacker.uid) continue;
      if (manhattan(other, defender) === 1) {
        // El fuego del carro afecta a cualquiera cercano; el elefante golpea a enemigos adyacentes (salvo pánico)
        if (atkDef.usesFire || other.owner !== attacker.owner || attacker.panicTurns > 0) {
          splashTargets.push({
            uid: other.uid,
            x: other.x,
            y: other.y,
            damage: Math.max(1, Math.round(predictedDamage * splashFactor)),
          });
        }
      }
    }
  }

  return {
    attackerUid: attacker.uid,
    defenderUid: defender.uid,
    predictedDamage,
    splashTargets,
    attackModifiers,
    defenseModifiers,
    evasionChance: defDef.evasionChance ?? 0,
    causesFire: Boolean(atkDef.usesFire),
    willPanicElephant: Boolean(atkDef.usesFire && defender.defId === 'elefante'),
    consumesAttacker: Boolean(atkDef.isSingleUseCart),
    defenderMoraleHit: atkDef.usesFire ? MORALE_CONFIG.HIT_BY_FIRE : 0,
    willKill: predictedDamage >= defender.hp,
    chargeBonusActive,
  };
}

export function moveUnit(state: BattleState, unitUid: string, tx: number, ty: number): boolean {
  const unit = state.units.find((u) => u.uid === unitUid);
  if (!unit || !isUnitActive(unit)) return false;

  const isPostAttack = unit.hasActed && unit.postAttackMovesLeft > 0;
  if (!isPostAttack && unit.hasMoved) return false;

  const reachable = getReachableTiles(state, unit, isPostAttack ? unit.postAttackMovesLeft : undefined);
  const dest = reachable.get(`${tx},${ty}`);
  if (!dest) return false;

  unit.x = tx;
  unit.y = ty;
  unit.moveLineDistance = dest.lineDist;
  if (isPostAttack) {
    unit.postAttackMovesLeft = 0;
    addLog(state, 'info', `${UNIT_DEFS[unit.defId].shortName} se repliega tras atacar.`);
  } else {
    unit.hasMoved = true;
  }

  // Reagrupar si estaba desbandada y entra en aura del general
  if (unit.routed && isInGeneralAura(unit, state.units)) {
    unit.routed = false;
    unit.morale = Math.max(unit.morale, 35);
    addLog(state, 'morale', `${UNIT_DEFS[unit.defId].shortName} se reagrupa al entrar en el aura del general.`);
    pushEvent(state, {
      type: 'rally',
      x: unit.x,
      y: unit.y,
      text: 'Reagrupada',
      color: '#2f6b3a',
      sound: 'rally',
    });
  }

  pushEvent(state, { type: 'move', x: tx, y: ty, text: '', sound: 'move' });
  return true;
}

function applyMoraleDelta(state: BattleState, unit: BattleUnit, delta: number, reason: string): void {
  if (!isUnitActive(unit)) return;
  const def = UNIT_DEFS[unit.defId];
  const prev = unit.morale;
  const minVal = def.isGeneral ? 1 : MORALE_CONFIG.MIN;
  unit.morale = Math.max(minVal, Math.min(MORALE_CONFIG.MAX, unit.morale + delta));

  if (unit.morale !== prev) {
    const sign = delta > 0 ? '+' : '';
    addLog(state, 'morale', `${def.shortName}: ${sign}${delta} moral (${reason}) → ${unit.morale}`);
    pushEvent(state, {
      type: 'morale',
      x: unit.x,
      y: unit.y,
      text: `${sign}${delta} Moral`,
      color: delta > 0 ? '#2f6b3a' : '#8f2424',
    });
  }

  if (unit.morale === 0 && !unit.routed && !def.isGeneral) {
    unit.routed = true;
    addLog(state, 'morale', `¡${def.shortName} cae en desbandada y huye!`);
    pushEvent(state, {
      type: 'rout',
      x: unit.x,
      y: unit.y,
      text: '¡Desbandada!',
      color: '#9b2c2c',
      sound: 'rout',
      dialogueCue: 'rout',
      faction: unit.owner === 'player' ? state.playerFaction : state.enemyFaction,
    });
  }
}

function handleUnitDeath(state: BattleState, victim: BattleUnit, killer: BattleUnit | null): void {
  victim.hp = 0;
  victim.dead = true;
  const vDef = UNIT_DEFS[victim.defId];

  addLog(state, 'combat', `¡${vDef.name} ha sido derrotada!`);
  pushEvent(state, {
    type: 'kill',
    x: victim.x,
    y: victim.y,
    text: '¡Baja!',
    color: '#7a1717',
    sound: 'kill',
  });

  if (killer && isUnitActive(killer)) {
    killer.kills += 1;
    applyMoraleDelta(state, killer, MORALE_CONFIG.KILL_ENEMY, 'elimina un enemigo');
  }

  // Moral -10 a aliados adyacentes del caído
  for (const ally of state.units) {
    if (!isUnitActive(ally) || ally.owner !== victim.owner || ally.uid === victim.uid) continue;
    if (manhattan(ally, victim) === 1) {
      applyMoraleDelta(state, ally, MORALE_CONFIG.ALLY_ADJACENT_DIED, 'muere un aliado adyacente');
    }
  }
}

export function performAttack(
  state: BattleState,
  attackerUid: string,
  defenderUid: string,
  bypassPanicCheck = false
): CombatPreview | null {
  const attacker = state.units.find((u) => u.uid === attackerUid);
  const defender = state.units.find((u) => u.uid === defenderUid);
  if (!attacker || !defender || !isUnitActive(attacker) || !isUnitActive(defender)) return null;
  if (attacker.hasActed) return null;
  if (!bypassPanicCheck && attacker.owner === defender.owner) return null;

  if (!isTargetInAttackRange(state, attacker, defender.x, defender.y)) return null;

  const preview = computeCombatPreview(state, attacker, defender);
  const atkDef = UNIT_DEFS[attacker.defId];
  const defDef = UNIT_DEFS[defender.defId];

  attacker.hasActed = true;
  attacker.firstStrikeReady = false;
  attacker.moveLineDistance = 0;

  // Comprobación de evasión (caetratos 25 %)
  const evaded = preview.evasionChance > 0 && nextRand(state) < preview.evasionChance;

  if (evaded) {
    addLog(state, 'combat', `${defDef.shortName} evade el ataque de ${atkDef.shortName}.`);
    pushEvent(state, {
      type: 'evade',
      x: defender.x,
      y: defender.y,
      text: '¡Evade!',
      color: '#234e69',
      sound: 'move',
    });
  } else {
    defender.hp = Math.max(0, defender.hp - preview.predictedDamage);
    defender.lastHitAt = Date.now();
    attacker.damageDealt += preview.predictedDamage;
    addLog(
      state,
      atkDef.usesFire ? 'fire' : 'combat',
      `${atkDef.shortName} golpea a ${defDef.shortName} por ${preview.predictedDamage} de daño${preview.causesFire ? ' (¡fuego!)' : ''}.`
    );
    pushEvent(state, {
      type: preview.causesFire ? 'fire' : 'damage',
      x: defender.x,
      y: defender.y,
      text: `-${preview.predictedDamage}`,
      color: preview.causesFire ? '#d9531e' : '#a12626',
      sound: preview.causesFire ? 'fire' : atkDef.isRanged ? 'ranged' : 'melee',
    });

    // Efectos de fuego (moral -15 y pánico de elefante)
    if (preview.causesFire && defender.hp > 0) {
      applyMoraleDelta(state, defender, MORALE_CONFIG.HIT_BY_FIRE, 'recibe fuego');
      if (defender.defId === 'elefante') {
        defender.panicTurns = MORALE_CONFIG.ELEPHANT_PANIC_TURNS;
        addLog(state, 'panic', `¡El elefante entra en pánico durante 2 turnos por el fuego!`);
        pushEvent(state, {
          type: 'panic',
          x: defender.x,
          y: defender.y,
          text: '¡Pánico!',
          color: '#c96f12',
          sound: 'panic',
          dialogueCue: 'elephant_panic',
          faction: defender.owner === 'player' ? state.playerFaction : state.enemyFaction,
        });
      }
    }

    // Aviso si el general está en peligro (<45 % HP)
    if (defDef.isGeneral && defender.hp > 0 && defender.hp / defender.maxHp < 0.45) {
      pushEvent(state, {
        type: 'dialogue',
        text: 'General en peligro',
        dialogueCue: 'general_danger',
        faction: defender.owner === 'player' ? state.playerFaction : state.enemyFaction,
      });
    }

    if (defender.hp <= 0) {
      handleUnitDeath(state, defender, attacker);
    }

    // Aplicar daño en área
    for (const splash of preview.splashTargets) {
      const target = state.units.find((u) => u.uid === splash.uid);
      if (!target || !isUnitActive(target)) continue;
      target.hp = Math.max(0, target.hp - splash.damage);
      target.lastHitAt = Date.now();
      attacker.damageDealt += splash.damage;
      addLog(
        state,
        atkDef.usesFire ? 'fire' : 'combat',
        `Daño en área: ${UNIT_DEFS[target.defId].shortName} recibe ${splash.damage}.`
      );
      pushEvent(state, {
        type: atkDef.usesFire ? 'fire' : 'damage',
        x: target.x,
        y: target.y,
        text: `-${splash.damage}`,
        color: atkDef.usesFire ? '#d9531e' : '#a12626',
      });
      if (atkDef.usesFire && target.hp > 0) {
        applyMoraleDelta(state, target, MORALE_CONFIG.HIT_BY_FIRE, 'fuego en área');
        if (target.defId === 'elefante') {
          target.panicTurns = MORALE_CONFIG.ELEPHANT_PANIC_TURNS;
          addLog(state, 'panic', `¡El elefante entra en pánico durante 2 turnos por el fuego en área!`);
          pushEvent(state, {
            type: 'panic',
            x: target.x,
            y: target.y,
            text: '¡Pánico!',
            color: '#c96f12',
            sound: 'panic',
            dialogueCue: 'elephant_panic',
            faction: target.owner === 'player' ? state.playerFaction : state.enemyFaction,
          });
        }
      }
      if (target.hp <= 0) {
        handleUnitDeath(state, target, attacker);
      }
    }
  }

  // Carro de bueyes incendiado: se consume al impactar (no cuenta como baja)
  if (atkDef.isSingleUseCart) {
    attacker.consumed = true;
    attacker.hp = 0;
    addLog(state, 'fire', `${atkDef.shortName} se consume en llamas tras el impacto.`);
  } else if (atkDef.postAttackMove && isUnitActive(attacker)) {
    attacker.postAttackMovesLeft = atkDef.postAttackMove;
  }

  checkBattleOutcome(state);
  return preview;
}

// Revisa si una unidad está flanqueada (enemigos en 2 lados opuestos o >= 3 lados)
export function isUnitFlanked(state: BattleState, unit: BattleUnit): boolean {
  const n = state.units.some((e) => isUnitActive(e) && e.owner !== unit.owner && e.x === unit.x && e.y === unit.y - 1);
  const s = state.units.some((e) => isUnitActive(e) && e.owner !== unit.owner && e.x === unit.x && e.y === unit.y + 1);
  const w = state.units.some((e) => isUnitActive(e) && e.owner !== unit.owner && e.x === unit.x - 1 && e.y === unit.y);
  const e = state.units.some((e) => isUnitActive(e) && e.owner !== unit.owner && e.x === unit.x + 1 && e.y === unit.y);
  const count = (n ? 1 : 0) + (s ? 1 : 0) + (w ? 1 : 0) + (e ? 1 : 0);
  return count >= 3 || (n && s) || (w && e);
}

// Revisión de moral y comportamiento automático al inicio del turno de un bando
export function processTurnStart(state: BattleState, side: 'player' | 'enemy'): void {
  const activeAll = state.units.filter(isUnitActive);
  const sideUnits = activeAll.filter((u) => u.owner === side);
  const enemyUnits = activeAll.filter((u) => u.owner !== side);

  for (const unit of sideUnits) {
    unit.hasMoved = false;
    unit.hasActed = false;
    unit.moveLineDistance = 0;
    unit.postAttackMovesLeft = 0;

    const def = UNIT_DEFS[unit.defId];

    // Flanqueo
    if (isUnitFlanked(state, unit)) {
      const penalty = Math.round(MORALE_CONFIG.FLANKED * (def.flankMoraleFactor ?? 1));
      applyMoraleDelta(state, unit, penalty, def.flankMoraleFactor ? 'flanqueo (Línea firme)' : 'flanqueada');
    }

    // Inferioridad local 3 a 1 (radio Manhattan 2, contando la propia unidad)
    const localAllies = activeAll.filter((u) => u.owner === side && manhattan(u, unit) <= 2).length;
    const localEnemies = activeAll.filter((u) => u.owner !== side && manhattan(u, unit) <= 2).length;
    if (localEnemies >= localAllies * 3) {
      applyMoraleDelta(state, unit, MORALE_CONFIG.LOCAL_OUTNUMBERED_3_TO_1, 'inferioridad local 3 a 1');
    }

    // Inferioridad global 3 a 1
    if (sideUnits.length > 0 && enemyUnits.length >= sideUnits.length * 3) {
      applyMoraleDelta(state, unit, MORALE_CONFIG.GLOBAL_OUTNUMBERED_3_TO_1, 'inferioridad global 3 a 1');
    }

    // Aura del general (+15 moral)
    const auraGen = isInGeneralAura(unit, state.units);
    if (auraGen) {
      applyMoraleDelta(state, unit, MORALE_CONFIG.GENERAL_AURA, `aura de ${UNIT_DEFS[auraGen.defId].shortName}`);
      if (unit.routed && unit.morale > 0) {
        unit.routed = false;
        addLog(state, 'morale', `${def.shortName} recupera el ánimo y deja de huir.`);
        pushEvent(state, { type: 'rally', x: unit.x, y: unit.y, text: 'Reagrupada', color: '#2f6b3a', sound: 'rally' });
      }
    }

    // Sin enemigos adyacentes (+5 moral)
    const hasAdjEnemy = enemyUnits.some((e) => manhattan(e, unit) === 1);
    if (!hasAdjEnemy) {
      applyMoraleDelta(state, unit, MORALE_CONFIG.NO_ADJACENT_ENEMIES, 'sin enemigos adyacentes');
    }

    // Desbandada: huye hacia su borde sin control
    if (unit.routed && !def.isGeneral && isUnitActive(unit)) {
      const targetEdgeX = side === 'player' ? 0 : BOARD_CONFIG.COLS - 1;
      if (unit.x === targetEdgeX) {
        unit.escaped = true;
        addLog(state, 'morale', `${def.shortName} abandona el campo de batalla en desbandada (no muere).`);
        pushEvent(state, { type: 'escape', x: unit.x, y: unit.y, text: 'Huye del campo', color: '#6b4c2e' });
      } else {
        const dir = side === 'player' ? -1 : 1;
        let destX = unit.x;
        for (let step = 1; step <= Math.min(2, def.mov); step++) {
          const nx = unit.x + dir * step;
          if (!inBounds(nx, unit.y)) break;
          if (!getUnitAt(state, nx, unit.y)) destX = nx;
          else break;
        }
        unit.x = destX;
        if (unit.x === targetEdgeX) {
          unit.escaped = true;
          addLog(state, 'morale', `${def.shortName} sale del tablero en desbandada (sobrevive).`);
          pushEvent(state, { type: 'escape', x: unit.x, y: unit.y, text: 'Huye del campo', color: '#6b4c2e' });
        }
      }
      unit.hasMoved = true;
      unit.hasActed = true;
    }

    // Elefante en pánico: se mueve al azar y ataca a cualquiera adyacente
    if (unit.panicTurns > 0 && isUnitActive(unit)) {
      unit.panicTurns -= 1;
      const reach = Array.from(getReachableTiles(state, unit).values());
      if (reach.length > 0) {
        const pick = reach[Math.floor(nextRand(state) * reach.length)];
        unit.x = pick.x;
        unit.y = pick.y;
      }
      const adjAny = state.units.filter((t) => isUnitActive(t) && t.uid !== unit.uid && manhattan(t, unit) === 1);
      if (adjAny.length > 0) {
        const victim = adjAny[Math.floor(nextRand(state) * adjAny.length)];
        addLog(state, 'panic', `¡El elefante en pánico arremete contra ${UNIT_DEFS[victim.defId].shortName}!`);
        performAttack(state, unit.uid, victim.uid, true);
      } else {
        addLog(state, 'panic', `El elefante corre desbocado por el campo (${unit.panicTurns} turnos restantes).`);
      }
      unit.hasMoved = true;
      unit.hasActed = true;
    }
  }

  checkBattleOutcome(state);
}

// Comprueba el control del punto clave en Fase 2
function updateKeyPointControl(state: BattleState): void {
  if (state.phaseType !== 'posicion' || !state.keyPoint) return;
  const occupant = getUnitAt(state, state.keyPoint.x, state.keyPoint.y);

  if (occupant && occupant.owner === 'player') {
    if (state.keyPointHolder === 'player') {
      state.keyPointHoldTurns += 1;
    } else {
      state.keyPointHolder = 'player';
      state.keyPointHoldTurns = 1;
    }
    addLog(
      state,
      'objective',
      `Punto clave «${state.keyPointLabel}» bajo control (${state.keyPointHoldTurns}/${BOARD_CONFIG.HOLD_KEY_POINT_TURNS} turnos).`
    );
    pushEvent(state, {
      type: 'hold',
      x: state.keyPoint.x,
      y: state.keyPoint.y,
      text: `${state.keyPointHoldTurns}/${BOARD_CONFIG.HOLD_KEY_POINT_TURNS}`,
      color: '#2f6b3a',
    });
  } else if (occupant && occupant.owner === 'enemy') {
    state.keyPointHolder = 'enemy';
    state.keyPointHoldTurns = 0;
  } else if (!occupant && state.keyPointHolder === 'player') {
    state.keyPointHolder = null;
    state.keyPointHoldTurns = 0;
  }
}

export function endCurrentTurn(state: BattleState): void {
  if (state.status !== 'active') return;

  if (state.activeSide === 'player') {
    state.activeSide = 'enemy';
    processTurnStart(state, 'enemy');
  } else {
    state.activeSide = 'player';
    state.turn += 1;
    updateKeyPointControl(state);
    checkBattleOutcome(state);
    if (state.status === 'active') {
      processTurnStart(state, 'player');
    }
  }
}

export function checkBattleOutcome(state: BattleState): void {
  if (state.status !== 'active') return;

  const playerGeneral = state.units.find((u) => u.owner === 'player' && UNIT_DEFS[u.defId].isGeneral);
  if (playerGeneral && (playerGeneral.dead || playerGeneral.hp <= 0)) {
    state.status = 'defeat';
    state.defeatReason = `${UNIT_DEFS[playerGeneral.defId].name} ha caído en combate.`;
    addLog(state, 'phase', `Derrota: ${state.defeatReason}`);
    return;
  }

  const playerActive = state.units.filter((u) => u.owner === 'player' && isUnitActive(u));
  if (playerActive.length === 0) {
    state.status = 'defeat';
    state.defeatReason = 'Todas tus unidades han quedado fuera de combate.';
    addLog(state, 'phase', `Derrota: ${state.defeatReason}`);
    return;
  }

  const enemyActive = state.units.filter((u) => u.owner === 'enemy' && isUnitActive(u));

  // Fase 2: mantener punto clave 2 turnos
  if (state.phaseType === 'posicion' && state.keyPointHoldTurns >= BOARD_CONFIG.HOLD_KEY_POINT_TURNS) {
    state.status = 'victory';
    state.victoryReason = `Has asegurado «${state.keyPointLabel}» durante ${BOARD_CONFIG.HOLD_KEY_POINT_TURNS} turnos.`;
    addLog(state, 'phase', `¡Victoria! ${state.victoryReason}`);
    return;
  }

  // Fase 3: derrotar al capitán / general rival o a todo su ejército
  if (state.phaseType === 'batalla') {
    const captain = state.units.find((u) => u.owner === 'enemy' && u.isCaptain);
    if (captain && (captain.dead || captain.escaped || captain.hp <= 0)) {
      state.status = 'victory';
      state.victoryReason =
        state.level === 20
          ? `${UNIT_DEFS[captain.defId].name} ha sido derrotado en Helike.`
          : `El capitán enemigo (${UNIT_DEFS[captain.defId].shortName}) ha caído.`;
      addLog(state, 'phase', `¡Victoria! ${state.victoryReason}`);
      return;
    }
  }

  if (enemyActive.length === 0) {
    state.status = 'victory';
    state.victoryReason = 'Has derrotado a todas las fuerzas enemigas.';
    addLog(state, 'phase', `¡Victoria! ${state.victoryReason}`);
  }
}

// Aplica los resultados de una batalla al archivo de guardado del bando
export function applyBattleResultToSave(
  save: FactionSave,
  battle: BattleState,
  wasAuto: boolean
): {
  updatedSave: FactionSave;
  levelCompleted: boolean;
  coinsEarned: number;
  casualties: number;
  revivedUnitName: string | null;
  fallenChoices: ArmyUnit[];
} {
  const next: FactionSave = {
    ...save,
    army: cloneArmy(save.army),
    stats: { ...save.stats },
    completedLevels: [...save.completedLevels],
  };

  if (battle.status === 'defeat') {
    next.stats.defeats += 1;
    // En derrota se restaura el estado que tenía el ejército al empezar la fase
    if (!battle.isReplay) {
      next.pendingPhaseArmy = cloneArmy(battle.prePhaseArmySnapshot);
    }
    return { updatedSave: next, levelCompleted: false, coinsEarned: 0, casualties: 0, revivedUnitName: null, fallenChoices: [] };
  }

  // Victoria
  next.stats.victories += 1;
  next.stats.phasesCompleted += 1;
  if (wasAuto) next.stats.autoWins += 1;

  // Calcular bajas y actualizar estadísticas (en repetición no se conservan heridas ni bajas)
  let casualties = 0;
  const battleUnitByUid = new Map(battle.units.map((u) => [u.uid, u]));
  const updatedArmy = cloneArmy(battle.isReplay ? next.army : battle.prePhaseArmySnapshot);

  for (const au of updatedArmy) {
    const bu = battleUnitByUid.get(au.uid);
    if (!bu) continue;
    au.kills += bu.kills;
    au.damageDealt += bu.damageDealt;
    au.battles += 1;
    next.stats.totalKills += bu.kills;

    if (!battle.isReplay) {
      const def = UNIT_DEFS[au.defId];
      // Carro de un solo uso vuelve en la fase siguiente y no cuenta como baja
      if (def.isSingleUseCart) {
        au.dead = false;
        au.hp = au.maxHp;
      } else if (bu.dead || bu.hp <= 0) {
        au.dead = true;
        au.hp = 0;
        casualties += 1;
        next.stats.totalLosses += 1;
      } else {
        // Las tropas supervivientes recuperan la salud al completo tras vencer
        au.dead = false;
        au.hp = au.maxHp;
      }
    }
  }

  // Asegurar que ninguna unidad viva (de fases anteriores) quede herida
  if (!battle.isReplay) {
    for (const au of updatedArmy) {
      if (!au.dead) au.hp = au.maxHp;
    }
    next.army = updatedArmy;
  }

  // El general siempre se recupera y cura gratis tras vencer
  let revivedUnitName: string | null = null;
  let fallenChoices: ArmyUnit[] = [];
  if (!battle.isReplay) {
    const genInfo = FACTION_INFO[next.faction];
    const genUnit = next.army.find((u) => u.defId === genInfo.generalId);
    if (genUnit) {
      genUnit.dead = false;
      genUnit.hp = genUnit.maxHp;
      genUnit.deployed = true;
    }

    // Recuperar al menos 1 tropa caída gratis tras cada fase ganada:
    // si solo hay 1, vuelve automáticamente; si hay varias, el jugador puede elegir cuál
    const fallen = next.army.filter((u) => u.dead && !UNIT_DEFS[u.defId].isSingleUseCart && !UNIT_DEFS[u.defId].isGeneral);
    if (fallen.length === 1) {
      const chosen = fallen[0];
      chosen.dead = false;
      chosen.hp = chosen.maxHp;
      const deployedCount = next.army.filter((u) => !u.dead && u.deployed).length;
      if (deployedCount < BOARD_CONFIG.MAX_DEPLOYED) {
        chosen.deployed = true;
      }
      revivedUnitName = UNIT_DEFS[chosen.defId].name;
    } else if (fallen.length > 1) {
      fallenChoices = cloneArmy(fallen);
    }
  }

  const isFinalPhase = battle.phaseIndex === 2;
  let coinsEarned = 0;
  let levelCompleted = false;

  if (battle.isReplay) {
    if (isFinalPhase) {
      levelCompleted = true;
      coinsEarned = Math.round(
        (ECONOMY_CONFIG.LEVEL_REWARD_BASE + ECONOMY_CONFIG.LEVEL_REWARD_PER_LEVEL * battle.level) *
          ECONOMY_CONFIG.REPLAY_REWARD_FACTOR
      );
      next.coins += coinsEarned;
    }
    return { updatedSave: next, levelCompleted, coinsEarned, casualties: 0, revivedUnitName: null, fallenChoices: [] };
  }

  if (isFinalPhase) {
    levelCompleted = true;
    coinsEarned = ECONOMY_CONFIG.LEVEL_REWARD_BASE + ECONOMY_CONFIG.LEVEL_REWARD_PER_LEVEL * battle.level;
    next.coins += coinsEarned;
    if (!next.completedLevels.includes(battle.level)) {
      next.completedLevels.push(battle.level);
    }
    next.lastCompletedLevel = battle.level;
    next.pendingPhaseArmy = null;
    next.shopOpen = true;
    next.currentPhase = 0;
    if (battle.level < BOARD_CONFIG.MAX_LEVEL) {
      next.currentLevel = Math.max(next.currentLevel, battle.level + 1);
      next.highestUnlockedLevel = Math.max(next.highestUnlockedLevel, battle.level + 1);
    } else {
      next.campaignFinished = true;
    }
    return { updatedSave: ensurePlayableArmy(next), levelCompleted, coinsEarned, casualties, revivedUnitName, fallenChoices };
  } else {
    next.currentLevel = battle.level;
    next.currentPhase = (battle.phaseIndex + 1) as 0 | 1 | 2;
    next.pendingPhaseArmy = cloneArmy(next.army);
    next.shopOpen = false;
    return { updatedSave: next, levelCompleted: false, coinsEarned: 0, casualties, revivedUnitName, fallenChoices };
  }
}

// Recupera gratis una tropa caída elegida tras ganar una fase
export function reviveUnitForFree(save: FactionSave, uid: string): FactionSave | null {
  const unit = save.army.find((u) => u.uid === uid);
  if (!unit || !unit.dead) return null;
  const army = cloneArmy(save.army);
  const target = army.find((u) => u.uid === uid)!;
  target.dead = false;
  target.hp = target.maxHp;
  const deployedCount = army.filter((u) => !u.dead && u.deployed && u.uid !== uid).length;
  if (deployedCount < BOARD_CONFIG.MAX_DEPLOYED) {
    target.deployed = true;
  }
  const pendingPhaseArmy = save.pendingPhaseArmy ? cloneArmy(army) : null;
  return { ...save, army, pendingPhaseArmy };
}

// ---------- Economía de tienda ----------
export function getHealCost(unit: ArmyUnit): number {
  if (unit.dead || unit.hp >= unit.maxHp) return 0;
  const def = UNIT_DEFS[unit.defId];
  if (def.isGeneral || def.isSingleUseCart) return 0;
  const missingRatio = (unit.maxHp - unit.hp) / unit.maxHp;
  return Math.max(1, Math.round(def.price * ECONOMY_CONFIG.HEAL_MAX_COST_FACTOR * missingRatio));
}

export function getRecoverCost(unit: ArmyUnit): number {
  if (!unit.dead) return 0;
  const def = UNIT_DEFS[unit.defId];
  if (def.isGeneral || def.isSingleUseCart) return 0;
  return Math.round(def.price * ECONOMY_CONFIG.RECOVER_COST_FACTOR);
}

export function getUpgradeCost(unit: ArmyUnit): number | null {
  if (unit.dead || unit.rank >= ECONOMY_CONFIG.MAX_RANK) return null;
  const def = UNIT_DEFS[unit.defId];
  if (def.isSingleUseCart) return null;
  return ECONOMY_CONFIG.RANK_COSTS[unit.rank];
}

export function buyUnit(save: FactionSave, defId: UnitId): FactionSave | null {
  const def = UNIT_DEFS[defId];
  if (!def || def.faction !== save.faction || def.price <= 0 || save.coins < def.price) return null;
  const deployedCount = save.army.filter((u) => !u.dead && u.deployed).length;
  const newUnit = createArmyUnit(defId, save.uidCounter, deployedCount < BOARD_CONFIG.MAX_DEPLOYED);
  return {
    ...save,
    coins: save.coins - def.price,
    uidCounter: save.uidCounter + 1,
    army: [...cloneArmy(save.army), newUnit],
  };
}

export function recoverUnit(save: FactionSave, uid: string): FactionSave | null {
  const unit = save.army.find((u) => u.uid === uid);
  if (!unit || !unit.dead) return null;
  const cost = getRecoverCost(unit);
  if (save.coins < cost) return null;
  const army = cloneArmy(save.army);
  const target = army.find((u) => u.uid === uid)!;
  target.dead = false;
  target.hp = target.maxHp;
  return { ...save, coins: save.coins - cost, army };
}

export function healUnit(save: FactionSave, uid: string): FactionSave | null {
  const unit = save.army.find((u) => u.uid === uid);
  if (!unit || unit.dead || unit.hp >= unit.maxHp) return null;
  const cost = getHealCost(unit);
  if (save.coins < cost) return null;
  const army = cloneArmy(save.army);
  const target = army.find((u) => u.uid === uid)!;
  target.hp = target.maxHp;
  return { ...save, coins: save.coins - cost, army };
}

export function upgradeUnit(save: FactionSave, uid: string): FactionSave | null {
  const unit = save.army.find((u) => u.uid === uid);
  if (!unit || unit.dead) return null;
  const cost = getUpgradeCost(unit);
  if (cost === null || save.coins < cost) return null;
  const army = cloneArmy(save.army);
  const target = army.find((u) => u.uid === uid)!;
  target.rank += 1;
  const newStats = getUnitStatsWithRank(target.defId, target.rank, 1);
  const hpGain = newStats.maxHp - target.maxHp;
  target.maxHp = newStats.maxHp;
  target.hp = Math.min(target.maxHp, target.hp + hpGain);
  return { ...save, coins: save.coins - cost, army };
}

export function toggleDeployUnit(save: FactionSave, uid: string): FactionSave | null {
  const unit = save.army.find((u) => u.uid === uid);
  if (!unit || unit.dead) return null;
  const def = UNIT_DEFS[unit.defId];
  if (def.isGeneral) return null; // El general siempre despliega
  const deployedCount = save.army.filter((u) => !u.dead && u.deployed).length;
  if (!unit.deployed && deployedCount >= BOARD_CONFIG.MAX_DEPLOYED) return null;

  const army = cloneArmy(save.army);
  const target = army.find((u) => u.uid === uid)!;
  target.deployed = !target.deployed;
  return { ...save, army };
}

export function rollEnergyRefund(seed?: number): boolean {
  const r = seed !== undefined ? seed : Math.random();
  return r < ENERGY_CONFIG.REFUND_CHANCE;
}

// Victoria asegurada en niveles ya completados (2 energía por fase, 6 el nivel entero).
// Sin combate, sin bajas ni heridas; cobra recompensa de repetición (1/3 por fase) con tirada del 10 %.
export function applyGuaranteedVictory(
  save: FactionSave,
  level: number,
  mode: 'phase' | 'level',
  energyAvailable: number,
  refundFn: () => boolean = () => rollEnergyRefund()
): {
  updatedSave: FactionSave;
  energySpent: number;
  energyRefunded: number;
  netEnergy: number;
  coinsEarned: number;
  phasesWon: number;
  refundRolls: boolean[];
} | null {
  if (!save.completedLevels.includes(level)) return null;
  const phasesWon = mode === 'level' ? BOARD_CONFIG.PHASES_PER_LEVEL : 1;
  const energySpent = phasesWon * ENERGY_CONFIG.GUARANTEED_VICTORY_COST_PER_PHASE;
  if (energyAvailable < energySpent) return null;

  const fullReplayReward = Math.round(
    (ECONOMY_CONFIG.LEVEL_REWARD_BASE + ECONOMY_CONFIG.LEVEL_REWARD_PER_LEVEL * level) *
      ECONOMY_CONFIG.REPLAY_REWARD_FACTOR
  );
  const coinsEarned = mode === 'level' ? fullReplayReward : Math.round(fullReplayReward / BOARD_CONFIG.PHASES_PER_LEVEL);

  const refundRolls: boolean[] = [];
  let energyRefunded = 0;
  for (let i = 0; i < phasesWon; i++) {
    const ok = refundFn();
    refundRolls.push(ok);
    if (ok) energyRefunded += 1;
  }

  const updatedSave: FactionSave = {
    ...save,
    coins: save.coins + coinsEarned,
    army: cloneArmy(save.army),
    stats: {
      ...save.stats,
      victories: save.stats.victories + phasesWon,
      phasesCompleted: save.stats.phasesCompleted + phasesWon,
      autoWins: save.stats.autoWins + phasesWon,
    },
  };

  return {
    updatedSave,
    energySpent,
    energyRefunded,
    netEnergy: energyAvailable - energySpent + energyRefunded,
    coinsEarned,
    phasesWon,
    refundRolls,
  };
}
