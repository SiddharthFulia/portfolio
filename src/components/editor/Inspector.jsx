// Settings of what is selected; of the project when nothing is.
import { useEffect, useRef } from 'react';
import {
  AlignCenter, AlignLeft, AlignRight, CaseUpper, ChevronLeft, ChevronRight, Crop, FlipHorizontal2, FlipVertical2, Gauge, Image, Italic, Maximize2, Move, Pipette, RotateCw, Snowflake, SlidersHorizontal, Sparkles, Trash2, Type, Unlink, Volume2,
} from 'lucide-react';
import { Button } from '../ui';
import { Choice, Color, IconBtn, Pick, Range, Section, Toggle } from './ui';
import { useEditor, useKit, useTime } from './ctx';
import { NO_COLOR, SHAPES, allClips, clipLength, isWords, near, round, seconds, shapeOf } from '../../lib/editor/doc';
import { selected } from '../../lib/editor/store';
import { ANIMS, LOOPS, ANIM_SEC } from '../../lib/editor/bake';
import { FONTS, fontOf, weightOf } from '../../lib/editor/fonts';
import { SHAPES_DRAWN } from '../../lib/editor/draw';
import { STICKERS } from '../../lib/editor/stickers';
import { TEXT_STYLES, styled } from '../../lib/editor/presets';
import { KEYED } from '../../lib/editor/kit';

export const TABS = {
  text: { label: 'Text', icon: Type },
  drawing: { label: 'Shape', icon: Type },
  picture: { label: 'Picture', icon: Move },
  colour: { label: 'Colour', icon: SlidersHorizontal },
  effects: { label: 'Effects', icon: Image },
  motion: { label: 'Motion', icon: Sparkles },
  sound: { label: 'Sound', icon: Volume2 },
};
/** The tabs that make sense for a selection. */
export function tabsFor(items, media) {
  if (!items.length) return [];
  const has = (fn) => items.some(fn);
  const out = [];
  if (items.every(({ clip }) => isWords(clip))) out.push('text');
  if (items.every(({ clip }) => clip.overlay?.kind === 'shape' || clip.overlay?.kind === 'sticker')) out.push('drawing');
  const visual = has(({ track }) => track.kind === 'visual');
  const file = has(({ clip, track }) => clip.type === 'media' && track.kind === 'visual');
  if (visual) out.push('picture');
  if (file) out.push('colour', 'effects');
  if (visual) out.push('motion');
  if (has(({ clip }) => clip.type === 'media' && media[clip.mediaId]?.kind !== 'image')) { if (!visual) out.push('speed'); out.push('sound'); }
  return out;
}
TABS.speed = { label: 'Speed', icon: Gauge };

const pick = (s) => ({ doc: s.doc, selection: s.selection, media: s.media, tab: s.tab });

export default function Inspector({ only, phone }) {
  const { store } = useKit();
  const state = useEditor(pick);
  const items = selected(state);
  const tabs = tabsFor(items, state.media);
  const tab = only || (tabs.includes(state.tab) ? state.tab : tabs[0]);
  const box = useRef(null);
  if (!items.length) return <Project />;
  const { clip } = items[0];
  const Body = { text: Words, drawing: Drawing, picture: Picture, colour: Colour, effects: Effects, motion: Motion, speed: Speed, sound: Sound }[tab];
  const ctx = { clip, items, media: state.media[clip.mediaId], doc: state.doc };
  return (
    <>
      {!phone && (
        <div className="ed-tabs" role="tablist" aria-label="Settings of the clip" ref={box}
          onKeyDown={(e) => {
            const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!by) return;
            e.preventDefault(); e.stopPropagation();
            const next = tabs[(tabs.indexOf(tab) + by + tabs.length) % tabs.length];
            store.set({ tab: next });
            requestAnimationFrame(() => box.current?.querySelector('[aria-selected=true]')?.focus());
          }}>
          {tabs.map((t) => { const { label, icon: Icon } = TABS[t]; return (
            <Button key={t} role="tab" variant="subtle" aria-selected={t === tab} aria-controls="ed-tabpanel" tabIndex={t === tab ? 0 : -1} onClick={() => store.set({ tab: t })}><Icon size={16} strokeWidth={1.75} aria-hidden="true" /><span>{label}</span></Button>
          ); })}
        </div>
      )}
      {items.length > 1 && <p className="ed-target">{items.length} clips selected. Changes go to all of them.</p>}
      <div id="ed-tabpanel" role={phone ? undefined : 'tabpanel'} aria-label={TABS[tab].label} className="ed-tabpanel">
        <Body key={`${tab}-${clip.id}`} {...ctx} />
      </div>
    </>
  );
}

