// A generative adversarial network: two small nets against each other. The maker turns noise into rows, the judge tells real
// rows from made ones, and each learns from the other. Four losses, and a stretch at the start in which groups are forgotten on purpose.
import { apply, spread, unapply } from '../../core/data.js';
import { fitTo, flowOf, readable, say, someRows } from '../../core/fit.js';
import { eigSym, gram } from '../../core/linalg.js';
import { makeOptimiser } from '../../core/optim.js';
import { makeRng } from '../../core/rng.js';
import { asFunction, makeNet, norm } from '../../core/nn/index.js';

const LOOKS = 80;                                        // how often the made rows are measured in one run, watched or not
const MADE = 400;                                        // made rows that are measured
const DRAWN = 300;                                       // made rows in the picture
const SLOW = 0.1;                                        // the judge's speed, in rates of the maker, while groups are forgotten on purpose
const SW = '\\mathrm{SW}';                                // the sign of the distance in page.js
const LENGTH = { calm: '\\lVert \\nabla_x s(x) \\rVert', hold: '\\lVert \\nabla_{\\hat x} s(\\hat x) \\rVert' };          // the length of the slope, as it stands in both penalties
const LOGS = new Set(['original', 'nonsaturating']);     // the ways whose judge gives a probability

/* ── The two nets ── */

/** Both nets in one list of numbers, the maker's first. mean and scale bring rows to one scale; pictures go to −1 … 1. */
function build({ d, noise, width, way, picture = null, mean, scale }, rng = makeRng(1)) {
  const net = makeNet({ rng }), G = net.mlp([noise, width, width, d], { act: 'relu', name: 'maker' }), cut = net.size;
  const A = net.dense(d, width, { start: 'he', name: 'judge.1' }), B = net.dense(width, width, { start: 'he', name: 'judge.2' }), C = net.dense(width, 1, { name: 'judge.3' });
  const bend = (z) => net.leakyRelu(z, 0.2);
  return {
    d, noise, width, way, picture, mean, scale, net, cut, round: 0,          // round: whose weights are kept
    make: (z) => (picture ? net.tanh(G(z)) : G(z)),
    judge: (x) => { const z1 = A(x), z2 = B(bend(z1)); return { s: C(bend(z2)), z1, z2 }; },
    /** ∂s/∂x for every row, written as operations of the tape, so that a loss may contain it and be derived once more. */
    slopes({ z1, z2 }) {
      const steep = ({ data, shape }) => { const out = new Float64Array(shape[0] * shape[1]); for (let i = 0; i < out.length; i++) out[i] = data[i] > 0 ? 1 : 0.2; return net.input(out, shape); };
      const back = net.mul(net.matmul(net.mul(steep(z2), net.reshape(C.W, [width])), B.W, true), steep(z1));
      return net.matmul(back, A.W, true);
    },
  };
}
const noiseFor = (noise, d) => noise || (d > 3 ? 8 : 2);
const countOf = (d, noise, width) => [(noise + 1) * width + (width + 1) * width + (width + 1) * d, (d + 1) * width + (width + 1) * width + width + 1];

/* ── The losses ── */

/** What the judge makes small. a: its numbers for real rows, b: for made ones. */
function judgeLoss({ net, way }, a, b) {
  if (LOGS.has(way)) return net.add(net.mean(net.softplus(net.scale(a, -1))), net.mean(net.softplus(b)));          // −log D(x) − log(1 − D(G(z)))
  if (way === 'squares') return net.scale(net.add(net.mean(net.square(net.scale(a, 1, -1))), net.mean(net.square(b))), 0.5);
  return net.sub(net.mean(b), net.mean(a));
}
/** What the maker makes small. b: the judge's numbers for made rows. */
function makerLoss({ net, way }, b) {
  if (way === 'original') return net.scale(net.mean(net.softplus(b)), -1);                                          // log(1 − D(G(z)))
  if (way === 'nonsaturating') return net.mean(net.softplus(net.scale(b, -1)));                                     // −log D(G(z))
  if (way === 'squares') return net.scale(net.mean(net.square(net.scale(b, 1, -1))), 0.5);
  return net.scale(net.mean(b), -1);
}
/** Half of γ times the mean squared slope at the real rows. */
const calmLoss = ({ net }, slopes, gamma) => net.scale(net.sum(net.square(slopes)), gamma / (2 * slopes.shape[0]));
/** λ times the mean squared distance of the slope's length from 1. */
const lengths = ({ net }, slopes) => net.sqrt(net.scale(net.sum(net.square(slopes), 1), 1, 1e-12));
const holdLoss = ({ net }, long, lambda) => net.scale(net.mean(net.square(net.scale(long, 1, -1))), lambda);

/** What one round costs, and the sizes behind it: numbers of both nets, units of all layers, work of the penalty as a multiple. */
function roundOf(d, params, way) {
  const { size, turns, width } = params, noise = noiseFor(params.noise, d), [g, j] = countOf(d, noise, width), units = 4 * width + noise + d, penalty = way === 'wasserstein' ? 3 : params.calm > 0 ? 1.5 : 0;
  return { g, j, units, penalty, round: 1.6 * (size * (turns * (g + (6 + 4 * penalty) * j + 60 * units * (1 + penalty / 2)) + 3 * (g + j) + 40 * units) + (turns * j + g) * 8) };
}

const count = (n, word) => `${readable(n)} ${word}${n === 1 ? '' : 's'}`;
const meanOf = (x) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i]; return s / x.length; };
const sigmoid = (v) => 1 / (1 + Math.exp(-v));
/** The judge's opinion as it is told: a probability, or its plain number. */
const opinion = (way, x) => (LOGS.has(way) ? meanOf(x.map(sigmoid)) : meanOf(x));

/**
 * The training itself, one round after the other: the judge learns `turns` times, then the maker once.
 * real(m) fills a tensor with m real rows. tell: what happened inside, for the pictures, or null.
 */
