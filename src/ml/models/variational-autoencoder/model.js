// A variational autoencoder: the first half of the net gives every row a small cloud in the middle layer instead of a point, and a price
// keeps all clouds together near one bell curve. So every place that the bell curve is likely to give can be turned into a new row.
// Three ways: the usual one with the trick, one in which the price comes in slowly, and one that learns without the trick.
import { apply, unapply } from '../../core/data.js';
import { flowOf, say, sayPair, someRows, thin } from '../../core/fit.js';
import { makeOptimiser, schedules } from '../../core/optim.js';
import { makeRng } from '../../core/rng.js';
import { asFunction, makeNet } from '../../core/nn/index.js';
import { codesAt, directions, examplesOf, greyOf, gridOf, kindOf, mapOf, openMap, packMap, percent, placesOf, scaleFrom, scaleOf, short, tableOf } from '../_codes/codes.js';

const PART = 512, DRAWN = 24, WIDE = 3.5, LOG2PI = Math.log(2 * Math.PI);        // rows together, units drawn, the map goes from −3.5 to 3.5
const FLOOR = 1e-4;                                       // the columns scatter around a copy with at least this variance, or equal rows would give an endless reward

/* ── The net ── */
/** sizes: from the columns to the middle of k. The encoder ends in 2k numbers, the centre and the log variance of each cloud. */
function build({ way, sizes, act, mean, scale, total, map = null }, rng = makeRng(1)) {
  const net = makeNet({ rng }), d = sizes[0], k = sizes.at(-1);
  const into = net.mlp([...sizes.slice(0, -1), 2 * k], { act, name: 'encoder' }), back = net.mlp([...sizes].reverse(), { act, name: 'decoder' }), spread = net.param('spread', [1]);
  return { way, sizes, act, mean, scale, total, map, d, k, net, into, back, spread };
}
function sizesOf(d, { middle, width, depth }) {
  const k = Math.max(1, Math.min(middle, d));
  return [d, ...Array.from({ length: depth }, (_, i) => Math.max(k, Math.round(width / 2 ** i))), k];
}
const countOf = (sizes) => { let c = 1; for (let i = 1; i < sizes.length; i++) c += (sizes[i - 1] + 1) * sizes[i] + (sizes[i] + 1) * sizes[i - 1]; return c + (sizes.at(-2) + 1) * sizes.at(-1); };
/** The cloud of each row: its centre and the logarithm of its variance, kept in a range in which the exponential is safe. */
function cloudOf({ net, into, k }, x) { const h = into(x); return { centre: net.slice(h, 1, 0, k), logs: net.clamp(net.slice(h, 1, k, 2 * k), -20, 8) }; }
const place = ({ net }, { centre, logs }, noise) => net.add(centre, net.mul(net.exp(net.scale(logs, 0.5)), noise));
const varianceOf = ({ spread }) => FLOOR + Math.exp(spread.data[0]);
/** −log p(x|z), mean over the rows: |x − x̂|²/2s² + d/2 · log 2πs². */
function misfit({ net, d, spread }, copy, x) {
  const v = net.scale(net.exp(net.sum(spread)), 1, FLOOR), square = net.mse(copy, x);
  return net.add(net.scale(net.div(square, v), d / 2), net.scale(net.log(v), d / 2, (d / 2) * LOG2PI));
}
/** What is made small. noise: b × k numbers. Returns also the parts, so that they can be shown. */
function lossOf(s, x, noise, beta) {
  const { net } = s, cloud = cloudOf(s, x), z = place(s, cloud, noise), copy = s.back(z), fit = misfit(s, copy, x), price = net.kl(cloud.centre, cloud.logs);
  return { loss: net.add(fit, net.scale(price, beta)), fit, price, cloud, z, copy };
}
/** −log p(x|z) of each row alone, without what is the same for all. */
function eachMisfit({ d }, copy, x, v, b) { const out = new Float64Array(b); for (let i = 0, p = 0; i < b; i++) { let e = 0; for (let j = 0; j < d; j++, p++) e += (copy[p] - x[p]) ** 2; out[i] = e / (2 * v); } return out; }
/** mean aᵢ · log q(zᵢ|xᵢ): its slope is the estimate without the trick. z and a are only numbers here. */
function scored({ net }, { centre, logs }, z, a) {
  const far = net.sub(z, centre), each = net.add(logs, net.mul(net.mul(far, far), net.exp(net.scale(logs, -1))));
  return net.scale(net.sum(net.mul(net.sum(each, 1), a)), -0.5 / a.size);
}
/** The same loss without the trick: the noise hides the way through z, so the encoder only hears how well each draw went. */
function lossWithout(s, x, noise, beta) {
  const { net } = s, b = x.shape[0], cloud = cloudOf(s, x), z = net.stop(place(s, cloud, noise)), copy = s.back(z), fit = misfit(s, copy, x), price = net.kl(cloud.centre, cloud.logs);
  const f = eachMisfit(s, copy.data, x.data, varianceOf(s), b), all = f.reduce((a, v) => a + v, 0);
  const better = net.input(b > 1 ? f.map((v) => v - (all - v) / (b - 1)) : f, [b]);      // compared with the other rows of the batch
  return { loss: net.add(net.add(fit, net.scale(price, beta)), scored(s, cloud, z, better)) };
}

