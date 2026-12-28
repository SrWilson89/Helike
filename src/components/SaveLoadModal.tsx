import React, { useEffect, useState } from 'react';
import { Coins, Download, Save, Trash2, Upload, X, Zap } from 'lucide-react';
import { FACTION_INFO, FactionId } from '../game/config';
import { formatSaveDate, listSaveSlots } from '../game/persistence';
import { GameSaveRoot, SaveSlotEntry } from '../game/types';

interface SaveLoadModalProps {
  root: GameSaveRoot;
  activeFaction: FactionId;
  onQuickSave: () => void;
  onSaveToSlot: (slot: 1 | 2 | 3) => void;
  onLoadFromSlot: (slot: 1 | 2 | 3) => void;
  onDeleteSlot: (slot: 1 | 2 | 3) => void;
  onExport: () => void;
  onImportClick: () => void;
  onClose: () => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  root,
  activeFaction,
  onQuickSave,
  onSaveToSlot,
  onLoadFromSlot,
  onDeleteSlot,
  onExport,
  onImportClick,
  onClose,
}) => {
  const [slots, setSlots] = useState<(SaveSlotEntry | null)[]>(() => listSaveSlots());

  const refreshSlots = () => {
    setSlots(listSaveSlots());
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeSave = root.saves[activeFaction];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(26, 18, 11, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Guardar y cargar partida"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="panel-pergamino w-full max-w-lg rounded-lg p-5 sm:p-6 space-y-4 animate-modal-in max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-[#d4be98] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-md bg-[#f4e5c3] border border-[#b99d6e] flex items-center justify-center shrink-0">
              <Save className="w-5 h-5 text-[#8d642a]" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2c2015] leading-tight">
                Guardar partida
              </h2>
              <p className="text-xs text-[#5f4b37] tabular-nums">
                Guardado automático: {formatSaveDate(root.lastSavedAt)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-[#e8d9b8] text-[#5f4b37] cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Estado actual + guardado rápido */}
        <div className="rounded-md bg-[#faf4e8] border border-[#c8b28c] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <div className="font-semibold text-[#2c2015]">
              Partida activa: {FACTION_INFO[activeFaction].name} · Nivel {activeSave.currentLevel}
            </div>
            <div className="text-[#5f4b37] flex items-center gap-3 tabular-nums">
              <span className="flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-[#b8861f]" />
                {activeSave.coins} mon.
              </span>
              <span className="flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-[#c68524]" />
                {root.energy.amount} energía
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onQuickSave();
            }}
            className="btn-bronce px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            Guardar ahora
          </button>
        </div>

        {/* 3 ranuras manuales locales */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-[#4d3926]">
            Ranuras manuales (almacenamiento local)
          </div>
          {([1, 2, 3] as const).map((slotNum, idx) => {
            const entry = slots[idx];
            return (
              <div
                key={slotNum}
                className="rounded-md border border-[#c8b28c] bg-[#f6eedb]/90 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#2c2015]">
                    <span>Ranura {slotNum}</span>
                    {entry && (
                      <span className="text-[11px] font-normal text-[#6f583f] tabular-nums">
                        {formatSaveDate(entry.savedAt)}
                      </span>
                    )}
                  </div>
                  {entry ? (
                    <div className="text-xs text-[#5f4b37] mt-0.5 tabular-nums">
                      {FACTION_INFO[entry.faction].name} · Nivel {entry.level} ({entry.completedCount}/20) · {entry.coins} mon. · {entry.energy} energía
                    </div>
                  ) : (
                    <div className="text-xs text-[#7a6349] italic mt-0.5">Ranura vacía</div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onSaveToSlot(slotNum);
                      refreshSlots();
                    }}
                    className="btn-bronce px-2.5 py-1.5 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Guardar aquí
                  </button>
                  {entry && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onLoadFromSlot(slotNum);
                          onClose();
                        }}
                        className="btn-secundario px-2.5 py-1.5 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Cargar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSlot(slotNum);
                          refreshSlots();
                        }}
                        className="p-1.5 rounded border border-[#c4978b] bg-[#f8ece8] hover:bg-[#f0d8d1] text-[#8f2424] cursor-pointer"
                        title={`Borrar ranura ${slotNum}`}
                        aria-label={`Borrar ranura ${slotNum}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Copia de seguridad JSON */}
        <div className="pt-3 border-t border-[#d4be98] space-y-2">
          <div className="text-xs font-semibold text-[#4d3926]">
            Copia de seguridad externa (archivo JSON)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExport}
              className="btn-secundario py-2 px-3 rounded-md text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar JSON
            </button>
            <button
              type="button"
              onClick={onImportClick}
              className="btn-secundario py-2 px-3 rounded-md text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              Importar JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
