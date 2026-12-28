import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, FastForward, Flag, Flame, Shield, SkipForward, Swords, Zap } from 'lucide-react';
import {
  BOARD_CONFIG,
  PHASE_LABELS,
  TERRAIN_RULES,
  TerrainType,
  UNIT_DEFS,
} from '../game/config';
import {
  computeCombatPreview,
  getAttackRangeTiles,
  getAttackableTargets,
  getEffectiveRange,
  getMoraleStateLabel,
  getReachableTiles,
  getUnitStatsWithRank,
  isInGeneralAura,
  isUnitActive,
  manhattan,
} from '../game/rules';
import { BattleState, BattleUnit, CombatPreview } from '../game/types';
import { TerrainDecorSvg, UnitIconSvg } from './SvgArtwork';

export interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface AnchorRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

interface BattleViewProps {
  battle: BattleState;
  popups: FloatingPopup[];
  isAutoMode: boolean;
  autoSpeed: 1 | 2 | 4;
  onSetAutoSpeed: (s: 1 | 2 | 4) => void;
  enemySpeed: 1 | 2;
  onSetEnemySpeed: (s: 1 | 2) => void;
  onInstantAutoResolve: () => void;
  onMoveUnit: (unitUid: string, x: number, y: number) => void;
  onAttackUnit: (attackerUid: string, defenderUid: string) => void;
  onEndTurn: () => void;
  onAbandon: () => void;
}

const TERRAIN_BG: Record<TerrainType, string> = {
  llanura: '#e6d6b4',
  colina: '#ccb080',
  bosque: '#b7c296',
  rio: '#2f6d8c',
  vado: '#7ba6b8',
  poblado: '#d9c099',
};

