// Ready-made pieces: text styles, titles, caption styles and whole starts.
import { newOverlayClip, clipEnd, mainTrack, near } from './doc';
import { SHAPE, TEXT } from './draw';
import { patchClips } from './ops';

const text = (o) => ({ ...TEXT, ...o });

/** One look for a text; the words stay. */
export const TEXT_STYLES = [
  { id: 'plain', label: 'Plain', o: { font: 'Geist', weight: 700, color: '#ffffff', shadow: 'rgba(0,0,0,0.55)', shadowBlur: 0.16, shadowY: 0.03 } },
  { id: 'poster', label: 'Poster', o: { font: 'Anton', weight: 400, upper: true, leading: 1.04, color: '#ffffff', shadow: 'rgba(0,0,0,0.5)', shadowBlur: 0.14, shadowY: 0.05 } },
  { id: 'elegant', label: 'Elegant', o: { font: 'Instrument Serif', weight: 400, italic: true, leading: 1.02, color: '#fff7ea', shadow: 'rgba(0,0,0,0.4)', shadowBlur: 0.2, shadowY: 0.03 } },
  { id: 'label', label: 'Label', o: { font: 'Geist', weight: 600, color: '#111016', back: '#ffffff', backPad: 0.42, backRadius: 0.24 } },
  { id: 'strip', label: 'Strip', o: { font: 'Archivo Black', weight: 400, color: '#111016', back: '#ffd84d', backPad: 0.2, backRadius: 0.06, backMode: 'lines', leading: 1.28 } },
  { id: 'night', label: 'Night', o: { font: 'Geist', weight: 600, color: '#ffffff', back: 'rgba(12,12,18,0.72)', backPad: 0.42, backRadius: 0.24 } },
  { id: 'glow', label: 'Glow', o: { font: 'Righteous', weight: 400, color: '#ffe9f4', shadow: '#ff2e93', shadowBlur: 0.42, shadowY: 0 } },
  { id: 'outline', label: 'Outline', o: { font: 'Montserrat', weight: 900, upper: true, color: '#ffffff', outline: '#111016', outlineWidth: 0.07 } },
  { id: 'hollow', label: 'Hollow', o: { font: 'Archivo Black', weight: 400, upper: true, color: 'none', outline: '#ffffff', outlineWidth: 0.022 } },
  { id: 'dawn', label: 'Dawn', o: { font: 'Syne', weight: 800, color: '#ffb84d', color2: '#ff4f8b', shadow: 'rgba(0,0,0,0.35)', shadowBlur: 0.14, shadowY: 0.03 } },
  { id: 'note', label: 'Handwritten', o: { font: 'Caveat', weight: 700, color: '#ffffff', leading: 0.98, shadow: 'rgba(0,0,0,0.45)', shadowBlur: 0.14, shadowY: 0.03 } },
  { id: 'typed', label: 'Typed', o: { font: 'Space Mono', weight: 400, color: '#ffffff', leading: 1.3, back: 'rgba(12,12,18,0.72)', backPad: 0.4, backRadius: 0.08 } },
];
// Fields a style decides about; the rest of a text is left alone.
const STYLE_FIELDS = ['font', 'weight', 'italic', 'upper', 'leading', 'tracking', 'color', 'color2', 'outline', 'outlineWidth', 'shadow', 'shadowBlur', 'shadowX', 'shadowY', 'back', 'backPad', 'backRadius', 'backMode'];
export const styled = (o, style) => ({ ...o, ...Object.fromEntries(STYLE_FIELDS.map((k) => [k, style.o[k] ?? TEXT[k]])) });

const styleOf = (id) => TEXT_STYLES.find((s) => s.id === id).o;
const inOut = (a, b = 'fade', sec = 0.5) => ({ anim: { in: { type: a, duration: sec }, out: { type: b, duration: 0.35 } } });

