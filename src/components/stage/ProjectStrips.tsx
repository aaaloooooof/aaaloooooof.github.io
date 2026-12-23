import type { PortfolioProject } from '../../data/resumeScript';
import { paintings } from './window/paintings.js';
import { useGallery } from './window/useGallery.js';
import './window/strips.css';

interface GalleryProps {
  progress: number;
  reducedMotion: boolean;
  inspected: PortfolioProject | null;
  onInspectWork: (work: PortfolioProject, origin: DOMRect) => void;
}

export function ProjectStrips(props: GalleryProps) {
  const mount = useGallery(props);
  return (
    <section ref={mount} className="strip-gallery" aria-label="项目画廊" style={{visibility:'hidden'}}>
      {paintings.map(({id, title, result}, i) => (
        <button key={id} type="button" className="strip-name" data-strip={i}
          aria-label={title.join(' ') + '，' + result}>
          <span>
            <b>{title.map(word => <i key={word}>{word} </i>)}</b>
            <small>{result.replace(/。$/, '').split(/ ?(\d+) ?/).map((part,j) =>
              j % 2 ? <em key={j}>{part}</em> : part)}</small>
          </span>
        </button>
      ))}
      {paintings.map(({id, title, group, status, result, role}, i) => (
        <div className="strip-copy" key={id}>
          <p className="strip-kind"><span>{group}</span>{status && <span>{status}</span>}</p>
          <h2>{title.map(word => <span key={word}>{word}</span>)}</h2>
          <blockquote>{result.split(/(?<=，)/).map(word => <span key={word}>{word}</span>)}</blockquote>
          <p className="strip-role">{role}</p>
          <p><button type="button" className="strip-open" data-strip={i}>看案例 <span aria-hidden>→</span></button></p>
        </div>
      ))}
      <h2 className="strip-hint">项目选集</h2>
    </section>
  );
}
