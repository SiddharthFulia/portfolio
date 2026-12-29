// The simulation: a crowd of agents, a queue at the stock, and pieces that
// want to be somewhere. Anything out of place is a job; free agents take the
// nearest one. Building, sorting, repairing and packing up are all that rule.
//
// Inspired by Joel Califa's Swarm, by way of Dhvanil Patel's Swarm Rebuild and
// Sahir Veerancheri's site. Written from scratch; no code or art is shared.
import { SHAPES } from './shapes';

const TAU = Math.PI * 2;
const SPEED = { hop: 460, carry: 270, queue: 330, flock: 205, panic: 470 };
const QUEUE_GAP = 11;
const ease = (k, dt) => 1 - Math.exp(-k * dt);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (a, b) => { const d = (b - a + Math.PI) % TAU; return (d < 0 ? d + TAU : d) - Math.PI; };
// A strut looks the same both ways round, so turn it the short way.
const halfTurn = (a, b) => { const d = turn(a, b); return Math.abs(d) > Math.PI / 2 ? d - Math.sign(d) * Math.PI : d; };

export class Swarm {
  constructor({ count, first = 0, onStatus }) {
    this.onStatus = onStatus || (() => {});
    this.index = first - 1;
    this.t = 0; this.W = 0; this.H = 0;
    this.pieces = []; this.stock = []; this.queue = []; this.dock = null;
    this.pointer = { x: 0, y: 0, on: false, still: 9 };
    this.agents = Array.from({ length: count }, (_, i) => ({
      i, x: 0, y: 0, vx: 0, vy: 0, h: 0, r: Math.random(), state: 'idle', job: null, end: 0, g: 0, panic: 0, fx: 0, fy: 0, wait: 0,
    }));
  }

  resize(W, H) {
    const first = !this.W, sx = W / (this.W || W), sy = H / (this.H || H);
    this.W = W; this.H = H;
    this.m = { W, H, x: 26, w: W - 52, y: 42, h: H - 42 - 40 };
    if (first) {
      this.agents.forEach((a, i) => { // open on a ring, the way the original does
        const th = (i / this.agents.length) * TAU, R = Math.min(W, H) * 0.3;
        a.x = W / 2 + Math.cos(th) * R; a.y = H / 2 + Math.sin(th) * R; a.h = th + Math.PI / 2;
      });
      this.next();
      // Half of the first shape is already standing, so the page opens on something
      // you can recognise and the crew finishes it.
      this.stock.splice(0, Math.ceil(this.stock.length / 2)).forEach((p) => { p.state = 'placed'; p.x = p.tx; p.y = p.ty; p.a = p.ta; });
      this.report();
      return;
    }
    this.agents.forEach((a) => { a.x *= sx; a.y *= sy; });
    this.pieces.forEach((p) => {
      if (!p.leaving) this.shape.place(p, this.m);
      if (p.state === 'placed') { p.x = p.tx; p.y = p.ty; p.a = p.ta; } else { p.x *= sx; p.y *= sy; }
    });
  }

  dockAt() { return { x: 20, y: this.H - 14 }; }
  // Struts stand upright in the rack, so both ends can be reached.
  rack(p) { const d = this.dockAt(); return p.kind === 'edge' ? { x: d.x, y: d.y - p.L / 2, a: -Math.PI / 2 } : { ...d, a: 0 }; }
  spot(i) { return { x: 38 + i * QUEUE_GAP, y: this.H - 13 + Math.sin(this.t * 3 + i * 0.9) * 0.8 }; }

  next() {
    this.index = (this.index + 1) % SHAPES.length;
    this.shape = SHAPES[this.index]();
    this.pieces = this.shape.pieces;
    this.pieces.forEach((p) => this.shape.place(p, this.m));
    this.stock = [...this.pieces];
    this.setPhase('gather');
  }

  setPhase(phase) {
    this.phase = phase; this.pt = 0;
    if (phase === 'build') this.agents.forEach((a) => { a.wait = a.r * 0.6; });
    if (phase === 'clear') {
      this.pieces.forEach((p) => {
        const r = this.rack(p);
        p.leaving = true; p.state = 'loose'; p.idle = 1;
        p.tx = r.x; p.ty = r.y; p.ta = r.a;
      });
    }
    this.report();
  }

