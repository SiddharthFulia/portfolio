// An autoencoder: a net that has to give back its own input, through a middle layer that is too narrow to let everything pass.
// Four ways: with bends, without them (then it finds the same plane as PCA), with noise on the input, and with a wide middle that is mostly silent.
import { apply, unapply } from '../../core/data.js';
import { flowOf, say, sayPair, someRows, thin } from '../../core/fit.js';
import { gram, qr, svd } from '../../core/linalg.js';
import { makeOptimiser, schedules } from '../../core/optim.js';
import { makeRng } from '../../core/rng.js';
import { asFunction, makeNet } from '../../core/nn/index.js';
import { axesOf, codesAt, directions, examplesOf, greyOf, gridOf, kindOf, mapOf, openMap, packMap, percent, placesOf, reliefOf, scaleFrom, scaleOf, short, spectrumOf, tableOf } from '../_codes/codes.js';

const PART = 512, DRAWN = 24;                            // rows that go through the net together, units of a layer that are drawn

/* ── The net ── */
/** sizes: from the columns to the middle; the way back has the same sizes turned around. silent: the units of the middle are never negative. */
function build({ way, sizes, act, silent, mean, scale, total, map = null }, rng = makeRng(1)) {
  const net = makeNet({ rng }), d = sizes[0], k = sizes.at(-1), into = net.mlp(sizes, { act, start: 'zero', name: 'encoder' }), back = net.mlp([...sizes].reverse(), { act, start: 'zero', name: 'decoder' });
  // As PyTorch does it: everything even between ±1/√(inputs), the fixed numbers too. So the bends do not all meet in one point of the map.
  const first = rng.fork('start');
  for (const { W, b } of [...into.layers, ...back.layers]) for (const part of [W, b]) for (let i = 0; i < part.size; i++) part.data[i] = (2 * first.next() - 1) / Math.sqrt(W.shape[0]);
  return { way, sizes, act, silent, mean, scale, total, map, d, k, net, into, back };
}
function sizesOf(d, way, { middle, units, width, depth }) {
  if (way === 'sparse') return [d, units];
  const k = Math.max(1, Math.min(middle, d - 1));        // as wide as the table it would only copy
  return way === 'linear' ? [d, k] : [d, ...Array.from({ length: depth }, (_, i) => Math.max(k, Math.round(width / 2 ** i))), k];
}
const countOf = (sizes) => 2 * sizes.slice(1).reduce((a, s, i) => a + s * sizes[i], 0) + sizes.slice(1).reduce((a, s) => a + s, 0) + sizes.slice(0, -1).reduce((a, s) => a + s, 0);
const middleOf = ({ net, into, silent }, x) => (silent ? net.relu(into(x)) : into(x));
/** What the copy of a row loses, as a share of the variation of all rows: mean |x̂ − x|² / total. */
const lostOf = ({ net, d, total }, copy, x) => net.scale(net.mse(copy, x), d / total);
/** The price of the units that speak: strength · mean Σ z·|their decoder row|, so that a small z with a large decoder row is no way out. */
function priceOf({ net, back, total }, z, strength) {
  const length = net.sqrt(net.scale(net.sum(net.square(back.layers[0].W), 1), 1, 1e-12));
  return net.scale(net.sum(net.mul(z, length)), strength / (z.shape[0] * Math.sqrt(total)));
}
/** The loss of some rows. seen: what goes in (the rows themselves, or with noise), x: what should come out. */
function lossOf(s, seen, x, strength = 0) {
  const z = middleOf(s, seen), lost = lostOf(s, s.back(z), x);
  return s.silent ? s.net.add(lost, priceOf(s, z, strength)) : lost;
}

/** All rows through the net without learning: work(from, to, middle, copy, x), all n × something in scaled numbers. */
function pass(s, Z, n, work) {
  s.net.inChunks(n, PART, (a, b) => { const x = s.net.rows(Z, s.d, a, b), z = middleOf(s, x), copy = s.back(z); work(a, b, z.data, copy.data, x.data); });
}
function codesOf(s, Z, n) { const out = new Float64Array(n * s.k); pass(s, Z, n, (a, b, z) => out.set(z.subarray(0, (b - a) * s.k), a * s.k)); return out; }
/** The share that is lost in each row (1: as much as the mean row varies). */
function errorsOf(s, Z, n) {
  const out = new Float64Array(n);
  pass(s, Z, n, (a, b, z, copy, x) => { for (let i = a, p = 0; i < b; i++) { let e = 0; for (let j = 0; j < s.d; j++, p++) e += (copy[p] - x[p]) ** 2; out[i] = e / s.total; } });
  return out;
}
const mean = (v) => { let a = 0; for (let i = 0; i < v.length; i++) a += v[i]; return a / (v.length || 1); };
const transform = (s, X, n) => codesOf(s, apply(X, n, s.d, s), n);
function predict(s, X, n) {
  const codes = transform(s, X, n), { k, map } = s, out = new Float64Array(n);
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out[i] += (codes[i * k + j] - map.mean[j]) * map.dirs[j];
  return out;
}
/** The rows that belong to m places [x, y] of the map, in the units of the table. */
function draw(s, places, m) {
  const codes = codesAt(s.map, places, m), out = new Float64Array(m * s.d);
  if (s.silent) for (let i = 0; i < codes.length; i++) if (codes[i] < 0) codes[i] = 0;
  s.net.inChunks(m, PART, (a, b) => out.set(s.back(s.net.rows(codes, s.k, a, b)).data.subarray(0, (b - a) * s.d), a * s.d));
  return unapply(out, m, s.d, s);
}

