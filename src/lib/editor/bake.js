// The last step after every edit: turns what the page keeps for editing into
// what the project format knows. Movements in and out become ordinary keys;
// texts get the name of their drawing and its size.
import { clipLength, valueAt, KEY_PROPS } from './spec';
import { round } from './doc';
import { bakeOverlay } from './overlays';

const back = (p) => { const c = 1.70158; return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2; };
const out3 = (p) => 1 - (1 - p) ** 3;
const elastic = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-9 * p) * Math.sin((p * 9 - 0.75) * ((2 * Math.PI) / 3)) + 1);
const bounce = (p) => {
  const n = 7.5625; const d = 2.75;
  if (p < 1 / d) return n * p * p;
  if (p < 2 / d) return n * (p - 1.5 / d) ** 2 + 0.75;
  if (p < 2.5 / d) return n * (p - 2.25 / d) ** 2 + 0.9375;
  return n * (p - 2.625 / d) ** 2 + 0.984375;
};

// How a clip arrives. e = 0 → 1 (may overshoot), p = plain progress. Leaving is the same backwards.
// x, y, rotation are added; scale and opacity are multiplied.
export const ANIMS = {
  fade: { label: 'Fade', at: (p) => ({ opacity: p }) },
  rise: { label: 'Rise', at: (p) => ({ y: 0.09 * (1 - out3(p)), opacity: Math.min(1, p * 1.6) }) },
  drop: { label: 'Drop', at: (p) => ({ y: -0.09 * (1 - out3(p)), opacity: Math.min(1, p * 1.6) }) },
  fromLeft: { label: 'From the left', at: (p) => ({ x: -0.22 * (1 - out3(p)), opacity: Math.min(1, p * 1.8) }) },
  fromRight: { label: 'From the right', at: (p) => ({ x: 0.22 * (1 - out3(p)), opacity: Math.min(1, p * 1.8) }) },
  fly: { label: 'Fly in', at: (p) => ({ x: -1.1 * (1 - out3(p)) }) },
  pop: { label: 'Pop', at: (p) => ({ scale: Math.max(0.05, back(p)), opacity: Math.min(1, p * 3) }) },
  grow: { label: 'Grow', at: (p) => ({ scale: 0.72 + 0.28 * out3(p), opacity: Math.min(1, p * 1.5) }) },
  shrink: { label: 'Shrink', at: (p) => ({ scale: 1.6 - 0.6 * out3(p), opacity: Math.min(1, p * 1.5) }) },
  spin: { label: 'Spin', at: (p) => ({ rotation: -140 * (1 - out3(p)), scale: Math.max(0.05, out3(p)), opacity: Math.min(1, p * 2) }) },
  swing: { label: 'Swing', at: (p) => ({ rotation: -16 * (1 - elastic(p)), opacity: Math.min(1, p * 3) }) },
  bounce: { label: 'Bounce', at: (p) => ({ y: -0.35 * (1 - bounce(p)), opacity: Math.min(1, p * 4) }) },
};
// Movement that lasts as long as the clip. p = 0 → 1 over its length, t in seconds.
export const LOOPS = {
  zoomIn: { label: 'Slow zoom in', at: (t, p, k) => ({ scale: 1 + 0.18 * k * p }), straight: true },
  zoomOut: { label: 'Slow zoom out', at: (t, p, k) => ({ scale: 1 + 0.18 * k * (1 - p) }), straight: true },
  panLeft: { label: 'Drift left', at: (t, p, k) => ({ x: 0.05 * k * (1 - 2 * p), scale: 1 + 0.11 * k }), straight: true },
  panRight: { label: 'Drift right', at: (t, p, k) => ({ x: -0.05 * k * (1 - 2 * p), scale: 1 + 0.11 * k }), straight: true },
  float: { label: 'Float', at: (t, p, k) => ({ y: 0.012 * k * Math.sin(t * 2.1) }), step: 0.15 },
  pulse: { label: 'Pulse', at: (t, p, k) => ({ scale: 1 + 0.045 * k * Math.sin(t * 5.2) }), step: 0.08 },
  wiggle: { label: 'Wiggle', at: (t, p, k) => ({ rotation: 2.6 * k * Math.sin(t * 7) }), step: 0.07 },
};
export const ANIM_SEC = 0.5;

