// Painting for the swarm: one 2D canvas, colours read from the site's tokens.

const HUES = ['--accent-c', '--rose', '--fuchsia', '--cat-eng', '--cat-sim', '--cat-game'];
const TAU = Math.PI * 2;
const MONO = '"Geist Mono", ui-monospace, monospace';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgba = (c, a = 1) => `rgb(${c[0]} ${c[1]} ${c[2]} / ${a})`;
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

export function readPalette(el) {
  const css = getComputedStyle(el);
  const get = (n) => { const v = css.getPropertyValue(n).trim(); return v.startsWith('#') ? hex(v) : v.split(/\s+/).map(Number); };
  const ink = get('--ink-1-c'), light = el.closest('[data-theme]')?.dataset.theme === 'light';
  return {
    light, ink, ink2: get('--ink-2-c'), ink3: get('--ink-3-c'), bg: get('--bg-c'), surface: get('--surface-1-c'),
    accent: get('--accent-c'), accentInk: get('--accent-ink-c'),
    tint: light ? mix(get('--surface-1-c'), get('--cat-ai'), 0.42) : mix(get('--bg-c'), get('--accent-c'), 0.24),
    seen: light ? mix(get('--cat-eng'), ink, 0.35) : get('--cat-eng'),
    // Bright hues wash out on paper, so lean them towards the ink there.
    hues: HUES.map((n) => (light && n !== '--accent-c' ? mix(get(n), ink, 0.28) : get(n))),
  };
}

const box = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };

function ghost(g, p, c) { // where a piece in transit is headed
  g.strokeStyle = rgba(c.ink3, c.light ? 0.5 : 0.42); g.lineWidth = 1; g.setLineDash([2, 3]);
  if (p.kind === 'edge') {
    const x = Math.cos(p.ta) * p.L / 2, y = Math.sin(p.ta) * p.L / 2;
    g.beginPath(); g.moveTo(p.tx - x, p.ty - y); g.lineTo(p.tx + x, p.ty + y);
  } else if (p.kind === 'node') { g.beginPath(); g.arc(p.tx, p.ty, p.r, 0, TAU); } else box(g, p.tx - p.bw / 2, p.ty - p.bh / 2, p.bw, p.bh, 4);
  g.stroke(); g.setLineDash([]);
}

function edge(g, p, c, hue) {
  const h = p.L / 2;
  g.lineCap = 'round';
  g.strokeStyle = hue || (p.seen && !p.lit ? rgba(c.seen, 0.75) : rgba(c.ink3, c.light ? 0.6 : 0.62));
  g.lineWidth = 1.75;
  g.beginPath(); g.moveTo(-h, 0); g.lineTo(h, 0); g.stroke();
  if (p.glow > 0.01) { // the answer is drawn along the strut as the troop walks it
    const s = p.flip ? h : -h, e = s + (p.flip ? -1 : 1) * p.L * p.glow;
    g.strokeStyle = rgba(c.accent); g.lineWidth = 3.25;
    g.beginPath(); g.moveTo(s, 0); g.lineTo(e, 0); g.stroke();
  }
}

function weight(g, p, c) {
  if (!p.w || p.state !== 'placed') return;
  const s = p.ta > Math.PI / 2 || p.ta < -Math.PI / 2 ? -1 : 1, off = 8 * s;
  g.fillStyle = p.lit ? rgba(c.accent) : rgba(c.ink2, 0.9);
  g.font = `500 9px ${MONO}`;
  g.fillText(p.w, p.x + Math.sin(p.a) * off, p.y - Math.cos(p.a) * off);
}

function node(g, p, c, hue) {
  const lit = p.glow;
  g.beginPath(); g.arc(0, 0, p.r, 0, TAU);
  g.fillStyle = rgba(mix(c.surface, c.accent, lit)); g.fill();
  g.strokeStyle = hue || (lit > 0.5 ? rgba(c.accent) : p.seen ? rgba(c.seen) : rgba(c.ink2, 0.55));
  g.lineWidth = p.seen && lit < 0.5 ? 2 : 1.4; g.stroke();
  g.fillStyle = rgba(mix(c.ink, c.accentInk, lit));
  g.font = `500 ${p.r < 11 ? 9.5 : 10.5}px ${MONO}`;
  g.fillText(p.text, 0, 0.5);
}

function block(g, p, c, hue) {
  box(g, -p.bw / 2, -p.bh / 2, p.bw, p.bh, 4);
  g.fillStyle = rgba(mix(mix(c.bg, c.ink, c.light ? 0.1 : 0.15), p.top ? c.accent : c.tint, p.glow)); g.fill();
  g.strokeStyle = hue || rgba(mix(c.ink3, c.accent, p.glow), 0.6); g.lineWidth = hue ? 1.6 : 1; g.stroke();
}

function agent(g, a, c) { // a little dart, notched at the back
  g.save(); g.translate(a.x, a.y); g.rotate(a.h);
  g.fillStyle = rgba(c.hues[a.i % c.hues.length]);
  g.beginPath(); g.moveTo(5.6, 0); g.lineTo(-4, 3.7); g.lineTo(-2, 0); g.lineTo(-4, -3.7); g.closePath(); g.fill();
  g.restore();
}

export function paint(g, sim, c) {
  g.clearRect(0, 0, sim.W, sim.H);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const hueOf = (p, a = 1) => (p.by.length && p.moving ? rgba(c.hues[p.by[0].i % c.hues.length], a) : null);

  // What is left in the stock: one tick per piece, stacked above the dock.
  const d = sim.dockAt();
  sim.stock.slice(0, 30).forEach((p, i) => { g.fillStyle = rgba(c.ink3, 0.75 - i * 0.02); g.fillRect(d.x - 12, d.y - 20 - i * 4, p.kind === 'edge' ? 9 : 5, 2); });

  const on = sim.pieces.filter((p) => p.state !== 'stock');
  on.forEach((p) => { if (!p.leaving && (p.state === 'loose' || p.moving) && p.state !== 'placed') ghost(g, p, c); });

  const draw = (p) => {
    const near = p.leaving ? Math.min(1, Math.hypot(p.x - p.tx, p.y - p.ty) / 60) : 1;
    const s = p.show * (0.25 + 0.75 * near) * (1 + Math.sin(p.pop * Math.PI) * 0.16);
    g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(s, s); g.globalAlpha = p.show * near;
    (p.kind === 'edge' ? edge : p.kind === 'node' ? node : block)(g, p, c, p.state === 'held' ? hueOf(p) : null);
    g.restore();
    if (p.pop > 0 && p.kind === 'node') {
      g.strokeStyle = rgba(c.ink, p.pop * 0.35); g.lineWidth = 1;
      g.beginPath(); g.arc(p.x, p.y, p.r + (1 - p.pop) * 12, 0, TAU); g.stroke();
    }
  };
  on.filter((p) => p.kind === 'edge').forEach(draw);
  on.forEach((p) => weight(g, p, c));
  // Pieces on the move pass in front of pieces that are home.
  on.filter((p) => p.kind !== 'edge' && p.state === 'placed').forEach(draw);
  on.filter((p) => p.kind !== 'edge' && p.state !== 'placed').forEach(draw);
  sim.agents.forEach((a) => { if (!a.hide) agent(g, a, c); });
}
