import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_CONFIG,
  DAILY_REWARDS,
  ECONOMY_CONFIG,
  ENERGY_CONFIG,
  getUnitFilterGroup,
  LEVELS_META,
  MORALE_CONFIG,
  UNIT_DEFS,
  UnitId,
} from './config';
import {
  applyBattleResultToSave,
  applyGuaranteedVictory,
  buyUnit,
  computeCombatPreview,
  createBattleState,
  createInitialFactionSave,
  endCurrentTurn,
  ensurePlayableArmy,
  getAttackRangeTiles,
  getHealCost,
  getReachableTiles,
  getRecoverCost,
  healUnit,
  isTargetInAttackRange,
  moveUnit,
  performAttack,
  processTurnStart,
  recoverUnit,
  upgradeUnit,
} from './rules';
import { simulateFullBattleInstant } from './ai';
import {
  applyDailyEnergyGrant,
  claimDailyReward,
  createDefaultRoot,
  deleteSaveSlot,
  getDailyRewardStatus,
  listSaveSlots,
  loadFromSlot,
  saveToSlot,
} from './persistence';
import {
  buildNarrationScript,
  getHistoryEntry,
  getUnlockedPhaseCount,
  HISTORY_CHRONICLE,
  isLevelHistoryUnlocked,
} from './historyChronicle';

test('están definidas las 16 unidades y 20 niveles', () => {
  assert.equal(Object.keys(UNIT_DEFS).length, 16);
  assert.equal(LEVELS_META.length, 20);
  assert.equal(UNIT_DEFS.elefante.hp, 220);
  assert.equal(UNIT_DEFS.carro_fuego.atq, 60);
  assert.equal(UNIT_DEFS.amilcar.hp, 160);
  assert.equal(UNIT_DEFS.orison.hp, 150);
});

test('fórmula de daño y modificadores de terreno y habilidades', () => {
  const save = createInitialFactionSave('cartago');
  const state = createBattleState(save, 1, 0, false, 42);
  // Limpiar terreno para prueba exacta
  for (let y = 0; y < BOARD_CONFIG.ROWS; y++) {
    for (let x = 0; x < BOARD_CONFIG.COLS; x++) {
      state.terrain[y][x] = 'llanura';
    }
  }
  const attacker = state.units.find((u) => u.defId === 'lanceros_car')!;
  const defender = state.units.find((u) => u.owner === 'enemy')!;
  defender.defId = 'cab_ibera';
  defender.maxHp = 85;
  defender.hp = 85;
  attacker.x = 4;
  attacker.y = 4;
  defender.x = 5;
  defender.y = 4;

  // Sin terreno: lanceros (28 ATQ * 1.5 = 42) vs cab_ibera (14 DEF * 0.5 = 7) => 35
  const previewPlain = computeCombatPreview(state, attacker, defender);
  assert.equal(previewPlain.predictedDamage, 35);

  // En colina: +20 % DEF => 14 * 1.2 * 0.5 = 8.4 => 42 - 8.4 = 33.6 => 34
  state.terrain[4][5] = 'colina';
  const previewHill = computeCombatPreview(state, attacker, defender);
  assert.equal(previewHill.predictedDamage, 34);
});