/** Titles of one or more parts. Places are given for a wide frame and for a tall one. */
export const TITLES = [
  { id: 'title', label: 'Title', build: () => [{ overlay: text({ ...styleOf('poster'), text: 'Your title', size: 0.17 }), patch: { out: 4, ...inOut('rise') } }] },
  { id: 'opening', label: 'Opening', build: () => [
    { overlay: text({ ...styleOf('elegant'), text: 'A day by the sea', size: 0.15 }), patch: { out: 4.5, y: -0.03, ...inOut('grow', 'fade', 0.9) } },
    { overlay: text({ ...styleOf('plain'), weight: 500, text: 'SUMMER 2027', tracking: 0.22, size: 0.034 }), patch: { out: 4.1, y: 0.1, ...inOut('fade', 'fade', 0.6) }, at: 0.4 },
  ] },
  { id: 'lower', label: 'Name line', build: (tall) => [
    { overlay: { ...SHAPE, shape: 'rect', w: 0.012, h: 0.125, fill: '#f6b23c' }, patch: { out: 4.5, x: tall ? -0.42 : -0.43, y: 0.33, ...inOut('grow', 'fade', 0.3) } },
    { overlay: text({ ...styleOf('plain'), text: 'Mara Lindholm', size: 0.062, align: 'left' }), patch: { out: 4.4, x: tall ? -0.14 : -0.29, y: tall ? 0.316 : 0.307, ...inOut('fromLeft') }, at: 0.1 },
    { overlay: text({ ...styleOf('plain'), weight: 500, color: '#f2e6cf', text: 'Boat builder', size: 0.037, align: 'left' }), patch: { out: 4.3, x: tall ? -0.24 : -0.342, y: tall ? 0.348 : 0.365, ...inOut('fromLeft') }, at: 0.2 },
  ] },
  { id: 'chapter', label: 'Chapter', build: () => [
    { overlay: text({ ...styleOf('hollow'), text: '01', size: 0.34, outlineWidth: 0.012 }), patch: { out: 3, y: -0.05, opacity: 0.75, ...inOut('shrink', 'fade', 0.6) } },
    { overlay: text({ ...styleOf('poster'), text: 'The beginning', size: 0.09 }), patch: { out: 2.8, y: 0.05, ...inOut('rise') }, at: 0.2 },
  ] },
  { id: 'quote', label: 'Quote', build: (tall) => [
    { overlay: { kind: 'sticker', sticker: 'quote', size: 0.11 }, patch: { out: 5, y: tall ? -0.17 : -0.24, ...inOut('pop') } },
    { overlay: text({ ...styleOf('elegant'), italic: false, text: 'Measure twice,\ncut once.', size: 0.12 }), patch: { out: 4.8, y: 0.02, ...inOut('rise', 'fade', 0.7) }, at: 0.2 },
  ] },
  { id: 'typing', label: 'Typing', build: () => [{ overlay: text({ ...styleOf('typed'), text: 'Meanwhile, somewhere else…', size: 0.058, typing: { mode: 'letters' } }), patch: { out: 4 } }] },
  { id: 'words', label: 'Word by word', build: () => [{ overlay: text({ ...styleOf('outline'), text: 'One word at a time', size: 0.12, typing: { mode: 'words' } }), patch: { out: 3.2 } }] },
  { id: 'sticker', label: 'Price tag', build: () => [
    { overlay: { ...SHAPE, shape: 'burst', w: 0.42, h: 0.42, fill: '#f43f5e' }, patch: { out: 4, x: 0.28, y: -0.2, anim: { in: { type: 'spin', duration: 0.6 }, out: { type: 'fade', duration: 0.3 }, loop: { type: 'wiggle', amount: 0.6 } } } },
    { overlay: text({ ...styleOf('poster'), text: '-30%', size: 0.12 }), patch: { out: 3.8, x: 0.28, y: -0.2, rotation: -8, ...inOut('pop') }, at: 0.2 },
  ] },
  { id: 'end', label: 'Ending', build: () => [
    { overlay: text({ ...styleOf('elegant'), text: 'Thanks for watching', size: 0.13 }), patch: { out: 4, y: -0.04, ...inOut('fade', 'fade', 0.8) } },
    { overlay: text({ ...styleOf('label'), text: 'Follow for more', size: 0.045 }), patch: { out: 3.5, y: 0.13, ...inOut('pop') }, at: 0.5 },
  ] },
];

