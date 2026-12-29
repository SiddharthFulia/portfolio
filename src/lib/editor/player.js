// Plays the timeline. Pictures and sound come from ordinary media elements, one
// per clip near the playhead, kept in step with one clock. What is drawn and
// what is heard is asked from spec.js; the compositor draws it.
import { EQ, compile, frameAt, sceneAt, soundsOf } from './spec';
import { clamp, near } from './doc';
import { ducking, gainAt, onPeaks } from './sound';
import { overlaySource, onFonts } from './overlays';

const POOL = 14;               // media elements kept at most
const AHEAD = 1.6;             // seconds a clip is made ready before it starts
const FAR = 0.3;               // out of step by more than this: jump
const OFF = 0.025;             // by more than this: run a little faster or slower
const REVERSED_MAX = 900;      // seconds of sound turned around in memory, at most

const now = () => performance.now() / 1000;

export class Player {
  constructor(store) {
    this.store = store;
    this.time = 0;
    this.playing = false;
    this.stalled = false;
    this.volume = 1;
    this.muted = false;
    this.slots = new Map();        // key → slot
    this.idle = [];                // elements without a clip
    this.pictures = new Map();     // url → { image, w, h, ready }
    this.listeners = { time: new Set(), state: new Set(), frame: new Set() };
    this.compositor = null;
    this.raf = 0;
    this.stats = { drawn: 0, late: 0 };
    this.nest = document.createElement('div');
    this.nest.setAttribute('aria-hidden', 'true');
    this.nest.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:0.01;pointer-events:none;z-index:-1';
    document.body.appendChild(this.nest);
    this.offs = [
      store.subscribe(() => this.refresh()),
      onPeaks(() => { this.duckFor = null; this.invalidate(); }),
      onFonts(() => this.invalidate()),
    ];
    this.onHide = () => { if (document.hidden && this.playing) this.pause(); };
    document.addEventListener('visibilitychange', this.onHide);
    this.refresh();
  }

  on(event, fn) { this.listeners[event].add(fn); return () => this.listeners[event].delete(fn); }
  emit(event, value) { for (const fn of this.listeners[event]) fn(value); }

  attach(compositor) { this.compositor = compositor; compositor.onRestore = () => this.invalidate(true); this.invalidate(true); }
  detach(compositor) { if (this.compositor === compositor) this.compositor = null; }

  destroy() {
    this.offs.forEach((f) => f());
    cancelAnimationFrame(this.raf);
    this.dead = true;
    document.removeEventListener('visibilitychange', this.onHide);
    for (const slot of this.slots.values()) this.drop(slot, true);
    this.slots.clear();
    for (const el of this.idle) this.kill(el);
    this.idle = [];
    for (const p of this.pictures.values()) p.image?.close?.();
    this.pictures.clear();
    this.nest.remove();
    this.audio?.close().catch(() => {});
  }

  /** Takes in a changed project. */
  refresh() {
    const { doc, media } = this.store.get();
    if (!doc || (doc === this.doc && media === this.media)) return;
    this.doc = doc;
    this.media = media;
    // A file that is still on its way counts as having sound until we know better.
    const known = {};
    for (const [id, m] of Object.entries(media)) known[id] = m.hasAudio === undefined || m.hasAudio === null ? { ...m, hasAudio: m.kind !== 'image' } : m;
    this.known = known;
    this.tl = compile(this.lens ? this.lens(doc) : doc, known);
    this.sounds = soundsOf(this.tl);
    this.duckFor = null;
    if (this.time > this.tl.seconds && !this.playing) this.setTime(this.tl.seconds);
    this.invalidate();
  }
  /** Shows a changed copy of the project, for cropping or picking a colour. null goes back. */
  look(lens) { if (this.lens === lens) return; this.lens = lens; this.doc = null; this.refresh(); }
  get length() { return this.tl?.seconds || 0; }
  get fps() { return this.doc?.fps || 30; }

  // ── Transport ────────────────────────────────────────────────

