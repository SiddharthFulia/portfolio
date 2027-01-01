// DBSCAN: a point with enough others close by is a core point, core points close to each other are one group, and what is close to no core point is noise.
// Two ways to the same answer: with the points sorted into squares, and by comparing every point with every other.
import { apply, spread } from '../../core/data.js';
import { columnsOf, fitTo, say, someRows } from '../../core/fit.js';
import { makeGrid, pairs } from '../_near/grid.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

/** Is place q of P within √far of place p of T? */
const close = (T, p, P, q, d, far) => { let s = 0; for (let j = 0; j < d; j++) { const v = T[p + j] - P[q + j]; s += v * v; if (s > far) return false; } return true; };

/** The distance from each of these rows to the row that is number `least` in its neighbourhood, itself counted. Compares with all rows. */
function reachOf(Z, n, d, rows, least) {
  const out = new Float64Array(rows.length), m = Math.min(least, n), best = new Float64Array(m);
  for (let r = 0; r < rows.length; r++) {
    const p = rows[r] * d;
    best.fill(Infinity);
    for (let i = 0, q = 0; i < n; i++, q += d) {
      let s = 0;
      for (let j = 0; j < d && s < best[m - 1]; j++) { const v = Z[p + j] - Z[q + j]; s += v * v; }
      if (!(s < best[m - 1])) continue;
      let a = m - 1;
      for (; a > 0 && best[a - 1] > s; a--) best[a] = best[a - 1];
      best[a] = s;
    }
    out[r] = Math.sqrt(best[m - 1]);
  }
  return out.sort();
}
/** Where a rising curve bends: the place that lies farthest below the straight line between its ends. */
function bendOf(curve) {
  const m = curve.length, low = curve[0], high = curve[m - 1];
  let best = m - 1, most = 0;
  if (!(high > low)) return best;
  for (let i = 0; i < m; i++) { const v = i / (m - 1) - (curve[i] - low) / (high - low); if (v > most) { most = v; best = i; } }
  return best;
}

/* ── What a trained model answers: the first group that has a core point within reach, −1 for none ── */
const kept = new WeakMap();                              // the cells of the core points, made when they are first needed
function predict(state, X, n) {
  const { d, eps, cores, label } = state, m = label.length, out = new Float64Array(n).fill(-1);
  if (!m) return out;
  if (!kept.has(state)) kept.set(state, makeGrid(cores, m, d, eps));
  const G = kept.get(state), Z = apply(X, n, d, state), at = pairs(), far = eps * eps;
  for (let i = 0; i < n; i++) {
    let best = Infinity;
    for (let c = G.near(Z, i * d, at) - 1; c >= 0; c--) for (let r = G.start[at[2 * c]], end = G.start[at[2 * c + 1] + 1]; r < end; r++) { const g = label[G.order[r]]; if (g < best && close(Z, i * d, G.P, r * d, d, far)) best = g; }
    if (best < Infinity) out[i] = best;
  }
  return out;
}

