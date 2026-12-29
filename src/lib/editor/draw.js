// Draws text, shapes and stickers. The same picture is used for the preview
// and, as a PNG, for the export.
//
// Sizes in an overlay are fractions of the frame's shorter side, so a title
// keeps its look when the project changes from wide to tall.
import { weightOf } from './fonts';
import { STICKERS } from './stickers';

export const TEXT = {
  kind: 'text', text: 'Your text', font: 'Geist', weight: 700, italic: false, size: 0.1, align: 'center',
  color: '#ffffff', color2: null, upper: false, leading: 1.12, tracking: 0, wrap: 0.86,
  outline: null, outlineWidth: 0.05, shadow: null, shadowBlur: 0.12, shadowX: 0, shadowY: 0.04,
  back: null, backPad: 0.28, backRadius: 0.18, backMode: 'box',
};
export const SHAPE = { kind: 'shape', shape: 'round', w: 0.42, h: 0.26, fill: '#f6b23c', stroke: null, strokeWidth: 0.012, radius: 0.18 };

const unit = (doc) => Math.min(doc.width, doc.height);

let pad = null;
const measure = () => (pad ||= document.createElement('canvas').getContext('2d'));
const SEGMENTER = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
export const letters = (s) => (SEGMENTER ? [...SEGMENTER.segment(s)].map((x) => x.segment) : [...s]);

export const cssFont = (o, px) => `${o.italic ? 'italic ' : ''}${weightOf(o.font, o.weight)} ${px}px "${o.font}", "Geist", sans-serif`;

