// Mean shift: every row carries a small hill, the hills add up to a density, and each row climbs it step by step. Rows that reach the same peak are a group.
// Three ways: a Gaussian window for every row, a flat window for every row, and a flat window from a few starting places for very many rows.
import { apply, spread } from '../../core/data.js';
import { columnsOf, fitTo, flowOf, rk4, say, someRows, thin } from '../../core/fit.js';
import { makeGrid, pairs } from '../_near/grid.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const STILL = 1e-3;                                      // a climber stands still when its step is shorter than this part of the width (as in scikit-learn)
const SAME = 0.1;                                        // Gaussian window: ends closer than this part of the width are one peak

/** log Γ(x) for half numbers and whole ones, by the rule Γ(x + 1) = x·Γ(x). */
const logGamma = (x) => { let s = 0; for (; x > 1; x--) s += Math.log(x - 1); return s + (x === 0.5 ? Math.log(Math.PI) / 2 : 0); };
/** The log of what makes a hill of width h in d columns hold exactly 1, for the bell and for the dome 1 − r²/h². */
const logHill = (gauss, h, d) => (gauss ? -(d / 2) * Math.log(2 * Math.PI) - d * Math.log(h) : Math.log((d + 2) / 2) - (d / 2) * Math.log(Math.PI) + logGamma(d / 2 + 1) - d * Math.log(h));

/**
 * One look around with the Gaussian window: the mean of all rows, weighted with exp(−r²/2h²), goes into `to`. Gives the log of the sum of the weights.
 */
function bell(Z, n, d, h, x, p, to, look) {
  const far = look.far ??= new Float64Array(n), two = 2 * h * h;
  let least = Infinity, sum = 0;
  for (let i = 0, q = 0; i < n; i++) { let s = 0; for (let j = 0; j < d; j++, q++) { const v = Z[q] - x[p + j]; s += v * v; } far[i] = s; if (s < least) least = s; }
  for (let j = 0; j < d; j++) to[j] = 0;
  for (let i = 0; i < n; i++) {
    const e = (far[i] - least) / two;
    if (!(e < 40)) continue;                             // less than 4·10⁻¹⁸ of the nearest one
    const w = Math.exp(-e);
    sum += w;
    for (let j = 0, q = i * d; j < d; j++) to[j] += w * Z[q + j];
  }
  for (let j = 0; j < d; j++) to[j] /= sum;
  return Math.log(sum) - least / two;
}
/** The same with the flat window: the plain mean of all rows within h. Gives how many they are, look.dome gets Σ(1 − r²/h²). */
function flat(G, d, h, x, p, to, look) {
  const at = look.at ??= pairs(), { P, start } = G, far = h * h;
  let count = 0, dome = 0;
  const sum = look.sum ??= new Float64Array(d);
  sum.fill(0);
  for (let c = G.near(x, p, at) - 1; c >= 0; c--) {
    for (let r = start[at[2 * c]] * d, end = start[at[2 * c + 1] + 1] * d; r < end; r += d) {
      let s = 0;
      for (let j = 0; j < d && s <= far; j++) { const v = P[r + j] - x[p + j]; s += v * v; }
      if (!(s <= far)) continue;
      count++; dome += 1 - s / far;
      for (let j = 0; j < d; j++) sum[j] += P[r + j];
    }
  }
  if (count) for (let j = 0; j < d; j++) to[j] = sum[j] / count;
  look.dome = dome;
  return count;
}

/** Scott's rule for a table with deviation 1 in every column: a bell of this width, or a flat window that spreads as far. */
const widthOf = (n, d, gauss, size) => size * n ** (-1 / (d + 4)) * (gauss ? 1 : Math.sqrt(d + 2));

