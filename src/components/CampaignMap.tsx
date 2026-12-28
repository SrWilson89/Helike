import React, { useState } from 'react';
import { BookOpen, FastForward, Gift, Play, RotateCcw, Shield, ShoppingBag, Swords, Trophy, Volume2, Zap } from 'lucide-react';
import {
  BOARD_CONFIG,
  CAMPAIGN_ACTS,
  DailyRewardTier,
  ECONOMY_CONFIG,
  ENERGY_CONFIG,
  FACTION_INFO,
  LEVELS_META,
  LevelMeta,
  PHASE_LABELS,
} from '../game/config';
import { isLevelHistoryUnlocked } from '../game/historyChronicle';
import { getPhaseType } from '../game/maps';
import { FactionSave } from '../game/types';
import { CompassRoseSvg } from './SvgArtwork';
import iberiaMapImg from '../assets/campaign/iberia_map.jpg';

interface CampaignMapProps {
  save: FactionSave;
  energy: number;
  energyCountdown: string;
  canClaimDaily: boolean;
  dailyRewardTier: DailyRewardTier;
  onOpenDailyReward: () => void;
  onOpenHistory: (level?: number, autoSpeak?: boolean) => void;
  onStartPhase: (level: number, phaseIndex: 0 | 1 | 2, isReplay: boolean) => void;
  onStartAutoLevel: (level: number) => void;
  onGuaranteedVictory: (level: number, mode: 'phase' | 'level', phaseIndex?: 0 | 1 | 2) => void;
  onOpenShop: () => void;
  onSwitchFaction: () => void;
  onCompassSecretClick: () => void;
}