// ── Values that can move ───────────────────────────────────────

function Moving({ clip, prop, props = [prop], label, ...range }) {
  const { actions } = useKit();
  const t = useTime();
  const at = Math.min(Math.max(0, t - clip.start), clipLength(clip));
  const value = actions.valueOf(clip, prop, at);
  const keys = clip.userKeys?.[prop];
  return (
    <Range label={label} value={value} {...range} onChange={(v) => actions.setValue(prop, v, { label })}
      keyed={{ on: !!keys?.length, here: !!keys?.some((k) => near(k.t, at, 0.017)), toggle: () => actions.toggleKey(clip, props) }} />
  );
}

// ── Picture ────────────────────────────────────────────────────

const BLENDS = [['normal', 'Normal'], ['screen', 'Screen'], ['multiply', 'Multiply'], ['overlay', 'Overlay'], ['lighten', 'Lighten'], ['darken', 'Darken'], ['difference', 'Difference']].map(([value, label]) => ({ value, label }));
const MASKS = [['none', 'None'], ['rounded', 'Rounded'], ['circle', 'Circle'], ['ellipse', 'Ellipse'], ['diamond', 'Diamond'], ['hexagon', 'Hexagon'], ['star', 'Star'], ['heart', 'Heart']].map(([value, label]) => ({ value, label }));

function Picture({ clip }) {
  const { actions, store } = useKit();
  const file = clip.type === 'media';
  return (
    <>
      <Section title="Place" id="at-position" action={<Button size="small" variant="subtle" onClick={() => actions.patch('Reset the place', { x: 0, y: 0, scale: 1, rotation: 0, userKeys: Object.fromEntries(Object.entries(clip.userKeys || {}).filter(([k]) => !['x', 'y', 'scale', 'rotation'].includes(k))) })}>Reset</Button>}>
        {file && <Choice label="Fill the frame" value={clip.fit} options={[{ value: 'contain', label: 'Whole' }, { value: 'cover', label: 'Fill' }]} onChange={(fit) => actions.patch('Fit', { fit })} wide />}
        <Moving clip={clip} prop="scale" label="Size" min={0.05} max={4} step={0.01} reset={1} scale={100} unit="%" />
        <Moving clip={clip} prop="x" label="Sideways" min={-1} max={1} step={0.002} scale={100} />
        <Moving clip={clip} prop="y" label="Up and down" min={-1} max={1} step={0.002} scale={100} />
        <Moving clip={clip} prop="rotation" label="Rotation" min={-180} max={180} step={1} unit="°" />
        <Moving clip={clip} prop="opacity" label="Opacity" min={0} max={1} step={0.01} reset={1} scale={100} unit="%" />
        <div className="ed-tools">
          {file && <Button icon={<Crop size={16} aria-hidden="true" />} onClick={() => store.set({ stage: 'crop' })}>Crop</Button>}
          <IconBtn label="Flip sideways" icon={FlipHorizontal2} on={clip.flipH} onClick={() => actions.patch('Flip', (c) => ({ flipH: !c.flipH }))} />
          <IconBtn label="Flip upside down" icon={FlipVertical2} on={clip.flipV} onClick={() => actions.patch('Flip', (c) => ({ flipV: !c.flipV }))} />
          <IconBtn label="Turn by 90 degrees" icon={RotateCw} onClick={() => actions.setValue('rotation', ((actions.valueOf(clip, 'rotation') + 90 + 180) % 360) - 180, { label: 'Turn', merge: null })} />
        </div>
      </Section>
      <Section title="Blend with what is below" id="at-blend">
        <Pick label="Blend mode" value={clip.blend} options={BLENDS} onChange={(blend) => actions.patch('Blend mode', { blend })} />
      </Section>
      <Section title="Mask" id="at-mask" open={clip.mask.type !== 'none'}>
        <Pick label="Shape" value={clip.mask.type} options={MASKS} onChange={(type) => actions.patch('Mask', (c) => ({ mask: { ...c.mask, type } }))} />
        {clip.mask.type === 'rounded' && <Range label="Corners" value={clip.mask.radius} min={0} max={1} reset={0.2} scale={100} unit="%" onChange={(radius) => actions.patch('Mask', (c) => ({ mask: { ...c.mask, radius } }), { merge: 'mask' })} />}
        {clip.mask.type !== 'none' && <Range label="Soft edge" value={clip.mask.feather} min={0} max={1} scale={100} unit="%" onChange={(feather) => actions.patch('Mask', (c) => ({ mask: { ...c.mask, feather } }), { merge: 'mask' })} />}
      </Section>
      <Section title="Fades" id="at-fades" open={clip.fadeIn > 0 || clip.fadeOut > 0}><Fades clip={clip} /></Section>
    </>
  );
}

