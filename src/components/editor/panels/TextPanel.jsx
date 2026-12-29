// Texts, ready-made titles and captions.
import { useRef, useState } from 'react';
import { ClipboardList, Download, FileUp, Plus, Trash2, Type } from 'lucide-react';
import { Button } from '../../ui';
import { Dialog, IconBtn } from '../ui';
import { useEditor, useKit } from '../ctx';
import { Sample, TitleSample } from '../Sample';
import { CAPTION_STYLES, TEXT_STYLES, TITLES, applyCaption, makeText } from '../../../lib/editor/presets';
import { allClips, clipEnd, clipLength, clock, near } from '../../../lib/editor/doc';
import { spreadText } from '../../../lib/editor/srt';
import * as ops from '../../../lib/editor/ops';

const styleSamples = TEXT_STYLES.map((s) => ({ ...s, overlays: [makeText({ ...s.o, text: s.label, size: 0.12, wrap: 3 })] }));
const shapePick = (s) => s.doc.height > s.doc.width;

export function TextPanel() {
  const { actions, ui } = useKit();
  const tall = useEditor(shapePick);
  const add = (style, words = 'Your text') => {
    actions.addOverlay(makeText({ ...style.o, text: words, size: tall ? 0.13 : 0.11 }), { anim: null }, { label: 'Add a text', name: 'Text' });
    ui.openTab('text', 'words');
  };
  return (
    <>
      <Button variant="primary" block className="ed-add" icon={<Type size={17} aria-hidden="true" />} onClick={() => add(TEXT_STYLES[0])}>Add a text</Button>
      <h3 className="ed-panel-sub">Styles</h3>
      <div className="ed-tiles" data-size="text">
        {styleSamples.map((s) => <button key={s.id} type="button" className="ed-tile" data-dark onClick={() => add(s)} aria-label={`Add a text, ${s.label}`}><Sample overlays={s.overlays} height={26} /></button>)}
      </div>
      <h3 className="ed-panel-sub" id="ed-titles">Titles</h3>
      <div className="ed-tiles" data-size="wide">
        {TITLES.map((t) => <button key={t.id} type="button" className="ed-tile" data-dark onClick={() => { actions.addGroup(t.build(tall), `Add ${t.label.toLowerCase()}`); }}><TitleSample build={t.build} tall={tall} /><span>{t.label}</span></button>)}
      </div>
    </>
  );
}

const captionPick = (s) => ({ doc: s.doc, selection: s.selection });
const captionSamples = CAPTION_STYLES.map((s) => ({ ...s, overlays: [applyCaption(makeText({ text: s.label, size: 0.12, wrap: 3 }), { ...s, o: { ...s.o, typing: undefined } })] }));

