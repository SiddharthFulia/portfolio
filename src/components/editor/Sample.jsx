// Small pictures for menus: texts, shapes, stickers, transitions, looks.
import { useEffect, useRef, useState } from 'react';
import { onFonts, sample } from '../../lib/editor/overlays';
import { boxOf, cssFont } from '../../lib/editor/draw';
import { fontReady, loadSheet } from '../../lib/editor/fonts';
import { TRANSITIONS, buildLut, cleanClip, gateAlpha, rasterGate } from '../../lib/editor/spec';
import { cellAt, stripOf } from '../../lib/editor/strips';
import { reducedMotion } from './ctx';

const BOARD = { width: 1920, height: 1080 };

/** Draws one or more overlays, each at its place, the way they will look in the video. */
export function Sample({ overlays, height = 44, doc = BOARD, label }) {
  const ref = useRef(null);
  const [fonts, setFonts] = useState(0);
  useEffect(() => {
    let on = true;
    const texts = overlays.filter((o) => o.text);
    if (!texts.length) return undefined;
    loadSheet().then(() => Promise.all(texts.map((o) => fontReady(cssFont(o, 40), o.text)))).then(() => on && setFonts((n) => n + 1));
    const off = onFonts(() => setFonts((n) => n + 1));
    return () => { on = false; off(); };
  }, [overlays]);
  useEffect(() => {
    const c = sample(overlays[0], doc, height * 2);
    const el = ref.current;
    el.width = c.width; el.height = c.height;
    el.getContext('2d').drawImage(c, 0, 0);
  }, [overlays, height, doc, fonts]);
  return <canvas ref={ref} className="ed-sample" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

/** A ready-made title, all its parts in place on a small frame. */
export function TitleSample({ build, tall }) {
  const ref = useRef(null);
  const [fonts, setFonts] = useState(0);
  useEffect(() => {
    let on = true;
    const parts = build(tall).filter((p) => p.overlay.text);
    loadSheet().then(() => Promise.all(parts.map((p) => fontReady(cssFont(p.overlay, 40), p.overlay.text)))).then(() => on && setFonts((n) => n + 1));
    return () => { on = false; };
  }, [build, tall]);
  useEffect(() => {
    const el = ref.current;
    const doc = tall ? { width: 1080, height: 1920 } : BOARD;
    const w = 260; const h = 146;
    el.width = w * 2; el.height = h * 2;
    const ctx = el.getContext('2d');
    const k = Math.min((w * 2) / doc.width, (h * 2) / doc.height) * (tall ? 1.9 : 1);
    for (const p of build(tall)) {
      const c = sample(p.overlay, doc, 200);
      const scale = p.patch.scale || 1;
      const box = boxOfSample(p.overlay, doc);
      ctx.save();
      ctx.globalAlpha = p.patch.opacity ?? 1;
      ctx.translate(w + (p.patch.x || 0) * doc.width * k, h + (p.patch.y || 0) * doc.height * k);
      ctx.rotate(((p.patch.rotation || 0) * Math.PI) / 180);
      ctx.drawImage(c, (-box.w * k * scale) / 2, (-box.h * k * scale) / 2, box.w * k * scale, box.h * k * scale);
      ctx.restore();
    }
  }, [build, tall, fonts]);
  return <canvas ref={ref} className="ed-title-sample" aria-hidden="true" />;
}
const boxOfSample = (o, doc) => { const b = boxOf(o, doc); return { w: b.w * doc.width, h: b.h * doc.height }; };

// ── Transitions ────────────────────────────────────────────────

const TW = 96; const TH = 54;
let pair = null;
function scenes() {
  if (pair) return pair;
  const make = (from, to, sun, y) => {
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, from); g.addColorStop(1, to);
    x.fillStyle = g; x.fillRect(0, 0, TW, TH);
    x.fillStyle = sun; x.beginPath(); x.arc(TW * 0.68, y, 9, 0, 7); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.moveTo(0, TH); x.lineTo(0, 40); x.lineTo(24, 28); x.lineTo(44, 42); x.lineTo(66, 33); x.lineTo(TW, 46); x.lineTo(TW, TH); x.fill();
    return c;
  };
  pair = [make('#30407a', '#7a5f9e', '#e6dcff', 14), make('#f6b23c', '#e0597a', '#fff1d0', 24)];
  return pair;
}
const fields = new Map();
function drawTransition(ctx, type, p) {
  const [a, b] = scenes();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, TW, TH);
  if (type === 'none') { ctx.drawImage(a, 0, 0); ctx.drawImage(b, TW / 2, 0, TW / 2, TH, TW / 2, 0, TW / 2, TH); return; }
  const state = TRANSITIONS[type].at(p);
  const put = (img, s = {}) => {
    ctx.save();
    ctx.globalAlpha = s.opacity ?? 1;
    ctx.translate(TW / 2 + (s.x || 0) * TW, TH / 2 + (s.y || 0) * TH); ctx.scale(s.scale || 1, s.scale || 1);
    let from = img;
    if (s.gate) {
      const { field } = s.gate;
      if (!fields.has(field)) fields.set(field, rasterGate(field, TW, TH));
      const raster = fields.get(field);
      const c = document.createElement('canvas'); c.width = TW; c.height = TH;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, TW, TH);
      for (let i = 0; i < raster.length; i += 1) d.data[i * 4 + 3] = 255 * gateAlpha(raster[i], s.gate.p);
      x.putImageData(d, 0, 0);
      from = c;
    }
    ctx.drawImage(from, -TW / 2, -TH / 2);
    ctx.restore();
  };
  put(a, state.out);
  put(b, state.in);
  if (state.cover) { ctx.globalAlpha = state.cover.opacity; ctx.fillStyle = state.cover.color; ctx.fillRect(0, 0, TW, TH); }
}
// The moment that tells the most: slides are nearly over at half time, dips are dark then.
const telling = (type) => (/^(slide|push)/.test(type) ? 0.4 : /^fade(Black|White)$/.test(type) ? 0.3 : 0.45);
/** A still of the transition; it runs while the pointer or the focus is on it. */
export function TransitionSample({ type, active }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext('2d');
    if (!active || type === 'none' || reducedMotion()) { drawTransition(ctx, type, telling(type)); return undefined; }
    let raf = 0; const from = performance.now();
    const step = (t) => { const s = ((t - from) / 1000) % 1.5; drawTransition(ctx, type, Math.min(1, s / 0.9)); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [type, active]);
  return <canvas ref={ref} width={TW} height={TH} aria-hidden="true" />;
}