function Fades({ clip }) {
  const { actions } = useKit();
  const len = clipLength(clip);
  return (
    <>
      <Range label="Fade in" value={clip.fadeIn} min={0} max={round(Math.min(10, len - clip.fadeOut), 2) || 0.1} step={0.05} unit=" s" onChange={(fadeIn) => actions.patch('Fade in', { fadeIn }, { merge: 'fadeIn' })} />
      <Range label="Fade out" value={clip.fadeOut} min={0} max={round(Math.min(10, len - clip.fadeIn), 2) || 0.1} step={0.05} unit=" s" onChange={(fadeOut) => actions.patch('Fade out', { fadeOut }, { merge: 'fadeOut' })} />
    </>
  );
}

// ── Colour ─────────────────────────────────────────────────────

const useColour = () => { const { actions } = useKit(); return (key, label) => (v) => actions.patch(label, (c) => ({ color: { ...c.color, [key]: v } }), { merge: `color-${key}` }); };
const BASIC = [['brightness', 'Brightness'], ['contrast', 'Contrast'], ['saturation', 'Saturation'], ['temperature', 'Warmth'], ['tint', 'Tint'], ['hue', 'Hue'], ['gamma', 'Midtones']];

function Colour({ clip, media }) {
  const { actions, store, ui } = useKit();
  const set = useColour();
  const { chroma } = clip;
  const patch = (p, merge) => actions.patch('Green screen', (c) => ({ chroma: { ...c.chroma, ...p } }), { merge });
  return (
    <>
      <Section title="Adjust" id="at-colour" action={<Button size="small" variant="subtle" onClick={() => actions.patch('Reset colours', (c) => ({ color: { ...c.color, ...Object.fromEntries(BASIC.map(([k]) => [k, NO_COLOR[k]])) } }))}>Reset</Button>}>
        {BASIC.map(([key, label]) => <Range key={key} label={label} value={clip.color[key]} min={-1} max={1} scale={100} onChange={set(key, label)} />)}
        <Button block variant="subtle" onClick={() => ui.openTool('looks')}>Ready-made looks</Button>
      </Section>
      <Section title="Green screen" id="at-chroma">
        <Toggle label="Remove a colour" hint="For clips filmed in front of a plain colour" checked={chroma.on} onChange={(on) => { patch({ on }); if (on && media?.kind) store.set({ stage: 'pick' }); }} />
        {chroma.on && (
          <>
            <Color label="Colour" value={chroma.color} onChange={(color) => patch({ color }, 'chroma-color')} />
            <Button block icon={<Pipette size={16} aria-hidden="true" />} onClick={() => store.set({ stage: 'pick' })}>Pick it in the picture</Button>
            <Range label="Reach" value={chroma.similarity} min={0.01} max={1} reset={0.3} scale={100} onChange={(similarity) => patch({ similarity }, 'chroma-s')} />
            <Range label="Soft edge" value={chroma.blend} min={0} max={1} reset={0.1} scale={100} onChange={(blend) => patch({ blend }, 'chroma-b')} />
          </>
        )}
      </Section>
    </>
  );
}