/* ── The pictures ── */
/** world: the directions of PCA over all rows, when they are known already. */
function painter(s, Z, { y, n, d, classes, names, columns, data }, known) {
  const { net, k, sizes } = s, few = someRows(n, 600), m = few.length, P = new Float64Array(m * d), share = new Float64Array(m);
  for (let i = 0; i < m; i++) P.set(Z.subarray(few[i] * d, few[i] * d + d), i * d);
  const sure = Math.min(n, Math.max(m, Math.floor(5e7 / (d * d)))), world = known ?? directions(Z, sure, d), { values, vectors, lost } = world, grey = data?.picture, most = data?.most ?? 1;
  const shown = examplesOf(y, n, classes), E = new Float64Array(shown.length * d), one = shown[Math.min(3, shown.length - 1)];
  shown.forEach((r, i) => E.set(Z.subarray(r * d, r * d + d), i * d));
  const name = (r) => (y && classes ? `row ${r + 1} (${kindOf(names[y[r]])})` : `row ${r + 1}`), colour = y ? Float32Array.from(few, (r) => y[r]) : null;
  const first = values[0] > 0 ? values[0] : 1, u = (j) => vectors.subarray(j * d, j * d + d), path = [];
  const turn = (rows, count) => unapply(rows, count, d, s), layers = [...sizes, ...sizes.slice(0, -1).reverse()];
  let map = null, curve = null;
  const label = (l) => (l === 0 ? (grey ? 'points' : 'columns') : l === layers.length - 1 ? 'copy' : l === sizes.length - 1 ? 'middle' : `layer ${l < sizes.length ? l : l - 1}`);
  const cut = (from, r0, c0) => { const r = Math.min(DRAWN, r0), c = Math.min(DRAWN, c0), v = new Float32Array(r * c); for (let a = 0; a < r; a++) for (let b = 0; b < c; b++) v[a * c + b] = from[a * c0 + b]; return { rows: r, cols: c, values: v }; };
  /** How much of direction j comes back: the slope of the copy against the row along v_j. */
  const comesBack = (copy, j) => { const v = u(j); let a = 0, b = 0; for (let i = 0; i < m; i++) { let p = 0, q = 0; for (let t = 0; t < d; t++) { p += P[i * d + t] * v[t]; q += copy[i * d + t] * v[t]; } a += p * q; b += p * p; } return b > 0 ? a / b : 0; };
  return {
    world, one, name, shown,
    /** Every picture that follows from the weights. noise: n × d numbers that are added to the examples, or null. */
    now({ whole = false, made = false, noise = null, final = false, speaking = 0 } = {}) {
      const codes = new Float64Array(m * k), copies = new Float64Array(m * d);
      pass(s, P, m, (a, b, z, copy, x) => { codes.set(z.subarray(0, (b - a) * k), a * k); copies.set(copy.subarray(0, (b - a) * d), a * d); for (let i = a, p = 0; i < b; i++) { let e = 0; for (let j = 0; j < d; j++, p++) e += (copy[p] - x[p]) ** 2; share[i] = e / s.total; } });
      map = final ? s.map : mapOf(codes, m, k, map);
      const at = placesOf(map, codes, m), views = {}, gone = mean(share);
      views.plane = { points: { x: at.x, y: k === 1 ? Float32Array.from(share) : at.y, ...(whole && colour ? { [classes ? 'c' : 'v']: colour } : {}) }, ...(whole ? { title: 'Where the rows lie in the middle', axes: axesOf(k) } : {}), marks: null };
      const order = Array.from(share.keys()).sort((a, b) => share[b] - share[a]).slice(0, 10);
      views.bars = { title: 'The rows that lose most, as shares of the mean variation', items: order.map((i) => ({ label: name(few[i]), value: share[i], tone: 'b' })), line: { value: gone, label: 'mean' } };
      const seen = noise ? E.map((v, i) => v + noise[i]) : E, copy = new Float64Array(E.length);
      pass(s, seen, shown.length, (a, b, z, c) => copy.set(c.subarray(0, (b - a) * d), a * d));
      if (grey) {
        const c = shown.length, rows = noise ? 3 : 2, v = new Uint8Array(rows * c * d);
        greyOf(turn(E, c), most, v); if (noise) greyOf(turn(seen, c), most, v, c * d); greyOf(turn(copy, c), most, v, (rows - 1) * c * d);
        views.pictures = { title: noise ? 'Above the rows, then with noise, below what the net gives back' : 'Above the rows, below their copies', w: grey[1], h: grey[0], count: rows * c, cols: c, values: v };
        if (s.silent) { const c2 = Math.min(64, k), W = s.back.layers[0].W.data.slice(0, c2 * d); views['pictures:made'] = { title: 'What each unit of the middle adds to a copy', w: grey[1], h: grey[0], count: c2, cols: 16, values: reliefOf(W, d) }; } else if (made || whole) {
          const g = gridOf(map), codesHere = codesAt(map, g.places, g.count), out = new Float64Array(g.count * d);
          net.inChunks(g.count, PART, (a, b) => out.set(s.back(net.rows(codesHere, k, a, b)).data.subarray(0, (b - a) * d), a * d));
          views['pictures:made'] = { title: 'Made from every place of the map', w: grey[1], h: grey[0], count: g.count, cols: g.cols, values: greyOf(turn(out, g.count), most) };
        }
      } else views.matrix = tableOf(seen, copy, shown.length, d, columns, shown.map(name));
      // against PCA: how many of its directions are as good as this net
      const top = Math.min(d, 32), x = Float32Array.from({ length: top + 1 }, (_, j) => j);
      views.series = { lines: [{ label: 'PCA', y: Float32Array.from(x, (j) => lost[j]), tone: 'quiet' }, { label: 'this net', y: new Float32Array(top + 1).fill(gone), tone: 'main' }], at: Math.min(s.silent ? Math.round(speaking) : k, top), ...(whole ? { title: 'Share that is lost: this net against PCA', x, axes: { x: 'directions of PCA', y: 'share lost' } } : {}) };
      // how much of the two main directions comes back, over the arrows of a linear autoencoder
      path.push([0, 1].map((j) => Math.max(-0.2, Math.min(1.3, j < d ? comesBack(copies, j) : 0))));
      const b2 = Math.max(0, values[1] ?? 0) / first, arrows = k === 1 ? (p, q) => [p * (2 - p - q - p - b2 * q), q * (b2 * (2 - p - q) - p - b2 * q)] : (p, q) => [2 * p * (1 - p), 2 * b2 * q * (1 - q)];
      views.flow = { ...(whole ? { title: 'How much of the two main directions comes back', x: [-0.2, 1.3], y: [-0.2, 1.3], arrows: flowOf(arrows, { x: [-0.2, 1.3], y: [-0.2, 1.3] }, 15, 15), axes: { x: 'share of direction 1', y: 'share of direction 2' } } : {}), at: path.at(-1), paths: [...(curve ? [{ points: curve, tone: 'quiet', label: 'gradient flow', dash: true }] : []), { points: path.slice(), tone: 'main', label: 'this net' }] };
      if (!whole) return views;
      views.net = this.net(null, null, 0);
      return views;
    },
    /** One row through the net and back: the numbers of every layer and their gradients. */
    inside(seen, x, strength) {
      net.start();
      const loss = lossOf(s, net.input(seen, [1, d]), net.input(x, [1, d]), strength);
      net.backward(loss);
      const ins = s.into.acts, outs = s.back.acts, acts = [...ins.slice(0, -1), ...outs].map((t) => t.data.slice()), slopes = [null, ...s.into.sums.slice(0, -1), outs[0], ...s.back.sums].map((t) => t && t.grad.slice());
      return { loss: loss.item(), acts, slopes, z: outs[0].data.slice(), dz: outs[0].grad.slice(), at: placesOf(map, outs[0].data.slice(), 1) };
    },
    net(acts, pass, lit) {
      const list = [...s.into.layers, ...s.back.layers];
      return { layers: layers.map((size, l) => ({ label: label(l), size, ...(acts?.[l] ? { act: Float32Array.from(acts[l].subarray(0, grey && size === d ? d : DRAWN)) } : {}), ...(grey && size === d && (l === 0 || l === layers.length - 1) ? { shape: [...grey] } : {}) })),
        weights: list.map(({ W }, l) => ({ from: l, to: l + 1, ...cut(pass === 'backward' ? W.grad : W.data, layers[l], layers[l + 1]) })), pass, lit };
    },
    setCurve(list) { curve = list; },
  };
}

