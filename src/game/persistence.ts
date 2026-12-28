// =============================================================================
// Persistencia en localStorage: guardado independiente por bando y energía común
// Incluye exportación e importación JSON de la partida.
// =============================================================================

import { DAILY_REWARDS, DailyRewardTier, ENERGY_CONFIG, FACTION_INFO, FactionId } from './config';
import { createInitialFactionSave, ensurePlayableArmy } from './rules';
import { GameSaveRoot, SaveSlotEntry } from './types';

const STORAGE_KEY = 'campana_helike_save_v1';
const SLOTS_STORAGE_KEY = 'campana_helike_slots_v1';

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousLocalDateString(date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getLocalDateString(prev);
}

export function getMsUntilNextLocalDay(now = new Date()): number {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

export function formatTimeRemaining(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatSaveDate(iso?: string): string {
  if (!iso) return 'Sin guardar';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Sin guardar';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month} ${hh}:${mm}`;
}

export function createDefaultRoot(): GameSaveRoot {
  const today = getLocalDateString();
  return {
    version: 1,
    energy: {
      amount: ENERGY_CONFIG.DAILY_GRANT,
      lastGrantDate: today,
    },
    dailyReward: {
      lastClaimDate: null,
      streak: 0,
    },
    saves: {
      cartago: createInitialFactionSave('cartago'),
      ibero: createInitialFactionSave('ibero'),
    },
    muted: false,
  };
}

// Suma +20 de energía cada nuevo día local en que se abre el juego (conservada para compatibilidad)
export function applyDailyEnergyGrant(root: GameSaveRoot, now = new Date()): {
  root: GameSaveRoot;
  granted: number;
} {
  const today = getLocalDateString(now);
  if (root.energy.lastGrantDate !== today) {
    return {
      root: {
        ...root,
        energy: {
          amount: root.energy.amount + ENERGY_CONFIG.DAILY_GRANT,
          lastGrantDate: today,
        },
      },
      granted: ENERGY_CONFIG.DAILY_GRANT,
    };
  }
  return { root, granted: 0 };
}

export interface DailyRewardStatus {
  canClaim: boolean;
  streakClaimed: number; // 0..7 días ya reclamados en el ciclo actual
  nextDayIndex: number; // 0..6 índice en DAILY_REWARDS
  tier: DailyRewardTier;
  lastClaimDate: string | null;
}

export function getDailyRewardStatus(root: GameSaveRoot, now = new Date()): DailyRewardStatus {
  const today = getLocalDateString(now);
  const yesterday = getPreviousLocalDateString(now);
  const lastClaimDate = root.dailyReward?.lastClaimDate ?? null;
  const rawStreak = Math.max(0, Math.min(DAILY_REWARDS.length, root.dailyReward?.streak ?? 0));

  if (lastClaimDate === today) {
    const claimed = rawStreak > 0 ? rawStreak : 1;
    const idx = Math.min(DAILY_REWARDS.length - 1, claimed - 1);
    return {
      canClaim: false,
      streakClaimed: claimed,
      nextDayIndex: idx,
      tier: DAILY_REWARDS[idx],
      lastClaimDate,
    };
  }

  // Racha continúa solo si reclamó ayer; en caso contrario vuelve al Día 1
  const nextIndex = lastClaimDate === yesterday ? rawStreak % DAILY_REWARDS.length : 0;
  return {
    canClaim: true,
    streakClaimed: lastClaimDate === yesterday ? rawStreak % DAILY_REWARDS.length : 0,
    nextDayIndex: nextIndex,
    tier: DAILY_REWARDS[nextIndex],
    lastClaimDate,
  };
}

export function claimDailyReward(
  root: GameSaveRoot,
  activeFaction: FactionId,
  now = new Date()
): { root: GameSaveRoot; tier: DailyRewardTier; newStreak: number } | null {
  const status = getDailyRewardStatus(root, now);
  if (!status.canClaim) return null;

  const today = getLocalDateString(now);
  const newStreak = status.nextDayIndex + 1;
  const targetSave = root.saves[activeFaction];

  const updatedRoot: GameSaveRoot = {
    ...root,
    energy: {
      amount: root.energy.amount + status.tier.energy,
      lastGrantDate: today,
    },
    dailyReward: {
      lastClaimDate: today,
      streak: newStreak,
    },
    lastSavedAt: now.toISOString(),
    saves: {
      ...root.saves,
      [activeFaction]: {
        ...targetSave,
        coins: targetSave.coins + status.tier.coins,
      },
    },
  };

  return { root: updatedRoot, tier: status.tier, newStreak };
}

export function loadGameSave(): { root: GameSaveRoot; dailyGranted: number; canClaimDaily: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const def = createDefaultRoot();
      return { root: def, dailyGranted: 0, canClaimDaily: getDailyRewardStatus(def).canClaim };
    }
    const parsed = JSON.parse(raw) as GameSaveRoot;
    if (!parsed || !parsed.saves?.cartago || !parsed.saves?.ibero) {
      const def = createDefaultRoot();
      return { root: def, dailyGranted: 0, canClaimDaily: getDailyRewardStatus(def).canClaim };
    }
    parsed.saves.cartago = ensurePlayableArmy(parsed.saves.cartago);
    parsed.saves.ibero = ensurePlayableArmy(parsed.saves.ibero);
    if (typeof parsed.energy?.amount !== 'number') {
      parsed.energy = { amount: ENERGY_CONFIG.DAILY_GRANT, lastGrantDate: getLocalDateString() };
    }
    if (!parsed.dailyReward) {
      parsed.dailyReward = { lastClaimDate: null, streak: 0 };
    }
    const canClaimDaily = getDailyRewardStatus(parsed).canClaim;
    return { root: parsed, dailyGranted: 0, canClaimDaily };
  } catch {
    const def = createDefaultRoot();
    return { root: def, dailyGranted: 0, canClaimDaily: getDailyRewardStatus(def).canClaim };
  }
}

