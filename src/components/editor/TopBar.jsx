// Name of the project, what the saving is doing, undo and redo, export.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Check, ChevronLeft, CloudOff, Download, FilePlus2, Frame, Keyboard, LoaderCircle, MoreHorizontal, PencilLine, Redo2, Repeat, Search, Undo2 } from 'lucide-react';
import { Button } from '../ui';
import { IconBtn, Keys, MenuBtn } from './ui';
import { useEditor, useKit } from './ctx';
import { shapeOf } from '../../lib/editor/doc';

const SAVE = {
  saved: { icon: Check, text: 'Saved' },
  dirty: { icon: PencilLine, text: 'Saving soon' },
  saving: { icon: LoaderCircle, text: 'Saving', spin: true },
  offline: { icon: CloudOff, text: 'Offline, your changes are safe' },
  error: { icon: AlertTriangle, text: "Couldn't save" },
  conflict: { icon: AlertTriangle, text: 'Changed in another tab' },
};

function SaveState() {
  const save = useEditor((s) => s.save);
  const { saver } = useKit();
  const { icon: Icon, text, spin } = SAVE[save.state] || SAVE.saved;
  const bad = save.state === 'error' || save.state === 'offline';
  return (
    <span className="ed-save" data-state={save.state} title={save.message || undefined}>
      <Icon size={14} strokeWidth={2} aria-hidden="true" className={spin ? 'ed-spin' : ''} />
      <span role="status">{text}</span>
      {bad && <Button size="small" variant="subtle" onClick={() => saver.flush().catch(() => {})}>Try now</Button>}
    </span>
  );
}

function Title() {
  const title = useEditor((s) => s.title);
  const { actions } = useKit();
  const [draft, setDraft] = useState(null);
  const ref = useRef(null);
  useEffect(() => { document.title = `${title} · Splice`; }, [title]);
  return (
    <span className="ed-title" data-value={draft ?? title}>
      <input
        ref={ref} aria-label="Name of the project" value={draft ?? title} maxLength={120} size={1} spellCheck={false}
        onFocus={(e) => { setDraft(title); e.target.select(); }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => { if (draft !== null) actions.rename(draft); setDraft(null); }}
        onKeyDown={(e) => { if (e.key === 'Enter') ref.current.blur(); if (e.key === 'Escape') { setDraft(null); requestAnimationFrame(() => ref.current.blur()); } }}
      />
    </span>
  );
}

const barState = (s) => ({ undo: s.past[s.past.length - 1]?.label, redo: s.future[s.future.length - 1]?.label, running: s.renders.find((r) => r.status === 'running' || r.status === 'queued'), prepare: !!s.prepare, ready: s.fresh, wide: s.doc.width, high: s.doc.height, filled: s.doc.tracks.some((t) => t.clips.length) });

export default function TopBar({ phone }) {
  const { store, ui } = useKit();
  const { undo, redo, running, prepare, ready, wide, high, filled } = useEditor(barState);
  const shape = shapeOf({ width: wide, height: high });
  const busy = running || prepare;
  const share = running?.status === 'running' ? running.progress || 0 : 0;
  return (
    <header className="ed-top">
      <Link to="/ai/video/edit" className="ed-back" aria-label="All projects"><ChevronLeft size={20} aria-hidden="true" /></Link>
      <Title />
      <SaveState />
      <span className="ed-top-gap" />
      <IconBtn label={undo ? `Undo: ${undo}` : 'Undo'} icon={Undo2} keys="Mod+Z" disabled={!undo} onClick={store.undo} />
      <IconBtn label={redo ? `Redo: ${redo}` : 'Redo'} icon={Redo2} keys="Mod+Shift+Z" disabled={!redo} onClick={store.redo} />
      {!phone && (
        <>
          <Button variant="subtle" className="ed-find" icon={<Search size={16} aria-hidden="true" />} onClick={ui.openFinder} aria-keyshortcuts="/">Find a tool <Keys of="/" /></Button>
          <Button variant="subtle" className="ed-shape-btn" icon={<Frame size={16} aria-hidden="true" />} onClick={ui.openProject} aria-label={`Shape of the video: ${shape ? shape.id : `${wide} by ${high}`}`}>{shape ? shape.id : `${wide} × ${high}`}</Button>
          <IconBtn label="Keyboard shortcuts" icon={Keyboard} keys="?" onClick={ui.openKeys} />
        </>
      )}
      {phone && (
        <MenuBtn label="More" icon={MoreHorizontal} items={() => [
          { label: 'Find a tool', icon: Search, run: ui.openFinder },
          { label: 'Shape and background', icon: Frame, run: ui.openProject },
          { label: 'Add files', icon: FilePlus2, run: ui.pickFiles },
          { label: store.get().loop ? 'Stop playing in a loop' : 'Play in a loop', icon: Repeat, run: () => ui.run('loop') },
          { label: 'Keyboard shortcuts', icon: Keyboard, run: ui.openKeys },
        ]} />
      )}
      <Button variant="primary" className="ed-export" disabled={!filled} data-busy={busy ? '' : undefined} data-ready={ready ? '' : undefined} style={{ '--p': share }} onClick={ui.openExport}
        icon={busy ? <LoaderCircle size={16} className="ed-spin" aria-hidden="true" /> : ready ? <Check size={16} aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}>
        <span>{running?.status === 'running' ? `${Math.round(share * 100)}%` : busy ? 'Exporting' : ready ? 'Ready' : 'Export'}</span>
      </Button>
    </header>
  );
}