/* ── The pictures ── */
function painter({ X, n, d, columns, show, S }) {
  const rows = someRows(n, 1200), all = columnsOf(X, n, d, show), [u, v] = show, flat = d === 1, w = 72, h = 54;
  const x = Float64Array.from(rows, (r) => all.x[r]), y = flat ? new Float64Array(rows.length) : Float64Array.from(rows, (r) => all.y[r]), box = fitTo({ x, y });
  const axes = { x: columns[u], y: flat ? 'all on one line' : columns[v] }, place = new Int32Array(n).fill(-1), ground = new Uint8Array(w * h).fill(255);
  rows.forEach((r, i) => { place[r] = i; });
  const spot = (r) => [X[r * d + u], flat ? 0 : X[r * d + v]], thick = 0.08 * (box.y1 - box.y0);
  return {
    rows,
    first: () => ({ none: 'no group yet', title: d > 2 ? `Two of ${d} columns` : 'Points and groups', points: { x, y, c: new Int16Array(rows.length).fill(-1) }, axes, ...(d <= 2 ? { field: { w, h, ...box, c: ground.slice() } } : {}) }),
    colours: (label) => Int16Array.from(rows, (r) => label[r]),
    /** The more neighbours, the larger the point. Those not counted yet are smallest. */
    sizes: (near) => Float32Array.from(rows, (r) => near[r]),
    ring: (r, eps) => { const [a, b] = spot(r); return [{ x: a, y: b, rx: eps * S.scale[u], ry: flat ? thick : eps * S.scale[v], angle: 0, tone: 'main' }]; },
    mark: (r) => { const [a, b] = spot(r); return [{ x: a, y: b, label: `point ${r + 1}`, tone: 'main' }]; },
    lit: (list) => list.map((r) => place[r]).filter((i) => i >= 0),
    links: (r, list, g) => list.slice(0, 200).map((q) => [...spot(r), ...spot(q), TONES[g % 8]]),
    /** The disc around a core point goes to its group, unless another group was there first. */
    claim(r, eps, g) {
      if (d > 2) return;
      const [a, b] = spot(r), rx = eps * S.scale[u], ry = flat ? thick : eps * S.scale[v], sx = (box.x1 - box.x0) / w, sy = (box.y1 - box.y0) / h;
      for (let q = Math.max(0, Math.floor((b - ry - box.y0) / sy)); q < Math.min(h, (b + ry - box.y0) / sy); q++) {
        for (let t = Math.max(0, Math.floor((a - rx - box.x0) / sx)); t < Math.min(w, (a + rx - box.x0) / sx); t++) {
          const dx = (box.x0 + (t + 0.5) * sx - a) / rx, dy = (box.y0 + (q + 0.5) * sy - b) / ry;
          if (ground[q * w + t] === 255 && dx * dx + dy * dy <= 1) ground[q * w + t] = g % 32;
        }
      }
    },
    field: () => (d <= 2 ? { field: { w, h, ...box, c: ground.slice() } } : {}),
    /** The sides of the squares in the two shown columns, as far as they are drawn. */
    net({ cols, side, low }) {
      const lines = [];
      for (const [j, from, to, across] of [[u, box.x0, box.x1, false], [v, box.y0, box.y1, true]]) {
        const a = cols.indexOf(j);
        if (a < 0 || (across && flat)) continue;
        const step = side[a] * S.scale[j], begin = low[a] * S.scale[j] + S.mean[j];
        if ((to - from) / step > 120) continue;
        for (let t = Math.ceil((from - begin) / step) * step + begin; t <= to; t += step) lines.push(across ? [box.x0, t, box.x1, t, 'quiet'] : [t, box.y0, t, box.y1, 'quiet']);
      }
      return lines;
    },
    bars(size, noise) {
      const list = Array.from(size, (v, g) => ({ label: `Group ${g + 1}`, value: v, tone: TONES[g % 8] })).slice(0, 24);
      return { title: size.length > 24 ? `Rows of the first 24 of ${size.length} groups` : 'Rows of each group', items: [...list, { label: 'No group', value: noise, tone: 'quiet' }] };
    },
  };
}
const points = (k) => `${k} ${k === 1 ? 'point' : 'points'}`;