export function saveGameRoot(root: GameSaveRoot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(root));
  } catch {
    // Si localStorage está lleno o bloqueado, continuar en memoria sin bloquear el juego
  }
}

// ---------- Ranuras manuales de guardado local (3 ranuras) ----------
function readSlotsRaw(): Record<string, SaveSlotEntry> {
  try {
    const raw = window.localStorage.getItem(SLOTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, SaveSlotEntry>) : {};
  } catch {
    return {};
  }
}

function writeSlotsRaw(map: Record<string, SaveSlotEntry>): void {
  try {
    window.localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignorar si localStorage está lleno o restringido
  }
}

export function listSaveSlots(): (SaveSlotEntry | null)[] {
  const map = readSlotsRaw();
  return ([1, 2, 3] as const).map((slot) => {
    const entry = map[String(slot)];
    if (!entry || !entry.data?.saves?.cartago || !entry.data?.saves?.ibero) return null;
    return entry;
  });
}

export function saveToSlot(slot: 1 | 2 | 3, root: GameSaveRoot, activeFaction: FactionId): SaveSlotEntry {
  const nowIso = new Date().toISOString();
  const snapshot: GameSaveRoot = JSON.parse(JSON.stringify({ ...root, lastSavedAt: nowIso }));
  const save = snapshot.saves[activeFaction];
  const entry: SaveSlotEntry = {
    slot,
    savedAt: nowIso,
    faction: activeFaction,
    level: save.currentLevel,
    completedCount: save.completedLevels.length,
    coins: save.coins,
    energy: snapshot.energy.amount,
    data: snapshot,
  };
  const map = readSlotsRaw();
  map[String(slot)] = entry;
  writeSlotsRaw(map);
  return entry;
}

export function loadFromSlot(slot: 1 | 2 | 3): { root: GameSaveRoot; faction: FactionId } | null {
  const map = readSlotsRaw();
  const entry = map[String(slot)];
  if (!entry || !entry.data?.saves?.cartago || !entry.data?.saves?.ibero) return null;
  const loaded: GameSaveRoot = JSON.parse(JSON.stringify(entry.data));
  loaded.saves.cartago = ensurePlayableArmy(loaded.saves.cartago);
  loaded.saves.ibero = ensurePlayableArmy(loaded.saves.ibero);
  if (!loaded.dailyReward) {
    loaded.dailyReward = { lastClaimDate: null, streak: 0 };
  }
  saveGameRoot(loaded);
  const faction: FactionId = entry.faction && FACTION_INFO[entry.faction] ? entry.faction : 'cartago';
  return { root: loaded, faction };
}

export function deleteSaveSlot(slot: 1 | 2 | 3): void {
  const map = readSlotsRaw();
  delete map[String(slot)];
  writeSlotsRaw(map);
}

export function exportSaveJson(root: GameSaveRoot): string {
  return JSON.stringify(root, null, 2);
}

export function importSaveJson(raw: string): GameSaveRoot | null {
  try {
    const parsed = JSON.parse(raw) as GameSaveRoot;
    if (
      !parsed ||
      typeof parsed.version !== 'number' ||
      !parsed.saves ||
      !parsed.saves.cartago ||
      !parsed.saves.ibero ||
      !Array.isArray(parsed.saves.cartago.army) ||
      !Array.isArray(parsed.saves.ibero.army) ||
      typeof parsed.energy?.amount !== 'number'
    ) {
      return null;
    }
    parsed.saves.cartago = ensurePlayableArmy(parsed.saves.cartago);
    parsed.saves.ibero = ensurePlayableArmy(parsed.saves.ibero);
    if (!parsed.dailyReward) {
      parsed.dailyReward = { lastClaimDate: null, streak: 0 };
    }
    saveGameRoot(parsed);
    return parsed;
  } catch {
    return null;
  }
}