/** The loss of m rows and its parts, without learning. spoiled: the same rows with noise, or null. */
function measureOf(s, T, spoiled, m, strength) {
  const { net, d } = s;
  let loss = 0, lost = 0, speak = 0;
  net.inChunks(m, PART, (a, b) => {
    const x = net.rows(T, d, a, b), z = middleOf(s, x), plain = lostOf(s, s.back(z), x).item();
    lost += plain * (b - a);
    if (s.silent) { for (let i = 0; i < z.size; i++) if (z.data[i] > 0) speak++; loss += (plain + priceOf(s, z, strength).item()) * (b - a); }
    if (spoiled) loss += lossOf(s, net.rows(spoiled, d, a, b), x).item() * (b - a);
  });
  return spoiled ? { loss: loss / m, clean: lost / m } : s.silent ? { loss: loss / m, lost: lost / m, speaking: speak / m } : { loss: lost / m };
}

const big = (text) => text.replace(/^r/, 'R');
/** What the error says at the middle: the slope of number 1, or of the unit that speaks loudest. */
const partOf = ({ z }, silent) => (silent ? z.reduce((a, v, i) => (v > z[a] ? i : a), 0) : 0);
function pullOf(one, silent = false) {
  const q = partOf(one, silent), v = one.dz[q];
  return `At the middle number ${q + 1} has the slope ${say(v)}${v === 0 ? ', so moving it a little changes nothing' : `: a little ${v > 0 ? 'less' : 'more'} of it lowers the loss`}.`;
}
const slopeOf = (one, silent = false) => { const q = partOf(one, silent); return { [`\\partial L / \\partial z_{${q + 1}}`]: say(one.dz[q]) }; };

/* ── Training with bends ── */
function* learn(s, Z, input, finish) {
  const { n, d, params, way, rng, look } = input, { rounds, rate, decay } = params, { net } = s, size = Math.min(n, params.size), many = Math.ceil(n / size), total = rounds * many;
  const noisy = way === 'noisy', strength = way === 'sparse' ? params.price : 0, level = noisy ? params.noise : 0, go = makeOptimiser('adam', { rate, decay }, net.size), chance = rng.fork('order'), dust = rng.fork('noise');
  const order = Int32Array.from({ length: n }, (_, i) => i), some = someRows(n, 1000), T = new Float64Array(some.length * d), still = rng.fork('still'), F = noisy ? Float64Array.from(T, () => level * still.normal()) : null, before = new Float64Array(net.size), noise = new Float64Array(size * d);
  for (let i = 0; i < some.length; i++) T.set(Z.subarray(some[i] * d, some[i] * d + d), i * d);
  const spoiled = noisy ? T.map((v, i) => v + F[i]) : null;
  const measure = () => measureOf(s, T, spoiled, some.length, strength);
  let now = measure(), work = 0, step = 0;
  const first = now.loss, paint = look ? painter(s, Z, input) : null, grain = look && noisy ? Float64Array.from({ length: paint.shown.length * d }, () => level * still.normal()) : null;
  const keep = look ? thin(rounds, 90) : null, middle = Math.round(rounds / 2), k = s.k, of = rounds + 2, goal = noisy ? 'noise' : s.silent ? 'sparse' : 'objective', clean = () => now.clean ?? now.lost ?? now.loss;
  const as = () => { const q = paint.world.lost.findIndex((v) => v <= clean()); return q < 1 ? '' : ` PCA needs ${q} ${q === 1 ? 'direction' : 'directions'} for that.`; };
  if (yield look
    ? { phase: 'start', step: 0, of, say: `${d} numbers have to pass through ${s.silent ? `${k} units` : `a middle of ${k}`}. With random weights the copies lose ${percent(clean())} of the variation.`, eq: goal, put: { L: say(now.loss), n }, values: now, views: paint.now({ whole: true, noise: grain, speaking: now.speaking }) }
    : { phase: 'start', step: 0, of, values: now }) return finish(s);
  for (let round = 1; round <= rounds; round++) {
    const close = look && (round <= 2 || round === middle), old = clean();
    before.set(net.theta);
    chance.shuffle(order);
    if (close && (yield* closeUp(round))) return finish(s);
    for (let a = 0; a < n; a += size) {
      const b = Math.min(n, a + size);
      net.start();
      const x = net.batch(Z, d, order, a, b);
      let seen = x;
      if (noisy) { for (let i = 0; i < (b - a) * d; i++) noise[i] = x.data[i] + level * dust.normal(); seen = net.input(noise.subarray(0, (b - a) * d), [b - a, d]); }
      net.backward(lossOf(s, seen, x, strength));
      go(net.theta, net.grad, schedules.cosine(step++, total, rate));
      work += (b - a) * net.size;
      if (!look && work > 2.5e7) { work = 0; if (yield { phase: 'learn', step: round - 1, of, values: now }) return finish(s); }
    }
    now = measure();
    if (!(now.loss < 1e4 * (first + 1))) {
      net.theta.set(before); now = measure();
      const end = finish(s);
      yield look ? { phase: 'done', step: of, of, say: 'The steps are too long: the loss explodes instead of falling. The last good weights are kept. Take a smaller learning rate.', eq: 'adam', put: { eta: rate }, values: now, views: paint.now({ made: true, noise: grain, final: true, speaking: now.speaking }) } : { phase: 'done', step: of, of, values: now };
      return end;
    }
    if (!look) { if (round % Math.ceil(rounds / 100) === 0) { work = 0; if (yield { phase: 'learn', step: round, of, values: now }) return finish(s); } continue; }
    if (!close && !keep(round)) continue;
    const more = s.silent ? ` On average ${say(now.speaking)} of ${k} units speak.` : as();
    if (yield { phase: 'learn', step: round, of, say: `Round ${round}, ${many} ${many === 1 ? 'step' : 'steps'}: the share that is lost ${sayPair(old, clean(), { show: (v, digits) => `${say(100 * v, digits)} %` })}.${more}`, eq: 'adam', put: { '\\eta_t': say(schedules.cosine(step - 1, total, rate)) }, values: now, views: paint.now({ made: round % Math.ceil(rounds / 12) === 0, noise: grain, speaking: now.speaking }) }) return finish(s);
  }
  const end = finish(s);
  if (!look) yield { phase: 'done', step: of, of, values: now };
  else {
    yield* strange(s, Z, input, paint, rounds + 1, of, now, { made: true, noise: grain, final: true, speaking: now.speaking });
    yield { phase: 'done', step: of, of, say: s.silent ? `The copies lose ${percent(clean())} with ${say(now.speaking)} of ${k} units for a row, on average. PCA with ${Math.round(now.speaking)} ${Math.round(now.speaking) === 1 ? 'direction' : 'directions'} loses ${percent(paint.world.lost[Math.min(d, Math.round(now.speaking))])}.` : `Through a middle of ${k} the copies lose ${percent(clean())} of the variation, PCA with ${k} ${k === 1 ? 'direction' : 'directions'} loses ${percent(paint.world.lost[k])}.`, eq: goal, put: { L: say(now.loss) }, values: now, views: { plane: { marks: null } } };
  }
  return end;

  // One row goes in, comes out, and its error goes back.
  function* closeUp(round) {
    const r = paint.one, x = Z.slice(r * d, r * d + d), seen = noisy ? x.map((v) => v + level * still.normal()) : x, one = paint.inside(seen, x, strength), L = s.sizes.length - 1, here = { step: round - 1, of, values: now };
    const mark = { x: one.at.x[0], y: k === 1 ? one.loss : one.at.y[0], label: 'this row', tone: 'main' }, far = Math.sqrt(x.reduce((a, v, i) => a + (seen[i] - v) ** 2, 0) / s.total);
    const list = Array.from(one.z.subarray(0, 3), (v) => say(v)).join(', '), on = one.z.filter((v) => v > 0).length;
    if (noisy && (yield { ...here, phase: 'spoil', say: `Every number of ${paint.name(r)} gets noise of deviation ${say(level)}. The noise is ${say(far)} times as long as a usual row.`, eq: 'noise', put: { sigma: say(level) }, views: { net: paint.net([Float64Array.from(seen)], 'forward', 0) } })) return true;
    if (yield { ...here, phase: 'squeeze', say: s.silent ? `${big(short(paint.name(r), 30))}: ${on} of ${k} units of the middle speak, the others stay at 0.` : `From ${paint.name(r)} only ${k === 1 ? 'one number is' : `${k} numbers are`} left: ${list}${k > 3 ? ' …' : ''}.`, eq: s.silent ? 'sparse' : 'encoder', put: { z: `[${list}${k > 3 ? ', …' : ''}]` }, views: { net: paint.net(one.acts.map((a, l) => (l <= L ? a : null)), 'forward', L), plane: { marks: [mark] } } }) return true;
    if (yield { ...here, phase: 'rebuild', say: `The way back makes ${d} numbers out of ${k === 1 ? 'this one' : `these ${k}`}. In this row ${percent(one.loss)} of the usual variation is wrong.`, eq: 'decoder', put: { z: `[${list}${k > 3 ? ', …' : ''}]` }, views: { net: paint.net(one.acts, 'forward', 2 * L) } }) return true;
    return yield { ...here, phase: 'blame', say: `The error goes back layer by layer. ${pullOf(one, s.silent)}`, eq: 'delta', put: slopeOf(one, s.silent), views: { net: paint.net(one.slopes, 'backward', L), plane: { marks: null } } };
  }
}