function trainer(s, params) {
  const { net, cut, way, noise, d } = s, { rate, lead, turns, calm, hold, size } = params, W = way === 'wasserstein';
  const how = { beta1: W ? 0 : 0.5, beta2: 0.9 }, goMaker = makeOptimiser('adam', { rate, ...how }, cut), goJudge = makeOptimiser('adam', { rate: rate * lead, ...how }, net.size - cut);
  const part = (x, maker) => (maker ? x.subarray(0, cut) : x.subarray(cut));
  const now = { judge: null, maker: null, slope: 0 };      // no loss is known before the first step
  return {
    now, goMaker, goJudge,
    /** slow: the judge learns at a tenth of the speed of the maker and without a penalty. fall: the rate of this round as a share. */
    judge(real, rng, { slow = false, fall = 1 } = {}, tell = null) {
      net.start();
      const x = real(net), m = x.shape[0], fake = net.stop(s.make(net.noise([m, noise], rng))), a = s.judge(x), b = s.judge(fake);
      const plain = judgeLoss(s, a.s, b.s);
      let loss = plain;
      if (W) {
        const mix = new Float64Array(m * d);
        for (let i = 0; i < m; i++) { const e = rng.next(); for (let j = i * d; j < i * d + d; j++) mix[j] = e * x.data[j] + (1 - e) * fake.data[j]; }
        const long = lengths(s, s.slopes(s.judge(net.input(mix, [m, d]))));
        now.slope = meanOf(long.data);
        if (!slow) loss = net.add(loss, holdLoss(s, long, hold));
      } else if ((calm > 0 && !slow) || tell) {
        const slopes = s.slopes(a);
        now.slope = meanOf(lengths(s, slopes).data);
        if (calm > 0 && !slow) loss = net.add(loss, calmLoss(s, slopes, calm));
      }
      net.backward(loss);
      now.judge = plain.item();                                // without the penalty, so that it can be compared
      tell?.({ real: opinion(way, a.s.data), made: opinion(way, b.s.data), slope: now.slope });
      goJudge(part(net.theta, false), part(net.grad, false), rate * fall * (slow ? SLOW : lead));
    },
    maker(rng, { fall = 1 } = {}, tell = null) {
      net.start();
      const fake = s.make(net.noise([size, noise], rng)), loss = makerLoss(s, s.judge(fake).s);
      net.backward(loss);
      now.maker = loss.item();
      tell?.({ rows: fake.data.slice(), pull: fake.grad.map((v) => -v * size), m: size });
      goMaker(part(net.theta, true), part(net.grad, true), rate * fall);
    },
  };
}

/** The weights of both nets, without the offsets, which start at 0. */
const weightsOf = ({ net, cut }) => { const of = (maker) => net.parts.reduce((a, { shape, from, to }) => a + (shape.length > 1 && from < cut === maker ? to - from : 0), 0); return `the maker has ${readable(of(true))}, the judge ${readable(of(false))}`; };
/** The losses of the last step, as far as there was one. */
const lossesOf = ({ judge, maker }) => ({ ...(judge === null ? {} : { judge }), ...(maker === null ? {} : { maker }) });
/** New rows in the scale of the nets, from given noise. */
function rowsFrom(s, Z, m) {
  const out = new Float64Array(m * s.d);
  s.net.inChunks(m, 512, (a, b) => { out.set(s.make(s.net.rows(Z, s.noise, a, b)).data, a * s.d); });
  return out;
}
/** What a distance of 1 is: rows are brought to one scale before the nets see them. */
const unitOf = (s) => (s.picture ? 'where 1 is half the range of a pixel' : `counted in deviations of the ${s.d === 1 ? 'column' : 'columns'}`);
const noiseOf = (m, noise, rng) => Float64Array.from({ length: m * noise }, () => rng.normal());
/** The judge's plain number for every row, in the scale of the nets. */
function judged(s, Z, n) {
  const out = new Float64Array(n);
  s.net.inChunks(n, 1024, (a, b) => { out.set(s.judge(s.net.rows(Z, s.d, a, b)).s.data, a); });
  return out;
}
const scaled = (s, X, n) => apply(X, n, s.d, s);

/* ── How good are the made rows? Measured on rows, never by the losses ── */

/**
 * A ruler for made rows, from at most 400 real ones (in the scale of the nets):
 *   distance  the mean over directions of how far the made rows would have to move to lie like the real ones (sliced Wasserstein distance)
 *   fits      share of made rows inside the ball of some real row; the ball of a row reaches to its fifth neighbour
 *   covered   share of real rows with a made row inside their ball
 *   groups    how many groups get at least a quarter of their fair share in rows that fit. Only with classes, which training never sees
 *   near      share of the made rows that are nearest to a row of each group, fitting or not
 */
