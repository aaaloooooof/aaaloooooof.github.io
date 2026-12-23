import type { PortfolioProject } from '../../data/resumeScript';

export function hasWorkDemo(work: PortfolioProject) {
  return Boolean(work.embedDemo && work.liveUrl && !work.demoUnavailable);
}

export function WorkDemo({ work }: { work: PortfolioProject }) {
  if (!work.liveUrl) return null;

  return (
    <div className={work.demoPortrait ? 'work-demo-live work-demo-portrait' : 'work-demo-live'}>
      <div className="work-demo-toolbar">
        <span>产品演示</span>
        <a href={work.liveUrl} target="_blank" rel="noreferrer">在新标签页打开 ↗</a>
      </div>
      <iframe
        className="work-demo-frame"
        title={`${work.title} 产品演示`}
        src={work.liveUrl}
        sandbox="allow-scripts allow-same-origin allow-forms"
      />
    </div>
  );
}