test('carro de bueyes incendiado causa pánico al elefante y se consume sin ser baja', () => {
  const save = createInitialFactionSave('ibero');
  save.army.push({
    uid: 'cart_1',
    defId: 'carro_fuego',
    rank: 0,
    hp: 40,
    maxHp: 40,
    dead: false,
    deployed: true,
    kills: 0,
    damageDealt: 0,
    battles: 0,
  });
  const state = createBattleState(save, 1, 0, false, 7);
  const cart = state.units.find((u) => u.defId === 'carro_fuego')!;
  const enemy = state.units.find((u) => u.owner === 'enemy')!;
  enemy.defId = 'elefante';
  enemy.hp = 220;
  enemy.maxHp = 220;
  cart.x = 3;
  cart.y = 3;
  enemy.x = 4;
  enemy.y = 3;
  state.terrain[3][3] = 'llanura';
  state.terrain[3][4] = 'llanura';

  const result = performAttack(state, cart.uid, enemy.uid);
  assert.ok(result);
  assert.equal(result.causesFire, true);
  assert.equal(result.willPanicElephant, true);
  assert.equal(cart.consumed, true);
  assert.equal(enemy.panicTurns, MORALE_CONFIG.ELEPHANT_PANIC_TURNS);
  assert.equal(enemy.morale, MORALE_CONFIG.INITIAL + MORALE_CONFIG.HIT_BY_FIRE);

  // Al ganar la fase, el carro no cuenta como baja que recuperar
  state.status = 'victory';
  const { updatedSave } = applyBattleResultToSave(save, state, false);
  const savedCart = updatedSave.army.find((u) => u.uid === 'cart_1')!;
  assert.equal(savedCart.dead, false);
  assert.equal(savedCart.hp, 40);
});

test('río detiene el movimiento y vado permite cruzar', () => {
  const save = createInitialFactionSave('cartago');
  const state = createBattleState(save, 1, 0, false, 1);
  for (let y = 0; y < BOARD_CONFIG.ROWS; y++) {
    for (let x = 0; x < BOARD_CONFIG.COLS; x++) {
      state.terrain[y][x] = 'llanura';
    }
  }
  const unit = state.units.find((u) => u.defId === 'cab_numida')!;
  unit.x = 2;
  unit.y = 2;
  state.units = [unit];
  for (let y = 0; y < BOARD_CONFIG.ROWS; y++) {
    state.terrain[y][3] = 'rio';
  }
  const reachRiver = getReachableTiles(state, unit);
  assert.ok(reachRiver.has('3,2'));
  assert.ok(!reachRiver.has('4,2')); // No puede cruzar la barrera del río en el mismo turno

  state.terrain[2][3] = 'vado';
  const reachFord = getReachableTiles(state, unit);
  assert.ok(reachFord.has('4,2'));
});

test('moral: flanqueo penaliza mitad a infantería libio-fenicia y general nunca huye', () => {
  const save = createInitialFactionSave('cartago');
  const state = createBattleState(save, 1, 0, false, 99);
  for (let y = 0; y < BOARD_CONFIG.ROWS; y++) {
    for (let x = 0; x < BOARD_CONFIG.COLS; x++) {
      state.terrain[y][x] = 'llanura';
    }
  }
  const libio = state.units.find((u) => u.defId === 'inf_libio')!;
  const enemies = state.units.filter((u) => u.owner === 'enemy').slice(0, 2);
  libio.x = 5;
  libio.y = 4;
  enemies[0].x = 4;
  enemies[0].y = 4;
  enemies[1].x = 6;
  enemies[1].y = 4;
  state.units = [libio, enemies[0], enemies[1]];
  // Dejar lejos del general para aislar efecto
  processTurnStart(state, 'player');
  // Flanqueo normal -20, libio-fenicia mitad (-10), inferioridad global no (2 vs 1)
  assert.equal(libio.morale, MORALE_CONFIG.INITIAL - 10);

  // El general nunca cae a 0 ni huye
  const gen = createBattleState(save, 1, 0, false, 2).units.find((u) => u.defId === 'amilcar')!;
  gen.morale = 5;
  gen.x = 5;
  gen.y = 4;
  enemies[0].x = 4;
  enemies[0].y = 4;
  enemies[1].x = 6;
  enemies[1].y = 4;
  state.units = [gen, enemies[0], enemies[1]];
  processTurnStart(state, 'player');
  assert.equal(gen.routed, false);
  assert.ok(gen.morale >= 1);
});