function rulerOf(Z, y, n, d, classes) {
  const rows = someRows(n, Math.min(MADE, Math.max(60, Math.floor(Math.sqrt(4e6 / d))))), R = rows.length, P = new Float64Array(R * d), rng = makeRng('ruler');
  for (let i = 0; i < R; i++) P.set(Z.subarray(rows[i] * d, rows[i] * d + d), i * d);
  // squared distance of two rows. Beyond `most` nobody asks for the exact number, so the rest of the columns is left out
  const far = (A, i, B, j, most = Infinity) => {
    let sum = 0, a = i * d, b = j * d;
    for (let q = 0; q < d && sum <= most;) for (const to = Math.min(d, q + 8); q < to; q++) { const v = A[a++] - B[b++]; sum += v * v; }
    return sum;
  };
  const ball = new Float64Array(R), list = new Float64Array(R);
  for (let i = 0; i < R; i++) { for (let j = 0; j < R; j++) list[j] = far(P, i, P, j); ball[i] = Math.max(1e-4 * d, list.slice().sort()[Math.min(5, R - 1)]); }
  const many = d === 1 ? 1 : d === 2 ? 16 : 32, ways = new Float64Array(many * d);
  for (let l = 0; l < many; l++) {
    if (d === 1) ways[0] = 1;
    else if (d === 2) { ways[2 * l] = Math.cos((Math.PI * l) / many); ways[2 * l + 1] = Math.sin((Math.PI * l) / many); } else {
      for (let j = 0; j < d; j++) ways[l * d + j] = rng.normal();
      const long = norm(ways.subarray(l * d, l * d + d));
      for (let j = 0; j < d; j++) ways[l * d + j] /= long;
    }
  }
  const along = (A, m, l) => { const out = new Float64Array(m); for (let i = 0; i < m; i++) for (let j = 0; j < d; j++) out[i] += A[i * d + j] * ways[l * d + j]; return out.sort(); };
  // the mean distance of two sorted lists, place by place: on a line this is the least that has to be moved
  const between = (a, b) => { let sum = 0, i = 0, j = 0, at = 0; while (i < a.length && j < b.length) { const next = Math.min((i + 1) / a.length, (j + 1) / b.length); sum += (next - at) * Math.abs(a[i] - b[j]); at = next; if ((i + 1) / a.length <= at) i++; if ((j + 1) / b.length <= at) j++; } return sum; };
  const real = Array.from({ length: many }, (_, l) => along(P, R, l)), group = classes > 1 && y ? Int32Array.from(rows, (r) => y[r]) : null, fair = new Float64Array(group ? classes : 0);
  group?.forEach((c) => { fair[c] += 1 / R; });
  // how far apart two halves of the real rows are, over ten cuts. Halves are half as large, so whole samples differ less by √2
  let floor = 0;
  for (let cut = 0, half = R >> 1; cut < 10 && half > 1; cut++) {
    const order = rng.order(R), one = new Float64Array(half * d), two = new Float64Array(half * d);
    for (let i = 0; i < half; i++) { one.set(P.subarray(order[i] * d, order[i] * d + d), i * d); two.set(P.subarray(order[half + i] * d, order[half + i] * d + d), i * d); }
    for (let l = 0; l < many; l++) floor += between(along(one, half, l), along(two, half, l)) / many / Math.SQRT2 / 10;
  }
  return {
    P, R, rows, group, fair, floor,
    of(F, m) {
      const seen = new Uint8Array(R), share = new Float64Array(fair.length), near = new Float64Array(fair.length);
      let fits = 0, covered = 0, distance = 0, groups = 0;
      for (let i = 0; i < m; i++) {
        let best = Infinity, who = 0, inside = false;
        for (let j = 0; j < R; j++) { const v = far(F, i, P, j, Math.max(ball[j], group ? best : 0)); if (v < best) { best = v; who = j; } if (v <= ball[j]) { seen[j] = 1; inside = true; } }
        if (group) near[group[who]] += 1 / m;
        if (inside) { fits += 1 / m; if (group) share[group[who]] += 1 / m; }
      }
      for (let j = 0; j < R; j++) covered += seen[j] / R;
      for (let l = 0; l < many; l++) distance += between(real[l], along(F, m, l)) / many;
      for (let c = 0; c < fair.length; c++) if (fair[c] > 0 && share[c] >= fair[c] / 4) groups++;
      return { distance, fits: Math.min(1, fits), covered: Math.min(1, covered), groups, share, near };
    },
  };
}

/* ── The pictures ── */

/** Where a row stands in the plane and back: two columns, or for pictures the two directions in which the real ones differ most. */
function planeOf(s, { X, n, d, columns, show }, ruler) {
  const [i, j] = show;
  if (d === 1) return { axes: { x: columns[0], y: 'real below, made above' }, at: (F, r, made) => [F[r] * s.scale[0] + s.mean[0], made ? 1 : 0], back: (u, v, out, o) => { out[o] = (u - s.mean[0]) / s.scale[0]; } };
  if (!s.picture) {
    return {
      axes: { x: columns[i], y: columns[j] }, title: d > 2 ? 'The plane of two columns, all others at their mean' : undefined,
      at: (F, r) => [F[r * d + i] * s.scale[i] + s.mean[i], F[r * d + j] * s.scale[j] + s.mean[j]],
      back: (u, v, out, o) => { out[o + i] = (u - s.mean[i]) / s.scale[i]; out[o + j] = (v - s.mean[j]) / s.scale[j]; },
    };
  }
  const { mean } = spread(ruler.P, ruler.R, d), Q = Float64Array.from(ruler.P, (v, q) => v - mean[q % d]), { vectors } = eigSym(gram(Q, ruler.R, d), d);
  const on = (F, r, k) => { let sum = 0; for (let q = 0; q < d; q++) sum += (F[r * d + q] - mean[q]) * vectors[k * d + q]; return sum; };
  return {
    axes: { x: 'direction 1', y: 'direction 2' }, title: 'Seen along the two widest directions',
    at: (F, r) => [on(F, r, 0), on(F, r, 1)], back: (u, v, out, o) => { for (let q = 0; q < d; q++) out[o + q] = mean[q] + u * vectors[q] + v * vectors[d + q]; },
  };
}

