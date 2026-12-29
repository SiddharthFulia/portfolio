// The heading as a picture, letter by letter where the page has it, so the
// silk can take it over without a jump.
const PAD = 12;

const gradientOf = (c, el, box) => {
  const css = getComputedStyle(el).backgroundImage;
  const stops = [...css.matchAll(/(rgba?\([^)]+\))\s+([\d.]+)%/g)];
  if (!stops.length) return null;
  const turn = (parseFloat(css.match(/([\d.]+)deg/)?.[1] ?? 180) * Math.PI) / 180, sx = Math.sin(turn), sy = -Math.cos(turn);
  const half = (Math.abs(box.width * sx) + Math.abs(box.height * sy)) / 2, x = box.left + box.width / 2, y = box.top + box.height / 2;
  const g = c.createLinearGradient(x - sx * half, y - sy * half, x + sx * half, y + sy * half);
  stops.forEach(([, color, at]) => g.addColorStop(at / 100, color));
  return g;
};

/** Returns { canvas, x, y, w, h }, the place measured from `origin` in CSS px. */
export function printHeading(h1, origin, scale) {
  const words = [...h1.querySelectorAll('[data-word]')], boxes = words.map((el) => el.getBoundingClientRect());
  const left = Math.min(...boxes.map((b) => b.left)) - PAD, top = Math.min(...boxes.map((b) => b.top)) - PAD;
  const w = Math.max(...boxes.map((b) => b.right)) + PAD - left, h = Math.max(...boxes.map((b) => b.bottom)) + PAD - top;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * scale); canvas.height = Math.ceil(h * scale);
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  c.translate(-left, -top);
  const range = document.createRange();
  words.forEach((el, k) => {
    const s = getComputedStyle(el), letters = el.firstChild;
    c.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    c.fillStyle = gradientOf(c, el, boxes[k]) || s.color;
    const { fontBoundingBoxAscent: up } = c.measureText('x');
    for (let i = 0; i < letters.length; i++) {
      range.setStart(letters, i); range.setEnd(letters, i + 1);
      const r = range.getBoundingClientRect();
      c.fillText(letters.data[i], r.left, r.top + up);
    }
  });
  return { canvas, x: left - origin.left, y: top - origin.top, w: canvas.width / scale, h: canvas.height / scale };
}