/* ── What a trained model answers ── */
const nearest = (T, p, peaks, k, d) => { let best = Infinity, who = 0; for (let c = 0, q = 0; c < k; c++, q += d) { let s = 0; for (let j = 0; j < d && s < best; j++) { const v = T[p + j] - peaks[q + j]; s += v * v; } if (s < best) { best = s; who = c; } } return who; };
// a row of the table has its answer already: the table by a number made of the bits of each row
const books = new WeakMap(), bitsOf = (T, p, d, low) => { let v = 7; for (let j = p; j < p + d; j++) v = Math.imul(v ^ low[2 * j], 0x9e3779b1) + Math.imul(low[2 * j + 1], 0x85ebca6b) | 0; return v; };
function bookOf(state) {
  if (books.has(state)) return books.get(state);
  const { rows, d } = state;
  const low = new Int32Array(rows.buffer, rows.byteOffset, rows.length * 2), first = new Map(), next = new Int32Array(rows.length / d).fill(-1);
  for (let i = next.length - 1; i >= 0; i--) { const key = bitsOf(rows, i * d, d, low); next[i] = first.get(key) ?? -1; first.set(key, i); }
  const book = (Z, p, bits) => { for (let i = first.get(bitsOf(Z, p, d, bits)) ?? -1; i >= 0; i = next[i]) { let j = 0; while (j < d && rows[i * d + j] === Z[p + j]) j++; if (j === d) return i; } return -1; };
  books.set(state, book);
  return book;
}
function predict(state, X, n) {
  const { d, h, gauss, rounds, rows, label, peaks } = state, k = peaks.length / d, Z = apply(X, n, d, state), out = new Float64Array(n), look = {}, to = new Float64Array(d), m = label.length, bits = new Int32Array(Z.buffer, Z.byteOffset, Z.length * 2), book = gauss && m ? bookOf(state) : null;
  // a new row climbs as far as a table of this size allows. If it still moves then, the nearest row knows the rest of the way
  const steps = Math.min(rounds, Math.floor(3e6 / (m * (d + 8))));
  for (let i = 0; i < n; i++) {
    const x = Z.slice(i * d, i * d + d);
    if (book) {
      const known = book(Z, i * d, bits);
      if (known >= 0) { out[i] = label[known]; continue; }
      let still = false;
      for (let t = 0; t < steps && !still; t++) {
        bell(rows, m, d, h, x, 0, to, look);
        let s = 0;
        for (let j = 0; j < d; j++) { s += (to[j] - x[j]) ** 2; x[j] = to[j]; }
        still = Math.sqrt(s) <= STILL * h;
      }
      if (!still) { out[i] = label[nearest(x, 0, rows, m, d)]; continue; }
    }
    out[i] = nearest(x, 0, peaks, k, d);
  }
  return out;
}