test('fase 2 (posición): mantener el punto clave 2 turnos otorga victoria', () => {
  const save = createInitialFactionSave('cartago');
  const state = createBattleState(save, 1, 1, false, 5);
  assert.equal(state.phaseType, 'posicion');
  assert.ok(state.keyPoint);
  const hero = state.units.find((u) => u.owner === 'player')!;
  hero.x = state.keyPoint.x;
  hero.y = state.keyPoint.y;

  // Asegurar que no haya enemigos ocupando el punto
  endCurrentTurn(state); // fin turno jugador -> enemigo
  endCurrentTurn(state); // fin turno enemigo -> jugador turno 2 (cuenta 1/2)
  assert.equal(state.keyPointHoldTurns, 1);
  assert.equal(state.status, 'active');

  endCurrentTurn(state);
  endCurrentTurn(state); // turno 3 (cuenta 2/2) -> victoria
  assert.equal(state.status, 'victory');
});

test('economía de tienda: comprar, curar, recuperar y mejorar rangos', () => {
  let save = createInitialFactionSave('cartago');
  save.coins = 1200;

  const afterBuy = buyUnit(save, 'elefante');
  assert.ok(afterBuy);
  assert.equal(afterBuy.coins, 1200 - 350);
  const ele = afterBuy.army.find((u) => u.defId === 'elefante')!;
  assert.ok(ele);

  // Simular herida y curar
  ele.hp = 110;
  const healCost = getHealCost(ele);
  assert.equal(healCost, Math.round(350 * ECONOMY_CONFIG.HEAL_MAX_COST_FACTOR * 0.5));
  const afterHeal = healUnit(afterBuy, ele.uid);
  assert.ok(afterHeal);
  assert.equal(afterHeal.army.find((u) => u.uid === ele.uid)!.hp, 220);

  // Simular baja y recuperar (50 %)
  afterHeal.army.find((u) => u.uid === ele.uid)!.dead = true;
  const recCost = getRecoverCost(afterHeal.army.find((u) => u.uid === ele.uid)!);
  assert.equal(recCost, 175);
  const afterRec = recoverUnit(afterHeal, ele.uid);
  assert.ok(afterRec);
  assert.equal(afterRec.army.find((u) => u.uid === ele.uid)!.dead, false);

  // Mejorar rango 1 (+10 % HP)
  const afterUp = upgradeUnit(afterRec, ele.uid);
  assert.ok(afterUp);
  const upEle = afterUp.army.find((u) => u.uid === ele.uid)!;
  assert.equal(upEle.rank, 1);
  assert.equal(upEle.maxHp, 242);

  // Seguridad anti-bloqueo si el jugador se queda sin tropas ni dinero
  afterUp.coins = 0;
  afterUp.army.forEach((u) => {
    u.dead = true;
    u.hp = 0;
  });
  const safe = ensurePlayableArmy(afterUp);
  assert.ok(safe.army.filter((u) => !u.dead).length >= ECONOMY_CONFIG.MIN_ARMY_FOR_SAFETY);
});

test('energía diaria suma +20 sin máximo en nuevo día local', () => {
  const root = createDefaultRoot();
  root.energy.amount = 35;
  root.energy.lastGrantDate = '2026-01-01';
  const next = applyDailyEnergyGrant(root, new Date(2026, 0, 2, 10, 0));
  assert.equal(next.granted, ENERGY_CONFIG.DAILY_GRANT);
  assert.equal(next.root.energy.amount, 55);
  const sameDay = applyDailyEnergyGrant(next.root, new Date(2026, 0, 2, 18, 0));
  assert.equal(sameDay.granted, 0);
  assert.equal(sameDay.root.energy.amount, 55);
});

test('simulación completa en modo automático resuelve batalla con ambos bandos', () => {
  const carSave = createInitialFactionSave('cartago');
  const carBattle = createBattleState(carSave, 1, 0, false, 123);
  const carDone = simulateFullBattleInstant(carBattle);
  assert.ok(carDone.status === 'victory' || carDone.status === 'defeat');

  const ibSave = createInitialFactionSave('ibero');
  const ibBattle = createBattleState(ibSave, 10, 2, false, 456);
  const ibDone = simulateFullBattleInstant(ibBattle);
  assert.ok(ibDone.status === 'victory' || ibDone.status === 'defeat');
});