function Effects({ clip }) {
  const { actions } = useKit();
  const set = useColour();
  return (
    <>
      <Section title="Focus" id="at-blur">
        <Range label="Blur" value={clip.color.blur} min={0} max={1} scale={100} onChange={set('blur', 'Blur')} />
        <Range label="Sharpen" value={clip.color.sharpen} min={0} max={1} scale={100} onChange={set('sharpen', 'Sharpen')} />
        <Range label="Pixelate" value={clip.pixelate} min={0} max={1} scale={100} onChange={(pixelate) => actions.patch('Pixelate', { pixelate }, { merge: 'pixelate' })} />
      </Section>
      <Section title="Film" id="at-grain">
        <Range label="Vignette" value={clip.color.vignette} min={-1} max={1} scale={100} onChange={set('vignette', 'Vignette')} />
        <Range label="Grain" value={clip.color.grain} min={0} max={1} scale={100} onChange={set('grain', 'Grain')} />
      </Section>
    </>
  );
}

// ── Speed and movement ─────────────────────────────────────────

function SpeedBody({ clip }) {
  const { actions } = useKit();
  if (clip.freeze > 0) return <p className="ed-note">This is a still picture. Pull its edges on the timeline to make it longer or shorter.</p>;
  return (
    <>
      <Range label="Speed" value={Math.log2(clip.speed)} min={-2} max={2} step={0.01} reset={0} unit="×" show={(v) => round(2 ** v, 2)} read={(n) => Math.log2(Math.max(0.25, n))} onChange={(v) => actions.speed(round(2 ** v, 3))} />
      <div className="ed-chips" role="group" aria-label="Speed">
        {[0.25, 0.5, 1, 1.5, 2, 4].map((v) => <Button key={v} size="small" variant={near(clip.speed, v, 0.004) ? 'tonal' : 'secondary'} aria-pressed={near(clip.speed, v, 0.004)} onClick={() => actions.speed(v)}>{v}×</Button>)}
      </div>
      <p className="ed-note">Now {seconds(clipLength(clip))} long.</p>
      <Toggle label="Play backwards" checked={clip.reverse} onChange={() => actions.reverse()} />
      <Button block icon={<Snowflake size={16} aria-hidden="true" />} onClick={() => actions.freeze()}>Freeze the frame at the playhead</Button>
    </>
  );
}
const Speed = (p) => <Section title="Speed" id="at-speed"><SpeedBody {...p} /></Section>;

const animOptions = [{ value: 'none', label: 'None' }, ...Object.entries(ANIMS).map(([value, a]) => ({ value, label: a.label }))];
const loopOptions = [{ value: 'none', label: 'None' }, ...Object.entries(LOOPS).map(([value, a]) => ({ value, label: a.label }))];

function Motion({ clip, media }) {
  const { actions, player } = useKit();
  const anim = clip.anim || {};
  const len = clipLength(clip);
  const set = (part, value, merge) => actions.patch('Animation', (c) => ({ anim: { ...c.anim, [part]: value } }), { merge });
  const showIn = () => { player.pause(); player.seek(clip.start); setTimeout(() => player.play(), 60); };
  const showOut = () => { player.pause(); player.seek(Math.max(clip.start, clip.start + len - 1.4)); setTimeout(() => player.play(), 60); };
  return (
    <>
      <Section title="Animate" id="at-animate">
        <Pick label="Arrives" value={anim.in?.type || 'none'} options={animOptions} onChange={(type) => { set('in', type === 'none' ? undefined : { type, duration: anim.in?.duration || ANIM_SEC }); if (type !== 'none') showIn(); }} />
        {anim.in && <Range label="Over" value={anim.in.duration} min={0.1} max={Math.max(0.2, Math.min(3, len))} step={0.05} reset={ANIM_SEC} unit=" s" onChange={(duration) => set('in', { ...anim.in, duration }, 'anim-in')} />}
        <Pick label="Leaves" value={anim.out?.type || 'none'} options={animOptions} onChange={(type) => { set('out', type === 'none' ? undefined : { type, duration: anim.out?.duration || ANIM_SEC }); if (type !== 'none') showOut(); }} />
        {anim.out && <Range label="Over" value={anim.out.duration} min={0.1} max={Math.max(0.2, Math.min(3, len))} step={0.05} reset={ANIM_SEC} unit=" s" onChange={(duration) => set('out', { ...anim.out, duration }, 'anim-out')} />}
        <Pick label="In between" value={anim.loop?.type || 'none'} options={loopOptions} onChange={(type) => { set('loop', type === 'none' ? undefined : { type, amount: anim.loop?.amount ?? 1 }); if (type !== 'none') showIn(); }} />
        {anim.loop && <Range label="Strength" value={anim.loop.amount} min={0.1} max={3} step={0.05} reset={1} scale={100} unit="%" onChange={(amount) => set('loop', { ...anim.loop, amount }, 'anim-loop')} />}
      </Section>
      {media && media.kind !== 'image' && <Speed clip={clip} />}
      <Section title="Keyframes" id="at-keyframes" action={Object.values(clip.userKeys || {}).some((l) => l.length) && <Button size="small" variant="subtle" icon={<Trash2 size={13} aria-hidden="true" />} onClick={() => actions.clearKeys(clip)}>Remove all</Button>}>
        <Keyframes clip={clip} />
      </Section>
    </>
  );
}

