import React, { useEffect, useRef } from 'react';
import { Award, RotateCcw, Users } from 'lucide-react';
import { FactionId, UNIT_DEFS } from '../game/config';
import { FINALE_CONTENT } from '../game/dialogues';
import { FactionSave } from '../game/types';
import { PortraitSvg, UnitIconSvg } from './SvgArtwork';

interface VictoryFinaleProps {
  save: FactionSave;
  onPlayOtherFaction: (other: FactionId) => void;
  onReturnToMap: () => void;
}

// Celebración final con fuegos artificiales/antorchas en canvas y desfile de tropas
export const VictoryFinale: React.FC<VictoryFinaleProps> = ({
  save,
  onPlayOtherFaction,
  onReturnToMap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const content = FINALE_CONTENT[save.faction];
  const otherFaction: FactionId = save.faction === 'cartago' ? 'ibero' : 'cartago';

  const survivors = save.army.filter((u) => !u.dead);
  const mvp = [...save.army].sort((a, b) => b.kills * 100 + b.damageDealt - (a.kills * 100 + a.damageDealt))[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const colors =
      save.faction === 'cartago'
        ? ['#c9972c', '#f5d27a', '#9c3a82', '#fbf1da']
        : ['#d97a26', '#f7c948', '#b93830', '#fff0c9'];

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
      size: number;
    }

    const particles: Particle[] = [];

    const resize = () => {
      canvas.width = canvas.offsetWidth || 800;
      canvas.height = canvas.offsetHeight || 260;
    };
    resize();
    window.addEventListener('resize', resize);

    const spawnBurst = () => {
      const cx = 80 + Math.random() * (canvas.width - 160);
      const cy = 40 + Math.random() * (canvas.height * 0.55);
      const color = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 24; i++) {
        const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
        const speed = 1.2 + Math.random() * 2.6;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 48 + Math.random() * 28,
          color,
          size: 2 + Math.random() * 2.2,
        });
      }
    };

    let timer = 0;
    spawnBurst();
    const tick = () => {
      timer++;
      if (timer % 48 === 0) spawnBurst();

      ctx.fillStyle = save.faction === 'cartago' ? 'rgba(42, 16, 36, 0.24)' : 'rgba(54, 17, 15, 0.24)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.life++;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        if (p.life >= p.maxLife) particles.splice(i, 1);
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [save.faction]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      {/* Cabecera con antorchas / fuegos artificiales en canvas */}
      <div
        className="relative rounded-lg overflow-hidden border border-[#c9972c]"
        style={{ backgroundColor: save.faction === 'cartago' ? '#2a1024' : '#36110f' }}
      >
        <canvas ref={canvasRef} className="w-full h-56 sm:h-64 block" data-testid="finale-canvas" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
          <div className="text-xs tracking-widest uppercase text-[#f0cf7d] mb-2">
            {content.subtitle}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#fbf3e0] drop-shadow">
            {content.title}
          </h1>
        </div>
      </div>

      {/* Discurso del general */}
      <div className="panel-pergamino rounded-lg p-5 flex flex-col sm:flex-row gap-4 items-start">
        <PortraitSvg portrait={content.portrait} className="w-24 h-24 shrink-0 rounded-md shadow" />
        <div className="space-y-2">
          <div className="font-display text-xl font-bold text-[#2c2015]">{content.speaker}</div>
          <p className="text-[15px] leading-relaxed text-[#3a2b1d] italic">“{content.speech}”</p>
        </div>
      </div>

      {/* Desfile de tropas supervivientes */}
      <div className="panel-pergamino rounded-lg p-5 space-y-3">
        <h2 className="font-display text-lg font-bold text-[#2c2015] flex items-center gap-2">
          <Users className="w-4 h-4 text-[#8d642a]" />
          Desfile de las tropas supervivientes ({survivors.length})
        </h2>
        <div className="flex flex-wrap gap-3 justify-center py-2">
          {survivors.map((u, idx) => (
            <div
              key={u.uid}
              className="flex flex-col items-center gap-1 p-2 rounded bg-[#faf4e8] border border-[#c8b28c] w-20 animate-march"
              style={{ animationDelay: `${idx * 140}ms` }}
            >
              <UnitIconSvg defId={u.defId} faction={save.faction} className="w-14 h-14 drop-shadow-[0_1px_1px_rgba(24,16,8,0.35)]" />
              <span className="text-[10px] text-[#4b3826] font-semibold tabular-nums">
                R{u.rank} · {u.kills}B
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Estadísticas de campaña */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="panel-pergamino rounded-md p-4 text-center">
          <div className="text-xs text-[#6f583f]">Victorias</div>
          <div className="font-display text-2xl font-bold text-[#2f6b3a] tabular-nums">{save.stats.victories}</div>
        </div>
        <div className="panel-pergamino rounded-md p-4 text-center">
          <div className="text-xs text-[#6f583f]">Derrotas</div>
          <div className="font-display text-2xl font-bold text-[#8f2424] tabular-nums">{save.stats.defeats}</div>
        </div>
        <div className="panel-pergamino rounded-md p-4 text-center">
          <div className="text-xs text-[#6f583f]">Bajas sufridas</div>
          <div className="font-display text-2xl font-bold text-[#2c2015] tabular-nums">{save.stats.totalLosses}</div>
        </div>
        <div className="panel-pergamino rounded-md p-4 text-center">
          <div className="text-xs text-[#6f583f]">Unidad destacada</div>
          <div className="text-xs font-bold text-[#2c2015] mt-1 flex flex-col items-center justify-center gap-0.5">
            <span className="flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-[#c9972c]" />
              {mvp ? UNIT_DEFS[mvp.defId].shortName : '—'}
            </span>
            {mvp && (
              <span className="text-[11px] font-normal text-[#5f4b37] tabular-nums">
                {mvp.kills} bajas · {mvp.damageDealt} daño
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Nota histórica vs ficción */}
      <div className="panel-pergamino rounded-lg p-4 text-sm text-[#4a3827] leading-relaxed">
        {content.historicalNote}
      </div>

      {/* Acciones */}
      <div className="flex flex-wrap items-center justify-center gap-3 pb-4">
        <button
          type="button"
          onClick={() => onPlayOtherFaction(otherFaction)}
          className={`${otherFaction === 'cartago' ? 'btn-cartago' : 'btn-ibero'} px-5 py-2.5 rounded-md text-sm font-semibold cursor-pointer`}
        >
          Jugar con {otherFaction === 'cartago' ? 'Cartago' : 'la Coalición de Orisón'}
        </button>
        <button
          type="button"
          onClick={onReturnToMap}
          className="btn-secundario px-5 py-2.5 rounded-md text-sm font-semibold cursor-pointer flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Volver al mapa y repetir niveles
        </button>
      </div>
    </div>
  );
};