test('al ganar una fase se cura toda la salud y regresa gratis 1 tropa caída', () => {
  const save = createInitialFactionSave('cartago');
  const battle = createBattleState(save, 1, 0, false, 33);
  const wounded = battle.units.find((u) => u.defId === 'inf_libio')!;
  const fallen = battle.units.find((u) => u.defId === 'honderos_bal')!;
  wounded.hp = 12;
  fallen.hp = 0;
  fallen.dead = true;
  battle.status = 'victory';

  const res = applyBattleResultToSave(save, battle, false);
  const savedWounded = res.updatedSave.army.find((u) => u.uid === wounded.uid)!;
  const savedFallen = res.updatedSave.army.find((u) => u.uid === fallen.uid)!;

  assert.equal(savedWounded.hp, savedWounded.maxHp);
  assert.equal(savedFallen.dead, false);
  assert.equal(savedFallen.hp, savedFallen.maxHp);
  assert.equal(res.revivedUnitName, UNIT_DEFS.honderos_bal.name);
});

test('lanceros atacan en las 8 direcciones (diagonales incluidas) y el resto solo ortogonal', () => {
  // Cartago: lanceros_car
  const carSave = createInitialFactionSave('cartago');
  const carState = createBattleState(carSave, 1, 0, false, 11);
  for (let y = 0; y < BOARD_CONFIG.ROWS; y++) {
    for (let x = 0; x < BOARD_CONFIG.COLS; x++) {
      carState.terrain[y][x] = 'llanura';
    }
  }
  const spearCar = carState.units.find((u) => u.defId === 'lanceros_car')!;
  const enemy = carState.units.find((u) => u.owner === 'enemy')!;
  spearCar.x = 5;
  spearCar.y = 4;
  const carRange = getAttackRangeTiles(carState, spearCar);
  assert.equal(carRange.size, 8);
  assert.ok(isTargetInAttackRange(carState, spearCar, 6, 5));
  assert.ok(isTargetInAttackRange(carState, spearCar, 4, 3));

  enemy.x = 6;
  enemy.y = 5;
  const diagAttack = performAttack(carState, spearCar.uid, enemy.uid);
  assert.ok(diagAttack);

  // Otra unidad cuerpo a cuerpo NO ataca en diagonal
  const libio = carState.units.find((u) => u.defId === 'inf_libio')!;
  libio.x = 5;
  libio.y = 4;
  assert.equal(isTargetInAttackRange(carState, libio, 6, 5), false);
  assert.equal(isTargetInAttackRange(carState, libio, 6, 4), true);
  assert.equal(getAttackRangeTiles(carState, libio).size, 4);

  // Coalición íbera: lanceros_ib
  const ibSave = createInitialFactionSave('ibero');
  const ibState = createBattleState(ibSave, 1, 0, false, 22);
  const spearIb = ibState.units.find((u) => u.defId === 'lanceros_ib')!;
  spearIb.x = 5;
  spearIb.y = 4;
  assert.equal(getAttackRangeTiles(ibState, spearIb).size, 8);
  assert.ok(isTargetInAttackRange(ibState, spearIb, 4, 5));
});