function painter(s, input, ruler, params) {
  const { d, names } = input, plane = planeOf(s, input, ruler), few = Math.min(ruler.R, MADE), W = s.way === 'wasserstein';
  const real = Array.from({ length: few }, (_, i) => plane.at(ruler.P, i, false)), box = fitTo(d === 1 ? [[...real, [real[0][0], 1]]] : [real], { air: 0.3 }), frame = [box.x0, box.x1, box.y0, box.y1];
  const w = 56, h = d === 1 ? 12 : 42, grid = new Float64Array(w * h * d), view = { title: plane.title, axes: plane.axes, box: frame };
  for (let r = 0, i = 0; r < h; r++) for (let q = 0; q < w; q++, i++) plane.back(box.x0 + ((q + 0.5) / w) * (box.x1 - box.x0), box.y0 + ((r + 0.5) / h) * (box.y1 - box.y0), grid, i * d);
  const kind = Float32Array.from({ length: few + DRAWN }, (_, i) => (i < few ? 0 : 1));
  // the picture cuts off what lies outside the box. Rows that are very far away are held a few widths beside it
  const wide = 3 * (box.x1 - box.x0), high = 3 * (box.y1 - box.y0), held = ([x, y]) => [Math.min(box.x1 + wide, Math.max(box.x0 - wide, x)), Math.min(box.y1 + high, Math.max(box.y0 - high, y))];
  const lines = sheetOf(s.noise), game = circles(params, W);
  return {
    /** Real and made rows, and what the judge thinks of every place. */
    plane(F, whole) {
      const x = new Float32Array(few + DRAWN), y = new Float32Array(few + DRAWN), f = judged(s, grid, w * h), field = { w, h, ...box };
      for (let i = 0; i < few + DRAWN; i++) { const p = i < few ? real[i] : held(plane.at(F, i - few, true)); x[i] = p[0]; y[i] = p[1]; }
      if (W) { const middle = meanOf(judged(s, ruler.P, few)); field.v = Float32Array.from(f, (v) => v - middle); } else field.p = Float32Array.from(f, (v) => (LOGS.has(s.way) ? sigmoid(v) : Math.min(1, Math.max(0, v))));
      return { ...(whole ? view : {}), points: { x, y, ...(whole ? { c: kind } : {}) }, field, links: null };
    },
    /** Where the judge's slope sends some of the made rows of this step. */
    pulls({ rows, pull, m }) {
      const links = [], end = new Float64Array(d);
      for (let i = 0; i < Math.min(m, 60); i++) {
        const long = norm(pull.subarray(i * d, i * d + d)), far = Math.min(1, 1.2 / (long + 1e-12));
        for (let q = 0; q < d; q++) end[q] = rows[i * d + q] + far * pull[i * d + q];
        const a = held(plane.at(rows, i, true)), b = held(plane.at(end, 0, true));
        links.push([...a, ...b, 'main']);
      }
      return { links };
    },
    /** A sheet of even noise and what the maker bends it into. */
    sheet(whole) {
      const F = rowsFrom(s, lines.Z, lines.n), at = (i) => held(plane.at(F, i, true));
      if (d === 1) {
        const points = Array.from({ length: lines.long }, (_, i) => [lines.Z[i * s.noise], plane.at(F, i)[0]]);
        return { ...(whole ? { title: 'The made value for every noise', axes: { x: 'noise', y: input.columns[0] }, points: { x: [], y: [] } } : {}), lines: [{ points, tone: 'b', label: 'the maker' }] };
      }
      return {
        ...(whole ? { title: 'The bent sheet of noise', axes: plane.axes, box: frame, points: { x: Float32Array.from(real, (p) => p[0]), y: Float32Array.from(real, (p) => p[1]), c: new Float32Array(few) } } : {}),
        lines: Array.from({ length: lines.many }, (_, l) => ({ points: Array.from({ length: lines.long }, (_, i) => at(l * lines.long + i)), tone: l % 2 ? 'b' : 'c', ...(l === 0 ? { label: 'first noise' } : l === 1 ? { label: 'second noise' } : {}) })),
      };
    },
    bars(now) {
      if (!ruler.group) return { title: 'Fit and reach', limit: 1, items: [{ label: 'made rows that fit', value: now.fits, tone: 'b' }, { label: 'real rows that are reached', value: now.covered, tone: 'a' }] };
      return { title: 'Made rows near each group', limit: 0.5, items: Array.from(now.near, (v, c) => ({ label: String(names[c]), value: v, tone: now.share[c] >= ruler.fair[c] / 4 && ruler.fair[c] > 0 ? 'good' : 'bad' })) };
    },
    pictures(F) {
      const [ph, pw] = s.picture, count = 24, values = new Uint8Array(count * d);
      for (let i = 0; i < count * d; i++) values[i] = Math.round(127.5 * (Math.min(1, Math.max(-1, F[i])) + 1));
      return { title: '24 made pictures', w: pw, h: ph, count, values };
    },
    flow: game,
  };
}
/** Lines of even noise in the first two numbers, the others at 0: every second one runs along the other number. */
function sheetOf(noise) {
  const long = 21, many = noise > 1 ? 18 : 1, n = long * many, Z = new Float64Array(n * noise), place = (i, of) => -2 + (4 * i) / (of - 1);
  for (let l = 0; l < many; l++) for (let i = 0; i < long; i++) { const o = (l * long + i) * noise, along = place(i, long), across = many > 1 ? place(l >> 1, many / 2) : 0; Z[o] = l % 2 ? across : along; if (noise > 1) Z[o + 1] = l % 2 ? along : across; }
  return { Z, n, long, many };
}
/**
 * The smallest game, V = x·y: the maker has one number x and goes down, the judge has one number y and goes up. The exact solution is a
 * circle. Each call makes one more step of both at once (Euler's method) and of one after the other, as the training does it. The penalty at
 * the real rows is γ/2·y² here and pulls y to 0, that of Wasserstein is λ(|y| − 1)² and pulls it to 1 or −1.
 */