function setText(ctx, o, px) {
  ctx.font = cssFont(o, px);
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${o.tracking * px}px`;
  ctx.textBaseline = 'alphabetic';
}
const spaced = (ctx, o, px, s) => ctx.measureText(s).width + ('letterSpacing' in ctx ? 0 : letters(s).length * o.tracking * px);

/** Breaks text into lines that fit `max` pixels. */
function lines(ctx, o, px, max) {
  const out = [];
  const source = o.upper ? o.text.toLocaleUpperCase() : o.text;
  for (const row of source.split('\n')) {
    let line = '';
    for (const word of row.split(/(\s+)/)) {
      if (line && spaced(ctx, o, px, line + word.trimEnd()) > max) {
        out.push(line.trimEnd());
        line = word.trimStart();
      } else line += word;
      // One word wider than the line: break inside it.
      while (spaced(ctx, o, px, line) > max * 1.02 && letters(line).length > 1) {
        const parts = letters(line);
        let n = parts.length - 1;
        while (n > 1 && spaced(ctx, o, px, parts.slice(0, n).join('')) > max) n -= 1;
        out.push(parts.slice(0, n).join(''));
        line = parts.slice(n).join('');
      }
    }
    out.push(line.trimEnd());
  }
  return out;
}

/** Everything needed to draw a text: lines, their places and the size of the whole, in frame pixels. */
export function layText(o, doc) {
  const ctx = measure();
  const u = unit(doc);
  const px = o.size * u;
  setText(ctx, o, px);
  const rows = lines(ctx, o, px, o.wrap * doc.width);
  const widths = rows.map((r) => spaced(ctx, o, px, r) - (r ? o.tracking * px : 0));
  const widest = Math.max(1, ...widths);
  const step = px * o.leading;
  // Room around the letters for swashes, outline, shadow and background.
  const back = o.back ? o.backPad * px : 0;
  const outline = o.outline ? o.outlineWidth * px : 0;
  const cast = o.shadow ? (o.shadowBlur * 1.6 + Math.max(Math.abs(o.shadowX), Math.abs(o.shadowY))) * px : 0;
  const mx = Math.max(px * 0.16 + outline, back) + cast;
  const my = Math.max(px * 0.1 + outline, back * 0.62) + cast;
  const w = widest + mx * 2;
  const h = step * rows.length + my * 2;
  return { rows, widths, widest, px, step, mx, my, w, h, cast };
}

/**
 * part.count   only the first letters (typing)
 * part.words   only the first words
 * part.active  the word that is lit up
 */
function drawText(ctx, o, doc, part) {
  const { rows, widths, widest, px, step, mx, my, w, h, cast } = layText(o, doc);
  const left = (i) => (o.align === 'left' ? mx : o.align === 'right' ? w - mx - widths[i] : (w - widths[i]) / 2);
  const base = (i) => my + step * (i + 0.5) + px * 0.35;
  setText(ctx, o, px);
  if (o.back) {
    ctx.fillStyle = o.back;
    const p = o.backPad * px;
    const r = o.backRadius * px;
    ctx.beginPath();
    if (o.backMode === 'lines') {
      rows.forEach((row, i) => { if (row) roundRect(ctx, left(i) - p, my + step * i - p * 0.12, widths[i] + p * 2, step + p * 0.24, Math.min(r, step / 2)); });
    } else roundRect(ctx, cast, cast, w - cast * 2, h - cast * 2, Math.min(r, (h - cast * 2) / 2));
    ctx.fill();
  }
  let fill = o.color;
  if (o.color2) {
    fill = ctx.createLinearGradient((w - widest) / 2, 0, (w + widest) / 2, h);
    fill.addColorStop(0, o.color); fill.addColorStop(1, o.color2);
  }
  let budget = part.count ?? Infinity;
  let word = -1;                                   // running number of words, over all lines
  const byWord = part.words !== undefined || part.active !== undefined;
  rows.forEach((row, i) => {
    if (budget <= 0) return;
    const parts = budget === Infinity ? null : letters(row);
    const shown = parts ? parts.slice(0, budget).join('') : row;
    if (parts) budget -= parts.length + 1;
    // Pieces with their own place and colour: the whole line, or each word.
    let pieces = [{ s: shown, x: left(i) }];
    if (byWord) {
      pieces = [];
      let before = '';
      for (const token of row.split(/(\s+)/)) {
        if (token.trim()) {
          word += 1;
          if (part.words === undefined || word < part.words) pieces.push({ s: token, x: left(i) + spaced(ctx, o, px, before), lit: word === part.active, w: spaced(ctx, o, px, token) - o.tracking * px });
        }
        before += token;
      }
    }
    for (const p of pieces) {
      if (!p.lit || !o.accentBack) continue;
      ctx.fillStyle = o.accentBack;
      ctx.beginPath();
      roundRect(ctx, p.x - px * 0.14, base(i) - px * 0.86, p.w + px * 0.28, px * 1.14, px * 0.18);
      ctx.fill();
    }
    const write = (how) => {
      for (const p of pieces) {
        if (how === 'fillText' && p.lit) ctx.fillStyle = o.accent || o.color; else if (how === 'fillText') ctx.fillStyle = fill;
        if ('letterSpacing' in ctx || !o.tracking) { ctx[how](p.s, p.x, base(i)); continue; }
        let { x } = p;
        for (const ch of letters(p.s)) { ctx[how](ch, x, base(i)); x += ctx.measureText(ch).width + o.tracking * px; }
      }
    };
    ctx.save();
    if (o.shadow) {
      // The canvas shadow ignores the transform, so it is given in device pixels.
      const k = ctx.getTransform().a;
      ctx.shadowColor = o.shadow; ctx.shadowBlur = o.shadowBlur * px * k; ctx.shadowOffsetX = o.shadowX * px * k; ctx.shadowOffsetY = o.shadowY * px * k;
    }
    if (o.outline) {
      ctx.lineJoin = 'round'; ctx.lineWidth = o.outlineWidth * px * 2; ctx.strokeStyle = o.outline;
      write('strokeText');
      ctx.shadowColor = 'transparent';
    }
    if (o.color !== 'none') write('fillText');
    ctx.restore();
  });
}

function roundRect(ctx, x, y, w, h, r) {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

const poly = (ctx, points) => { points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
const star = (n, inner) => (ctx, w, h) => poly(ctx, Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
  const r = i % 2 ? inner : 1;
  return [w / 2 + (Math.cos(a) * r * w) / 2, h / 2 + (Math.sin(a) * r * h) / 2];
}));
const regular = (n, turn = 0) => (ctx, w, h) => poly(ctx, Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2 + turn;
  return [w / 2 + (Math.cos(a) * w) / 2, h / 2 + (Math.sin(a) * h) / 2];
}));

export const SHAPES_DRAWN = {
  rect: { label: 'Rectangle', path: (ctx, w, h) => ctx.rect(0, 0, w, h) },
  round: { label: 'Rounded', radius: true, path: (ctx, w, h, o) => roundRect(ctx, 0, 0, w, h, o.radius * Math.min(w, h)) },
  circle: { label: 'Circle', square: true, path: (ctx, w, h) => ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2) },
  triangle: { label: 'Triangle', square: true, path: (ctx, w, h) => poly(ctx, [[w / 2, 0], [w, h], [0, h]]) },
  star: { label: 'Star', square: true, path: star(5, 0.45) },
  burst: { label: 'Burst', square: true, path: star(16, 0.78) },
  hexagon: { label: 'Hexagon', square: true, path: regular(6) },
  diamond: { label: 'Diamond', square: true, path: regular(4) },
  arrow: { label: 'Arrow', path: (ctx, w, h) => poly(ctx, [[0, h * 0.32], [w * 0.62, h * 0.32], [w * 0.62, 0], [w, h / 2], [w * 0.62, h], [w * 0.62, h * 0.68], [0, h * 0.68]]) },
  line: { label: 'Line', flat: true, path: (ctx, w, h) => roundRect(ctx, 0, 0, w, h, h / 2) },
  bubble: {
    label: 'Speech bubble', radius: true,
    path: (ctx, w, h, o) => {
      const body = h * 0.8; const r = Math.min(o.radius * Math.min(w, body), body / 2);
      ctx.moveTo(r, 0); ctx.arcTo(w, 0, w, body, r); ctx.arcTo(w, body, 0, body, r);
      ctx.lineTo(w * 0.42, body); ctx.lineTo(w * 0.22, h); ctx.lineTo(w * 0.24, body);
      ctx.arcTo(0, body, 0, 0, r); ctx.arcTo(0, 0, w, 0, r); ctx.closePath();
    },
  },
  heart: {
    label: 'Heart', square: true,
    path: (ctx, w, h) => {
      ctx.moveTo(w / 2, h);
      ctx.bezierCurveTo(w * 0.1, h * 0.72, 0, h * 0.5, 0, h * 0.3);
      ctx.bezierCurveTo(0, h * 0.08, w * 0.18, 0, w * 0.29, 0);
      ctx.bezierCurveTo(w * 0.4, 0, w * 0.47, h * 0.07, w / 2, h * 0.17);
      ctx.bezierCurveTo(w * 0.53, h * 0.07, w * 0.6, 0, w * 0.71, 0);
      ctx.bezierCurveTo(w * 0.82, 0, w, h * 0.08, w, h * 0.3);
      ctx.bezierCurveTo(w, h * 0.5, w * 0.9, h * 0.72, w / 2, h);
      ctx.closePath();
    },
  },
};

function sizeOf(o, doc) {
  if (o.kind === 'text' || o.kind === 'caption') { const l = layText(o, doc); return { w: l.w, h: l.h }; }
  const u = unit(doc);
  if (o.kind === 'sticker') { const s = STICKERS[o.sticker] || Object.values(STICKERS)[0]; const h = (o.size || 0.3) * u; return { w: h * s.ratio, h }; }
  const edge = o.stroke ? o.strokeWidth * u : 0;
  return { w: o.w * u + edge * 2 + 2, h: o.h * u + edge * 2 + 2 };
}

/** The natural size of a drawing, as fractions of the frame. */
export function boxOf(o, doc) {
  const s = sizeOf(o, doc);
  return { w: s.w / doc.width, h: s.h / doc.height };
}

/**
 * Draws an overlay on a canvas cut to its size.
 *   density  pixels drawn per frame pixel
 *   the rest see drawText: how much of the text is written, which word is lit
 */
export function drawOverlay(o, doc, { density = 1, ...part } = {}) {
  const { w, h } = sizeOf(o, doc);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.round(w * density));
  canvas.height = Math.max(2, Math.round(h * density));
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  if (o.kind === 'text' || o.kind === 'caption') drawText(ctx, o, doc, part);
  else if (o.kind === 'sticker') (STICKERS[o.sticker] || Object.values(STICKERS)[0]).draw(ctx, w, h, o);
  else {
    const u = unit(doc);
    const edge = o.stroke ? o.strokeWidth * u : 0;
    ctx.translate(edge + 1, edge + 1);
    ctx.beginPath();
    (SHAPES_DRAWN[o.shape] || SHAPES_DRAWN.rect).path(ctx, o.w * u, o.h * u, o);
    if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
    if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = edge; ctx.strokeStyle = o.stroke; ctx.stroke(); }
  }
  return canvas;
}
