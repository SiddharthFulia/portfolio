// The layer under the page: a working drawing of the hero, made from the
// live DOM. Every word sits exactly where the real one does, and every
// figure on it is measured, so the page and its drawing stay in register.
import { drawMark, drawSystem } from './drawings';

export const PAPER = '#f6b23c';
export const INK_SOLID = '#1a1206';
const INK = (a = 1) => `rgba(26, 18, 6, ${a})`;
const MONO = '"Geist Mono", ui-monospace, monospace';
const WORDS = /[^\s\-—]+[-—]*|[-—]+/g; // pieces a line can break between

const visible = (el) => !el.closest('[data-lr-skip], .sr-only');

// What the drawing depends on, cheap to compare. Offsets ignore transforms,
// so a card tilting under the pointer does not count as a change.
export function signature(root) {
  const at = [...root.querySelectorAll('h1, p, a, img')].map((e) => `${e.offsetLeft},${e.offsetTop},${e.offsetWidth},${e.offsetHeight}`);
  return `${pictures(root)}|${root.offsetWidth}x${root.offsetHeight}|${at.join("|")}|${root.textContent}`;
}

// The part that matters while the liquid plays by itself: has the mark arrived,
// and the real fonts. The counters ticking up can wait until it is done.
export const pictures = (root) => `${root.querySelector("[data-lr-mark] img")?.complete}|${document.fonts?.status}`;

// True once the entrance animations have finished moving things. Blocks still
// waiting below the fold (opacity 0) do not hold it up.
export const settled = (root) =>
  ![...root.querySelectorAll('[style*="transform"]')].some((e) => !e.hasAttribute('data-pointer-card')
    && e.style.transform && e.style.transform !== 'none' && e.style.opacity !== '0');

