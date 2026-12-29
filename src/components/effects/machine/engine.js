// The live card: one renderer, one fixed canvas, one clock. The page tells it
// where the sections are and what the visitor does; it draws and reports back
// where the labels belong.
import { Euler, LinearSRGBColorSpace, Matrix4, NoToneMapping, PCFSoftShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { breathe } from '../afterPaint';
import { precompile } from '../precompile';
import { blueprint } from './blueprint';
import { buildCard } from './card';
import { CUES, shotAt } from './cues';
import { createFilm } from './film';
import { live, makeFinishes } from './finishes';
import { LABELS } from './labels';
import { bakeStudio, lamps } from './studio';

const UP = new Vector3(0, 1, 0);
const FOV = 24, BEAT = 1.2;       // BEAT: seconds of machine time between two pulses
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => { const c = clamp(t); return c * c * c * (c * (c * 6 - 15) + 10); };
const rad = Math.PI / 180;

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const rgb = (channels) => { const [r, g, b] = channels.split(/[\s,]+/).map(Number); return [r / 255, g / 255, b / 255]; };

export async function createEngine({ canvas, veil, theme, phone, shadows, sound, onLabels, onHold, onPower, onLost, gone = () => false }) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = false; // asking for the log would force a blocking link
  renderer.outputColorSpace = LinearSRGBColorSpace; // film.js does the tone curve and the colour space
  renderer.toneMapping = NoToneMapping;
  renderer.autoClear = false;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setClearColor(0, 0);

  const scene = new Scene(), camera = new PerspectiveCamera(FOV, 1, 60, 6000), spot = new Vector3();
  await breathe();
  let studio = bakeStudio(renderer, theme);
  scene.environment = studio.texture;
  const finishes = makeFinishes();
  await breathe();
  const film = createFilm(renderer);
  const { card, parts, rotors, triangles, dispose: disposeCard } = await buildCard(finishes, gone);
  const { key, glow } = lamps(shadows ? (phone ? 1024 : 2048) : 0);
  const partOf = (id) => parts.find((p) => p.id === id);
  if (!gone()) { glow.position.set(0, 0, 16); partOf('chip').group.add(glow); }
  scene.add(card, key, key.target);

  // ── State ──
  let raf = 0, last = 0, dead = false, seen = false, marks = CUES.map((_, i) => i), size = { w: 1, h: 1 }, kind = 'shot';
  let time = 0, spin = 0, beat = 0, lastBeat = 0, power = 0, on = false, touched = false, hold = 0, holding = false, open = 0, openUntil = 0;
  let front = 0, fill = 0, ink = 0, inkTo = 0, wanted = false, drawn = null, arrive = 0, shot = null, apartNow = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }, turned = new Euler(), matrix = new Matrix4();
  const places = new Float32Array(LABELS.length * 2);
  let ratio = 1, cap = 2, slow = 0, spent = 0, before = Infinity, steady = false, preparing = null, woke = 0;

  // ── Colours of the site ──
  const colour = (c, name) => c.set(css(name));
  function paint(next) {
    if (next !== theme) {
      theme = next;
      studio.dispose();
      studio = bakeStudio(renderer, theme);
      scene.environment = studio.texture;
    }
    colour(live.uAmber.value, '--cat-ai'); colour(live.uRose.value, '--rose'); colour(live.uFuchsia.value, '--fuchsia');
    const paper = rgb(css('--bg-c')), dark = theme !== 'light', { look } = film;
    look.uPaper.value.setRGB(...paper, LinearSRGBColorSpace);
    look.uPool.value.setRGB(...(dark ? [0.094, 0.07, 0.092] : [0.02, 0.02, 0.024]), LinearSRGBColorSpace);
    look.uInk.value.setRGB(...rgb(css('--accent-c')), LinearSRGBColorSpace);
    look.uShade.value = dark ? 0 : 0.3;
    look.uGrain.value = dark ? 0.03 : 0.022;
    key.intensity = dark ? 1.5 : 2.2;
    drawn?.paint(rgb(css('--surface-1-c')), rgb(css(dark ? '--accent-c' : '--accent-words-c')));
    wake();
  }

  // ── Where everything is ──
  function lift(part, apart, spread, gap) {
    const t = ease((apart - (1 - part.order) * 0.42) / 0.58);
    const [x, y, z] = part.lift, high = z > 20 ? spread : 1;
    part.group.position.set(x * t, y * t, Math.max(z * t * high, part.gap * gap));
    if (part.out !== t > 0.5) { if (part.out !== undefined) sound.part(part.order); part.out = t > 0.5; }
  }

  function frameShot(s) {
    const [mw, mh] = s.fit, [cx, cy, bw, bh] = s.box, k = 2 * Math.tan((FOV * rad) / 2), aspect = size.w / size.h;
    const far = Math.max(mh / (k * bh), mw / (k * aspect * bw));
    const polar = (s.polar + open * 9 + pointer.y * 2) * rad, turn = (s.turn + pointer.x * 3) * rad, [x, y, z] = s.look;
    spot.set(x, z + open * 26, -y);
    camera.position.set(spot.x + far * Math.sin(polar) * Math.sin(turn), spot.y + far * Math.cos(polar), spot.z + far * Math.sin(polar) * Math.cos(turn));
    camera.lookAt(spot);
    camera.setViewOffset(size.w, size.h, (0.5 - cx) * size.w, (0.5 - cy) * size.h, size.w, size.h);
    film.look.uAt.value.set(cx, 1 - cy);
  }

  const point = new Vector3();
  function placeLabels() {
    LABELS.forEach(({ id, at }, i) => {
      point.set(...at).applyMatrix4(partOf(id).group.matrixWorld).project(camera);
      places[i * 2] = (point.x * 0.5 + 0.5) * size.w;
      places[i * 2 + 1] = (0.5 - point.y * 0.5) * size.h;
    });
    const [from, to] = CUES.flatMap((c, i) => (c.in === 'apart' ? [marks[i]] : []));
    onLabels(places, apartNow, shot.spread, clamp((window.scrollY - from) / (to - from)));
  }

  /** Every moving part reads the same clock. */
  function pose(dt, now) {
    const target = shotAt(window.scrollY, marks, kind);
    const k = 1 - Math.exp(-dt * 5.5);
    if (!shot) shot = structuredClone(target);
    for (const [name, to] of Object.entries(target)) {
      if (Array.isArray(to)) to.forEach((v, i) => { shot[name][i] += (v - shot[name][i]) * k; }); else shot[name] += (to - shot[name]) * k;
    }

    // Hold: the ring fills in 1.1 s and falls back faster than it filled.
    if (holding || hold > 0) {
      hold = clamp(hold + (holding ? dt / 1.1 : -dt / 0.3));
      onHold(hold);
      sound.charge(holding ? hold : 0);
      if (hold >= 1) { holding = false; hold = 0; onHold(0); api.setPower(!on, true); }
    }
    const lifted = holding && !on ? ease(hold) : now < openUntil ? 1 : 0;
    open += (lifted - open) * (1 - Math.exp(-dt * (lifted > open ? 9 : 3.2)));
    if (open < 0.0005) open = 0;

    const running = on || (!touched && shot.run > 0.5);
    power += ((running ? 1 : 0) - power) * (1 - Math.exp(-dt * (running ? 1.5 : 0.9)));
    front = running ? Math.min(1, front + dt / 0.9) : Math.max(0, front - dt / 0.5);
    fill = Math.max(running ? front : 0, holding && !on ? hold * 0.98 : Math.max(0, fill - dt / 0.35));

    const step = dt * shot.speed;
    time += step;
    spin += step * power * 1.35 * Math.PI * 2;
    beat = Math.floor(time / BEAT);
    if (beat !== lastBeat) { lastBeat = beat; if (power > 0.6) sound.tick(); }
    sound.frame(power, shot.speed);

    pointer.x += (pointer.tx - pointer.x) * k; pointer.y += (pointer.ty - pointer.y) * k;
    arrive = Math.min(1, arrive + dt / 2.4);
    if (ink !== inkTo) ink = Math.abs(inkTo - ink) < 0.004 ? inkTo : ink + (inkTo - ink) * (1 - Math.exp(-dt * 6));
    apply(Math.sin(now / 4200) * 0.09, Math.floor(now / 42) % 97); // grain changes 24 times a second
  }

  function apply(drift, seed) {
    apartNow = shot.apart;
    for (const p of parts) lift(p, shot.apart, shot.spread, open);
    for (const r of rotors) r.rotation.z = spin * r.userData.turn;

    // The pointer turns the light of the studio, not the card.
    // Once at the start it swings by itself: a glint runs over the metal.
    const come = Math.sin(ease(arrive) * Math.PI) * 0.9;
    // It goes along when the camera walks around, as if the card stood on a turntable.
    const walk = (shot.turn - CUES[0].shot.turn) * rad;
    key.position.set(-190, 460, -180).applyAxisAngle(UP, walk);
    turned.set(pointer.y * 0.32, -pointer.x * 0.8 + drift + come - walk, 0);
    live.uStudio.value.setFromMatrix4(matrix.makeRotationFromEuler(turned));

    live.uTime.value = time; live.uPower.value = power; live.uFront.value = front; live.uFill.value = fill;
    const pulse = 0.75 + 0.45 * Math.exp(-((time / BEAT) % 1) * 3.5), lit = clamp((front - 0.9) * 10) * power;
    finishes.die.emissiveIntensity = lit * pulse * 1.5;
    glow.intensity = lit * pulse * 60;
    glow.color.copy(live.uRose.value).lerp(live.uAmber.value, 0.45);
    film.look.uWipe.value = ink;
    film.look.uSeed.value = seed;
  }

  // ── Drawing ──
  function draw(to) {
    frameShot(shot);
    scene.updateMatrixWorld();
    const { shot: target } = film, edge = Math.round(target.width * ink);
    const part = (x, w, sketch) => {
      if (w <= 0) return;
      target.scissorTest = true;
      target.scissor.set(x, 0, w, target.height);
      renderer.setRenderTarget(target);
      renderer.clear();
      if (sketch) drawn.render(renderer, scene, camera); else renderer.render(scene, camera);
    };
    part(edge, target.width - edge, false);
    part(0, edge, true);
    film.develop(to);
  }

  // Too slow for a while: fewer pixels first, then no shadows, then no bloom, and
  // pictures in the end. A step that changes nothing is the last one: then the
  // screen itself sets the pace, as phones do to save power.
  function watch(ms, now) {
    if (now - woke < 1500 || steady || (preparing && !drawn)) return;
    slow = ms > 25 ? slow + 1 : Math.max(0, slow - 2);
    spent = slow ? spent + Math.min(ms, 400) : 0; // one long pause is no slow device
    if (slow < 30 && (slow < 10 || spent < 1500)) return;
    const mean = spent / slow;
    slow = spent = 0; woke = now;
    if (mean < 25) return;
    if (mean > before * 0.93 && mean < 50) { steady = true; return; }
    before = mean;
    const far = mean > 150, { uBloom } = film.look; // far too slow: all steps at once
    if (ratio > 1 && !far) { cap = Math.max(1, ratio * 0.78); resize(size.w, size.h); }
    else if (key.castShadow && !far) key.castShadow = false;
    else if (uBloom.value && !far) uBloom.value = 0;
    else if (ratio > 0.7) { key.castShadow = false; uBloom.value = 0; cap = 0.7; resize(size.w, size.h); }
    else onLost();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const ms = now - last;
    if (ms < 5) return; // 240 Hz screens: every other frame is plenty
    last = now;
    pose(Math.min(0.05, ms / 1000), now);
    draw();
    veil.style.opacity = shot.veil.toFixed(3);
    placeLabels();
    watch(ms, now);
  }
  function wake() {
    if (raf || dead || !seen || document.hidden) return;
    last = woke = performance.now();
    slow = spent = 0;
    raf = requestAnimationFrame(frame);
  }
  function rest() { cancelAnimationFrame(raf); raf = 0; sound.sleep(); }

  function resize(w, h) {
    size = { w, h };
    kind = w / h < 0.8 ? 'tall' : h < 520 ? 'low' : 'shot';
    camera.aspect = w / h;
    ratio = Math.min(cap, window.devicePixelRatio || 1, phone ? 1.75 : 2, Math.sqrt(5.2e6 / (w * h)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    film.size(w, h, ratio);
  }

  const onVisibility = () => (document.hidden ? rest() : wake());
  const lost = (e) => { e.preventDefault(); rest(); onLost(); };
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', lost);

  const api = {
    resize,
    paint,
    /** Scroll position of every cue, from the sections on the page. */
    setMarks(next) { marks = next; },
    setSeen(v) { seen = v; if (v) wake(); else rest(); },
    aim(x, y) { pointer.tx = x; pointer.ty = y; },
    hold(v) { if (v !== holding) { holding = v; sound.press(v); } },
    setPower(v, show = false) {
      on = v; touched = true;
      sound.power(v);
      if (v && show) openUntil = performance.now() + 2600;
      onPower(v);
    },
    /** The drawing takes a moment to make, so it is made the first time it is asked for. */
    prepareBlueprint() {
      preparing ??= blueprint(card, finishes, gone).then((made) => { drawn = made; woke = performance.now(); if (!dead) paint(theme); });
      return preparing;
    },
    async setBlueprint(v) { wanted = v; if (v) await api.prepareBlueprint(); inkTo = wanted ? 1 : 0; },
    triangles,
    /** One exact picture with nothing behind it, for scripts/machine-stills.mjs. */
    snapshot(state, target) {
      arrive = 1;
      ({ shot, power, front, fill, open, time, spin, ink } = { power: 0, front: 0, fill: 0, open: 0, time: 0.4, spin: 0.3, ink: 0, ...state });
      film.look.uCut.value = 1;
      apply(0, 0);
      draw(target);
      const pixels = new Uint8Array(target.width * target.height * 4);
      renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, pixels);
      return pixels;
    },
    dispose() {
      dead = true;
      rest();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', lost);
      drawn?.dispose();
      disposeCard(); finishes.dispose(); film.dispose(); studio.dispose(); key.shadow.map?.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss(); // hand the context back now, not at the next GC
    },
  };
  if (gone()) { api.dispose(); return null; }
  paint(theme);
  renderer.setRenderTarget(film.shot);
  await precompile(renderer, scene, camera, gone);
  renderer.setRenderTarget(null);
  if (gone()) { api.dispose(); return null; }
  return api;
}