function circles({ calm, hold }, W) {
  const h = 0.15, edge = [-3.4, 3.4], arrows = flowOf((x, y) => [-y, x], { x: edge, y: edge }, 15, 13), exact = [], keep = W ? Math.min(0.4, hold) : calm, brake = (y) => (W ? 2 * keep * (Math.abs(y) - 1) * Math.sign(y) : keep * y);
  const both = [[1, 0]], turns = [[1, 0]], held = [[1, 0]], inside = ([x, y]) => Math.abs(x) <= edge[1] && Math.abs(y) <= edge[1];
  for (let i = 0; i <= 72; i++) exact.push([Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)]);
  return {
    view(whole) {
      if (!whole) {
        const [x, y] = both.at(-1), next = [x - h * y, y + h * x];
        if (inside(next)) both.push(next);
        { const [u, v] = turns.at(-1), up = v + h * u; turns.push([u - h * up, up]); }
        if (keep) { const [u, v] = held.at(-1), up = v + h * (u - brake(v)); held.push([u - h * up, up]); }
      }
      const tail = turns.slice(-60);
      return {
        ...(whole ? { title: 'The smallest game: V = xy', x: edge, y: edge, arrows, axes: { x: 'x, the maker', y: 'y, the judge' } } : {}), at: both.at(-1),
        paths: [{ points: exact, tone: 'quiet', dash: true, label: 'exact: a circle' }, { points: both.slice(), tone: 'bad', label: 'both at once' }, { points: tail, tone: 'a', label: 'in turns' }, ...(keep ? [{ points: held.slice(), tone: 'good', label: 'in turns, with the penalty' }] : [])],
      };
    },
  };
}

/* ── Training ── */

function* train(input) {
  const { X, y, n, d, classes, names, params, way, rng, look, data } = input, { rounds, size, turns, width, trap } = params, noise = noiseFor(params.noise, d);
  const picture = Array.isArray(data?.picture) && data.picture[0] * data.picture[1] === d ? [...data.picture] : null, half = picture ? (data.most ?? 16) / 2 : 0;
  const S = picture ? { mean: new Float64Array(d).fill(half), scale: new Float64Array(d).fill(half) } : spread(X, n, d);
  const s = build({ d, noise, width, way, picture, mean: S.mean, scale: S.scale }, rng.fork('weights')), Z = scaled(s, X, n), { net, cut } = s;
  const ruler = rulerOf(Z, y, n, d, classes), eye = noiseOf(MADE, noise, rng.fork('picture')), chance = rng.fork('rounds'), t = trainer(s, params), m = Math.min(size, Math.max(n, 2));
  const caught = trap ? Math.round(rounds / 4) : 0, every = Math.max(1, Math.floor(rounds / LOOKS)), middle = Math.round((caught + rounds) / 2), W = way === 'wasserstein';
  const index = new Int32Array(m), real = (tape) => { for (let i = 0; i < m; i++) index[i] = chance.int(n); return tape.batch(Z, d, index, 0, m); };
  const paint = look ? painter(s, input, ruler, params) : null;
  let F = rowsFrom(s, eye, MADE), now = ruler.of(F, MADE), best = null, last = now;
  const all = ruler.fair.reduce((a, v) => a + (v > 0 ? 1 : 0), 0), pc = (v) => `${say(100 * v, 2)} %`;
  const valuesOf = () => ({ distance: now.distance, ...(ruler.group ? { groups: now.groups } : {}), fits: now.fits, covered: now.covered, ...lossesOf(t.now) });
  const reach = () => (ruler.group ? `${now.groups} of ${count(all, 'group')}` : `${pc(now.covered)} of the real rows`);
  const views = (whole) => ({ plane: paint.plane(F, whole), bars: paint.bars(now), flow: paint.flow.view(whole), 'plane:sheet': paint.sheet(whole), ...(picture ? { pictures: paint.pictures(F) } : {}) });
  // below the distance of two real samples all distances count the same: then the rows that fit and cover best win
  const merit = (v) => [Math.max(v.distance, ruler.floor), -v.fits - v.covered], better = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  const keepIt = (round) => { if (!best || better(merit(now), merit(best.now))) best = { now, round, theta: net.theta.slice(), judge: t.now.judge, maker: t.now.maker }; };
  const end = () => { if (best) { net.theta.set(best.theta); s.round = best.round; now = best.now; t.now.judge = best.judge; t.now.maker = best.maker; } return s; };          // losses and measures go back with the weights

  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: `Two nets with random weights: ${weightsOf(s)}. The made rows lie ${say(now.distance)} from the real ones, ${unitOf(s)}.`, eq: 'made', put: { z: count(noise, 'number'), 'G(z)': count(d, 'number') }, values: valuesOf(), views: views(true) }
    : { phase: 'start', step: 0, of: rounds, values: valuesOf() }) return s;

  for (let round = 1; round <= rounds; round++) {
    const slow = round <= caught, fall = 1 - (0.9 * Math.max(0, round - caught)) / Math.max(1, rounds - caught), how = { slow, fall };
    const close = look && (round <= 2 || round === caught + 1 || round === middle), step = round - 1, seen = {};
    if (look && trap && round === caught + 1) {
      if (yield { phase: 'cure', step, of: rounds, say: `From now on the judge learns ${params.lead === 1 ? 'as fast' : `${say(params.lead)} times as fast`} as the maker${W ? ', and its slope is pulled towards 1' : params.calm > 0 ? ', and a penalty keeps its slope small' : ''}.`, eq: W ? 'hold' : 'calm', values: valuesOf() }) return end();
    }
    for (let q = 0; q < turns; q++) t.judge(real, chance, how, close && q === turns - 1 ? (told) => Object.assign(seen, told) : null);
    if (close) {
      const { real: a, made: b, slope } = seen, held = W || params.calm > 0;
      if (yield { phase: 'judge', step, of: rounds, eq: JUDGE[way], put: { [LOGS.has(way) ? 'D(x)' : 's(x)']: say(a), [LOGS.has(way) ? 'D(G(z))' : 's(G(z))']: say(b), L_D: say(t.now.judge) }, values: valuesOf(),
        say: LOGS.has(way) ? `The judge sees ${m} real and ${m} made rows. It gives the real ones a chance of ${pc(a)} to be real, the made ones ${pc(b)}.` : `The judge sees ${m} real and ${m} made rows. It gives ${say(a)} to the real ones and ${say(b)} to the made ones.`, views: { plane: paint.plane(F, false) } }) return end();
      if (held && !slow && (yield { phase: 'slope', step, of: rounds, eq: W ? 'hold' : 'calm', put: { [LENGTH[W ? 'hold' : 'calm']]: say(slope) }, values: valuesOf(),
        say: W ? `Between real and made rows the judge's slope is ${say(slope)} long on average. The penalty pulls it towards 1.` : `At the real rows the judge's slope is ${say(slope)} long on average. The penalty pulls it towards 0.` })) return end();
    }
    t.maker(chance, how, close ? (told) => { seen.pull = told; } : null);
    if (close) {
      let long = 0;
      for (let i = 0; i < seen.pull.m; i++) long += norm(seen.pull.pull.subarray(i * d, i * d + d)) / seen.pull.m;
      if (yield { phase: 'maker', step, of: rounds, eq: MAKER[way], put: { L_G: say(t.now.maker) }, values: valuesOf(), say: `The judge's slope tells every made row where it would look more real. On average it pulls with strength ${say(long)}.`, views: { plane: paint.pulls(seen.pull) } }) return end();
    }
    if (!Number.isFinite(t.now.judge + t.now.maker) || !Number.isFinite(norm(net.theta))) {          // one of the nets ran away: back to the best there was
      if (best) end(); else { net.theta.set(build(s, rng.fork('weights')).net.theta); t.now.judge = t.now.maker = null; }
      F = rowsFrom(s, eye, MADE); if (!best) now = ruler.of(F, MADE);
      yield { phase: 'done', step: round, of: rounds, values: valuesOf(), ...(look ? { say: `The steps are too long: the nets run away from each other. ${best ? 'The best maker so far is kept.' : 'What is left has learned nothing.'} Take a smaller learning rate.`, eq: 'step', put: { '\\eta': say(params.rate) }, views: views(false) } : {}) };
      return s;
    }
    if (round % every && round !== rounds && round !== caught) { if (!look && round % 20 === 0 && net.size * size > 2e5) { if (yield { phase: slow ? 'forget' : 'play', step: round, of: rounds, values: valuesOf() }) return end(); } continue; }
    F = rowsFrom(s, eye, MADE); last = now; now = ruler.of(F, MADE);
    if (!slow) keepIt(round);
    if (round === rounds) break;
    const frame = { phase: slow ? 'forget' : 'play', step: round, of: rounds, values: valuesOf() };
    if (look) {
      const most = ruler.group ? now.near.indexOf(Math.max(...now.near)) : 0;
      Object.assign(frame, { eq: slow ? 'groups' : 'distance', put: slow ? (ruler.group ? { K: now.groups } : {}) : { [SW]: say(now.distance) }, views: views(false) });
      if (slow) frame.say = ruler.group ? `Round ${readable(round)}: the judge is too slow. ${pc(now.near[most])} of the made rows crowd near group ${short(names[most])}. They reach ${reach()}.` : `Round ${readable(round)}: the judge is too slow. Only ${pc(now.covered)} of the real rows have a made row nearby.`;
      else frame.say = ruler.group && now.groups < last.groups ? `Round ${readable(round)}: the made rows moved on, and ${last.groups - now.groups} ${last.groups - now.groups === 1 ? 'group is' : 'groups are'} lost again. ${now.groups} of ${all} are left.` : `Round ${readable(round)}: the made rows reach ${reach()}. They lie ${say(now.distance)} from the real ones, and ${pc(now.fits)} of them fit.`;
    }
    if (yield frame) return end();
  }
  end();
  if (look) F = rowsFrom(s, eye, MADE);
  yield look
    ? { phase: 'done', step: rounds, of: rounds, eq: 'distance', put: { [SW]: say(now.distance) }, values: valuesOf(), views: views(false),
      say: `The maker of round ${readable(s.round)} was the best and is kept. Its rows lie ${say(now.distance)} from the real ones and reach ${reach()}. Two real samples differ by ${say(ruler.floor)}.` }
    : { phase: 'done', step: rounds, of: rounds, values: valuesOf() };
  return s;
}