function measure(root) {
  // Read everything where it comes to rest, not tilted or waiting to rise.
  const cards = [...root.querySelectorAll('[data-pointer-card], [style*="opacity: 0;"]')].map((el) => [el, el.style.transform, el.style.transition]);
  cards.forEach(([el]) => { el.style.transition = 'none'; el.style.transform = 'none'; });

  const o = root.getBoundingClientRect();
  const rel = (r) => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
  const styles = new Map();
  const styleOf = (el) => { if (!styles.has(el)) styles.set(el, getComputedStyle(el)); return styles.get(el); };

  const words = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const el = node.parentElement;
    if (!node.data.trim() || !visible(el)) continue;
    const s = styleOf(el);
    const link = el.closest('a'), upper = s.textTransform === 'uppercase';
    for (const m of node.data.matchAll(WORDS)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (!r.width) continue;
      words.push({
        ...rel(r), text: upper ? m[0].toUpperCase() : m[0],
        font: `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, spacing: s.letterSpacing,
        head: !!el.closest('h1'), big: parseFloat(s.fontSize) >= 28,
        link: !!link && !styleOf(link).display.includes('flex'),
      });
    }
  }

  const boxes = [];
  for (const el of root.querySelectorAll('div, a, article, span')) {
    if (!visible(el)) continue;
    const s = styleOf(el);
    const dot = el.tagName === 'SPAN';
    if (dot && (el.offsetWidth > 14 || !el.offsetWidth || s.animationName !== 'none' || /, 0\)$/.test(s.backgroundColor))) continue;
    if (dot) { boxes.push({ ...rel(el.getBoundingClientRect()), radius: 99 }); continue; }
    const solid = el.tagName === 'A' && s.display.includes('flex') && !/, 0\)$|transparent/.test(s.backgroundColor);
    if (parseFloat(s.borderTopWidth) > 0 || solid) boxes.push({ ...rel(el.getBoundingClientRect()), radius: parseFloat(s.borderTopLeftRadius) || 0, solid });
  }
  const paras = [...root.querySelectorAll('p')].filter((p) => visible(p) && p.offsetHeight > 60).map((p) => {
    const s = styleOf(p);
    return { ...rel(p.getBoundingClientRect()), size: parseFloat(s.fontSize), lead: parseFloat(s.lineHeight) };
  });
  const h1 = root.querySelector('h1');
  const hs = h1 && styleOf(h1);
  const head = h1 && { ...rel(h1.getBoundingClientRect()), size: parseFloat(hs.fontSize), lead: parseFloat(hs.lineHeight), weight: hs.fontWeight };
  const img = root.querySelector('[data-lr-mark] img');
  const markBox = img && img.parentElement.offsetWidth ? rel(img.parentElement.getBoundingClientRect()) : null;
  const sys = root.querySelector('[data-lr-system]');
  const system = sys && sys.offsetWidth ? rel(sys.getBoundingClientRect()) : null;

  cards.forEach(([el, transform, transition]) => { el.style.transform = transform; el.style.transition = transition; });
  return { w: o.width, h: o.height, words, boxes, paras, head, img, markBox, system };
}

export function drawBlueprint(root, scale) {
  const page = measure(root);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(page.w * scale);
  canvas.height = Math.round(page.h * scale);
  const c = canvas.getContext('2d', { alpha: false });
  c.scale(scale, scale);

  const line = (x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const pen = (a = 1, width = 1, dash = []) => { c.strokeStyle = INK(a); c.lineWidth = width; c.setLineDash(dash); };
  const note = (text, x, y, { a = 0.72, size = 10, align = 'left' } = {}) => {
    c.font = `500 ${size}px ${MONO}`; c.fillStyle = INK(a); c.textAlign = align; c.fillText(text, x, y); c.textAlign = 'left';
  };
  // A measured span: line, end ticks, figure in a gap.
  const span = (x0, x1, y, text = String(Math.round(x1 - x0))) => {
    pen(0.6); line(x0, y, x1, y); line(x0, y - 4, x0, y + 4); line(x1, y - 4, x1, y + 4);
    c.font = `500 10px ${MONO}`;
    const w = c.measureText(text).width + 10, mid = (x0 + x1) / 2;
    if (x1 - x0 > w + 12) { c.fillStyle = PAPER; c.fillRect(mid - w / 2, y - 6, w, 12); }
    note(text, mid, x1 - x0 > w + 12 ? y + 3.5 : y - 7, { align: 'center', a: 0.85 });
  };

  // Paper and grid
  c.fillStyle = PAPER; c.fillRect(0, 0, page.w, page.h);
  const left = page.head?.x ?? 0;
  for (let i = Math.ceil(-left / 24), x; (x = left + i * 24) < page.w; i++) { pen(i % 5 ? 0.07 : 0.17); line(x + 0.5, 0, x + 0.5, page.h); }
  for (let y = 0, j = 0; y < page.h; y += 24, j++) { pen(j % 5 ? 0.07 : 0.17); line(0, y + 0.5, page.w, y + 0.5); }

  // Boxes: outline, handles and size
  for (const b of page.boxes) {
    const r = Math.min(b.radius, b.h / 2, b.w / 2);
    c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, r);
    c.fillStyle = b.solid ? INK(1) : 'rgba(255, 246, 224, 0.34)'; c.fill();
    pen(0.9, 1.25); c.stroke();
    if (b.w < 60) continue;
    c.fillStyle = PAPER; pen(1, 1.25);
    for (const [x, y] of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]) { c.beginPath(); c.rect(x - 2.5, y - 2.5, 5, 5); c.fill(); c.stroke(); }
    if (b.h > 80) note(`${Math.round(b.w)} × ${Math.round(b.h)}  r${Math.round(b.radius)}`, b.x + b.w - 10, b.y + 17, { align: 'right' });
  }

  // Headline guides, run out into the margins
  const heads = page.words.filter((w) => w.head);
  if (page.head) {
    for (const top of new Set(heads.map((w) => Math.round(w.y)))) {
      const w = heads.find((k) => Math.round(k.y) === top);
      c.font = w.font;
      const m = c.measureText('x'), base = w.y + (w.h * m.fontBoundingBoxAscent) / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
      const end = Math.max(...heads.filter((k) => Math.round(k.y) === top).map((k) => k.x + k.w));
      pen(0.55, 1, [5, 4]);
      for (const y of [base, base - m.actualBoundingBoxAscent, base - c.measureText('E').actualBoundingBoxAscent]) line(Math.max(0, left - 60), y, Math.min(page.w, end + 90), y);
    }
    c.setLineDash([]);
    if (page.w > 700) {
      const last = heads[heads.length - 1];
      note(`h1  ${page.head.size}/${Math.round(page.head.lead)}  ${page.head.weight}`, last.x + last.w + 14, last.y + last.h + 5);
    }
  }

  // Words, in register
  for (const w of page.words) {
    c.font = w.font;
    if ('letterSpacing' in c) c.letterSpacing = w.spacing === 'normal' ? '0px' : w.spacing;
    const m = c.measureText(w.text);
    const base = w.y + (w.h * m.fontBoundingBoxAscent) / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
    const onSolid = page.boxes.some((b) => b.solid && w.x >= b.x && w.x + w.w <= b.x + b.w + 1 && w.y >= b.y && w.y < b.y + b.h);
    if (w.big) {
      c.fillStyle = INK(0.1); c.fillText(w.text, w.x, base);
      pen(1, 1.3); c.lineJoin = 'round'; c.strokeText(w.text, w.x, base);
    } else {
      c.fillStyle = onSolid ? PAPER : INK(1); c.fillText(w.text, w.x, base);
    }
    if (w.link) { pen(0.9, 1.25); line(w.x, base + 3.5, w.x + w.w, base + 3.5); }
  }
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  if (page.w > 700) {
    const whole = []; // pieces of one hyphenated word count as one
    for (const w of heads) {
      const prev = whole[whole.length - 1];
      if (prev && Math.abs(prev[1] - w.x) < 1.5 && prev[2] === w.y) prev[1] = w.x + w.w; else whole.push([w.x, w.x + w.w, w.y]);
    }
    whole.forEach(([x0, x1, y]) => x1 - x0 > 60 && span(x0, x1, y - 7));
  }

  // Paragraph brackets, where there is a margin to put them in
  if (left > 96) {
    for (const p of page.paras) {
      const x = p.x - 16;
      pen(0.7); line(x, p.y + 4, x, p.y + p.h - 4); line(x, p.y + 4, x + 6, p.y + 4); line(x, p.y + p.h - 4, x + 6, p.y + p.h - 4);
      note(`p  ${p.size}/${Math.round(p.lead)}`, x - 8, p.y + p.h / 2, { align: 'right' });
      note(`${Math.round(p.h / p.lead)} lines`, x - 8, p.y + p.h / 2 + 14, { align: 'right' });
    }
  }

  if (page.markBox && page.img.complete && page.img.naturalWidth) drawMark(c, page.img, page.markBox, { INK, pen, line, note, span }, scale);
  if (page.system) drawSystem(c, page.system, { INK, pen, line, note, MONO });
  return canvas;
}