const EASES = [['linear', 'Steady'], ['in', 'Starts slowly'], ['out', 'Ends slowly'], ['inout', 'Soft at both ends']].map(([value, label]) => ({ value, label }));
function Keyframes({ clip }) {
  const { actions, player } = useKit();
  const t = useTime();
  const at = t - clip.start;
  const all = [...new Set(Object.values(clip.userKeys || {}).flatMap((l) => l.map((k) => round(k.t, 3))))].sort((a, b) => a - b);
  const here = all.find((k) => near(k, at, 0.017));
  const place = ['x', 'y', 'scale', 'rotation'];
  const one = here !== undefined && Object.values(clip.userKeys).flat().find((k) => near(k.t, here, 0.002));
  const go = (to) => to !== undefined && player.seek(clip.start + to);
  return (
    <>
      <div className="ed-keyrow">
        <IconBtn label="To the keyframe before" icon={ChevronLeft} disabled={!all.some((k) => k < at - 0.02)} onClick={() => go([...all].reverse().find((k) => k < at - 0.02))} />
        <Button variant={here !== undefined ? 'tonal' : 'secondary'} aria-pressed={here !== undefined} onClick={() => actions.toggleKey(clip, here !== undefined ? KEYED : place)}>{here !== undefined ? 'Remove this one' : 'Set one here'}</Button>
        <IconBtn label="To the next keyframe" icon={ChevronRight} disabled={!all.some((k) => k > at + 0.02)} onClick={() => go(all.find((k) => k > at + 0.02))} />
      </div>
      {one ? <Pick label="Way to the next one" value={one.ease || 'inout'} options={EASES} onChange={(ease) => actions.easeKeys(clip, here, ease)} />
        : <p className="ed-note">{all.length ? `${all.length} set. Move the playhead and change size or place to add another.` : 'Set one, move the playhead, then drag the clip in the picture. It moves from one to the other. The small diamonds beside the sliders do the same for a single value.'}</p>}
    </>
  );
}

// ── Sound ──────────────────────────────────────────────────────

