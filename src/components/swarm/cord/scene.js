// The cord: how a run is drawn while it works.
//
// The lead agent is a cord of three threads. It is pulled out of the question,
// runs down the left side, and ends in a point of light beside what the lead is
// doing now. Each specialist takes a strand of its own across its row:
//   length    how long it has been working
//   knots     its tool calls, where they happened
//   pluck     something just happened
//   light     its result, running back into the cord
// Everything is read from the run's own events, so nothing here is pretend.
//
// One canvas per answer, drawn only while that answer is being worked on.

import { toLocalTime } from '../lib/clock';
import { isCalm } from '../lib/hooks';
import { getTier } from '../../../lib/perfTier';

const TAU = Math.PI * 2;
const LONG_AGO = -1e9;
export const BLEED = { x: 12, bottom: 12 };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a || 1)); return t * t * (3 - 2 * t); };
const outCubic = (t) => 1 - (1 - clamp(t)) ** 3;
const inOut = (t) => { const c = clamp(t); return c < 0.5 ? 4 * c * c * c : 1 - (-2 * c + 2) ** 3 / 2; };

// How the cord behaves in each phase of a run.
const MOODS = {
  wind: { speed: 2.9, amp: 8.5, alpha: 1, cut: 0 },
  wait: { speed: 1.2, amp: 6, alpha: 0.95, cut: 0 },       // specialists have the work
  rest: { speed: 0.5, amp: 3.4, alpha: 0.65, cut: 0 },    // in line, or the models are busy
  lost: { speed: 0.2, amp: 3, alpha: 0.55, cut: 1 },      // the connection broke, and so does the cord
};
function moodOf(view) {
  if (view.connection === 'lost') return MOODS.lost;
  if (view.status === 'queued' || view.status === 'waiting' || view.stopping) return MOODS.rest;
  return Object.values(view.agents).some((a) => a.status === 'running' || a.status === 'waiting') ? MOODS.wait : MOODS.wind;
}

// Canvas can't read CSS variables, so the browser works each colour out. Mixed
// colours come back as color(srgb 0.1 0.2 0.3); as plain rgb() they all draw alike.
const plain = (css) => {
  const m = /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/.exec(css);
  return m ? `rgb(${m.slice(1).map((v) => Math.round(clamp(+v) * 255)).join(', ')})` : css;
};
function resolver(el) {
  const probe = document.createElement('i');
  probe.style.display = 'none';
  el.appendChild(probe);
  return { read: (css) => { probe.style.color = css; return plain(getComputedStyle(probe).color); }, done: () => probe.remove() };
}

// The same colour, fully see-through. Fading to plain `transparent` would pass
// through grey, which shows on the light theme.
const clear = (color) => color.replace('rgb(', 'rgba(').replace(')', ', 0)');

/**
 * The first time a browser draws something new it can stop for a tenth of a
 * second. Draw a small run out of sight while the page is idle, so that doesn't
 * happen just as a question is sent.
 */
let warm = false;
export function warmUp(app) {
  if (warm || isCalm()) return;
  warm = true;
  const box = document.createElement('div');
  box.className = 'sw-work';
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;left:0;top:0;width:700px;height:160px;opacity:0;pointer-events:none;z-index:-1';
  box.innerHTML = '<div style="height:60px"></div><div class="sw-string" data-agent="a"></div><div class="sw-string" data-agent="b"></div><div class="sw-status"></div><canvas class="sw-cord"></canvas>';
  app.appendChild(box);
  const at = Date.now();
  const agents = { a: { status: 'running', startedAt: at - 3000, tools: [{ at: at - 2900, state: 'running' }] }, b: { status: 'waiting', tools: [] } };
  const cord = createCord(box.lastChild, { store: { get: () => ({ agents, tools: [], waves: [] }), subscribe: () => () => {} }, hues: () => new Map([['a', 'var(--sw-t1)'], ['b', 'var(--sw-t2)']]), kind: 'live' });
  setTimeout(() => { agents.a = { ...agents.a, status: 'done', ms: 3000 }; }, 700);
  setTimeout(cord.reel, 1700);
  setTimeout(() => { cord.destroy(); box.remove(); }, 2150);
}