/* ── The search ── */
function* train({ X, n, d, columns, params, way, show, look }) {
  const { least, pick } = params, s = spread(X, n, d), S = { mean: s.mean, scale: params.scale ? s.scale : new Float64Array(d).fill(1) }, Z = apply(X, n, d, S);
  const brute = way === 'brute', paint = look ? painter({ X, n, d, columns, show, S }) : null, work = n * d > 20000, of = (brute ? 3 : 4) + 2 * n;
  let eps = params.eps, step = 0, over = false;
  const label = new Int32Array(n).fill(-1), core = new Uint8Array(n), size = [], values = (left) => ({ groups: size.length, left: left / n });
  const pack = () => {
    const list = [];
    for (let i = 0; i < n; i++) if (core[i] && label[i] >= 0) list.push(i);
    const cores = new Float64Array(list.length * d);
    list.forEach((r, i) => cores.set(Z.subarray(r * d, r * d + d), i * d));
    return { d, eps, least, cores, label: Int32Array.from(list, (r) => label[r]), mean: S.mean, scale: S.scale };
  };

  /* how far is it to the neighbour that makes a core point? */
  let curve = null, bend = 0;
  if (look || pick) {
    const m = Math.min(n, Math.max(50, Math.min(1500, Math.floor(6e7 / (n * d))))), rows = someRows(n, m);
    curve = reachOf(Z, n, d, rows, least);
    bend = curve[bendOf(curve)];
    if (pick && bend > 0) eps = bend;
  }
  const chart = () => {
    const m = curve.length, keep = someRows(m, 300), under = curve.filter((v) => v <= eps).length / m;
    return {
      title: 'Curve of distances', axes: { x: 'share of the points, %', y: `distance that holds ${Math.min(least, n)} points` }, x: Array.from(keep, (i) => (m > 1 ? (100 * i) / (m - 1) : 0)),
      lines: [{ label: 'distance', y: Array.from(keep, (i) => curve[i]), tone: 'a' }, { label: 'eps', y: Array.from(keep, () => eps), tone: 'main', dash: true }], at: 100 * under,
    };
  };
  const open = { phase: 'curve', step, of, values: values(n) };
  if (look) {
    const under = curve.filter((v) => v <= eps).length / curve.length;
    Object.assign(open, {
      eq: 'reach', put: { m: least, '\\varepsilon': say(eps) }, views: { plane: paint.first(), 'series:reach': chart(), bars: paint.bars(size, n) },
      say: n < least ? `There are only ${points(n)}, and a crowd needs ${least}. So nobody can be a core point here.`
        : pick && bend > 0 ? `The sorted distances bend at ${say(bend)}. That becomes eps, and ${Math.round(under * 100)} % of the points have ${points(least)} that near.`
        : `${Math.round(under * 100)} % of the points have ${points(least)} within eps = ${say(eps)}, themselves counted. The curve bends at ${say(bend)}.`,
    });
  }
  if (yield open) return pack();

  /* the squares */
  const G = makeGrid(Z, n, d, eps, brute ? 0 : 3), { P, order, start, cellOf } = G, at = pairs(), far = eps * eps;
  if (!brute) {
    step++;
    const frame = { phase: 'sort', step, of, values: values(n) };
    if (look) {
      const wide = Math.max(...Array.from({ length: G.cells }, (_, c) => start[c + 1] - start[c]));
      Object.assign(frame, {
        eq: 'cell', put: { '\\varepsilon': say(eps) }, views: { plane: { links: paint.net(G) } },
        say: G.cols.length ? `${G.cells} ${G.cols.length > 2 ? 'boxes' : G.cols.length > 1 ? 'squares' : 'strips'} of side ${say(eps)} hold all ${n} points, at most ${wide} each. Neighbours are in the same one or one that touches it.` : `All ${n} points fit into one square of side ${say(eps)}.`,
      });
    }
    if (yield frame) return pack();
  }

  /* count the neighbours of every point, itself included */
  const exact = look && n <= 5000, many = new Int32Array(look ? n : 0), pace = Math.max(1, Math.ceil(n / 22)), near = [];
  let found = 0, tests = 0;
  for (let r = 0; r < n && !over; r++) {
    const told = look && (r % pace === (pace >> 1) || r === n - 1), home = cellOf[r];
    let count = 0;
    if (told) near.length = 0;
    const walk = (from, to) => {
      for (let q = from; q < to; q++) { tests++; if (!close(P, r * d, P, q * d, d, far)) continue; count++; if (told) near.push(order[q]); else if (count >= least && !exact) return true; }
      return false;
    };
    // the own cell first: there enough neighbours are found soonest
    if (!walk(start[home], start[home + 1])) for (let c = 0, many = G.near(P, r * d, at); c < many; c++) { const a = at[2 * c], b = at[2 * c + 1]; if (a <= home && home <= b ? walk(start[a], start[home]) || walk(start[home + 1], start[b + 1]) : walk(start[a], start[b + 1])) break; }
    if (count >= least) { core[order[r]] = 1; found++; }
    if (look) many[order[r]] = count;
    step++;
    if (told) {
      const i = order[r];
      over = yield {
        phase: 'count', step, of, eq: 'core', put: { i: i + 1, '|N_\\varepsilon(x_i)|': count, m: least }, values: values(n),
        say: `Point ${i + 1} has ${points(count)} within ${say(eps)}, itself counted. ${count >= least ? 'It is a core point' : `That is less than ${least}, no core point`}. So far ${found} of ${r + 1} are.`,
        views: { plane: { rings: paint.ring(i, eps), marks: paint.mark(i), lit: paint.lit(near), points: { size: paint.sizes(many) }, links: null } },
      };
    } else if (!look && tests > 2e7 / Math.min(4, d)) { tests = 0; over = yield { phase: 'count', step, of, values: values(n) }; }
  }

  /* groups grow from core point to core point. A point that has a group leaves its cell, so nobody looks at it again */
  const rest = Int32Array.from(order, (_, r) => r), spot = Int32Array.from(rest), alive = Int32Array.from({ length: G.cells }, (_, c) => start[c + 1] - start[c]), rank = new Int32Array(n), line = new Int32Array(n);
  for (let r = 0; r < n; r++) rank[order[r]] = r;
  const leave = (r) => { const c = cellOf[r], last = start[c] + --alive[c], a = spot[r], other = rest[last]; rest[a] = other; spot[other] = a; rest[last] = r; spot[r] = last; };
  const every = Math.max(1, Math.floor(n / 70));
  let left = n, fresh = [], since = 0;
  tests = 0;
  for (let first = 0; first < n && !over; first++) {
    if (!core[first] || label[first] >= 0) continue;
    const g = size.length;
    let head = 0, tail = 0, latest = null;
    size.push(1); label[first] = g; left--; leave(rank[first]); line[tail++] = rank[first]; step++;
    if (look) {
      paint.claim(first, eps, g); fresh = [first]; since = 0;
      if (g < 60) over = yield {
        phase: 'grow', step, of, eq: 'chain', put: { '\\varepsilon': say(eps) }, values: values(left), say: `Point ${first + 1} is a core point without a group. Group ${g + 1} begins here.`,
        views: { plane: { rings: paint.ring(first, eps), marks: paint.mark(first), lit: paint.lit(fresh), links: null, points: { c: paint.colours(label) }, ...paint.field() }, bars: paint.bars(size, left) },
      };
      fresh = [];
    }
    while (head < tail && !over) {
      const r = line[head++], joined = look ? [] : null;
      for (let c = G.near(P, r * d, at) - 1; c >= 0; c--) {
        for (let cell = at[2 * c]; cell <= at[2 * c + 1]; cell++) {
          for (let a = start[cell] + alive[cell] - 1; a >= start[cell]; a--) {
            const q = rest[a];
            tests++;
            if (!close(P, r * d, P, q * d, d, far)) continue;
            leave(q); label[order[q]] = g; size[g]++; left--; step++;
            if (core[order[q]]) line[tail++] = q;
            joined?.push(order[q]);
          }
        }
      }
      if (look) {
        paint.claim(order[r], eps, g);
        if (joined.length) { latest = { r: order[r], joined }; since += joined.length; fresh.push(...joined); }
        if (latest && (since >= every || head === tail) && size.length <= 60) {
          const i = latest.r;
          over = yield {
            phase: 'grow', step, of, eq: 'chain', put: { '\\varepsilon': say(eps) }, values: values(left),
            say: `Group ${g + 1} reaches ${latest.joined.length} more from core point ${i + 1}. It has ${points(size[g])} now, and ${left} ${left === 1 ? 'is' : 'are'} left.`,
            views: { plane: { rings: paint.ring(i, eps), marks: paint.mark(i), lit: paint.lit(fresh), links: paint.links(i, latest.joined, g), points: { c: paint.colours(label) }, ...paint.field() }, bars: paint.bars(size, left) },
          };
          fresh = []; since = 0; latest = null;
        }
      } else if (tests > 2e7 / Math.min(4, d)) { tests = 0; over = yield { phase: 'grow', step, of, values: values(left) }; }
    }
  }
  const last = { phase: 'noise', step: Math.min(of, step + 1), of, values: values(left) };
  if (look) {
    let border = 0;
    for (let i = 0; i < n; i++) if (label[i] >= 0 && !core[i]) border++;
    const poor = size.length < 2 || left > n / 2, hint = poor && !pick && bend > 0 && Math.abs(bend / eps - 1) > 0.1 ? ` The curve bends at ${say(bend)}: try that.` : '';
    Object.assign(last, {
      eq: 'noise', put: { '\\varepsilon': say(eps) }, say: `${!size.length ? `No group: nobody is a core point, so all ${n} points are noise.` : `${size.length} ${size.length === 1 ? 'group' : 'groups'}: ${points(found)} inside, ${border} on the border, ${left ? `${left} near no core point. ${left === 1 ? 'That is' : 'Those are'} noise.` : 'and nobody is left over as noise.'}`}${hint}`,
      views: { plane: { none: 'noise', rings: null, marks: null, lit: null, links: null, points: { c: paint.colours(label), size: null }, ...paint.field() }, bars: paint.bars(size, left) },
    });
  }
  yield last;
  return pack();
}

