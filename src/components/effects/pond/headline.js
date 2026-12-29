// The headline as a picture, letter for letter where the real one stands, so
// that the water can bend it. The real one stays in the page.
const PAD = 36; // px of room for the letters to swim in

const inGradient = (s) => s.backgroundImage.startsWith('linear-gradient') && s.backgroundClip === 'text';

// The site's gradient words: linear-gradient(100deg, …) over the word's own box.
function gradient(c, css, r) {
  const turn = (parseFloat(css.match(/([\d.]+)deg/)?.[1] ?? 180) * Math.PI) / 180, dx = Math.sin(turn), dy = -Math.cos(turn);
  const half = (Math.abs(r.width * dx) + Math.abs(r.height * dy)) / 2, x = r.left + r.width / 2, y = r.top + r.height / 2;
  const fill = c.createLinearGradient(x - dx * half, y - dy * half, x + dx * half, y + dy * half);
  for (const [, colour, stop] of css.matchAll(/(rgba?\([^)]+\)) ([\d.]+)%/g)) fill.addColorStop(stop / 100, colour);
  return fill;
}

/** { canvas, x, y, w, h }: the picture and its place from the window's upper left, or null when it cannot be exact. */
export function paintHeadline(h1, ratio) {
  const c = document.createElement('canvas').getContext('2d');
  if (!('letterSpacing' in c)) return null;
  const box = h1.getBoundingClientRect(), snap = (v) => Math.floor(v * ratio) / ratio;
  const x = snap(box.left - PAD), y = snap(box.top - PAD), w = Math.ceil(box.width + PAD * 2), h = Math.ceil(box.height + PAD * 2);
  c.canvas.width = Math.round(w * ratio); c.canvas.height = Math.round(h * ratio);
  c.setTransform(ratio, 0, 0, ratio, -x * ratio, -y * ratio);
  c.textRendering = 'optimizeLegibility';
  const range = document.createRange(), walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.data.trim()) continue;
    const el = node.parentElement, s = getComputedStyle(el);
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    c.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    c.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
    c.fillStyle = inGradient(s) ? gradient(c, s.backgroundImage, el.getBoundingClientRect()) : s.color;
    const m = c.measureText(node.data);
    c.fillText(node.data, r.left, r.top + (r.height * m.fontBoundingBoxAscent) / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent));
  }
  return { canvas: c.canvas, x, y, w: c.canvas.width / ratio, h: c.canvas.height / ratio };
}