/* ── The pictures ── */
function painter({ X, Z, n, d, columns, show, S, h, gauss }) {
  const rows = someRows(n, 1200), all = columnsOf(X, n, d, show), [u, v] = show, line = d === 1, x = Float64Array.from(rows, (r) => all.x[r]), y = line ? new Float64Array(rows.length) : Float64Array.from(rows, (r) => all.y[r]);
  const box = fitTo({ x, y }), axes = { x: columns[u], y: line ? 'all on one line' : columns[v] }, few = someRows(n, 1200), m = few.length, across = [box.x0, box.x1], up = [box.y0, box.y1];
  const fx = Float64Array.from(few, (r) => Z[r * d + u]), fy = line ? new Float64Array(m) : Float64Array.from(few, (r) => Z[r * d + v]);
  const spot = (T, i) => [T[i * d + u] * S.scale[u] + S.mean[u], line ? 0 : T[i * d + v] * S.scale[v] + S.mean[v]];
  // the density of the two shown columns alone, and where the window there has its mean. A bell stays a bell, the dome 1 − r² becomes (1 − r²)^(d/2)
  const over = (a, b) => {
    let sum = 0, dens = 0, mx = 0, my = 0;
    for (let i = 0; i < m; i++) {
      const dx = fx[i] - a, dy = fy[i] - b, s = (dx * dx + dy * dy) / (h * h);
      if (gauss) { const w = Math.exp(-s / 2); dens += w; sum += w; mx += w * dx; my += w * dy; }
      else if (s < 1) { const w = d > 2 ? (1 - s) ** (d / 2 - 1) : 1; dens += w * (1 - s); sum += w; mx += w * dx; my += w * dy; }
    }
    return [dens / m, sum > 0 ? mx / sum : 0, sum > 0 ? my / sum : 0];
  };
  const inX = (a) => (a - S.mean[u]) / S.scale[u], inY = (b) => (line ? 0 : (b - S.mean[v]) / S.scale[v]);
  return {
    rows, spot, count: rows.length, title: d > 2 ? `Two of ${d} columns` : 'The density',
    home: () => ({ x, y }),
    first(c) {
      const w = 64, hi = line ? 8 : 48, z = new Float32Array(w * hi);
      for (let r = 0, i = 0; r < hi; r++) for (let q = 0; q < w; q++, i++) z[i] = over(inX(box.x0 + ((q + 0.5) / w) * (box.x1 - box.x0)), inY(box.y0 + ((r + 0.5) / hi) * (box.y1 - box.y0)))[0];
      return { title: this.title, points: { x, y, ...(c ? { c } : {}) }, axes, field: { w, h: hi, ...box, v: z } };
    },
    ring: (T, i) => { const [a, b] = spot(T, i); return [{ x: a, y: b, rx: h * S.scale[u], ry: line ? 0.08 * (box.y1 - box.y0) : h * S.scale[v], angle: 0, tone: 'main' }]; },
    climbers(T, list) { const px = new Float64Array(list.length), py = new Float64Array(list.length); list.forEach((i, j) => { [px[j], py[j]] = spot(T, i); }); return { x: px, y: py }; },
    peaks: (T, k) => Array.from({ length: Math.min(k, 40) }, (_, c) => { const [a, b] = spot(T, c); return { x: a, y: b, label: `Peak ${c + 1}`, tone: TONES[c % 8] }; }),
    area(state) { const w = 40, hi = line ? 1 : 30, T = new Float64Array(w * hi * 2); let i = 0; for (let r = 0; r < hi; r++) for (let q = 0; q < w; q++, i += 2) { T[i] = box.x0 + ((q + 0.5) / w) * (box.x1 - box.x0); T[i + 1] = box.y0 + ((r + 0.5) / hi) * (box.y1 - box.y0); } const P = line ? T.filter((_, j) => !(j & 1)) : T; return { w, h: hi, ...box, c: Uint8Array.from(predict(state, P, w * hi), (g) => g % 32) }; },
    bars: (size, left) => ({ title: size.length > 24 ? `Rows of the first 24 of ${size.length} peaks` : 'Rows of each peak', items: [...Array.from(size, (s, c) => ({ label: `Peak ${c + 1}`, value: s, tone: TONES[c % 8] })).slice(0, 24), ...(left ? [{ label: 'Still climbing', value: left, tone: 'quiet' }] : [])] }),
    /** dx/dt = m(x) − x over the two shown columns, which is h² times the slope of the log density for the bell. */
    flow: () => ({ title: 'The way uphill', x: across, y: up, axes, arrows: flowOf((a, b) => { const [, p, q] = over(inX(a), inY(b)); return [p * S.scale[u], line ? 0 : q * S.scale[v]]; }, { x: across, y: up }, 19, 14) }),
  };
}
// the same climb with steps that go to zero: dx/dt = m(x) − x by Runge-Kutta
function smoothWay(around, T, i, d, rounds) {
  const to = new Float64Array(d);
  return rk4((x, t, out) => { around(x, 0, to); for (let j = 0; j < d; j++) out[j] = to[j] - x[j]; }, T.slice(i * d, i * d + d), rounds, Math.min(160, rounds * 3));
}