/** The rows whose copies are worst, among all rows. */
function* strange(s, Z, { n }, paint, step, of, values, how) {
  const e = errorsOf(s, Z, n), order = Array.from(e.keys()).sort((a, b) => e[b] - e[a]), usual = e[order[n >> 1]], spot = (r) => { const at = placesOf(s.map, codesOf(s, Z.subarray(r * s.d, r * s.d + s.d), 1), 1); return { x: at.x[0], y: s.k === 1 ? e[r] : at.y[0], label: paint.name(r), tone: 'bad' }; };
  const views = paint.now(how), top = order.slice(0, Math.min(8, n)), ratio = e[top[0]] / (usual || 1);
  yield { phase: 'strange', step, of, say: `${big(paint.name(top[0]))} is rebuilt worst: it loses ${percent(e[top[0]])}${usual > 1e-12 ? `, ${say(ratio)} times as much as the row in the middle of the list` : ''}.`, eq: 'strange', put: { i: top[0] + 1, e: say(e[top[0]]) }, values,
    views: { ...views, plane: { ...views.plane, marks: top.slice(0, 5).map(spot) }, bars: { title: 'The rows that lose most, as shares of the mean variation', items: top.map((r) => ({ label: paint.name(r), value: e[r], tone: 'bad' })), line: { value: mean(e), label: 'mean' } } } };
}