  report() {
    const placed = this.pieces.reduce((n, p) => n + (p.state === 'placed'), 0);
    const repairing = this.phase !== 'clear' && this.pieces.some((p) => p.knocked);
    const { shape, phase } = this;
    const label = repairing ? 'Repairing'
      : { gather: 'Up next', build: 'Building', run: shape.run.label, admire: shape.done, clear: 'Packing up' }[phase];
    const key = `${this.index}${label}${phase === 'build' ? placed : ''}`;
    if (key === this.key) return;
    this.key = key;
    this.onStatus({ slug: shape.slug, name: shape.name, label, placed, total: this.pieces.length, counting: phase === 'build' });
  }

  // The calm version: everything built and solved, the crew parked in line.
  settle() {
    this.shape.run.finish();
    this.pieces.forEach((p) => { this.shape.place(p, this.m); p.state = 'placed'; p.x = p.tx; p.y = p.ty; p.a = p.ta; p.show = 1; p.glow = p.lit; });
    this.stock = []; this.dock = null; this.phase = 'admire';
    this.agents.forEach((a, i) => { const s = this.spot(i); a.x = s.x; a.y = this.H - 13; a.h = Math.PI; a.hide = s.x > this.W - 12; });
    this.report();
  }

  /* ── pointer ─────────────────────────────────────────────── */
  leave() { this.pointer.on = false; }

  move(x, y, dt) {
    const p = this.pointer;
    const vx = p.on ? (x - p.x) / dt : 0, vy = p.on ? (y - p.y) / dt : 0, v = Math.hypot(vx, vy);
    if (p.on && v > 620) { // a quick swipe knocks pieces loose; a slow one only parts the crowd
      const L = Math.hypot(x - p.x, y - p.y), n = Math.max(1, Math.ceil(L / 14));
      for (let s = 1; s <= n; s++) this.hit(p.x + ((x - p.x) * s) / n, p.y + ((y - p.y) * s) / n, 15, vx * 0.16, vy * 0.16, 120);
      this.scare(x, y, 62);
    }
    if (v > 40 || !p.on) p.still = 0;
    p.x = x; p.y = y; p.on = true;
  }

  burst(x, y) { this.hit(x, y, 78, 0, 0, 430); this.scare(x, y, 130); }

  hit(x, y, R, ix, iy, push) {
    this.pieces.forEach((p) => {
      if (p.state === 'stock' || p.state === 'dock' || p.leaving) return;
      let dx = p.x - x, dy = p.y - y;
      if (p.kind === 'edge') { // nearest point on the strut
        const k = clamp(-(dx * Math.cos(p.a) + dy * Math.sin(p.a)), -p.L / 2, p.L / 2);
        dx += Math.cos(p.a) * k; dy += Math.sin(p.a) * k;
      }
      const d = Math.hypot(dx, dy);
      if (d > R) return;
      const f = push * (1 - (d / R) * 0.6), n = d || 1;
      this.knock(p, ix + (dx / n) * f, iy + (dy / n) * f);
    });
  }

  knock(p, vx, vy) {
    if (p.state === 'loose' && p.idle < 0.12) return;
    const wasPlaced = p.state === 'placed';
    p.by.forEach((a) => { a.job = null; a.state = 'idle'; a.wait = 0.2; });
    p.by = []; p.state = 'loose'; p.idle = 0; p.knocked = true;
    p.vx = clamp(vx, -480, 480) + (Math.random() - 0.5) * 90;
    p.vy = clamp(vy, -480, 480) + (Math.random() - 0.5) * 90;
    p.va = (Math.random() - 0.5) * 9;
    if (p.kind === 'block' && wasPlaced) { // whatever stood on it comes down too
      this.pieces.forEach((q) => { if (q.c === p.c && q.l > p.l && q.state === 'placed') this.knock(q, vx * 0.6, vy * 0.6); });
    }
  }

  scare(x, y, R) {
    this.agents.forEach((a) => {
      const dx = a.x - x, dy = a.y - y, d = Math.hypot(dx, dy) || 1;
      if (d > R) return;
      a.panic = 0.35 + a.r * 0.35; a.fx = dx / d; a.fy = dy / d;
    });
  }

  /* ── jobs ────────────────────────────────────────────────── */
  ready(p) { // a block needs the one below it
    if (p.kind !== 'block' || p.leaving || p.l === 0) return true;
    return this.pieces.some((q) => q.c === p.c && q.l === p.l - 1 && q.state === 'placed');
  }