/* ── Asking the net ── */
const mean = (v) => { let a = 0; for (let i = 0; i < v.length; i++) a += v[i]; return a / (v.length || 1); };
/** All rows without learning and without noise: work(from, to, centre, logs, copy of the centre, x). */
function pass(s, Z, n, work) {
  s.net.inChunks(n, PART, (a, b) => { const x = s.net.rows(Z, s.d, a, b), { centre, logs } = cloudOf(s, x); work(a, b, centre.data, logs.data, s.back(centre).data, x.data); });
}
function centresOf(s, Z, n) { const out = new Float64Array(n * s.k); pass(s, Z, n, (a, b, c) => out.set(c.subarray(0, (b - a) * s.k), a * s.k)); return out; }
function space(s, X, n) { return centresOf(s, apply(X, n, s.d, s), n); }
function predict(s, X, n) { const c = space(s, X, n), out = new Float64Array(n); for (let i = 0; i < n; i++) for (let j = 0; j < s.k; j++) out[i] += c[i * s.k + j] * s.map.dirs[j]; return out; }
/** The map has the bell curve in its middle. With more than two numbers it shows the two directions in which the centres differ most. */
function settle(codes, n, k, old) { const map = mapOf(codes, n, k, old); map.mean.fill(0); return Object.assign(map, { x: [-WIDE, WIDE], y: k > 1 ? [-WIDE, WIDE] : [-1, 1] }); }
const axesFor = (k) => (k === 1 ? { x: 'the one number of the middle', y: 'spread of the cloud' } : k === 2 ? { x: 'middle, number 1', y: 'middle, number 2' } : { x: `middle of ${k}, widest direction`, y: 'second direction' });
/** The rows that belong to m places of the map, in scaled numbers. */
function rowsAt(s, codes, m) { const out = new Float64Array(m * s.d); s.net.inChunks(m, PART, (a, b) => out.set(s.back(s.net.rows(codes, s.k, a, b)).data.subarray(0, (b - a) * s.d), a * s.d)); return out; }
const draw = (s, places, m) => unapply(rowsAt(s, codesAt(s.map, places, m), m), m, s.d, s);

/* ── One row, one number of the middle: the loss as a function of its centre and its log variance, and the flow on it ── */
/** f(z) = −log p(x|z) along number j, the others stay at the centre. Gives (μ, ℓ) → [loss, ∂/∂μ, ∂/∂ℓ], the expectation as a sum over a fine grid. */
function valleyOf(s, x, centre, j, beta) {
  const G = 641, low = -8, step = 16 / (G - 1), codes = new Float64Array(G * s.k), f = new Float64Array(G), v = varianceOf(s);
  for (let g = 0; g < G; g++) for (let q = 0; q < s.k; q++) codes[g * s.k + q] = q === j ? low + g * step : centre[q];
  const rows = rowsAt(s, codes, G);
  for (let g = 0; g < G; g++) { let e = 0; for (let c = 0; c < s.d; c++) e += (rows[g * s.d + c] - x[c]) ** 2; f[g] = e / (2 * v); }
  return (mu, l) => {
    const w = Math.max(Math.exp(l), 2 * step * step), from = Math.max(0, Math.floor((mu - 6 * Math.sqrt(w) - low) / step)), to = Math.min(G - 1, Math.ceil((mu + 6 * Math.sqrt(w) - low) / step));
    let all = 0, a = 0, b = 0, c = 0;
    for (let g = from; g <= to; g++) { const r = low + g * step - mu, p = Math.exp((-r * r) / (2 * w)); all += p; a += p * f[g]; b += p * r; c += p * r * r; }
    if (!(all > 0)) return [Infinity, 0, 0];
    a /= all; b /= all; c /= all;
    let m = 0, q = 0;
    for (let g = from; g <= to; g++) { const r = low + g * step - mu, p = Math.exp((-r * r) / (2 * w)) / all; m += p * (f[g] - a) * (r - b); q += p * (f[g] - a) * (r * r - c); }
    return [a + (beta / 2) * (mu * mu + w - l - 1), m / w + beta * mu, q / (2 * w) + (beta / 2) * (w - 1)];
  };
}
/** dμ/dt = −∂L/∂μ, dℓ/dt = −∂L/∂ℓ with Runge-Kutta. A step that does not go down was too long, and is taken again at half the length. */
function flowFrom(valley, start, most = 160) {
  let [mu, l] = start, [now, gm, gl] = valley(mu, l), h = 0.05;
  const path = [[mu, l]];
  for (let i = 0; i < most && Math.hypot(gm, gl) > 1e-3 && h > 1e-7; i++) {
    const [, am, al] = valley(mu - (h / 2) * gm, l - (h / 2) * gl), [, bm, bl] = valley(mu - (h / 2) * am, l - (h / 2) * al), [, cm, cl] = valley(mu - h * bm, l - h * bl);
    const m2 = mu - (h / 6) * (gm + 2 * am + 2 * bm + cm), l2 = l - (h / 6) * (gl + 2 * al + 2 * bl + cl), next = valley(m2, l2);
    if (!(next[0] < now) || Math.hypot(m2 - mu, l2 - l) > 0.4) { h /= 2; continue; }
    mu = m2; l = l2; [now, gm, gl] = next; h *= 1.25;
    path.push([mu, l]);
  }
  return path;
}

