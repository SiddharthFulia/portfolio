// K-means: k centres, every row belongs to the nearest one, and every centre stands in the middle of its rows.
// Three ways: a start that spreads the centres (k-means++), a start at random rows, and small batches for very many rows.
import { apply, standardise, unapply } from '../../core/data.js';
import { columnsOf, fieldOf, fitTo, flowOf, say, someRows, thin } from '../../core/fit.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

/** The nearest centre of each row into `near`, its squared distance into `far`: gives { sum, changed }. */
function assign(Z, n, d, C, k, near, far, rows = null) {
  const m = rows ? rows.length : n;
  let sum = 0, changed = 0;
  for (let i = 0; i < m; i++) {
    const p = (rows ? rows[i] : i) * d;
    let best = Infinity, who = 0;
    for (let c = 0, q = 0; c < k; c++, q += d) {
      let s = 0;
      for (let j = 0; j < d; j++) { const v = Z[p + j] - C[q + j]; s += v * v; }
      if (s < best) { best = s; who = c; }
    }
    if (near[i] !== who) { changed++; near[i] = who; }
    far[i] = best; sum += best;
  }
  return { sum, changed };
}

/** Every centre to the mean of its rows. A centre without rows goes to the row that is farthest from its own centre. Gives the way all went. */
function moveAll(Z, n, d, C, k, near, far, size) {
  const sum = new Float64Array(k * d);
  size.fill(0);
  for (let i = 0; i < n; i++) { const q = near[i] * d, p = i * d; size[near[i]]++; for (let j = 0; j < d; j++) sum[q + j] += Z[p + j]; }
  let moved = 0;
  for (let c = 0; c < k; c++) {
    let from = -1;
    if (!size[c]) {
      let most = 0;
      for (let i = 0; i < n; i++) if (far[i] > most && size[near[i]] > 1) { most = far[i]; from = i; }
      if (from < 0) continue;                            // all rows stand on centres already
      far[from] = 0;
    }
    let way = 0;
    for (let j = 0; j < d; j++) { const now = from < 0 ? sum[c * d + j] / size[c] : Z[from * d + j], v = now - C[c * d + j]; way += v * v; C[c * d + j] = now; }
    moved += Math.sqrt(way);
  }
  return moved;
}

// the error and its slope by every centre, for the differential equation and the test
function errorAt(Z, n, d, C, k, grad) {
  const near = new Int32Array(n), far = new Float64Array(n), { sum } = assign(Z, n, d, C, k, near, far);
  grad?.fill(0);
  if (grad) for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) grad[near[i] * d + j] += (2 / n) * (C[near[i] * d + j] - Z[i * d + j]);
  return sum / n;
}

const predict = ({ C, k, d, mean, scale }, X, n) => {
  const near = new Int32Array(n).fill(-1);
  assign(apply(X, n, d, { mean, scale }), n, d, C, k, near, new Float64Array(n));
  return Float64Array.from(near);
};