/* ── Training without bends: only the covariance of the columns matters ── */
/** J = ½ mean |x − x·W·D|² from S = mean xᵀx, with its two slopes. W: d × k, D: k × d. */
function plainLoss(S, d, k, W, D, gW, gD) {
  const SW = new Float64Array(d * k), SD = new Float64Array(d * k), A = new Float64Array(k * k), B = new Float64Array(k * k);
  for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) { const v = S[i * d + j]; if (v) for (let q = 0; q < k; q++) { SW[i * k + q] += v * W[j * k + q]; SD[i * k + q] += v * D[q * d + j]; } }
  let J = 0;
  for (let i = 0; i < d; i++) J += S[i * d + i];
  for (let p = 0; p < k; p++) for (let q = 0; q < k; q++) { let a = 0, b = 0; for (let i = 0; i < d; i++) { a += W[i * k + p] * SW[i * k + q]; b += D[p * d + i] * D[q * d + i]; } A[p * k + q] = a; B[p * k + q] = b; J += a * b; }
  for (let i = 0; i < d; i++) for (let q = 0; q < k; q++) J -= 2 * SW[i * k + q] * D[q * d + i];
  for (let i = 0; i < d; i++) for (let q = 0; q < k; q++) { let a = -SD[i * k + q], b = -SW[i * k + q]; for (let p = 0; p < k; p++) { a += SW[i * k + p] * B[p * k + q]; b += A[q * k + p] * D[p * d + i]; } gW[i * k + q] = a; gD[q * d + i] = b; }
  return J / 2;
}
/** The greatest angle between the plane of the decoder and the plane of the first k directions of PCA, in degrees. */
function angleTo(vectors, d, k, D) {
  const T = new Float64Array(d * k);
  for (let q = 0; q < k; q++) for (let j = 0; j < d; j++) T[j * k + q] = D[q * d + j];
  const { Q, k: r } = qr(T, d, k), rest = Float64Array.from(Q);
  for (let v = 0; v < k; v++) for (let q = 0; q < r; q++) { let p = 0; for (let j = 0; j < d; j++) p += vectors[v * d + j] * Q[j * r + q]; for (let j = 0; j < d; j++) rest[j * r + q] -= p * vectors[v * d + j]; }
  return (180 / Math.PI) * Math.asin(Math.min(1, svd(rest, d, r).s[0]));
}
function* descend(s, Z, input, finish) {
  const { n, d, params, rng, look } = input, { steps, pace, start } = params, { k, net, total } = s, of = steps + 3, S = new Float64Array(d * d), chunk = Math.max(64, Math.floor(6e7 / (d * d)));
  const W = net.theta.subarray(0, d * k), D = net.theta.subarray(d * k + k, 2 * d * k + k), gW = new Float64Array(d * k), gD = new Float64Array(d * k), chance = rng.fork('weights');
  net.theta.fill(0);
  for (let i = 0; i < d * k; i++) { W[i] = (start * chance.normal()) / Math.sqrt(d); D[i] = (start * chance.normal()) / Math.sqrt(d); }
  for (let a = 0; a < n; a += chunk) {                   // the rows are needed once, for S
    const b = Math.min(n, a + chunk), part = gram(Z.subarray(a * d, b * d), b - a, d);
    for (let i = 0; i < S.length; i++) S[i] += part[i] / n;
    if (!look && b < n && (yield { phase: 'start', step: 0, of, values: { loss: 1 } })) return finish(s);
  }
  const wide = d > 128, world = look || !wide ? spectrumOf(S, d) : null, { values, vectors, lost } = world ?? {}, paint = look ? painter(s, Z, input, world) : null, rate = pace / (wide ? greatest(S, d) : values[0] || 1), J = () => plainLoss(S, d, k, W, D, gW, gD), turned = () => angleTo(vectors, d, k, D);
  let loss = (2 * J()) / total, low = loss;
  const first = loss, best = net.theta.slice(), say1 = (v) => `${say(v)}°`, see = () => (look ? { loss, angle: turned() } : { loss });
  if (look) paint.setCurve(flowCurve({ values, vectors }, d, k, W, D, rate * steps));
  if (yield look
    ? { phase: 'start', step: 0, of, say: `No bends, ${k === 1 ? 'one number' : `${k} numbers`} in the middle, all weights ${start <= 0.05 ? 'near 0' : 'small random numbers'}. The copies lose ${percent(loss)}. The best plane would lose ${percent(lost[k])}.`, eq: 'objective', put: { L: say(loss), n }, values: see(), views: paint.now({ whole: true }) }
    : { phase: 'start', step: 0, of, values: see() }) return finish(s);
  const rest = look ? thin(steps, 60) : null, keep = (step) => step <= 50 || rest(step);
  let t = 1, work = 0;
  for (; t <= steps; t++) {
    if (look && t <= 2 && (yield* closeUp(t))) return finish(s);
    for (let i = 0; i < d * k; i++) { W[i] -= rate * gW[i]; D[i] -= rate * gD[i]; }
    loss = (2 * J()) / total;
    if (!(loss < 10 * (first + 1))) {
      net.theta.set(best); loss = (2 * J()) / total;
      const end = finish(s), frame = { step: of, of, values: see() };
      if (look) yield* check();
      yield look ? { ...frame, phase: 'done', say: 'The steps are too long: the loss jumps up instead of falling. The best weights so far are kept. Take shorter steps.', eq: 'descent', put: { eta: say(rate) }, views: paint.now({ made: true, final: true }) } : { ...frame, phase: 'done' };
      return end;
    }
    if (loss < low) { low = loss; best.set(net.theta); }
    let slope = 0;
    for (let i = 0; i < d * k; i++) slope = Math.max(slope, Math.abs(gW[i]), Math.abs(gD[i]));
    const over = t === steps || (slope < 1e-13 * Math.sqrt(total) && loss < 0.999 * first);
    work += 4 * k * d * d + 4 * k * k * d;
    if (!look) { if (work > 1e8 || t % Math.ceil(steps / 100) === 0) { work = 0; if (yield { phase: 'learn', step: t, of, values: see() }) return finish(s); } } else if (t <= 2 || keep(t) || over) {
      const angle = turned();
      if (yield { phase: 'learn', step: t, of, say: `Step ${t}: the copies lose ${percent(loss)}. The plane of the net stands ${say1(angle)} away from the plane of PCA.`, eq: 'descent', put: { eta: say(rate) }, values: { loss, angle }, views: paint.now({ made: t % Math.ceil(steps / 12) === 0 }) }) return finish(s);
    }
    if (over) break;
  }
  if (loss > low * (1 + 1e-9)) { net.theta.set(best); loss = (2 * J()) / total; }      // steps that are too long end beside the lowest place
  const end = finish(s);
  if (!look) { yield { phase: 'done', step: of, of, values: see() }; return end; }
  yield* check();
  const v = { loss, angle: turned() };
  yield* strange(s, Z, input, paint, of - 1, of, v, { made: true, final: true });
  yield { phase: 'done', step: of, of, say: `After ${Math.min(t, steps)} steps the copies lose ${percent(loss)}, PCA with ${k} ${k === 1 ? 'direction' : 'directions'} loses ${percent(lost[k])}.`, eq: 'objective', put: { L: say(loss) }, values: v, views: { plane: { marks: null } } };
  return end;

  function* check() {
    const angle = turned(), more = loss - lost[k];
    yield { phase: 'compare', step: of - 2, of, say: `PCA with ${k} ${k === 1 ? 'direction' : 'directions'} loses ${percent(lost[k])}, this net ${say(Math.max(0, 100 * more))} points more. The two planes stand ${say1(angle)} apart.`, eq: 'same', put: { 'L - L*': say(Math.max(0, more)), angle: say1(angle) }, values: { loss, angle }, views: paint.now({ final: true }) };
  }
  function* closeUp(at) {
    const r = paint.one, x = Z.slice(r * d, r * d + d), one = paint.inside(x, x, 0), here = { step: at - 1, of, values: see() }, list = Array.from(one.z.subarray(0, 3), (v) => say(v)).join(', ');
    if (yield { ...here, phase: 'squeeze', say: `From ${paint.name(r)} only ${k === 1 ? 'one number is' : `${k} numbers are`} left: ${list}${k > 3 ? ' …' : ''}. Each is a weighted sum.`, eq: 'encoder', put: { z: `[${list}${k > 3 ? ', …' : ''}]` }, views: { net: paint.net(one.acts.map((a, l) => (l < 2 ? a : null)), 'forward', 1), plane: { marks: [{ x: one.at.x[0], y: k === 1 ? one.loss : one.at.y[0], label: 'this row', tone: 'main' }] } } }) return true;
    if (yield { ...here, phase: 'rebuild', say: `The way back makes ${d} numbers out of ${k === 1 ? 'this one' : `these ${k}`}. In this row ${percent(one.loss)} of the usual variation is wrong.`, eq: 'decoder', put: { z: `[${list}${k > 3 ? ', …' : ''}]` }, views: { net: paint.net(one.acts, 'forward', 2) } }) return true;
    return yield { ...here, phase: 'blame', say: `The error goes back. ${pullOf(one)}`, eq: 'delta', put: slopeOf(one), views: { net: paint.net(one.slopes, 'backward', 1), plane: { marks: null } } };
  }
}
/**
 * The gradient flow dW/dt = −∂J/∂W, dD/dt = −∂J/∂D from the same start, seen as shares of the two main directions. In the directions of
 * PCA the covariance is diagonal, so one step costs little. Solved with Runge-Kutta; of very wide tables the first 64 directions are kept.
 */