test('victoria asegurada: coste 2/6, recompensa 1/3 o completa, sin bajas y tiradas de energía', () => {
  const save = createInitialFactionSave('cartago');
  const startCoins = save.coins;
  // Nivel aún no completado => null
  assert.equal(applyGuaranteedVictory(save, 1, 'phase', 10), null);

  // Marcar nivel 1 completado y añadir una unidad herida para confirmar que no hay bajas ni heridas
  save.completedLevels.push(1);
  save.army[1].hp = 40;
  // Energía insuficiente (1 < 2 para fase, 5 < 6 para nivel)
  assert.equal(applyGuaranteedVictory(save, 1, 'phase', 1), null);
  assert.equal(applyGuaranteedVictory(save, 1, 'level', 5), null);

  // Nivel 1: recompensa completa = 100 + 20*1 = 120; repetición = 60; fase suelta = 20
  let rollCountPhase = 0;
  const phaseRes = applyGuaranteedVictory(save, 1, 'phase', 4, () => {
    rollCountPhase++;
    return true;
  });
  assert.ok(phaseRes);
  assert.equal(rollCountPhase, 1);
  assert.equal(phaseRes.energySpent, 2);
  assert.equal(phaseRes.energyRefunded, 1);
  assert.equal(phaseRes.netEnergy, 3);
  assert.equal(phaseRes.coinsEarned, 20);
  assert.equal(phaseRes.updatedSave.coins, startCoins + 20);
  assert.equal(phaseRes.updatedSave.army.filter((u) => u.dead).length, 0);
  assert.equal(phaseRes.updatedSave.stats.totalLosses, 0);
  assert.equal(phaseRes.updatedSave.stats.victories, 1);

  let rollCountLevel = 0;
  const levelRes = applyGuaranteedVictory(save, 1, 'level', 10, () => {
    rollCountLevel++;
    return rollCountLevel === 2; // 1 recuperación de 3
  });
  assert.ok(levelRes);
  assert.equal(rollCountLevel, 3);
  assert.equal(levelRes.energySpent, 6);
  assert.equal(levelRes.energyRefunded, 1);
  assert.equal(levelRes.netEnergy, 5);
  assert.equal(levelRes.coinsEarned, 60);
  assert.equal(levelRes.updatedSave.coins, startCoins + 60);
  assert.equal(levelRes.updatedSave.army.filter((u) => u.dead).length, 0);
  assert.equal(levelRes.updatedSave.stats.phasesCompleted, 3);
});

test('filtros de tienda clasifican las 16 unidades correctamente', () => {
  const expected: Record<UnitId, 'infanteria' | 'caballeria' | 'distancia' | 'bestias'> = {
    inf_libio: 'infanteria',
    inf_ibera: 'infanteria',
    honderos_bal: 'distancia',
    lanceros_car: 'infanteria',
    cab_numida: 'caballeria',
    cab_pesada: 'caballeria',
    elefante: 'bestias',
    amilcar: 'infanteria',
    falcata: 'infanteria',
    caetratos: 'infanteria',
    escutarios: 'infanteria',
    honderos_ib: 'distancia',
    lanceros_ib: 'infanteria',
    cab_ibera: 'caballeria',
    carro_fuego: 'bestias',
    orison: 'infanteria',
  };
  for (const [id, group] of Object.entries(expected)) {
    assert.equal(getUnitFilterGroup(id as UnitId), group);
  }
});