export const BattleView: React.FC<BattleViewProps> = ({
  battle,
  popups,
  isAutoMode,
  autoSpeed,
  onSetAutoSpeed,
  enemySpeed,
  onSetEnemySpeed,
  onInstantAutoResolve,
  onMoveUnit,
  onAttackUnit,
  onEndTurn,
  onAbandon,
}) => {
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [pendingPreview, setPendingPreview] = useState<CombatPreview | null>(null);
  const [pendingAnchorRect, setPendingAnchorRect] = useState<AnchorRect | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [inspectedTerrain, setInspectedTerrain] = useState<TerrainType | null>(null);
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [battle.logs.length]);

  // Limpiar selección si cambia el turno o la unidad muere
  useEffect(() => {
    if (battle.activeSide !== 'player' || isAutoMode) {
      setSelectedUid(null);
      setPendingPreview(null);
      setPendingAnchorRect(null);
    } else if (selectedUid) {
      const u = battle.units.find((x) => x.uid === selectedUid);
      if (!u || !isUnitActive(u)) {
        setSelectedUid(null);
        setPendingPreview(null);
        setPendingAnchorRect(null);
      }
    }
  }, [battle.activeSide, battle.turn, battle.units, isAutoMode, selectedUid]);

  const closePreview = useCallback(() => {
    setPendingPreview(null);
    setPendingAnchorRect(null);
  }, []);

  const confirmAttack = useCallback(() => {
    if (!pendingPreview) return;
    const { attackerUid, defenderUid } = pendingPreview;
    setPendingPreview(null);
    setPendingAnchorRect(null);
    onAttackUnit(attackerUid, defenderUid);
  }, [pendingPreview, onAttackUnit]);

  // Actualizar ancla del popup al hacer scroll o redimensionar la ventana
  useEffect(() => {
    if (!pendingPreview) return;
    const defender = battle.units.find((u) => u.uid === pendingPreview.defenderUid);
    if (!defender) return;

    const updateAnchor = () => {
      const el = document.querySelector(`[data-tile="${defender.x},${defender.y}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        setPendingAnchorRect({
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        });
      }
    };

    window.addEventListener('resize', updateAnchor);
    window.addEventListener('scroll', updateAnchor, { passive: true, capture: true });
    return () => {
      window.removeEventListener('resize', updateAnchor);
      window.removeEventListener('scroll', updateAnchor, { capture: true });
    };
  }, [pendingPreview, battle.units]);

  // Escape cierra, Enter confirma y clic fuera cierra el cuadro flotante
  useEffect(() => {
    if (!pendingPreview) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePreview();
      } else if (e.key === 'Enter') {
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl && activeEl.closest('[data-preview-popup="true"]') && activeEl.dataset.previewConfirm !== 'true') {
          return;
        }
        e.preventDefault();
        confirmAttack();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-preview-popup="true"]')) return;
      if (target.closest('[data-attackable-enemy="true"]')) return;
      closePreview();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [pendingPreview, closePreview, confirmAttack]);

  // Índice memorizado de unidades activas por coordenada para evitar búsquedas repetidas
  const unitByTile = useMemo(() => {
    const map = new Map<string, BattleUnit>();
    for (const u of battle.units) {
      if (isUnitActive(u)) {
        map.set(`${u.x},${u.y}`, u);
      }
    }
    return map;
  }, [battle.units]);

  const popupsByTile = useMemo(() => {
    const map = new Map<string, FloatingPopup[]>();
    for (const p of popups) {
      const key = `${p.x},${p.y}`;
      const list = map.get(key);
      if (list) list.push(p);
      else map.set(key, [p]);
    }
    return map;
  }, [popups]);

  const selectedUnit = useMemo(
    () => battle.units.find((u) => u.uid === selectedUid && isUnitActive(u)) ?? null,
    [battle.units, selectedUid]
  );

  const reachableMap = useMemo(() => {
    if (!selectedUnit || selectedUnit.owner !== 'player' || battle.activeSide !== 'player' || isAutoMode) {
      return new Map<string, { x: number; y: number; cost: number; lineDist: number }>();
    }
    if (selectedUnit.routed || selectedUnit.panicTurns > 0) return new Map();
    if (selectedUnit.hasActed && selectedUnit.postAttackMovesLeft > 0) {
      return getReachableTiles(battle, selectedUnit, selectedUnit.postAttackMovesLeft);
    }
    if (selectedUnit.hasMoved) return new Map();
    return getReachableTiles(battle, selectedUnit);
  }, [battle, selectedUnit, isAutoMode]);

  // Rango completo de ataque de la tropa aliada (vacías y ocupadas), atenuado si ya ha atacado
  const attackRangeSet = useMemo(() => {
    if (!selectedUnit || selectedUnit.owner !== 'player' || isAutoMode) {
      return new Set<string>();
    }
    return getAttackRangeTiles(battle, selectedUnit);
  }, [battle, selectedUnit, isAutoMode]);

  const attackRangeDimmed = Boolean(
    selectedUnit &&
      (selectedUnit.hasActed ||
        selectedUnit.routed ||
        selectedUnit.panicTurns > 0 ||
        battle.activeSide !== 'player')
  );

  const attackableSet = useMemo(() => {
    const s = new Set<string>();
    if (!selectedUnit || selectedUnit.owner !== 'player' || battle.activeSide !== 'player' || isAutoMode) return s;
    if (selectedUnit.routed || selectedUnit.panicTurns > 0 || selectedUnit.hasActed) return s;
    for (const t of getAttackableTargets(battle, selectedUnit)) {
      s.add(t.uid);
    }
    return s;
  }, [battle, selectedUnit, isAutoMode]);

  const auraSet = useMemo(() => {
    const s = new Set<string>();
    if (!selectedUnit || !UNIT_DEFS[selectedUnit.defId].isGeneral) return s;
    const radius = UNIT_DEFS[selectedUnit.defId].auraRadius ?? 2;
    for (let y = Math.max(0, selectedUnit.y - radius); y <= Math.min(BOARD_CONFIG.ROWS - 1, selectedUnit.y + radius); y++) {
      for (let x = Math.max(0, selectedUnit.x - radius); x <= Math.min(BOARD_CONFIG.COLS - 1, selectedUnit.x + radius); x++) {
        if (manhattan(selectedUnit, { x, y }) <= radius) {
          s.add(`${x},${y}`);
        }
      }
    }
    return s;
  }, [selectedUnit]);

  const splashSet = useMemo(() => {
    const s = new Set<string>();
    if (pendingPreview) {
      for (const sp of pendingPreview.splashTargets) {
        s.add(`${sp.x},${sp.y}`);
      }
    }
    return s;
  }, [pendingPreview]);

  const handleTileClick = useCallback(
    (x: number, y: number, el: HTMLButtonElement | null) => {
      if (battle.status !== 'active' || isAutoMode || battle.activeSide !== 'player') return;
      setInspectedTerrain(battle.terrain[y][x]);

      const clickedUnit = unitByTile.get(`${x},${y}`);

      // Si hay una unidad seleccionada y pulsamos un enemigo alcanzable -> abrir/cambiar cuadro flotante
      if (selectedUnit && clickedUnit && clickedUnit.owner === 'enemy' && attackableSet.has(clickedUnit.uid)) {
        const preview = computeCombatPreview(battle, selectedUnit, clickedUnit);
        setPendingPreview(preview);
        if (el) {
          const r = el.getBoundingClientRect();
          setPendingAnchorRect({
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          });
        }
        return;
      }

      // Si hay una unidad seleccionada y pulsamos una casilla azul de movimiento -> mover
      if (selectedUnit && !clickedUnit && reachableMap.has(`${x},${y}`)) {
        closePreview();
        onMoveUnit(selectedUnit.uid, x, y);
        return;
      }

      // Seleccionar o inspeccionar cualquier unidad
      closePreview();
      if (clickedUnit) {
        setSelectedUid(clickedUnit.uid);
      } else {
        setSelectedUid(null);
      }
    },
    [battle, isAutoMode, unitByTile, selectedUnit, attackableSet, reachableMap, onMoveUnit, closePreview]
  );

  const playerAliveCount = battle.units.filter((u) => u.owner === 'player' && isUnitActive(u)).length;
  const enemyAliveCount = battle.units.filter((u) => u.owner === 'enemy' && isUnitActive(u)).length;
  const selectedReadyCount = battle.units.filter(
    (u) => u.owner === 'player' && isUnitActive(u) && !u.routed && u.panicTurns === 0 && (!u.hasMoved || !u.hasActed || u.postAttackMovesLeft > 0)
  ).length;

  const selectedDef = selectedUnit ? UNIT_DEFS[selectedUnit.defId] : null;
  const selectedTile = selectedUnit ? battle.terrain[selectedUnit.y][selectedUnit.x] : inspectedTerrain ?? 'llanura';
  const selectedStats = selectedUnit
    ? getUnitStatsWithRank(
        selectedUnit.defId,
        selectedUnit.rank,
        selectedUnit.owner === 'enemy' ? 1 + (battle.level - 1) * BOARD_CONFIG.ENEMY_SCALE_PER_LEVEL : 1
      )
    : null;
  const selectedMorale = selectedUnit ? getMoraleStateLabel(selectedUnit.morale) : null;
  const selectedInAura = selectedUnit ? isInGeneralAura(selectedUnit, battle.units) : null;

  return (
    <div className="max-w-[1440px] mx-auto px-2 sm:px-4 py-3 space-y-3">
      {/* Barra compacta de estado táctico */}
      <div className="panel-pergamino rounded-md px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-display text-sm font-bold text-[#2c2015]">
            {PHASE_LABELS[battle.phaseType]}
          </span>
          <span className="text-[#6f583f]">·</span>
          <span className="font-semibold text-[#2c2015] tabular-nums">Turno {battle.turn}</span>
          <span className="text-[#6f583f]">·</span>
          <span
            className={`font-semibold ${
              battle.activeSide === 'player' ? 'text-[#2f6b3a]' : 'text-[#8f2424]'
            }`}
          >
            {isAutoMode
              ? 'Modo automático en curso'
              : battle.activeSide === 'player'
              ? `Tu turno (${selectedReadyCount} listas)`
              : 'Turno enemigo'}
          </span>
          <span className="text-[#6f583f]">·</span>
          <span className="text-[#4a3827] tabular-nums">
            Fuerzas: {playerAliveCount} vs {enemyAliveCount}
          </span>
          {battle.phaseType === 'posicion' && battle.keyPoint && (
            <>
              <span className="text-[#6f583f]">·</span>
              <span className="font-semibold text-[#8d642a] tabular-nums flex items-center gap-1">
                <Flag className="w-3.5 h-3.5" />
                {battle.keyPointLabel}: {battle.keyPointHoldTurns}/{BOARD_CONFIG.HOLD_KEY_POINT_TURNS} turnos
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAutoMode ? (
            <>
              <div className="flex items-center gap-1 bg-[#e6d7b9] p-0.5 rounded border border-[#b99d6e]">
                {([1, 2, 4] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onSetAutoSpeed(s)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      autoSpeed === s ? 'bg-[#7d5520] text-[#fbf3e0]' : 'text-[#3a2b1d]'
                    }`}
                  >
                    ×{s}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onInstantAutoResolve}
                className="btn-bronce px-3 py-1.5 rounded text-xs font-semibold cursor-pointer flex items-center gap-1"
              >
                <Zap className="w-3.5 h-3.5" />
                Instantáneo
              </button>
            </>
          ) : (
            <>
              <div
                className="flex items-center gap-0.5 bg-[#e6d7b9] p-0.5 rounded border border-[#b99d6e]"
                role="group"
                aria-label="Velocidad del turno enemigo"
                title="Velocidad del turno enemigo"
              >
                <span className="text-[10px] font-semibold text-[#5f4b37] px-1.5 hidden sm:inline">IA</span>
                {([1, 2] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onSetEnemySpeed(s)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer tabular-nums ${
                      enemySpeed === s ? 'bg-[#7d5520] text-[#fbf3e0]' : 'text-[#3a2b1d]'
                    }`}
                    aria-pressed={enemySpeed === s}
                  >
                    ×{s}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={battle.activeSide !== 'player' || battle.status !== 'active'}
                onClick={onEndTurn}
                className="btn-bronce px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer flex items-center gap-1.5"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Terminar turno
              </button>

              {!confirmAbandon ? (
                <button
                  type="button"
                  onClick={() => setConfirmAbandon(true)}
                  className="btn-secundario px-3 py-1.5 rounded text-xs font-semibold cursor-pointer"
                >
                  Abandonar
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmAbandon(false);
                      onAbandon();
                    }}
                    className="btn-ibero px-2.5 py-1.5 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    Confirmar derrota
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAbandon(false)}
                    className="btn-secundario px-2 py-1.5 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Disposición principal: Tablero 12×8 + Panel derecho */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        {/* Tablero 12×8 */}
        <div className="xl:col-span-9 panel-pergamino rounded-lg p-2 sm:p-3 overflow-x-auto">
          <div
            className="grid gap-[1px] bg-[#3f2c17]/75 border-[3px] border-[#5f4324] rounded-md overflow-hidden min-w-[660px] mx-auto shadow-[inset_0_1px_0_rgba(255,232,184,0.35),0_4px_14px_rgba(32,20,10,0.28)]"
            style={{
              gridTemplateColumns: `repeat(${BOARD_CONFIG.COLS}, minmax(0, 1fr))`,
            }}
            data-testid="battle-grid"
          >
            {Array.from({ length: BOARD_CONFIG.ROWS }).map((_, y) =>
              Array.from({ length: BOARD_CONFIG.COLS }).map((__, x) => {
                const key = `${x},${y}`;
                const tile = battle.terrain[y][x];
                const unit = unitByTile.get(key);
                const isReachable = reachableMap.has(key);
                const isInAttackRange = attackRangeSet.has(key);
                const isAttackable = unit ? attackableSet.has(unit.uid) : false;
                const isSelected = unit?.uid === selectedUid;
                const isTargetedEnemy = Boolean(unit && pendingPreview?.defenderUid === unit.uid);
                const isKeyPoint = battle.keyPoint?.x === x && battle.keyPoint?.y === y;
                const inSelectedAura = auraSet.has(key) && !isSelected;
                const isSplashTarget = splashSet.has(key);
                const isDimmed = Boolean(
                  unit &&
                    unit.owner === 'player' &&
                    battle.activeSide === 'player' &&
                    unit.hasMoved &&
                    unit.hasActed &&
                    unit.postAttackMovesLeft === 0
                );

                return (
                  <BattleTile
                    key={key}
                    x={x}
                    y={y}
                    tile={tile}
                    unit={unit}
                    isReachable={isReachable}
                    isInAttackRange={isInAttackRange}
                    attackRangeDimmed={attackRangeDimmed}
                    isAttackable={isAttackable}
                    isSelected={isSelected}
                    isTargetedEnemy={isTargetedEnemy}
                    isDimmed={isDimmed}
                    isKeyPoint={isKeyPoint}
                    keyPointHoldTurns={battle.keyPointHoldTurns}
                    inSelectedAura={inSelectedAura}
                    isSplashTarget={isSplashTarget}
                    tilePopups={popupsByTile.get(key)}
                    onTileClick={handleTileClick}
                  />
                );
              })
            )}
          </div>
        </div>

        {/* Panel lateral derecho: Inspector + Registro de batalla */}
        <div className="xl:col-span-3 space-y-3">
          {/* Inspector de unidad */}
          <div className="panel-pergamino rounded-lg p-3.5 space-y-2.5">
            {selectedUnit && selectedDef && selectedStats && selectedMorale ? (
              <>
                <div className="flex items-start gap-2.5 pb-2 border-b border-[#d6c29e]">
                  <div
                    className="w-14 h-14 rounded flex items-center justify-center shrink-0 border-2 p-0.5"
                    style={{
                      backgroundColor: selectedUnit.faction === 'cartago' ? '#f1e4ed' : '#f4e4e2',
                      borderColor: selectedUnit.faction === 'cartago' ? '#622052' : '#8f2424',
                    }}
                  >
                    <UnitIconSvg
                      defId={selectedUnit.defId}
                      faction={selectedUnit.faction}
                      flipX={selectedUnit.owner === 'enemy'}
                      className="w-full h-full drop-shadow-[0_1px_1px_rgba(24,16,8,0.4)]"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-bold text-sm text-[#2c2015] leading-tight">
                      {selectedDef.name}
                    </div>
                    <div className="text-[11px] text-[#6f583f]">
                      {selectedUnit.owner === 'player' ? 'Aliada' : 'Enemiga'}
                      {selectedUnit.isCaptain ? ' · Capitán' : ''}
                      {selectedUnit.rank > 0 ? ` · Rango ${selectedUnit.rank}` : ''}
                    </div>
                  </div>
                </div>

                {/* Barras de HP y Moral */}
                <div className="space-y-1.5 text-[11px]">
                  <div>
                    <div className="flex justify-between font-semibold text-[#2c2015] tabular-nums">
                      <span>Vida (HP)</span>
                      <span>{selectedUnit.hp} / {selectedUnit.maxHp}</span>
                    </div>
                    <div className="w-full h-2 bg-[#d6c29e] rounded overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.max(0, Math.min(100, (selectedUnit.hp / selectedUnit.maxHp) * 100))}%`,
                          backgroundColor: '#2f6b3a',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between font-semibold text-[#2c2015] tabular-nums">
                      <span>Moral · {selectedMorale.label}</span>
                      <span>{selectedUnit.morale} / 100</span>
                    </div>
                    <div className="w-full h-2 bg-[#d6c29e] rounded overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${selectedUnit.morale}%`,
                          backgroundColor:
                            selectedUnit.morale >= 70
                              ? '#3b82a6'
                              : selectedUnit.morale >= 30
                              ? '#c68524'
                              : '#a12626',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Estadísticas */}
                <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] tabular-nums">
                  <div className="p-1.5 rounded bg-[#e8d9b8]/70 border border-[#d1b991]">
                    <div className="text-[#6f583f]">ATQ</div>
                    <div className="font-bold text-[#2c2015]">{selectedStats.atq}</div>
                  </div>
                  <div className="p-1.5 rounded bg-[#e8d9b8]/70 border border-[#d1b991]">
                    <div className="text-[#6f583f]">DEF</div>
                    <div className="font-bold text-[#2c2015]">{selectedStats.def}</div>
                  </div>
                  <div className="p-1.5 rounded bg-[#e8d9b8]/70 border border-[#d1b991]">
                    <div className="text-[#6f583f]">MOV</div>
                    <div className="font-bold text-[#2c2015]">{selectedStats.mov}</div>
                  </div>
                  <div className="p-1.5 rounded bg-[#e8d9b8]/70 border border-[#d1b991]">
                    <div className="text-[#6f583f]">ALC</div>
                    <div className="font-bold text-[#2c2015]">{getEffectiveRange(selectedUnit, battle.terrain)}</div>
                  </div>
                </div>

                {/* Estados activos */}
                <div className="text-[11px] space-y-1 text-[#4a3827]">
                  <div>
                    <span className="font-semibold text-[#2c2015]">{selectedDef.abilityName}:</span> {selectedDef.abilityDesc}
                  </div>
                  <div className="text-[#6f583f] flex items-start gap-2 pt-0.5">
                    <span className="w-7 h-7 rounded-[3px] overflow-hidden border border-[#7d623b] shrink-0 mt-0.5 shadow-sm">
                      <TerrainDecorSvg terrain={selectedTile} />
                    </span>
                    <span className="leading-snug">
                      Terreno: <span className="font-semibold text-[#2c2015]">{TERRAIN_RULES[selectedTile].label}</span> — {TERRAIN_RULES[selectedTile].description}
                    </span>
                  </div>
                  {selectedInAura && (
                    <div className="text-[#7d5520] font-semibold flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5" />
                      En aura de {UNIT_DEFS[selectedInAura.defId].shortName}
                    </div>
                  )}
                  {selectedUnit.panicTurns > 0 && (
                    <div className="text-[#b44314] font-semibold flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" />
                      ¡En pánico por fuego! ({selectedUnit.panicTurns} turnos)
                    </div>
                  )}
                  {selectedUnit.routed && (
                    <div className="text-[#8f2424] font-semibold">
                      ¡En desbandada! Huye hacia su borde.
                    </div>
                  )}
                  {selectedUnit.postAttackMovesLeft > 0 && (
                    <div className="text-[#234e69] font-semibold">
                      Puede replegarse {selectedUnit.postAttackMovesLeft} casilla(s).
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-xs text-[#5f4b37] space-y-1.5 py-2">
                <div className="font-display text-sm font-bold text-[#2c2015]">
                  Inspector táctico
                </div>
                <p>
                  Pulsa una unidad propia para ver sus casillas de movimiento (azul) y ataque (rojo).
                </p>
                <div className="text-[11px] flex items-start gap-2 pt-1">
                  <span className="w-7 h-7 rounded-[3px] overflow-hidden border border-[#7d623b] shrink-0 mt-0.5 shadow-sm">
                    <TerrainDecorSvg terrain={selectedTile} />
                  </span>
                  <span className="leading-snug">
                    Terreno seleccionado: <span className="font-semibold text-[#2c2015]">{TERRAIN_RULES[selectedTile].label}</span> — {TERRAIN_RULES[selectedTile].description}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Registro de batalla */}
          <div className="panel-pergamino rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between border-b border-[#d6c29e] pb-1.5">
              <span className="font-display text-sm font-bold text-[#2c2015]">Registro de batalla</span>
              <span className="text-[11px] text-[#6f583f] tabular-nums">{battle.logs.length} entradas</span>
            </div>
            <div
              ref={logRef}
              className="h-48 xl:h-64 overflow-y-auto space-y-1.5 pr-1 text-[11px] leading-snug"
            >
              {battle.logs.map((entry) => (
                <div
                  key={entry.id}
                  className={`pb-1 border-b border-[#e5d5b6] last:border-b-0 ${
                    entry.type === 'fire' || entry.type === 'panic'
                      ? 'text-[#a13d16] font-medium'
                      : entry.type === 'morale'
                      ? 'text-[#622052]'
                      : entry.type === 'objective' || entry.type === 'phase'
                      ? 'text-[#2c2015] font-semibold'
                      : 'text-[#4a3827]'
                  }`}
                >
                  <span className="text-[#7d664c] tabular-nums mr-1">T{entry.turn}:</span>
                  {entry.text}
                </div>
              ))}
            </div>
          </div>

          {/* Leyenda rápida de terrenos con miniaturas pixel art */}
          <div className="panel-pergamino rounded-lg px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] text-[#4a3827]">
            {(['llanura', 'colina', 'bosque', 'rio', 'vado', 'poblado'] as TerrainType[]).map((t) => (
              <span key={t} className="flex items-center gap-1 whitespace-nowrap">
                <span className="inline-block w-4 h-4 rounded-[2px] overflow-hidden border border-[#6e5332] shrink-0">
                  <TerrainDecorSvg terrain={t} />
                </span>
                {t === 'bosque' ? 'Bosque' : TERRAIN_RULES[t].label}
              </span>
            ))}
            <span className="flex items-center gap-1"><i className="inline-block w-2.5 h-1.5 rounded-sm bg-[#4fa85a]" />Vida</span>
            <span className="flex items-center gap-1"><i className="inline-block w-2.5 h-1.5 rounded-sm bg-[#3b82a6]" />Moral</span>
            <span className="flex items-center gap-1 text-[#235c84] font-semibold">Azul: mover</span>
            <span className="flex items-center gap-1 text-[#a12626] font-semibold">Rojo: rango / atacar</span>
          </div>
        </div>
      </div>

      {/* Aviso inferior si es modo automático */}
      {isAutoMode && (
        <div className="text-center text-xs text-[#5f4b37] flex items-center justify-center gap-1.5">
          <FastForward className="w-3.5 h-3.5" />
          La inteligencia táctica está librando esta fase con las mismas reglas del combate manual.
        </div>
      )}

      {/* Cuadro flotante de ataque junto al enemigo (sin desplazar el tablero) */}
      {pendingPreview && (
        <FloatingCombatPopup
          battle={battle}
          preview={pendingPreview}
          anchorRect={pendingAnchorRect}
          onConfirm={confirmAttack}
          onCancel={closePreview}
        />
      )}
    </div>
  );
};

// Casilla memoizada para evitar redibujar el tablero entero al seleccionar tropas
const BattleTile = React.memo<{
  x: number;
  y: number;
  tile: TerrainType;
  unit?: BattleUnit;
  isReachable: boolean;
  isInAttackRange: boolean;
  attackRangeDimmed: boolean;
  isAttackable: boolean;
  isSelected: boolean;
  isTargetedEnemy: boolean;
  isDimmed: boolean;
  isKeyPoint: boolean;
  keyPointHoldTurns: number;
  inSelectedAura: boolean;
  isSplashTarget: boolean;
  tilePopups?: FloatingPopup[];
  onTileClick: (x: number, y: number, el: HTMLButtonElement | null) => void;
}>(({
  x,
  y,
  tile,
  unit,
  isReachable,
  isInAttackRange,
  attackRangeDimmed,
  isAttackable,
  isSelected,
  isTargetedEnemy,
  isDimmed,
  isKeyPoint,
  keyPointHoldTurns,
  inSelectedAura,
  isSplashTarget,
  tilePopups,
  onTileClick,
}) => {
  const showEmptyRange = isInAttackRange && !isAttackable;
  const showOverlap = isReachable && showEmptyRange;

  // Variación sutil en llanura (manteniendo colinas, bosques, ríos, vados y poblados en dirección coherente sin efecto espejo)
  const hash = (x * 37 + y * 53 + x * y * 7) % 11;
  const flipX = tile === 'llanura' && hash < 4;
  const flipY = tile === 'llanura' && hash >= 8;

  return (
    <button
      type="button"
      onClick={(e) => onTileClick(x, y, e.currentTarget)}
      data-tile={`${x},${y}`}
      data-attackable-enemy={isAttackable ? 'true' : undefined}
      data-in-attack-range={isInAttackRange ? 'true' : undefined}
      aria-label={`Casilla ${x + 1},${y + 1} (${TERRAIN_RULES[tile].label})${unit ? `, ${UNIT_DEFS[unit.defId].shortName} HP ${unit.hp}/${unit.maxHp}` : ''}`}
      className="relative aspect-square w-full p-0 border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c9972c] cursor-pointer overflow-hidden group"
      style={{
        backgroundColor: TERRAIN_BG[tile],
      }}
    >
      {/* Miniatura pixel art del terreno */}
      <div className="absolute inset-0">
        <TerrainDecorSvg terrain={tile} flipX={flipX} flipY={flipY} />
      </div>

      {/* Indicador de movimiento azul (alto contraste sobre losetas pixel art) */}
      {isReachable && (
        <div
          className="absolute inset-0 pointer-events-none z-[5]"
          style={{
            backgroundColor: 'rgba(30, 114, 196, 0.44)',
            boxShadow: showOverlap
              ? 'inset 0 0 0 1px rgba(219, 238, 255, 0.55)'
              : 'inset 0 0 0 2px rgba(18, 78, 148, 0.92), inset 0 0 0 3px rgba(214, 236, 255, 0.5)',
          }}
        />
      )}

      {/* Rango de ataque en casillas vacías/no atacables (borde discontinuo rojo nítido; si coincide con azul, conserva fondo azul) */}
      {showEmptyRange && (
        <div
          className="absolute inset-[1px] pointer-events-none z-[6] rounded-[2px]"
          style={{
            backgroundColor: showOverlap ? 'transparent' : 'rgba(205, 32, 32, 0.22)',
            border: '2px dashed #dc2626',
            boxShadow: 'inset 0 0 0 1px rgba(255, 241, 214, 0.4)',
            opacity: attackRangeDimmed ? 0.42 : 1,
          }}
        />
      )}

      {/* Aura del general seleccionado (visible incluso sobre casillas de movimiento) */}
      {inSelectedAura && (
        <div
          className="absolute inset-[3px] pointer-events-none z-10 rounded-[2px]"
          style={{
            border: '1.5px dashed rgba(201, 151, 44, 0.9)',
          }}
        />
      )}

      {/* Indicador de enemigo atacable (rojo intenso) */}
      {isAttackable && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: isTargetedEnemy ? 'rgba(161, 38, 38, 0.56)' : 'rgba(161, 38, 38, 0.42)',
            boxShadow: isTargetedEnemy
              ? 'inset 0 0 0 3px #fff1c9, inset 0 0 0 5px #8f1d1d'
              : 'inset 0 0 0 2px rgba(161, 38, 38, 0.92)',
          }}
        />
      )}

      {/* Área de daño secundario en previsualización */}
      {isSplashTarget && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: 'rgba(217, 105, 22, 0.35)',
            boxShadow: 'inset 0 0 0 2px #d9531e',
          }}
        />
      )}

      {/* Punto clave de Fase 2 */}
      {isKeyPoint && (
        <div className="absolute top-0.5 right-0.5 z-10 flex items-center gap-0.5 bg-[#2c2015]/85 text-[#f4d47c] px-1 py-0.5 rounded text-[9px] font-bold">
          <Flag className="w-2.5 h-2.5" />
          {keyPointHoldTurns}/{BOARD_CONFIG.HOLD_KEY_POINT_TURNS}
        </div>
      )}

      {/* Ficha de la unidad */}
      {unit && (
        <UnitToken
          unit={unit}
          isSelected={isSelected}
          isDimmed={isDimmed}
        />
      )}

      {/* Popups flotantes sobre la casilla */}
      {tilePopups?.map((p) => (
        <div
          key={p.id}
          className="absolute left-1/2 top-1/3 z-30 pointer-events-none whitespace-nowrap font-bold text-xs px-1.5 py-0.5 rounded shadow animate-float-popup"
          style={{
            color: '#fdf6e7',
            backgroundColor: p.color,
          }}
        >
          {p.text}
        </div>
      ))}
    </button>
  );
});

