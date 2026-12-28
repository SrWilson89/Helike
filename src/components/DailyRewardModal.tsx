import React, { useEffect } from 'react';
import { Check, Coins, Gift, X, Zap } from 'lucide-react';
import { DAILY_REWARDS, FACTION_INFO, FactionId } from '../game/config';
import { DailyRewardStatus } from '../game/persistence';

interface DailyRewardModalProps {
  status: DailyRewardStatus;
  activeFaction: FactionId;
  energyCountdown: string;
  onClaim: () => void;
  onClose: () => void;
}

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({
  status,
  activeFaction,
  energyCountdown,
  onClaim,
  onClose,
}) => {
  const factionName = FACTION_INFO[activeFaction].name;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(26, 18, 11, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Recompensa diaria"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="panel-pergamino w-full max-w-lg rounded-lg p-5 sm:p-6 space-y-4 animate-modal-in max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-[#d4be98] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-md bg-[#f4e5c3] border border-[#b99d6e] flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-[#8d642a]" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2c2015] leading-tight">
                Recompensa diaria
              </h2>
              <p className="text-xs text-[#5f4b37]">
                Racha actual: {status.streakClaimed}/{DAILY_REWARDS.length} días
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

        <p className="text-xs sm:text-sm text-[#4b3826] leading-relaxed">
          Reclama cada día un suministro de campaña. La <span className="font-semibold">energía</span> es común y las <span className="font-semibold">monedas</span> se añaden a tu bando activo (<span className="font-semibold text-[#2c2015]">{factionName}</span>).
        </p>

        {/* Ciclo de 7 días */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {DAILY_REWARDS.map((tier, idx) => {
            const isDay7 = tier.day === 7;
            const isAlreadyClaimed = status.canClaim
              ? idx < status.streakClaimed
              : idx < status.streakClaimed;
            const isTodayClaimable = status.canClaim && idx === status.nextDayIndex;
            const isTodayClaimed = !status.canClaim && idx === status.nextDayIndex;

            return (
              <div
                key={tier.day}
                className={`relative rounded-md p-2.5 border text-center transition-colors ${
                  isDay7 ? 'col-span-2 sm:col-span-2' : ''
                } ${
                  isTodayClaimable
                    ? 'bg-[#f4e2b8] border-2 border-[#8d642a] shadow-sm'
                    : isTodayClaimed
                    ? 'bg-[#e6eedf] border-2 border-[#5b824f]'
                    : isAlreadyClaimed
                    ? 'bg-[#e8e3d5]/85 border-[#9ea894] opacity-80'
                    : 'bg-[#faf4e8] border-[#c8b28c]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-[#4b3826] mb-1.5">
                  <span>{tier.label}</span>
                  {(isAlreadyClaimed || isTodayClaimed) && (
                    <Check className="w-3.5 h-3.5 text-[#2f6b3a]" aria-label="Reclamado" />
                  )}
                  {isTodayClaimable && (
                    <span className="text-[10px] font-bold text-[#8d642a]">Hoy</span>
                  )}
                </div>
                <div className={`flex ${isDay7 ? 'justify-center gap-4' : 'flex-col gap-1'} text-xs tabular-nums`}>
                  <div className="flex items-center justify-center gap-1 font-semibold text-[#6f4c16]">
                    <Zap className="w-3.5 h-3.5 text-[#c68524]" />
                    <span>+{tier.energy}</span>
                  </div>
                  <div className="flex items-center justify-center gap-1 font-semibold text-[#4e3418]">
                    <Coins className="w-3.5 h-3.5 text-[#b8861f]" />
                    <span>+{tier.coins}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Estado y botones */}
        {status.canClaim ? (
          <div className="pt-1 flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={onClaim}
              className="btn-bronce flex-1 py-2.5 px-4 rounded-md text-sm font-bold cursor-pointer flex items-center justify-center gap-2"
            >
              <Gift className="w-4 h-4" />
              Reclamar +{status.tier.energy} energía y +{status.tier.coins} monedas
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-secundario py-2.5 px-4 rounded-md text-xs font-semibold cursor-pointer"
            >
              Más tarde
            </button>
          </div>
        ) : (
          <div className="space-y-3 pt-1">
            <div className="rounded-md bg-[#e6eedf] border border-[#7b9a6f] px-3.5 py-2.5 text-center text-xs text-[#234d2c]">
              <div className="font-semibold">Recompensa de hoy ya reclamada.</div>
              <div className="mt-0.5 tabular-nums">
                Próximo suministro disponible en <span className="font-bold">{energyCountdown}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-secundario w-full py-2.5 px-4 rounded-md text-sm font-semibold cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