  take(p, crew) {
    p.by = crew; p.state = 'held'; p.moving = false;
    crew.forEach((a, end) => { a.state = 'fetch'; a.job = p; a.end = end; a.g = Math.atan2(p.y - a.y, p.x - a.x); });
  }

  assign() {
    // Out in the field: the nearest free agents go, lowest blocks first.
    const jobs = this.pieces.filter((p) => p.state === 'loose' && p.idle > 0.3);
    if (jobs.length) {
      const free = this.agents.filter((a) => !a.job && a.panic <= 0);
      jobs.sort((p, q) => (this.phase === 'clear' ? q.l - p.l : p.l - q.l) || 0);
      for (const p of jobs) {
        if (free.length < p.need) break;
        const crew = [];
        for (let n = 0; n < p.need; n++) {
          let best = 0, bd = Infinity;
          free.forEach((a, i) => { const d = (a.x - p.x) ** 2 + (a.y - p.y) ** 2; if (d < bd) { bd = d; best = i; } });
          crew.push(free.splice(best, 1)[0]);
        }
        this.take(p, crew);
      }
    }
    // At the stock: first in line, first served.
    this.queue = this.queue.filter((a) => a.state === 'queue');
    if (!this.dock && this.stock.length && this.phase === 'build') {
      const p = this.stock.shift();
      this.dock = p; p.state = 'dock'; p.show = 0; p.idle = 0;
      Object.assign(p, this.rack(p));
    }
    const p = this.dock;
    if (p && p.idle > 0.05 && this.queue.length >= p.need) {
      const crew = this.queue.slice(0, p.need), s = this.spot(0);
      if (crew.every((a) => Math.hypot(a.x - s.x, a.y - s.y) < 34)) { this.queue.splice(0, p.need); this.take(p, crew); this.dock = null; }
    }
    const room = Math.floor((this.W - 60) / QUEUE_GAP);
    if (this.phase === 'build' && (this.stock.length || this.dock)) { // the last strut still needs a pair
      this.agents.forEach((a) => { if (a.state === 'idle' && a.wait <= 0 && a.panic <= 0 && this.queue.length < room) { a.state = 'queue'; this.queue.push(a); } });
    } else if (this.queue.length) { this.queue.forEach((a) => { a.state = 'idle'; }); this.queue = []; }
  }

  grip(a, p) { // where an agent holds its piece
    if (p.kind === 'edge') { const s = (a.end ? 1 : -1) * (p.L / 2 + 3); return { x: p.x + Math.cos(p.a) * s, y: p.y + Math.sin(p.a) * s }; }
    const r = (p.kind === 'node' ? p.r : Math.max(p.bw, p.bh) / 2) + 5;
    return { x: p.x - Math.cos(a.g) * r, y: p.y - Math.sin(a.g) * r };
  }

  /* ── one tick ────────────────────────────────────────────── */
  step(dt) {
    this.t += dt; this.pt += dt; this.pointer.still += dt;
    this.assign();
    this.pieces.forEach((p) => this.stepPiece(p, dt));
    this.agents.forEach((a) => this.stepAgent(a, dt));
    this.stepPhase(dt);
    this.report();
  }

  stepPhase(dt) {
    const whole = this.pieces.every((p) => p.state === 'placed');
    if (this.phase === 'gather' && this.pt > (this.greeted ? 0.7 : 0.35)) { this.greeted = true; this.setPhase('build'); }
    else if (this.phase === 'build' && whole) this.setPhase('run');
    else if (this.phase === 'run' && whole) {
      const lift = (p) => { this.shape.place(p, this.m); p.state = 'loose'; p.idle = 1; p.vx = p.vy = p.va = 0; };
      if (this.shape.run.step(dt, lift)) this.setPhase('admire');
    } else if (this.phase === 'admire') {
      if (!whole) this.pt = Math.min(this.pt, 3);
      else if (this.pt > (this.pointer.on ? 13 : 6)) this.setPhase('clear');
    } else if (this.phase === 'clear' && !this.pieces.length) this.next();
  }