function painter({ X, n, d, columns, show, S, k }) {
  const rows = someRows(n, 1200), all = columnsOf(X, n, d, show), [u, v] = show, flat = d === 1;
  const x = Float64Array.from(rows, (r) => all.x[r]), y = flat ? new Float64Array(rows.length) : Float64Array.from(rows, (r) => all.y[r]), box = fitTo({ x, y });
  const real = (C, c, j) => C[c * d + j] * S.scale[j] + S.mean[j];
  const spot = (C, c) => [real(C, c, u), flat ? 0 : real(C, c, v)];
  const shown = (c) => c !== null && rows.length < n ? Float64Array.from(rows, (r) => c[r]) : Float64Array.from(c);
  return {
    first: () => ({ points: { x, y }, axes: { x: columns[u], y: flat ? 'all on one line' : columns[v] } }),
    marks: (C, upTo = k) => Array.from({ length: upTo }, (_, c) => { const [a, b] = spot(C, c); return { x: a, y: b, label: `centre ${c + 1}`, tone: TONES[c % 8] }; }),
    colours: (near) => ({ c: shown(near) }),
    area: (C, upTo = k) => fieldOf((G, m) => predict({ C, k: upTo, d, mean: S.mean, scale: S.scale }, G, m), box, 72, 54, { d, show, base: S.mean, classes: true }),
    ways: (old, C) => Array.from({ length: k }, (_, c) => [...spot(old, c), ...spot(C, c), TONES[c % 8]]),
    sizes: (size) => ({ title: 'Rows of each centre', items: Array.from({ length: k }, (_, c) => ({ label: `centre ${c + 1}`, value: size[c], tone: TONES[c % 8] })) }),
    /** dμ₁/dt over the plane: where centre 1 would flow from any place while the others stand still. */
    flow(Z, C, path) {
      const G = Float64Array.from(C), few = someRows(n, 600), m = few.length, P = new Float64Array(m * d), slope = new Float64Array(k * d);
      for (let i = 0; i < m; i++) for (let j = 0; j < d; j++) P[i * d + j] = Z[few[i] * d + j];
      const x2 = [box.x0, box.x1], y2 = [box.y0, box.y1];
      const arrows = flowOf((a, b) => { G[u] = (a - S.mean[u]) / S.scale[u]; if (!flat) G[v] = (b - S.mean[v]) / S.scale[v]; errorAt(P, m, d, G, k, slope); return [-slope[u] * S.scale[u], flat ? 0 : -slope[v] * S.scale[v]]; }, { x: x2, y: y2 }, 17, 13);
      return { title: 'Where centre 1 is pulled to', x: x2, y: y2, arrows, axes: { x: columns[u], y: flat ? 'all on one line' : columns[v] }, at: path[path.length - 1], paths: [{ points: path.slice(), tone: 'a', label: 'centre 1' }] };
    },
    spot,
  };
}