/* ── The pictures ── */
function painter(s, Z, { y, n, d, classes, names, columns, show, params, data }, picture) {
  const { net, k, sizes } = s, few = someRows(n, 600), m = few.length, P = new Float64Array(m * d), grey = data?.picture, most = data?.most ?? 1, { beta } = params;
  for (let i = 0; i < m; i++) P.set(Z.subarray(few[i] * d, few[i] * d + d), i * d);
  const shown = examplesOf(y, n, classes), c = shown.length, E = new Float64Array(c * d), one = shown[Math.min(3, c - 1)];
  shown.forEach((r, i) => E.set(Z.subarray(r * d, r * d + d), i * d));
  const name = (r) => (y && classes ? `row ${r + 1} (${kindOf(names[y[r]])})` : `row ${r + 1}`), colour = y ? Float32Array.from(few, (r) => y[r]) : null, x1 = Z.slice(one * d, one * d + d);
  const turn = (rows, count) => unapply(rows, count, d, s), NEW = 10, dice = Float64Array.from({ length: NEW * 6 * k }, () => picture.normal()), dust = Float64Array.from({ length: NEW * 6 * d }, () => picture.normal());
  const layers = [...sizes.slice(0, -1), 2 * k, k, ...sizes.slice(0, -1).reverse()], M = sizes.length - 1, path = [], [p, q] = [show?.[0] ?? 0, Math.min(d - 1, show?.[1] ?? 1)], raw = d > 1 && !grey ? turn(P, m) : null;
  let map = null;
  const label = (l) => (l === 0 ? (grey ? 'points' : 'columns') : l === layers.length - 1 ? 'copy' : l === M ? 'cloud' : l === M + 1 ? 'place' : `layer ${l < M ? l : l - 2}`);
  const cut = (from, r0, c0) => { const r = Math.min(DRAWN, r0), w = Math.min(DRAWN, c0), v = new Float32Array(r * w); for (let a = 0; a < r; a++) for (let b = 0; b < w; b++) v[a * w + b] = from[a * c0 + b]; return { rows: r, cols: w, values: v }; };
  const ringsOf = (codes, logs, count) => { const at = placesOf(map, codes, count); return Array.from({ length: count }, (_, i) => { const r = [0, 1].map((a) => { let t = 0; for (let j = 0; j < k; j++) t += map.dirs[a * k + j] ** 2 * Math.exp(logs[i * k + j]); return Math.sqrt(t); }); return { x: at.x[i], y: k === 1 ? r[0] : at.y[i], rx: r[0], ry: k === 1 ? 0.02 : r[1] }; }); };
  return {
    one, name, x1,
    now({ whole = false, made = false, final = false, weight = beta } = {}) {
      const codes = new Float64Array(m * k), wide = new Float64Array(m), price = new Float64Array(k), views = {};
      pass(s, P, m, (a, b, u, v) => { codes.set(u.subarray(0, (b - a) * k), a * k); for (let i = a, t = 0; i < b; i++) for (let j = 0; j < k; j++, t++) { price[j] += (u[t] * u[t] + Math.exp(v[t]) - v[t] - 1) / (2 * m); wide[i] = Math.exp(v[t] / 2); } });
      map = final ? s.map : settle(codes, m, k, map);
      const at = placesOf(map, codes, m), copy = new Float64Array(c * d), own = new Float64Array(c * k), logs = new Float64Array(c * k);
      pass(s, E, c, (a, b, u, v, w) => { own.set(u.subarray(0, (b - a) * k), a * k); logs.set(v.subarray(0, (b - a) * k), a * k); copy.set(w.subarray(0, (b - a) * d), a * d); });
      views.plane = { points: { x: at.x, y: k === 1 ? Float32Array.from(wide) : at.y, ...(whole && colour ? { [classes ? 'c' : 'v']: colour } : {}) }, rings: ringsOf(own, logs, c).map((r) => ({ ...r, tone: 'main' })), ...(whole ? { title: 'Where the clouds lie in the middle', axes: axesFor(k), box: k === 1 ? [-WIDE, WIDE, 0, 1.5] : [-WIDE, WIDE, -WIDE, WIDE], equal: k > 1 } : {}), marks: null };
      views['bars:price'] = { title: 'Nats that each number of the middle costs', items: Array.from(price, (v, j) => ({ label: `number ${j + 1}`, value: v, tone: 'b' })) };
      if (grey) {
        const v = new Uint8Array(2 * c * d);
        greyOf(turn(E, c), most, v); greyOf(turn(copy, c), most, v, c * d);
        views.pictures = { title: 'Above the rows, below their copies', w: grey[1], h: grey[0], count: 2 * c, cols: c, values: v };
      } else views.matrix = tableOf(E, copy, c, d, columns, shown.map(name));
      if (made || whole) {
        if (grey) { const g = gridOf(map); views['pictures:made'] = { title: 'Made from every place of the map', w: grey[1], h: grey[0], count: g.count, cols: g.cols, values: greyOf(turn(rowsAt(s, codesAt(map, g.places, g.count), g.count), g.count), most) }; }
        this.fresh(views, whole);
        // one row, one number of the middle: the field of its loss with the decoder of this moment
        const i = shown.indexOf(one), valley = valleyOf(s, x1, own.slice(i * k, i * k + k), 0, weight), X = [-WIDE, WIDE], Y = [-7, 2];
        views.flow = { ...(whole ? { title: 'One cloud: its centre and its spread', axes: { x: 'centre of number 1', y: 'log of its variance' } } : {}), x: X, y: Y, arrows: flowOf((a, b) => { const [, u, v] = valley(a, b); return [-u, -v]; }, { x: X, y: Y }, 15, 15) };
        views.flow.paths = [{ points: flowFrom(valley, [0, 0]).map(([a, b]) => [Math.max(-WIDE, Math.min(WIDE, a)), Math.max(-7, Math.min(2, b))]), tone: 'quiet', label: 'gradient flow', dash: true }];
      }
      const i = shown.indexOf(one);
      path.push([Math.max(-WIDE, Math.min(WIDE, own[i * k])), Math.max(-7, Math.min(2, logs[i * k]))]);
      views.flow = { ...views.flow, at: path.at(-1), paths: [views.flow?.paths?.[0] ?? this.exact, { points: path.slice(), tone: 'main', label: 'this net' }] };
      this.exact = views.flow.paths[0];
      if (whole) views.net = this.net(null, null, 0);
      return views;
    },
    /** New rows: places drawn from the bell curve, through the second half. The same draws every time, so that one sees them get better. */
    fresh(views, whole) {
      const count = grey ? NEW * 3 : d > 1 ? NEW * 6 : 0;
      if (!count) return views;
      const rows = rowsAt(s, dice.subarray(0, count * k), count);
      if (grey) { views['pictures:new'] = { title: 'New ones, drawn from the bell curve', w: grey[1], h: grey[0], count, cols: NEW, values: greyOf(turn(rows, count), most) }; return views; }
      const wide = Math.sqrt(varianceOf(s)), out = turn(rows.map((v, i) => v + wide * dust[i]), count), size = (j) => { let a = Infinity, b = -Infinity; for (let i = 0; i < m; i++) { a = Math.min(a, raw[i * d + j]); b = Math.max(b, raw[i * d + j]); } return (b - a || 1) / 90; };
      views['plane:rows'] = { points: { x: Float32Array.from({ length: m }, (_, i) => raw[i * d + p]), y: Float32Array.from({ length: m }, (_, i) => raw[i * d + q]), ...(colour ? { [classes ? 'c' : 'v']: colour } : {}) }, axes: { x: columns[p], y: columns[q] }, ...(whole ? { title: 'Real rows as points, made ones as rings' } : {}), rings: Array.from({ length: count }, (_, i) => ({ x: out[i * d + p], y: out[i * d + q], rx: size(p), ry: size(q), tone: 'main' })) };
      return views;
    },
    /** One row through the net with one draw of noise: the numbers of every layer and their gradients. */
    inside(noise, weight) {
      net.start();
      const { loss, fit, price, cloud, z, copy } = lossOf(s, net.input(x1, [1, d]), net.input(noise, [1, k]), weight);
      net.backward(loss);
      const ins = s.into.acts, outs = s.back.acts, acts = [...ins, ...outs].map((t) => t.data.slice()), slopes = [null, ...s.into.sums, outs[0], ...s.back.sums].map((t) => t && t.grad.slice());
      const u = cloud.centre.data.slice(), v = cloud.logs.data.slice(), e = copy.data.reduce((a, w, j) => a + (w - x1[j]) ** 2, 0);
      return { loss: loss.item(), fit: fit.item(), price: price.item(), lost: e / s.total, u, v, z: z.data.slice(), du: cloud.centre.grad.slice(), dv: cloud.logs.grad.slice(), acts, slopes, ring: ringsOf(u, v, 1)[0], at: placesOf(map, z.data.slice(), 1) };
    },
    /** The slope of the misfit for centre 1, from 400 draws one by one: with the trick, and without it. */
    twoWays(noise, u, v) {
      const B = noise.length / k, X = new Float64Array(B * d), w = Float64Array.from(u, (_, j) => Math.exp(v[j] / 2)), places = new Float64Array(B * k);
      for (let i = 0; i < B; i++) { X.set(x1, i * d); for (let j = 0; j < k; j++) places[i * k + j] = u[j] + w[j] * noise[i * k + j]; }
      net.start();
      const z = net.input(places, [B, k], { grad: true }), copy = s.back(z);
      net.backward(net.scale(misfit(s, copy, net.input(X, [B, d])), B));
      const f = eachMisfit(s, copy.data, X, varianceOf(s), B), middle = mean(f), a = Float64Array.from(f, (_, i) => z.grad[i * k]), b = Float64Array.from(f, (t, i) => ((t - middle) * noise[i * k]) / w[0]);
      return [a, b].map((g) => { const t = mean(g); return { mean: t, wide: Math.sqrt(g.reduce((r, h) => r + (h - t) ** 2, 0) / B) }; });
    },
    net(one, way, lit) {
      const acts = way === 'backward' ? one?.slopes : one?.acts, into = s.into.layers, back = s.back.layers, L = layers.length, pick = (W) => (way === 'backward' ? W.grad : W.data);
      const bridge = new Float64Array(2 * k * k);                                      // the trick: the centre as it is, the spread times the noise
      for (let j = 0; j < k; j++) { bridge[j * k + j] = 1; bridge[(k + j) * k + j] = one?.noise ? one.noise[j] : 0; }
      return { layers: layers.map((size, l) => ({ label: label(l), size, ...(acts?.[l] && (way === 'backward' || l <= (one.upto ?? L)) ? { act: Float32Array.from(acts[l].subarray(0, grey && size === d ? d : DRAWN)) } : {}), ...(grey && size === d && (l === 0 || l === L - 1) ? { shape: [...grey] } : {}) })),
        weights: [...into.map(({ W }, l) => ({ from: l, to: l + 1, ...cut(pick(W), layers[l], layers[l + 1]) })), { from: M, to: M + 1, ...cut(bridge, 2 * k, k) }, ...back.map(({ W }, l) => ({ from: M + 1 + l, to: M + 2 + l, ...cut(pick(W), layers[M + 1 + l], layers[M + 2 + l]) }))], pass: way, lit };
    },
    middle: M,
  };
}

