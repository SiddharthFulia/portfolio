// What the pictures on the drum do when they come to the front: each one has a
// moment of its own, drawn from its still. t runs from 0 to 1 and both ends are
// the still itself, so a moment can start and stop without a jump.
const ramp = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k) };
const hump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));

// Draw the still as a camera would see it: zoom about a point, turn, slide.
function shot(c, { x = 0.5, y = 0.5, zoom = 1, turn = 0, dx = 0, dy = 0 }) {
  const { ctx, img, W, H } = c;
  ctx.save();
  ctx.translate(x * W + dx * W, y * H + dy * H);
  ctx.rotate(turn);
  ctx.scale(zoom, zoom);
  ctx.drawImage(img, -x * W, -y * H, W, H);
  ctx.restore();
}

// Parts of the still that lift off one after another.
function tiles(c, t, rects, { dim = 0.45, lift = 0.09 } = {}) {
  const { ctx, img, W, H } = c;
  shot(c, {});
  ctx.fillStyle = `rgb(8 8 12 / ${dim * hump(t, 0, 0.12, 0.82, 1)})`;
  ctx.fillRect(0, 0, W, H);
  rects.forEach(([x, y, w, h], i) => {
    const a = 0.08 + (i / rects.length) * 0.56;
    const up = hump(t, a, a + 0.09, a + 0.17, a + 0.34);
    const lit = Math.max(ramp(t, a, a + 0.09), 1 - ramp(t, 0, 0.1));
    const k = 1 + lift * up;
    ctx.globalAlpha = lit;
    ctx.drawImage(img, x * img.width, y * img.height, w * img.width, h * img.height,
      (x + w / 2) * W - (w * W * k) / 2, (y + h / 2) * H - (h * H * k) / 2, w * W * k, h * H * k);
  });
  ctx.globalAlpha = 1;
}

// Where the tiles of the two page pictures are: [x, y, w, h], in lifting order.
const COLS = [0.022, 0.345, 0.665];
const FLAGS = [0, 1, 2, 3, 4].flatMap((d) => [0, 1, 2].filter((r) => d - r >= 0 && d - r < 3).map((r) => [COLS[d - r], 0.031 + r * 0.3215, 0.311, 0.294]));
const QUOTES = [[0.019, 0.033, 0.313, 0.427], [0.345, 0.033, 0.312, 0.327], [0.669, 0.035, 0.311, 0.376], [0.345, 0.382, 0.312, 0.427], [0.019, 0.482, 0.313, 0.427], [0.669, 0.438, 0.311, 0.369]];
const STATS = [[0.362, 0.715], [0.438, 0.721], [0.513, 0.736], [0.591, 0.725], [0.667, 0.736], [0.742, 0.713]]; // y, where the bar ends