/* ── The training ── */
function* train({ X, n, d, columns, params, way, show, look }) {
  const { rounds, pick, size } = params, gauss = way === 'gauss', bins = way === 'bins', s = spread(X, n, d), S = { mean: s.mean, scale: params.scale ? s.scale : new Float64Array(d).fill(1) }, Z = apply(X, n, d, S);
  let wide = 0, units = 0;
  for (let j = 0; j < d; j++) { wide += Math.log(s.scale[j] / S.scale[j]) / d; units += Math.log(S.scale[j]); }
  const h = pick ? widthOf(n, d, gauss, size) * Math.exp(wide) : params.h, G = gauss ? null : makeGrid(Z, n, d, h), of = rounds + 4, scene = {}, to = new Float64Array(d);
  const around = (x, p, out) => (gauss ? bell(Z, n, d, h, x, p, out, scene) : flat(G, d, h, x, p, out, scene));
  const hill = logHill(gauss, h, d) - Math.log(n) - units, heightOf = (told) => hill + (gauss ? told : Math.log(Math.max(1e-300, scene.dome)));
  const paint = look ? painter({ X, Z, n, d, columns, show, S, h, gauss }) : null;

  /* who climbs */
  let T, m, text = null;
  if (bins) {
    const seen = new Map();
    for (let i = 0; i < n; i++) { let key = ''; for (let j = 0; j < d; j++) key += `${Math.round(Z[i * d + j] / h)},`; if (!seen.has(key)) seen.set(key, i); }
    m = seen.size;
    if (m < n) { T = new Float64Array(m * d); let c = 0; for (const i of seen.values()) { for (let j = 0; j < d; j++) T[c * d + j] = Math.round(Z[i * d + j] / h) * h; c++; } } else { T = Float64Array.from(Z); m = n; }
    text = m === 1 ? `All ${n} rows lie in one ${d > 2 ? 'box' : d > 1 ? 'square' : 'strip'} of side ${say(h)}. One climber starts in its middle.` : m < n ? `The ${n} rows lie in ${m} ${d > 2 ? 'boxes' : d > 1 ? 'squares' : 'strips'} of side ${say(h)}. One climber starts in the middle of each.` : `Hardly two rows lie in the same box of side ${say(h)}, so every row climbs.`;
  } else { T = Float64Array.from(Z); m = n; }
  const count = new Float64Array(m), tall = new Float64Array(m).fill(-Infinity), all = { T, m, d, h, gauss, tall, count };
  const pack = ({ peaks, who }) => ({ d, h, gauss, rounds, rows: gauss ? Float64Array.from(Z) : new Float64Array(0), label: Int32Array.from(gauss ? who : []), peaks, mean: S.mean, scale: S.scale });
  // somebody ends the run early: the peaks of at most 300 climbers, and everybody goes to the nearest of them
  const rough = () => {
    const some = someRows(m, 300), few = new Float64Array(some.length * d);
    some.forEach((i, c) => few.set(T.subarray(i * d, i * d + d), c * d));
    const { peaks } = finish(gather({ ...all, T: few, m: some.length, tall: tall.filter((_, i) => some.includes(i)), count: count.filter((_, i) => some.includes(i)) })), k = peaks.length / d;
    return pack({ peaks, who: gauss ? Int32Array.from({ length: n }, (_, i) => nearest(T, i * d, peaks, k, d)) : null });
  };

  // three climbers are followed: each starts where it is emptier than at nine of ten others, so the way is long enough to see
  const farOut = (some) => { const high = new Map(some.map((i) => [i, heightOf(around(T, i * d, to))])); return [...some].sort((a, b) => high.get(a) - high.get(b) || a - b)[Math.floor(some.length / 10)]; };
  const drawn = look ? Array.from(someRows(m, 1200)) : null, told = look ? [0, 1, 2].map((q) => farOut(drawn.slice(Math.floor((q * drawn.length) / 3), Math.max(1, Math.floor(((q + 1) * drawn.length) / 3))))) : null, ways = look ? told.map((i) => [paint.spot(T, i)]) : null;
  const open = { phase: 'density', step: 0, of, values: { left: 1 } };
  let smooth = null, step = 0, over = false;
  if (look) {
    let sum = 0;
    for (const i of paint.rows) sum += heightOf(around(Z, i * d, to));
    const mean = sum / paint.rows.length, cheap = n * d * 160 * 4 * 3 < 2e8, seed = told[0];
    smooth = cheap ? told.map((i) => smoothWay((x, p, out) => { around(x, p, out); }, T, i, d, Math.min(rounds, 40)).map((x) => paint.spot(x, 0))) : null;
    Object.assign(open, {
      values: { loss: -mean, left: 1 }, eq: 'density', put: { h: say(h), n },
      say: `Each of the ${n} rows carries a ${gauss ? 'bell' : 'dome'} of width ${say(h)}. Together they are the density. Its mean log at the rows is ${say(mean)}.`,
      views: { plane: { ...paint.first(), rings: paint.ring(Z, bins ? 0 : seed) }, flow: { ...paint.flow(), paths: pathsOf(ways, smooth), at: ways[0][0] }, bars: paint.bars([], n) },
    });
  }
  if (yield open) return rough();
  if (bins) {
    step++;
    const frame = { phase: 'seed', step, of, values: { ...open.values } };
    if (look) Object.assign(frame, { eq: 'seeds', put: { h: say(h), n }, say: text, views: { plane: { points: paint.climbers(T, drawn), rings: paint.ring(T, told[0]) } } });
    if (yield frame) return rough();
  }

  /* the climb: in each round everybody who still moves goes to the mean of the window around it */
  const active = Int32Array.from({ length: m }, (_, i) => i), keep = look ? thin(rounds, 70) : () => true, limit = Math.max(1, Math.floor(3e7 / (gauss ? n * (d + 3) : Math.min(n, 200 + n / 4) * (d + 2)))), stop = STILL * h;
  let left = m, loss = open.values.loss, lead = 0; // lead: which of the followed climbers the sentences are about
  for (let round = 1; round <= rounds + 1 && left && !over; round++) {
    let moved = 0, sum = 0, rest = 0, done = 0;
    const was = look ? { left, spots: told.map((i) => paint.spot(T, i)) } : null;
    for (let a = 0; a < left; a++) {
      if (over) { active[rest++] = active[a]; continue; }
      const i = active[a], p = i * d, seen = around(T, p, to);
      let way2 = 0;
      if (gauss || seen) { for (let j = 0; j < d; j++) { const v = to[j] - T[p + j]; way2 += v * v; } for (let j = 0; j < d; j++) T[p + j] = to[j]; }
      tall[i] = heightOf(seen); count[i] = seen; done++;
      const far = Math.sqrt(way2);
      moved += far; sum += tall[i];
      if (far > stop && (gauss || seen)) active[rest++] = i;
      if (!look && (a + 1) % limit === 0 && a + 1 < left) over = yield { phase: 'climb', step, of, values: { ...(loss === undefined ? {} : { loss }), moved: moved / (done || 1), left: left / m } };
    }
    // the climbers that stand still keep their height
    if (!over) { let all = 0; for (let i = 0; i < m; i++) all += tall[i]; loss = -all / m; }
    left = rest;
    if (round <= rounds) step++;
    if (!look) { if (!over) over = yield { phase: 'climb', step, of, values: { loss, moved: moved / (done || 1), left: left / m } }; continue; }
    told.forEach((i, q) => { const last = ways[q].at(-1), now = paint.spot(T, i); if (last[0] !== now[0] || last[1] !== now[1]) ways[q].push(now); });
    if (!keep(round) && left) continue;
    // one that stands still is no longer worth a sentence: the next is the one that went farthest in this round
    const gone = told.map((t, q) => { const [a, b] = paint.spot(T, t), c = was.spots[q]; return Math.hypot(a - c[0], b - c[1]); });
    if (!(gone[lead] > stop)) lead = gone.indexOf(Math.max(...gone));
    const i = told[lead], [a, b] = paint.spot(T, i), c = was.spots[lead], name = (p) => p.slice(0, Math.min(d, 2)).map((v) => say(v)).join(', '), odd = round % 2 || name(c) === name([a, b]);
    over = yield {
      phase: 'climb', step, of, eq: gauss ? 'shift' : 'flat', put: gauss ? { h: say(h) } : { h: say(h), 'N(x)': count[i] }, values: { loss, moved: moved / was.left, left: left / m },
      say: odd ? `Round ${round}: ${was.left === 1 ? `1 climber takes a step of ${say(moved, 2)}` : `${was.left} climbers take a step, ${say(moved / was.left, 2)} on average`}. ${left ? `${left} ${left === 1 ? 'is' : 'are'} still moving` : 'Now all of them stand still'}.`
        : `${bins ? 'Climber' : 'Row'} ${i + 1} goes from ${name(c)} to ${name([a, b])}${gauss ? ', the weighted mean around it' : `, the mean of ${count[i]} rows within ${say(h)}`}.`,
      views: { plane: { points: paint.climbers(T, drawn), rings: paint.ring(T, i), lines: ways.map((p) => ({ points: p.slice(), tone: 'main' })) }, flow: { paths: pathsOf(ways, smooth), at: ways[lead].at(-1) } },
    };
  }

  /* who stands together */
  if (over && m > 300) return rough();
  const walk = gather(all);
  let now = walk.next();
  while (!now.done) { if (!look && (yield { phase: 'join', step, of, values: { loss: loss ?? 0, moved: 0, left: left / m } })) return rough(); now = walk.next(); }
  const { peaks, who } = now.value, k = peaks.length / d, state = pack(now.value);
  step = Math.min(of - 1, step + 1);
  if (look) {
    const tone = Int16Array.from(drawn, (i) => who[i]);
    over = (yield {
      phase: 'join', step, of, eq: 'peak', values: { loss, moved: 0, left: left / m },
      say: gauss ? `${m} climbers stand at ${k} ${k === 1 ? 'place' : 'places'}. ${left ? `${left} of them ${left === 1 ? 'was' : 'were'} still moving when the rounds ended, so not every place is a peak yet` : k === 1 ? 'There is one peak' : 'Each place counts as a peak of the density'}.` : `The highest end is kept and all others within ${say(h)} of it go, then the next. ${k} ${k === 1 ? 'peak is' : 'peaks are'} left.`,
      views: { plane: { points: { c: tone }, marks: paint.peaks(peaks, k), rings: null, lines: ways.map((p) => ({ points: p.slice(), tone: 'quiet' })) } },
    }) || over;
  }
  const label = gauss ? who : look ? predict(state, X, n) : null, last = { phase: 'done', step: step + 1, of, values: { loss: loss ?? 0, moved: 0, left: left / m } };
  if (look) {
    const sizes = new Array(k).fill(0), area = (gauss ? 1200 * n * 60 * (d + 8) < 2e9 : true) && d <= 2;
    for (const g of label) sizes[g]++;
    const alone = sizes.filter((v) => v === 1).length;
    Object.assign(last, {
      eq: 'peak',
      say: `The rows go back to their places, each with the peak it ${gauss ? 'reached' : 'is nearest to'}. ${k === 1 ? 'All are one group: a smaller width may part them' : alone === k ? `${k} groups of one row each: a greater width may bring them together` : `${k} groups, the greatest has ${Math.max(...sizes)} rows${alone ? `, ${alone} ${alone === 1 ? 'row is' : 'rows are'} alone` : ''}`}.`,
      views: { plane: { points: { ...paint.home(), c: Int16Array.from(paint.rows, (r) => label[r]) }, lines: null, marks: paint.peaks(peaks, k), ...(area ? { field: paint.area(state), title: 'The land of each peak' } : {}) }, bars: paint.bars(sizes, 0) },
    });
  }
  yield last;
  return state;
}
const pathsOf = (ways, smooth) => [...(smooth ?? []).map((p, q) => ({ points: p, tone: 'quiet', dash: true, ...(q ? {} : { label: 'the smooth flow' }) })), ...ways.map((p, q) => ({ points: p.slice(), tone: 'main', ...(q ? {} : { label: 'the steps' }) }))];

