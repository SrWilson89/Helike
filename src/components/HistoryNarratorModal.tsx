import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Lock, Pause, Play, Square, Volume2, X } from 'lucide-react';
import { FACTION_INFO, FactionId } from '../game/config';
import {
  buildNarrationScript,
  getCompletedChronicleCount,
  getHistoryEntry,
  getUnlockedPhaseCount,
  HISTORY_CHRONICLE,
  isLevelHistoryUnlocked,
} from '../game/historyChronicle';
import { FactionSave } from '../game/types';

interface HistoryNarratorModalProps {
  save: FactionSave;
  activeFaction: FactionId;
  initialLevel?: number;
  autoSpeak?: boolean;
  onClose: () => void;
}

type SpeechStatus = 'idle' | 'speaking' | 'paused';

export const HistoryNarratorModal: React.FC<HistoryNarratorModalProps> = ({
  save,
  activeFaction,
  initialLevel,
  autoSpeak = false,
  onClose,
}) => {
  const defaultLevel = useMemo(() => {
    if (initialLevel && isLevelHistoryUnlocked(save, initialLevel)) return initialLevel;
    if (save.lastCompletedLevel && isLevelHistoryUnlocked(save, save.lastCompletedLevel)) {
      return save.lastCompletedLevel;
    }
    return Math.max(1, Math.min(20, save.currentLevel));
  }, [initialLevel, save]);

  const [selectedLevel, setSelectedLevel] = useState<number>(defaultLevel);
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>('idle');
  const [rate, setRate] = useState<0.9 | 1 | 1.2>(1);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const autoSpokeRef = useRef(false);
  const mountedRef = useRef(true);

  const supportsSpeech =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const stopSpeech = useCallback(() => {
    if (supportsSpeech) {
      window.speechSynthesis.cancel();
    }
    setSpeechStatus('idle');
  }, [supportsSpeech]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (supportsSpeech) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supportsSpeech]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeech();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, stopSpeech]);

  const findNextUnlockedLevel = useCallback(
    (fromLevel: number): number | null => {
      for (let lv = fromLevel + 1; lv <= 20; lv += 1) {
        if (isLevelHistoryUnlocked(save, lv)) return lv;
      }
      return null;
    },
    [save]
  );

  const speakLevel = useCallback(
    (levelToRead: number) => {
      if (!supportsSpeech) return;
      const entry = getHistoryEntry(levelToRead);
      const unlockedPhases = getUnlockedPhaseCount(save, levelToRead);
      const script = buildNarrationScript(entry, activeFaction, unlockedPhases);

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(script);
      utterance.lang = 'es-ES';
      utterance.rate = rate;

      const voices = window.speechSynthesis.getVoices();
      const spanishVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('es-es')) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('es'));
      if (spanishVoice) {
        utterance.voice = spanishVoice;
      }

      utterance.onend = () => {
        if (!mountedRef.current) return;
        if (autoAdvance) {
          const nextLv = findNextUnlockedLevel(levelToRead);
          if (nextLv) {
            setSelectedLevel(nextLv);
            window.setTimeout(() => {
              if (mountedRef.current) speakLevel(nextLv);
            }, 350);
            return;
          }
        }
        setSpeechStatus('idle');
      };

      utterance.onerror = () => {
        if (mountedRef.current) setSpeechStatus('idle');
      };

      setSpeechStatus('speaking');
      window.speechSynthesis.speak(utterance);
    },
    [supportsSpeech, save, activeFaction, rate, autoAdvance, findNextUnlockedLevel]
  );

  // Si se abre con autoSpeak (desde el botón «Narrar»), empezar automáticamente una vez
  useEffect(() => {
    if (autoSpeak && supportsSpeech && !autoSpokeRef.current) {
      autoSpokeRef.current = true;
      const t = window.setTimeout(() => {
        if (mountedRef.current) speakLevel(defaultLevel);
      }, 150);
      return () => window.clearTimeout(t);
    }
  }, [autoSpeak, supportsSpeech, speakLevel, defaultLevel]);

  const handleTogglePlayPause = () => {
    if (!supportsSpeech) return;
    if (speechStatus === 'speaking') {
      window.speechSynthesis.pause();
      setSpeechStatus('paused');
    } else if (speechStatus === 'paused') {
      window.speechSynthesis.resume();
      setSpeechStatus('speaking');
    } else {
      speakLevel(selectedLevel);
    }
  };

  const handleSelectChapter = (level: number) => {
    if (!isLevelHistoryUnlocked(save, level)) return;
    const wasSpeaking = speechStatus === 'speaking';
    stopSpeech();
    setSelectedLevel(level);
    if (wasSpeaking && supportsSpeech) {
      window.setTimeout(() => {
        if (mountedRef.current) speakLevel(level);
      }, 80);
    }
  };

  const activeEntry = getHistoryEntry(selectedLevel);
  const unlockedPhases = getUnlockedPhaseCount(save, selectedLevel);
  const completedCount = getCompletedChronicleCount(save);
  const factionName = FACTION_INFO[activeFaction].name;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: 'rgba(26, 18, 11, 0.76)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Crónica histórica"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopSpeech();
          onClose();
        }
      }}
    >
      <div className="panel-pergamino w-full max-w-4xl rounded-lg overflow-hidden flex flex-col max-h-[90vh] animate-modal-in">
        {/* Cabecera */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#d4be98] bg-[#efe1c2] flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-md bg-[#2a1d13] border border-[#8d642a] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#f0d181]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-bold text-[#2c2015] leading-tight">
                Crónica histórica (237–228 a. C.)
              </h2>
              <p className="text-xs text-[#5f4b37] tabular-nums">
                {factionName} · {completedCount}/20 niveles completados · Se desbloquea fase a fase
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            className="p-1.5 rounded hover:bg-[#e1cfa7] text-[#5f4b37] cursor-pointer shrink-0"
            aria-label="Cerrar crónica"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de narración en voz alta */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[#d4be98] bg-[#f8f1df] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!supportsSpeech}
              onClick={handleTogglePlayPause}
              className="btn-bronce px-4 py-1.5 rounded-md text-xs sm:text-sm font-bold cursor-pointer flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {speechStatus === 'speaking' ? (
                <>
                  <Pause className="w-4 h-4" />
                  Pausar narración
                </>
              ) : speechStatus === 'paused' ? (
                <>
                  <Play className="w-4 h-4" />
                  Reanudar narración
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  Narrar capítulo {selectedLevel}
                </>
              )}
            </button>

            {speechStatus !== 'idle' && (
              <button
                type="button"
                onClick={stopSpeech}
                className="btn-secundario px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap"
              >
                <Square className="w-3 h-3" />
                Detener
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#4a3827]">
            <div className="flex items-center gap-1 bg-[#e8d9b8] p-0.5 rounded border border-[#c8b28c]" role="group" aria-label="Velocidad de lectura">
              {([0.9, 1, 1.2] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRate(r)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer tabular-nums ${
                    rate === r ? 'bg-[#2a1d13] text-[#f3e8d0]' : 'text-[#4b3826]'
                  }`}
                >
                  ×{r}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(e) => setAutoAdvance(e.target.checked)}
                className="accent-[#8d642a]"
              />
              <span>Autoavanzar</span>
            </label>
          </div>
        </div>

        {!supportsSpeech && (
          <div className="px-4 sm:px-6 py-2 bg-[#f1e1c6] border-b border-[#d4be98] text-xs text-[#5f4b37]">
            Tu navegador no dispone de síntesis de voz; puedes leer cada capítulo histórico a medida que avanzas en la campaña.
          </div>
        )}

        {/* Contenido principal: índice lateral + capítulo activo */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
          {/* Lista de capítulos (20 niveles) */}
          <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#d4be98] bg-[#f1e6cd]/80 overflow-y-auto max-h-40 md:max-h-none p-2 space-y-1">
            {HISTORY_CHRONICLE.map((item) => {
              const unlocked = isLevelHistoryUnlocked(save, item.level);
              const done = save.completedLevels.includes(item.level);
              const isSelected = item.level === selectedLevel;
              return (
                <button
                  key={item.level}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => handleSelectChapter(item.level)}
                  className={`w-full text-left px-2.5 py-2 rounded-md text-xs flex items-center justify-between gap-2 border ${
                    isSelected
                      ? 'bg-[#2a1d13] text-[#f3e8d0] border-[#8d642a]'
                      : unlocked
                      ? 'bg-[#faf4e8] text-[#2c2015] border-[#d6c29e] hover:bg-[#ebe0c5] cursor-pointer'
                      : 'bg-[#e5dac2]/60 text-[#867157] border-transparent cursor-not-allowed'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {item.level}. {item.title}
                    </div>
                    <div
                      className={`text-[10px] tabular-nums ${
                        isSelected ? 'text-[#e6c473]' : 'text-[#6f583f]'
                      }`}
                    >
                      {item.year} · {item.region}
                    </div>
                  </div>
                  {done ? (
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? 'text-[#e6c473]' : 'text-[#2f6b3a]'
                      }`}
                    />
                  ) : !unlocked ? (
                    <Lock className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  ) : null}
                </button>
              );
            })}
          </aside>

          {/* Detalle del capítulo seleccionado */}
          <article className="md:col-span-8 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#faf4e8]/90">
            <div className="border-b border-[#d4be98] pb-3">
              <div className="text-xs font-semibold text-[#7a582e] tabular-nums">
                Capítulo {activeEntry.level} · {activeEntry.year} · {activeEntry.region}
              </div>
              <h3 className="font-display text-2xl font-bold text-[#2c2015] mt-0.5">
                {activeEntry.title}
              </h3>
            </div>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#352618]">
              {activeFaction === 'cartago' ? activeEntry.summaryCartago : activeEntry.summaryIbero}
            </p>

            {/* Relato progresivo por fases */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#4a3827]">
                Crónica por fases ({unlockedPhases}/3 desbloqueadas)
              </div>
              {([0, 1, 2] as const).map((idx) => {
                const isUnlockedPhase = idx < unlockedPhases;
                return (
                  <div
                    key={idx}
                    className={`rounded-md px-3 py-2 border text-xs leading-relaxed ${
                      isUnlockedPhase
                        ? 'bg-[#f4ebd6] border-[#c8b28c] text-[#352618]'
                        : 'bg-[#e8deca]/60 border-dashed border-[#c4b08e] text-[#7a6449]'
                    }`}
                  >
                    {isUnlockedPhase ? (
                      activeEntry.phaseNotes[idx]
                    ) : (
                      <span className="flex items-center gap-1.5 italic">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        Supera la fase anterior para descubrir esta parte del relato.
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Nota didáctica */}
            <div className="rounded-md bg-[#e6eedf] border border-[#84a378] px-4 py-3 space-y-1">
              <div className="text-xs font-bold text-[#234d2c]">¿Sabías qué? · Nota didáctica</div>
              <p className="text-xs sm:text-sm text-[#243d29] leading-relaxed">
                {activeEntry.teachingPoint}
              </p>
            </div>
          </article>
        </div>

        {/* Pie compacto */}
        <div className="px-4 sm:px-6 py-2.5 border-t border-[#d4be98] bg-[#efe1c2] flex items-center justify-between gap-2 shrink-0 text-[11px] text-[#5f4b37]">
          <span className="truncate">
            Narración basada en fuentes clásicas (237–228 a. C.) con reconstrucción táctica.
          </span>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            className="btn-secundario px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
