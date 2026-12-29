// The two pictures on the working drawing: the SF mark under construction,
// and the system the hero's first paragraph describes.

// Where the mark sits inside /logo-sf.webp (1536 x 1024), with a little air.
export const MARK = { src: '/logo-sf.webp', w: 1536, h: 1024, x: 440, y: 270, cw: 644, ch: 430 };

// Line art from the finished artwork: every edge in it, inked. Worked out once.
let traced = null;
export function trace(img) {
  if (traced) return traced;
  const { x, y, cw, ch } = MARK;
  const cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.drawImage(img, x, y, cw, ch, 0, 0, cw, ch);
  const pic = c.getImageData(0, 0, cw, ch), d = pic.data;
  const lum = new Float32Array(cw * ch);
  for (let i = 0; i < lum.length; i++) {
    const a = d[i * 4 + 3] / 255;
    lum[i] = 1.25 * (1 - a) + a * (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255;
  }
  for (let j = 0; j < ch; j++) {
    for (let i = 0; i < cw; i++) {
      const k = j * cw + i;
      let e = 0;
      if (i && j && i < cw - 1 && j < ch - 1) {
        const gx = lum[k - cw + 1] + 2 * lum[k + 1] + lum[k + cw + 1] - lum[k - cw - 1] - 2 * lum[k - 1] - lum[k + cw - 1];
        const gy = lum[k + cw - 1] + 2 * lum[k + cw] + lum[k + cw + 1] - lum[k - cw - 1] - 2 * lum[k - cw] - lum[k - cw + 1];
        e = Math.min(1, Math.max(0, Math.hypot(gx, gy) * 0.62 - 0.22));
      }
      // edge in full ink, body in a light wash
      const wash = d[k * 4 + 3] / 255 * 0.12;
      d[k * 4] = 26; d[k * 4 + 1] = 18; d[k * 4 + 2] = 6;
      d[k * 4 + 3] = 255 * Math.max(e, wash);
    }
  }
  c.putImageData(pic, 0, 0);
  traced = cv;
  return cv;
}

export function drawMark(c, img, box, { INK, pen, line, note, span }) {
  const k = box.w / MARK.cw;
  const X = (x) => box.x + (x - MARK.x) * k, Y = (y) => box.y + (y - MARK.y) * k;
  const ring = (x, y, r, cross = true) => {
    pen(0.55, 1); c.beginPath(); c.arc(X(x), Y(y), r * k, 0, Math.PI * 2); c.stroke();
    if (cross) { line(X(x) - 5, Y(y), X(x) + 5, Y(y)); line(X(x), Y(y) - 5, X(x), Y(y) + 5); }
  };
  // Guides fitted to the artwork, in its own pixels; the drawing goes on top
  pen(0.5, 1, [6, 4]);
  line(X(701), Y(684), X(1006), Y(282)); // axis of the F's stem
  for (const y of [292, 610]) line(X(430), Y(y), X(1090), Y(y));                                              // cap and base
  c.setLineDash([]);
  ring(780, 334, 42); ring(630, 526, 83); ring(1016, 627, 23); ring(926, 654, 16); ring(964, 621, 8, false); ring(961, 662, 7, false);
  c.imageSmoothingQuality = 'high';
  c.drawImage(trace(img), box.x, box.y, box.w, box.h);
  span(X(459), X(1064), Y(694), '605');
  note('R83', X(536), Y(462), { align: 'right' });
  note('R42', X(838), Y(318));
  note('37°', X(1012), Y(286));
  c.fillStyle = INK(1);
}

// prompt -> agent, and everything feeding the runtime. Wording and figures
// come from the paragraph on the page.
const NODES = {
  prompt: [0, 0, 'prompt', ''],
  oz: [1, 0, 'Getoz', 'build, version, publish'],
  ops: [2, 0, 'Tryworkflows', 'ops layer'],
  api: [0, 1, '100+ REST APIs', 'backend'],
  run: [1, 1, 'agent runtime', ''],
  data: [2, 1, 'data plane', ''],
  sites: [1, 2, 'GSC + GA4', '200+ sites'],
  mq: [2, 2, 'RabbitMQ', '10K+ jobs/day'],
};
const EDGES = [['prompt', 'oz'], ['oz', 'run'], ['ops', 'run'], ['api', 'run'], ['data', 'run'], ['sites', 'mq'], ['mq', 'data']];

export function drawSystem(c, box, { INK, pen, line, note, MONO }) {
  const gap = box.w < 360 ? 14 : 28, w = (box.w - gap * 2) / 3, h = Math.min(46, (box.h - gap * 2 - 18) / 3), row = (box.h - 18 - h) / 2;
  const at = (id) => { const [i, j] = NODES[id]; return { x: box.x + i * (w + gap), y: box.y + 18 + j * row, i, j }; };
  note('system, as described on the left', box.x, box.y + 4);
  const arrow = (x, y, a) => {
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = INK(1);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, -3.5); c.lineTo(-8, 3.5); c.fill(); c.restore();
  };
  for (const [from, to] of EDGES) {
    const a = at(from), b = at(to);
    pen(1, 1.25);
    if (a.j === b.j) {
      const right = b.i > a.i, x0 = right ? a.x + w : a.x, x1 = right ? b.x : b.x + w, y = a.y + h / 2;
      line(x0, y, x1, y); arrow(x1, y, right ? 0 : Math.PI);
    } else if (a.i === b.i) {
      const down = b.j > a.j, x = a.x + w / 2, y0 = down ? a.y + h : a.y, y1 = down ? b.y : b.y + h;
      line(x, y0, x, y1); arrow(x, y1, down ? Math.PI / 2 : -Math.PI / 2);
    } else {
      const x0 = a.x + w * 0.3, x1 = b.x + w * 0.8, y0 = a.y + h, y1 = b.y, mid = (y0 + y1) / 2;
      line(x0, y0, x0, mid); line(x0, mid, x1, mid); line(x1, mid, x1, y1); arrow(x1, y1, Math.PI / 2);
    }
  }
  for (const id in NODES) {
    const [, , title, sub] = NODES[id], { x, y } = at(id), key = id === 'run';
    c.beginPath(); c.roundRect(x, y, w, h, 6);
    c.fillStyle = key ? INK(1) : '#fff1cf'; c.fill(); pen(1, 1.25); c.stroke();
    c.textAlign = 'center'; c.fillStyle = key ? '#f6b23c' : INK(1);
    const fit = (text, size, weight) => { // shrink to the box rather than run over it
      c.font = `${weight} ${size}px ${MONO}`;
      const px = size * Math.min(1, (w - 10) / c.measureText(text).width);
      c.font = `${weight} ${px}px ${MONO}`;
      return px;
    };
    const small = sub && fit(sub, 9.5, 500) > 7 ? sub : ''; // too long for a narrow box: leave it out
    fit(title, 12, 600);
    c.fillText(title, x + w / 2, y + h / 2 + (small ? -3 : 4));
    if (small) { fit(small, 9.5, 500); c.fillStyle = INK(0.75); c.fillText(small, x + w / 2, y + h / 2 + 12); }
    c.textAlign = 'left';
  }
}