function* train({ X, n, d, columns, params, way, rng, show, look }) {
  const k = Math.min(params.k, n), S = standardise(X, n, d, params.scale), Z = S.X, small = way === 'mini', of = k + 2 * params.rounds + (small ? 1 : params.starts);
  const near = new Int32Array(n).fill(-1), far = new Float64Array(n), size = new Float64Array(k), heavy = n * d * k > 30000;
  const paint = look ? painter({ X, n, d, columns, show, S, k }) : null, pack = (C) => ({ C: Float64Array.from(C), k, d, mean: S.mean, scale: S.scale });
  const start = new Float64Array(d);
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) start[j] += Z[i * d + j] / n;
  let spread = 0, step = 0, over = false;
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) spread += (Z[i * d + j] - start[j]) ** 2 / n;
  const middle = new Float64Array(k * d);
  for (let c = 0; c < k; c++) middle.set(start, c * d);
  const path = look ? [paint.spot(middle, 0)] : null;
  if (yield look
    ? { phase: 'place', step: 0, of, say: `${n} rows and no centre yet. Around their common middle the mean squared distance is ${say(spread)}.`, eq: 'objective', put: { k, n, J: say(spread) }, values: { loss: spread, moved: 0 }, views: { plane: paint.first(), bars: paint.sizes(size), flow: paint.flow(Z, middle, path) } }
    : { phase: 'place', step: 0, of, values: { loss: spread, moved: 0 } }) return pack(middle);

  let best = null;
  for (let go = 1; go <= (small ? 1 : params.starts); go++) {
    const C = new Float64Array(k * d), watched = look && go === 1;

    /* place the centres */
    far.fill(Infinity);
    for (let c = 0; c < k; c++) {
      const row = way === 'random' || c === 0 ? (c === 0 ? rng.int(n) : freeRow(rng, n, C, Z, c, d)) : rng.weighted(far), from = far[row];
      C.set(Z.subarray(row * d, row * d + d), c * d);
      let sum = 0;
      for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < d; j++) { const v = Z[i * d + j] - C[c * d + j]; s += v * v; } if (s < far[i]) far[i] = s; sum += far[i]; }
      if (go > 1) continue;
      step++;
      const values = { loss: sum / n, moved: 0 };
      over = look
        ? yield {
          phase: 'place', step, of, values, eq: way === 'random' || c === 0 ? 'objective' : 'chance',
          say: c === 0 ? `Centre 1 is put on row ${row + 1}, picked by chance.` : way === 'random' ? `Centre ${c + 1} is put on row ${row + 1}, picked by chance.` : !(from > 0) ? `Centre ${c + 1} is put on row ${row + 1}. Every row stands on a centre already.` : `Centre ${c + 1} is put on row ${row + 1}, ${say(Math.sqrt(from))} away from the nearest centre. Far rows are picked more often.`,
          put: way === 'random' || c === 0 ? { k, n, J: say(sum / n) } : { 'D(x)': say(Math.sqrt(from)) },
          views: { plane: { marks: paint.marks(C, c + 1), field: paint.area(C, c + 1) } },
        }
        : heavy ? yield { phase: 'place', step, of, values } : false;
      if (over) { for (let e = c + 1; e < k; e++) C.set(C.subarray(0, d), e * d); return pack(C); }
    }
    near.fill(-1);
    if (watched) path.length = 0, path.push(paint.spot(C, 0));

    /* assign and move */
    let loss = Infinity;
    if (small) {
      const m = Math.min(n, params.size), who = new Int32Array(m), dist = new Float64Array(m), seen = new Float64Array(k), rows = new Int32Array(m), keep = look ? thin(params.rounds, 70) : () => true;
      for (let round = 1; round <= params.rounds && !over; round++) {
        for (let i = 0; i < m; i++) rows[i] = rng.int(n);
        who.fill(-1);
        const { sum } = assign(Z, n, d, C, k, who, dist, rows), old = look ? Float64Array.from(C) : null;
        let moved = 0;
        for (let i = 0; i < m; i++) { const c = who[i], rate = 1 / ++seen[c]; let s = 0; for (let j = 0; j < d; j++) { const v = rate * (Z[rows[i] * d + j] - C[c * d + j]); C[c * d + j] += v; s += v * v; } moved += Math.sqrt(s); }
        loss = sum / m; step += 2;
        if (!look) { if (heavy || round % 20 === 0) over = yield { phase: 'nudge', step, of, values: { loss, moved } }; continue; }
        path.push(paint.spot(C, 0));
        if (!keep(round)) continue;
        over = yield {
          phase: 'nudge', step, of, eq: 'nudge', put: { n_j: seen[0] }, values: { loss, moved },
          say: `Batch ${round}: ${m === 1 ? '1 random row pulls its centre' : `${m} random rows pull their centres`}. Centre 1 ${seen[0] ? `has seen ${rowsOf(seen[0])}, so the next one moves it by 1/${seen[0] + 1} of the way` : 'has seen no row yet, the first one moves it the whole way'}.`,
          views: { plane: { points: paint.colours(predict(pack(C), X, n)), marks: paint.marks(C), field: paint.area(C), links: paint.ways(old, C) }, flow: { at: path[path.length - 1], paths: [{ points: path.slice(), tone: 'a', label: 'centre 1' }] } },
        };
      }
    } else {
      const keep = look ? thin(params.rounds, 80) : () => true;
      for (let round = 1; round <= params.rounds && !over; round++) {
        const { sum, changed } = assign(Z, n, d, C, k, near, far);
        loss = sum / n;
        if (go === 1) step++;
        const still = changed === 0;
        if (watched && (keep(round) || still)) {
          const i = someRows(n, 1200).find((r) => near[r] > 0) ?? 0;
          size.fill(0); for (let r = 0; r < n; r++) size[near[r]]++;
          over = yield {
            phase: 'assign', step, of, eq: 'nearest', put: { i: i + 1, j: near[i] + 1, '\\lVert x_i - \\mu_j \\rVert': say(Math.sqrt(far[i])) }, values: { loss },
            say: still ? 'No row changes its centre, so no centre would move. This try has arrived.' : `${round === 1 ? `All ${n} rows take their nearest centre` : changed === 1 ? '1 row gets another centre' : `${changed} rows get another centre`}. Row ${i + 1} is nearest to centre ${near[i] + 1}, at a distance of ${say(Math.sqrt(far[i]))}.`,
            views: { plane: { points: paint.colours(near), field: paint.area(C), links: null }, bars: paint.sizes(size) },
          };
        }
        if (still || over) break;
        const old = watched ? Float64Array.from(C) : null, moved = moveAll(Z, n, d, C, k, near, far, size);
        if (go === 1) step++;
        if (watched) path.push(paint.spot(C, 0));
        if (watched && keep(round)) {
          over = yield {
            phase: 'move', step, of, eq: 'mean', put: { j: 1, n_j: size[0] }, values: { loss, moved },
            say: `Every centre goes to the mean of its rows, ${say(moved)} in all. Centre 1 is now the mean of ${rowsOf(size[0])}.`,
            views: { plane: { marks: paint.marks(C), links: paint.ways(old, C) }, flow: paint.flow(Z, C, path) },
          };
        } else if (!look && heavy) over = yield { phase: 'move', step, of, values: { loss, moved } };
      }
    }
    if (small || loss === Infinity || over) loss = assign(Z, n, d, C, k, near, far).sum / n;
    const wins = !best || loss < best.loss - 1e-12 * best.loss;
    if (wins) best = { loss, C: Float64Array.from(C), go };
    if (over) break;
    if (go > 1) {
      step++;
      const frame = { phase: 'again', step, of, values: { loss: best.loss } }, digits = [3, 4, 5].find((k) => say(loss, k) !== say(best.loss, k)); // enough to see who is better
      over = yield look ? { ...frame, eq: 'objective', put: { J: say(loss) }, say: `Try ${go} from another start ends at ${say(loss, digits)}. ${wins ? 'That is the best so far.' : digits ? `Try ${best.go} stays the best with ${say(best.loss, digits)}.` : `Try ${best.go} ended there too and is kept.`}`, views: { plane: { points: paint.colours(near), marks: paint.marks(C), field: paint.area(C), links: null } } } : frame;
      if (over) break;
    }
  }
  const { C, loss, go } = best;
  assign(Z, n, d, C, k, near, far);
  size.fill(0); for (let i = 0; i < n; i++) size[near[i]]++;
  yield look
    ? { phase: 'done', step: Math.min(of, step + 1), of, eq: 'objective', put: { J: say(loss) }, values: { loss }, say: `${small ? 'The centres are kept' : `Try ${go} is kept`}. The mean squared distance to the nearest centre is ${say(loss)}.`, views: { plane: { points: paint.colours(near), marks: paint.marks(C), field: paint.area(C), links: null }, bars: paint.sizes(size) } }
    : { phase: 'done', step: Math.min(of, step + 1), of, values: { loss } };
  return pack(C);
}
const rowsOf = (v) => `${v} ${v === 1 ? 'row' : 'rows'}`;
// a row that is not a centre already, if there is one
function freeRow(rng, n, C, Z, c, d) {
  for (let t = 0; t < 50; t++) {
    const row = rng.int(n);
    let free = true;
    for (let e = 0; e < c && free; e++) { free = false; for (let j = 0; j < d; j++) if (C[e * d + j] !== Z[row * d + j]) { free = true; break; } }
    if (free) return row;
  }
  return rng.int(n);
}