/* ── A file in pieces: each batch is the real side of one step of the judge ── */

const stream = {
  passes: ({ params }) => [1, 20, params.turns > 2 ? 10 : 5],
  exact: false,
  // a call should take about a fifth of a second
  rows: ({ d, params, way }) => [1, Math.max(params.size, Math.min(8192, params.size * Math.floor((2e8 * params.turns) / roundOf(d, params, way).round)))],
  begin({ d, params, way, stats, rng }) {
    const s = build({ d, noise: noiseFor(params.noise, d), width: params.width, way, mean: Float64Array.from(stats.mean), scale: Float64Array.from(stats.scale) }, rng);
    return Object.assign(s, { params, learn: trainer(s, params), count: 0 });
  },
  /** The first picture, from a sample of the rows. After a pause it comes once more. */
  first(s, { look, sample, columns, show, params }) {
    if (!look) return null;
    const { cut, net, noise, d } = s, words = weightsOf(s), out = { phase: 'start', eq: 'made', put: { z: count(noise, 'number'), 'G(z)': count(d, 'number') } };
    if (!sample?.n) return { ...out, say: `Two nets with random weights: ${words}. Now the rows come in pieces.` };
    const ruler = rulerOf(scaled(s, sample.X, sample.n), null, sample.n, d, 0), eye = noiseOf(MADE, noise, makeRng('picture')), paint = painter(s, { d, columns, show, names: [] }, ruler, params);
    s.see = (whole) => { const F = rowsFrom(s, eye, MADE), now = ruler.of(F, MADE); return { now, views: { plane: paint.plane(F, whole), bars: paint.bars(now), flow: paint.flow.view(whole), 'plane:sheet': paint.sheet(whole) } }; };
    const { now, views } = s.see(true), { distance, fits, covered } = now;
    return { ...out, values: s.told ?? { distance, fits, covered }, say: `Two nets with random weights: ${words}. The made rows lie ${say(distance)} from the real ones, ${unitOf(s)}.`, views };
  },
  /** The ruler looks at this piece before the nets learn from it, so the distance is an honest one. */
  piece(s, { X, n }, { look, rng, step, steps, rows }) {
    const { learn, d, net, params } = s, phase = 'play';
    if (!n) return { phase, values: s.told ?? {} };          // the last piece may hold only rows that are kept back
    const Z = scaled(s, X, n), order = rng.order(n), batches = Math.ceil(n / params.size), R = Math.min(n, 1000), some = new Float64Array(R * d);
    for (let i = 0; i < R; i++) some.set(Z.subarray(order[i] * d, order[i] * d + d), i * d);
    const ruler = rulerOf(some, null, R, d, 0), now = ruler.of(rowsFrom(s, noiseOf(MADE, s.noise, rng.fork('ruler')), MADE), MADE);
    for (let b = 0; b < batches; b++) {
      const from = b * params.size, m = Math.min(params.size, n - from), fall = 1 - (0.9 * (step + b / batches)) / steps;
      learn.judge((tape) => tape.batch(Z, d, order, from, from + m), rng, { fall });
      if (++s.count % params.turns === 0) learn.maker(rng, { fall });
    }
    if (!Number.isFinite(norm(net.theta))) throw new Error('The steps are too long: the nets run away from each other. Take a smaller learning rate.');
    const { distance, fits, covered } = now, values = { distance, fits, covered, ...lossesOf(learn.now) };
    s.told = values; s.round = Math.floor(s.count / params.turns);
    return look ? { phase, values, say: `${count(rows + n, 'row')} seen, ${count(s.round, 'round')}. Before the nets learned from this piece, the made rows lay ${say(distance)} from its real ones.`, eq: 'distance', put: { [SW]: say(distance) }, views: s.see?.(false).views ?? {} } : { phase, values };
  },
  end(s) { delete s.see; return s; },
  keep: ({ d, noise, width, way, mean, scale, net, learn, count, told, round }) => ({ d, noise, width, way, mean, scale, theta: net.theta.slice(), goMaker: learn.goMaker.keep(), goJudge: learn.goJudge.keep(), count, told: told ?? null, round }),
  back(kept, { params }) {
    const { d, noise, width, way, count, told, round } = kept, s = build({ d, noise, width, way, mean: Float64Array.from(kept.mean), scale: Float64Array.from(kept.scale) }), learn = trainer(s, params);
    s.net.theta.set(kept.theta); learn.goMaker.back(kept.goMaker); learn.goJudge.back(kept.goJudge);
    return Object.assign(s, { params, learn, count, told, round });
  },
};
const short = (v) => (String(v).length > 16 ? `${String(v).slice(0, 15)}…` : String(v));
const JUDGE = { original: 'value', nonsaturating: 'value', squares: 'squares', wasserstein: 'earth' };
const MAKER = { original: 'makerSlope', nonsaturating: 'makerSlope', squares: 'squares', wasserstein: 'earth' };

