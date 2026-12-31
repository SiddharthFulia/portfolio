// Runs the walk: which place is on the screen, where the camera is, and how one
// place turns into the next. Scroll is only read; the page moves it.
import { HOUSE, ROOMS } from './rooms';
import { loadView } from './views';
import { DOOR, clamp, covering, distance, doorOpen, entering, fitOf, frame, isTall, leaving, lerp, mix, onScreen, ramp, still } from './camera';
import { createRenderer } from './renderer';
import { BEYOND, FRONT, GROUND, PANES, ROOM } from './shaders';

const FOLLOW = 0.085;   // seconds the camera trails the scroll and the pointer
const WALK = 1.9, TURN = 1.45; // seconds from one room to another
const SHUTTER = 0.034;  // seconds of movement one frame shows
const AIR = [7, 5, 9];  // the block of snowy air around the camera
const roomOf = (id) => ROOMS.find((r) => r.id === id);
const ease = (from, to, dt, tau) => from + (to - from) * (1 - Math.exp(-dt / tau));

// els: { canvas, stage, track, shade, title, spots(): Map of label → element, card() }
// say: { ready, arrived(inside), at(room), moved, failed }
export function createWalk(els, say, { room: startRoom, lite }) {
  const { canvas, stage, track, title, shade } = els;
  const quit = new AbortController(), { signal } = quit;
  let gl = null, raf = 0, dead = false, seen = true, last = 0, time = 20;
  let W = 1, H = 1, top = 0, run = 1, quality = 1;
  let card = null;                    // where the card lies: no labels there
  let p = startRoom ? 1 : 0, speed = 0, inside = !!startRoom;
  let here = startRoom ?? 'lounge';   // the room behind the glass, or the one you are in
  let walk = null;                    // { to, out, way, u, ms, from }
  let look = [0, 0], aim = [0, 0], touched = -1e9;
  let past = false;                   // scrolled on, to the text below
  let slow = 0, counted = 0;
  const views = new Map();            // room id or 'house' → what the renderer draws

  // ── Pictures ──
  const shape = () => (isTall(W, H) ? 'tall' : 'wide');
  const view = (id) => views.get(`${id} ${shape()}`);
  const waiting = new Map();
  const need = (id) => {
    const key = `${id} ${shape()}`;
    if (views.has(key)) return Promise.resolve(views.get(key));
    if (!waiting.has(key)) {
      waiting.set(key, loadView(id === 'house' ? HOUSE : roomOf(id), shape(), gl.upload, () => dead)
        .then((v) => { views.set(key, v); return v; })
        .finally(() => waiting.delete(key)));
    }
    return waiting.get(key);
  };

  // ── Size ──
  const measure = () => {
    W = stage.clientWidth; H = stage.clientHeight;
    top = track.getBoundingClientRect().top + window.scrollY;
    run = els.run();
    const c = els.card();
    card = c && [c.offsetLeft - 14, c.offsetTop - 30, c.offsetLeft + c.offsetWidth + 14, c.offsetTop + c.offsetHeight + 30].map((v, i) => v / (i % 2 ? H : W));
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.75 : 2) * quality;
    const fine = Math.min(1, Math.sqrt((lite ? 1.5e6 : 3.4e6) / (W * H * dpr * dpr)));
    gl?.resize(Math.round(W * dpr * fine), Math.round(H * dpr * fine));
  };

  // ── One place on one of the two targets ──
  // The eye never holds quite still: it follows the pointer, or drifts.
  const sway = (pose) => {
    pose.eye[0] += look[0] * 0.05;
    pose.eye[1] += look[1] * 0.03;
    pose.yaw += look[0] * 0.012;
    return pose;
  };
  const wrap = (v, cam) => { cam.view = v; return cam; };

  // Everything in a room, on its target: the land, the snow, then the room.
  const paintRoom = (slot, v, cam, snow = 1) => {
    const px = canvas.height / H, inner = !!v.plate;
    gl.begin(slot);
    gl.sheet(inner ? BEYOND : GROUND, v, cam, { time });
    gl.particles(v, cam, { time, count: lite ? 420 : 900, size: 16 * px, box: AIR, from: inner ? 3.4 : 0.4, show: snow });
    if (inner) gl.sheet(ROOM, v, cam, { time });
    if (v.flame) gl.particles(v, cam, { time, count: 46, size: 13 * px, box: AIR, flame: v.flame });
    return wrap(v, cam);
  };
  const drawRoom = (slot, id, pose) => {
    const v = view(id);
    const fit = fitOf(covering(frame(v, W, H, true), pose, v.deep[0]), W, H);
    return paintRoom(slot, v, { ...sway(pose), fit });
  };

  const drawHouse = (slot, at, pose = still()) => {
    const out = view('house'), room = view('lounge'), far = HOUSE.far;
    if (!out) return drawRoom(slot, 'lounge', pose); // you came straight to the lounge
    const left = distance(at, far); // how far away the glass still is
    const fOut = frame(out, W, H, false), fIn = room && frame(room, W, H, true), turnIn = ramp(at, 0.5, 1);
    const f = fIn ? { ...mix(fOut, fIn, turnIn), size: fOut.size } : fOut;
    // On the way in you step a little to the side, to the open pane.
    const aside = ramp(at, 0.3, DOOR * 0.94), me = sway(pose);
    const eye = (much, z) => [me.eye[0] + HOUSE.pane[0] * aside * much, me.eye[1] + HOUSE.pane[1] * aside * much, me.eye[2] + z];
    const within = room && at > 0.12 && {
      ...me,
      eye: eye(0.3 * (1 - ramp(at, DOOR * 0.8, 1)), (left - distance(1, far)) * HOUSE.shrink),
      fit: fitOf({ ...f, size: lerp((fOut.size * room.deep[0]) / out.deep[0], fIn.size, turnIn) }, W, H),
    };
    // So near that the pane is wider than the screen: you are in.
    if (within && left < 0.17) return paintRoom(slot, room, within);
    const cam = { ...me, eye: eye(1, left - far), fit: fitOf(f, W, H) }, glass = within ? ramp(at, 0.14, 0.36) : 0;
    if (within) paintRoom(2, room, within);
    gl.begin(slot);
    gl.sheet(GROUND, out, cam, { time });
    gl.sheet(FRONT, out, cam, { time, glass });
    if (within) {
      gl.sheet(PANES, out, cam, { time, glass });
      gl.fill(slot, 2);
    }
    gl.particles(out, cam, { time, count: lite ? 420 : 900, size: 17 * canvas.height / H, box: AIR, show: ramp(left, 0.2, 0.6) });
    return wrap(out, cam);
  };

  // Where the camera is heading on the screen and how fast, for the blur.
  const motion = (cam, was) => {
    if (!was || !cam) return [0.5, 0.5, 0, 0];
    const dt = Math.max(0.008, cam.dt), d = [0, 1, 2].map((i) => (cam.eye[i] - was.eye[i]) / dt);
    const go = -d[2], pan = ((cam.yaw - was.yaw) / dt) * SHUTTER;
    const to = go > 0.05 ? onScreen(cam.view, cam, [0.5 + d[0] / go / 2 / cam.view.deep[0], 0.5, 30]) : null;
    return [to ? clamp(to[0], -1, 2) : 0.5, to ? 1 - clamp(to[1], -1, 2) : 0.5, clamp((go * SHUTTER) / 1.6, -0.18, 0.18), clamp((pan * cam.fit[0]) / 2 / cam.view.deep[0], -0.22, 0.22)];
  };
  const trail = [null, null];
  const blurOf = (slot, cam, dt) => {
    const was = trail[slot], next = { ...cam, dt, eye: [...cam.eye] };
    trail[slot] = next;
    return was && was.view === cam.view ? motion(next, was) : [0.5, 0.5, 0, 0];
  };

  // ── Labels and title move with the picture ──
  const labels = (cam, id, on) => {
    for (const el of els.spots().values()) {
      const at = on && cam.view.id === id && onScreen(cam.view, cam, el.spot.at);
      const under = at && card && at[0] > card[0] && at[0] < card[2] && at[1] > card[1] && at[1] < card[3];
      const ok = at && !under && at[0] > 0.02 && at[0] < 0.98 && at[1] > 0.1 && at[1] < 0.94;
      if (el.shown !== !!ok) { el.shown = !!ok; el.style.visibility = ok ? 'visible' : 'hidden'; }
      el.wide ??= el.offsetWidth;
      const x = at && at[0] * W, left = ok && (x + el.wide > W + 14 || (el.spot.apart && isTall(W, H) && x > el.wide - 22)); // no room for the words on the right, or a neighbour there
      if (ok && el.left !== left) { el.left = left; el.classList.toggle('lodge-spot--left', left); }
      if (ok) el.style.transform = `translate3d(${(at[0] * W).toFixed(1)}px, ${(at[1] * H).toFixed(1)}px, 0)`;
    }
  };

  // ── Every frame ──
  const step = (now) => {
    raf = requestAnimationFrame(step);
    const real = (now - (last || now - 16)) / 1000, dt = Math.min(real, 0.05);
    last = now;
    time += dt;
    // A turned phone needs the other cut of each picture: until it is there, the
    // last frame stays.
    const shown = walk ? [walk.from, walk.to] : [inside ? here : 'house'];
    if (!shown.every(view)) return;

    const at = (window.scrollY - top) / run, goal = clamp(at), before = p;
    past = at > 1 + (H * 0.7) / run;
    p = Math.abs(goal - p) < 0.0004 ? goal : ease(p, goal, dt, FOLLOW);
    speed = (p - before) / dt;

    const idle = now - touched > 2600; // no pointer: the view drifts by itself
    const drift = [Math.sin(time * 0.31) * 0.55, Math.sin(time * 0.23 + 1) * 0.5];
    look = look.map((v, i) => ease(v, idle ? drift[i] : aim[i], dt, idle ? 1.4 : 0.32));

    let a, b = null, door = [0.5, 0.5, 0];
    if (walk) {
      walk.u = Math.min(1, walk.u + dt / walk.ms);
      const { u, way, to, from } = walk, open = doorOpen(u);
      const tan = view(from).deep[0];
      if (open < 1) {
        const pose = leaving(u, way, tan);
        a = from === 'house' ? drawHouse(0, walk.p, pose) : drawRoom(0, from, pose);
      }
      if (open > 0) b = to === 'house' ? drawHouse(1, p, entering(u, way)) : drawRoom(1, to, entering(u, way));
      const goes = a && !way.turn && onScreen(a.view, a, way.at);
      door = [goes ? clamp(goes[0], 0, 1) : 0.5 + (way.turn ?? 0) * 0.5, goes ? 1 - clamp(goes[1], 0, 1) : 0.5, open];
      if (walk.u >= 1) finish();
    } else if (inside && here !== 'lounge') a = drawRoom(0, here, still());
    else a = drawHouse(0, p);

    gl.show({ a: a ? blurOf(0, a, dt) : [0.5, 0.5, 0, 0], b: b ? blurOf(1, b, dt) : [0.5, 0.5, 0, 0], door, time });
    if (!a) trail[0] = null;
    if (!b) trail[1] = null;

    const calm = !walk && inside && p > 0.985;
    labels(a ?? b, here, calm);
    // On a tall screen the floor ends above the card: it fades into the dark.
    const dim = isTall(W, H) ? ramp(p, 0.5, 0.8) : ramp(p, 0.9, 1);
    if (shade.at !== dim) { shade.at = dim; shade.style.opacity = dim; }
    title(p, !inside || p < 0.5, a && a.view === view('house') ? a : null, { W, H });
    if (!walk) border(goal);
    watch(real);
  };

  // The scroll takes you in, and out again: once the page and the camera, which
  // trails it, have both passed the line.
  const border = (goal) => {
    if (!inside && Math.min(p, goal) > 0.985) { inside = true; here = 'lounge'; say.arrived(true); }
    else if (inside && Math.max(p, goal) < 0.93) {
      inside = false;
      if (here !== 'lounge') go(here, 'house', { turn: 1 });
      here = 'lounge';
      say.arrived(false);
    }
  };

  // Slow frames for two seconds: fewer pixels, twice at most.
  const watch = (real) => {
    if (real > 0.25) return;
    counted++; slow += real;
    if (counted < 100) return;
    if (slow / counted > 0.0215 && quality > 0.6) { quality *= 0.78; measure(); }
    counted = 0; slow = 0;
  };

  const go = (from, to, way) => {
    walk = { from, to, way, u: 0, ms: way.turn ? TURN : WALK, p };
    trail[0] = trail[1] = null;
  };
  const finish = () => {
    if (walk.to !== 'house') { here = walk.to; say.at(here); }
    walk = null;
    trail[0] = trail[1] = null;
    warm();
  };

  // Only the rooms you can walk to from here, one after the other.
  const warm = async () => {
    const next = inside ? Object.keys(roomOf(here).ways) : ['lounge'];
    for (const id of next) { if (dead) return; await need(id).catch(() => {}); }
  };

  // ── What the page asks for ──
  const api = {
    // Walk to a room, from wherever you are.
    async enter(id) {
      if (!gl) return;
      if (inside && here === id && !walk) { say.at(id); return; }
      const [to] = await Promise.all([need(id), need('lounge')]);
      if (dead || !to) return;
      if (walk) finish();
      const from = inside ? here : 'house';
      if (from === id) { say.at(id); return; }
      const way = from === 'house' ? { at: HOUSE.door } : roomOf(from).ways[id] ?? { turn: 1 };
      go(from, id, way);
      if (from === 'house') { p = 1; inside = true; }
    },
    // Out of the house again, onto the snow.
    leave() {
      if (walk) finish();
      if (inside && here !== 'lounge') go(here, 'house', { turn: -1 });
      inside = false; here = 'lounge';
    },
    measure,
    get inside() { return inside; },
    get walking() { return !!walk; },
    destroy() {
      dead = true;
      quit.abort();
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      gl?.drop();
    },
  };

  // ── Listening ──
  const wake = () => {
    cancelAnimationFrame(raf);
    last = 0; counted = 0; slow = 0;
    if (seen && !document.hidden && gl && !dead) raf = requestAnimationFrame(step);
  };
  const ro = new ResizeObserver(() => {
    const was = shape(), way = run;
    measure();
    // A turned phone has a longer or shorter way: you still stand in your room.
    if (inside && !past && run !== way) { say.moved(); p = 1; }
    if (gl && shape() !== was) Promise.all([need('house'), need('lounge'), need(here)]).catch(() => {});
  });
  const io = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; past ||= !seen; wake(); });
  document.addEventListener('visibilitychange', wake, { signal });
  window.addEventListener('pointermove', (e) => {
    if (!seen) return;
    touched = performance.now();
    aim = [clamp((e.clientX / W) * 2 - 1, -1, 1), clamp(1 - (e.clientY / H) * 2, -1, 1)];
  }, { passive: true, signal });
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null || !lite) return;
    const [x, y] = Math.abs(window.orientation ?? 0) === 90 ? [e.beta, e.gamma] : [e.gamma, e.beta - 40];
    if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
    touched = performance.now();
    aim = [clamp(x / 22, -1, 1), clamp(y / 30, -1, 1)];
  }, { passive: true, signal });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!dead) say.failed(); }, { signal });

  (async () => {
    measure();
    gl = await createRenderer(canvas, { flakes: lite ? 420 : 900, gone: () => dead });
    if (!gl) { if (!dead) say.failed(); return; }
    measure();
    await Promise.all(startRoom ? [need(startRoom), need('lounge')] : [need('house')]);
    if (dead) return;
    ro.observe(stage); ro.observe(track); io.observe(stage);
    wake();
    say.ready();
    if (startRoom) await need('house');
    warm();
  })().catch(() => { if (!dead) say.failed(); });

  return api;
}
