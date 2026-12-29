// The open project: puts the parts together and keeps what belongs to the page
// itself (panels, dialogs, keys, files dropped anywhere).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X } from 'lucide-react';
import { Button } from '../ui';
import { KitProvider, useEditor, useKit, useMedia } from './ctx';
import { Dialog, IconBtn } from './ui';
import { TOOLS, bindKeys, makeCommands } from './commands';
import { Finder, Shortcuts } from './Finder';
import TopBar from './TopBar';
import Stage from './Stage';
import Transport from './Transport';
import Timeline from './Timeline';
import Inspector, { Project, TABS } from './Inspector';
import PhoneBar from './PhoneBar';
import ExportDialog from './ExportDialog';
import MediaPanel from './panels/MediaPanel';
import { CaptionsPanel, TextPanel } from './panels/TextPanel';
import ElementsPanel from './panels/ElementsPanel';
import SoundPanel from './panels/SoundPanel';
import { FinishesPanel, LooksPanel, TransitionsPanel } from './panels/StylePanel';
import { createKit } from '../../lib/editor/kit';
import { selected } from '../../lib/editor/store';
import { allClips, clipEnd, clipLength, isMain, seconds } from '../../lib/editor/doc';
import { TEXT_STYLES, makeText } from '../../lib/editor/presets';
import { ACCEPT } from '../../lib/editor/probe';
import { createProject } from '../../api/editor';
import { notice } from '../../lib/notice';
import { nameOf } from './TimelineClip';
import * as ops from '../../lib/editor/ops';

const PANELS = { media: MediaPanel, text: TextPanel, captions: CaptionsPanel, elements: ElementsPanel, sound: SoundPanel, transitions: TransitionsPanel, looks: LooksPanel, ready: FinishesPanel };

/** The kit lives as long as the page: made once per opened project, also under StrictMode. */
export default function Editor({ project, limits, draft, files }) {
  const [kit, setKit] = useState(null);
  useEffect(() => {
    const k = createKit(project, { limits, draft });
    if (import.meta.env.DEV || localStorage.getItem('sid-edit-test')) window.__editor = k;
    setKit(k);
    if (files?.length) k.actions.addFiles(files, { place: true });
    return () => { k.destroy(); setKit(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project]);
  if (!kit) return null;
  return <KitProvider value={kit}><Shell kit={kit} /></KitProvider>;
}

const pickSide = (s) => ({ tool: s.tool, some: s.selection.length > 0, side: s.side });

// The height of the timeline: pulled with the pointer or with the arrow keys.
const TALL = 'sid-edit-timeline';
function Grip({ root }) {
  const [own, setOwn] = useState(() => { try { return Number(localStorage.getItem(TALL)) || 0; } catch { return 0; } });
  // Until somebody sets it, it grows with the tracks, so the main one stays in view.
  const rows = useEditor((s) => s.doc.tracks.length);
  const max = () => Math.max(220, window.innerHeight - 330);
  const h = own || Math.round(Math.min(Math.max(262, 194 + rows * 34), Math.max(262, window.innerHeight * 0.4)));
  const set = (v) => setOwn(v && Math.round(Math.max(170, Math.min(max(), v))));
  useEffect(() => {
    root.current?.style.setProperty('--tl', `${Math.min(h, max())}px`);
    try { if (own) localStorage.setItem(TALL, String(own)); else localStorage.removeItem(TALL); } catch { /* not remembered */ }
  }, [h, own, root]);
  useEffect(() => () => root.current?.style.removeProperty('--tl'), [root]);    // eslint-disable-line react-hooks/exhaustive-deps
  const from = useRef(null);
  return (
    <div className="ed-tl-grip" role="separator" aria-orientation="horizontal" aria-label="Height of the timeline" aria-valuenow={h} aria-valuemin={170} aria-valuemax={max()} tabIndex={0}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); from.current = { y: e.clientY, h: Math.min(h, max()) }; }}
      onPointerMove={(e) => { if (from.current) set(from.current.h + from.current.y - e.clientY); }}
      onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }}
      onDoubleClick={() => set(0)}
      onKeyDown={(e) => { const by = { ArrowUp: 20, ArrowDown: -20 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); set(h + by); } }} />
  );
}