function flowCurve({ values, vectors }, d, k, W, D, T) {
  const c = Math.min(d, 64), top = values[0] || 1, time = Math.min(T, 200 / top), steps = Math.max(40, Math.ceil(4 * time * top)), h = time / steps, size = c * k;
  let z = new Float64Array(2 * size);                    // W in the new directions, then D
  for (let i = 0; i < c; i++) for (let q = 0; q < k; q++) { let a = 0, b = 0; for (let j = 0; j < d; j++) { a += vectors[i * d + j] * W[j * k + q]; b += vectors[i * d + j] * D[q * d + j]; } z[i * k + q] = a; z[size + i * k + q] = b; }
  const slope = (x, out) => {
    const A = new Float64Array(k * k), B = new Float64Array(k * k);
    for (let i = 0; i < c; i++) for (let p = 0; p < k; p++) for (let q = 0; q < k; q++) { A[p * k + q] += values[i] * x[i * k + p] * x[i * k + q]; B[p * k + q] += x[size + i * k + p] * x[size + i * k + q]; }
    for (let i = 0; i < c; i++) for (let q = 0; q < k; q++) { let a = x[size + i * k + q], b = values[i] * x[i * k + q]; let m = 0; for (let p = 0; p < k; p++) { m += x[i * k + p] * B[p * k + q]; b -= A[q * k + p] * x[size + i * k + p]; } a = values[i] * (a - m); out[i * k + q] = a; out[size + i * k + q] = b; }
    return out;
  };
  const seen = () => [0, 1].map((i) => { let u = 0; if (i < c) for (let q = 0; q < k; q++) u += z[i * k + q] * z[size + i * k + q]; return Math.max(-0.2, Math.min(1.3, u)); });
  const curve = [seen()], rest = thin(steps, 60), show = (step) => step <= 80 || rest(step), K = [0, 1, 2, 3].map(() => new Float64Array(2 * size)), y = new Float64Array(2 * size);
  for (let t = 1; t <= steps; t++) {
    slope(z, K[0]);
    for (const [from, to, f] of [[0, 1, 0.5], [1, 2, 0.5], [2, 3, 1]]) { for (let i = 0; i < y.length; i++) y[i] = z[i] + f * h * K[from][i]; slope(y, K[to]); }
    for (let i = 0; i < y.length; i++) z[i] += (h / 6) * (K[0][i] + 2 * K[1][i] + 2 * K[2][i] + K[3][i]);
    if (show(t)) curve.push(seen());
  }
  return curve;
}