export default {
  slug: 'dbscan',
  task: 'clustering',
  needs: { y: 'none', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'eps', label: 'Distance eps', sign: '\\varepsilon', kind: 'number', min: 0.01, max: 20, step: 0.01, def: 0.3, log: true, say: 'How near two points must be to count as neighbours.' },
    { id: 'least', label: 'Least neighbours', sign: 'm', kind: 'whole', min: 1, max: 60, step: 1, def: 5, say: 'A point with so many points within eps, itself counted, is a core point.' },
    { id: 'pick', label: 'Take eps from the curve', kind: 'switch', def: true, say: 'The distances to the nearest neighbours are sorted, and eps is where that curve bends.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets deviation 1 first. Without it eps is in the units of the table.' },
  ],
  ways: [
    { id: 'grid', label: 'With squares', say: 'The points are sorted into squares first, so each one meets only the points around it.' },
    { id: 'brute', label: 'All pairs', say: 'Every point is compared with every other. The same answer, with more work.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const one = 2 + 0.9 * Math.min(d, 8), curve = look || params.pick ? Math.max(Math.min(n * n, 1e7), 6e7) * 1.5 : 0;
    // which part of all rows is compared with a point: three cells of side eps in each of up to three columns. With more columns the cells hold
    // rows that are far away in the others, so nobody finds enough neighbours early, and groups make the cells fuller than chance would
    const reach = d > 3 && params.pick ? Math.max(params.eps, 0.25 * Math.sqrt(d)) : params.eps, part = way === 'brute' ? 1 : Math.min(1, params.scale ? (d > 3 ? 1.7 : 0.75) * reach : 0.5) ** Math.min(3, d);
    return { ops: n * Math.min(n, 60 + part * n) * one * (way === 'brute' ? 2.6 : 1.5) + n * (2500 + 60 * d) + curve + (look ? 3e8 + 100 * 1200 * 50 : 0) + 1e5, bytes: 8 * n * d * 3 + 60 * n + 2e6 + (look ? 1.2e7 + 40 * n : 0) };
  },
  grads: 'none: points are counted and joined, nothing is made smaller and there is no slope to follow',
  train,
  predict,
  space: ({ mean, scale, d }, X, n) => apply(X, n, d, { mean, scale }),
  scoreNames: { noise: { label: 'Rows in no group', better: 'down', form: 'percent' } },
  score(state, { X, n }) { if (!n) return {}; let none = 0; for (const g of predict(state, X, n)) if (g < 0) none++; return { noise: none / n }; },
  save: ({ d, eps, least, cores, label, mean, scale }) => ({ d, eps, least, cores: Array.from(cores), label: Array.from(label), mean: Array.from(mean), scale: Array.from(scale) }),
  load: ({ d, eps, least, cores, label, mean, scale }) => ({ d, eps, least, cores: Float64Array.from(cores), label: Int32Array.from(label), mean: Float64Array.from(mean), scale: Float64Array.from(scale) }),
};