function Sound({ clip, media, items }) {
  const { actions } = useKit();
  const visual = items[0].track.kind === 'visual';
  const eq = (p, k) => actions.patch('Tone', (c) => ({ eq: { ...c.eq, ...p } }), { merge: `eq-${k}` });
  if (clip.freeze > 0) return <p className="ed-note">A still picture has no sound.</p>;
  if (media?.hasAudio === false) return <p className="ed-note">This file has no sound.</p>;
  return (
    <>
      <Section title="Volume" id="at-volume">
        <Moving clip={clip} prop="volume" label="Volume" min={0} max={2} step={0.01} reset={1} scale={100} unit="%" />
        <Fades clip={clip} />
        {visual && <Button block icon={<Unlink size={16} aria-hidden="true" />} onClick={() => actions.detach()}>Detach the sound</Button>}
      </Section>
      <Section title="Speech and music" id="at-denoise">
        <Toggle label="Reduce noise" hint={clip.denoise && media?.cleanStatus !== 'ready' ? (media?.status === 'ready' ? 'Working on it' : 'Starts when the upload is done') : 'Takes away hiss and hum'} checked={clip.denoise} onChange={(denoise) => { actions.patch('Reduce noise', { denoise }); if (denoise) items.forEach(({ clip: c }) => c.mediaId && actions.clean(c.mediaId)); }} />
        <span id="at-duck" />
        <Toggle label="Lower under speech" hint="For music: gets quieter while other clips are heard" checked={clip.duck} onChange={(duck) => actions.patch('Lower under speech', { duck })} />
      </Section>
      <Section title="Tone" id="at-eq" open={!!(clip.eq.bass || clip.eq.treble || clip.pan)}>
        <Range label="Bass" value={clip.eq.bass} min={-24} max={24} step={0.5} unit=" dB" onChange={(bass) => eq({ bass }, 'bass')} />
        <Range label="Treble" value={clip.eq.treble} min={-24} max={24} step={0.5} unit=" dB" onChange={(treble) => eq({ treble }, 'treble')} />
        <Range label="Left and right" value={clip.pan} min={-1} max={1} scale={100} onChange={(pan) => actions.patch('Left and right', { pan }, { merge: 'pan' })} />
      </Section>
    </>
  );
}

// ── Text ───────────────────────────────────────────────────────