export const CAPTION_STYLES = [
  { id: 'clear', label: 'Clear', o: { ...styleOf('plain'), weight: 600, shadow: 'rgba(0,0,0,0.8)', shadowBlur: 0.14, shadowY: 0.02 } },
  { id: 'boxed', label: 'Boxed', o: { ...styleOf('night'), backPad: 0.34, backRadius: 0.2 } },
  { id: 'bold', label: 'Bold', o: { ...styleOf('outline'), upper: false, outlineWidth: 0.06 } },
  { id: 'spot', label: 'Spotlight', o: { ...styleOf('outline'), upper: false, outlineWidth: 0.05, accent: '#ffd84d', typing: { mode: 'highlight' } } },
  { id: 'pill', label: 'Karaoke', o: { ...styleOf('plain'), weight: 800, accent: '#111016', accentBack: '#ffd84d', typing: { mode: 'highlight' } } },
  { id: 'paper', label: 'Paper', o: { ...styleOf('strip'), font: 'Geist', weight: 700, back: '#ffffff' } },
];
export const applyCaption = (o, style) => ({ ...styled(o, style), typing: style.o.typing, accent: style.o.accent, accentBack: style.o.accentBack, captionStyle: style.id });

export function captionClip(words, doc, like, patch = {}) {
  const tall = doc.height > doc.width;
  const base = like ? { ...like, text: words, key: undefined, box: undefined, frames: undefined } : applyCaption(text({ kind: 'caption', size: tall ? 0.066 : 0.056, wrap: tall ? 0.82 : 0.7 }), CAPTION_STYLES[0]);
  return newOverlayClip({ ...base, kind: 'caption', text: words }, { y: tall ? 0.27 : 0.37, ...patch });
}

export { text as makeText };

// ── A finish for the whole project ─────────────────────────────

const pictures = (doc) => mainTrack(doc)?.clips.filter((c) => c.type === 'media') || [];
const between = (doc, type, duration) => patchClips(doc, pictures(doc).filter((c, i, all) => i && near(clipEnd(all[i - 1]), c.start, 0.6 / doc.fps)).map((c) => c.id), { transition: { type, duration } });
const drift = (doc, kinds, amount) => {
  let i = 0;
  return patchClips(doc, pictures(doc).map((c) => c.id), (c) => { const type = kinds[i % kinds.length]; i += 1; return { fit: 'cover', anim: { ...c.anim, loop: { type, amount } } }; });
};
const seen = (doc) => doc.tracks.filter((t) => t.kind === 'visual').flatMap((t) => t.clips).filter((c) => c.type === 'media').map((c) => c.id);
const look = (doc, name, amount, color) => patchClips(doc, seen(doc), (c) => ({ look: name, lookAmount: amount, color: { ...c.color, ...color } }));

export const FINISHES = [
  { id: 'album', label: 'Photo album', hint: 'Slow movement, soft crossfades', run: (d) => between(drift(look(d, 'warm', 0.5, {}), ['zoomIn', 'panLeft', 'zoomOut', 'panRight'], 0.8), 'fade', 0.8) },
  { id: 'film', label: 'Film', hint: 'Cinema look, dips to black, a little grain', run: (d) => between(look(d, 'cinema', 0.85, { grain: 0.16, vignette: 0.35 }), 'fadeBlack', 0.8) },
  { id: 'fast', label: 'Fast cut', hint: 'Vivid colours, pushes and zooms', run: (d) => { const out = look(d, 'vivid', 0.7, {}); let i = 0; const set = ['pushLeft', 'zoomIn', 'pushUp', 'slideLeft']; return patchClips(out, pictures(out).slice(1).map((c) => c.id), () => { const type = set[i % set.length]; i += 1; return { transition: { type, duration: 0.35 } }; }); } },
  { id: 'memory', label: 'Old memory', hint: 'Vintage look, dissolves, soft edges', run: (d) => between(look(d, 'vintage', 0.9, { grain: 0.28, vignette: 0.5 }), 'dissolve', 0.9) },
  { id: 'mono', label: 'Black and white', hint: 'Noir look, slow zooms', run: (d) => between(drift(look(d, 'noir', 0.75, { grain: 0.12 }), ['zoomIn', 'zoomOut'], 0.6), 'fade', 0.6) },
  { id: 'clean', label: 'Start over', hint: 'Takes away looks, movement and transitions', run: (d) => patchClips(d, seen(d), { look: 'none', lookAmount: 1, color: Object.fromEntries(['brightness', 'contrast', 'saturation', 'temperature', 'tint', 'hue', 'gamma', 'sharpen', 'blur', 'vignette', 'grain'].map((k) => [k, 0])), anim: null, transition: { type: 'none', duration: 0 } }) },
];
