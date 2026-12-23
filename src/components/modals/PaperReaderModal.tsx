import { PaperExperiment } from './PaperExperiment';
import React, { useEffect, useState } from 'react';
import { ResearchPublication, referenceText } from '../../data/resumeScript';
import { SunflowerEmblem } from '../hud/ArchitecturalHud';

interface PaperReaderModalProps {
  paper: ResearchPublication | null;
  onClose: () => void;
}

export const PaperReaderModal: React.FC<PaperReaderModalProps> = ({ paper, onClose }) => {
  const [copiedBib, setCopiedBib] = useState(false);

  useEffect(() => {
    if (!paper) return;
    setCopiedBib(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paper, onClose]);

  if (!paper) return null;

  const handleCopyBib = async () => {
    try {
      await navigator.clipboard.writeText(referenceText(paper));
    } catch {
      // Fallback silent
    }
    setCopiedBib(true);
    setTimeout(() => setCopiedBib(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1612]/60 p-4 backdrop-blur-sm sm:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Paper details — ${paper.title}`}
    >
      <div
        data-lenis-prevent
        className="relative max-h-[88vh] w-full max-w-3xl overflow-y-auto border border-[#1A1612]/28 bg-[#EFE6D2] p-7 text-[#1A1612] shadow-[0_28px_70px_rgba(20,14,8,0.45)] sm:p-10"
        style={{
          backgroundImage:
            'linear-gradient(rgba(26,22,18,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(26,22,18,0.045) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#1A1612]/18 pb-4">
          <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.15em] text-[#1A1612]/72 uppercase">
            <span className="rounded-[2px] border border-[#1A1612]/25 bg-[#1A1612]/[0.05] px-2 py-0.5">
              {paper.venue}
            </span>
            <span>{paper.category}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-[10px] tracking-[0.15em] text-[#1A1612]/65 hover:text-[#1A1612] cursor-pointer"
          >
            关闭 [ESC]
          </button>
        </div>

        <h2 className="mt-6 font-display text-[clamp(30px,3.2vw,44px)] leading-[1.06] tracking-[-0.02em] text-[#1A1612]">
          {paper.title}
        </h2>
        <p className="mt-2 font-mono text-[11px] tracking-[0.06em] text-[#1A1612]/65">
          {paper.authors}
        </p>

        <PaperExperiment key={paper.id} id={paper.id}/>
        <div className="mt-6 border-t border-[#1A1612]/15 pt-5">
          <h3 className="font-mono text-[10px] tracking-[0.16em] text-[#1A1612]/60 uppercase">
            导读
          </h3>
          <p className="mt-2.5 text-[14.5px] leading-[1.68] text-[#1A1612]/88">
            {paper.abstract}
            {paper.fullText && <a className="ml-3 underline" href={paper.fullText} target="_blank" rel="noreferrer">在本站读长文 ↗</a>}
            {paper.url && <a className="ml-3 underline" href={paper.url} target="_blank" rel="noreferrer">
              {paper.category === '产品随笔' ? '看小红书图文' : '查看论文原文'} ↗
            </a>}
          </p>
        </div>

        <div className="mt-6 border-t border-[#1A1612]/15 pt-5">
          <h3 className="font-mono text-[10px] tracking-[0.16em] text-[#1A1612]/60 uppercase">
            阅读线索
          </h3>
          <ul className="mt-3 space-y-2 text-[13.5px] leading-[1.58] text-[#1A1612]/86">
            {paper.contributions.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1 font-mono text-[10px] text-[#8A5A1E]">
                  0{idx + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 border-t border-[#1A1612]/15 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-[10px] tracking-[0.16em] text-[#1A1612]/60 uppercase">
              引用信息
            </h3>
            <button
              type="button"
              onClick={handleCopyBib}
              className="rounded-[2px] border border-[#1A1612]/30 bg-[#1A1612]/[0.05] px-2.5 py-1 font-mono text-[9.5px] tracking-[0.14em] text-[#1A1612] transition-colors hover:bg-[#1A1612] hover:text-[#EFE6D2] cursor-pointer"
            >
              {copiedBib ? '已复制 ✓' : '复制引用'}
            </button>
          </div>
          <pre className="mt-2.5 overflow-x-auto border border-[#1A1612]/18 bg-[#E4D9BF]/70 p-3.5 font-mono text-[11px] leading-relaxed text-[#1A1612]/86">
            {referenceText(paper)}
          </pre>
        </div>

        <div className="mt-7 flex items-center justify-between border-t border-[#1A1612]/18 pt-4">
          <div className="flex items-center gap-2 text-[#1A1612]/70">
            <SunflowerEmblem className="h-5 w-5" />
            <span className="font-mono text-[9.5px] tracking-[0.14em] uppercase">
              THOUGHTS & RESEARCH
            </span>
          </div>
          <button type="button" onClick={onClose} className="pear-cta">
            <span>返回手记</span>
            <span className="pear-cta-arrow">✓</span>
          </button>
        </div>
      </div>
    </div>
  );
};