const WEIGHTS = { 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Extra bold', 900: 'Black' };
const TYPING = [{ value: 'none', label: 'All at once' }, { value: 'letters', label: 'Letter by letter' }, { value: 'words', label: 'Word by word' }, { value: 'highlight', label: 'Light up each word' }];

function Words({ clip, items }) {
  const { actions, store } = useKit();
  // A ready-made title can be several texts: each keeps its own words, the style goes to all.
  const texts = items.map((i) => i.clip).filter((c) => c.overlay?.text !== undefined).slice(0, 6);
  const o = clip.overlay;
  const area = useRef(null);
  const set = (label, p, merge) => actions.patchOverlay(p, { label, merge });
  const font = fontOf(o.font);
  const wanted = store.get().focus;
  useEffect(() => { if (wanted === 'words') { store.set({ focus: null }); area.current?.focus(); area.current?.select(); } }, [wanted, store]);
  return (
    <>
      <Section title="Words" id="at-words">
        {(texts.length ? texts : [clip]).map((c, i) => (
          <textarea key={c.id} ref={i ? undefined : area} className="ed-words" rows={Math.min(5, Math.max(texts.length > 1 ? 1 : 2, c.overlay.text.split('\n').length))} value={c.overlay.text} aria-label={texts.length > 1 ? `Words ${i + 1}` : 'Words'}
            onChange={(e) => actions.patchOverlay({ text: e.target.value }, { label: 'Text', merge: `words-${c.id}`, targets: [c.id] })} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); e.currentTarget.blur(); } }} />
        ))}
        <Pick label="Style" value="" options={[{ value: '', label: 'Choose a style' }, ...TEXT_STYLES.map((s) => ({ value: s.id, label: s.label }))]} onChange={(id) => { const s = TEXT_STYLES.find((x) => x.id === id); if (s) actions.patchOverlay((x) => styled(x, s), { label: 'Text style', merge: null }); }} />
        <Pick label="Font" value={o.font} options={FONTS.map((f) => ({ value: f.family, label: f.label }))} onChange={(f) => set('Font', { font: f, weight: weightOf(f, o.weight) })} />
        {font.weights.length > 1 && <Pick label="Weight" value={String(weightOf(o.font, o.weight))} options={font.weights.map((w) => ({ value: String(w), label: WEIGHTS[w] }))} onChange={(w) => set('Weight', { weight: Number(w) })} />}
        <Range label="Size" value={o.size} min={0.02} max={0.6} step={0.002} reset={o.kind === 'caption' ? 0.056 : 0.11} scale={100} onChange={(size) => set('Size', { size }, 'text-size')} />
        <div className="ed-tools">
          <Choice label="Lines" hideLabel value={o.align} options={[{ value: 'left', label: 'Left', icon: AlignLeft }, { value: 'center', label: 'Centred', icon: AlignCenter }, { value: 'right', label: 'Right', icon: AlignRight }]} onChange={(align) => set('Align', { align })} />
          <IconBtn label="Italic" icon={Italic} on={o.italic} onClick={() => set('Italic', { italic: !o.italic })} />
          <IconBtn label="Capitals" icon={CaseUpper} on={o.upper} onClick={() => set('Capitals', { upper: !o.upper })} />
        </div>
      </Section>
      <Section title="Colour" id="at-textcolour">
        <Color label="Text" value={o.color === 'none' ? null : o.color} alpha={!!o.outline} onChange={(c) => set('Colour', { color: c || 'none' }, 'text-color')} />
        <Color label="Second colour" value={o.color2} alpha onChange={(color2) => set('Colour', { color2 }, 'text-color2')} />
        <Color label="Outline" value={o.outline} alpha onChange={(outline) => set('Outline', { outline }, 'text-outline')} />
        {o.outline && <Range label="Outline width" value={o.outlineWidth} min={0.005} max={0.2} step={0.005} reset={0.05} scale={100} onChange={(outlineWidth) => set('Outline', { outlineWidth }, 'text-ow')} />}
        <Color label="Shadow" value={o.shadow} alpha onChange={(shadow) => set('Shadow', { shadow }, 'text-shadow')} />
        {o.shadow && <Range label="Shadow blur" value={o.shadowBlur} min={0} max={0.6} step={0.01} reset={0.12} scale={100} onChange={(shadowBlur) => set('Shadow', { shadowBlur }, 'text-sb')} />}
        <Color label="Background" value={o.back} alpha onChange={(back) => set('Background', { back }, 'text-back')} />
        {o.back && <Choice label="Background shape" value={o.backMode} wide options={[{ value: 'box', label: 'One box' }, { value: 'lines', label: 'Each line' }]} onChange={(backMode) => set('Background', { backMode })} />}
        {o.back && <Range label="Corners" value={o.backRadius} min={0} max={0.8} step={0.01} reset={0.18} scale={100} onChange={(backRadius) => set('Background', { backRadius }, 'text-br')} />}
      </Section>
      <Section title="Appear" id="at-typing">
        <Pick label="Words appear" value={o.typing?.mode || 'none'} options={TYPING} onChange={(mode) => set('Appear', { typing: mode === 'none' ? undefined : { mode }, ...(mode === 'highlight' && !o.accent ? { accent: '#ffd84d' } : {}) })} />
        {o.typing && o.typing.mode !== 'highlight' && <Range label="Over" value={o.typing.sec || Math.min(clipLength(clip) * 0.7, o.text.length * 0.055)} min={0.1} max={Math.max(0.2, clipLength(clip))} step={0.05} reset={-1} unit=" s" onChange={(sec) => set('Appear', { typing: { ...o.typing, sec } }, 'typing')} />}
        {o.typing?.mode === 'highlight' && <><Color label="Lit word" value={o.accent || '#ffd84d'} onChange={(accent) => set('Appear', { accent }, 'accent')} /><Color label="Behind it" value={o.accentBack} alpha onChange={(accentBack) => set('Appear', { accentBack }, 'accent-back')} /></>}
      </Section>
      <Section title="Spacing" open={false} id="at-spacing">
        <Range label="Between letters" value={o.tracking} min={-0.1} max={0.6} step={0.005} scale={100} onChange={(tracking) => set('Spacing', { tracking }, 'text-track')} />
        <Range label="Between lines" value={o.leading} min={0.7} max={2.4} step={0.01} reset={1.12} scale={100} unit="%" onChange={(leading) => set('Spacing', { leading }, 'text-lead')} />
        <Range label="Line width" value={o.wrap} min={0.1} max={1.5} step={0.01} reset={0.86} scale={100} unit="%" onChange={(wrap) => set('Line width', { wrap }, 'text-wrap')} />
      </Section>
    </>
  );
}

