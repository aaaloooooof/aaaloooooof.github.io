import React from 'react';
import { RESUME_SCRIPT } from '../../data/resumeScript';
import { SunflowerEmblem } from './ArchitecturalHud';

interface ChapterDrawerProps {
  open: boolean;
  theaterProgress: number;
  onClose: () => void;
  onSelectTheaterProgress: (targetTheaterProgress: number) => void;
}

export const ChapterDrawer: React.FC<ChapterDrawerProps> = ({
  open,
  theaterProgress,
  onClose,
  onSelectTheaterProgress,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start bg-[#0a1d3a]/65 backdrop-blur-md transition-opacity"
      onClick={onClose}
    >
      <aside
        className="relative ml-[56px] mt-[76px] w-[min(430px,calc(100vw-72px))] border border-white/20 bg-[#102c58]/95 p-7 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between border-b border-white/15 pb-4">
          <div className="flex items-center gap-3">
            <SunflowerEmblem className="h-5 w-5 text-[#E3B448]" />
            <div>
              <p className="font-mono text-[10px] tracking-[0.16em] text-white/60 uppercase">
                章节目录
              </p>
              <p className="font-display text-xl tracking-tight text-white">
                The Yellow House
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-[10px] tracking-[0.14em] text-white/65 hover:text-white cursor-pointer"
          >
            关闭 [ESC]
          </button>
        </div>

        <nav className="space-y-2">
          {RESUME_SCRIPT.chapters.map((chapter) => {
            const isNear =
              chapter.available && Math.abs(theaterProgress - chapter.theaterProgress) < 0.08;
            return (
              <button
                key={chapter.id}
                type="button"
                disabled={!chapter.available}
                onClick={() => {
                  onSelectTheaterProgress(chapter.theaterProgress);
                  onClose();
                }}
                className={`group flex w-full items-center justify-between border px-4 py-2.5 text-left transition-all ${
                  chapter.available
                    ? isNear
                      ? 'border-[#E3B448]/70 bg-white/10 text-white cursor-pointer'
                      : 'border-white/12 bg-white/[0.03] text-white/85 hover:border-white/35 hover:bg-white/10 cursor-pointer'
                    : 'border-white/8 bg-white/[0.02] text-white/35 cursor-not-allowed'
                }`}
              >
                <div>
                  <span className="block font-mono text-[9.5px] tracking-[0.16em] text-[#E3B448]/90">
                    {chapter.label}
                  </span>
                  <span className="font-display text-xl leading-tight">{chapter.title}</span>
                </div>
                <span className="font-mono text-[10px] tracking-[0.12em] text-white/55 transition-transform group-hover:translate-x-1">
                  {chapter.available
                    ? `${Math.round(chapter.theaterProgress * 100)}% →`
                    : 'NEXT'}
                </span>
              </button>
            );
          })}
        </nav>

        <p className="mt-5 border-t border-white/12 pt-4 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-white/55">
          点击章节直接前往，向上滚动可回看。
        </p>
      </aside>
    </div>
  );
};