// Ficha compacta de unidad sobre una casilla con barras de HP y moral
const UnitToken = React.memo<{
  unit: BattleUnit;
  isSelected: boolean;
  isDimmed: boolean;
}>(({ unit, isSelected, isDimmed }) => {
  const hpPct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
  const moraleColor =
    unit.morale >= 70 ? '#3b82a6' : unit.morale >= 30 ? '#c68524' : '#a12626';
  const factionBorder =
    unit.faction === 'cartago' ? '#c9972c' : '#d49a38';
  const factionBg =
    unit.faction === 'cartago'
      ? unit.owner === 'player'
        ? 'radial-gradient(circle at 50% 58%, rgba(252, 240, 210, 0.34) 0%, rgba(98, 32, 82, 0.34) 72%, rgba(56, 18, 48, 0.46) 100%)'
        : 'radial-gradient(circle at 50% 58%, rgba(244, 218, 224, 0.22) 0%, rgba(98, 32, 82, 0.46) 72%, rgba(44, 14, 34, 0.58) 100%)'
      : unit.owner === 'player'
      ? 'radial-gradient(circle at 50% 58%, rgba(252, 240, 210, 0.34) 0%, rgba(143, 36, 36, 0.34) 72%, rgba(76, 18, 18, 0.46) 100%)'
      : 'radial-gradient(circle at 50% 58%, rgba(248, 222, 216, 0.22) 0%, rgba(143, 36, 36, 0.46) 72%, rgba(62, 16, 14, 0.58) 100%)';

  return (
    <div
      className={`absolute inset-[2px] rounded-[3px] flex flex-col justify-between transition-opacity duration-150 ${
        isDimmed ? 'opacity-55' : 'opacity-100'
      }`}
      style={{
        background: factionBg,
        boxShadow: isSelected
          ? `0 0 0 2.5px #fff5d6, 0 0 0 4.5px ${factionBorder}`
          : `inset 0 0 0 1.5px ${unit.owner === 'player' ? 'rgba(253, 243, 214, 0.92)' : 'rgba(44, 23, 20, 0.9)'}`,
      }}
    >
      {/* Marcadores superiores flotantes para dar máximo espacio a la miniatura */}
      <div className="absolute top-0.5 left-0.5 right-0.5 flex items-center justify-between z-20 pointer-events-none">
        {unit.isCaptain || UNIT_DEFS[unit.defId].isGeneral ? (
          <span className="text-[8px] font-bold px-1 rounded bg-[#2c2015]/92 text-[#f7d06b] leading-tight shadow-sm">
            {UNIT_DEFS[unit.defId].isGeneral ? 'G' : 'C'}
          </span>
        ) : unit.rank > 0 ? (
          <span className="text-[8px] font-bold px-1 rounded bg-[#2c2015]/88 text-[#f7e7c0] leading-tight shadow-sm">
            R{unit.rank}
          </span>
        ) : (
          <span />
        )}

        {unit.panicTurns > 0 && (
          <span className="text-[8px] font-bold px-1 rounded bg-[#d9531e] text-white leading-tight shadow-sm">
            !
          </span>
        )}
        {unit.routed && (
          <span className="text-[8px] font-bold px-1 rounded bg-[#8f2424] text-white leading-tight shadow-sm">
            H
          </span>
        )}
      </div>

      {/* Miniatura pixelada central con sombra de apoyo sobre el terreno */}
      <div className="relative flex-1 flex items-end justify-center min-h-0 px-0.5 pt-1 pb-0.5">
        <span
          aria-hidden="true"
          className="absolute bottom-[3px] left-1/2 -translate-x-1/2 w-[66%] h-[18%] rounded-full bg-[#1a1109]/45 blur-[1px] pointer-events-none"
        />
        <UnitIconSvg
          defId={unit.defId}
          faction={unit.faction}
          flipX={unit.owner === 'enemy'}
          className="relative z-10 w-[96%] h-[96%] drop-shadow-[0_1px_1px_rgba(18,12,6,0.65)]"
        />
      </div>

      {/* Barras duales: Vida (verde/rojo) y Moral (ámbar/esmeralda/rojo) */}
      <div className="px-1 pb-0.5 space-y-[1.5px] z-10">
        <div className="w-full h-[3.5px] bg-[#24180f]/75 rounded-full overflow-hidden">
          <div
            className="h-full"
            style={{
              width: `${hpPct}%`,
              backgroundColor: unit.owner === 'player' ? '#4fa85a' : '#e0574a',
            }}
          />
        </div>
        <div className="w-full h-[2.5px] bg-[#24180f]/75 rounded-full overflow-hidden">
          <div
            className="h-full"
            style={{
              width: `${unit.morale}%`,
              backgroundColor: moraleColor,
            }}
          />
        </div>
      </div>
    </div>
  );
});