const TOL = { x: 0.0006, y: 0.0006, scale: 0.0015, rotation: 0.08, opacity: 0.008, volume: 0.01 };
const MOST = 190;    // the format allows 200 keys per property

/** Leaves out the points a straight line passes through anyway. */
function thin(points, tol) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = 1; keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let worst = 0; let at = -1;
    for (let i = a + 1; i < b; i += 1) {
      const line = points[a].v + ((points[b].v - points[a].v) * (points[i].t - points[a].t)) / (points[b].t - points[a].t);
      const off = Math.abs(points[i].v - line);
      if (off > worst) { worst = off; at = i; }
    }
    if (worst > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return points.filter((_, i) => keep[i]);
}

function motion(clip) {
  const { anim } = clip;
  const hand = clip.userKeys || {};
  const enter = anim?.in && ANIMS[anim.in.type];
  const leave = anim?.out && ANIMS[anim.out.type];
  const loop = anim?.loop && LOOPS[anim.loop.type];
  if (!enter && !leave && !loop) return hand;
  const len = clipLength(clip);
  const dIn = enter ? Math.min(anim.in.duration || ANIM_SEC, len / (leave ? 2 : 1)) : 0;
  const dOut = leave ? Math.min(anim.out.duration || ANIM_SEC, len / (enter ? 2 : 1)) : 0;
  const times = new Set([0, len]);
  const add = (from, to, n) => { for (let i = 0; i <= n; i += 1) times.add(round(from + ((to - from) * i) / n, 4)); };
  if (enter) add(0, dIn, 24);
  if (leave) add(len - dOut, len, 24);
  if (loop && !loop.straight) add(0, len, Math.min(MOST, Math.ceil(len / loop.step)));
  const changes = (t) => {
    const parts = [];
    if (enter && t < dIn) parts.push(enter.at(t / dIn));
    if (leave && t > len - dOut) parts.push(leave.at(Math.max(0, (len - t) / dOut)));
    if (loop) parts.push(loop.at(t, len ? t / len : 0, anim.loop.amount ?? 1));
    return parts;
  };
  const touched = new Set([0, dIn / 3, len - dOut / 3, len / 3].flatMap((t) => changes(t).flatMap((c) => Object.keys(c))));
  const keys = {};
  for (const prop of KEY_PROPS) {
    if (!touched.has(prop)) { if (hand[prop]?.length) keys[prop] = hand[prop]; continue; }
    const own = new Set(times);
    if (hand[prop]?.length) {
      for (const k of hand[prop]) if (k.t > 0 && k.t < len) own.add(round(k.t, 4));
      if (hand[prop].some((k) => k.ease !== 'linear')) for (let i = 1; i < 60; i += 1) own.add(round((len * i) / 60, 4));
    }
    const base = { [prop]: clip[prop], keys: hand };
    const times2 = prop === 'scale' || prop === 'opacity';
    const points = [...own].sort((a, b) => a - b).map((t) => {
      let v = valueAt(base, prop, t);
      for (const c of changes(t)) if (c[prop] !== undefined) v = times2 ? v * c[prop] : v + c[prop];
      return { t, v: round(prop === 'opacity' ? Math.min(1, Math.max(0, v)) : prop === 'scale' ? Math.max(0.01, v) : v, 5), ease: 'linear' };
    });
    let tol = TOL[prop];
    let list = thin(points, tol);
    while (list.length > MOST) { tol *= 1.6; list = thin(points, tol); }
    keys[prop] = list;
  }
  return keys;
}

const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** Bakes the clips that differ from `before` (all of them without it). */
export function bake(doc, before) {
  const old = new Map();
  if (before && before.width === doc.width && before.height === doc.height) for (const t of before.tracks) for (const c of t.clips) old.set(c.id, c);
  let any = false;
  const tracks = doc.tracks.map((track) => {
    let touched = false;
    const clips = track.clips.map((c) => {
      if (old.get(c.id) === c) return c;
      let next = c;
      const keys = motion(c);
      if (!same(keys, c.keys)) next = { ...next, keys };
      if (c.type === 'overlay') { const overlay = bakeOverlay(next, doc); if (overlay !== next.overlay) next = { ...next, overlay }; }
      if (next !== c) touched = true;
      return next;
    });
    if (!touched) return track;
    any = true;
    return { ...track, clips };
  });
  return any ? { ...doc, tracks } : doc;
}