const MOMENTS = {
  // The creature hops and its stats count up.
  pokedex: [2.6, (c, t) => {
    const { ctx, img, W, H } = c;
    shot(c, {});
    const s = 0.42; // the creature's share of the width
    ctx.fillStyle = '#0a0a0c';
    ctx.fillRect(0, 0, s * W, H);
    const hop = Math.abs(Math.sin(ramp(t, 0.04, 0.72) * Math.PI * 3)) * (1 - ramp(t, 0.3, 0.74) * 0.6);
    const squash = 1 - 0.1 * (1 - hop) * hump(t, 0.02, 0.08, 0.6, 0.74);
    const foot = 0.8 * H;
    const mid = 0.233 * W;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 0.56 * W, H);
    ctx.clip();
    ctx.translate(mid, foot - hop * 0.13 * H);
    ctx.scale(2 - squash, squash);
    ctx.drawImage(img, 0, 0, s * img.width, img.height, -mid, -foot, s * W, H);
    ctx.restore();
    STATS.forEach(([y, end], i) => {
      const full = Math.min(1, ramp(t, 0.16 + i * 0.07, 0.42 + i * 0.07) + 1 - ramp(t, 0.02, 0.1));
      if (full >= 1) return;
      const from = 0.667 + (end - 0.667) * full;
      ctx.fillStyle = '#191820';
      ctx.fillRect(from * W, (y - 0.002) * H, (end + 0.004 - from) * W, 0.024 * H);
    });
  }],
  // The portal turns, faster towards its middle.
  rickmorty: [3.6, (c, t) => {
    const { ctx, W, H, soft } = c;
    shot(c, {});
    const p = soft();
    const g = p.ctx;
    ctx.globalAlpha = hump(t, 0, 0.05, 0.95, 1);
    for (const [r, turns] of [[0.41, 1], [0.29, 2], [0.17, 3]]) {
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, W, H);
      shot({ ...c, ctx: g }, { x: 0.509, y: 0.5, turn: ramp(t, 0, 1) * Math.PI * 2 * turns });
      g.globalCompositeOperation = 'destination-in';
      const hole = g.createRadialGradient(0.509 * W, H / 2, r * H * 0.6, 0.509 * W, H / 2, r * H);
      hole.addColorStop(0, '#000');
      hole.addColorStop(1, 'transparent');
      g.fillStyle = hole;
      g.fillRect(0, 0, W, H);
      ctx.drawImage(p.canvas, 0, 0);
    }
    ctx.globalAlpha = 1;
  }],
  // The long exposure, exposed again: the light climbs from the pad.
  launches: [3.2, (c, t) => {
    const { ctx, W, H, soft } = c;
    shot(c, {});
    const dark = hump(t, 0, 0.1, 0.16, 0.86);
    const y = 0.78 - 0.84 * ramp(t, 0.14, 0.74) ** 1.25; // the rocket
    ctx.fillStyle = `rgb(6 7 12 / ${0.8 * dark})`;
    ctx.fillRect(0, 0, W, H);
    if (!dark) return;
    // What the light has reached so far: a column with soft sides, cut at the rocket.
    const p = soft();
    const g = p.ctx;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    shot({ ...c, ctx: g }, {});
    g.globalCompositeOperation = 'destination-in';
    const sides = g.createLinearGradient(0.44 * W, 0, 0.84 * W, 0);
    [[0, 0], [0.32, 1], [0.68, 1], [1, 0]].forEach(([at, a]) => sides.addColorStop(at, `rgb(0 0 0 / ${a})`));
    g.fillStyle = sides;
    g.fillRect(0, 0, W, H);
    const cut = g.createLinearGradient(0, (y - 0.03) * H, 0, (y + 0.05) * H);
    cut.addColorStop(0, 'rgb(0 0 0 / 0)');
    cut.addColorStop(1, 'rgb(0 0 0 / 1)');
    g.fillStyle = cut;
    g.fillRect(0, 0, W, H);
    ctx.globalAlpha = dark;
    ctx.globalCompositeOperation = 'lighten';
    ctx.drawImage(p.canvas, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (y < -0.02 || t < 0.12) return;
    const x = (0.62 + 0.0475 * (1 - Math.min(y, 0.7) / 0.7) ** 2) * W;
    const glow = ctx.createRadialGradient(x, y * H, 0, x, y * H, 0.2 * H);
    glow.addColorStop(0, 'rgb(255 246 224 / 0.95)');
    glow.addColorStop(0.18, 'rgb(255 214 150 / 0.5)');
    glow.addColorStop(1, 'rgb(255 180 100 / 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 0.2 * H, (y - 0.2) * H, 0.4 * H, 0.4 * H);
  }],
  // The hand of cards sways and catches the light.
  mtg: [2.8, (c, t) => {
    const { ctx, W, H } = c;
    const s = Math.sin(t * Math.PI * 2) * (1 - t) * 1.3;
    shot(c, { y: 1.15, turn: s * 0.075, zoom: 1 + 0.07 * hump(t, 0, 0.3, 0.6, 1) });
    const x = -0.4 + 1.9 * ramp(t, 0.1, 0.85);
    const light = ctx.createLinearGradient((x - 0.16) * W, 0, (x + 0.16) * W, 0.12 * W);
    light.addColorStop(0, 'rgb(255 255 255 / 0)');
    light.addColorStop(0.5, 'rgb(255 255 255 / 0.55)');
    light.addColorStop(1, 'rgb(255 255 255 / 0)');
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }],
  // Closer. And closer.
  memes: [2.6, (c, t) => {
    const zoom = 1 + 0.35 * ramp(t, 0.1, 0.15) + 0.55 * ramp(t, 0.34, 0.39) - 0.9 * ramp(t, 0.72, 1);
    shot(c, { x: 0.47, y: 0.53, zoom });
  }],
  // Along the table.
  food: [4, (c, t) => {
    const zoom = 1 + 0.4 * hump(t, 0, 0.3, 0.7, 1);
    shot(c, { zoom, dx: Math.sin(t * Math.PI * 2) * 0.17 * (zoom - 1) / 0.4 });
  }],
  // The head tilts, first one way, then the other.
  dogs: [3, (c, t) => {
    const k = hump(t, 0, 0.2, 0.8, 1);
    const tilt = -ramp(t, 0.12, 0.26) + 2 * ramp(t, 0.46, 0.6) - ramp(t, 0.8, 0.96);
    shot(c, { x: 0.56, y: 0.5, zoom: 1 + 0.24 * k, turn: tilt * 0.1 });
  }],
  countries: [3, (c, t) => tiles(c, t, FLAGS)],
  quotes: [3, (c, t) => tiles(c, t, QUOTES)],
};

/* Plays one moment across the strips of a card. slices[j] = [x, w] is the part
   of the picture that strip j shows, as shares of its width. Returns stop(). */
export function playMoment({ id, src, canvases, slices, onDone }) {
  const moment = MOMENTS[id];
  if (!moment) return () => {};
  const [secs, draw] = moment;
  let raf = 0;
  let dead = false;
  const img = new Image();
  img.src = src;
  img.decode().then(() => {
    if (dead) return;
    const first = canvases[0].getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const H = Math.min(720, Math.round(canvases[0].offsetHeight * dpr));
    if (!first.width || !H) return;
    const W = Math.round((H * img.width) / img.height);
    const board = () => {
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      return { canvas, ctx: canvas.getContext('2d') };
    };
    const main = board();
    let spare = null;
    const scene = { ctx: main.ctx, img, W, H, soft: () => (spare ||= board()) };
    const pens = canvases.map((canvas, j) => {
      canvas.width = Math.ceil(slices[j][1] * W);
      canvas.height = H;
      const pen = canvas.getContext('2d', { alpha: false });
      pen.fillStyle = '#0a0a0c'; // as behind the still, where a card shows more than the picture
      pen.fillRect(0, 0, canvas.width, H);
      return pen;
    });
    const t0 = performance.now();
    let shown = false;
    const frame = (now) => {
      const t = Math.min(1, Math.max(0, now - t0) / 1000 / secs);
      draw(scene, t);
      pens.forEach((pen, j) => pen.drawImage(main.canvas, slices[j][0] * W, 0, slices[j][1] * W, H, 0, 0, pen.canvas.width, H));
      if (!shown) { shown = true; canvases.forEach((canvas) => { canvas.dataset.on = ''; }); }
      if (t < 1) raf = requestAnimationFrame(frame);
      else onDone();
    };
    raf = requestAnimationFrame(frame);
  }).catch(() => {});
  return () => { dead = true; cancelAnimationFrame(raf); };
}
