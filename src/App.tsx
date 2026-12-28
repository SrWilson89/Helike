/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Coins,
  Flame,
  Save,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  BOARD_CONFIG,
  ENERGY_CONFIG,
  FACTION_INFO,
  FactionId,
  LEVELS_META,
  PHASE_LABELS,
  UNIT_DEFS,
  UnitId,
} from './game/config';
import {
  chooseBestActionForUnit,
  executeAiAction,
  simulateFullBattleInstant,
} from './game/ai';
import { playSfx, setAudioMuted } from './game/audio';
import { DialogueLine, getBattleCueLine, getLevelDialogue } from './game/dialogues';
import {
  claimDailyReward,
  deleteSaveSlot,
  exportSaveJson,
  formatTimeRemaining,
  getDailyRewardStatus,
  getMsUntilNextLocalDay,
  importSaveJson,
  loadFromSlot,
  loadGameSave,
  saveGameRoot,
  saveToSlot,
} from './game/persistence';
import {
  applyBattleResultToSave,
  applyGuaranteedVictory,
  buyUnit,
  cloneBattleState,
  createBattleState,
  endCurrentTurn,
  ensurePlayableArmy,
  healUnit,
  isUnitActive,
  moveUnit,
  performAttack,
  recoverUnit,
  reviveUnitForFree,
  rollEnergyRefund,
  toggleDeployUnit,
  upgradeUnit,
} from './game/rules';
import { ArmyUnit, BattleEvent, BattleState, GameSaveRoot } from './game/types';
import { BattleView, FloatingPopup } from './components/BattleView';
import { CampaignMap } from './components/CampaignMap';
import { DailyRewardModal } from './components/DailyRewardModal';
import { DialogueModal } from './components/DialogueModal';
import { HistoryNarratorModal } from './components/HistoryNarratorModal';
import { SaveLoadModal } from './components/SaveLoadModal';
import { ShopView } from './components/ShopView';
import { CompassRoseSvg, UnitIconSvg } from './components/SvgArtwork';
import { VictoryFinale } from './components/VictoryFinale';

type Screen = 'title' | 'faction' | 'campaign' | 'battle' | 'shop' | 'finale';

interface PhaseResultModalData {
  won: boolean;
  level: number;
  phaseIndex: 0 | 1 | 2;
  isReplay: boolean;
  levelCompleted: boolean;
  coinsEarned: number;
  casualties: number;
  energyRefunded: boolean;
  reason: string;
  revivedUnitName: string | null;
  fallenChoices: ArmyUnit[];
}

const ENEMY_SPEED_STORAGE_KEY = 'campana_helike_enemy_speed';

function loadEnemySpeed(): 1 | 2 {
  try {
    return window.localStorage.getItem(ENEMY_SPEED_STORAGE_KEY) === '2' ? 2 : 1;
  } catch {
    return 1;
  }
}

interface GuaranteedResultModalData {
  level: number;
  mode: 'phase' | 'level';
  phaseIndex?: 0 | 1 | 2;
  energySpent: number;
  energyRefunded: number;
  coinsEarned: number;
  phasesWon: number;
  refundRolls: boolean[];
}