// Cuadro flotante de ataque anclado junto al enemigo (o franja fija inferior en móvil)
const FloatingCombatPopup: React.FC<{
  battle: BattleState;
  preview: CombatPreview;
  anchorRect: AnchorRect | null;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ battle, preview, anchorRect, onConfirm, onCancel }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const popupRef = useRef<HTMLDivElement | null>(null);
  const [popupSize, setPopupSize] = useState({ width: 268, height: 150 });

  // Al cambiar de enemigo objetivo, mantener compacto el estado del desplegable
  useEffect(() => {
    setShowDetails(false);
  }, [preview.defenderUid]);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useLayoutEffect(() => {
    if (popupRef.current) {
      const r = popupRef.current.getBoundingClientRect();
      setPopupSize({ width: r.width || 268, height: r.height || 150 });
    }
  }, [showDetails, preview.defenderUid, isMobile]);

  const atk = battle.units.find((u) => u.uid === preview.attackerUid);
  const def = battle.units.find((u) => u.uid === preview.defenderUid);
  if (!atk || !def) return null;

  const hasModifiers =
    preview.attackModifiers.length > 0 ||
    preview.defenseModifiers.length > 0 ||
    preview.evasionChance > 0 ||
    preview.causesFire ||
    preview.willPanicElephant ||
    preview.consumesAttacker ||
    preview.splashTargets.length > 0;

  let desktopStyle: React.CSSProperties = {};
  if (!isMobile && anchorRect) {
    const margin = 12;
    const gap = 10;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = Math.min(280, Math.max(248, popupSize.width));

    // Intentar abrir a la derecha; si no cabe, abrir a la izquierda
    let left = anchorRect.right + gap;
    if (left + cardW > vw - margin) {
      left = anchorRect.left - cardW - gap;
    }
    if (left < margin) {
      left = Math.max(margin, Math.min(vw - cardW - margin, anchorRect.left + anchorRect.width / 2 - cardW / 2));
    }

    // Alinear verticalmente al centro del enemigo y recortar dentro de la ventana
    let top = anchorRect.top + anchorRect.height / 2 - popupSize.height / 2;
    top = Math.max(margin, Math.min(vh - popupSize.height - margin, top));

    desktopStyle = {
      left: `${Math.round(left)}px`,
      top: `${Math.round(top)}px`,
      width: `${Math.round(cardW)}px`,
    };
  }

  return (
    <div
      ref={popupRef}
      data-preview-popup="true"
      role="dialog"
      aria-label="Previsualización de ataque"
      style={isMobile ? undefined : desktopStyle}
      className={
        isMobile
          ? 'fixed left-2 right-2 bottom-2 z-50 rounded-lg border-2 border-[#a12626] bg-[#faf2e2] shadow-2xl p-3 space-y-2.5 animate-modal-in'
          : 'fixed z-50 rounded-lg border-2 border-[#a12626] bg-[#faf2e2] shadow-2xl p-3 space-y-2 animate-modal-in'
      }
    >
      {/* Cabecera compacta: atacante → objetivo y daño */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 font-display font-bold text-sm text-[#2c2015] leading-tight">
          <Swords className="w-4 h-4 text-[#a12626] shrink-0" />
          <span className="truncate">
            {UNIT_DEFS[atk.defId].shortName} → {UNIT_DEFS[def.defId].shortName}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-sm tabular-nums">
          <span className="font-bold text-[#a12626]">
            Daño previsto: {preview.predictedDamage} HP
          </span>
          {preview.willKill && (
            <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-[#8f2424] text-[#fdf6e7] whitespace-nowrap">
              ¡Baja!
            </span>
          )}
        </div>
      </div>

      {/* Desplegable de modificadores */}
      {hasModifiers && (
        <div>
          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className="text-[11px] font-semibold text-[#5f4b37] hover:text-[#2c2015] flex items-center gap-1 cursor-pointer"
            aria-expanded={showDetails}
          >
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            Detalles
          </button>

          {showDetails && (
            <div className="mt-1.5 pt-1.5 border-t border-[#d6c29e] flex flex-col gap-0.5 text-[11px] text-[#4a3827] max-h-32 overflow-y-auto">
              {preview.attackModifiers.map((m, i) => (
                <span key={`a-${i}`} className={m.positive ? 'text-[#2f6b3a] font-semibold' : 'text-[#8f2424] font-semibold'}>
                  {m.label}: {m.value}
                </span>
              ))}
              {preview.defenseModifiers.map((m, i) => (
                <span key={`d-${i}`} className="text-[#5f4b37]">
                  Def. {m.label}: {m.value}
                </span>
              ))}
              {preview.evasionChance > 0 && (
                <span className="text-[#234e69] font-semibold">
                  Evasión rival: {Math.round(preview.evasionChance * 100)} %
                </span>
              )}
              {preview.causesFire && (
                <span className="text-[#b84312] font-semibold">Fuego: -15 moral al blanco</span>
              )}
              {preview.willPanicElephant && (
                <span className="text-[#b84312] font-bold">¡Provoca pánico al elefante (2 turnos)!</span>
              )}
              {preview.consumesAttacker && (
                <span className="text-[#8f2424] font-semibold">El carro se consume tras impactar</span>
              )}
              {preview.splashTargets.length > 0 && (
                <span className="text-[#b84312]">
                  Área: alcanza a {preview.splashTargets.length} unidad(es) adyacente(s)
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Dos botones grandes: Atacar y No atacar */}
      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <button
          type="button"
          onClick={onCancel}
          className="btn-secundario py-2.5 px-3 rounded-md text-xs sm:text-sm font-bold cursor-pointer"
        >
          No atacar
        </button>
        <button
          type="button"
          data-preview-confirm="true"
          onClick={onConfirm}
          className="btn-ibero py-2.5 px-3 rounded-md text-xs sm:text-sm font-bold cursor-pointer"
        >
          Atacar
        </button>
      </div>
    </div>
  );
};