  play() {
    if (this.playing || this.dead || this.length <= 0) return;
    const { range, loop } = this.store.get();
    const from = loop && range ? range.from : 0;
    const to = loop && range ? range.to : this.length;
    if (this.time >= to - 1 / this.fps || this.time < from) this.setTime(from);
    this.playing = true;
    this.startAudio();
    this.anchor(this.time);
    this.store.set({ playing: true });
    this.emit('state', true);
    this.invalidate();
  }
  pause() {
    if (!this.playing) return;
    this.playing = false;
    this.stalled = false;
    this.waitFrom = 0;
    for (const s of this.slots.values()) this.rest(s);
    this.stopReversed();
    this.setTime(Math.round(this.time * this.fps) / this.fps);
    this.store.set({ playing: false });
    this.emit('state', false);
    this.invalidate();
  }
  toggle() { if (this.playing) this.pause(); else this.play(); }

  seek(t) {
    this.setTime(clamp(this.playing ? t : Math.round(t * this.fps) / this.fps, 0, this.length));
    if (this.playing) { this.anchor(this.time); this.stopReversed(); }
    this.invalidate();
  }
  step(frames) { this.pause(); this.seek(this.time + frames / this.fps); }

  setTime(t) { if (t !== this.time) { this.time = t; this.emit('time', t); } }
  anchor(t) { this.base = t; this.since = now(); }

  setVolume(v, muted = this.muted) {
    this.volume = v; this.muted = muted;
    if (this.master) this.master.gain.setTargetAtTime(muted ? 0 : v, this.audio.currentTime, 0.02);
    this.emit('state', this.playing);
  }

