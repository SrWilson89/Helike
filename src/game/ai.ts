// =============================================================================
// IA táctica compartida por el enemigo y el modo automático
// Evalúa flanqueo, terreno, protección del general y carros de fuego vs elefantes
// =============================================================================

import { TERRAIN_RULES, UNIT_DEFS } from './config';
import {
  cloneBattleState,
  computeCombatPreview,
  endCurrentTurn,
  getAttackableTargets,
  getEffectiveRange,
  getReachableTiles,
  isInGeneralAura,
  isTargetInAttackRange,
  isUnitActive,
  isUnitFlanked,
  manhattan,
  moveUnit,
  performAttack,
} from './rules';
import { BattleState, BattleUnit } from './types';

export interface AiAction {
  unitUid: string;
  moveTo: { x: number; y: number } | null;
  attackTargetUid: string | null;
  postAttackMoveTo?: { x: number; y: number } | null;
}

export function chooseBestActionForUnit(state: BattleState, unit: BattleUnit): AiAction | null {
  if (!isUnitActive(unit) || unit.routed || unit.panicTurns > 0) return null;
  if (unit.hasMoved && unit.hasActed) return null;

  const def = UNIT_DEFS[unit.defId];
  const enemies = state.units.filter((u) => isUnitActive(u) && u.owner !== unit.owner);
  if (enemies.length === 0) return null;

  const allies = state.units.filter((u) => isUnitActive(u) && u.owner === unit.owner && u.uid !== unit.uid);
  const ownGeneral = allies.find((u) => UNIT_DEFS[u.defId].isGeneral);
  const enemyGeneral = enemies.find((u) => UNIT_DEFS[u.defId].isGeneral || u.isCaptain);

  // Candidatos de posición (actual + alcanzables si aún no ha movido)
  const positions: { x: number; y: number; lineDist: number }[] = [
    { x: unit.x, y: unit.y, lineDist: unit.moveLineDistance },
  ];
  if (!unit.hasMoved) {
    const reach = getReachableTiles(state, unit);
    for (const v of reach.values()) {
      positions.push({ x: v.x, y: v.y, lineDist: v.lineDist });
    }
  }

  let bestScore = -Infinity;
  let bestAction: AiAction | null = null;

  for (const pos of positions) {
    const tile = state.terrain[pos.y][pos.x];
    const tileRule = TERRAIN_RULES[tile];

    // Valor posicional base
    let posScore = 0;

    // Usar terreno defensivo (especialmente lanceros de montaña y distancia en colina)
    posScore += tileRule.defBonus * 26;
    if (def.isRanged && tile === 'colina') posScore += 18;
    if (def.mountainDefBonus && (tile === 'colina' || tile === 'bosque')) posScore += 20;
    if (tile === 'bosque' && def.isRanged) posScore += 10;

    // Proteger al general o mantenerse en su aura
    if (def.isGeneral) {
      // El general evita quedarse expuesto o flanqueado
      const closeEnemies = enemies.filter((e) => manhattan(e, pos) <= 1).length;
      posScore -= closeEnemies * 14;
      if (unit.hp < unit.maxHp * 0.5) posScore -= closeEnemies * 20;
    } else if (ownGeneral && manhattan(pos, ownGeneral) <= 2) {
      posScore += 10;
    }

    // Fase 2 (posición): si es jugador en modo auto, buscar y mantener el punto clave; si enemigo, disputarlo
    if (state.phaseType === 'posicion' && state.keyPoint) {
      const distKey = manhattan(pos, state.keyPoint);
      if (unit.owner === 'player') {
        posScore += (12 - distKey) * 4.5;
        if (distKey === 0) posScore += 32;
      } else {
        posScore += (12 - distKey) * 2.8;
        if (distKey === 0) posScore += 18;
      }
    }

    // Simular unidad en esa posición para calcular alcance y ataques
    const simUnit: BattleUnit = { ...unit, x: pos.x, y: pos.y, moveLineDistance: pos.lineDist };
    const effectiveRange = getEffectiveRange(simUnit, state.terrain);
    const attackable = unit.hasActed
      ? []
      : enemies.filter((e) => isTargetInAttackRange(state, simUnit, e.x, e.y));

    if (attackable.length > 0) {
      for (const target of attackable) {
        const targetDef = UNIT_DEFS[target.defId];
        const preview = computeCombatPreview(state, simUnit, target, pos.lineDist);

        let score = posScore + preview.predictedDamage * 1.4;

        // Priorizar rematar enemigos
        if (preview.willKill) score += 42;

        // Daño en área
        for (const sp of preview.splashTargets) {
          const spUnit = state.units.find((u) => u.uid === sp.uid);
          if (!spUnit) continue;
          if (spUnit.owner !== unit.owner) {
            score += sp.damage * 1.1;
            if (def.usesFire && spUnit.defId === 'elefante') score += 55;
          } else {
            score -= sp.damage * 0.9; // Evitar fuego amigo
          }
        }

        // Prioridad táctica: lanzar carro incendiado contra elefantes (propio y rival)
        if (def.isSingleUseCart) {
          if (target.defId === 'elefante') {
            score += 95;
          } else if (targetDef.isGeneral) {
            score += 50;
          } else if (preview.splashTargets.length > 0) {
            score += preview.splashTargets.length * 22;
          } else {
            // No desperdiciar carro en un blanco débil aislado
            score -= 22;
          }
        }

        // Evitar exponer al general frente a lanceros/elefantes si no mata
        if (def.isGeneral && !preview.willKill && target.hp > target.maxHp * 0.4) {
          score -= 10;
        }

        // Flanqueo: premiar colocarse en lado opuesto de un enemigo ya trabado con otro aliado
        const wouldFlank = isUnitFlanked(
          {
            ...state,
            units: state.units.map((u) => (u.uid === unit.uid ? simUnit : u)),
          },
          target
        );
        if (wouldFlank) score += 24;

        // Bonus por cargar a capitán / general enemigo
        if (target.isCaptain || targetDef.isGeneral) score += 28;

        // Caballería ligera busca tropas a distancia
        if (def.antiRangedBonus && targetDef.isRanged) score += 20;

        // Distancia preferida para unidades a distancia (mantener distancia)
        if (def.isRanged) {
          const dist = manhattan(pos, target);
          if (dist === 1) score -= 18;
          else score += dist * 5;
        }

        // Preferir no recibir fuego si ya está en aura
        if (isInGeneralAura(simUnit, state.units)) score += 6;

        if (score > bestScore) {
          bestScore = score;
          bestAction = {
            unitUid: unit.uid,
            moveTo: pos.x !== unit.x || pos.y !== unit.y ? { x: pos.x, y: pos.y } : null,
            attackTargetUid: target.uid,
          };
        }
      }
    } else {
      // Sin ataque inmediato: avanzar inteligentemente hacia el mejor objetivo
      let targetFocus = enemyGeneral ?? enemies[0];
      let bestDist = Infinity;

      for (const e of enemies) {
        let d = manhattan(pos, e);
        // Carros buscan elefantes primero
        if (def.isSingleUseCart && e.defId === 'elefante') d -= 5;
        if (def.antiCavalryBeastBonus && UNIT_DEFS[e.defId].isCavalryOrBeast) d -= 2;
        if (def.antiRangedBonus && UNIT_DEFS[e.defId].isRanged) d -= 2;
        if (d < bestDist) {
          bestDist = d;
          targetFocus = e;
        }
      }

      const distToTarget = manhattan(pos, targetFocus);
      let score = posScore - distToTarget * 5.2;

      // Distancia ideal para hostigadores
      if (def.isRanged && distToTarget <= effectiveRange + 1 && distToTarget >= 2) {
        score += 12;
      }

      if (score > bestScore) {
        bestScore = score;
        bestAction = {
          unitUid: unit.uid,
          moveTo: pos.x !== unit.x || pos.y !== unit.y ? { x: pos.x, y: pos.y } : null,
          attackTargetUid: null,
        };
      }
    }
  }

  return bestAction;
}

