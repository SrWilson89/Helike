import React, { useEffect, useState } from 'react';
import { DialogueLine } from '../game/dialogues';
import { PortraitSvg } from './SvgArtwork';

interface DialogueModalProps {
  lines: DialogueLine[];
  title?: string;
  onFinish: () => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({ lines, title, onFinish }) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [lines]);

  const current = lines[index];
  if (!current) return null;

  const isLast = index >= lines.length - 1;

  const handleNext = () => {
    if (isLast) onFinish();
    else setIndex((i) => i + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(26, 18, 11, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label={title ?? current.speaker}
    >
      <div className="panel-pergamino w-full max-w-2xl rounded-lg p-5 sm:p-6 animate-modal-in">
        {title && (
          <div className="mb-3 pb-2 border-b border-[#c9b28a] flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-[#2c2015]">{title}</h2>
            <span className="text-xs text-[#6f583f] tabular-nums whitespace-nowrap">
              {index + 1} / {lines.length}
            </span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <div className="shrink-0">
            <PortraitSvg portrait={current.portrait} className="w-20 h-20 sm:w-24 sm:h-24 rounded-md shadow" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-2">
              <span className="font-display text-lg font-bold text-[#2c2015]">{current.speaker}</span>
              <span className="text-xs text-[#72583d]">· {current.role}</span>
            </div>
            <p className="text-[15px] leading-relaxed text-[#3a2b1d]">{current.text}</p>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-[#d6c29e] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onFinish}
            className="btn-secundario px-3 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Saltar diálogo
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="btn-bronce px-5 py-2 rounded-md text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            {isLast ? 'Continuar' : 'Siguiente'}
          </button>
        </div>
      </div>
    </div>
  );
};