/* ── In pieces ──
   The start is looked for among the first rows that come (they are taken from sixteen places of the file), with as many tries as asked for.
   plusplus, random   one pass is one true round over all rows: every row to its nearest centre, and at the end of the pass every centre to the mean of its rows
   mini               every batch pulls its centres at once, each centre less and less the more rows it has seen */
const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');
const stream = {
  passes: ({ way }) => (way === 'mini' ? [1, 20, 2] : [1, 20, 8]),
  exact: false,
  rows: ({ d, params }) => [1, Math.max(512, Math.min(16384, Math.floor(6e7 / (params.k * (d + 2)))))],
  begin({ d, columns, params, way, stats, show, sample }) {
    const S = { mean: params.scale ? Float64Array.from(stats.mean) : new Float64Array(d), scale: params.scale ? Float64Array.from(stats.scale) : new Float64Array(d).fill(1) };
    const s = { way, d, params, k: 0, C: null, mean: S.mean, scale: S.scale, seen: null, sum: null, loss: 0, n: 0, most: 0, far: null, rounds: 0, still: false };
    if (sample?.n) Object.assign(s, { look: sample, paint: painter({ X: sample.X, n: sample.n, d, columns, show, S, k: params.k }) });
    return s;
  },
  first: (s, { rows }) => ({ phase: 'place', values: {}, say: `${many(rows)} rows come piece by piece. The first ones decide where the centres start.`, ...(s.paint ? { views: { plane: s.paint.first() } } : {}) }),
  piece(s, { X, n }, { look, rng, last, pass }) {
    const { d, mean, scale } = s, Z = apply(X, n, d, { mean, scale });
    let placed = false;
    if (!s.C) { if (!n) return { phase: 'place', values: {} }; begin(s, Z, n, rng); placed = true; }
    const { k, C } = s, near = new Int32Array(n).fill(-1), dist = new Float64Array(n);
    let phase = placed ? 'place' : s.way === 'mini' ? 'nudge' : 'assign', sum = 0, moved = 0;
    if (s.way === 'mini') {
      const order = rng.order(n), size = Math.min(n, s.size);
      for (let at = 0; at < n; at += size) {
        const rows = order.subarray(at, Math.min(n, at + size)), m = rows.length;
        sum += assign(Z, n, d, C, k, near, dist, rows).sum;              // near[i] and dist[i] belong to rows[i]
        for (let i = 0; i < m; i++) { const c = near[i], rate = 1 / ++s.seen[c]; let w = 0; for (let j = 0; j < d; j++) { const v = rate * (Z[rows[i] * d + j] - C[c * d + j]); C[c * d + j] += v; w += v * v; } moved += Math.sqrt(w); }
      }
      s.n += n;
    } else {
      sum = assign(Z, n, d, C, k, near, dist).sum;
      for (let i = 0; i < n; i++) {
        const q = near[i] * d;
        s.seen[near[i]]++;
        for (let j = 0; j < d; j++) s.sum[q + j] += Z[i * d + j];
        if (dist[i] > s.most) { s.most = dist[i]; s.far = Z.slice(i * d, i * d + d); }
      }
      s.loss += sum; s.n += n;
      if (last) { moved = close(s); phase = 'move'; }
    }
    if (n) s.now = sum / n;
    const out = { phase, values: { loss: s.now ?? 0, ...(phase === 'assign' ? {} : { moved }) } };
    if (!look) return out;
    out.eq = phase === 'move' ? 'mean' : phase === 'nudge' ? 'nudge' : 'nearest';
    out.say = placed ? `${k} centres start among the first ${many(n)} rows.` : phase === 'move' ? `Pass ${pass + 1} is over: every centre goes to the mean of all its rows, ${say(moved)} in all.`
      : phase === 'nudge' ? `${many(s.n)} rows have pulled their centres so far. The mean squared distance of the newest rows was ${say(s.now)}.` : `${many(s.n)} rows of this pass know their centre. The mean squared distance is ${say(s.loss / s.n)}.`;
    if (s.paint) out.views = {
      plane: { points: s.paint.colours(predict(s, s.look.X, s.look.n)), marks: s.paint.marks(C, k), field: s.paint.area(C, k) },
      bars: { title: 'Rows of each centre', items: Array.from({ length: k }, (_, c) => ({ label: `centre ${c + 1}`, value: (s.shown ?? s.seen)[c], tone: TONES[c % 8] })) },
    };
    return out;
  },
  end: ({ C, k, d, mean, scale }) => ({ C, k, d, mean, scale }),
  keep: ({ look, paint, ...s }) => s,
  back: (kept, context) => ({ ...stream.begin(context), ...kept }),
};
// centres from the first rows: the usual training on at most 5,000 of them
function begin(s, Z, n, rng) {
  const { d } = s, rows = n > 5000 ? rng.some(n, 5000).sort() : null, m = rows ? rows.length : n, some = rows ? new Float64Array(m * d) : Z;
  if (rows) for (let i = 0; i < m; i++) some.set(Z.subarray(rows[i] * d, rows[i] * d + d), i * d);
  const walk = train({ X: some, n: m, d, params: { ...s.params, scale: false, rounds: Math.min(s.params.rounds, 50) }, way: s.way === 'random' ? 'random' : 'plusplus', rng, look: false });
  let step = walk.next();
  while (!step.done) step = walk.next();
  s.C = step.value.C; s.k = step.value.k; s.seen = new Float64Array(s.k); s.sum = new Float64Array(s.k * d); s.size = s.params.size;
}
// the end of a round over all rows: gives the way all centres went
function close(s) {
  const { C, k, d, seen, sum } = s;
  let moved = 0;
  for (let c = 0; c < k; c++) {
    const from = seen[c] ? null : s.far;
    if (!seen[c] && !from) continue;
    if (from) s.far = null;                                                // a centre without rows goes to the row that was farthest from its own
    let way = 0;
    for (let j = 0; j < d; j++) { const now = from ? from[j] : sum[c * d + j] / seen[c], v = now - C[c * d + j]; way += v * v; C[c * d + j] = now; }
    moved += Math.sqrt(way);
  }
  s.shown = seen.slice(); seen.fill(0); sum.fill(0); s.loss = 0; s.n = 0; s.most = 0; s.far = null; s.rounds++;
  return moved;
}