// ── Looks ──────────────────────────────────────────────────────

const LW = 112; const LH = 63;
const luts = new Map();
const lutOf = (look) => { if (!luts.has(look)) luts.set(look, buildLut(cleanClip({ look, lookAmount: 1 }), 17)); return luts.get(look); };
/** A frame of the clip with a look on it. */
export function LookSample({ look, media, version }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext('2d', { willReadFrequently: true });
    const s = media && stripOf(media);
    if (s?.image) {
      const [x, y, w, h] = cellAt(s, (media.durationSec || 0) * 0.4);
      const k = Math.max(LW / w, LH / h);
      ctx.drawImage(s.image, x + (w - LW / k) / 2, y + (h - LH / k) / 2, LW / k, LH / k, 0, 0, LW, LH);
    } else ctx.drawImage(scenes()[1], 0, 0, LW, LH);
    if (look === 'none') return;
    const lut = lutOf(look); const n = 17;
    const d = ctx.getImageData(0, 0, LW, LH); const p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const at = (Math.round((p[i + 2] / 255) * (n - 1)) * n * n + Math.round((p[i + 1] / 255) * (n - 1)) * n + Math.round((p[i] / 255) * (n - 1))) * 3;
      // Between the steps of the table: keep the fine difference, so no bands appear.
      for (let c = 0; c < 3; c += 1) { const v = p[i + c] / 255; const q = Math.round(v * (n - 1)) / (n - 1); p[i + c] = (lut[at + c] + (v - q)) * 255; }
    }
    ctx.putImageData(d, 0, 0);
  }, [look, media, version]);
  return <canvas ref={ref} width={LW} height={LH} aria-hidden="true" />;
}