function Shell({ kit }) {
  const { store, player, actions } = kit;
  const phone = useMedia('(max-width: 759px), (max-height: 520px) and (pointer: coarse)');
  const narrow = useMedia('(max-width: 1199px)');
  const touch = useMedia('(pointer: coarse)');
  const [dialog, setDialog] = useState(null);           // export | keys | find
  const [sheet, setSheet] = useState(null);             // phones: { kind, id }
  const [drop, setDrop] = useState(false);
  const { tool, some, side } = useEditor(pickSide);
  const input = useRef(null);
  const root = useRef(null);
  const inspector = useRef(null);
  const panel = useRef(null);
  const phoneRef = useRef(phone); phoneRef.current = phone;

  // What commands may ask of the page. One object for good; the timeline adds zoom and fit.
  const ui = useMemo(() => {
    const reveal = (host, id) => setTimeout(() => {
      const el = document.getElementById(id);
      if (!el || !host.current?.contains(el)) return;
      if (el.matches('section') && !el.dataset.open) el.querySelector('h3 button')?.click();
      el.scrollIntoView({ block: 'nearest' });
      el.dataset.flash = '1'; setTimeout(() => { delete el.dataset.flash; }, 1100);
    }, 90);
    return {
      zoom() {}, fit() {},
      run: (id) => kit.commands.find((c) => c.id === id)?.run(),
      pickFiles: () => input.current?.click(),
      openExport: () => { player.pause(); setDialog('export'); },
      openFinder: () => setDialog('find'),
      openKeys: () => setDialog('keys'),
      openTool(id, part) {
        store.set({ tool: id, side: 'tool' });
        if (phoneRef.current) setSheet({ kind: 'tool', id });
        if (part) reveal(panel, `ed-${part}`);
      },
      openTab(name, part) {
        if (part === 'words') store.set({ focus: 'words' });
        store.set({ tab: name, side: 'clip' });
        if (phoneRef.current) setSheet({ kind: 'tab', id: name });
        else if (part) reveal(inspector, `at-${part}`);
      },
      openProject() { store.select([]); store.set({ side: 'clip' }); if (phoneRef.current) setSheet({ kind: 'project', id: 'shape' }); },
      focusInspector() { store.set({ side: 'clip' }); requestAnimationFrame(() => inspector.current?.querySelector('[role=tab][aria-selected=true], button, input')?.focus()); },
      addText() {
        actions.addOverlay(makeText({ ...TEXT_STYLES[0].o, text: 'Your text', size: 0.11 }), {}, { label: 'Add a text', name: 'Text' });
        this.openTab('text', 'words');
      },
      crop() { if (store.get().stage === 'crop') store.set({ stage: 'move' }); else { store.set({ stage: 'crop' }); setSheet(null); } },
      pip() {
        const { doc } = store.get();
        const items = selected(store.get()).filter(({ clip, track }) => clip.type === 'media' && track.kind === 'visual');
        const small = { scale: 0.36, x: 0.28, y: 0.26 };
        store.edit('Picture in picture', (d) => {
          let out = d;
          for (const { clip, track } of items) if (isMain(doc, track) && track.clips.length > 1) { const at = player.time; out = ops.moveClips(out, [clip.id], { dt: Math.max(0, Math.min(at, clip.start - 0.01)) - clip.start, heldId: clip.id, target: { newTrack: 'visual' } }); }
          return ops.patchClips(out, items.map(({ clip }) => clip.id), small);
        });
      },
      walk(by) {
        const { doc, selection } = store.get();
        const list = doc.tracks.flatMap((t) => t.clips);
        const i = list.findIndex((c) => c.id === selection[selection.length - 1]);
        const near2 = i < 0 ? list.findIndex((c) => clipEnd(c) > player.time) : i + by;
        const next = list[(Math.max(0, near2) + list.length) % list.length];
        if (!next) return;
        store.select([next.id]);
        if (player.time < next.start || player.time >= clipEnd(next)) player.seek(next.start);
        document.querySelector(`.ed-tl-rows .ed-clip[data-id="${next.id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      },
      escape() { const s = store.get(); if (s.stage !== 'move') store.set({ stage: 'move' }); else if (s.selection.length) store.select([]); else document.activeElement?.blur?.(); },
      fullscreen() {
        const el = root.current.querySelector('.ed-middle');
        if (document.fullscreenElement) document.exitFullscreen();
        else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
        else el.webkitRequestFullscreen?.();
      },
      dropping: setDrop,
    };
  }, [kit, store, player, actions]);
  const commands = useMemo(() => makeCommands(kit, ui), [kit, ui]);
  kit.ui = ui;
  kit.commands = commands;
  useEffect(() => bindKeys(commands, store), [commands, store]);

  // On a narrow screen one column shows either the tools or the clip.
  useEffect(() => { let old = store.get().selection; return store.subscribe(() => { const { selection } = store.get(); if (selection === old) return; const first = selection.length && !old.length; old = selection; if (first) store.set({ side: 'clip' }); }); }, [store]);
  const sheetTab = sheet?.kind === 'tab';
  useEffect(() => { if (sheetTab && !some) setSheet(null); }, [sheetTab, some]);

  // Files can be dropped anywhere.
  useEffect(() => {
    let depth = 0;
    const has = (e) => e.dataTransfer?.types.includes('Files');
    const enter = (e) => { if (has(e)) { depth += 1; setDrop(true); } };
    const leave = (e) => { if (has(e)) { depth -= 1; if (depth <= 0) { depth = 0; setDrop(false); } } };
    const over = (e) => { if (has(e)) e.preventDefault(); };
    const dropped = (e) => { depth = 0; setDrop(false); if (!has(e)) return; if (!e.defaultPrevented) { e.preventDefault(); actions.addFiles(e.dataTransfer.files); } };
    const paste = (e) => { if (e.clipboardData?.files.length) { e.preventDefault(); actions.addFiles(e.clipboardData.files); } };
    const list = [['dragenter', enter], ['dragleave', leave], ['dragover', over], ['drop', dropped], ['paste', paste]];
    list.forEach(([n, f]) => window.addEventListener(n, f));
    return () => list.forEach(([n, f]) => window.removeEventListener(n, f));
  }, [actions]);

  const showClip = narrow && !phone ? side === 'clip' || (side === undefined && some) : false;
  const Panel = PANELS[tool] || MediaPanel;
  const openSheet = useCallback((s) => { setSheet((old) => (old?.id === s.id ? null : s)); if (s.kind === 'tool') store.set({ tool: s.id }); if (s.kind === 'tab') store.set({ tab: s.id }); }, [store]);

  return (
    <div className="ed" ref={root} data-phone={phone || undefined} data-narrow={narrow || undefined} data-sheet={(phone && sheet) ? '' : undefined}>
      <h1 className="sr-only">Video editor</h1>
      <TopBar phone={phone} />
      {!phone && (
        <nav className="ed-rail" aria-label="Tools">
          {TOOLS.map((t) => (
            <Button key={t.id} variant="subtle" className="ed-tab" aria-pressed={!showClip && tool === t.id} onClick={() => ui.openTool(t.id)}><t.icon size={19} strokeWidth={1.75} aria-hidden="true" /><span>{t.label}</span></Button>
          ))}
          {narrow && <Button variant="subtle" className="ed-tab" aria-pressed={showClip} onClick={() => store.set({ side: 'clip' })}><TABS.colour.icon size={19} strokeWidth={1.75} aria-hidden="true" /><span>{some ? 'Clip' : 'Project'}</span></Button>}
        </nav>
      )}
      {!phone && !showClip && <aside className="ed-side show-scrollbar" ref={panel} data-lenis-prevent aria-label={TOOLS.find((t) => t.id === tool)?.label}><h2>{TOOLS.find((t) => t.id === tool)?.label}</h2><Panel /></aside>}
      <main className="ed-middle">
        <Stage phone={phone} />
        <Transport phone={phone} />
      </main>
      {!phone && (!narrow || showClip) && <aside className="ed-side ed-inspector show-scrollbar" ref={inspector} data-lenis-prevent aria-label={some ? 'Settings of the clip' : 'Settings of the project'}>{!some && <h2>Project</h2>}<Inspector /></aside>}
      <Timeline phone={phone} touch={touch} />
      {!phone && <Grip root={root} />}
      {phone && sheet && (
        <section className="ed-sheet" aria-label="Settings">
          <header><h2>{sheet.kind === 'tool' ? TOOLS.find((t) => t.id === sheet.id).label : sheet.kind === 'tab' ? TABS[sheet.id].label : 'Shape and background'}</h2><IconBtn label="Close" icon={X} tip={false} onClick={() => setSheet(null)} /></header>
          <div ref={sheet.kind === 'tab' ? inspector : panel} data-lenis-prevent className="show-scrollbar">{sheet.kind === 'tool' ? <Panel /> : sheet.kind === 'tab' ? <Inspector only={sheet.id} phone /> : <Project />}</div>
        </section>
      )}
      {phone && <PhoneBar sheet={sheet} open={openSheet} />}
      <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) actions.addFiles(f); }} />
      {drop && <div className="ed-drop" aria-hidden="true"><Upload size={28} strokeWidth={1.5} /><p>Drop to add to the project</p></div>}
      <Spoken />
      <ExportDialog open={dialog === 'export'} onClose={() => setDialog(null)} />
      <Finder open={dialog === 'find'} onClose={() => setDialog(null)} />
      <Shortcuts open={dialog === 'keys'} onClose={() => setDialog(null)} />
      <Conflict />
      <Finished open={() => setDialog('export')} quiet={dialog === 'export'} />
    </div>
  );
}

// ── Said to screen readers when the selection changes ──────────

const spokenPick = (s) => { const items = selected(s); return items.length === 1 ? `${nameOf(items[0].clip, s.media[items[0].clip.mediaId])}, starts at ${seconds(items[0].clip.start)}, ${seconds(clipLength(items[0].clip))} long` : items.length ? `${items.length} clips selected` : ''; };
const Spoken = () => <p className="sr-only" role="status">{useEditor(spokenPick)}</p>;

// ── Two tabs changed the same project ──────────────────────────

const conflictPick = (s) => s.conflict || null;
function Conflict() {
  const kit = useKit();
  const { store, saver } = kit;
  const conflict = useEditor(conflictPick);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const run = (fn) => async () => { setBusy(true); try { await fn(); } catch (err) { notice.error(err.message); } finally { setBusy(false); } };
  const theirs = conflict && !conflict.missing;
  const copy = run(async () => {
    const { doc, title } = store.get();
    const p = await createProject(`${title} (copy)`.slice(0, 120), doc);
    if (theirs) { kit.takeOver(conflict); saver.resolved(); } else saver.resolved();
    navigate(`/ai/video/edit/p/${p.id}`);
  });
  return (
    <Dialog open={!!conflict} must onClose={() => {}} title={theirs ? 'This project was changed somewhere else' : 'This project no longer exists'} footer={theirs ? (
      <>
        <Button loading={busy} onClick={copy}>Keep mine as a copy</Button>
        <Button loading={busy} onClick={() => { kit.takeOver(conflict); saver.resolved(); }}>Use the other version</Button>
        <Button variant="primary" loading={busy} onClick={run(async () => { store.set({ conflict: null }); await saver.overwrite(conflict.rev); })}>Keep mine</Button>
      </>
    ) : <Button variant="primary" loading={busy} onClick={copy}>Save as a new project</Button>}>
      <p className="ed-prose">{theirs ? `Another tab or window saved it, with ${allClips(conflict.doc).length} clips. Yours has ${allClips(store.get().doc).length}. Which version should stay?` : 'It was deleted in another tab. What you see here can still be saved as a new project.'}</p>
    </Dialog>
  );
}

// ── An export finished while you were editing ──────────────────

const freshPick = (s) => s.renders.find((r) => r.id === s.fresh && r.status === 'done') || null;
function Finished({ open, quiet }) {
  const { store } = useKit();
  const fresh = useEditor(freshPick);
  if (!fresh || quiet) return null;
  return (
    <div className="ed-finished" role="status">
      {fresh.posterUrl && <img src={fresh.posterUrl} alt="" />}
      <div><b>Your video is ready</b><Button size="small" variant="primary" onClick={open}>Show it</Button></div>
      <IconBtn label="Close" icon={X} size={15} tip={false} onClick={() => store.set({ fresh: null })} />
    </div>
  );
}