/** m new rows in the units of the data. */
function more(s, m, rng) {
  const out = unapply(rowsFrom(s, noiseOf(m, s.noise, rng), m), m, s.d, s);
  return s.picture ? out.map((v) => Math.min(2 * s.mean[0], Math.max(0, v))) : out;
}

export default {
  slug: 'gan',
  task: 'generation',
  needs: { y: 'none', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 20, max: 6000, step: 20, def: 2000, say: 'In each round the judge learns, then the maker.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.0001, max: 0.05, step: 0.0001, def: 0.005, log: true, say: 'How far each step of the maker goes.' },
    { id: 'lead', label: 'Speed of the judge', kind: 'number', min: 0.05, max: 5, step: 0.05, def: 3, log: true, say: 'Its learning rate, as a multiple of the rate of the maker.' },
    { id: 'turns', label: 'Steps of the judge', sign: 'k', kind: 'whole', min: 1, max: 5, step: 1, def: 1, say: 'How often the judge learns before the maker may learn once.' },
    { id: 'calm', label: 'Penalty on the slope', sign: '\\gamma', kind: 'number', min: 0, max: 5, step: 0.01, def: 0.1, ways: ['original', 'nonsaturating', 'squares'], say: 'Keeps the judge flat at the real rows. This ends the circling. 0 turns it off.' },
    { id: 'hold', label: 'Penalty on the slope', sign: '\\lambda', kind: 'number', min: 0.01, max: 10, step: 0.01, def: 0.1, log: true, ways: ['wasserstein'], say: 'Holds the length of the slope of the judge near 1.' },
    { id: 'noise', label: 'Numbers of noise', sign: 'k_z', kind: 'whole', min: 0, max: 32, step: 1, def: 0, say: 'Random numbers the maker gets for each row. 0 takes 2 for up to three columns, and 8 for more.' },
    { id: 'width', label: 'Units in a layer', kind: 'whole', min: 4, max: 128, step: 1, def: 32, say: 'Both nets have two hidden layers of this width.' },
    { id: 'size', label: 'Rows in a batch', sign: 'm', kind: 'whole', min: 4, max: 256, step: 1, def: 32, say: 'So many real and so many made rows decide each step.' },
    { id: 'trap', label: 'Forget on purpose first', kind: 'switch', def: false, say: 'For the first quarter the judge learns at a tenth of the speed of the maker, without a penalty.' },
  ],
  ways: [
    { id: 'nonsaturating', label: 'Non-saturating', say: 'The maker makes its rows likely to pass as real.' },
    { id: 'original', label: 'Original', say: 'Both play for the same number, one up, one down.' },
    { id: 'squares', label: 'Least squares', say: 'The judge aims at 1 for real and 0 for made rows.' },
    { id: 'wasserstein', label: 'Wasserstein', say: 'The judge measures how far the made rows have to be moved.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, look }) {
    const { rounds, size, width } = params, { g, j, units, penalty, round } = roundOf(d, params, way), looks = Math.min(rounds, LOOKS) + 2;
    return { ops: rounds * (0.27 * round + 3e4) + looks * (MADE * MADE * (d + 2) * 2 + MADE * 32 * (d + 40) + MADE * g) + 20 * n * d + (look ? 0.3 * looks * 2400 * (3 * j + 20 * units) : 0) + 2e7, bytes: 8 * (n * d + 6 * (g + j) + 30 * size * units * (1 + penalty) + 1024 * units * 2 + MADE * MADE) + 4e6 + (look ? 2e7 : 0) };
  },
  grads({ X, n, d, way, rng, params }) {
    const rows = Math.min(n, 8), noise = 2, S = spread(X, n, d), s = build({ d, noise, width: 5, way, mean: S.mean, scale: S.scale }, rng), { net } = s, Z = scaled(s, X, rows), z = noiseOf(rows, noise, rng), F = rowsFrom(s, z, rows), x = () => net.input(Z, [rows, d]), fake = () => net.input(F, [rows, d]);
    const penalty = (a) => (way === 'wasserstein' ? holdLoss(s, lengths(s, s.slopes(a)), params.hold) : calmLoss(s, s.slopes(a), 1));
    return [
      asFunction('loss of the judge with its penalty', net, () => { const a = s.judge(x()); return net.add(judgeLoss(s, a.s, s.judge(fake()).s), penalty(a)); }),
      asFunction('loss of the maker', net, () => makerLoss(s, s.judge(s.make(net.input(z, [rows, noise]))).s)),
    ];
  },
  train,
  more,
  stream,
  ask: [{
    id: 'walk', title: 'Walk through the noise', button: 'Walk', say: 'Two pieces of noise and the way between them. A maker that only knew its rows by heart would jump from one to the next.',
    fields: [{ id: 'first', label: 'First noise', kind: 'whole', min: 1, max: 999, step: 1, def: 1, say: 'Each number stands for another piece of noise.' }, { id: 'last', label: 'Last noise', kind: 'whole', min: 1, max: 999, step: 1, def: 2, say: 'Where the walk ends.' }],
    answer(s, { first, last }) {
      const count = s.picture ? 12 : 60, a = noiseOf(1, s.noise, makeRng(`walk ${first}`)), b = noiseOf(1, s.noise, makeRng(`walk ${last}`)), Z = new Float64Array(count * s.noise);
      for (let i = 0; i < count; i++) { const turn = (i / (count - 1)) * (Math.PI / 2); for (let q = 0; q < s.noise; q++) Z[i * s.noise + q] = Math.cos(turn) * a[q] + Math.sin(turn) * b[q]; }          // a quarter turn: the noise stays normal
      const F = rowsFrom(s, Z, count), jump = [];
      for (let i = 1; i < count; i++) { let sum = 0; for (let q = 0; q < s.d; q++) sum += (F[i * s.d + q] - F[(i - 1) * s.d + q]) ** 2; jump.push(Math.sqrt(sum)); }
      const text = `${count} rows on the way. The longest step between two of them is ${say(Math.max(...jump))}, the mean step ${say(meanOf(jump))}.`, back = unapply(F, count, s.d, s);
      if (s.picture) return { text, views: { pictures: { title: 'From the first noise to the last', w: s.picture[1], h: s.picture[0], count, values: Uint8Array.from(F, (v) => Math.round(127.5 * (v + 1))) } } };
      const at = (i) => (s.d === 1 ? [i, back[i]] : [back[i * s.d], back[i * s.d + 1]]), cloud = more(s, DRAWN, makeRng('cloud')), pick = (q) => Float32Array.from({ length: DRAWN }, (_, i) => cloud[i * s.d + q]);
      return { text, views: { plane: { title: 'The made rows, and the way through them', axes: s.d === 1 ? { x: 'step of the way', y: 'made value' } : { x: 'column 1', y: 'column 2' }, points: s.d === 1 ? { x: [], y: [] } : { x: pick(0), y: pick(1) }, lines: [{ points: Array.from({ length: count }, (_, i) => at(i)), tone: 'main', label: 'the way', wide: 3 }] } } };
    },
  }],
  /** What the judge thinks of a row: the chance that it is real, or for the squares and Wasserstein ways its plain number. */
  predict: (s, X, n) => { const out = judged(s, scaled(s, X, n), n); return LOGS.has(s.way) ? out.map(sigmoid) : out; },
  score(s, { X, y, n, d, classes }) {
    if (!n) return {};
    const ruler = rulerOf(scaled(s, X, n), y, n, d, classes), now = ruler.of(rowsFrom(s, noiseOf(MADE, s.noise, makeRng('score')), MADE), MADE);
    return { distance: now.distance, ...(ruler.group ? { groups: now.groups } : {}), fits: now.fits, covered: now.covered };
  },
  scoreNames: {
    distance: { label: 'Distance to the real rows', better: 'down', form: 'number' },
    groups: { label: 'Groups found', better: 'up', form: 'number' },
    fits: { label: 'Made rows that fit', better: 'up', form: 'percent' },
    covered: { label: 'Real rows that are reached', better: 'up', form: 'percent' },
  },
  save: ({ d, noise, width, way, picture, mean, scale, net, round }) => ({ d, noise, width, way, picture: picture ?? false, mean: Array.from(mean), scale: Array.from(scale), round, theta: net.save().theta }),
  load(json) { const s = build({ ...json, picture: json.picture || null, mean: Float64Array.from(json.mean), scale: Float64Array.from(json.scale) }); s.net.load(json); s.round = json.round; return s; },
};