/* ── Training in pieces: every call brings some rows, and none of them is kept ── */
const SEEN = 600;                                        // rows of a piece that are measured before the net learns from them
const half = (S, d) => { const out = new Float64Array((d * (d + 1)) / 2); for (let i = 0, p = 0; i < d; i++) for (let j = 0; j <= i; j++, p++) out[p] = S[i * d + j]; return out; };
const whole = (H, d) => { const S = new Float64Array(d * d); for (let i = 0, p = 0; i < d; i++) for (let j = 0; j <= i; j++, p++) S[i * d + j] = S[j * d + i] = H[p]; return S; };
/** The greatest variance in any direction, by multiplying with S again and again. */
function greatest(S, d) {
  let v = Float64Array.from({ length: d }, (_, i) => 1 + (i % 7) / 10), size = 0;
  for (let t = 0; t < 60; t++) { const w = new Float64Array(d); for (let i = 0; i < d; i++) { let a = 0; for (let j = 0; j < d; j++) a += S[i * d + j] * v[j]; w[i] = a; } size = Math.sqrt(w.reduce((a, q) => a + q * q, 0)); if (!(size > 0)) return 1; v = w.map((q) => q / size); }
  return size;
}
function learner({ d, way, params, names, columns, classes }, s) {
  return { way, params, words: { names, columns, classes, d }, go: way === 'linear' ? null : makeOptimiser('adam', { rate: params.rate, decay: params.decay }, s.net.size), Z: new Float64Array(0), S: way === 'linear' ? new Float64Array(d * d) : null, n: 0, t: 0, now: { loss: 1 }, paint: null };
}
/** The pictures of a run in pieces show the fair sample of the file, and if there is none the rows of this piece. */
function paintFor(s, l, sample, Z, n) {
  if (!l.paint) { l.paint = painter(s, sample ? apply(sample.X, sample.n, s.d, s) : Z.slice(0, n * s.d), { ...l.words, y: sample?.y ?? null, n: sample?.n ?? n }, l.world); return { paint: l.paint, whole: true }; }
  return { paint: l.paint, whole: false };
}
const pieces = {
  passes: ({ way }) => (way === 'linear' ? [1, 5, 1] : [1, 50, 5]),
  rows({ d, params, way }) {
    if (way === 'linear') return [1, Math.max(64, Math.min(8192, Math.floor(1.2e8 / (d * d))))];
    const sizes = sizesOf(d, way, params), count = countOf(sizes);
    return [1, Math.max(Math.min(params.size, 512), Math.min(8192, Math.floor(1.2e8 / (6.5 * count + 80 * sizes.reduce((a, b) => a + b, 0) + (14 * count + 3000) / params.size))))];
  },
  begin(c) {
    const { d, way, params, stats, rng } = c, s = build({ way, sizes: sizesOf(d, way, params), act: params.act, silent: way === 'sparse', ...scaleFrom(stats, params.scale, c.picture) }, rng.fork('weights'));
    if (way === 'linear') { const k = s.k, chance = rng.fork('first'), { theta } = s.net; theta.fill(0); for (let i = 0; i < d * k; i++) { theta[i] = (params.start * chance.normal()) / Math.sqrt(d); theta[d * k + k + i] = (params.start * chance.normal()) / Math.sqrt(d); } }
    s.map = mapOf(new Float64Array(s.k), 1, s.k);
    return { ...s, learn: learner(c, s) };
  },
  first(s, { look, sample }) {
    if (!look || !sample?.n) return null;
    const { paint } = paintFor(s, s.learn, sample);
    return { phase: 'start', say: `${say([...s.into.layers, ...s.back.layers].reduce((a, { W }) => a + W.size, 0), 9)} weights start as small random numbers. Now the rows come in pieces.`, eq: 'objective', views: paint.now({ whole: true }) };
  },
  piece(s, { X, n }, c) {
    const { net, d, k, learn: l } = s, { params, way } = l, { rng } = c;
    if (l.Z.length < n * d) l.Z = new Float64Array(n * d);
    const { Z } = l, strength = way === 'sparse' ? params.price : 0, level = way === 'noisy' ? params.noise : 0, few = Math.min(n, SEEN), pass = `Pass ${c.pass + 1} of ${c.passes}`, over = c.last && c.pass === c.passes - 1;
    for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) Z[p] = (X[p] - s.mean[j]) / s.scale[j];
    let text = '', put = {};
    if (way === 'linear') {                              // only the products of the columns count. Each call adds its rows and then goes some steps
      const { S } = l, W = net.theta.subarray(0, d * k), D = net.theta.subarray(d * k + k, 2 * d * k + k), gW = new Float64Array(d * k), gD = new Float64Array(d * k);
      if (n && c.pass === 0) { const part = gram(Z.subarray(0, n * d), n, d); for (let i = 0; i < S.length; i++) S[i] += part[i]; l.n += n; }
      const A = S.map((v) => v / (l.n || 1)), rate = params.pace / greatest(A, d), goal = Math.min(Math.ceil((params.steps * (c.step + 1)) / c.steps), l.t + Math.max(1, Math.floor(1.2e8 / (6 * k * d * d))));
      let J = plainLoss(A, d, k, W, D, gW, gD);
      l.now = { loss: (2 * J) / s.total };
      for (; l.t < goal; l.t++) { for (let i = 0; i < d * k; i++) { W[i] -= rate * gW[i]; D[i] -= rate * gD[i]; } J = plainLoss(A, d, k, W, D, gW, gD); }
      if (over) l.now = { loss: (2 * J) / s.total };
      put = { eta: say(rate) }; text = `${pass}: ${say(l.n, 9)} ${l.n === 1 ? 'row is' : 'rows are'} added up. After ${l.t} steps the copies lose ${percent((2 * J) / s.total)}.`;
      if (c.look && !l.world && l.n > d) l.world = spectrumOf(A, d);
    } else if (n) {
      const size = Math.min(n, params.size), many = Math.max(1, Math.round(n / size)), order = rng.order(n), dust = level ? rng.fork('noise') : null, rateAt = (share) => schedules.cosine(c.step + share, c.steps, params.rate);
      l.now = measureOf(s, Z, level ? Z.slice(0, few * d).map((v) => v + level * dust.normal()) : null, few, strength);
      for (let q = 0; q < many; q++) {
        const a = Math.floor((n * q) / many), b = Math.floor((n * (q + 1)) / many);
        net.start();
        const x = net.batch(Z, d, order, a, b), seen = level ? net.input(x.data.slice(0, (b - a) * d).map((v) => v + level * dust.normal()), [b - a, d]) : x;
        net.backward(lossOf(s, seen, x, strength));
        l.go(net.theta, net.grad, rateAt(q / many));
      }
      l.t += many; put = { '\\eta_t': say(rateAt((many - 1) / many)) };
      text = over ? `After ${l.t} steps: before the last ${n === 1 ? 'row was learned, its copy' : `${say(n, 9)} rows were learned, their copies`} lost ${percent(l.now.clean ?? l.now.lost ?? l.now.loss)}.` : `${pass}: ${many} ${many === 1 ? 'step' : 'steps'}. Before learning from them, the copies of these rows lost ${percent(l.now.clean ?? l.now.lost ?? l.now.loss)}.`;
    }
    if (n) s.map = mapOf(codesOf(s, Z, few), few, k);
    const phase = over ? 'done' : 'learn';
    if (!c.look || !(n || l.paint)) return { phase, values: l.now, ...(c.look ? { say: text || 'All rows were seen.' } : {}) };
    const { paint, whole: all } = paintFor(s, l, null, Z, few);
    return { phase, values: l.now, say: text || 'All rows were seen.', eq: way === 'linear' ? 'descent' : 'adam', put, views: paint.now({ whole: all, made: over || c.step % Math.ceil(c.steps / 12) === 0, speaking: l.now.speaking ?? 0 }) };
  },
  end: ({ learn: _, ...s }) => s,
  keep: (s) => ({ ...pack(s), go: s.learn.go?.keep() ?? null, S: s.learn.S ? half(s.learn.S, s.d) : null, n: s.learn.n, t: s.learn.t, now: s.learn.now }),
  back({ go, S, n, t, now, ...json }, c) {
    const s = unpack(json), l = Object.assign(learner(c, s), { n, t, now });
    if (go) l.go.back(go);
    if (S) l.S = whole(S, s.d);
    return { ...s, learn: l };
  },
};
const pack = ({ way, sizes, act, silent, mean: m, scale, total, map, net }) => ({ way, sizes, act, silent, mean: Array.from(m), scale: Array.from(scale), total, map: packMap(map), theta: net.save().theta });
function unpack(json) { const s = build({ ...json, mean: Float64Array.from(json.mean), scale: Float64Array.from(json.scale), map: openMap(json.map) }); s.net.load(json); return s; }

function* train(input) {
  const { X, n, d, params, way, rng, data } = input, world = scaleOf(X, n, d, params.scale, data), sizes = sizesOf(d, way, params), Z = apply(X, n, d, world);
  const s = build({ way, sizes, act: params.act, silent: way === 'sparse', ...world }, rng.fork('weights'));
  const few = someRows(n, 2000), P = new Float64Array(few.length * d);
  for (let i = 0; i < few.length; i++) P.set(Z.subarray(few[i] * d, few[i] * d + d), i * d);
  const finish = (q) => { q.map = mapOf(codesOf(q, P, few.length), few.length, q.k); return q; };
  return yield* (way === 'linear' ? descend : learn)(s, Z, input, finish);
}