test('recompensas diarias: ciclo de 7 días, racha, bloqueo el mismo día y reinicio tras hueco', () => {
  const root = createDefaultRoot();
  const initialEnergy = root.energy.amount;
  const initialCoins = root.saves.cartago.coins;

  // Día 1 reclamable
  const day1Date = new Date(2026, 4, 1, 10, 0);
  const st1 = getDailyRewardStatus(root, day1Date);
  assert.equal(st1.canClaim, true);
  assert.equal(st1.tier.day, 1);

  const claim1 = claimDailyReward(root, 'cartago', day1Date);
  assert.ok(claim1);
  assert.equal(claim1.newStreak, 1);
  assert.equal(claim1.root.energy.amount, initialEnergy + DAILY_REWARDS[0].energy);
  assert.equal(claim1.root.saves.cartago.coins, initialCoins + DAILY_REWARDS[0].coins);
  assert.equal(claim1.root.saves.ibero.coins, root.saves.ibero.coins);

  // No permite reclamar dos veces el mismo día
  assert.equal(claimDailyReward(claim1.root, 'cartago', new Date(2026, 4, 1, 22, 0)), null);
  assert.equal(getDailyRewardStatus(claim1.root, new Date(2026, 4, 1, 22, 0)).canClaim, false);

  // Día consecutivo avanza al Día 2
  const day2Date = new Date(2026, 4, 2, 9, 0);
  const claim2 = claimDailyReward(claim1.root, 'ibero', day2Date);
  assert.ok(claim2);
  assert.equal(claim2.newStreak, 2);
  assert.equal(claim2.tier.day, 2);
  assert.equal(claim2.root.saves.ibero.coins, root.saves.ibero.coins + DAILY_REWARDS[1].coins);

  // Si salta un día, vuelve al Día 1
  const gapDate = new Date(2026, 4, 4, 9, 0);
  const afterGap = getDailyRewardStatus(claim2.root, gapDate);
  assert.equal(afterGap.canClaim, true);
  assert.equal(afterGap.tier.day, 1);

  // Tras completar Día 7, el día siguiente reinicia al Día 1
  const day7Root = {
    ...claim2.root,
    dailyReward: { lastClaimDate: '2026-05-07', streak: 7 },
  };
  const wrapStatus = getDailyRewardStatus(day7Root, new Date(2026, 4, 8, 9, 0));
  assert.equal(wrapStatus.canClaim, true);
  assert.equal(wrapStatus.tier.day, 1);
});

test('ranuras manuales: guardar, listar, cargar y borrar en localStorage', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };

  try {
    const root = createDefaultRoot();
    root.energy.amount = 77;
    root.saves.ibero.coins = 555;

    assert.deepEqual(listSaveSlots(), [null, null, null]);

    saveToSlot(2, root, 'ibero');
    const slots = listSaveSlots();
    assert.equal(slots[0], null);
    assert.ok(slots[1]);
    assert.equal(slots[1]!.faction, 'ibero');
    assert.equal(slots[1]!.coins, 555);
    assert.equal(slots[1]!.energy, 77);
    assert.equal(slots[2], null);

    const loaded = loadFromSlot(2);
    assert.ok(loaded);
    assert.equal(loaded.faction, 'ibero');
    assert.equal(loaded.root.energy.amount, 77);
    assert.equal(loaded.root.saves.ibero.coins, 555);

    deleteSaveSlot(2);
    assert.deepEqual(listSaveSlots(), [null, null, null]);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
});

test('crónica histórica: 20 capítulos, desbloqueo progresivo y guion de narración', () => {
  assert.equal(HISTORY_CHRONICLE.length, 20);
  const save = createInitialFactionSave('cartago');

  // Al iniciar: nivel 1 desbloqueado (solo fase 1), nivel 2 bloqueado
  assert.equal(isLevelHistoryUnlocked(save, 1), true);
  assert.equal(isLevelHistoryUnlocked(save, 2), false);
  assert.equal(getUnlockedPhaseCount(save, 1), 1);

  // Al avanzar a la fase 2 del nivel 1 -> 2 fases narrables
  save.currentPhase = 1;
  assert.equal(getUnlockedPhaseCount(save, 1), 2);

  // Al completar nivel 1 -> 3 fases y nivel 2 desbloqueado
  save.completedLevels.push(1);
  save.highestUnlockedLevel = 2;
  assert.equal(getUnlockedPhaseCount(save, 1), 3);
  assert.equal(isLevelHistoryUnlocked(save, 2), true);

  const entry20 = getHistoryEntry(20);
  const scriptCar = buildNarrationScript(entry20, 'cartago', 3);
  const scriptIb = buildNarrationScript(entry20, 'ibero', 1);
  assert.ok(scriptCar.includes('Amílcar'));
  assert.ok(scriptCar.includes('Fase 3'));
  assert.ok(scriptIb.includes('Orisón'));
  assert.ok(!scriptIb.includes('Fase 2'));
});