function Drawing({ clip }) {
  const { actions } = useKit();
  const o = clip.overlay;
  const set = (p, merge) => actions.patchOverlay(p, { label: o.kind === 'shape' ? 'Shape' : 'Sticker', merge });
  if (o.kind === 'sticker') {
    const s = STICKERS[o.sticker];
    return (
      <Section title={s?.label || 'Sticker'} id="at-drawing">
        <Color label="First colour" value={o.color || s?.a} onChange={(color) => set({ color }, 'sticker-a')} />
        <Color label="Second colour" value={o.color2 || s?.b} onChange={(color2) => set({ color2 }, 'sticker-b')} />
        <Button block onClick={() => set({ color: undefined, color2: undefined }, null)}>Original colours</Button>
      </Section>
    );
  }
  return (
    <Section title="Shape" id="at-drawing">
      <Pick label="Shape" value={o.shape} options={Object.entries(SHAPES_DRAWN).map(([value, s]) => ({ value, label: s.label }))} onChange={(shape) => set({ shape }, null)} />
      <Range label="Width" value={o.w} min={0.01} max={3} step={0.005} reset={0.42} scale={100} onChange={(w) => set({ w }, 'shape-w')} />
      <Range label="Height" value={o.h} min={0.004} max={3} step={0.002} reset={0.26} scale={100} onChange={(h) => set({ h }, 'shape-h')} />
      {SHAPES_DRAWN[o.shape]?.radius && <Range label="Corners" value={o.radius} min={0} max={0.5} step={0.01} reset={0.18} scale={200} unit="%" onChange={(radius) => set({ radius }, 'shape-r')} />}
      <Color label="Fill" value={o.fill} alpha onChange={(fill) => set({ fill }, 'shape-f')} />
      <Color label="Line" value={o.stroke} alpha onChange={(stroke) => set({ stroke }, 'shape-s')} />
      {o.stroke && <Range label="Line width" value={o.strokeWidth} min={0.002} max={0.08} step={0.001} reset={0.012} scale={1000} onChange={(strokeWidth) => set({ strokeWidth }, 'shape-sw')} />}
    </Section>
  );
}

// ── The project ────────────────────────────────────────────────

const RATIO = ({ width, height }) => <i className="ed-ratio" style={{ aspectRatio: `${width} / ${height}`, [width >= height ? 'width' : 'height']: 26 }} aria-hidden="true" />;
export function ShapeChoice({ value, onChange }) {
  return (
    <div className="ed-shapes" role="group" aria-label="Shape of the video">
      {SHAPES.map((s) => (
        <button key={s.id} type="button" aria-pressed={value === s.id} data-on={value === s.id || undefined} onClick={() => onChange(s)}><span><RATIO {...s} /></span><b>{s.label}</b><small>{s.id}</small></button>
      ))}
    </div>
  );
}
const projectPick = (s) => ({ doc: s.doc });
export function Project() {
  const { actions, edit } = useKit();
  const { doc } = useEditor(projectPick);
  const bg = doc.background;
  const all = allClips(doc).filter((c) => c.type === 'media');
  return (
    <>
      <Section title="Shape of the video" id="at-shape">
        <ShapeChoice value={shapeOf(doc)?.id} onChange={actions.setShape} />
        {all.length > 0 && <Button block icon={<Maximize2 size={15} aria-hidden="true" />} onClick={() => edit('Fill the frame', (d) => ({ ...d, tracks: d.tracks.map((t) => (t.kind !== 'visual' || t.locked ? t : { ...t, clips: t.clips.map((c) => (c.type === 'media' && c.scale === 1 && !c.x && !c.y ? { ...c, fit: 'cover' } : c)) })) }))}>Let every clip fill the frame</Button>}
      </Section>
      <Section title="Behind the clips" id="at-background">
        <Choice label="Background" hideLabel wide value={bg.type} options={[{ value: 'color', label: 'Colour' }, { value: 'blur', label: 'Blurred video' }]} onChange={(type) => actions.patchDoc('Background', { background: { ...bg, type } })} />
        {bg.type === 'color' && <Color label="Colour" value={bg.color} onChange={(color) => actions.patchDoc('Background', { background: { ...bg, color } }, 'background')} />}
      </Section>
      <Section title="Frames per second" id="at-fps">
        <Choice label="Frames per second" hideLabel wide value={doc.fps} options={[24, 25, 30, 50, 60].map((v) => ({ value: v, label: String(v) }))} onChange={(fps) => actions.patchDoc('Frame rate', { fps })} />
      </Section>
      <p className="ed-note">Pick a clip in the picture or on the timeline to change it.</p>
    </>
  );
}