export default {
  slug: 'autoencoder',
  task: 'reduction',
  split: 'random',
  needs: { y: 'none', rows: [2, 200000], features: [2, 1024] },
  params: [
    { id: 'middle', label: 'Width of the middle', sign: 'k', kind: 'whole', min: 1, max: 32, step: 1, def: 2, ways: ['bends', 'noisy', 'linear'], say: 'How many numbers may pass. It stays below the number of columns.' },
    { id: 'units', label: 'Units in the middle', sign: 'm', kind: 'whole', min: 2, max: 256, step: 1, def: 64, ways: ['sparse'], say: 'There may be more of them than columns, because only a few speak for each row.' },
    { id: 'width', label: 'Units in the first hidden layer', kind: 'whole', min: 2, max: 128, step: 1, def: 48, ways: ['bends', 'noisy'], say: 'Each further layer on the way to the middle has half as many.' },
    { id: 'depth', label: 'Hidden layers on each side', kind: 'whole', min: 1, max: 3, step: 1, def: 2, ways: ['bends', 'noisy'], say: 'How often the way to the middle, and the way back, can bend.' },
    { id: 'act', label: 'Activation', sign: '\\varphi', kind: 'choice', choices: [['relu', 'ReLU'], ['tanh', 'tanh'], ['gelu', 'GELU']], def: 'relu', ways: ['bends', 'noisy'], say: 'The bend in every hidden unit. The middle and the copy have none.' },
    { id: 'noise', label: 'Noise on the input', sign: '\\sigma', kind: 'number', min: 0, max: 2, step: 0.05, def: 0.5, ways: ['noisy'], say: 'Deviation of the noise, in deviations of a column.' },
    { id: 'price', label: 'Price of a unit that speaks', sign: '\\lambda', kind: 'number', min: 0, max: 0.5, step: 0.005, def: 0.1, ways: ['sparse'], say: 'The higher it is, the fewer units speak for each row.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.0001, max: 0.1, step: 0.0001, def: 0.01, log: true, ways: ['bends', 'noisy', 'sparse'], say: 'About how far Adam moves each weight in one step. It falls along a cosine.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 1, max: 500, step: 1, def: 40, ways: ['bends', 'noisy', 'sparse'], say: 'How many times all rows are seen.' },
    { id: 'size', label: 'Rows in a batch', sign: '|B|', kind: 'whole', min: 1, max: 512, step: 1, def: 32, ways: ['bends', 'noisy', 'sparse'], say: 'How many random rows decide one step.' },
    { id: 'decay', label: 'Weight decay', kind: 'number', min: 0, max: 0.01, step: 0.0001, def: 0, ways: ['bends', 'noisy', 'sparse'], say: 'Pulls all weights towards zero, against learning the rows by heart.' },
    { id: 'pace', label: 'Length of a step', sign: '\\eta\\lambda_1', kind: 'number', min: 0.01, max: 1.5, step: 0.01, def: 0.3, ways: ['linear'], say: 'In parts of one divided by the variance of the main direction. Above 1 it does not settle.' },
    { id: 'steps', label: 'Steps', kind: 'whole', min: 5, max: 5000, step: 5, def: 400, ways: ['linear'], say: 'Every step uses all rows.' },
    { id: 'start', label: 'Length of the first weights', kind: 'number', min: 0.0001, max: 1, step: 0.0001, def: 0.01, log: true, ways: ['linear'], say: 'The nearer to 0, the longer the net rests on the saddle at the start.' },
    { id: 'scale', label: 'Scale of the columns', kind: 'choice', choices: [['auto', 'By the data'], ['each', 'Each column its own'], ['one', 'One for all']], def: 'auto', say: 'Pictures keep one scale for all points, tables get one for each column.' },
  ],
  ways: [
    { id: 'bends', label: 'With bends', say: 'Hidden layers that bend, and a narrow middle.' },
    { id: 'linear', label: 'Without bends', say: 'Two layers of plain sums. It finds the same plane as PCA.' },
    { id: 'noisy', label: 'Noise on the input', say: 'The net sees spoiled rows and has to give back the clean ones.' },
    { id: 'sparse', label: 'Mostly silent middle', say: 'A wide middle in which every unit that speaks costs something.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, look }) {
    const sizes = sizesOf(d, way, params), count = countOf(sizes), units = 2 * sizes.reduce((a, b) => a + b, 0), k = sizes.at(-1), m = Math.min(n, 600);
    const seen = look ? 16 * (2 * m * (count + 20 * units) + m * d * 12 + 40000 + 300 * count) + 12 * d ** 3 + 2 * m * d * d : 0, held = look ? 2e7 + 110 * 8 * (m + 8 * 576 + 3000) : 0;
    const eval1 = 0.5 * Math.min(n, 1000) * (count + 12 * units), base = 10 * n * d + 4000 * count + 1e6 + (look ? n * (2 * count + 12 * units) : 0);
    if (way === 'linear') return { ops: params.steps * (10 * k * d * d + 10 * k * k * d) + 1.3 * n * d * d + (look || d <= 128 ? 14 * d ** 3 : 200 * d * d) + base + seen + (look ? 3200 * 6 * k * k * Math.min(d, 64) : 0), bytes: 8 * (2 * n * d + 8 * d * d + 12 * count + 6 * PART * units) + held + 3e6 };
    return { ops: params.rounds * (n * (1.55 * count + 9.5 * units + (way === 'noisy' ? 45 * d : 0)) + Math.ceil(n / params.size) * (17 * count + 3000) + eval1) + base + seen, bytes: 8 * (2 * n * d + 9 * count + 6 * PART * units + 4000 * d) + held + 4e6 };
  },
  grads({ X, n, d, way, rng, data }) {
    const rows = Math.min(n, 24), world = scaleOf(X, n, d, 'auto', data), Z = apply(X, rows, d, world);
    if (way === 'linear') {
      const k = Math.min(2, d - 1), S = gram(Z, rows, d);
      return [{ name: 'loss without bends, from the covariance', start: Float64Array.from({ length: 2 * d * k }, () => 0.4 * rng.normal()), f: (x, g) => plainLoss(S, d, k, x.subarray(0, d * k), x.subarray(d * k), g.subarray(0, d * k), g.subarray(d * k)) }];
    }
    const make = (act, silent) => { const s = build({ way, sizes: silent ? [d, 7] : [d, 6, 2], act, silent, ...world }, rng); return asFunction(silent ? 'loss with a price on units that speak' : `loss of a net with ${act}`, s.net, () => { const x = s.net.rows(Z, d, 0, rows); return lossOf(s, x, x, 0.1); }); };
    return way === 'sparse' ? [make('tanh', true)] : way === 'noisy' ? [make('gelu', false)] : [make('tanh', false), make('gelu', false)];
  },
  train,
  predict,
  space: transform,
  make: { box: ({ map, k }) => ({ x: [...map.x], y: [...map.y], axes: k === 1 ? { x: axesOf(1).x, y: 'no second number' } : axesOf(k) }), draw },
  score(s, { X, n }) {
    if (!n) return {};
    const { d } = s, Z = apply(X, n, d, s);
    let lost = 0, all = 0, raw = 0;
    pass(s, Z, n, (a, b, z, copy, x) => { for (let i = 0, j = 0; i < (b - a) * d; i++, j = j === d - 1 ? 0 : j + 1) { const e = copy[i] - x[i]; lost += e * e; all += x[i] * x[i]; raw += (e * s.scale[j]) ** 2; } });
    return { rebuild: raw / (n * d), kept: all > 0 ? 1 - lost / all : 1 };
  },
  save: pack,
  load: unpack,
  stream: pieces,
};