export function CaptionsPanel() {
  const { actions, store, player } = useKit();
  const { doc, selection } = useEditor(captionPick);
  const file = useRef(null);
  const [paste, setPaste] = useState(null);
  const lines = allClips(doc).filter((c) => c.overlay?.kind === 'caption').sort((a, b) => a.start - b.start);
  const current = lines[0]?.overlay.captionStyle;
  const addLine = () => {
    const at = player.time;
    const next = lines.find((l) => l.start > at + 0.05);
    const under = lines.find((l) => l.start <= at && clipEnd(l) > at + 0.02);
    const from = under ? clipEnd(under) : at;
    actions.addCaptions([{ from, to: from + Math.max(0.4, Math.min(2.5, (next?.start ?? Infinity) - from)), text: 'New line' }], 'Add a caption');
    const id = store.get().selection[0];
    requestAnimationFrame(() => { const el = document.querySelector(`[data-caption="${id}"] textarea`); el?.focus(); el?.select(); });
  };
  const save = () => {
    const url = URL.createObjectURL(new Blob([actions.exportSrt()], { type: 'application/x-subrip' }));
    const a = document.createElement('a'); a.href = url; a.download = `${store.get().title || 'subtitles'}.srt`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const dress = (style) => store.edit('Caption style', (d) => ops.patchClips(d, lines.map((l) => l.id), (c) => ({ overlay: applyCaption(c.overlay, style) })));
  return (
    <>
      <Button variant="primary" block className="ed-add" icon={<Plus size={17} aria-hidden="true" />} onClick={addLine}>Add a line here</Button>
      <div className="ed-pair">
        <Button icon={<FileUp size={15} aria-hidden="true" />} onClick={() => file.current.click()}>Import</Button>
        <Button icon={<ClipboardList size={15} aria-hidden="true" />} onClick={() => setPaste('')}>Paste text</Button>
      </div>
      <input ref={file} type="file" accept=".srt,.vtt,text/vtt,application/x-subrip" hidden onChange={async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) actions.importSrt(await f.text()); }} />
      {lines.length === 0 && <p className="ed-note">Type what is said, line by line. Or bring a subtitle file (.srt or .vtt), or paste the whole text and have it spread over the video.</p>}
      {lines.length > 0 && (
        <>
          <h3 className="ed-panel-sub">Style</h3>
          <div className="ed-tiles" data-size="text">
            {captionSamples.map((s) => <button key={s.id} type="button" className="ed-tile" data-dark data-on={current === s.id || undefined} aria-pressed={current === s.id} onClick={() => dress(s)} aria-label={s.label}><Sample overlays={s.overlays} height={26} /></button>)}
          </div>
          <h3 className="ed-panel-sub">{lines.length} {lines.length === 1 ? 'line' : 'lines'}<Button size="small" variant="subtle" icon={<Download size={14} aria-hidden="true" />} onClick={save}>Save as .srt</Button></h3>
          <ol className="ed-captions">
            {lines.map((l) => (
              <li key={l.id} data-caption={l.id} data-on={selection.includes(l.id) || undefined}>
                <button type="button" onClick={() => { store.select([l.id]); player.seek(l.start + Math.min(0.1, clipLength(l) / 2)); }} aria-label={`Go to ${clock(l.start)}`}>{clock(l.start)}<small>{clipLength(l).toFixed(1)} s</small></button>
                <textarea
                  rows={Math.min(3, l.overlay.text.split('\n').length + (l.overlay.text.length > 34 ? 1 : 0))} value={l.overlay.text} aria-label={`Caption at ${clock(l.start)}`}
                  onFocus={() => { store.select([l.id]); if (!(player.time >= l.start && player.time < clipEnd(l)) || near(player.time, l.start, 0.01)) player.seek(l.start + Math.min(0.1, clipLength(l) / 2)); }}
                  onChange={(e) => actions.patchOverlay({ text: e.target.value }, { targets: [l.id], label: 'Caption', merge: `caption-${l.id}` })}
                  onKeyDown={(e) => { if (e.key === 'Escape') e.currentTarget.blur(); }}
                />
                <IconBtn label="Delete this line" icon={Trash2} size={14} onClick={() => store.edit('Delete a caption', (d) => ops.removeClips(d, [l.id]))} />
              </li>
            ))}
          </ol>
        </>
      )}
      <Dialog open={paste !== null} onClose={() => setPaste(null)} title="Paste text" footer={(
        <>
          <Button onClick={() => setPaste(null)}>Cancel</Button>
          <Button variant="primary" disabled={!paste?.trim()} onClick={() => {
            const from = player.time < player.length - 1 ? player.time : 0;
            const made = spreadText(paste, from, Math.max(2, (player.length || 20) - from));
            actions.addCaptions(made.slice(0, 400)); setPaste(null);
          }}>Add captions</Button>
        </>
      )}>
        <label className="ed-field"><span>The text is cut into short lines and spread from the playhead to the end. Move the lines afterwards to fit the speech.</span>
          <textarea rows={8} value={paste || ''} onChange={(e) => setPaste(e.target.value)} data-first />
        </label>
      </Dialog>
    </>
  );
}
