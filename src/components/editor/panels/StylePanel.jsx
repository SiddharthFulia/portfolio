// Transitions between clips, looks for clips, and finishes for everything.
import { useEffect, useState } from 'react';
import { Button } from '../../ui';
import { Range } from '../ui';
import { useEditor, useKit, useTime } from '../ctx';
import { LookSample, TransitionSample } from '../Sample';
import { LOOKS, TRANSITIONS } from '../../../lib/editor/spec';
import { clipEnd, clipLength, clock, covers, mainTrack, near } from '../../../lib/editor/doc';
import { selected } from '../../../lib/editor/store';
import { FINISHES } from '../../../lib/editor/presets';
import { onStrips } from '../../../lib/editor/strips';
import * as ops from '../../../lib/editor/ops';

const pickDoc = (s) => ({ doc: s.doc, selection: s.selection, media: s.media });
const TYPES = [['none', { label: 'None' }], ...Object.entries(TRANSITIONS).filter(([id]) => id !== 'none')];

/** Every place where two clips touch. */
const cutsOf = (doc) => doc.tracks.filter((t) => t.kind === 'visual' && !t.locked).flatMap((t) => t.clips.map((c, i) => ({ clip: c, before: t.clips[i - 1], track: t })).filter(({ clip, before }) => before && near(clipEnd(before), clip.start, 0.6 / doc.fps)));

export function TransitionsPanel() {
  const { actions, player, store } = useKit();
  const { doc, selection } = useEditor(pickDoc);
  const time = useTime();
  const [over, setOver] = useState(null);
  const cuts = cutsOf(doc);
  const near2 = cuts.length ? cuts.reduce((a, b) => (Math.abs(b.clip.start - time) < Math.abs(a.clip.start - time) ? b : a)) : null;
  const cut = cuts.find((c) => selection.includes(c.clip.id)) || cuts.find((c) => selection.includes(c.before.id)) || near2;
  const now = cut?.clip.transition || { type: 'none', duration: 0 };
  const most = cut ? Math.min(3, clipLength(cut.clip), clipLength(cut.before)) : 3;
  const apply = (type) => {
    if (!cut) return;
    actions.transition(cut.clip.id, type, now.type === 'none' ? 0.6 : now.duration);
    const c = store.get().doc.tracks.flatMap((t) => t.clips).find((x) => x.id === cut.clip.id);
    if (!player.playing) player.seek(c.start + c.transition.duration * 0.45);
  };
  return (
    <>
      {cut ? <p className="ed-target">At the cut at <b>{clock(cut.clip.start)}</b></p> : <p className="ed-note">Put two clips next to each other, then choose what happens between them.</p>}
      {cut && now.type !== 'none' && (
        <>
          <Range label="Length" value={now.duration} min={0.1} max={Math.max(0.2, most)} step={0.05} reset={0.6} unit=" s" onChange={(v) => actions.transition(cut.clip.id, now.type, v)} />
          {cuts.length > 1 && <Button block variant="tonal" onClick={() => actions.transitionEverywhere(now.type, now.duration)}>Use on every cut</Button>}
        </>
      )}
      <div className="ed-tiles" data-size="half" role="group" aria-label="Transitions">
        {TYPES.map(([id, t]) => (
          <button key={id} type="button" className="ed-tile" disabled={!cut} data-on={now.type === id || undefined} aria-pressed={now.type === id} onClick={() => apply(id)}
            onPointerEnter={() => setOver(id)} onPointerLeave={() => setOver(null)} onFocus={() => setOver(id)} onBlur={() => setOver(null)}>
            <TransitionSample type={id} active={over === id} /><span>{t.label}</span>
          </button>
        ))}
      </div>
    </>
  );
}

export function LooksPanel() {
  const { actions, player, edit } = useKit();
  const state = useEditor(pickDoc);
  const { doc, media } = state;
  const [version, setVersion] = useState(0);
  useEffect(() => onStrips(() => setVersion((v) => v + 1)), []);
  useTime();
  const chosen = selected(state).filter(({ clip, track }) => clip.type === 'media' && track.kind === 'visual').map(({ clip }) => clip);
  const under = mainTrack(doc)?.clips.find((c) => c.type === 'media' && covers(c, player.time));
  const targets = chosen.length ? chosen : under ? [under] : [];
  const one = targets[0];
  const all = doc.tracks.filter((t) => t.kind === 'visual').flatMap((t) => t.clips).filter((c) => c.type === 'media');
  const ids = targets.map((c) => c.id);
  return (
    <>
      {one ? <p className="ed-target">{chosen.length > 1 ? `On ${chosen.length} clips` : chosen.length ? 'On the selected clip' : 'On the clip under the playhead'}</p> : <p className="ed-note">Add a video or photo first.</p>}
      {one && one.look !== 'none' && (
        <>
          <Range label="Strength" value={one.lookAmount} min={0} max={1} reset={1} scale={100} unit="%" onChange={(v) => actions.patch('Look', { lookAmount: v }, { ids, merge: 'look-amount' })} />
          {all.length > 1 && <Button block variant="tonal" onClick={() => edit('Look on every clip', (d) => ops.patchClips(d, all.map((c) => c.id), { look: one.look, lookAmount: one.lookAmount }))}>Use on every clip</Button>}
        </>
      )}
      <div className="ed-tiles" data-size="half" role="group" aria-label="Looks">
        {Object.entries(LOOKS).map(([id, l]) => (
          <button key={id} type="button" className="ed-tile" disabled={!one} data-on={one?.look === id || undefined} aria-pressed={one?.look === id} onClick={() => actions.patch('Look', { look: id }, { ids })}>
            <LookSample look={id} media={one && media[one.mediaId]} version={version} /><span>{l.label}</span>
          </button>
        ))}
      </div>
      {one && <p className="ed-note">Fine-tune brightness, contrast and colour under Colour in the settings of the clip.</p>}
    </>
  );
}

export function FinishesPanel() {
  const { edit } = useKit();
  const { doc } = useEditor(pickDoc);
  const ready = mainTrack(doc)?.clips.some((c) => c.type === 'media');
  return (
    <>
      <p className="ed-note">One click gives all your clips a style: colours, movement and transitions. Undo takes it back, and everything stays editable.</p>
      <div className="ed-finishes">
        {FINISHES.map((f) => (
          <button key={f.id} type="button" className="ed-finish" data-id={f.id} disabled={!ready} onClick={() => edit(`Finish: ${f.label}`, (d) => f.run(d))}>
            <b>{f.label}</b><small>{f.hint}</small>
          </button>
        ))}
      </div>
    </>
  );
}