/**
 * options: { store, hues: () => Map(id → css colour), kind, intro }
 *   kind   'live'   from the question, through the rows, to the status line
 *          'tail'   a short end under text that is already there
 *          'still'  a finished run, drawn once with true lengths
 */
export function createCord(canvas, { store, hues, kind, intro }) {
  const box = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const top = kind === 'live' ? 28 : 6;     // how far the canvas reaches above its box
  const strands = new Map();
  const born = performance.now();
  const start = intro && !isCalm() ? born : LONG_AGO;
  let colors = null;
  let size = { w: 0, h: 0 };
  let end = null;            // where the cord ends now, on its way to `endTo`
  let endTo = 0;
  let railX = 13;
  let mood = null;
  let spin = 0;
  let reelAt = null;
  let raf = 0;
  let last = 0;
  let flare = LONG_AGO;

  function paintColors() {
    const { read, done } = resolver(box);
    colors = {
      lead: ['var(--sw-t1)', 'var(--sw-t2)', 'var(--sw-t3)'].map(read),
      bad: read('var(--sw-bad)'),
      hue: new Map([...hues()].map(([id, css]) => [id, read(css)])),
      glow: document.documentElement.dataset.theme === 'light' ? 0.32 : 0.55,
    };
    done();
  }

  // Where the rows and the status line are. Called when the box changes size.
  function measure() {
    if (reelAt != null) return;
    const b = box.getBoundingClientRect();
    if (!b.width) return;
    railX = parseFloat(getComputedStyle(box).getPropertyValue('--sw-rail-x')) || 13;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round((b.width + BLEED.x * 2) * dpr);
    const h = Math.round((b.height + top + BLEED.bottom) * dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    // In pixels, so the drawing keeps its shape when its box shrinks on the way out.
    canvas.style.width = `${w / dpr}px`;
    canvas.style.height = `${h / dpr}px`;
    size = { w: b.width, h: b.height, dpr };
    let bottom = 0;
    for (const el of box.querySelectorAll('.sw-string')) {
      const r = el.getBoundingClientRect();
      const s = strandFor(el.dataset.agent);
      s.y = r.top - b.top + r.height / 2;
      s.x1 = r.right - b.left;
      bottom = Math.max(bottom, s.y);
    }
    const mark = box.querySelector('.sw-status');
    if (mark) { const r = mark.getBoundingClientRect(); endTo = r.top - b.top + Math.min(r.height / 2, 20); }
    else endTo = bottom + 26;
    if (end == null || kind === 'still' || isCalm()) end = endTo;
  }

  function strandFor(id) {
    let s = strands.get(id);
    if (!s) {
      s = { y: 0, x1: 0, born: performance.now(), order: strands.size, plucks: [], seen: 0, doneAt: null, status: null };
      strands.set(id, s);
    }
    return s;
  }

  // What happened since the last look: a new tool call plucks the string, a
  // finished agent sends its result home. Things from before we were watching don't.
  function notice(view, now) {
    const fresh = now - born > 250;
    for (const [id, s] of strands) {
      const a = view.agents[id];
      if (!a) continue;
      const steps = a.tools.length + a.tools.filter((t) => t.state !== 'running').length + (a.startedAt ? 1 : 0);
      if (steps > s.seen) { if (fresh) s.plucks.push(now); s.seen = steps; }
      s.plucks = s.plucks.filter((t) => now - t < 1800);
      const over = a.status === 'done' || a.status === 'failed' || a.status === 'stopped';
      if (over && s.doneAt == null) {
        s.doneAt = fresh && kind === 'live' ? now : LONG_AGO;
        if (s.doneAt > 0 && a.status === 'done') flare = Math.max(flare, now + 780);
      }
      s.status = a.status;
    }
  }

  const point = [0, 0, 0, 0];
  // The way from the question to the rail: down, across, down again.
  const S = 44;                      // where the rail begins
  let curve = [];
  let curveFor = 0;
  function buildCurve() {
    if (curveFor === size.w) return;
    curveFor = size.w;
    curve = [];
    const p = [[size.w - 30, -top], [size.w - 30, 26], [railX, -34], [railX, S - 14]];
    let len = 0;
    let px = p[0][0];
    let py = p[0][1];
    const n = Math.max(24, Math.round(size.w / 6));
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const u = 1 - t;
      const at = (k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k];
      const d = (k) => 3 * u * u * (p[1][k] - p[0][k]) + 6 * u * t * (p[2][k] - p[1][k]) + 3 * t * t * (p[3][k] - p[2][k]);
      const x = at(0);
      const y = at(1);
      const dx = d(0);
      const dy = d(1);
      const l = Math.hypot(dx, dy) || 1;
      len += Math.hypot(x - px, y - py);
      px = x; py = y;
      curve.push([x, y, -dy / l, dx / l, len]);
    }
  }

  // Sample points of the whole cord: [x, y, normal x, normal y, distance].
  function spine() {
    const pts = [];
    if (kind === 'tail') {            // a short piece lying in front of the line of text
      for (let x = 0; x <= 30; x += 2) pts.push([x, end, 0, 1, x]);
      return { pts, railFrom: end, railAt: 0, length: 30 };
    }
    let from = kind === 'live' ? S - 14 : Math.max(0, Math.min(...[...strands.values()].map((s) => s.y)) - 46);
    let len = 0;
    if (kind === 'live') { buildCurve(); pts.push(...curve); len = curve[curve.length - 1][4]; }
    from = Math.min(from, end - 1);
    for (let y = from; y < end; y += 5) pts.push([railX, y, -1, 0, len + (y - from)]);
    pts.push([railX, end, -1, 0, len + (end - from)]);
    return { pts, railFrom: from, railAt: len, length: len + (end - from) };
  }

  // Threads wound round each other. The further back a piece lies the dimmer it is,
  // and those in front cut a thin gap into what they pass over.
  const K = TAU / 88;
  const DEPTHS = [0.4, 0.58, 0.82, 1];
  function wind(pts, threads, width, alpha) {
    const pieces = threads.map((th) => {
      const paths = DEPTHS.map(() => new Path2D());
      const over = new Path2D();
      const pen = [-1, -1, -1, -1, -1];     // where each path was left, to join up neighbours
      let px = 0;
      let py = 0;
      let before = false;
      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        const s = p[4];
        if (s < th.from || s > th.to) { before = false; continue; }
        const angle = s * K - spin + th.phase;
        const depth = Math.cos(angle);
        const breath = 0.8 + 0.2 * Math.sin(s * 0.0125 - spin * 0.4 + th.phase);
        const wide = p[2] === -1 ? Math.min(th.amp, 6) : th.amp;      // slimmer beside the rows
        const off = Math.sin(angle) * wide * breath * smooth(0, th.easeIn, s - th.from) * smooth(0, th.easeOut, th.to - s);
        const x = p[0] + p[2] * off;
        const y = p[1] + p[3] * off;
        if (before) {
          const level = depth < -0.5 ? 0 : depth < 0 ? 1 : depth < 0.5 ? 2 : 3;
          if (pen[level] !== i - 1) paths[level].moveTo(px, py);
          paths[level].lineTo(x, y);
          pen[level] = i;
          if (depth > 0.1) { if (pen[4] !== i - 1) over.moveTo(px, py); over.lineTo(x, y); pen[4] = i; }
        }
        px = x; py = y; before = true;
      }
      return { th, paths, over };
    });
    const stroke = (level) => {
      for (const { th, paths } of pieces) {
        ctx.globalAlpha = alpha * DEPTHS[level];
        ctx.strokeStyle = th.color;
        ctx.stroke(paths[level]);
      }
    };
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    stroke(0);
    stroke(1);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    ctx.lineWidth = width + 2;
    for (const { over } of pieces) ctx.stroke(over);
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = width;
    stroke(2);
    stroke(3);
    ctx.globalAlpha = 1;
  }

  function light(x, y, color, radius, alpha) {
    if (alpha <= 0.01) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, clear(color));
    ctx.globalAlpha = alpha * colors.glow;
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;
  }
  function dot(x, y, r, color, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const R = 25;                      // the bend from the rail into a row
  const bend = (y, down, t) => {      // t: 0 on the rail, 1 on the row
    const u = 1 - t;
    const y0 = y + (down ? R : -R);
    point[0] = u * u * u * railX + 3 * u * u * t * railX + 3 * u * t * t * (railX + R * 0.4) + t * t * t * (railX + R);
    point[1] = u * u * u * y0 + 3 * u * u * t * mix(y0, y, 0.62) + 3 * u * t * t * y + t * t * t * y;
    return point;
  };

  function drawStrand(id, s, view, now, reel, longest, calm) {
    const a = view.agents[id];
    if (!a) return;
    const color = colors.hue.get(id) || colors.lead[0];
    const xa = railX + R;
    const shown = kind === 'still' ? outCubic((now - born - s.order * 60) / 620) : outCubic((now - s.born - (s.order % 4) * 90) / 680);
    if (shown <= 0) return;
    const spent = (t) => (kind === 'still' ? 0.06 + 0.94 * (t / longest) : 0.05 + 0.95 * (1 - 1 / (1 + t / 13000)));
    const age = !a.startedAt ? 0 : a.ms ?? (a.endedAt ? a.endedAt - a.startedAt : Date.now() - toLocalTime(a.startedAt));
    const back = calm ? 0 : reel * reel * reel;
    const xh = mix(xa + 4, s.x1, spent(Math.max(0, age)) * (calm ? 1 : shown)) * (1 - back) + xa * back;
    const running = a.status === 'running';

    const shake = (x) => {
      if (calm || xh - xa < 12) return 0;
      const u = (x - xa) / (xh - xa);
      const hold = Math.sin(Math.PI * clamp(u));
      let y = running ? Math.sin(x * 0.085 - now * 0.0052 + s.order) * 1.15 * hold : 0;
      for (const at of s.plucks) {
        const t = now - at;
        y += 6.5 * Math.exp(-t / 380) * Math.sin(u * Math.PI * 3) * Math.cos(t * 0.034);
      }
      return y;
    };

    // The strand itself
    const path = new Path2D();
    path.moveTo(railX, s.y - R);
    for (let i = 1; i <= 8; i += 1) { bend(s.y, false, i / 8); path.lineTo(point[0], point[1]); }
    for (let x = xa + 5; x < xh; x += 5) path.lineTo(x, s.y + shake(x));
    path.lineTo(xh, s.y);
    const over = s.doneAt != null;
    const failed = a.status === 'failed';
    const since = over ? now - s.doneAt : 0;
    ctx.lineJoin = 'round';
    ctx.lineCap = failed ? 'butt' : 'round';
    ctx.lineWidth = over ? 1.75 : 2.1;
    ctx.strokeStyle = failed ? colors.bad : color;
    ctx.globalAlpha = (over ? 0.8 : a.startedAt ? 1 : 0.5) * (1 - back);
    if (failed) ctx.setLineDash([3, 6]);
    ctx.stroke(path);
    ctx.setLineDash([]);

    // Its way home, once there is a result
    if (over && a.status === 'done') {
      const home = outCubic((since - 380) / 420);
      if (home > 0) {
        const p = new Path2D();
        bend(s.y, true, 1);
        p.moveTo(point[0], point[1]);
        for (let i = 1; i <= 8; i += 1) { bend(s.y, true, 1 - (i / 8) * home); p.lineTo(point[0], point[1]); }
        ctx.stroke(p);
      }
    }
    ctx.globalAlpha = 1;

    // Knots: tool calls
    if (a.startedAt) {
      for (const t of a.tools) {
        if (!t.at) continue;
        const x = mix(xa + 4, s.x1, spent(Math.max(0, t.at - a.startedAt)));
        if (x > xh - 3 && !over) continue;
        const kx = Math.min(x, xh);
        const y = s.y + shake(kx);
        const c = t.state === 'failed' ? colors.bad : color;
        ctx.globalCompositeOperation = 'destination-out';
        dot(kx, y, 4.6, '#000', 1 - back);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1 - back;
        ctx.strokeStyle = c;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(kx, y, 2.6, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    // The moving end, or where it stopped
    if (!over && a.startedAt) {
      const pulse = calm ? 0.8 : 0.72 + 0.28 * Math.sin(now * 0.005 + s.order);
      light(xh, s.y, color, 17, pulse);
      dot(xh, s.y, 3, color);
    } else if (over && !failed) dot(xh, s.y, 2.6, color, (1 - back) * 0.9);

    // The result, running back to the lead
    if (over && since < 900 && a.status === 'done') {
      const across = xh - xa;
      const arc = R * 1.5;
      const total = across + arc + Math.max(0, end - s.y - R);
      const head = inOut(since / 820) * total;
      for (let i = 0; i < 16; i += 1) {
        const d = head - i * 5;
        if (d < 0) break;
        let x = railX;
        let y;
        if (d < across) { x = xh - d; y = s.y; }
        else if (d < across + arc) { bend(s.y, true, 1 - (d - across) / arc); [x, y] = point; }
        else y = Math.min(end, s.y + R + (d - across - arc));
        if (i === 0) light(x, y, color, 20, 1);
        dot(x, y, 3.4 - i * 0.18, color, (1 - i / 16) * (1 - smooth(780, 900, since)));
      }
    }
  }

  function draw(now) {
    if (!size.w || !box.isConnected) return;   // the page can be left during warmUp()
    const view = store.get();
    const calm = isCalm();
    const dt = Math.min(64, now - (last || now));
    last = now;
    notice(view, now);
    if (strands.size && ![...strands.keys()].every((id) => colors?.hue.has(id))) colors = null;
    if (!colors) paintColors();

    const to = moodOf(view);
    if (!mood || calm) mood = { ...to };
    else for (const k of Object.keys(mood)) mood[k] = mix(mood[k], to[k], 1 - Math.exp(-dt / 260));
    if (!calm) { spin += mood.speed * dt * 0.001; end = mix(end, endTo, 1 - Math.exp(-dt / 110)); if (Math.abs(end - endTo) < 0.3) end = endTo; }
    const reel = reelAt == null ? 0 : clamp((now - reelAt) / 400);

    ctx.setTransform(size.dpr, 0, 0, size.dpr, BLEED.x * size.dpr, top * size.dpr);
    ctx.clearRect(-BLEED.x, -top, size.w + BLEED.x * 2, size.h + top + BLEED.bottom);

    const { pts, railFrom, railAt, length } = spine();
    const drawn = kind === 'still' ? 1 : outCubic((now - start) / 900);
    const front = kind === 'live' ? length * drawn : length;
    const tailAt = length * inOut(reel);
    const atY = (y) => railAt + (y - railFrom);

    const threads = colors.lead.map((color, i) => ({ color, phase: (i * TAU) / 3, amp: kind === 'still' ? 4.6 : mood.amp, from: tailAt, to: front, easeIn: kind === 'live' ? 150 : 10, easeOut: kind === 'tail' ? 10 : 26 }));
    // A result that has come back is wound in from there on, so the cord picks up
    // the colours of everyone who helped. Three at a time; more turns to noise.
    const returned = [...strands].filter(([id, s]) => s.y && s.doneAt != null && view.agents[id]?.status === 'done').sort((a, b) => a[1].y - b[1].y);
    returned.forEach(([id, s], i) => {
      const since = now - s.doneAt;
      if (since < 520) return;
      const until = returned[i + 3] ? returned[i + 3][1].y : end;
      const reach = mix(s.y + R, until, inOut((since - 520) / 420));
      threads.push({ color: colors.hue.get(id), phase: 1.05 + (i % 3) * (TAU / 3), amp: 6, from: Math.max(tailAt, atY(s.y + R)), to: Math.min(front, atY(reach)), easeIn: 18, easeOut: 24 });
    });
    if (mood.cut > 0.02 && kind !== 'still') {
      // The connection is gone: the cord parts in the middle.
      const middle = kind === 'live' ? railAt * 0.5 : length * 0.5;
      const gap = (kind === 'live' ? 34 : 5) * mood.cut;
      const halves = threads.flatMap((t) => [{ ...t, to: Math.min(t.to, middle - gap), easeOut: 4 }, { ...t, from: Math.max(t.from, middle + gap), easeIn: 4 }]);
      wind(pts, halves.filter((t) => t.to > t.from), 1.9, mood.alpha);
    } else wind(pts, threads, kind === 'still' ? 1.6 : 1.9, kind === 'still' ? 0.95 : mood.alpha);

    const longest = Math.max(1000, ...Object.values(view.agents).map((a) => a.ms ?? 0));
    for (const [id, s] of strands) if (s.y) drawStrand(id, s, view, now, reel, longest, calm);

    // The point of light: where the lead is now.
    if (kind !== 'still') {
      let tip = null;
      for (const p of pts) { if (p[4] > front) break; tip = p; }
      if (tip) {
        const burst = now - flare;
        const extra = burst > 0 && burst < 700 ? Math.sin((burst / 700) * Math.PI) : 0;
        const beat = calm ? 0.8 : 0.75 + 0.25 * Math.sin(now * 0.0042);
        const a = (1 - smooth(0, 0.3, reel)) * mix(1, 0.45, mood.cut);   // the first word takes the light over
        light(tip[0], tip[1], colors.lead[1], (kind === 'tail' ? 13 : 20) + extra * 14, a * beat);
        dot(tip[0], tip[1], 3.8 + extra * 1.6, colors.lead[0], a);
      }
    }
  }

  // Drawn at most 120 times a second, 60 on slower machines, whatever the screen does.
  const gap = getTier() === 'high' ? 7.5 : 15.5;
  const playing = () => (kind === 'still' ? performance.now() - born < 1100 : true);
  function frame(now) {
    raf = 0;
    if (now - last >= gap) draw(now);
    if (playing()) raf = requestAnimationFrame(frame);
  }
  const redraw = () => { if (!raf) draw(performance.now()); };

  const resized = new ResizeObserver(() => { measure(); draw(performance.now()); });
  resized.observe(box);
  const themed = new MutationObserver(() => { colors = null; redraw(); });
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  let off = () => {};
  let clock = 0;
  measure();
  if (isCalm()) {
    // No loop: drawn again when something happened, and as time passes.
    off = store.subscribe(redraw);
    if (kind !== 'still') clock = setInterval(redraw, 1000);
    draw(performance.now());
  } else {
    draw(performance.now());
    raf = requestAnimationFrame(frame);
  }

  return {
    // The strands are wound back in, and what is left runs off into the answer.
    reel() { if (reelAt == null) reelAt = performance.now(); },
    destroy() {
      cancelAnimationFrame(raf);
      clearInterval(clock);
      resized.disconnect();
      themed.disconnect();
      off();
    },
  };
}