/** The loss of m rows with the draws F, its price, and what the copies lose. */
function measureOf(s, T, F, m, beta) {
  const { net, d, k, total } = s;
  let loss = 0, lost = 0, kl = 0;
  net.inChunks(m, PART, (a, b) => { const x = net.rows(T, d, a, b), r = lossOf(s, x, net.rows(F, k, a, b), beta), w = b - a; loss += r.loss.item() * w; kl += r.price.item() * w; lost += ((net.mse(r.copy, x).item() * d) / total) * w; });
  return { loss: loss / m, lost: lost / m, kl: kl / m };
}

/* ── Training ── */
function* train(input) {
  const { X, n, d, params, way, rng, look, data } = input, { rounds, rate, beta } = params, world = scaleOf(X, n, d, params.scale, data), Z = apply(X, n, d, world);
  const s = build({ way, sizes: sizesOf(d, params), act: params.act, ...world }, rng.fork('weights')), { net, k } = s, size = Math.min(n, params.size), many = Math.ceil(n / size), total = rounds * many, without = way === 'score';
  const go = makeOptimiser('adam', { rate }, net.size), chance = rng.fork('order'), dust = rng.fork('noise'), still = rng.fork('still'), order = Int32Array.from({ length: n }, (_, i) => i), noise = new Float64Array(size * k), before = new Float64Array(net.size);
  const some = someRows(n, 1000), T = new Float64Array(some.length * d), F = Float64Array.from({ length: some.length * k }, () => still.normal()), weightAt = (step) => (way === 'warm' ? beta * Math.min(1, step / (params.warm * total)) : beta);
  for (let i = 0; i < some.length; i++) T.set(Z.subarray(some[i] * d, some[i] * d + d), i * d);
  const measure = () => measureOf(s, T, F, some.length, beta);
  const few = someRows(n, 2000), P = new Float64Array(few.length * d);
  for (let i = 0; i < few.length; i++) P.set(Z.subarray(few[i] * d, few[i] * d + d), i * d);
  const finish = () => { s.map = settle(centresOf(s, P, few.length), few.length, k); return s; };
  let now = measure(), work = 0, step = 0;
  const first = now.loss, paint = look ? painter(s, Z, input, rng.fork('picture')) : null, close = look ? rng.fork('close') : null, keep = look ? thin(rounds, 90) : null, middle = Math.round(rounds / 2), of = rounds + 2, parts = way === 'warm' ? () => ({ ...now, weight: weightAt(step) }) : () => now;
  if (yield look
    ? { phase: 'start', step: 0, of, say: `${d} numbers, a middle of ${k}, random weights. The copies lose ${percent(now.lost)} of the variation, and the clouds cost ${say(now.kl)} nats.`, eq: 'objective', put: { L: say(now.loss), n }, values: parts(), views: paint.now({ whole: true, weight: weightAt(0) }) }
    : { phase: 'start', step: 0, of, values: parts() }) return finish();
  for (let round = 1; round <= rounds; round++) {
    const near = look && (round === 1 || round === 2 || round === middle), old = now.loss;
    before.set(net.theta);
    chance.shuffle(order);
    if (near && (yield* closeUp(round))) return finish();
    for (let a = 0; a < n; a += size) {
      const b = Math.min(n, a + size), c = (b - a) * k;
      for (let i = 0; i < c; i++) noise[i] = dust.normal();
      net.start();
      net.backward((without ? lossWithout : lossOf)(s, net.batch(Z, d, order, a, b), net.input(noise.subarray(0, c), [b - a, k]), weightAt(step)).loss);
      go(net.theta, net.grad, schedules.cosine(step++, total, rate));
      work += (b - a) * net.size;
      if (!look && work > 2.5e7) { work = 0; if (yield { phase: 'learn', step: round - 1, of, values: parts() }) return finish(); }
    }
    now = measure();
    if (!(now.loss < first + 1e4 * (d + Math.abs(first)))) {
      net.theta.set(before); now = measure();
      const end = finish();
      yield look ? { phase: 'done', step: of, of, say: 'The steps are too long: the loss explodes instead of falling. The last good weights are kept. Take a smaller learning rate.', eq: 'step', put: { eta: rate }, values: parts(), views: paint.now({ made: true, final: true }) } : { phase: 'done', step: of, of, values: parts() };
      return end;
    }
    if (!look) { if (round % Math.ceil(rounds / 100) === 0) { work = 0; if (yield { phase: 'learn', step: round, of, values: parts() }) return finish(); } continue; }
    if (!near && !keep(round)) continue;
    if (yield { phase: 'learn', step: round, of, say: `Round ${round}: the loss ${sayPair(old, now.loss)}. The copies lose ${percent(now.lost)}, the clouds cost ${say(now.kl)} nats.${way === 'warm' && weightAt(step) < beta ? ` Weight of the price: ${say(weightAt(step))}.` : ''}`, eq: 'step', put: { '\\eta_t': say(schedules.cosine(step - 1, total, rate)) }, values: parts(), views: paint.now({ made: round % Math.ceil(rounds / 12) === 0, weight: weightAt(step) }) }) return finish();
  }
  const end = finish();
  if (!look) { yield { phase: 'done', step: of, of, values: parts() }; return end; }
  const views = paint.now({ made: true, final: true });
  yield { phase: 'walk', step: of - 1, of, say: `No row goes in any more. Places are drawn from the bell curve, and the second half makes a new ${data?.picture ? 'picture' : 'row'} from each.`, eq: 'make', put: { s: say(Math.sqrt(varianceOf(s))) }, values: parts(), views };
  yield { phase: 'done', step: of, of, say: `The copies lose ${percent(now.lost)}, the clouds cost ${say(now.kl)} nats. Together the loss is ${say(now.loss)} nats for a row.`, eq: 'objective', put: { L: say(now.loss) }, values: parts(), views: { plane: { marks: null } } };
  return end;

  // One row gets a cloud, one place is drawn from it, and the error goes back through the draw.
  function* closeUp(round) {
    const e = Float64Array.from({ length: k }, () => close.normal()), weight = weightAt(step), one = { ...paint.inside(e, weight), noise: e }, here = { step: round - 1, of, values: parts() }, M = paint.middle, who = paint.name(paint.one);
    const list = (v) => `${Array.from(v.subarray(0, 2), (t) => say(t)).join(' and ')}${k > 2 ? ' …' : ''}`, wide = Float64Array.from(one.v, (t) => Math.exp(t / 2)), ring = { ...one.ring, tone: 'good' }, spot = { x: one.at.x[0], y: k === 1 ? ring.y : one.at.y[0], label: 'drawn', tone: 'good' }, core = { x: ring.x, y: ring.y, label: 'this row', tone: 'main' }, drawn = { z: `[${list(one.z)}]`, mu: `[${list(one.u)}]`, sigma: `[${list(wide)}]` };
    if (yield { ...here, phase: 'encode', say: `${who.replace(/^r/, 'R')} gets no point but a cloud: centre ${list(one.u)}, spread ${list(wide)}.`, eq: 'encoder', put: { mu: `[${list(one.u)}]`, sigma: `[${list(wide)}]` }, views: { net: paint.net({ ...one, upto: M }, 'forward', M), plane: { marks: [core] } } }) return true;
    if (yield { ...here, phase: 'draw', say: `The noise ${list(e)} is drawn from the bell curve. Spread times noise, plus the centre, gives the place ${list(one.z)}.`, eq: without ? 'scored' : 'trick', put: without ? drawn : { varepsilon: `[${list(e)}]`, z: drawn.z }, views: { net: paint.net({ ...one, upto: M + 1 }, 'forward', M + 1), plane: { marks: [core, spot] } } }) return true;
    if (yield { ...here, phase: 'rebuild', say: `The way back makes ${d} numbers from this place. In this row ${percent(one.lost)} of the usual variation is wrong.`, eq: 'decoder', put: { s: say(Math.sqrt(varianceOf(s))) }, views: { net: paint.net(one, 'forward', 2 * M + 1) } }) return true;
    if (yield { ...here, phase: 'price', say: `This cloud costs ${say(one.price)} nats. ${weight === 0 ? 'The price has the weight 0 at this moment, so it does not pull' : `Its price pulls the centre towards 0 and the spread towards 1${weight === 1 ? '' : `, with weight ${say(weight)}`}`}.`, eq: 'kl', put: { KL: say(one.price) } }) return true;
    const [a, b] = paint.twoWays(Float64Array.from({ length: 400 * k }, () => close.normal()), one.u, one.v);
    return yield { ...here, phase: 'blame', say: `${without ? '' : `For centre 1 this draw gives the slope ${say(one.du[0])}. `}In 400 draws the misfit gives ${without ? 'centre 1 the slope ' : ''}${say(a.mean)} ± ${say(a.wide)} with the trick, ${say(b.mean)} ± ${say(b.wide)} without.`, eq: without ? 'scored' : 'slopes', put: without ? drawn : { '\\partial L / \\partial \\mu_1': say(one.du[0]) }, views: { net: paint.net(one, 'backward', M), plane: { marks: null }, 'bars:slope': { title: 'Slope for centre 1, mean and deviation of 400 draws', items: [{ label: 'with the trick', value: a.mean, low: a.mean - a.wide, high: a.mean + a.wide, tone: 'good' }, { label: 'without it', value: b.mean, low: b.mean - b.wide, high: b.mean + b.wide, tone: 'bad' }] } } };
  }
}

