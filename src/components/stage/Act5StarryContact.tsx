import { EveningRoom } from './EveningRoom';
import { LetterDesk } from './LetterDesk';
import React, { useState, useEffect } from 'react';
import { RESUME_SCRIPT } from '../../data/resumeScript';
import { rangeProgress, smoothstep } from '../../utils/physics';
import { dissolveAt, front } from '../../utils/dissolve';

interface Act5StarryContactProps {
  /** Global theater progress (0..1.0); Act V spans 0.855 -> 1.00 */
  theaterProgress: number;
  /** Respect prefers-reduced-motion */
  reducedMotion: boolean;
  /** Replay smoothly back to Act I (0%) */
  onReplayAct1: () => void;
}

export const Act5StarryContact: React.FC<Act5StarryContactProps> = ({
  theaterProgress: tp,
  reducedMotion,
  onReplayAct1,
}) => {
  const [composerOpen, setComposerOpen] = useState(false);
  const [draft,setDraft]=useState({name:'',email:'',message:''});
  const hasLetter = Boolean(draft.message.trim());
  const [copyLabel, setCopyLabel] = useState('复制邮箱');

  const dissolve = dissolveAt(tp);
  const stageActive = tp >= 0.81;
  const revealed = reducedMotion ? dissolve : 1 - front(dissolve, 0.24);
  const finaleUiOpacity = smoothstep(rangeProgress(revealed, 0.59, 0.98));
  const finaleUiLift = reducedMotion ? 0 : (1 - finaleUiOpacity) * 16;
  const isInteractive = tp >= 0.94;

  const openLetter=()=>setComposerOpen(true);
  useEffect(()=>{
    if(!isInteractive)setComposerOpen(false);
    if(stageActive)void document.fonts.load('30px Caveat');
  },[isInteractive,stageActive]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(RESUME_SCRIPT.brand.email);
      setCopyLabel('已复制 ✓');
    } catch {
      setCopyLabel('请手动复制上方邮箱');
    }
    setTimeout(() => setCopyLabel('复制邮箱'), 2200);
  };

  if (!stageActive) return null;

  return (
    <section
      aria-label="Act V — Epilogue & Contact"
      inert={!isInteractive}
      className="fixed inset-0 z-26 overflow-hidden bg-[#17488A]"
      style={{
        pointerEvents: isInteractive ? 'auto' : 'none',
      }}
    >
      {/* The night is already behind the paper before the first grain lifts. */}
      <div data-room-view>
      <EveningRoom onLetter={isInteractive ? openLetter : undefined} motion={!reducedMotion && tp > .855} scale={reducedMotion ? 1 : 1+.045*(1-dissolve)} />
      </div>
      <div className="pointer-events-none absolute inset-0" style={{
        background: 'linear-gradient(90deg,rgba(4,18,43,.29),transparent 60%)',
      }} />
      <div className="pointer-events-none absolute inset-0" style={{
        background: 'radial-gradient(ellipse at 74% 55%,#ffca623d,transparent 37%)',
        opacity: reducedMotion ? 0 : Math.sin(dissolve * Math.PI),
      }} />

      {/* Phase 5B: Bookend Mirror of Act I — Left Contact Lockup & Bottom Archival Footer */}
      {stageActive && (
        <div
          data-evening-ui className="pointer-events-none relative z-10 h-full w-full text-white"
          style={{
            opacity: dissolve === 0 ? 1 : finaleUiOpacity,
            transform: `translate3d(0, ${finaleUiLift}px, 0)`,
          }}
        >
          {/* Left Contact Editorial Lockup (exact geometric mirror of Act I's pear.no Hero!) */}
          <div className="contact-lockup pointer-events-auto absolute left-[76px] max-w-[min(520px,82vw)] sm:left-[8.2vw]">
            <p className="correspondence-label">联系我</p>
            <h2 className="correspondence-name">
              <span lang="zh-CN">{RESUME_SCRIPT.act5.headlineTop}</span>
              <span lang="en">{RESUME_SCRIPT.act5.headlineBottom}</span>
            </h2>
            <p className="correspondence-role">{RESUME_SCRIPT.act5.sublineTop}</p>
            <nav aria-label="联系方式" className="correspondence-links">
              {RESUME_SCRIPT.act5.links.map((link) => (
                <a key={link.label} href={link.href}
                  target={link.href.startsWith('https:') ? '_blank' : undefined}
                  rel={link.href.startsWith('https:') ? 'noreferrer' : undefined}>
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </nav>

            {/* Primary & Secondary Action Buttons */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openLetter}
                  className="pear-cta shadow-[0_12px_28px_rgba(4,12,28,0.5)]"
                >
                  <span>{hasLetter?'继续写信':RESUME_SCRIPT.act5.writeCta}</span>
                  <span className="pear-cta-arrow" aria-hidden="true">
                    →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="rounded-[2px] border border-white/30 bg-white/[0.08] px-4 py-2.5 font-mono text-[10.5px] tracking-[0.15em] text-white backdrop-blur-sm transition-colors hover:border-white/60 hover:bg-white/15 cursor-pointer"
                >
                  {copyLabel}
                </button>

                <a
                  href={import.meta.env.BASE_URL + 'assets/resume.png'}
                  download="楼婧怡-AI产品实习生-简历.png"
                  title="下载 PNG 简历"
                  className="rounded-[2px] border border-white/22 bg-white/[0.04] px-4 py-2.5 font-mono text-[10.5px] tracking-[0.15em] text-white/86 backdrop-blur-sm transition-colors hover:border-white/50 hover:text-white cursor-pointer"
                >
                  下载简历 ↓
                </a>
              </div>
          </div>

          {/* Bottom Architectural Footer Bar (below bottom 1px hairline — exact bookend mirror of Act I!) */}
          <div className="contact-footer pointer-events-auto absolute inset-x-0 bottom-[22px] flex flex-wrap items-center justify-end gap-4 pl-[76px] pr-[28px] sm:pl-[8.2vw]">
            <div className="flex items-center gap-4 font-mono text-[10px] tracking-[0.15em] text-white/82">
              <span>100%</span>
              <span className="h-3.5 w-px bg-white/28" />
              <button
                type="button"
                onClick={onReplayAct1}
                className="group inline-flex items-center gap-2 uppercase transition-colors hover:text-[#E3B448] cursor-pointer"
              >
                <span>回到开头</span>
                <span className="inline-block transition-transform duration-300 group-hover:-translate-y-0.5">
                  ↑
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      {composerOpen && isInteractive && <LetterDesk draft={draft} update={setDraft}
        reduced={reducedMotion} onClose={()=>setComposerOpen(false)}/>}
    </section>
  );
};