export default function App() {
  const [{ root: initialRoot }] = useState(() => loadGameSave());
  const [root, setRoot] = useState<GameSaveRoot>(initialRoot);
  const [screen, setScreen] = useState<Screen>('title');
  const [activeFaction, setActiveFaction] = useState<FactionId>('cartago');
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [dialogue, setDialogue] = useState<{
    lines: DialogueLine[];
    title?: string;
    onDone: () => void;
  } | null>(null);
  const [phaseResult, setPhaseResult] = useState<PhaseResultModalData | null>(null);
  const [guaranteedResult, setGuaranteedResult] = useState<GuaranteedResultModalData | null>(null);
  const [dailyRewardOpen, setDailyRewardOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [historyModal, setHistoryModal] = useState<{
    open: boolean;
    level?: number;
    autoSpeak: boolean;
  }>({ open: false, autoSpeak: false });
  const [toast, setToast] = useState<string | null>(null);
  const [energyCountdown, setEnergyCountdown] = useState(() =>
    formatTimeRemaining(getMsUntilNextLocalDay())
  );

  // Velocidad del turno enemigo (×1 = 200 ms, ×2 = 100 ms), recordada localmente sin alterar partidas guardadas
  const [enemySpeed, setEnemySpeed] = useState<1 | 2>(() => loadEnemySpeed());

  // Modo automático
  const [isAutoMode, setIsAutoMode] = useState(false);
  const [autoSpeed, setAutoSpeed] = useState<1 | 2 | 4>(2);
  const [autoLevelPlan, setAutoLevelPlan] = useState<{
    level: number;
    phase: 0 | 1 | 2;
    refunds: number;
    wins: number;
  } | null>(null);

  // Modo de prueba oculto (Ctrl+Shift+D o 5 clics en la rosa de los vientos)
  const [debugOpen, setDebugOpen] = useState(false);
  const compassClicksRef = useRef(0);
  const dailyPromptedRef = useRef(false);
  const popupIdRef = useRef(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSetEnemySpeed = useCallback((s: 1 | 2) => {
    setEnemySpeed(s);
    try {
      window.localStorage.setItem(ENEMY_SPEED_STORAGE_KEY, String(s));
    } catch {
      // Ignorar si el almacenamiento está restringido
    }
  }, []);

  const currentSave = root.saves[activeFaction];
  const dailyStatus = getDailyRewardStatus(root);

  // Sincronizar audio y guardado automático
  useEffect(() => {
    setAudioMuted(root.muted);
    saveGameRoot(root);
  }, [root]);

  // Mostrar aviso de recompensa diaria una vez al entrar al mapa si aún no se ha reclamado hoy
  useEffect(() => {
    if (screen === 'campaign' && dailyStatus.canClaim && !dailyPromptedRef.current) {
      dailyPromptedRef.current = true;
      setDailyRewardOpen(true);
    }
  }, [screen, dailyStatus.canClaim]);

  // Reflejar estado del juego en document.body.dataset.state
  useEffect(() => {
    if (screen === 'title' || screen === 'faction') {
      document.body.dataset.state = 'title';
    } else if (screen === 'finale') {
      document.body.dataset.state = 'gameover';
    } else if (phaseResult) {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, phaseResult]);

  // Reloj para la próxima recarga diaria de energía
  useEffect(() => {
    const id = window.setInterval(() => {
      setEnergyCountdown(formatTimeRemaining(getMsUntilNextLocalDay()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-ocultar toasts
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Atajos de teclado: ?autostart=1, Enter/Space en título, Ctrl+Shift+D para modo prueba
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setScreen('faction');
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDebugOpen((v) => !v);
      }
      if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        playSfx('horn');
        setScreen('faction');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  const pushPopupsFromEvents = useCallback(
    (events: BattleEvent[], activeBattle: BattleState) => {
      const added: FloatingPopup[] = [];
      let cueToShow: { cue: 'general_danger' | 'elephant_panic' | 'rout'; faction: FactionId } | null = null;

      for (const ev of events) {
        if (ev.sound) playSfx(ev.sound);
        if (ev.text && ev.x !== undefined && ev.y !== undefined) {
          added.push({
            id: popupIdRef.current++,
            x: ev.x,
            y: ev.y,
            text: ev.text,
            color: ev.color ?? '#2c2015',
          });
        }
        if (ev.dialogueCue && ev.faction && !isAutoMode) {
          const key = `${ev.dialogueCue}_${ev.faction}`;
          if (!activeBattle.dialogueCuesTriggered[key]) {
            activeBattle.dialogueCuesTriggered[key] = true;
            cueToShow = { cue: ev.dialogueCue, faction: ev.faction };
          }
        }
      }

      if (added.length > 0) {
        setPopups((prev) => [...prev, ...added]);
        const ids = new Set(added.map((p) => p.id));
        window.setTimeout(() => {
          setPopups((prev) => prev.filter((p) => !ids.has(p.id)));
        }, 1250);
      }

      if (cueToShow && !isAutoMode) {
        const line = getBattleCueLine(cueToShow.faction, cueToShow.cue);
        setDialogue({
          lines: [line],
          title: 'Momento clave',
          onDone: () => setDialogue(null),
        });
      }
    },
    [isAutoMode]
  );

  // Concluir una fase y actualizar guardado, energía y recompensas
  const finalizeBattlePhase = useCallback(
    (finishedBattle: BattleState, wasAuto: boolean, autoContext: typeof autoLevelPlan) => {
      const won = finishedBattle.status === 'victory';
      const refunded = won ? rollEnergyRefund() : false;

      const res = applyBattleResultToSave(
        root.saves[finishedBattle.playerFaction],
        finishedBattle,
        wasAuto
      );
      const { coinsEarned, levelCompleted, casualties, revivedUnitName, fallenChoices } = res;

      setRoot((prev) => ({
        ...prev,
        lastSavedAt: new Date().toISOString(),
        energy: {
          ...prev.energy,
          amount: prev.energy.amount + (refunded ? 1 : 0),
        },
        saves: {
          ...prev.saves,
          [finishedBattle.playerFaction]: res.updatedSave,
        },
      }));

      if (won) playSfx('victory');
      else playSfx('defeat');

      // Flujo continuo en modo automático (3 fases seguidas)
      if (wasAuto && autoContext) {
        if (won && autoContext.phase < 2) {
          const nextPhase = (autoContext.phase + 1) as 0 | 1 | 2;
          const nextPlan = {
            ...autoContext,
            phase: nextPhase,
            refunds: autoContext.refunds + (refunded ? 1 : 0),
            wins: autoContext.wins + 1,
          };
          setAutoLevelPlan(nextPlan);
          // Descontar 1 energía y arrancar la siguiente fase automática
          setRoot((prev) => {
            if (prev.energy.amount < ENERGY_CONFIG.COST_PER_PHASE) return prev;
            const saveNow = prev.saves[finishedBattle.playerFaction];
            const nextBattle = createBattleState(
              saveNow,
              autoContext.level,
              nextPhase,
              true,
              Date.now() + nextPhase * 97
            );
            setBattle(nextBattle);
            return {
              ...prev,
              energy: {
                ...prev.energy,
                amount: prev.energy.amount - ENERGY_CONFIG.COST_PER_PHASE,
              },
            };
          });
          return;
        }
        // Fin del modo automático (ganó las 3 fases o perdió una)
        setIsAutoMode(false);
        setAutoLevelPlan(null);
      }

      const showResultModal = () => {
        setPhaseResult({
          won,
          level: finishedBattle.level,
          phaseIndex: finishedBattle.phaseIndex,
          isReplay: finishedBattle.isReplay,
          levelCompleted,
          coinsEarned,
          casualties,
          energyRefunded: refunded,
          reason: won
            ? finishedBattle.victoryReason ?? 'Fase superada.'
            : finishedBattle.defeatReason ?? 'Fase perdida.',
          revivedUnitName,
          fallenChoices,
        });
      };

      // Diálogo de final de nivel (no se repite en modo automático ni repetición)
      if (won && levelCompleted && !finishedBattle.isReplay && !wasAuto) {
        const dlg = getLevelDialogue(finishedBattle.playerFaction, finishedBattle.level);
        setDialogue({
          lines: dlg.outro,
          title: `Nivel ${finishedBattle.level} completado`,
          onDone: () => {
            setDialogue(null);
            showResultModal();
          },
        });
      } else {
        showResultModal();
      }
    },
    [root.saves]
  );

  // Ejecutar turno enemigo (o ambos bandos en modo automático)
  useEffect(() => {
    if (screen !== 'battle' || !battle || battle.status !== 'active' || phaseResult || dialogue) {
      return;
    }

    const aiShouldAct = isAutoMode || battle.activeSide === 'enemy';
    if (!aiShouldAct) return;

    const delay = isAutoMode ? Math.round(520 / autoSpeed) : enemySpeed === 2 ? 100 : 200;
    const timer = window.setTimeout(() => {
      const next = cloneBattleState(battle);
      next.events = [];

      const candidates = next.units.filter(
        (u) =>
          isUnitActive(u) &&
          u.owner === next.activeSide &&
          !u.routed &&
          u.panicTurns === 0 &&
          (!u.hasMoved || !u.hasActed)
      );

      if (candidates.length === 0) {
        endCurrentTurn(next);
        pushPopupsFromEvents(next.events, next);
        setBattle(next);
        if (next.status !== 'active') {
          finalizeBattlePhase(next, isAutoMode, autoLevelPlan);
        }
        return;
      }

      const unit = candidates[0];
      const action = chooseBestActionForUnit(next, unit);
      if (action) {
        executeAiAction(next, action);
      } else {
        unit.hasMoved = true;
        unit.hasActed = true;
      }
      // Garantizar progreso incluso si el movimiento elegido era nulo
      unit.hasMoved = true;
      unit.hasActed = true;

      pushPopupsFromEvents(next.events, next);
      setBattle(next);

      if (next.status !== 'active') {
        finalizeBattlePhase(next, isAutoMode, autoLevelPlan);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [screen, battle, isAutoMode, autoSpeed, enemySpeed, phaseResult, dialogue, pushPopupsFromEvents, finalizeBattlePhase, autoLevelPlan]);

  // Iniciar una fase manual
  const startPhase = useCallback(
    (level: number, phaseIndex: 0 | 1 | 2, isReplay: boolean) => {
      if (root.energy.amount < ENERGY_CONFIG.COST_PER_PHASE) {
        setToast('No tienes energía suficiente para iniciar la fase.');
        return;
      }

      const launchBattle = () => {
        setRoot((prev) => {
          const save = ensurePlayableArmy(prev.saves[activeFaction]);
          const updatedSave = isReplay
            ? save
            : {
                ...save,
                shopOpen: false,
                currentLevel: level,
                currentPhase: phaseIndex,
                pendingPhaseArmy: phaseIndex === 0 ? null : save.pendingPhaseArmy,
              };
          const newBattle = createBattleState(updatedSave, level, phaseIndex, isReplay, Date.now());
          setBattle(newBattle);
          setIsAutoMode(false);
          setAutoLevelPlan(null);
          setPhaseResult(null);
          setPopups([]);
          setScreen('battle');
          playSfx('horn');
          return {
            ...prev,
            energy: {
              ...prev.energy,
              amount: Math.max(0, prev.energy.amount - ENERGY_CONFIG.COST_PER_PHASE),
            },
            saves: {
              ...prev.saves,
              [activeFaction]: updatedSave,
            },
          };
        });
      };

      // Mostrar diálogo inicial en la fase 1 si no es repetición
      const dlgKey = `intro_${activeFaction}_${level}`;
      if (
        phaseIndex === 0 &&
        !isReplay &&
        !currentSave.seenDialogues.includes(dlgKey)
      ) {
        const dlg = getLevelDialogue(activeFaction, level);
        setRoot((prev) => ({
          ...prev,
          saves: {
            ...prev.saves,
            [activeFaction]: {
              ...prev.saves[activeFaction],
              seenDialogues: [...prev.saves[activeFaction].seenDialogues, dlgKey],
            },
          },
        }));
        setDialogue({
          lines: dlg.intro,
          title: `Nivel ${level} · ${LEVELS_META[level - 1].title}`,
          onDone: () => {
            setDialogue(null);
            launchBattle();
          },
        });
      } else {
        launchBattle();
      }
    },
    [activeFaction, currentSave.seenDialogues, root.energy.amount]
  );

  // Iniciar modo automático en un nivel completado
  const startAutoLevel = useCallback(
    (level: number) => {
      if (root.energy.amount < 1) {
        setToast('Necesitas al menos 1 energía para el modo automático.');
        return;
      }
      setRoot((prev) => {
        const save = ensurePlayableArmy(prev.saves[activeFaction]);
        const newBattle = createBattleState(save, level, 0, true, Date.now());
        setBattle(newBattle);
        setIsAutoMode(true);
        setAutoLevelPlan({ level, phase: 0, refunds: 0, wins: 0 });
        setPhaseResult(null);
        setPopups([]);
        setScreen('battle');
        return {
          ...prev,
          energy: {
            ...prev.energy,
            amount: prev.energy.amount - ENERGY_CONFIG.COST_PER_PHASE,
          },
        };
      });
    },
    [activeFaction, root.energy.amount]
  );

  // Victoria asegurada en fases o niveles ya completados (2 energía por fase, 6 el nivel entero)
  const handleGuaranteedVictory = useCallback(
    (level: number, mode: 'phase' | 'level', phaseIndex?: 0 | 1 | 2) => {
      const res = applyGuaranteedVictory(
        root.saves[activeFaction],
        level,
        mode,
        root.energy.amount
      );
      if (!res) {
        const needed =
          (mode === 'level' ? BOARD_CONFIG.PHASES_PER_LEVEL : 1) *
          ENERGY_CONFIG.GUARANTEED_VICTORY_COST_PER_PHASE;
        setToast(`Te faltan ${Math.max(0, needed - root.energy.amount)} de energía para la victoria asegurada.`);
        return;
      }
      playSfx('victory');
      setRoot((prev) => ({
        ...prev,
        energy: {
          ...prev.energy,
          amount: Math.max(0, prev.energy.amount - res.energySpent + res.energyRefunded),
        },
        saves: {
          ...prev.saves,
          [activeFaction]: res.updatedSave,
        },
      }));
      setGuaranteedResult({
        level,
        mode,
        phaseIndex,
        energySpent: res.energySpent,
        energyRefunded: res.energyRefunded,
        coinsEarned: res.coinsEarned,
        phasesWon: res.phasesWon,
        refundRolls: res.refundRolls,
      });
    },
    [activeFaction, root.energy.amount, root.saves]
  );

  const handleInstantAutoResolve = () => {
    if (!battle) return;
    const simulated = simulateFullBattleInstant(battle);
    setBattle(simulated);
    finalizeBattlePhase(simulated, true, autoLevelPlan);
  };

  const handleMoveUnit = (unitUid: string, x: number, y: number) => {
    if (!battle || battle.activeSide !== 'player' || isAutoMode) return;
    const next = cloneBattleState(battle);
    next.events = [];
    if (moveUnit(next, unitUid, x, y)) {
      pushPopupsFromEvents(next.events, next);
      setBattle(next);
    }
  };

  const handleAttackUnit = (attackerUid: string, defenderUid: string) => {
    if (!battle || battle.activeSide !== 'player' || isAutoMode) return;
    const next = cloneBattleState(battle);
    next.events = [];
    if (performAttack(next, attackerUid, defenderUid)) {
      pushPopupsFromEvents(next.events, next);
      setBattle(next);
      if (next.status !== 'active') {
        finalizeBattlePhase(next, false, null);
      }
    }
  };

  const handleEndTurn = () => {
    if (!battle || battle.activeSide !== 'player' || battle.status !== 'active' || isAutoMode) return;
    const next = cloneBattleState(battle);
    next.events = [];
    endCurrentTurn(next);
    pushPopupsFromEvents(next.events, next);
    setBattle(next);
    if (next.status !== 'active') {
      finalizeBattlePhase(next, false, null);
    }
  };

  const handleAbandonBattle = () => {
    if (!battle) return;
    const next = cloneBattleState(battle);
    next.status = 'defeat';
    next.defeatReason = 'Has abandonado el campo de batalla.';
    setBattle(next);
    setIsAutoMode(false);
    setAutoLevelPlan(null);
    finalizeBattlePhase(next, false, null);
  };

  const handleClaimDailyReward = () => {
    const res = claimDailyReward(root, activeFaction);
    if (!res) {
      setToast('La recompensa de hoy ya fue reclamada.');
      return;
    }
    playSfx('coin');
    setRoot(res.root);
    setToast(
      `¡${res.tier.label} reclamado! +${res.tier.energy} energía y +${res.tier.coins} monedas.`
    );
  };

  const handleQuickSave = () => {
    const nowIso = new Date().toISOString();
    const updated = { ...root, lastSavedAt: nowIso };
    saveGameRoot(updated);
    setRoot(updated);
    playSfx('click');
    setToast('Partida guardada correctamente.');
  };

  const handleSaveToSlot = (slot: 1 | 2 | 3) => {
    const entry = saveToSlot(slot, root, activeFaction);
    const updated = { ...root, lastSavedAt: entry.savedAt };
    saveGameRoot(updated);
    setRoot(updated);
    playSfx('click');
    setToast(`Partida guardada en la Ranura ${slot}.`);
  };

  const handleLoadFromSlot = (slot: 1 | 2 | 3) => {
    const res = loadFromSlot(slot);
    if (!res) {
      setToast('La ranura seleccionada está vacía o dañada.');
      return;
    }
    playSfx('rally');
    setRoot(res.root);
    setActiveFaction(res.faction);
    setBattle(null);
    setIsAutoMode(false);
    setAutoLevelPlan(null);
    setPhaseResult(null);
    setGuaranteedResult(null);
    setScreen('campaign');
    setToast(`Ranura ${slot} cargada (${FACTION_INFO[res.faction].name}).`);
  };

  const handleDeleteSlot = (slot: 1 | 2 | 3) => {
    deleteSaveSlot(slot);
    playSfx('click');
    setToast(`Ranura ${slot} borrada.`);
  };

  // Exportar / Importar partida JSON
  const handleExport = () => {
    const json = exportSaveJson(root);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campana_helike_partida.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast('Partida exportada en formato JSON.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const imported = importSaveJson(String(reader.result ?? ''));
      if (imported) {
        setRoot({ ...imported, lastSavedAt: new Date().toISOString() });
        setSaveModalOpen(false);
        setToast('Partida importada correctamente.');
      } else {
        setToast('Archivo de partida no válido.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Clic secreto en la rosa de los vientos (5 clics -> modo prueba)
  const handleCompassSecret = () => {
    compassClicksRef.current += 1;
    if (compassClicksRef.current >= 5) {
      compassClicksRef.current = 0;
      setDebugOpen(true);
    }
  };

  // Acciones de tienda
  const applyShopTransform = (fn: (s: typeof currentSave) => typeof currentSave | null, msg: string) => {
    const next = fn(currentSave);
    if (!next) return;
    playSfx('coin');
    setRoot((prev) => ({
      ...prev,
      saves: { ...prev.saves, [activeFaction]: next },
    }));
    setToast(msg);
  };

  // Si hay varias tropas caídas y el usuario cierra el modal sin elegir, recuperar la primera gratis
  const flushFreeReviveIfPending = () => {
    if (phaseResult && phaseResult.fallenChoices.length > 0 && !phaseResult.revivedUnitName) {
      const first = phaseResult.fallenChoices[0];
      const next = reviveUnitForFree(currentSave, first.uid);
      if (next) {
        setRoot((prev) => ({
          ...prev,
          saves: { ...prev.saves, [activeFaction]: next },
        }));
        setToast(`Recuperada gratis: ${UNIT_DEFS[first.defId].name}.`);
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Barra superior persistente en pantallas de juego (energía, monedas, nivel, fase) */}
      {screen !== 'title' && (
        <header className="sticky top-0 z-30 border-b border-[#8d6f45] bg-[#2a1d13] text-[#f3e8d0] shadow-md">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-13 flex items-center justify-between gap-3">
            {/* Zona 1: Marca / regreso */}
            <button
              type="button"
              onClick={() => setScreen(screen === 'battle' ? 'battle' : 'campaign')}
              className="font-display text-[13px] sm:text-base font-bold tracking-wide text-[#f0d181] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="sm:hidden">Helike</span>
              <span className="hidden sm:inline">Campaña de Helike</span>
            </button>

            {/* Zona 2: Indicadores siempre visibles */}
            <div className="flex items-center gap-2.5 sm:gap-5 text-[11px] sm:text-xs tabular-nums">
              <div className="flex items-center gap-1 whitespace-nowrap" title={`Siguiente recarga (+${ENERGY_CONFIG.DAILY_GRANT}) en ${energyCountdown}`}>
                <Zap className="w-3.5 h-3.5 text-[#f4c64d]" />
                <span className="font-semibold">{root.energy.amount}</span>
                <span className="hidden md:inline text-[#cbb792]">energía</span>
              </div>
              <div className="flex items-center gap-1 whitespace-nowrap">
                <Coins className="w-3.5 h-3.5 text-[#e6b34b]" />
                <span className="font-semibold">{currentSave.coins}</span>
                <span className="hidden md:inline text-[#cbb792]">monedas</span>
              </div>
              <div className="flex items-center gap-1 whitespace-nowrap">
                <Shield className="w-3.5 h-3.5 text-[#cbb792]" />
                <span>
                  <span className="sm:hidden">N{screen === 'battle' && battle ? battle.level : currentSave.currentLevel}</span>
                  <span className="hidden sm:inline">Nivel {screen === 'battle' && battle ? battle.level : currentSave.currentLevel}</span>
                  {screen === 'battle' && battle ? ` · F${battle.phaseIndex + 1}` : ''}
                </span>
              </div>
            </div>

            {/* Zona 3: Utilidades compactas */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSaveModalOpen(true)}
                className="px-2.5 py-1.5 rounded bg-[#3b291b] hover:bg-[#4e3724] border border-[#8d6f45]/70 text-[#f3e8d0] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title="Guardar, cargar o exportar partida"
                aria-label="Guardar partida"
              >
                <Save className="w-3.5 h-3.5 text-[#f0d181]" />
                <span className="hidden sm:inline">Guardar</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => setRoot((prev) => ({ ...prev, muted: !prev.muted }))}
                className="p-1.5 rounded hover:bg-[#3f2d1e] text-[#e5d4b3] cursor-pointer"
                title={root.muted ? 'Activar sonido' : 'Silenciar sonido'}
                aria-label={root.muted ? 'Activar sonido' : 'Silenciar sonido'}
              >
                {root.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Aviso breve (toast) */}
      {toast && (
        <div
          className="fixed bottom-4 right-4 z-50 panel-pergamino-oscuro px-4 py-2.5 rounded-md text-xs font-medium animate-modal-in"
          role="status"
        >
          {toast}
        </div>
      )}

      {/* ================= PANTALLA DE INICIO ================= */}
      {screen === 'title' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 relative overflow-hidden">
          {/* Fondo cartográfico SVG sutil */}
          <svg
            viewBox="0 0 1440 900"
            className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
            aria-hidden="true"
          >
            <circle cx="720" cy="450" r="390" fill="none" stroke="#8d642a" strokeWidth="1.5" strokeDasharray="8 8" />
            <circle cx="720" cy="450" r="280" fill="none" stroke="#b99d6e" strokeWidth="1" />
            <line x1="0" y1="450" x2="1440" y2="450" stroke="#b99d6e" strokeWidth="0.8" />
            <line x1="720" y1="0" x2="720" y2="900" stroke="#b99d6e" strokeWidth="0.8" />
            <path d="M120 760 Q360 660 620 710 T1120 620 T1380 540" fill="none" stroke="#234e69" strokeWidth="3" opacity="0.45" />
          </svg>

          <div className="relative z-10 max-w-2xl w-full text-center space-y-6">
            <div className="flex justify-center">
              <CompassRoseSvg className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow" />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold tracking-[0.22em] uppercase text-[#7a582e]">
                237–228 a. C. · Iberia
              </div>
              <h1 className="font-display text-4xl sm:text-6xl font-bold text-[#2c2015] tracking-tight leading-tight">
                Campaña de Helike
              </h1>
              <p className="text-base sm:text-lg text-[#55402c] max-w-xl mx-auto leading-relaxed">
                Estrategia táctica por turnos de 20 niveles entre Cartago de Amílcar Barca y la coalición íbera de Orisón.
              </p>
            </div>

            <div className="flex items-center justify-center gap-6 py-2">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#622052]">
                <UnitIconSvg defId="elefante" faction="cartago" className="w-16 h-16 drop-shadow-[0_2px_2px_rgba(24,16,8,0.35)]" />
                <span>Cartago</span>
              </div>
              <span className="text-[#8d642a] font-display text-xl">vs</span>
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#8f2424]">
                <UnitIconSvg defId="carro_fuego" faction="ibero" flipX className="w-16 h-16 drop-shadow-[0_2px_2px_rgba(24,16,8,0.35)]" />
                <span>Coalición de Orisón</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  playSfx('horn');
                  setScreen('faction');
                }}
                className="btn-bronce px-8 py-3.5 rounded-md text-base font-bold cursor-pointer tracking-wide"
              >
                Comenzar campaña
              </button>
            </div>

            <p className="text-xs text-[#6f583f] pt-3">
              Ratón o táctil · Cuadrícula 12×8 · Energía diaria +{ENERGY_CONFIG.DAILY_GRANT} · Guardado automático local
            </p>
          </div>
        </main>
      )}

      {/* ================= SELECCIÓN DE BANDO ================= */}
      {screen === 'faction' && (
        <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2c2015]">
              Elige tu bando
            </h1>
            <p className="text-sm text-[#5f4b37]">
              Cada bando conserva su propio ejército, monedas y progreso. La energía común es de{' '}
              <span className="font-bold text-[#2c2015] tabular-nums">{root.energy.amount}</span>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            {(['cartago', 'ibero'] as FactionId[]).map((fId) => {
              const info = FACTION_INFO[fId];
              const fSave = root.saves[fId];
              const isCar = fId === 'cartago';
              return (
                <div
                  key={fId}
                  className="panel-pergamino rounded-lg p-6 flex flex-col justify-between gap-5"
                  style={{
                    borderTopWidth: 5,
                    borderTopColor: info.colorPrimary,
                  }}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2
                          className="font-display text-2xl font-bold"
                          style={{ color: info.colorPrimary }}
                        >
                          {info.name}
                        </h2>
                        <div className="text-xs font-semibold text-[#6f583f]">
                          {info.leader}
                        </div>
                      </div>
                      <UnitIconSvg
                        defId={isCar ? 'amilcar' : 'orison'}
                        faction={fId}
                        className="w-[72px] h-[72px] shrink-0 drop-shadow-[0_2px_2px_rgba(24,16,8,0.35)]"
                      />
                    </div>

                    <p className="text-sm text-[#3d2e1f] leading-relaxed">
                      {info.description}
                    </p>

                    <div className="flex items-center gap-2.5 py-2 border-y border-[#d6c29e]">
                      {(isCar
                        ? (['inf_libio', 'cab_numida', 'elefante', 'honderos_bal'] as UnitId[])
                        : (['falcata', 'escutarios', 'carro_fuego', 'lanceros_ib'] as UnitId[])
                      ).map((uId) => (
                        <div key={uId} className="w-12 h-12 rounded bg-[#e8d9b8] border border-[#c8b28c] flex items-center justify-center p-0.5 shrink-0">
                          <UnitIconSvg defId={uId} faction={fId} className="w-full h-full drop-shadow-[0_1px_1px_rgba(24,16,8,0.35)]" />
                        </div>
                      ))}
                      <span className="text-[11px] text-[#5f4b37] leading-tight">
                        {info.subtitle}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                      <div className="p-2 rounded bg-[#e8d9b8]/65">
                        <div className="text-[#6f583f]">Niveles</div>
                        <div className="font-bold text-[#2c2015]">{fSave.completedLevels.length}/20</div>
                      </div>
                      <div className="p-2 rounded bg-[#e8d9b8]/65">
                        <div className="text-[#6f583f]">Monedas</div>
                        <div className="font-bold text-[#2c2015]">{fSave.coins}</div>
                      </div>
                      <div className="p-2 rounded bg-[#e8d9b8]/65">
                        <div className="text-[#6f583f]">Ejército</div>
                        <div className="font-bold text-[#2c2015]">{fSave.army.filter((u) => !u.dead).length} uds.</div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setActiveFaction(fId);
                      setScreen('campaign');
                    }}
                    className={`${isCar ? 'btn-cartago' : 'btn-ibero'} w-full py-3 rounded-md text-sm font-bold cursor-pointer`}
                  >
                    {fSave.completedLevels.length > 0 || fSave.currentPhase > 0
                      ? `Continuar con ${info.name}`
                      : `Jugar con ${info.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* ================= MAPA DE CAMPAÑA ================= */}
      {screen === 'campaign' && (
        <main className="flex-1">
          <CampaignMap
            save={currentSave}
            energy={root.energy.amount}
            energyCountdown={energyCountdown}
            canClaimDaily={dailyStatus.canClaim}
            dailyRewardTier={dailyStatus.tier}
            onOpenDailyReward={() => setDailyRewardOpen(true)}
            onOpenHistory={(level, autoSpeak = false) =>
              setHistoryModal({ open: true, level, autoSpeak })
            }
            onStartPhase={startPhase}
            onStartAutoLevel={startAutoLevel}
            onGuaranteedVictory={handleGuaranteedVictory}
            onOpenShop={() => setScreen('shop')}
            onSwitchFaction={() => setScreen('faction')}
            onCompassSecretClick={handleCompassSecret}
          />
        </main>
      )}

      {/* ================= BATALLA ================= */}
      {screen === 'battle' && battle && (
        <main className="flex-1">
          <BattleView
            battle={battle}
            popups={popups}
            isAutoMode={isAutoMode}
            autoSpeed={autoSpeed}
            onSetAutoSpeed={setAutoSpeed}
            enemySpeed={enemySpeed}
            onSetEnemySpeed={handleSetEnemySpeed}
            onInstantAutoResolve={handleInstantAutoResolve}
            onMoveUnit={handleMoveUnit}
            onAttackUnit={handleAttackUnit}
            onEndTurn={handleEndTurn}
            onAbandon={handleAbandonBattle}
          />
        </main>
      )}

      {/* ================= TIENDA ================= */}
      {screen === 'shop' && (
        <main className="flex-1">
          <ShopView
            save={currentSave}
            onBuy={(id) => applyShopTransform((s) => buyUnit(s, id), 'Unidad reclutada.')}
            onRecover={(uid) => applyShopTransform((s) => recoverUnit(s, uid), 'Unidad recuperada.')}
            onHeal={(uid) => applyShopTransform((s) => healUnit(s, uid), 'Unidad curada.')}
            onUpgrade={(uid) => applyShopTransform((s) => upgradeUnit(s, uid), 'Rango mejorado (+10 %).')}
            onToggleDeploy={(uid) =>
              applyShopTransform((s) => toggleDeployUnit(s, uid), 'Despliegue actualizado.')
            }
            onBack={() => setScreen('campaign')}
          />
        </main>
      )}

      {/* ================= CELEBRACIÓN FINAL (NIVEL 20) ================= */}
      {screen === 'finale' && (
        <main className="flex-1">
          <VictoryFinale
            save={currentSave}
            onPlayOtherFaction={(other) => {
              setActiveFaction(other);
              setScreen('campaign');
            }}
            onReturnToMap={() => setScreen('campaign')}
          />
        </main>
      )}

      {/* ================= DIÁLOGOS ================= */}
      {dialogue && (
        <DialogueModal
          lines={dialogue.lines}
          title={dialogue.title}
          onFinish={dialogue.onDone}
        />
      )}

      {/* ================= RESULTADO DE FASE ================= */}
      {phaseResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(26, 18, 11, 0.72)' }}
          role="dialog"
          aria-modal="true"
          aria-label={phaseResult.won ? 'Victoria de fase' : 'Derrota de fase'}
        >
          <div className="panel-pergamino w-full max-w-md rounded-lg p-6 space-y-4 text-center animate-modal-in">
            <h2
              className="font-display text-2xl font-bold"
              style={{ color: phaseResult.won ? '#2f6b3a' : '#8f2424' }}
            >
              {phaseResult.won
                ? phaseResult.levelCompleted
                  ? `¡Nivel ${phaseResult.level} completado!`
                  : `¡Fase ${phaseResult.phaseIndex + 1} superada!`
                : 'Derrota'}
            </h2>
            <p className="text-sm text-[#3a2b1d]">{phaseResult.reason}</p>

            {/* Animación de tirada del 10 % de recuperación de energía */}
            {phaseResult.won && (
              <div className="p-3 rounded bg-[#e8d9b8]/80 border border-[#c8b28c] flex items-center justify-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center border-2 border-[#8d642a] bg-[#f4c64d] animate-coin-spin"
                  aria-hidden="true"
                >
                  <Zap className="w-5 h-5 text-[#2c2015]" />
                </div>
                <div className="text-left text-xs">
                  <div className="font-semibold text-[#2c2015]">
                    Tirada de energía (10 %)
                  </div>
                  <div
                    className={
                      phaseResult.energyRefunded
                        ? 'text-[#2f6b3a] font-bold'
                        : 'text-[#5f4b37]'
                    }
                  >
                    {phaseResult.energyRefunded
                      ? '¡Suerte! Recuperas +1 energía.'
                      : 'Sin recuperación esta vez.'}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
              <div className="p-2.5 rounded bg-[#faf4e8] border border-[#d6c29e]">
                <div className="text-[#6f583f]">Monedas ganadas</div>
                <div className="font-bold text-base text-[#2c2015]">+{phaseResult.coinsEarned}</div>
              </div>
              <div className="p-2.5 rounded bg-[#faf4e8] border border-[#d6c29e]">
                <div className="text-[#6f583f]">Bajas sufridas</div>
                <div className="font-bold text-base text-[#2c2015]">{phaseResult.casualties}</div>
              </div>
            </div>

            {phaseResult.won && (
              <div className="p-2.5 rounded bg-[#e6eedf] border border-[#7b9a6f] text-xs text-[#234d2c] font-medium">
                Todas las tropas supervivientes han recuperado el 100 % de su salud.
              </div>
            )}

            {phaseResult.won && (
              <button
                type="button"
                onClick={() =>
                  setHistoryModal({ open: true, level: phaseResult.level, autoSpeak: true })
                }
                className="w-full py-2 px-3 rounded-md border border-[#b99d6e] bg-[#f8f1df] hover:bg-[#ece0c3] text-[#3a2a19] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#8d642a]" />
                Narrar la historia de este episodio
              </button>
            )}

            {phaseResult.won && phaseResult.revivedUnitName && (
              <div className="p-2.5 rounded bg-[#e6eedf] border border-[#7b9a6f] text-xs text-[#234d2c]">
                Tropa caída recuperada gratis:{' '}
                <span className="font-bold">{phaseResult.revivedUnitName}</span>
              </div>
            )}

            {phaseResult.won && phaseResult.fallenChoices.length > 1 && !phaseResult.revivedUnitName && (
              <div className="p-3 rounded bg-[#f5ead4] border border-[#c9a86c] text-left space-y-2">
                <div className="text-xs font-semibold text-[#2c2015]">
                  Elige 1 tropa perdida para regresar gratis:
                </div>
                <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto">
                  {phaseResult.fallenChoices.map((u) => {
                    const def = UNIT_DEFS[u.defId];
                    return (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() => {
                          const updated = reviveUnitForFree(currentSave, u.uid);
                          if (!updated) return;
                          playSfx('rally');
                          setRoot((prev) => ({
                            ...prev,
                            saves: { ...prev.saves, [activeFaction]: updated },
                          }));
                          setPhaseResult((prev) =>
                            prev ? { ...prev, revivedUnitName: def.name, fallenChoices: [] } : null
                          );
                        }}
                        className="btn-secundario px-2.5 py-1.5 rounded flex items-center gap-2 text-xs font-semibold cursor-pointer text-left"
                      >
                        <UnitIconSvg defId={u.defId} faction={activeFaction} className="w-6 h-6 shrink-0" />
                        <span className="flex-1 truncate">{def.name}</span>
                        <span className="text-[10px] text-[#2f6b3a] whitespace-nowrap">Recuperar gratis</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!phaseResult.won && !phaseResult.isReplay && (
              <p className="text-xs text-[#5f4b37]">
                Tu ejército vuelve al estado que tenía al comenzar esta fase. No se gana dinero al perder.
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
              {phaseResult.won ? (
                phaseResult.levelCompleted ? (
                  phaseResult.level === BOARD_CONFIG.MAX_LEVEL && !phaseResult.isReplay ? (
                    <button
                      type="button"
                      onClick={() => {
                        flushFreeReviveIfPending();
                        setPhaseResult(null);
                        setScreen('finale');
                      }}
                      className="btn-bronce px-5 py-2.5 rounded-md text-sm font-bold cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4" />
                      Ver celebración final
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          flushFreeReviveIfPending();
                          setPhaseResult(null);
                          setScreen('shop');
                        }}
                        className="btn-bronce px-4 py-2.5 rounded-md text-sm font-semibold cursor-pointer"
                      >
                        Abrir tienda
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          flushFreeReviveIfPending();
                          setPhaseResult(null);
                          setScreen('campaign');
                        }}
                        className="btn-secundario px-4 py-2.5 rounded-md text-sm font-semibold cursor-pointer"
                      >
                        Ir al mapa
                      </button>
                    </>
                  )
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={root.energy.amount < ENERGY_CONFIG.COST_PER_PHASE}
                      onClick={() => {
                        flushFreeReviveIfPending();
                        const nextP = (phaseResult.phaseIndex + 1) as 0 | 1 | 2;
                        const lv = phaseResult.level;
                        const rep = phaseResult.isReplay;
                        setPhaseResult(null);
                        startPhase(lv, nextP, rep);
                      }}
                      className="btn-bronce px-4 py-2.5 rounded-md text-sm font-semibold cursor-pointer"
                    >
                      Siguiente fase (Fase {phaseResult.phaseIndex + 2})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        flushFreeReviveIfPending();
                        setPhaseResult(null);
                        setScreen('campaign');
                      }}
                      className="btn-secundario px-4 py-2.5 rounded-md text-sm font-semibold cursor-pointer"
                    >
                      Volver al mapa
                    </button>
                  </>
                )
              ) : (
                <>
                  <button
                    type="button"
                    disabled={root.energy.amount < ENERGY_CONFIG.COST_PER_PHASE}
                    onClick={() => {
                      const lv = phaseResult.level;
                      const p = phaseResult.phaseIndex;
                      const rep = phaseResult.isReplay;
                      setPhaseResult(null);
                      startPhase(lv, p, rep);
                    }}
                    className="btn-ibero px-4 py-2.5 rounded-md text-sm font-semibold cursor-pointer"
                  >
                    Reintentar fase
                  </button>
                  <button
                    type="button"
                    disabled={root.energy.amount < ENERGY_CONFIG.COST_PER_PHASE}
                    onClick={() => {
                      const lv = phaseResult.level;
                      const rep = phaseResult.isReplay;
                      setPhaseResult(null);
                      startPhase(lv, 0, rep);
                    }}
                    className="btn-secundario px-4 py-2.5 rounded-md text-xs font-semibold cursor-pointer"
                  >
                    Reiniciar nivel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhaseResult(null);
                      setScreen('campaign');
                    }}
                    className="btn-secundario px-4 py-2.5 rounded-md text-xs font-semibold cursor-pointer"
                  >
                    Mapa
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= RESULTADO DE VICTORIA ASEGURADA ================= */}
      {guaranteedResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(26, 18, 11, 0.72)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Victoria asegurada"
        >
          <div className="panel-pergamino w-full max-w-md rounded-lg p-6 space-y-4 text-center animate-modal-in">
            <h2 className="font-display text-2xl font-bold text-[#2f6b3a]">
              {guaranteedResult.mode === 'level'
                ? `¡Nivel ${guaranteedResult.level} asegurado!`
                : `¡Fase ${(guaranteedResult.phaseIndex ?? 0) + 1} asegurada!`}
            </h2>
            <p className="text-sm text-[#3a2b1d]">
              Victoria instantánea sin combate, sin bajas ni heridas.
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
              <div className="p-2.5 rounded bg-[#faf4e8] border border-[#d6c29e]">
                <div className="text-[#6f583f]">Monedas ganadas</div>
                <div className="font-bold text-base text-[#2c2015]">+{guaranteedResult.coinsEarned}</div>
              </div>
              <div className="p-2.5 rounded bg-[#faf4e8] border border-[#d6c29e]">
                <div className="text-[#6f583f]">Energía gastada</div>
                <div className="font-bold text-base text-[#2c2015]">-{guaranteedResult.energySpent}</div>
              </div>
            </div>

            <div className="p-3 rounded bg-[#e8d9b8]/80 border border-[#c8b28c] flex items-center justify-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center border-2 border-[#8d642a] bg-[#f4c64d] animate-coin-spin"
                aria-hidden="true"
              >
                <Zap className="w-5 h-5 text-[#2c2015]" />
              </div>
              <div className="text-left text-xs">
                <div className="font-semibold text-[#2c2015]">
                  {guaranteedResult.phasesWon === 1
                    ? 'Tirada de energía (10 %)'
                    : `${guaranteedResult.phasesWon} tiradas de energía (10 % c/u)`}
                </div>
                <div
                  className={
                    guaranteedResult.energyRefunded > 0
                      ? 'text-[#2f6b3a] font-bold'
                      : 'text-[#5f4b37]'
                  }
                >
                  {guaranteedResult.energyRefunded > 0
                    ? `¡Suerte! Recuperas +${guaranteedResult.energyRefunded} energía.`
                    : 'Sin recuperación esta vez.'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setGuaranteedResult(null)}
              className="btn-bronce w-full py-2.5 rounded-md text-sm font-semibold cursor-pointer"
            >
              Aceptar
            </button>
          </div>
        </div>
      )}

      {/* ================= MODO DE PRUEBA OCULTO (Ctrl+Shift+D) ================= */}
      {debugOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(20, 14, 9, 0.72)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Modo de prueba"
        >
          <div className="panel-pergamino w-full max-w-sm rounded-lg p-5 space-y-3 animate-modal-in">
            <div className="flex items-center justify-between border-b border-[#d6c29e] pb-2">
              <h3 className="font-display font-bold text-base text-[#2c2015] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#a14526]" />
                Modo de prueba
              </h3>
              <button
                type="button"
                onClick={() => setDebugOpen(false)}
                className="text-xs font-semibold text-[#5f4b37] cursor-pointer"
              >
                Cerrar
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  setRoot((prev) => ({
                    ...prev,
                    energy: { ...prev.energy, amount: prev.energy.amount + 20 },
                  }));
                  setToast('+20 energía añadida.');
                }}
                className="btn-bronce py-2 rounded text-xs font-semibold cursor-pointer"
              >
                +20 energía común
              </button>
              <button
                type="button"
                onClick={() => {
                  setRoot((prev) => ({
                    ...prev,
                    saves: {
                      ...prev.saves,
                      [activeFaction]: {
                        ...prev.saves[activeFaction],
                        coins: prev.saves[activeFaction].coins + 500,
                      },
                    },
                  }));
                  setToast('+500 monedas añadidas.');
                }}
                className="btn-bronce py-2 rounded text-xs font-semibold cursor-pointer"
              >
                +500 monedas ({FACTION_INFO[activeFaction].name})
              </button>
              <button
                type="button"
                onClick={() => {
                  setRoot((prev) => ({
                    ...prev,
                    saves: {
                      ...prev.saves,
                      [activeFaction]: {
                        ...prev.saves[activeFaction],
                        highestUnlockedLevel: 20,
                        completedLevels: Array.from({ length: 19 }, (_, i) => i + 1),
                        shopOpen: true,
                      },
                    },
                  }));
                  setToast('Niveles 1–19 completados y 20 desbloqueado.');
                }}
                className="btn-secundario py-2 rounded text-xs font-semibold cursor-pointer"
              >
                Desbloquear hasta nivel 20 y abrir tienda
              </button>
              <button
                type="button"
                onClick={() => {
                  setDebugOpen(false);
                  setScreen('finale');
                }}
                className="btn-secundario py-2 rounded text-xs font-semibold cursor-pointer"
              >
                Ver celebración final
              </button>
            </div>
            <p className="text-[11px] text-[#6f583f]">
              Atajo: Ctrl+Shift+D o 5 clics en la rosa de los vientos del mapa.
            </p>
          </div>
        </div>
      )}

      {/* ================= RECOMPENSA DIARIA ================= */}
      {dailyRewardOpen && (
        <DailyRewardModal
          status={dailyStatus}
          activeFaction={activeFaction}
          energyCountdown={energyCountdown}
          onClaim={handleClaimDailyReward}
          onClose={() => setDailyRewardOpen(false)}
        />
      )}

      {/* ================= GUARDAR Y CARGAR PARTIDA ================= */}
      {saveModalOpen && (
        <SaveLoadModal
          root={root}
          activeFaction={activeFaction}
          onQuickSave={handleQuickSave}
          onSaveToSlot={handleSaveToSlot}
          onLoadFromSlot={handleLoadFromSlot}
          onDeleteSlot={handleDeleteSlot}
          onExport={handleExport}
          onImportClick={() => fileInputRef.current?.click()}
          onClose={() => setSaveModalOpen(false)}
        />
      )}

      {/* ================= CRÓNICA HISTÓRICA Y NARRADOR ================= */}
      {historyModal.open && (
        <HistoryNarratorModal
          save={currentSave}
          activeFaction={activeFaction}
          initialLevel={historyModal.level}
          autoSpeak={historyModal.autoSpeak}
          onClose={() => setHistoryModal({ open: false, autoSpeak: false })}
        />
      )}
    </div>
  );
}