export const CampaignMap: React.FC<CampaignMapProps> = ({
  save,
  energy,
  energyCountdown,
  canClaimDaily,
  dailyRewardTier,
  onOpenDailyReward,
  onOpenHistory,
  onStartPhase,
  onStartAutoLevel,
  onGuaranteedVictory,
  onOpenShop,
  onSwitchFaction,
  onCompassSecretClick,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<number>(() =>
    Math.min(20, Math.max(1, save.currentLevel))
  );
  const [mapFailed, setMapFailed] = useState(false);

  const factionInfo = FACTION_INFO[save.faction];
  const meta: LevelMeta = LEVELS_META[selectedLevel - 1] ?? LEVELS_META[0];
  const isCompleted = save.completedLevels.includes(selectedLevel);
  const isUnlocked = selectedLevel <= save.highestUnlockedLevel;
  const isCurrentInProgress =
    selectedLevel === save.currentLevel && save.currentPhase > 0 && !save.shopOpen;

  const activePhaseIndex: 0 | 1 | 2 = isCurrentInProgress ? save.currentPhase : 0;
  const noEnergy = energy < ENERGY_CONFIG.COST_PER_PHASE;

  const phaseGuaranteedCost = ENERGY_CONFIG.GUARANTEED_VICTORY_COST_PER_PHASE;
  const levelGuaranteedCost = phaseGuaranteedCost * BOARD_CONFIG.PHASES_PER_LEVEL;
  const fullReplayReward = Math.round(
    (ECONOMY_CONFIG.LEVEL_REWARD_BASE + ECONOMY_CONFIG.LEVEL_REWARD_PER_LEVEL * meta.level) *
      ECONOMY_CONFIG.REPLAY_REWARD_FACTOR
  );
  const phaseReplayReward = Math.round(fullReplayReward / BOARD_CONFIG.PHASES_PER_LEVEL);
  const missingPhaseEnergy = Math.max(0, phaseGuaranteedCost - energy);
  const missingLevelEnergy = Math.max(0, levelGuaranteedCost - energy);

  const primaryColor = save.faction === 'cartago' ? '#622052' : '#8f2424';
  const accentColor = save.faction === 'cartago' ? '#c9972c' : '#c68524';

  const livingDeployed = save.army.filter((u) => !u.dead && u.deployed).length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-5">
      {/* Cabecera de contexto de campaña */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#6f583f] mb-1">
            {factionInfo.name} · {factionInfo.leader} · Progreso {save.completedLevels.length}/20 niveles
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2c2015] tracking-tight">
            Mapa de la Campaña de Iberia (237–228 a. C.)
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenHistory(selectedLevel, false)}
            className="btn-secundario px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            title="Leer o escuchar la crónica histórica desbloqueada"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#8d642a]" />
            Narrar historia
          </button>
          <button
            type="button"
            onClick={onSwitchFaction}
            className="btn-secundario px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Cambiar bando
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            disabled={!save.shopOpen && save.completedLevels.length === 0}
            className="btn-bronce px-4 py-2 rounded-md text-xs font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            title={save.shopOpen ? 'Gestionar ejército y compras' : 'La tienda se abre tras completar un nivel'}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {save.shopOpen ? 'Tienda abierta' : 'Ejército / Tienda'}
          </button>
        </div>
      </div>

      {/* Acceso a recompensa diaria */}
      <button
        type="button"
        onClick={onOpenDailyReward}
        className={`w-full panel-pergamino rounded-md px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
          canClaimDaily
            ? 'border-2 border-[#8d642a] bg-[#f4e5c3] hover:bg-[#ecd7a8]'
            : 'hover:bg-[#f0e3c6]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded flex items-center justify-center shrink-0 border ${
              canClaimDaily
                ? 'bg-[#f4c64d] border-[#8d642a] text-[#2c2015]'
                : 'bg-[#e6eedf] border-[#7b9a6f] text-[#2f6b3a]'
            }`}
          >
            <Gift className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-[#2c2015]">
              {canClaimDaily
                ? `Recompensa diaria disponible · ${dailyRewardTier.label}`
                : 'Recompensa diaria reclamada'}
            </div>
            <div className="text-[11px] sm:text-xs text-[#5f4b37] tabular-nums">
              {canClaimDaily
                ? `+${dailyRewardTier.energy} energía · +${dailyRewardTier.coins} monedas para ${factionInfo.name}`
                : `Siguiente suministro en ${energyCountdown}`}
            </div>
          </div>
        </div>
        <span
          className={`text-xs font-semibold px-3 py-1 rounded self-start sm:self-auto whitespace-nowrap ${
            canClaimDaily
              ? 'bg-[#2a1d13] text-[#f3e8d0]'
              : 'text-[#5f4b37] border border-[#c8b28c] bg-[#faf4e8]'
          }`}
        >
          {canClaimDaily ? 'Reclamar' : 'Ver calendario'}
        </span>
      </button>

      {/* Aviso de energía agotada */}
      {noEnergy && (
        <div className="panel-pergamino rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-[#a12626]/60">
          <span className="text-sm font-medium text-[#7f1d1d]">
            Sin energía disponible (0). No puedes iniciar una fase hasta la próxima recarga diaria (+{ENERGY_CONFIG.DAILY_GRANT} energía).
          </span>
          <span className="text-xs font-semibold text-[#5f4b37] tabular-nums whitespace-nowrap">
            Siguiente recarga en {energyCountdown}
          </span>
        </div>
      )}

      {/* Aviso de tienda abierta entre niveles */}
      {save.shopOpen && (
        <div className="panel-pergamino rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-[#8d642a]">
          <span className="text-sm text-[#2c2015]">
            Has completado el nivel {save.lastCompletedLevel}. La tienda está abierta para reclutar, recuperar, curar o mejorar tropas antes de avanzar.
          </span>
          <button
            type="button"
            onClick={onOpenShop}
            className="btn-bronce px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Abrir tienda
          </button>
        </div>
      )}

      {/* Contenedor principal: Mapa antiguo SVG + Panel del nivel seleccionado */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Mapa cartográfico en pixel art con rutas y nodos SVG interactivos */}
        <div className="lg:col-span-8 panel-pergamino rounded-lg p-3 relative overflow-hidden">
          <div className="relative w-full aspect-[16/10] rounded-md border-[3px] border-[#5f4324] overflow-hidden bg-[#1e4b61] shadow-[0_4px_14px_rgba(32,20,10,0.28)]">
            {!mapFailed && (
              <img
                src={iberiaMapImg}
                alt="Mapa en pixel art del sur y levante de Iberia (237–228 a. C.)"
                referrerPolicy="no-referrer"
                draggable={false}
                onError={() => setMapFailed(true)}
                className="absolute inset-0 w-full h-full object-cover pixel-art select-none pointer-events-none"
              />
            )}
            <svg viewBox="0 0 1000 625" className="relative z-10 w-full h-full block" role="img" aria-label="Mapa antiguo del sur y levante de Iberia con 20 niveles">
              <defs>
                <radialGradient id="seaGrad" cx="65%" cy="72%" r="75%">
                  <stop offset="0%" stopColor="#2f6687" />
                  <stop offset="100%" stopColor="#1b3e54" />
                </radialGradient>
                <linearGradient id="landGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ead9b7" />
                  <stop offset="55%" stopColor="#dfcaa1" />
                  <stop offset="100%" stopColor="#d1b689" />
                </linearGradient>
                <filter id="labelShadow" x="-15%" y="-15%" width="130%" height="130%">
                  <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#1b1209" floodOpacity="0.9" />
                </filter>
              </defs>

              {/* Fondo SVG de respaldo si falla la imagen pixel art */}
              {mapFailed && (
                <>
                  <rect width="1000" height="625" fill="url(#seaGrad)" />
                  <path
                    d="M0 0 L1000 0 L1000 220 L985 265 L970 300 L965 340 L945 380 L910 415 L860 445 L790 468 L715 480 L645 488 L565 495 L490 505 L410 515 L330 512 L250 500 L180 510 L110 525 L55 510 L0 485 Z"
                    fill="url(#landGrad)"
                    stroke="#6e5332"
                    strokeWidth="3"
                  />
                  <path d="M560 275 Q440 315 340 340 T195 390 T115 470" fill="none" stroke="#3c7391" strokeWidth="3.2" opacity="0.65" />
                  <path d="M845 250 Q865 305 885 345 T918 395" fill="none" stroke="#3c7391" strokeWidth="2.4" opacity="0.6" />
                </>
              )}

              {/* Etiquetas regionales con sombra de alto contraste sobre pixel art */}
              <text x="158" y="568" fill="#e6f3f8" fontSize="14" fontFamily="Georgia, serif" fontStyle="italic" filter="url(#labelShadow)">
                Bahía de Gadir
              </text>
              <text x="720" y="568" fill="#e6f3f8" fontSize="16" fontFamily="Georgia, serif" fontStyle="italic" filter="url(#labelShadow)">
                Mare Internum
              </text>
              <text x="195" y="295" fill="#fff3d6" fontSize="14" fontWeight="bold" fontFamily="Georgia, serif" letterSpacing="2" filter="url(#labelShadow)">
                TURDETANIA
              </text>
              <text x="415" y="135" fill="#fff3d6" fontSize="14" fontWeight="bold" fontFamily="Georgia, serif" letterSpacing="2" filter="url(#labelShadow)">
                SIERRA ORETANA
              </text>
              <text x="640" y="132" fill="#fff3d6" fontSize="13" fontWeight="bold" fontFamily="Georgia, serif" letterSpacing="1.8" filter="url(#labelShadow)">
                CONTESTANIA
              </text>
              <text x="890" y="330" textAnchor="middle" fill="#ffe1c2" fontSize="15" fontFamily="Georgia, serif" fontWeight="bold" letterSpacing="2" filter="url(#labelShadow)">
                HELIKE
              </text>

              {/* Rutas punteadas entre niveles */}
              {LEVELS_META.slice(0, -1).map((lv, idx) => {
                const next = LEVELS_META[idx + 1];
                const done = save.completedLevels.includes(lv.level);
                return (
                  <g key={lv.level}>
                    <line
                      x1={lv.mapX * 10}
                      y1={lv.mapY * 6.25}
                      x2={next.mapX * 10}
                      y2={next.mapY * 6.25}
                      stroke="#1f140b"
                      strokeWidth={done ? 5.2 : 4}
                      strokeDasharray={done ? undefined : '6 6'}
                      opacity="0.65"
                    />
                    <line
                      x1={lv.mapX * 10}
                      y1={lv.mapY * 6.25}
                      x2={next.mapX * 10}
                      y2={next.mapY * 6.25}
                      stroke={done ? '#f6d068' : '#f7e9cb'}
                      strokeWidth={done ? 2.8 : 2}
                      strokeDasharray={done ? undefined : '6 6'}
                      opacity={done ? 1 : 0.9}
                    />
                  </g>
                );
              })}

              {/* Nodos de los 20 niveles */}
              {LEVELS_META.map((lv) => {
                const cx = lv.mapX * 10;
                const cy = lv.mapY * 6.25;
                const unlocked = lv.level <= save.highestUnlockedLevel;
                const done = save.completedLevels.includes(lv.level);
                const selected = lv.level === selectedLevel;
                const isBoss = lv.level === 20;

                return (
                  <g
                    key={lv.level}
                    transform={`translate(${cx}, ${cy})`}
                    style={{ cursor: unlocked ? 'pointer' : 'not-allowed' }}
                    onClick={() => setSelectedLevel(lv.level)}
                    role="button"
                    tabIndex={0}
                    aria-label={`Nivel ${lv.level}: ${lv.title}${done ? ' (completado)' : unlocked ? '' : ' (bloqueado)'}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedLevel(lv.level);
                      }
                    }}
                  >
                    {selected && (
                      <circle r={isBoss ? 25 : 21} fill="none" stroke={accentColor} strokeWidth="3" />
                    )}
                    <circle
                      r={isBoss ? 19 : 15}
                      fill={done ? accentColor : unlocked ? primaryColor : '#8c7a62'}
                      stroke={selected ? '#fdf6e7' : '#2c2015'}
                      strokeWidth={selected ? 2.5 : 1.8}
                      opacity={unlocked ? 1 : 0.65}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={done ? '#24180f' : '#fbf3e0'}
                      fontSize={isBoss ? 14 : 12}
                      fontWeight="bold"
                      fontFamily="Segoe UI, sans-serif"
                    >
                      {lv.level}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Rosa de los vientos discreta (también abre modo prueba tras 5 clics) */}
            <button
              type="button"
              onClick={onCompassSecretClick}
              className="absolute bottom-2.5 left-2.5 w-12 h-12 sm:w-14 sm:h-14 rounded-full hover:scale-105 transition-transform cursor-pointer opacity-90"
              aria-label="Rosa de los vientos"
              title="Norte · Iberia 237–228 a. C."
            >
              <CompassRoseSvg className="w-full h-full" />
            </button>
          </div>

          {/* Leyenda de los 4 bloques narrativos */}
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-[#5f4b37]">
            {CAMPAIGN_ACTS.map((act) => (
              <div key={act.id} className="px-2.5 py-1.5 rounded bg-[#e8d9b8]/60 border border-[#cdb58d]">
                <div className="font-semibold text-[#2c2015]">{act.range}</div>
                <div className="leading-tight mt-0.5">{act.name}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Panel lateral del nivel seleccionado */}
        <div className="lg:col-span-4 panel-pergamino rounded-lg p-5 space-y-4">
          <div className="border-b border-[#d4be98] pb-3 space-y-2">
            <div>
              <div className="text-xs text-[#6f583f] mb-1">
                Nivel {meta.level} · {meta.region} · {isCompleted ? 'Completado' : isUnlocked ? 'Disponible' : 'Bloqueado'}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#2c2015]">{meta.title}</h2>
              <p className="text-xs text-[#5f4b37] mt-1">
                Enemigos aproximados: {meta.enemyCountBase} unidades · Escalado +{Math.round((meta.level - 1) * 4)} %
              </p>
            </div>
            {isLevelHistoryUnlocked(save, meta.level) && (
              <button
                type="button"
                onClick={() => onOpenHistory(meta.level, true)}
                className="w-full py-1.5 px-3 rounded border border-[#b99d6e] bg-[#f8f1df] hover:bg-[#ece0c3] text-[#3a2a19] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#8d642a]" />
                Escuchar historia de este nivel
              </button>
            )}
          </div>

          {/* Fases del nivel */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#4d3926]">Tres fases del nivel</div>
            {([0, 1, 2] as const).map((idx) => {
              const pType = getPhaseType(idx);
              const isActive = isCurrentInProgress && save.currentPhase === idx;
              const isDone = (isCurrentInProgress && idx < save.currentPhase) || isCompleted;
              return (
                <div
                  key={idx}
                  className={`p-2.5 rounded border text-xs flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-[#efe1c1] border-[#8d642a]'
                      : isDone
                      ? 'bg-[#e6eedf] border-[#7b9a6f]'
                      : 'bg-[#f6eedb]/70 border-[#d6c29e]'
                  }`}
                >
                  <div className="flex flex-col gap-1.5 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#2c2015]">
                          {PHASE_LABELS[pType]}
                        </div>
                        <div className="text-[#5f4b37]">{meta.phaseTitles[idx]}</div>
                      </div>
                      <span className="font-semibold text-[11px] text-[#5f4b37] whitespace-nowrap">
                        {isDone ? 'Superada' : isActive ? 'En curso' : pType === 'posicion' ? '2 turnos' : 'Combate'}
                      </span>
                    </div>
                    {isCompleted && (
                      <button
                        type="button"
                        disabled={missingPhaseEnergy > 0}
                        onClick={() => onGuaranteedVictory(meta.level, 'phase', idx)}
                        className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold flex items-center justify-between gap-2 border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 bg-[#fbf5e8] hover:bg-[#efe0c0] border-[#8d642a]/60 text-[#3c2b1a]"
                        title={`Victoria instantánea sin bajas ni heridas (+${phaseReplayReward} monedas, tirada 10 % energía)`}
                      >
                        <span className="flex items-center gap-1">
                          <Trophy className="w-3 h-3 text-[#8d642a]" />
                          Victoria asegurada
                        </span>
                        <span className="tabular-nums flex items-center gap-1 text-[10px]">
                          {missingPhaseEnergy > 0 ? (
                            <span className="text-[#8f2424]">Falta {missingPhaseEnergy} energía</span>
                          ) : (
                            <>
                              <span className="text-[#5f4b37]">+{phaseReplayReward} mon.</span>
                              <span className="font-bold text-[#7d5520] flex items-center gap-0.5">
                                {phaseGuaranteedCost}
                                <Zap className="w-3 h-3" />
                              </span>
                            </>
                          )}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recompensa económica */}
          <div className="p-3 rounded bg-[#e8d9b8]/60 border border-[#cdb58d] text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-[#5f4b37]">Recompensa primera vez</span>
              <span className="font-semibold text-[#2c2015] tabular-nums">{100 + 20 * meta.level} monedas</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5f4b37]">Repetición (sin bajas guardadas)</span>
              <span className="font-semibold text-[#2c2015] tabular-nums">{Math.round((100 + 20 * meta.level) * 0.5)} monedas</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5f4b37]">Tropas desplegadas</span>
              <span className="font-semibold text-[#2c2015] tabular-nums">{livingDeployed} / 8</span>
            </div>
          </div>

          {/* Acciones principales */}
          {!isUnlocked ? (
            <div className="p-3 rounded border border-[#b99d6e] bg-[#e5d8be]/70 text-xs text-[#5f4b37] flex items-center gap-2">
              <Shield className="w-4 h-4 shrink-0" />
              Completa el nivel {meta.level - 1} para desbloquear esta batalla.
            </div>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={noEnergy}
                onClick={() => onStartPhase(meta.level, isCompleted ? 0 : activePhaseIndex, isCompleted)}
                className={`${save.faction === 'cartago' ? 'btn-cartago' : 'btn-ibero'} w-full py-2.5 px-4 rounded-md text-sm font-semibold cursor-pointer flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed`}
              >
                {isCompleted ? (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    Repetir nivel (1 energía)
                  </>
                ) : isCurrentInProgress ? (
                  <>
                    <Play className="w-4 h-4" />
                    Continuar Fase {activePhaseIndex + 1} (1 energía)
                  </>
                ) : (
                  <>
                    <Swords className="w-4 h-4" />
                    Iniciar Fase 1 (1 energía)
                  </>
                )}
              </button>

              {isCurrentInProgress && (
                <button
                  type="button"
                  disabled={noEnergy}
                  onClick={() => onStartPhase(meta.level, 0, false)}
                  className="btn-secundario w-full py-2 px-4 rounded-md text-xs font-semibold cursor-pointer"
                >
                  Reiniciar nivel desde Fase 1 (1 energía)
                </button>
              )}

              {isCompleted && (
                <>
                  <button
                    type="button"
                    disabled={energy < 3}
                    onClick={() => onStartAutoLevel(meta.level)}
                    className="btn-bronce w-full py-2.5 px-4 rounded-md text-sm font-semibold cursor-pointer flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed"
                    title="La IA juega las 3 fases (1 energía por fase)"
                  >
                    <FastForward className="w-4 h-4" />
                    Modo automático (3 fases · 3 energía)
                  </button>

                  <button
                    type="button"
                    disabled={missingLevelEnergy > 0}
                    onClick={() => onGuaranteedVictory(meta.level, 'level')}
                    className="w-full py-2.5 px-4 rounded-md text-xs font-semibold cursor-pointer flex flex-col items-center justify-center gap-0.5 border-2 border-[#8d642a] bg-[#f4e5c3] hover:bg-[#ecd7a8] text-[#2c2015] transition-colors disabled:opacity-55 disabled:cursor-not-allowed"
                    title={`Victoria instantánea en las 3 fases sin bajas ni heridas (+${fullReplayReward} monedas, 3 tiradas del 10 %)`}
                  >
                    <span className="flex items-center gap-1.5 text-sm">
                      <Trophy className="w-4 h-4 text-[#8d642a]" />
                      Victoria asegurada · nivel entero ({levelGuaranteedCost} energía)
                    </span>
                    <span className="text-[11px] tabular-nums">
                      {missingLevelEnergy > 0 ? (
                        <span className="text-[#8f2424]">Falta {missingLevelEnergy} energía para el nivel completo</span>
                      ) : (
                        <span className="text-[#5f4b37]">+{fullReplayReward} monedas · sin bajas ni heridas</span>
                      )}
                    </span>
                  </button>
                </>
              )}
            </div>
          )}

          {/* Lista compacta de selección rápida para móvil/accesibilidad */}
          <div className="pt-2 border-t border-[#d6c29e]">
            <label htmlFor="level-select" className="block text-[11px] font-semibold text-[#5f4b37] mb-1">
              Ir rápidamente a un nivel
            </label>
            <select
              id="level-select"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(Number(e.target.value))}
              className="w-full px-3 py-1.5 rounded border border-[#b99d6e] bg-[#fbf5e8] text-xs text-[#2c2015]"
            >
              {LEVELS_META.map((lv) => (
                <option key={lv.level} value={lv.level}>
                  {lv.level}. {lv.title} {save.completedLevels.includes(lv.level) ? '(Completado)' : lv.level <= save.highestUnlockedLevel ? '(Disponible)' : '(Bloqueado)'}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