  stepPiece(p, dt) {
    p.show += (1 - p.show) * ease(12, dt);
    p.pop = Math.max(0, p.pop - dt * 2.6);
    p.glow += (p.lit - p.glow) * ease(p.kind === 'edge' ? 40 : 11, dt);
    if (p.state === 'dock') p.idle += dt;
    if (p.state === 'loose') {
      const f = Math.exp(-3.4 * dt);
      p.vx *= f; p.vy *= f; p.va *= f;
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      const half = p.kind === 'edge' ? p.L * 0.4 : 0; // keep most of a strut on the stage
      const mx = 14 + Math.abs(Math.cos(p.a)) * half, my = Math.abs(Math.sin(p.a)) * half;
      if (p.x < mx || p.x > this.W - mx) { p.vx *= -0.5; p.x = clamp(p.x, mx, this.W - mx); }
      if (p.y < 32 + my || p.y > this.H - 30 - my) { p.vy *= -0.5; p.y = clamp(p.y, 32 + my, this.H - 30 - my); }
      if (Math.hypot(p.vx, p.vy) < 90) p.idle += dt;
    }
    if (p.state !== 'held') return;
    if (!p.moving) { p.moving = p.by.every((a) => a.state === 'carry'); if (!p.moving) return; }

    const ok = this.ready(p), tx = p.tx, ty = ok ? p.ty : p.ty - 26;
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
    const top = p.kind === 'edge' ? SPEED.carry * 0.9 : SPEED.carry;
    const v = Math.min(top, d * 5 + 14), bend = Math.sin(this.t * 2 + p.tx) * 0.4 * Math.min(1, d / 130);
    let ux = (dx / d) * v - (dy / d) * v * bend, uy = (dy / d) * v + (dx / d) * v * bend;
    const m = this.shy(p.x, p.y, 58);
    ux += m.x * 330; uy += m.y * 330;
    const k = ease(7, dt);
    p.vx += (ux - p.vx) * k; p.vy += (uy - p.vy) * k;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind !== 'edge') p.y = Math.min(p.y, this.H - 14); // never through the floor
    const da = p.kind === 'edge' ? halfTurn(p.a, p.ta) : turn(p.a, p.ta);
    p.a += da * ease(d < 60 ? 9 : 3.5, dt);
    if (ok && d < 3 && Math.abs(da) < 0.12) this.drop(p);
  }

  drop(p) {
    p.by.forEach((a) => {
      a.job = null; a.state = 'idle'; a.wait = 0;
      a.vx = -Math.cos(a.g) * 120; a.vy = -Math.sin(a.g) * 120 + 40;
    });
    p.by = [];
    if (p.leaving) { this.pieces = this.pieces.filter((q) => q !== p); return; }
    p.state = 'placed'; p.knocked = false; p.pop = 1;
    p.x = p.tx; p.y = p.ty; p.a = p.ta; p.vx = p.vy = p.va = 0;
  }

  // Push away from the pointer. It fades once the pointer rests: they get used to you.
  shy(x, y, R) {
    const q = this.pointer, w = q.on ? clamp(1.6 - q.still, 0, 1) : 0;
    if (!w) return { x: 0, y: 0 };
    const dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy) || 1;
    return d > R ? { x: 0, y: 0 } : { x: (dx / d) * (1 - d / R) * w, y: (dy / d) * (1 - d / R) * w };
  }

  stepAgent(a, dt) {
    a.panic = Math.max(0, a.panic - dt); a.wait -= dt;
    const p = a.job;
    if (a.state === 'carry') { // hold on tight, easing round to push from behind
      if (p.moving && p.kind !== 'edge' && Math.hypot(p.vx, p.vy) > 30) a.g += turn(a.g, Math.atan2(p.vy, p.vx)) * ease(7, dt);
      const g = this.grip(a, p), k = ease(26, dt);
      a.x += (g.x - a.x) * k; a.y += (g.y - a.y) * k; a.vx = p.vx; a.vy = p.vy;
      a.h += turn(a.h, p.moving ? Math.atan2(p.vy, p.vx) : a.g) * ease(9, dt);
      return;
    }
    let ux = 0, uy = 0, k = 8, face = null;
    if (a.panic > 0) { ux = a.fx * SPEED.panic; uy = a.fy * SPEED.panic; k = 12; if (a.state === 'queue') a.state = 'idle'; }
    else if (a.state === 'fetch') {
      const g = this.grip(a, p), dx = clamp(g.x, 8, this.W - 8) - a.x, dy = clamp(g.y, 10, this.H - 8) - a.y;
      const d = Math.hypot(dx, dy) || 1, v = Math.min(SPEED.hop, d * 9 + 20);
      ux = (dx / d) * v; uy = (dy / d) * v; k = 13;
      if (d < 5) a.state = 'carry';
    } else if (a.state === 'queue') {
      const s = this.spot(this.queue.indexOf(a)), dx = s.x - a.x, dy = s.y - a.y, d = Math.hypot(dx, dy) || 1, v = Math.min(SPEED.queue, d * 7);
      ux = (dx / d) * v; uy = (dy / d) * v; k = 10;
      if (d < 7) face = Math.PI + Math.sin(this.t * 5 + a.r * 9) * 0.12;
    } else {
      const walk = this.phase === 'run' && a.i < 6 && this.shape.run.at(a.i * 0.07);
      if (walk) { ux = (walk.x - a.x) * 9; uy = (walk.y - a.y) * 9; const v = Math.hypot(ux, uy); if (v > SPEED.hop) { ux *= SPEED.hop / v; uy *= SPEED.hop / v; } k = 12; }
      else { const f = this.flock(a); ux = f.x; uy = f.y + Math.max(0, 48 - a.y) * 14; k = 6; } // stay under the caption
    }
    if (a.state !== 'fetch') { // personal space, and room for the pointer
      const R = a.state === 'queue' ? 9 : 15;
      for (const b of this.agents) {
        if (b === a) continue;
        const dx = a.x - b.x, dy = a.y - b.y;
        if (Math.abs(dx) > R || Math.abs(dy) > R) continue;
        const d = Math.hypot(dx, dy) || 0.1;
        if (d < R) { ux += (dx / d) * (1 - d / R) * 130; uy += (dy / d) * (1 - d / R) * 130; }
      }
      if (!(this.phase === 'admire' && a.state === 'idle')) { const m = this.shy(a.x, a.y, 54); ux += m.x * 420; uy += m.y * 420; }
    }
    const e = ease(k, dt);
    a.vx += (ux - a.vx) * e; a.vy += (uy - a.vy) * e;
    a.x = clamp(a.x + a.vx * dt, 7, this.W - 7); a.y = clamp(a.y + a.vy * dt, 9, this.H - 7);
    if (face === null && Math.hypot(a.vx, a.vy) > 14) face = Math.atan2(a.vy, a.vx);
    if (face !== null) a.h += turn(a.h, face) * ease(14, dt);
  }

  // Nothing to do: circle the work, bunching into ribbons. When the job is
  // finished they circle the pointer instead, if it is on the stage.
  flock(a) {
    const q = this.pointer, chase = this.phase === 'admire' && q.on;
    const breathe = 1 + Math.sin(this.t * 0.9 + a.r * 1.4) * 0.09, opening = this.phase === 'gather' && !this.greeted;
    const near = chase || opening, cx = chase ? q.x : this.W / 2, cy = chase ? q.y : this.H / 2 + 14;
    const rx = (chase ? 46 : opening ? 66 : this.W / 2 - 34) * breathe, ry = (chase ? 40 : opening ? 66 : this.H / 2 - 36) * breathe;
    const nx = (a.x - cx) / rx, ny = (a.y - cy) / ry;
    // Around the stage the path is a rounded box, so it clears the corners of the work.
    const e = near ? 2 : 3.2, ax = Math.abs(nx), ay = Math.abs(ny), rho = (ax ** e + ay ** e) ** (1 / e) || 0.01;
    let tx = (-Math.sign(ny) * ay ** (e - 1)) / ry, ty = (Math.sign(nx) * ax ** (e - 1)) / rx;
    const tl = Math.hypot(tx, ty) || 1, v = SPEED.flock * (0.86 + a.r * 0.3);
    tx = (tx / tl) * v; ty = (ty / tl) * v;
    const pull = clamp(((rho - 1) * Math.min(rx, ry)) / 34, -1.1, 1.6) * 190, nl = Math.hypot(nx * rx, ny * ry) || 1;
    let x = tx - ((nx * rx) / nl) * pull, y = ty - ((ny * ry) / nl) * pull;
    let n = 0, mx = 0, my = 0;
    for (const b of this.agents) { // follow whoever is just ahead
      if (b === a || b.state !== 'idle') continue;
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 < 2700 && dx * tx + dy * ty > 0) { mx += dx; my += dy; n++; }
    }
    if (n) { x += (mx / n) * 2.4; y += (my / n) * 2.4; }
    return { x, y };
  }
}
