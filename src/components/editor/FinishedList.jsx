// Every export of this browser's projects, over all of them.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard } from 'lucide-react';
import { Button } from '../ui';
import { RenderRow } from './ExportDialog';
import VideoLightbox from '../aiVideo/VideoLightbox';
import { deleteRender, listRenders, stopRender } from '../../api/editor';
import '../../styles/editor.css';

const live = (r) => r.status === 'queued' || r.status === 'running';

export default function FinishedList() {
  const [renders, setRenders] = useState(null);
  const [error, setError] = useState(null);
  const [viewing, setViewing] = useState(null);
  const timer = useRef(null);
  const load = useCallback(async () => {
    clearTimeout(timer.current);
    try {
      const list = await listRenders();
      setRenders(list); setError(null);
      if (list.some(live)) timer.current = setTimeout(load, document.hidden ? 6000 : 1500);
    } catch (err) { setError(err.message); }
  }, []);
  useEffect(() => { load(); return () => clearTimeout(timer.current); }, [load]);
  if (error) return <div className="rounded-2xl border border-line bg-surface-1/70 p-6 text-center" role="alert"><p className="mb-4 text-sm text-ink-2">{error}</p><Button size="large" onClick={load}>Try again</Button></div>;
  if (!renders) return <div className="h-24 rounded-2xl bg-surface-1/60 motion-safe:animate-pulse" aria-label="Loading" />;
  if (!renders.length) {
    return (
      <div className="ed-none"><Clapperboard size={24} strokeWidth={1.5} aria-hidden="true" /><p>Export a project and the finished video waits here for you to download.</p><Link to="/ai/video/edit" className="text-accent font-medium">To your projects</Link></div>
    );
  }
  return (
    <>
      <ul className="ed-finished-list">
        {renders.map((r) => (
          <RenderRow key={r.id} render={r} title={r.projectTitle || 'Video'} onView={r.status === 'done' && r.format !== 'mp3' ? () => setViewing({ url: r.url, title: r.projectTitle, image: r.format === 'gif' }) : undefined}
            onStop={async (x) => { await stopRender(x.id); load(); }} onRemove={async (x) => { await deleteRender(x.id); setRenders((l) => l.filter((y) => y.id !== x.id)); }} />
        ))}
      </ul>
      <VideoLightbox video={viewing && !viewing.image ? viewing : null} onClose={() => setViewing(null)} />
    </>
  );
}