/* ── Training in pieces: every call brings some rows, and none of them is kept ── */
const SEEN = 600;                                         // rows of a piece that are measured before the net learns from them
const learner = ({ params, way, d, names, columns, classes, show }, s) => ({ params, way, words: { names, columns, classes, show, params, d }, go: makeOptimiser('adam', { rate: params.rate }, s.net.size), Z: new Float64Array(0), t: 0, now: { loss: 0, lost: 1, kl: 0 }, paint: null });
const pieces = {
  passes: [1, 50, 5],
  rows({ d, params }) { const sizes = sizesOf(d, params), count = countOf(sizes); return [1, Math.max(Math.min(params.size, 512), Math.min(8192, Math.floor(1.2e8 / (6.5 * count + 100 * sizes.reduce((a, b) => a + b, 0) + (14 * count + 4000) / params.size))))]; },
  begin(c) {
    const { d, way, params, stats, rng } = c, s = build({ way, sizes: sizesOf(d, params), act: params.act, ...scaleFrom(stats, params.scale, c.picture) }, rng.fork('weights'));
    s.map = settle(new Float64Array(s.k), 1, s.k);
    return { ...s, learn: learner(c, s) };
  },
  first(s, { look, sample, rng }) {
    if (!look || !sample?.n) return null;
    const l = s.learn;
    l.paint = painter(s, apply(sample.X, sample.n, s.d, s), { ...l.words, y: sample.y ?? null, n: sample.n }, rng.fork('picture'));
    return { phase: 'start', say: `${say([...s.into.layers, ...s.back.layers].reduce((a, { W }) => a + W.size, 0), 9)} weights start as random numbers. Now the rows come in pieces.`, eq: 'objective', views: l.paint.now({ whole: true }) };
  },
  piece(s, { X, n }, c) {
    const { net, d, k, learn: l } = s, { params, way } = l, { rng } = c, few = Math.min(n, SEEN), pass = `Pass ${c.pass + 1} of ${c.passes}`, over = c.last && c.pass === c.passes - 1, weightAt = (share) => (way === 'warm' ? params.beta * Math.min(1, (c.step + share) / (params.warm * c.steps)) : params.beta);
    if (l.Z.length < n * d) l.Z = new Float64Array(n * d);
    const { Z } = l, rateAt = (share) => schedules.cosine(c.step + share, c.steps, params.rate);
    for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) Z[p] = (X[p] - s.mean[j]) / s.scale[j];
    if (n) {
      const size = Math.min(n, params.size), many = Math.max(1, Math.round(n / size)), order = rng.order(n), dust = rng.fork('noise'), some = (m) => Float64Array.from({ length: m * k }, () => dust.normal());
      l.now = measureOf(s, Z, some(few), few, params.beta);
      for (let q = 0; q < many; q++) {
        const a = Math.floor((n * q) / many), b = Math.floor((n * (q + 1)) / many);
        net.start();
        net.backward((way === 'score' ? lossWithout : lossOf)(s, net.batch(Z, d, order, a, b), net.input(some(b - a), [b - a, k]), weightAt(q / many)).loss);
        l.go(net.theta, net.grad, rateAt(q / many));
      }
      l.t += many; s.map = settle(centresOf(s, Z, few), few, k);
    }
    const phase = over ? 'done' : 'learn', values = way === 'warm' ? { ...l.now, weight: weightAt(1) } : l.now;
    if (!c.look) return { phase, values };
    const whole = !l.paint && n > 0, { loss, lost, kl } = l.now;
    if (whole) l.paint = painter(s, Z.slice(0, few * d), { ...l.words, y: null, n: few }, rng.fork('picture'));
    return { phase, values, say: !n ? 'All rows were seen.' : `${over ? `After ${l.t} steps` : pass}: before learning from them, these rows cost ${say(loss)} nats each. Their copies lost ${percent(lost)}, their clouds cost ${say(kl)}.`, eq: 'step', put: { '\\eta_t': say(rateAt(1 - 1 / Math.max(1, Math.round(n / Math.min(n || 1, params.size))))) }, ...(l.paint ? { views: l.paint.now({ whole, made: over || c.step % Math.ceil(c.steps / 12) === 0, weight: weightAt(1) }) } : {}) };
  },
  end: ({ learn: _, ...s }) => s,
  keep: (s) => ({ ...pack(s), go: s.learn.go.keep(), t: s.learn.t, now: s.learn.now }),
  back({ go, t, now, ...json }, c) { const s = unpack(json), l = Object.assign(learner(c, s), { t, now }); l.go.back(go); return { ...s, learn: l }; },
};
const pack = ({ way, sizes, act, mean: m, scale, total, map, net }) => ({ way, sizes, act, mean: Array.from(m), scale: Array.from(scale), total, map: packMap(map), theta: net.save().theta });
function unpack(json) { const s = build({ ...json, mean: Float64Array.from(json.mean), scale: Float64Array.from(json.scale), map: openMap(json.map) }); s.net.load(json); return s; }