/** The peaks, the highest first, and the peak of each climber. Gaussian: ends at the same place. Flat: as scikit-learn does it, an end within h of a better one goes. */
function* gather({ T, m, d, h, gauss, tall, count }) {
  const reach = (gauss ? SAME * h : h) ** 2, peaks = [], who = new Int32Array(m), score = gauss ? tall : count;
  // equal heights: the one with the greater first number goes first
  const order = Array.from({ length: m }, (_, i) => i).sort((a, b) => { if (score[a] !== score[b]) return score[b] - score[a]; for (let j = 0; j < d; j++) if (T[a * d + j] !== T[b * d + j]) return T[b * d + j] - T[a * d + j]; return a - b; });
  let tests = 0;
  for (const i of order) {
    if (!gauss && !count[i] && peaks.length) continue;
    if ((tests += peaks.length) > 2e7) { tests = 0; yield; }
    let home = -1;
    for (let c = 0; c < peaks.length && home < 0; c++) { let s = 0; for (let j = 0; j < d && s <= reach; j++) { const v = T[i * d + j] - T[peaks[c] * d + j]; s += v * v; } if (s <= reach) home = c; }
    if (home < 0) { home = peaks.length; peaks.push(i); }
    who[i] = home;
  }
  const P = new Float64Array(peaks.length * d);
  peaks.forEach((i, c) => P.set(T.subarray(i * d, i * d + d), c * d));
  return { peaks: P, who };
}
const finish = (walk) => { let now = walk.next(); while (!now.done) now = walk.next(); return now.value; };

