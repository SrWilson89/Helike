import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpCircle, Heart, RotateCcw, ShoppingBag, Users } from 'lucide-react';
import {
  BOARD_CONFIG,
  ECONOMY_CONFIG,
  FACTION_INFO,
  getUnitFilterGroup,
  SHOP_FILTER_OPTIONS,
  UNIT_DEFS,
  UnitFilterGroup,
  UnitId,
} from '../game/config';
import {
  getHealCost,
  getRecoverCost,
  getUnitStatsWithRank,
  getUpgradeCost,
} from '../game/rules';
import { FactionSave } from '../game/types';
import { UnitIconSvg } from './SvgArtwork';

interface ShopViewProps {
  save: FactionSave;
  onBuy: (defId: UnitId) => void;
  onRecover: (uid: string) => void;
  onHeal: (uid: string) => void;
  onUpgrade: (uid: string) => void;
  onToggleDeploy: (uid: string) => void;
  onBack: () => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  save,
  onBuy,
  onRecover,
  onHeal,
  onUpgrade,
  onToggleDeploy,
  onBack,
}) => {
  const [activeFilter, setActiveFilter] = useState<UnitFilterGroup>('todas');
  const factionInfo = FACTION_INFO[save.faction];
  const deployedCount = save.army.filter((u) => !u.dead && u.deployed).length;
  const canPurchase = save.shopOpen;

  const armyCounts = useMemo(() => {
    const counts: Record<UnitFilterGroup, number> = {
      todas: save.army.length,
      infanteria: 0,
      caballeria: 0,
      distancia: 0,
      bestias: 0,
    };
    for (const u of save.army) {
      counts[getUnitFilterGroup(u.defId)] += 1;
    }
    return counts;
  }, [save.army]);

  const shopCounts = useMemo(() => {
    const counts: Record<UnitFilterGroup, number> = {
      todas: factionInfo.shopUnits.length,
      infanteria: 0,
      caballeria: 0,
      distancia: 0,
      bestias: 0,
    };
    for (const id of factionInfo.shopUnits) {
      counts[getUnitFilterGroup(id)] += 1;
    }
    return counts;
  }, [factionInfo.shopUnits]);

  const filteredArmy = useMemo(
    () =>
      activeFilter === 'todas'
        ? save.army
        : save.army.filter((u) => getUnitFilterGroup(u.defId) === activeFilter),
    [save.army, activeFilter]
  );

  const filteredShopUnits = useMemo(
    () =>
      activeFilter === 'todas'
        ? factionInfo.shopUnits
        : factionInfo.shopUnits.filter((id) => getUnitFilterGroup(id) === activeFilter),
    [factionInfo.shopUnits, activeFilter]
  );

  const activeFilterLabel =
    SHOP_FILTER_OPTIONS.find((opt) => opt.id === activeFilter)?.label.toLowerCase() ?? '';

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[#6f583f] mb-1">
            {factionInfo.name} · Desplegados {deployedCount}/{BOARD_CONFIG.MAX_DEPLOYED} · Reserva {save.army.filter((u) => !u.dead && !u.deployed).length}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2c2015]">
            Cuartel y tienda del ejército
          </h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="btn-secundario px-4 py-2 rounded-md text-xs font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver al mapa
        </button>
      </div>

      {!canPurchase && (
        <div className="panel-pergamino rounded-md px-4 py-3 text-sm text-[#5f4b37]">
          La tienda se abre únicamente tras completar las 3 fases de un nivel. Ahora puedes revisar tu ejército y ajustar las reservas antes de continuar.
        </div>
      )}

      {/* Barra de filtros por tipo de unidad */}
      <div
        className="panel-pergamino rounded-lg px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
      >
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filtrar unidades por tipo"
        >
          <span className="text-xs font-semibold text-[#5f4b37] mr-1">Tipo:</span>
          {SHOP_FILTER_OPTIONS.map((opt) => {
            const isActive = activeFilter === opt.id;
            const totalInGroup = armyCounts[opt.id] + shopCounts[opt.id];
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFilter(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1.5 border ${
                  isActive
                    ? 'bg-[#2a1d13] text-[#f3e8d0] border-[#8d642a] shadow-sm'
                    : 'bg-[#faf4e8] text-[#4b3826] border-[#c8b28c] hover:bg-[#efe1c1]'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`text-[10px] tabular-nums ${
                    isActive ? 'text-[#e6c473]' : 'text-[#7a5d3b]'
                  }`}
                >
                  ({armyCounts[opt.id]}/{shopCounts[opt.id]})
                </span>
                <span className="sr-only">{totalInGroup} en total</span>
              </button>
            );
          })}
        </div>
        <span className="text-[11px] text-[#6f583f] hidden md:inline">
          Conteo: ejército / tienda
        </span>
      </div>

      {/* Tu ejército actual */}
      <section className="panel-pergamino rounded-lg p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4be98] pb-2">
          <h2 className="font-display text-lg font-bold text-[#2c2015] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#8d642a]" />
            Tus tropas ({filteredArmy.length}
            {activeFilter !== 'todas' ? ` de ${save.army.length}` : ''})
          </h2>
          <span className="text-xs text-[#5f4b37]">
            El general se recupera gratis. Máximo {BOARD_CONFIG.MAX_DEPLOYED} desplegadas.
          </span>
        </div>

        {filteredArmy.length === 0 ? (
          <div className="rounded-md bg-[#faf4e8]/80 border border-dashed border-[#c8b28c] px-4 py-6 text-center text-sm text-[#5f4b37]">
            No tienes tropas de tipo «{activeFilterLabel}» en tu ejército actual.
            {filteredShopUnits.length > 0 && ' Puedes reclutar refuerzos en la sección inferior.'}
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredArmy.map((unit) => {
            const def = UNIT_DEFS[unit.defId];
            const stats = getUnitStatsWithRank(unit.defId, unit.rank, 1);
            const healCost = getHealCost(unit);
            const recCost = getRecoverCost(unit);
            const upCost = getUpgradeCost(unit);
            const hpPct = Math.round((unit.hp / unit.maxHp) * 100);

            return (
              <div
                key={unit.uid}
                className={`p-3 rounded-md border flex flex-col gap-2.5 ${
                  unit.dead
                    ? 'bg-[#e6d7cf]/80 border-[#b27d72]'
                    : unit.deployed
                    ? 'bg-[#f8f2e4] border-[#b99d6e]'
                    : 'bg-[#ede3cb]/70 border-[#c9b490]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded bg-[#e8d9b8] border border-[#b99d6e] flex items-center justify-center shrink-0 p-0.5">
                    <UnitIconSvg defId={unit.defId} faction={save.faction} className="w-full h-full drop-shadow-[0_1px_1px_rgba(24,16,8,0.35)]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-sm text-[#2c2015] truncate">
                        {def.name}
                      </span>
                      <span className="text-[11px] font-semibold text-[#6f583f] whitespace-nowrap">
                        {unit.dead ? 'Caída' : unit.deployed ? 'Desplegada' : 'Reserva'} · Rango {unit.rank}/{ECONOMY_CONFIG.MAX_RANK}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5f4b37] tabular-nums mt-0.5">
                      HP {unit.hp}/{unit.maxHp} · ATQ {stats.atq} · DEF {stats.def} · MOV {stats.mov} · ALC {stats.alc}
                    </div>
                    {!unit.dead && (
                      <div className="w-full h-1.5 bg-[#d6c29e] rounded overflow-hidden mt-1.5">
                        <div
                          className="h-full"
                          style={{
                            width: `${hpPct}%`,
                            backgroundColor: hpPct > 55 ? '#2f6b3a' : hpPct > 25 ? '#c68524' : '#a12626',
                          }}
                        />
                      </div>
                    )}
                    <div className="text-[11px] text-[#6b533b] mt-1">
                      {def.abilityName}: {def.abilityDesc}
                    </div>
                  </div>
                </div>

                {/* Controles de gestión */}
                <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-[#d9c7a7]">
                  {!unit.dead && !def.isGeneral && (
                    <button
                      type="button"
                      onClick={() => onToggleDeploy(unit.uid)}
                      disabled={!unit.deployed && deployedCount >= BOARD_CONFIG.MAX_DEPLOYED}
                      className="btn-secundario px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      {unit.deployed ? 'Enviar a reserva' : 'Desplegar'}
                    </button>
                  )}

                  {canPurchase && unit.dead && recCost > 0 && (
                    <button
                      type="button"
                      onClick={() => onRecover(unit.uid)}
                      disabled={save.coins < recCost}
                      className="btn-bronce px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Recuperar ({recCost})
                    </button>
                  )}

                  {canPurchase && !unit.dead && healCost > 0 && (
                    <button
                      type="button"
                      onClick={() => onHeal(unit.uid)}
                      disabled={save.coins < healCost}
                      className="btn-bronce px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                    >
                      <Heart className="w-3 h-3" />
                      Curar ({healCost})
                    </button>
                  )}

                  {canPurchase && !unit.dead && upCost !== null && (
                    <button
                      type="button"
                      onClick={() => onUpgrade(unit.uid)}
                      disabled={save.coins < upCost}
                      className="btn-bronce px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                    >
                      <ArrowUpCircle className="w-3 h-3" />
                      Mejorar rango {unit.rank + 1} ({upCost})
                    </button>
                  )}

                  {def.isSingleUseCart && (
                    <span className="text-[11px] text-[#8f3f22] ml-auto">
                      1 uso por batalla · se repone gratis
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        )}
      </section>

      {/* Reclutar nuevas tropas */}
      <section className="panel-pergamino rounded-lg p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4be98] pb-2">
          <h2 className="font-display text-lg font-bold text-[#2c2015] flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#8d642a]" />
            Reclutar refuerzos ({filteredShopUnits.length})
          </h2>
          <span className="text-xs font-semibold text-[#2c2015] tabular-nums">
            Monedas disponibles: {save.coins}
          </span>
        </div>

        {filteredShopUnits.length === 0 ? (
          <div className="rounded-md bg-[#faf4e8]/80 border border-dashed border-[#c8b28c] px-4 py-6 text-center text-sm text-[#5f4b37]">
            No hay unidades de tipo «{activeFilterLabel}» disponibles para reclutar.
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredShopUnits.map((defId) => {
            const def = UNIT_DEFS[defId];
            const canBuy = canPurchase && save.coins >= def.price;
            return (
              <div
                key={defId}
                className="p-3 rounded-md bg-[#faf4e8] border border-[#c8b28c] flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-13 h-13 rounded bg-[#e8d9b8] border border-[#b99d6e] flex items-center justify-center shrink-0 p-0.5">
                      <UnitIconSvg defId={defId} faction={save.faction} className="w-full h-full drop-shadow-[0_1px_1px_rgba(24,16,8,0.35)]" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#2c2015] leading-tight">
                        {def.name}
                      </div>
                      <div className="text-[11px] text-[#7a5d3b] font-semibold tabular-nums">
                        {def.price} monedas
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] text-[#5f4b37] tabular-nums">
                    HP {def.hp} · ATQ {def.atq} · DEF {def.def} · MOV {def.mov} · ALC {def.alc}
                  </div>
                  <div className="text-[11px] text-[#4b3826] leading-snug">
                    <span className="font-semibold">{def.abilityName}:</span> {def.abilityDesc}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onBuy(defId)}
                  className={`${save.faction === 'cartago' ? 'btn-cartago' : 'btn-ibero'} w-full py-1.5 rounded text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed`}
                >
                  {canPurchase ? `Comprar (${def.price})` : 'Tienda cerrada'}
                </button>
              </div>
            );
          })}
        </div>
        )}
      </section>
    </div>
  );
};