/** The lower bound of log p(x) with four draws for each row, always the same ones, and how well the centres are copied. */
function score(s, { X, n }) {
  if (!n) return {};
  const { d, k, net } = s, Z = apply(X, n, d, s), rng = makeRng('bound'), v = varianceOf(s), fixed = (d / 2) * (LOG2PI + Math.log(v));
  let bound = 0, lost = 0, all = 0, raw = 0;
  net.inChunks(n, PART, (a, b) => {
    const x = net.rows(Z, d, a, b), cloud = cloudOf(s, x), rows = b - a;
    bound -= rows * (fixed + net.kl(cloud.centre, cloud.logs).item());
    for (let t = 0; t < 2; t++) { const e = Float64Array.from({ length: rows * k }, () => rng.normal()); for (const side of [1, -1]) bound -= ((rows * d) / (8 * v)) * net.mse(s.back(place(s, cloud, net.input(e.map((q) => side * q), [rows, k]))), x).item(); }
    const copy = s.back(cloud.centre).data;
    for (let i = 0, j = 0; i < rows * d; i++, j = j === d - 1 ? 0 : j + 1) { const e = copy[i] - x.data[i]; lost += e * e; all += x.data[i] * x.data[i]; raw += (e * s.scale[j]) ** 2; }
  });
  return { bound: bound / n, rebuild: raw / (n * d), kept: all > 0 ? 1 - lost / all : 1 };
}