export default {
  slug: 'mean-shift',
  task: 'clustering',
  needs: { y: 'none', rows: [2, 100000], features: [1, 500] },
  params: [
    { id: 'pick', label: 'Take the width from the data', kind: 'switch', def: true, say: 'Scott\'s rule: the more rows, the narrower the window.' },
    { id: 'size', label: 'Part of that width', kind: 'number', min: 0.2, max: 2, step: 0.05, def: 0.8, say: 'Smaller than 1 finds more peaks, greater than 1 fewer. It counts when the width comes from the data.' },
    { id: 'h', label: 'Width of the window', sign: 'h', kind: 'number', min: 0.02, max: 20, step: 0.01, def: 0.3, log: true, say: 'The width of a bell, or the radius of the flat window. It counts when the switch above is off.' },
    { id: 'rounds', label: 'Most rounds', sign: 'T', kind: 'whole', min: 5, max: 1000, step: 5, def: 300, say: 'The climb ends here even if somebody still moves.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets deviation 1 first, so that one width fits all of them.' },
  ],
  ways: [
    { id: 'gauss', label: 'Gaussian window', say: 'Near rows pull more than far ones. Every row climbs on its own.' },
    { id: 'flat', label: 'Flat window', say: 'All rows within the radius pull the same, those outside not at all.' },
    { id: 'bins', label: 'Flat, few starts', say: 'One climber for each filled square, and the rows go to the nearest peak.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    // measured: with two to four columns a climber took 21 to 204 rounds as a mean over all, on noise the most, with 6 about 45, with 8 to 30 columns 1 to 15
    const steps = Math.min(params.rounds, way === 'gauss' ? Math.max(16, 130 * Math.min(1, 4 / d) ** 2.4) : d <= 3 ? 10 : 7), one = way === 'gauss' ? n * (6 + 1.6 * d) : Math.min(n, 300 + n * 0.7) * (4 + 1.4 * d), from = way === 'bins' ? Math.min(n, 30 ** Math.min(d, 4)) : n;      // from three columns on nearly every row can have a box of its own
    return { ops: from * steps * one + 60 * n * d + n * 300 + (look ? 3e8 + 1200 * n * 60 * (d + 8) * (d <= 2 ? 1 : 0) : 0) + 1e5, bytes: 8 * n * d * 4 + 80 * n + (way === 'bins' ? 200 * n : 0) + 2e6 + (look ? 1.2e7 : 0) };
  },
  grads: ({ X, n, d, params, way, rng }) => {
    const gauss = way === 'gauss', h = gauss ? 0.9 : 2.5 * Math.sqrt(d), G = makeGrid(X, n, d, h), to = new Float64Array(d), look = {}, start = Float64Array.from({ length: d }, (_, j) => X[j] + 0.1 * rng.normal());
    return [{
      name: gauss ? 'minus the log density of the bells' : 'minus the log density of the domes', start,
      f(x, grad) {
        const told = gauss ? bell(X, n, d, h, x, 0, to, look) : flat(G, d, h, x, 0, to, look);
        // bells: ∇log f = (m − x)/h². Domes: ∇f = (d + 2)/h² · f_flat · (m − x), here with the sums themselves
        for (let j = 0; j < d; j++) grad[j] = -(to[j] - x[j]) * (gauss ? 1 / (h * h) : (2 * told) / (h * h) / look.dome);
        return -(logHill(gauss, h, d) - Math.log(n) + (gauss ? told : Math.log(look.dome)));
      },
    }];
  },
  train,
  predict,
  space: ({ mean, scale, d }, X, n) => apply(X, n, d, { mean, scale }),
  save: ({ d, h, gauss, rounds, rows, label, peaks, mean, scale }) => ({ d, h, gauss, rounds, rows: Array.from(rows), label: Array.from(label), peaks: Array.from(peaks), mean: Array.from(mean), scale: Array.from(scale), centres: Array.from({ length: peaks.length / d }, (_, c) => Array.from({ length: d }, (_, j) => peaks[c * d + j] * scale[j] + mean[j])) }),
  load: ({ d, h, gauss, rounds, rows, label, peaks, mean, scale }) => ({ d, h, gauss, rounds, rows: Float64Array.from(rows), label: Int32Array.from(label), peaks: Float64Array.from(peaks), mean: Float64Array.from(mean), scale: Float64Array.from(scale) }),
};