export default {
  slug: 'k-means',
  task: 'clustering',
  needs: { y: 'none', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'k', label: 'Centres', sign: 'k', kind: 'whole', min: 1, max: 12, step: 1, def: 3, say: 'How many groups are looked for.' },
    { id: 'starts', label: 'Starts', kind: 'whole', min: 1, max: 20, step: 1, def: 4, ways: ['plusplus', 'random'], say: 'The search is repeated from other starts, and the best result is kept.' },
    { id: 'rounds', label: 'Most rounds', sign: 'T', kind: 'whole', min: 1, max: 300, step: 1, def: 100, say: 'The search ends here even if centres still move.' },
    { id: 'size', label: 'Rows in a batch', sign: 'm', kind: 'whole', min: 1, max: 2048, step: 1, def: 64, ways: ['mini'], say: 'How many random rows pull at the centres in each step.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Without it the column with the greatest numbers decides which rows are near.' },
  ],
  ways: [
    { id: 'plusplus', label: 'k-means++', say: 'The first centres are spread out: far rows are picked more often.' },
    { id: 'random', label: 'Random start', say: 'The first centres are any rows.' },
    { id: 'mini', label: 'Small batches', say: 'A few random rows at a time pull their centres.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, look }) {
    const k = Math.min(params.k, n), pictures = look ? 260 * (72 * 54 * k * (d + 2) + 4000 * d) + 90 * 221 * 600 * k * (d + 2) : 0;
    const walk = way === 'mini' ? params.rounds * params.size * (2 * k * (d + 3) + 8 * d + 30) : params.starts * params.rounds * n * (1.6 * k * (d + 3) + 4 * d);
    return { ops: walk + n * d * (way === 'mini' ? 60 : 20) + 3 * n * k * (d + 2) * (way === 'mini' ? 2 : params.starts) + pictures + 1e7, bytes: 8 * n * d + 24 * n + 200 * k * d + 2e6 + (look ? 2e7 : 0) };
  },
  grads: ({ X, n, d, rng }) => [{ name: 'mean squared distance, by every centre', start: Float64Array.from({ length: Math.min(3, n) * d }, () => rng.normal()), f: (C, grad) => errorAt(X, n, d, C, Math.min(3, n), grad) }],
  train,
  predict,
  space: ({ mean, scale, d }, X, n) => apply(X, n, d, { mean, scale }),
  score: ({ C, k, d, mean, scale }, { X, n }) => (n ? { inertia: assign(apply(X, n, d, { mean, scale }), n, d, C, k, new Int32Array(n), new Float64Array(n)).sum / n } : {}),
  save: ({ C, k, d, mean, scale }) => ({ centres: Array.from({ length: k }, (_, c) => Array.from(unapply(C.subarray(c * d, c * d + d), 1, d, { mean, scale }))), mean: Array.from(mean), scale: Array.from(scale) }),
  load: ({ centres, mean, scale }) => {
    const k = centres.length, d = mean.length, S = { mean: Float64Array.from(mean), scale: Float64Array.from(scale) };
    return { C: apply(Float64Array.from(centres.flat()), k, d, S), k, d, ...S };
  },
  stream,
};