// Ejecuta una acción única sobre el estado (devuelve true si hizo algo)
export function executeAiAction(state: BattleState, action: AiAction): void {
  const unit = state.units.find((u) => u.uid === action.unitUid);
  if (!unit || !isUnitActive(unit)) return;

  if (action.moveTo && !unit.hasMoved) {
    moveUnit(state, unit.uid, action.moveTo.x, action.moveTo.y);
  }
  if (action.attackTargetUid && isUnitActive(unit) && !unit.hasActed) {
    const valid = getAttackableTargets(state, unit).some((t) => t.uid === action.attackTargetUid);
    if (valid) {
      performAttack(state, unit.uid, action.attackTargetUid);
    }
  }
  // Si puede retirarse tras atacar (númidas/jabalineros), alejarse de enemigos adyacentes
  if (isUnitActive(unit) && unit.postAttackMovesLeft > 0) {
    const reach = Array.from(getReachableTiles(state, unit, unit.postAttackMovesLeft).values());
    const enemies = state.units.filter((e) => isUnitActive(e) && e.owner !== unit.owner);
    if (reach.length > 0 && enemies.length > 0) {
      let safest = reach[0];
      let maxMinDist = -1;
      for (const r of reach) {
        const minDist = Math.min(...enemies.map((e) => manhattan(r, e)));
        if (minDist > maxMinDist) {
          maxMinDist = minDist;
          safest = r;
        }
      }
      moveUnit(state, unit.uid, safest.x, safest.y);
    }
  }
}

// Resuelve instantáneamente una batalla completa en modo automático usando las mismas reglas
export function simulateFullBattleInstant(initialState: BattleState, maxTurns = 35): BattleState {
  const state = cloneBattleState(initialState);

  while (state.status === 'active' && state.turn <= maxTurns) {
    const activeSide = state.activeSide;
    const unitsToAct = state.units
      .filter((u) => isUnitActive(u) && u.owner === activeSide && !u.routed && u.panicTurns === 0)
      .map((u) => u.uid);

    for (const uid of unitsToAct) {
      if (state.status !== 'active') break;
      const unit = state.units.find((u) => u.uid === uid);
      if (!unit || !isUnitActive(unit) || (unit.hasMoved && unit.hasActed)) continue;
      const action = chooseBestActionForUnit(state, unit);
      if (action) {
        executeAiAction(state, action);
      }
    }

    if (state.status === 'active') {
      endCurrentTurn(state);
    }
  }

  // Salvaguarda si se alcanzan 35 turnos sin resolución: gana quien tenga más fuerza restante
  if (state.status === 'active') {
    const pHp = state.units.filter((u) => u.owner === 'player' && isUnitActive(u)).reduce((s, u) => s + u.hp, 0);
    const eHp = state.units.filter((u) => u.owner === 'enemy' && isUnitActive(u)).reduce((s, u) => s + u.hp, 0);
    state.status = pHp >= eHp ? 'victory' : 'defeat';
    state.victoryReason = 'El enemigo se retira tras una larga batalla.';
    state.defeatReason = 'Tus fuerzas se agotan tras un combate prolongado.';
  }

  return state;
}