  startAudio() {
    if (!this.audio) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.audio = new Ctx({ latencyHint: 'interactive' });
      this.master = this.audio.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.meter = this.audio.createAnalyser();
      this.meter.fftSize = 512;
      this.master.connect(this.meter);
      this.master.connect(this.audio.destination);
      for (const s of this.slots.values()) this.wire(s.el);
      for (const el of this.idle) this.wire(el);
    }
    if (this.audio.state !== 'running') this.audio.resume().catch(() => {});
  }
  /** How loud it is right now, 0 to 1. */
  level() {
    if (!this.meter || !this.playing) return 0;
    this.scope ||= new Float32Array(this.meter.fftSize);
    this.meter.getFloatTimeDomainData(this.scope);
    let top = 0;
    for (const v of this.scope) top = Math.max(top, Math.abs(v));
    return top;
  }

  // ── Loop ─────────────────────────────────────────────────────

  invalidate(all) {
    if (all) for (const s of this.slots.values()) s.fresh = true;
    if (!this.raf && !this.dead) this.raf = requestAnimationFrame(() => this.tick());
  }

  tick() {
    this.raf = 0;
    if (this.dead || !this.tl) return;
    if (this.playing && !this.stalled) {
      const { range, loop } = this.store.get();
      const t = this.base + (now() - this.since);
      const stop = loop && range ? Math.min(range.to, this.length) : this.length;
      if (t < stop) this.setTime(t);
      else if (loop) { this.setTime(range ? range.from : 0); this.anchor(this.time); this.stopReversed(); } else { this.setTime(stop); this.pause(); return; }
    }
    const scene = this.sceneNow();
    const ready = this.sync(scene);
    if (this.playing) this.hold(!ready);
    this.draw(scene, ready);
    if (this.playing && !this.raf) this.raf = requestAnimationFrame(() => this.tick());
  }

  /** Waiting for data: hold the clock, so picture and sound go on together. */
  hold(missing) {
    if (missing) {
      this.waitFrom ||= now();
      if (this.stalled || now() - this.waitFrom < 0.15) return;
      this.stalled = true;
      for (const s of this.slots.values()) s.el.pause();
      this.emit('state', true);
    } else {
      this.waitFrom = 0;
      if (!this.stalled) return;
      this.stalled = false;
      this.anchor(this.time);
      this.emit('state', true);
    }
  }

  sceneNow() {
    const w = this.compositor?.canvas.width || this.tl.width;
    const h = this.compositor?.canvas.height || this.tl.height;
    const last = Math.max(0, this.tl.frames - 1);
    this.frame = Math.min(last, frameAt(this.time, this.tl.fps));
    this.scene = sceneAt(this.tl, this.frame, w, h);
    return this.scene;
  }

  mediaUrl(media, sharp = this.sharp) {
    const m = this.media[media.id] || media;
    const { local, urls = {} } = m;
    const source = m.status === 'ready' ? urls.source : null;
    if (sharp) return local || source || urls.proxy || null;
    return urls.proxy || local || source || null;
  }

  /** What has to be ready now or soon, by clip. */
  wanted(scene) {
    const { fps } = this.tl;
    const want = new Map();
    const need = (c, more) => {
      const key = more.clean ? `${c.clip.id}~clean` : c.clip.id;
      const old = want.get(key);
      want.set(key, old ? { ...old, ...more, seen: old.seen || more.seen, sound: old.sound || more.sound } : { key, clip: c.clip, media: c.media, s: c.s / fps, ...more });
    };
    const at = new Map();
    for (const track of this.tl.tracks) for (const c of track.clips) at.set(c.clip.id, c);
    for (const l of scene.layers) {
      if (!l.media || l.media.kind === 'image') continue;
      need(at.get(l.clip.id), { seen: true, live: true, srcT: l.srcT });
    }
    for (const s of this.sounds) {
      const live = this.time >= s.from - 1e-4 && this.time < s.to - 1e-4;
      const soon = this.playing && s.from > this.time && s.from < this.time + AHEAD;
      if (!live && !soon) continue;
      if (s.clip.reverse) { if (live && this.playing) this.playReversed(s); continue; }
      const clean = s.clip.denoise && this.media[s.media.id]?.urls?.clean;
      need(s, { live, sound: s, clean, wait: s.from - this.time });
    }
    if (this.playing) {
      for (const track of this.tl.tracks) {
        if (track.kind !== 'visual' || track.hidden) continue;
        for (const c of track.clips) {
          const start = c.s / fps;
          if (start > this.time && start < this.time + AHEAD && c.media && c.media.kind !== 'image') need(c, { wait: start - this.time });
        }
      }
    }
    return want;
  }

  sync(scene) {
    const want = this.wanted(scene);
    let ready = true;
    for (const l of scene.layers) if (l.media?.kind === 'image' && !this.picture(l.media)) ready = false;
    for (const w of want.values()) {
      const url = w.clean || this.mediaUrl(w.media);
      if (!url) continue;
      const slot = this.slotFor(w, url);
      slot.used = now();
      const { clip } = w;
      const limit = Math.max(0, (w.media.durationSec || Infinity) - 0.02);
      if (!w.live) { this.rest(slot); this.aim(slot, clamp(clip.reverse ? clip.out - clip.speed / this.fps : clip.in, 0, limit)); this.setGain(slot, 0); continue; }
      const run = clip.in + (this.time - w.s) * clip.speed;
      const still = clip.freeze > 0 || clip.reverse || run > limit;
      if (this.playing && !still) this.run(slot, run, clip.speed);
      else { this.rest(slot); this.aim(slot, w.srcT ?? clamp(run, 0, limit)); }
      const ok = still || !this.playing ? slot.hasFrame : slot.el.readyState >= 3;
      if (!ok && !slot.failed && (w.seen || this.playing)) ready = false;
      if (w.sound) this.shape(slot, clip);
      this.setGain(slot, this.playing && !this.stalled && w.sound ? gainAt(w.sound, this.time, this.duck()) : 0);
    }
    for (const [key, slot] of this.slots) {
      if (want.has(key)) continue;
      this.rest(slot);
      this.setGain(slot, 0);
      if (this.slots.size > POOL || now() - slot.used > 15) { this.drop(slot); this.slots.delete(key); }
    }
    return ready;
  }

  duck() {
    if (this.duckFor !== this.tl) { this.duckFor = this.tl; this.ducks = ducking(this.tl, this.media); }
    return this.ducks;
  }

  // ── One media element per clip ───────────────────────────────

  slotFor(w, url) {
    let slot = this.slots.get(w.key);
    if (slot && slot.url !== url && !(this.playing && slot.hasFrame && !slot.failed)) { this.drop(slot); this.slots.delete(w.key); slot = null; }
    if (slot) return slot;
    const { clip } = w;
    // Two halves of one shot: the element simply plays on across the cut.
    if (this.playing && w.live && !clip.transition && !clip.reverse && !(clip.freeze > 0)) {
      for (const [key, other] of this.slots) {
        const b = other.clip;
        if (other.url !== url || !other.running || b.id === clip.id || b.speed !== clip.speed || !near(b.out, clip.in, 0.04)) continue;
        if (!near(other.el.currentTime, clip.in, 0.15)) continue;
        this.slots.delete(key);
        other.key = w.key; other.clip = clip;
        this.slots.set(w.key, other);
        return other;
      }
    }
    const el = this.element();
    slot = { key: w.key, clip, el, url, mediaId: w.media.id, hasFrame: false, fresh: false, want: null, busy: false, running: false, used: now(), id: `${w.key}:${Math.random()}`, offs: [] };
    this.slots.set(w.key, slot);
    const mine = () => slot.el === el && this.slots.get(slot.key) === slot;
    const listen = (name, fn) => { const f = () => { if (mine()) fn(); }; el.addEventListener(name, f); slot.offs.push(() => el.removeEventListener(name, f)); };
    // A jump asked for before the file was known is lost in some browsers: ask again.
    listen('loadedmetadata', () => { if (slot.want !== null) this.jump(slot); else slot.busy = false; });
    listen('loadeddata', () => { if (!slot.busy) { slot.hasFrame ||= slot.want === null; slot.fresh = true; } this.invalidate(); });
    listen('seeked', () => {
      slot.busy = false;
      if (slot.want !== null && !near(slot.want, slot.aimed, 0.0004)) this.jump(slot); else { slot.hasFrame = true; slot.fresh = true; }
      this.invalidate();
    });
    listen('canplay', () => this.invalidate());
    listen('error', () => { slot.failed = true; this.onMediaError?.(slot.mediaId, url); this.invalidate(); });
    if (el.requestVideoFrameCallback) {
      slot.counts = true;
      const loop = () => { if (!mine()) return; slot.fresh = true; if (!this.playing) this.invalidate(); slot.vfc = el.requestVideoFrameCallback(loop); };
      slot.vfc = el.requestVideoFrameCallback(loop);
      slot.offs.push(() => el.cancelVideoFrameCallback(slot.vfc));
    }
    if (url.startsWith('blob:')) el.removeAttribute('crossorigin'); else el.crossOrigin = 'anonymous';
    el.preload = 'auto';
    el.src = url;
    return slot;
  }

  element() {
    const el = this.idle.pop() || document.createElement('video');
    if (!el.isConnected) {
      el.playsInline = true;
      el.setAttribute('playsinline', '');
      el.disableRemotePlayback = true;
      el.muted = !this.audio;
      this.nest.appendChild(el);
      this.wire(el);
    }
    return el;
  }
  /** Element → bass → treble → pan → gain → out, the same filters the export uses. */
  wire(el) {
    if (!this.audio || el.edSound) return;
    el.muted = false;
    const a = this.audio;
    const source = a.createMediaElementSource(el);
    const chain = this.chain();
    source.connect(chain.head);
    el.edSound = chain;
  }
  chain() {
    const a = this.audio;
    const bass = a.createBiquadFilter(); bass.type = 'lowshelf'; bass.frequency.value = EQ.bassHz;
    const treble = a.createBiquadFilter(); treble.type = 'highshelf'; treble.frequency.value = EQ.trebleHz;
    const wide = a.createGain(); wide.channelCount = 2; wide.channelCountMode = 'explicit';
    const pan = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
    const gain = a.createGain(); gain.gain.value = 0;
    bass.connect(treble); treble.connect(wide); wide.connect(pan); pan.connect(gain); gain.connect(this.master);
    return { head: bass, bass, treble, pan, gain, off: () => { gain.disconnect(); } };
  }
  shape(slot, clip) { if (slot.el.edSound) this.shapeChain(slot.el.edSound, clip); }
  shapeChain(s, clip) {
    if (s.bass.gain.value !== clip.eq.bass) s.bass.gain.value = clip.eq.bass;
    if (s.treble.gain.value !== clip.eq.treble) s.treble.gain.value = clip.eq.treble;
    if (s.pan.pan && s.pan.pan.value !== clip.pan) s.pan.pan.value = clip.pan;
  }
  setGain(slot, v) {
    const g = slot.el.edSound?.gain.gain;
    if (!g || slot.gain === v) return;
    slot.gain = v;
    g.setTargetAtTime(v, this.audio.currentTime, 0.012);
  }

  drop(slot, kill) {
    slot.offs.forEach((f) => f());
    slot.el.pause();
    if (slot.el.edSound) slot.el.edSound.gain.gain.value = 0;
    this.compositor?.forget(slot.id);
    if (kill || this.idle.length > 3) { this.kill(slot.el); return; }
    slot.el.playbackRate = 1;
    slot.el.removeAttribute('src');
    slot.el.load();
    this.idle.push(slot.el);
  }
  kill(el) {
    el.pause();
    el.removeAttribute('src');
    el.load();
    el.edSound?.off();
    el.remove();
  }

  aim(slot, t) {
    if (slot.want !== null && near(slot.want, t, 0.0004)) {
      if (slot.busy && now() - slot.asked > 3 && slot.el.readyState >= 1) this.jump(slot);
      return;
    }
    slot.want = t;
    if (!slot.busy) this.jump(slot);
  }
  jump(slot) {
    slot.busy = true;
    slot.asked = now();
    slot.aimed = slot.want;
    slot.el.currentTime = slot.want + 0.001;
  }
  run(slot, src, speed) {
    const { el } = slot;
    slot.want = null;
    if (this.stalled) { if (Math.abs(el.currentTime - src) > 0.05 && !slot.busy) { slot.busy = true; slot.aimed = src; el.currentTime = src; } return; }
    const off = el.currentTime - src;
    if (Math.abs(off) > FAR && !slot.busy) { slot.busy = true; slot.aimed = src; el.currentTime = src; }
    const rate = Math.abs(off) > OFF && Math.abs(off) < FAR ? speed * (1 - clamp(off * 1.5, -0.08, 0.08)) : speed;
    if (Math.abs(el.playbackRate - rate) > 0.004) el.playbackRate = rate;
    if (el.paused) el.play().catch(() => {});
    slot.running = true;
    if (!slot.busy && el.readyState >= 2) slot.hasFrame = true;
    if (!slot.counts) slot.fresh = true;
  }
  rest(slot) {
    if (!slot.running && slot.el.paused) return;
    slot.running = false;
    slot.el.pause();
    slot.want = null;
  }

  // ── Sound played backwards ───────────────────────────────────
  // A media element can't do that, so the stretch is decoded and turned around.

  playReversed(s) {
    if (this.stalled) return;
    const m = this.media[s.media.id];
    const url = (s.clip.denoise && m?.urls?.clean) || (m && this.mediaUrl(m));
    if (!url || !this.audio || (m.durationSec || 0) > REVERSED_MAX) return;
    this.turned ||= new Map();
    this.backwards ||= new Map();
    const key = `${url}|${s.clip.in}|${s.clip.out}`;
    let buffer = this.turned.get(key);
    if (buffer === undefined) {
      this.turned.set(key, null);
      fetch(url).then((r) => r.arrayBuffer()).then((b) => this.audio.decodeAudioData(b)).then((all) => {
        const { sampleRate } = all;
        const from = Math.floor(s.clip.in * sampleRate); const n = Math.min(all.length - from, Math.ceil((s.clip.out - s.clip.in) * sampleRate));
        if (n <= 0) return;
        buffer = this.audio.createBuffer(all.numberOfChannels, n, sampleRate);
        for (let c = 0; c < all.numberOfChannels; c += 1) buffer.copyToChannel(all.getChannelData(c).slice(from, from + n).reverse(), c);
        if (this.turned.size > 12) this.turned.delete(this.turned.keys().next().value);
        this.turned.set(key, buffer);
      }).catch(() => {});
      return;
    }
    if (!buffer) return;
    let run = this.backwards.get(s.clip.id);
    if (!run) {
      run = { node: this.audio.createBufferSource(), chain: this.chain() };
      run.node.buffer = buffer;
      run.node.playbackRate.value = s.clip.speed;
      run.node.connect(run.chain.head);
      run.node.start(0, clamp((this.time - s.from) * s.clip.speed, 0, buffer.duration));
      run.node.onended = () => { run.chain.off(); if (this.backwards.get(s.clip.id) === run) this.backwards.delete(s.clip.id); };
      this.backwards.set(s.clip.id, run);
    }
    this.shapeChain(run.chain, s.clip);
    run.chain.gain.gain.setTargetAtTime(gainAt(s, this.time, this.duck()), this.audio.currentTime, 0.012);
    run.until = s.to;
  }
  stopReversed() {
    if (!this.backwards) return;
    for (const run of this.backwards.values()) { run.chain.off(); try { run.node.stop(); } catch { /* not started */ } }
    this.backwards.clear();
  }

  // ── Pictures ─────────────────────────────────────────────────

  picture(media) {
    const m = this.media[media.id] || media;
    let p = this.pictures.get(m.id);
    // The browser may not know the format of the original; the server's copy always works.
    const url = (p?.failed ? null : m.local) || m.urls?.proxy || (m.status === 'ready' ? m.urls?.source : null);
    if (!url) return null;
    if (!p || (p.failed && p.url !== url)) {
      p = { ready: false, url };
      this.pictures.set(m.id, p);
      const img = new Image();
      if (!url.startsWith('blob:')) img.crossOrigin = 'anonymous';
      img.src = url;
      img.decode().then(async () => {
        if (this.dead) return;
        const k = Math.min(1, 3200 / Math.max(img.naturalWidth, img.naturalHeight));    // large photos come down once, not on every frame
        p.w = Math.round(img.naturalWidth * k); p.h = Math.round(img.naturalHeight * k);
        p.image = await createImageBitmap(img, { resizeWidth: p.w, resizeHeight: p.h, resizeQuality: 'high' }).catch(() => img);
        p.ready = true;
        this.invalidate();
      }).catch(() => { p.failed = true; p.ready = true; this.onMediaError?.(m.id, url); this.invalidate(); });
    }
    return p.ready ? p : null;
  }
  forgetPicture(id) { this.pictures.get(id)?.image?.close?.(); this.pictures.delete(id); this.compositor?.forget(`p:${id}`); this.invalidate(); }

  source(layer) {
    if (layer.overlayKey) return overlaySource(layer.overlayKey);
    if (!layer.media) return null;
    if (layer.media.kind === 'image') { const p = this.picture(layer.media); return p?.image ? { id: `p:${layer.media.id}`, image: p.image, w: p.w, h: p.h, fresh: false } : null; }
    const slot = this.slots.get(layer.clip.id);
    if (!slot || !slot.hasFrame || slot.el.readyState < 2) return null;
    const { videoWidth: w, videoHeight: h } = slot.el;
    if (!w) return null;
    return { id: slot.id, image: slot.el, w, h, fresh: slot.fresh, taken: () => { slot.fresh = false; } };
  }

  draw(scene, ready) {
    const c = this.compositor;
    if (!c || !c.canvas.width) return;
    // While jumping, keep the last picture until the new one is there.
    if (!ready && !this.playing) {
      this.heldSince ||= now();
      if (now() - this.heldSince < 0.8) { this.emit('frame', false); clearTimeout(this.later); this.later = setTimeout(() => this.invalidate(), 90); return; }
    } else this.heldSince = 0;
    const taken = [];
    c.render(scene, (layer) => { const s = this.source(layer); if (s?.taken) taken.push(s.taken); return s; }, c.canvas.width, c.canvas.height);
    taken.forEach((f) => f());
    this.stats.drawn += 1;
    this.emit('frame', true);
  }

  /** Shows one exact moment and resolves once every part of it is there. */
  async show(t, ms = 8000) {
    this.pause();
    this.seek(t);
    const until = now() + ms / 1000;
    while (now() < until && !this.dead) {
      const scene = this.sceneNow();
      const ready = this.sync(scene) && scene.layers.every((l) => (l.kind !== 'picture' && l.kind !== 'backdrop') || this.source(l)) && [...this.slots.values()].every((s) => !s.busy || now() - s.used > 0.5);
      if (ready) { await new Promise((r) => { requestAnimationFrame(r); }); for (const s of this.slots.values()) s.fresh = true; this.draw(this.sceneNow(), true); return true; }
      await new Promise((r) => { setTimeout(r, 25); });
    }
    return false;
  }
}