export default {
  slug: 'variational-autoencoder',
  task: 'pictures',
  split: 'random',
  needs: { y: 'none', rows: [2, 200000], features: [1, 1024] },
  params: [
    { id: 'middle', label: 'Width of the middle', sign: 'k', kind: 'whole', min: 1, max: 16, step: 1, def: 2, say: 'How many numbers describe a row. With 2 the map shows everything.' },
    { id: 'beta', label: 'Weight of the price', sign: '\\beta', kind: 'number', min: 0, max: 10, step: 0.1, def: 1, say: 'At 1 the loss is a true bound. Less gives sharper copies, more gives a tidier map.' },
    { id: 'width', label: 'Units in the first hidden layer', kind: 'whole', min: 2, max: 128, step: 1, def: 48, say: 'Each further layer on the way to the middle has half as many.' },
    { id: 'depth', label: 'Hidden layers on each side', kind: 'whole', min: 0, max: 3, step: 1, def: 2, say: 'With 0 both halves are plain sums, and the best result is known exactly.' },
    { id: 'act', label: 'Activation', sign: '\\varphi', kind: 'choice', choices: [['relu', 'ReLU'], ['tanh', 'tanh'], ['gelu', 'GELU']], def: 'relu', say: 'The bend in every hidden unit.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.0001, max: 0.1, step: 0.0001, def: 0.005, log: true, say: 'About how far Adam moves each weight in one step. It falls along a cosine.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 1, max: 500, step: 1, def: 40, say: 'How many times all rows are seen.' },
    { id: 'size', label: 'Rows in a batch', sign: '|B|', kind: 'whole', min: 1, max: 512, step: 1, def: 32, say: 'How many random rows decide one step. Each gets one draw of noise.' },
    { id: 'warm', label: 'Rounds until the full price', kind: 'number', min: 0.05, max: 1, step: 0.05, def: 0.5, ways: ['warm'], say: 'The weight of the price rises evenly from 0 during this share of the steps.' },
    { id: 'scale', label: 'Scale of the columns', kind: 'choice', choices: [['auto', 'By the data'], ['each', 'Each column its own'], ['one', 'One for all']], def: 'auto', say: 'Pictures keep one scale for all points, tables get one for each column.' },
  ],
  ways: [
    { id: 'usual', label: 'With the trick', say: 'The noise is drawn apart, so the error can walk back through the draw.' },
    { id: 'warm', label: 'Price comes in slowly', say: 'First the copies get good, then the clouds have to move together.' },
    { id: 'score', label: 'Without the trick', say: 'The encoder only hears how well each draw went. It works, and it is very noisy.' },
  ],
  where: ['browser', 'server', 'gpu'],
  scoreNames: { bound: { label: 'Lower bound of log p(x), nats', better: 'up', form: 'number' } },
  cost({ n, d, params, look }) {
    const sizes = sizesOf(d, params), count = countOf(sizes), units = 2 * sizes.reduce((a, b) => a + b, 0) + 4 * sizes.at(-1), m = Math.min(n, 600), some = Math.min(n, 1000);
    const seen = look ? 110 * (2 * m * (count + 20 * units) + 30000 + 300 * count) + 20 * (600 * (count + 20 * units) + 5e6) + 3 * 3e3 * count : 0;
    return { ops: params.rounds * (n * (6.5 * count + 50 * units) + Math.ceil(n / params.size) * (14 * count + 4000) + 2 * some * (count + 20 * units)) + 20 * n * d + 8 * n * (count + 20 * units) + 4000 * count + 2e6 + seen,
      bytes: 8 * (2 * n * d + 9 * count + 7 * PART * units + 4000 * d) + 5e6 + (look ? 2.5e7 + 110 * 8 * (m + 3000) : 0) };
  },
  grads({ X, n, d, way, rng, data }) {
    const rows = Math.min(n, 20), world = scaleOf(X, n, d, 'auto', data), Z = apply(X, rows, d, world), list = [];
    for (const act of way === 'usual' ? ['tanh', 'gelu'] : ['tanh']) {
      const s = build({ way, sizes: [d, 6, 2], act, ...world }, rng), e = Float64Array.from({ length: rows * 2 }, () => rng.normal()), places = Float64Array.from({ length: rows * 2 }, () => rng.normal()), a = Float64Array.from({ length: rows }, () => rng.normal()), { net } = s;
      list.push(way === 'score'
        ? asFunction('mean of a · log q(z|x), the slope without the trick', net, () => scored(s, cloudOf(s, net.rows(Z, d, 0, rows)), net.input(places, [rows, 2]), net.input(a, [rows])))
        : asFunction(`loss with fixed noise, a net with ${act}`, net, () => lossOf(s, net.rows(Z, d, 0, rows), net.input(e, [rows, 2]), way === 'warm' ? 0.3 : 1).loss));
    }
    return list;
  },
  train,
  predict,
  space,
  make: { box: ({ map, k }) => ({ x: [...map.x], y: [...map.y], axes: k === 1 ? { x: axesFor(1).x, y: 'no second number' } : axesFor(k) }), draw },
  score,
  save: pack,
  load: unpack,
  stream: pieces,
};
