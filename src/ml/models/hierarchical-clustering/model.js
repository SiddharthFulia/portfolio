// Hierarchical clustering from below: every row begins as a group of its own, and the two nearest groups are joined until one is left.
// Two ways to find the next pair, closest pair first and the chain of nearest neighbours. Both end at the same tree.
import { apply, standardise } from '../../core/data.js';
import { columnsOf, fieldOf, fitTo, readable, say, someRows } from '../../core/fit.js';

/** The distance from the joined group A ∪ B to another group C, out of the distances before: a = d(A,C), b = d(B,C), c = d(A,B); u, v, w rows in A, B, C. */
const HOW = {
  single: (a, b) => (a < b ? a : b),
  complete: (a, b) => (a > b ? a : b),
  average: (a, b, c, u, v) => (u * a + v * b) / (u + v),
  ward: (a, b, c, u, v, w) => ((u + w) * a + (v + w) * b - w * c) / (u + v + w),     // these are squared distances
};
/** The same rules as numbers for the formula of Lance and Williams: α of A, α of B, β, γ. Only for the sentences; HOW loses no digits. */
const PARTS = {
  single: () => [0.5, 0.5, 0, -0.5],
  complete: () => [0.5, 0.5, 0, 0.5],
  average: (u, v) => [u / (u + v), v / (u + v), 0, 0],
  ward: (u, v, w) => [(u + w) / (u + v + w), (v + w) / (u + v + w), -w / (u + v + w), 0],
};

// the distance of rows i < j stands at base[i] + j, so every pair is kept once
const basesOf = (n) => Float64Array.from({ length: n }, (_, i) => i * n - (i * (i + 1)) / 2 - i - 1);

/** Fills D with the distances of rows from … to − 1 to all rows after them. Ward starts from squares. */
function measure(Z, n, d, D, base, square, from, to) {
  for (let i = from; i < to; i++) {
    const p = i * d;
    for (let j = i + 1, q = j * d, o = base[i] + j; j < n; j++, q += d, o++) {
      let s = 0;
      for (let k = 0; k < d; k++) { const v = Z[p + k] - Z[q + k]; s += v * v; }
      D[o] = square ? s : Math.sqrt(s);
    }
  }
}

/* ── two ways to walk from n groups to one. Each yields { x, y, h } before it joins the group at place x into the one at place y ── */

// A place is the number of a row that is in the group. x is given up, y stays.
function join(D, n, base, size, x, y, how) {
  const u = size[x], v = size[y], c = D[x < y ? base[x] + y : base[y] + x];
  for (let k = 0; k < n; k++) {
    if (!size[k] || k === x || k === y) continue;
    const o = k < y ? base[k] + y : base[y] + k;
    D[o] = how(D[k < x ? base[k] + x : base[x] + k], D[o], c, u, v, size[k]);
  }
  size[y] += u; size[x] = 0;
}

/** The closest pair of all, again and again. Every place remembers its nearest place further right, so the whole table is not read each time. */
function* closestFirst(D, n, base, how) {
  const size = new Int32Array(n).fill(1), near = new Int32Array(n).fill(-1), far = new Float64Array(n).fill(Infinity);
  const look = (i) => {
    let best = Infinity, who = -1;
    for (let j = i + 1, o = base[i] + j; j < n; j++, o++) if (size[j] && D[o] < best) { best = D[o]; who = j; }
    near[i] = who; far[i] = best;
  };
  for (let i = 0; i < n - 1; i++) look(i);
  for (let m = 0; m < n - 1; m++) {
    let x = -1, h = Infinity;
    for (let i = 0; i < n - 1; i++) if (size[i] && far[i] < h) { h = far[i]; x = i; }
    const y = near[x];
    if (yield { x, y, h, size }) return;
    join(D, n, base, size, x, y, how);
    far[x] = Infinity;
    for (let k = 0; k < y; k++) {
      if (!size[k]) continue;
      const now = D[base[k] + y];
      if (now <= far[k]) { far[k] = now; near[k] = y; } else if (near[k] === x || near[k] === y) look(k);
    }
    look(y);
  }
}

/** Go from a group to its nearest one, from there to the nearest one, … until two are nearest to each other: these are joined. */
function* alongChains(D, n, base, how, walk) {
  const size = new Int32Array(n).fill(1), chain = new Int32Array(n);
  let long = 0, first = 0;
  for (let m = 0; m < n - 1; m++) {
    if (!long) { while (!size[first]) first++; chain[long++] = first; }
    for (;;) {
      const x = chain[long - 1], before = long > 1 ? chain[long - 2] : -1;
      let who = before, h = before < 0 ? Infinity : D[before < x ? base[before] + x : base[x] + before];
      for (let k = 0; k < x; k++) if (size[k]) { const v = D[base[k] + x]; if (v < h) { h = v; who = k; } }
      for (let k = x + 1, o = base[x] + k; k < n; k++, o++) if (size[k] && D[o] < h) { h = D[o]; who = k; }
      if (who === before) {
        if (yield { x, y: before, h, size, chain: chain.subarray(0, long) }) return;
        join(D, n, base, size, x, before, how);
        long -= 2;
        break;
      }
      if (walk && (yield { x, y: who, h, size, chain: chain.subarray(0, long), walk: true })) return;
      chain[long++] = who;
    }
  }
}

/* ── the tree ── */

/** Joins { x, y, h } in any order → the tree sorted by height: a, b (numbers of nodes: rows are 0 … n − 1, join m is n + m), h, size. */
export function treeOf(n, joins) {
  const order = joins.map((_, i) => i).sort((i, j) => joins[i].h - joins[j].h || i - j), m = joins.length;
  const a = new Int32Array(m), b = new Int32Array(m), h = new Float64Array(m), size = new Int32Array(m), up = Int32Array.from({ length: n }, (_, i) => i), name = Int32Array.from(up), many = new Int32Array(n).fill(1);
  const top = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  order.forEach((from, k) => {
    const p = top(joins[from].x), q = top(joins[from].y);
    a[k] = Math.min(name[p], name[q]); b[k] = Math.max(name[p], name[q]); h[k] = joins[from].h;
    up[p] = q; name[q] = n + k; many[q] += many[p]; size[k] = many[q];
  });
  return { n, a, b, h, size };
}
/** The rows from left to right as the tree is drawn, and for every node the first place and the number of its rows. */
function orderOf({ n, a, b, h, size }) {
  const m = a.length, rows = new Int32Array(n), from = new Int32Array(n + m), many = new Int32Array(n + m).fill(1), joined = new Uint8Array(n + m);
  for (let k = 0; k < m; k++) { many[n + k] = size[k]; joined[a[k]] = joined[b[k]] = 1; }
  let at = 0;
  for (let node = n + m - 1; node >= 0; node--) if (!joined[node]) { from[node] = at; at += many[node]; }
  for (let k = m - 1; k >= 0; k--) {
    const high = (v) => (v < n ? 0 : h[v - n]), turn = high(a[k]) > high(b[k]), l = turn ? b[k] : a[k], r = turn ? a[k] : b[k];   // the lower branch stands left
    from[l] = from[n + k]; from[r] = from[l] + many[l];
  }
  for (let i = 0; i < n; i++) rows[from[i]] = i;
  return { rows, from, many };
}
/** The group of every row when the tree is cut where k groups are left. The smaller part of each split gets a new number, all others keep theirs. */
function cutAt(tree, { rows, from, many }, k) {
  const { n, a, b } = tree, m = a.length, joined = new Uint8Array(n + m);
  for (let i = 0; i < m; i++) joined[a[i]] = joined[b[i]] = 1;
  const nodes = [];
  for (let node = n + m - 1; node >= 0; node--) if (!joined[node]) nodes.push(node);
  nodes.sort((p, q) => many[q] - many[p] || p - q);
  for (let i = m - 1; i >= 0 && nodes.length < k; i--) {
    const at = nodes.indexOf(n + i), big = many[a[i]] >= many[b[i]] ? a[i] : b[i];
    nodes[at] = big; nodes.push(big === a[i] ? b[i] : a[i]);
  }
  const labels = new Int32Array(n);
  nodes.forEach((node, g) => { for (let p = from[node]; p < from[node] + many[node]; p++) labels[rows[p]] = g; });
  return { labels, nodes };
}
/** How many groups are left below the longest gap between two heights, looking at the last 12 joins. 1 when all heights are the same. */
function byGap({ h }) {
  let best = 0, k = 1;
  for (let i = h.length - 1; i >= 1 && i >= h.length - 11; i--) if (h[i] - h[i - 1] > best * (1 + 1e-12)) { best = h[i] - h[i - 1]; k = h.length - i + 1; }
  return k;
}
/** The height where the tree is cut for k groups: the middle between the last join below and the first one above. */
const heightOf = ({ h }, k) => { const i = h.length - k + 1; return i >= h.length ? h[h.length - 1] * 1.04 : ((i > 0 ? h[i - 1] : 0) + h[i]) / 2; };

/** The correlation between the true distances and the heights at which two rows meet in the tree (on at most 2,000 rows). */
function cophenetic(Z, d, tree, { rows, from, many }) {
  const { n, a, h } = tree, rise = new Float64Array(n), s = Math.ceil(n / 2000), list = [];
  for (let k = 0; k < a.length; k++) rise[Math.max(from[a[k]], from[tree.b[k]])] = h[k];      // the height where this place meets the one left of it
  for (let p = 0; p < n; p += s) list.push(p);
  let m = 0, x = 0, y = 0, xx = 0, yy = 0, xy = 0;
  for (let i = 0; i < list.length; i++) {
    let t = 0;
    const p = rows[list[i]] * d;
    for (let j = i + 1; j < list.length; j++) {
      for (let q = list[j - 1] + 1; q <= list[j]; q++) if (rise[q] > t) t = rise[q];
      const q = rows[list[j]] * d;
      let v = 0;
      for (let c = 0; c < d; c++) { const e = Z[p + c] - Z[q + c]; v += e * e; }
      v = Math.sqrt(v); m++; const dx = v - x, dy = t - y; x += dx / m; y += dy / m; xx += dx * (v - x); yy += dy * (t - y); xy += dx * (t - y);
    }
  }
  return xx > 0 && yy > 0 ? xy / Math.sqrt(xx * yy) : 0;
}

// Which joins are shown: the first ones, all of the last 30 where the tree gets its shape, and some between them.
function shownJoins(m) {
  const list = new Set([1, 2, 3, 4, 5, 6]);
  for (let i = m - 29; i <= m; i++) list.add(i);
  for (let i = 1; i <= 60; i++) list.add(Math.round(6 + ((m - 36) * i) / 61));
  return (i) => list.has(i);
}

/* ── the trained state: a new row goes with the row it is nearest to ── */
function predict({ Z, labels, n: rows, d, mean, scale }, X, n) {
  const P = apply(X, n, d, { mean, scale }), out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let best = Infinity, who = 0;
    for (let r = 0, q = 0; r < rows; r++, q += d) {
      let s = 0;
      for (let j = 0; j < d; j++) { const v = P[i * d + j] - Z[q + j]; s += v * v; if (s >= best) break; }
      if (s < best) { best = s; who = r; if (s === 0) break; }
    }
    out[i] = labels[who];
  }
  return out;
}

/* ── the pictures ── */
const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], DRAWN = 130;      // how many joins of the tree are drawn, the highest ones
function painter({ X, n, d, columns, show, kind, S, tree, order }) {
  const rows = someRows(n, 1200), all = columnsOf(X, n, d, show), flat = d === 1, [u, v] = show, m = tree.a.length, { from, many } = order;
  const x = Float64Array.from(rows, (r) => all.x[r]), y = flat ? new Float64Array(rows.length) : Float64Array.from(rows, (r) => all.y[r]), box = fitTo({ x, y });
  const spot = (r) => [all.x[r], flat ? 0 : all.y[r]], most = tree.h[m - 1] || 1, room = (high) => [0, n + 1, 0, Math.max(high, most * 1e-3) * 1.1];
  // place of every node in the drawing of the tree, and how high its branch begins
  const px = new Float64Array(n + m), py = new Float64Array(n + m);
  for (let i = 0; i < n; i++) px[i] = from[i] + 1;
  for (let i = 0; i < m; i++) { px[n + i] = (px[tree.a[i]] + px[tree.b[i]]) / 2; py[n + i] = tree.h[i]; }
  const first = Math.max(0, m - DRAWN), feet = n <= 400, place = (r) => from[r] + 1;
  const bracket = (i, tone) => { const a = tree.a[i], b = tree.b[i], h = tree.h[i]; return [[px[a], py[a], px[a], h, tone], [px[a], h, px[b], h, tone], [px[b], h, px[b], py[b], tone]]; };
  return {
    box,
    points: () => ({ none: 'no group yet', points: { x, y, c: new Int32Array(rows.length).fill(-1) }, axes: { x: columns[u], y: flat ? 'all on one line' : columns[v] } }),
    colours: (c) => ({ c: Int32Array.from(rows, (r) => c[r]) }),
    /** The line that is measured: between the nearest or farthest rows, or between the means. */
    line(one, two, mean, size, x0, y0) {
      if (kind !== 'single' && kind !== 'complete') {
        const at = (s) => [mean[s * d + u] * S.scale[u] + S.mean[u], flat ? 0 : mean[s * d + v] * S.scale[v] + S.mean[v]];
        return [...at(x0), ...at(y0)];
      }
      let best = kind === 'single' ? Infinity : -Infinity, pair = [one[0], two[0]];
      for (const p of one) for (const q of two) { let s = 0; for (let j = 0; j < d; j++) { const e = S.X[p * d + j] - S.X[q * d + j]; s += e * e; } if (kind === 'single' ? s < best : s > best) { best = s; pair = [p, q]; } }
      return [...spot(pair[0]), ...spot(pair[1])];
    },
    bare: () => ({ none: 'no group yet', title: n <= DRAWN + 1 ? 'The tree of joins' : `The tree of joins, the highest ${DRAWN}`, points: feet ? { x: Float64Array.from({ length: n }, (_, r) => place(r)), y: new Float64Array(n), c: new Int32Array(n).fill(-1) } : { x: [], y: [] }, box: room(0), axes: { x: 'the rows, in the order of the tree', y: 'height of the join' }, links: [] }),
    /** The tree so far: `list` holds the numbers of the joins, the last one is new. The picture grows with it. */
    grown(list) {
      const last = list[list.length - 1], some = list.length > DRAWN ? Array.from(list).sort((a, b) => a - b).slice(-DRAWN) : list, links = [];
      let high = 0;
      for (const i of some) { if (tree.h[i] > high) high = tree.h[i]; if (i !== last) links.push(...bracket(i, 'quiet')); }
      if (some.includes(last)) links.push(...bracket(last, 'main'));
      return { links, box: room(high) };
    },
    /** The whole tree, every group in its own tone below the cut. */
    cut(c, { labels, nodes }, line) {
      const tone = new Array(n + m).fill('quiet'), links = [];
      nodes.forEach((node, g) => { const stack = [node]; while (stack.length) { const q = stack.pop(); tone[q] = TONES[g % 8]; if (q >= n) stack.push(tree.a[q - n], tree.b[q - n]); } });
      for (let i = first; i < m; i++) links.push(...bracket(i, tone[n + i]));
      return { points: feet ? { c: Int32Array.from(labels) } : undefined, links, box: room(most), lines: [{ points: [[0, line], [n + 1, line]], tone: 'main', dash: true, label: `cut for ${c} ${c === 1 ? 'group' : 'groups'}` }] };
    },
    area: (state) => fieldOf((G, q) => predict(state, G, q), box, 72, 54, { d, show, base: S.mean, classes: true }),
    bars(heights, left, cut = Infinity) {
      const from = Math.max(0, heights.length - 12);
      return { title: 'Height of the last joins, and the groups left after each', items: heights.length ? Array.from({ length: heights.length - from }, (_, i) => ({ label: left[from + i] === 1 ? '1 group' : `${left[from + i]} groups`, value: heights[from + i], tone: heights[from + i] > cut ? 'quiet' : 'a' })) : [{ label: `${n} groups`, value: 0, tone: 'quiet' }] };
    },
    sizes: (nodes) => nodes.map((q) => many[q]),
  };
}

const people = (v) => (v === 1 ? '1 row' : `${say(v)} rows`), listed = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

function* train({ X, n, d, columns, params, way, show, look }) {
  const kind = params.linkage, how = HOW[kind], square = kind === 'ward', S = standardise(X, n, d, params.scale), Z = S.X, base = basesOf(n);
  const wanted = Math.min(params.k, n), D = new Float64Array((n * (n - 1)) / 2), real = (v) => (square ? Math.sqrt(Math.max(0, v)) : v);
  // the table in parts of at most some million steps
  const parts = [0];
  for (let i = 0, work = 0; i < n; i++) { work += (n - i) * (d + 2); if (work > 2e7 || i === n - 1) { parts.push(i + 1); work = 0; } }
  const P = parts.length - 1, of = P + n + Math.max(wanted, params.gap ? 12 : 0) + 2, heavy = n > 1000;
  const mean = Float64Array.from(Z), count = new Int32Array(n).fill(1), joins = [];
  let middle = new Float64Array(d), error = 0, step = 0, over = false, total = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) middle[j] += Z[i * d + j] / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) total += (Z[i * d + j] - middle[j]) ** 2 / n;
  middle = null;
  const walkers = (watched) => (way === 'chain' ? alongChains(D, n, base, how, watched) : closestFirst(D, n, base, how));

  let paint = null, tree = null, order = null, sets = null, colour = null, used = null, shown = null, high = null, left = null;
  if (look) {
    // the same run first without pictures: the order of the rows below the tree is only known at its end
    for (let p = 0; p < P; p++) measure(Z, n, d, D, base, square, parts[p], parts[p + 1]);
    const quiet = [];
    for (const { x, y, h } of walkers(false)) quiet.push({ x, y, h: real(h) });
    tree = treeOf(n, quiet); order = orderOf(tree);
    paint = painter({ X, n, d, columns, show, kind, S, tree, order });
    sets = Array.from({ length: n }, (_, i) => [i]); colour = new Int32Array(n).fill(-1); used = new Uint8Array(n); shown = { links: [], tree: [] }; high = []; left = [];
  }
  const finish = () => {
    const tree = treeOf(n, joins), order = orderOf(tree), k = params.gap ? byGap(tree) : wanted, { labels, nodes } = cutAt(tree, order, k);
    return { tree, order, k, nodes, state: { Z, labels, n, d, mean: S.mean, scale: S.scale, heights: tree.h.slice(-30), fit: 0 } };
  };
  const names = (s) => (count[s] === 1 ? `row ${s + 1}` : `the group of row ${s + 1} (${people(count[s])})`);

  for (let p = 0; p < P; p++) {
    if (p === 0) {
      const begin = { phase: 'measure', step: 0, of, values: { loss: 0, height: 0 } };
      if (look) {
        Object.assign(begin, { say: `${people(n)} are ${say(n)} groups. Every pair is measured: ${n === 2 ? '1 distance' : `${readable((n * (n - 1)) / 2)} distances`}.`, eq: 'distance', put: { n } });
        begin.views = { plane: paint.points(), 'plane:tree': paint.bare(), bars: paint.bars([], []), matrix: beginning() };
      }
      if ((over = yield begin)) break;
    }
    measure(Z, n, d, D, base, square, parts[p], parts[p + 1]);
    step++;
    if (P > 1 && p < P - 1 && (over = yield { phase: 'measure', step, of, values: { loss: 0, height: 0 }, ...(look ? { say: `The distances of the first ${people(parts[p + 1])} are measured.`, eq: 'distance', put: { n } } : {}) })) break;
  }
  function beginning() {
    const m = Math.min(n, 7), values = new Float64Array(m * m), names = Array.from({ length: m }, (_, i) => `row ${i + 1}`);
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { let s = 0; for (let c = 0; c < d; c++) s += (Z[i * d + c] - Z[j * d + c]) ** 2; values[i * m + j] = Math.sqrt(s); }
    return { title: 'Distances of the first rows', rows: m, cols: m, values, rowNames: names, colNames: names, tone: 'one-sided', numbers: true };
  }

  const keep = look ? shownJoins(n - 1) : null, old = P, walker = walkers(look);
  let back = false, steps = 0;
  while (!over) {
    const { done, value } = walker.next(back);
    if (done) break;
    const { x, y, h, size, chain, walk } = value, m = joins.length + 1;
    if (walk) {
      if (m <= 3 && steps++ < 12) {
        const path = [...chain, y], spots = path.map((s) => centre(s));
        back = over = yield { phase: 'walk', step: old + m - 1, of, say: `The nearest group to ${names(x)} is ${names(y)}, ${say(real(h))} away. The chain goes on from there.`, eq: 'chain', put: { d: say(real(h)) }, values: { loss: error, height: joins.length ? joins[joins.length - 1].h : 0 }, views: { plane: { links: [...shown.links, ...spots.slice(1).map((s, i) => [...spots[i], ...s, 'main'])] } } };
      }
      continue;
    }
    const height = real(h), u = count[x], v = count[y];
    let near = 0;
    for (let j = 0; j < d; j++) { const e = mean[x * d + j] - mean[y * d + j]; near += e * e; }
    const watched = look && (keep(m) || m === n - 1);
    let line = null, table = null, labelled = null;
    if (look) { line = paint.line(sets[x], sets[y], mean, size, x, y); labelled = [names(x), names(y)]; if (watched) table = around(x, y, h, size); }
    error += ((u * v) / (u + v)) * near / n;
    for (let j = 0; j < d; j++) mean[y * d + j] = (u * mean[x * d + j] + v * mean[y * d + j]) / (u + v);
    count[y] += u; count[x] = 0;
    joins.push({ x, y, h: height });
    step = old + m;
    if (!look) { if (heavy && m % 8 === 0) back = over = yield { phase: 'join', step, of, values: { loss: error, height } }; continue; }

    /* the picture: the larger part keeps its colour, two single rows get a free one */
    const cx = colour[sets[x][0]], cy = colour[sets[y][0]];
    let c = u > v ? cx : cy;
    if (c < 0) c = Math.max(cx, cy);
    if (c < 0) { c = 0; while (used[c]) c++; }
    for (const q of [cx, cy]) if (q >= 0) used[q] = 0;
    used[c] = 1;
    const both = sets[y].length >= sets[x].length ? sets[y] : sets[x], less = both === sets[y] ? sets[x] : sets[y];
    for (const r of less) both.push(r);
    sets[y] = both; sets[x] = null;
    for (const r of both) colour[r] = c;
    shown.links.push([...line, 'quiet']);
    high.push(height); left.push(n - m);
    if (!watched) continue;
    // high numbers come down to free low ones, so that few groups have clear colours
    const groups = sets.filter((s) => s && colour[s[0]] >= 0), few = Math.max(8, groups.length);
    for (const s of groups) if (colour[s[0]] >= few) { let free = 0; while (used[free]) free++; used[colour[s[0]]] = 0; used[free] = 1; for (const q of s) colour[q] = free; }
    const early = m <= 3, pair = [[...line, 'main']], web = shown.links.slice(0, -1);
    if (early) {
      if ((back = over = yield {
        phase: 'find', step: step - 1, of, eq: way === 'chain' ? 'chain' : 'pair', put: { d: say(height) }, values: { loss: joins.length > 1 ? error - ((u * v) / (u + v)) * near / n : 0, height: m > 1 ? joins[m - 2].h : 0 },
        say: way === 'chain' ? `${cap(labelled[0])} and ${labelled[1]} are each other's nearest, ${say(height)} apart. The chain ends here.` : `Of all pairs the closest is ${labelled[0]} and ${labelled[1]}, ${say(height)} apart.`,
        views: { plane: { links: [...web, ...pair], lit: litOf(x0(less, both)) } },
      })) continue;
    }
    back = over = yield {
      phase: 'join', step, of, eq: 'update', put: table?.put ?? { 'd_{AB}': say(height) }, values: { loss: error, height },
      say: `${cap(labelled[0])} and ${labelled[1]} become one group at height ${say(height)}. ${n - m === 1 ? 'One group is left.' : `${say(n - m)} groups are left.`}`,
      views: { plane: { points: paint.colours(colour), links: [...web, ...pair], lit: null }, 'plane:tree': treeNow(m), bars: paint.bars(high, left), ...(table ? { matrix: table.view } : {}) },
    };
  }
  function x0(a, b) { return [a[0], b[0]]; }
  function litOf(list) { return n <= 1200 ? [...new Set(list)] : null; }
  function centre(s) { return paint.line([s], [s], mean, null, s, s).slice(0, 2); }
  /** The rows of the table that change now: both groups, the groups nearest to them, and what the formula makes of it. */
  function around(x, y, h, size) {
    const others = [];
    const at = (p, q) => D[p < q ? base[p] + q : base[q] + p];
    for (let k = 0; k < n; k++) if (size[k] && k !== x && k !== y) { const v = Math.min(at(x, k), at(y, k)); if (others.length < 6 || v < others[others.length - 1].v) { others.push({ k, v }); others.sort((p, q) => p.v - q.v); if (others.length > 6) others.pop(); } }
    if (!others.length) return null;
    const c = others.length, values = new Float64Array(3 * c), [p, q, beta, gamma] = PARTS[kind](size[x], size[y], size[others[0].k]), name = (s) => (size[s] === 1 ? `row ${s + 1}` : `${size[s]} rows`);
    others.forEach(({ k }, i) => { const a = at(x, k), b = at(y, k); values[i] = real(a); values[c + i] = real(b); values[2 * c + i] = real(how(a, b, h, size[x], size[y], size[k])); });
    return {
      put: { 'd_{AC}': say(values[0]), 'd_{BC}': say(values[c]), 'd_{AB}': say(real(h)), '\\alpha_A': say(p), '\\alpha_B': say(q), '\\beta': say(beta), '\\gamma': say(gamma), 'd_{(AB)C}': say(values[2 * c]) },
      view: { title: 'Distances to the nearest other groups, before and after', rows: 3, cols: c, values, rowNames: [`A: ${name(x)}`, `B: ${name(y)}`, 'A and B joined'], colNames: others.map(({ k }) => name(k)), tone: 'one-sided', numbers: true, lit: others.map((_, i) => [2, i]) },
    };
  }
  function treeNow(m) {
    // the joins so far, found in the finished tree by their rows
    if (!shown.node) { shown.node = new Map(); for (let i = 0; i < tree.a.length; i++) shown.node.set(`${order.from[n + i]},${order.many[n + i]}`, i); shown.done = 0; }
    for (; shown.done < m; shown.done++) shown.tree.push(nodeOf(shown.done));
    return paint.grown(shown.tree);
  }
  function nodeOf(m) {
    if (!shown.up) { shown.up = Int32Array.from({ length: n }, (_, i) => i); shown.low = Int32Array.from({ length: n }, (_, i) => order.from[i]); shown.size = new Int32Array(n).fill(1); }
    const { up, low, size } = shown, top = (i) => { while (up[i] !== i) i = up[i]; return i; }, p = top(joins[m].x), q = top(joins[m].y);
    up[p] = q; low[q] = Math.min(low[q], low[p]); size[q] += size[p];
    return shown.node.get(`${low[q]},${size[q]}`) ?? 0;
  }

  const end = finish(), { state } = end;
  step = P + joins.length;
  if (joins.length < n - 1) return state;
  state.fit = cophenetic(Z, d, end.tree, end.order);
  const k = end.k, values = (c) => { let s = error; for (let i = 0; i < c - 1; i++) s -= gains(end.tree, n - 2 - i); return { loss: Math.max(0, s), height: end.tree.h[n - 1 - c] ?? 0 }; };
  // what join number i added to the error: the same for any cut above it
  function gains(t, i) { return rise()[i]; }
  let added = null;
  function rise() {
    if (added) return added;
    added = new Float64Array(n - 1);
    const M = new Map(), at = (q) => (q < n ? { m: Z.subarray(q * d, q * d + d), c: 1 } : M.get(q)), t = end.tree;
    for (let i = 0; i < n - 1; i++) {
      const A = at(t.a[i]), B = at(t.b[i]), m = new Float64Array(d), c = A.c + B.c;
      let s = 0;
      for (let j = 0; j < d; j++) { s += (A.m[j] - B.m[j]) ** 2; m[j] = (A.c * A.m[j] + B.c * B.m[j]) / c; }
      added[i] = ((A.c * B.c) / c) * s / n; M.set(n + i, { m, c }); M.delete(t.a[i]); M.delete(t.b[i]);
    }
    return added;
  }
  if (look) {
    if (way === 'chain') { if (yield { phase: 'sort', step, of, say: `The chain joined near groups in any order. Sorted by height its ${n === 2 ? 'one join makes' : `${say(n - 1)} joins make`} the tree of closest pair first, if no distances are equal.`, eq: 'order', put: { h: say(end.tree.h[n - 2]) }, values: { loss: error, height: end.tree.h[n - 2] }, views: { bars: paint.bars(Array.from(end.tree.h), Array.from(end.tree.h, (_, i) => n - 1 - i)) } }) return state; }
    for (let c = Math.min(2, k); c <= k; c++) {
      const part = cutAt(end.tree, end.order, c), line = heightOf(end.tree, c), sizes = paint.sizes(part.nodes);
      step++;
      if (yield {
        phase: 'cut', step, of, eq: 'cut', put: { t: say(line), k: c }, values: values(c),
        say: c === 1 ? `The cut lies above the last join. All ${people(n)} are one group.` : `The cut comes down to ${say(line)}: ${c} groups, ${Math.max(...sizes) === Math.min(...sizes) ? `each with ${people(sizes[0])}` : `the largest with ${people(Math.max(...sizes))}, the smallest with ${people(Math.min(...sizes))}`}.`,
        views: { plane: { points: paint.colours(part.labels), field: paint.area({ ...state, labels: part.labels }), links: null, lit: null }, 'plane:tree': paint.cut(c, part, line), bars: paint.bars(Array.from(end.tree.h), Array.from(end.tree.h, (_, i) => n - 1 - i), line) },
      }) return state;
    }
  }
  const last = { phase: 'done', step: Math.max(step, of), of, values: values(k) };
  if (look) {
    const sizes = paint.sizes(end.nodes), list = k === 1 ? say(n) : sizes.length > 6 ? `${sizes.slice(0, 6).map((v) => say(v)).join(', ')} …` : listed(sizes.map((v) => say(v))), gap = k > 1 ? end.tree.h[n - k] - end.tree.h[n - k - 1 < 0 ? 0 : n - k - 1] : 0;
    Object.assign(last, { eq: 'cophenetic', put: { r: say(state.fit) }, say: `${params.gap ? (k === 1 ? 'There is no gap between the last joins, so they leave one group' : `The longest gap, ${say(gap)}, leaves ${k} groups`) : `${k} ${k === 1 ? 'group' : 'groups'}`} of ${list} rows. ${state.fit === 0 ? 'All heights or all distances are equal, so there is no correlation.' : `Heights in the tree and true distances correlate with ${say(state.fit)}.`}` });
  }
  yield last;
  return state;
}
const cap = (t) => t[0].toUpperCase() + t.slice(1);

export default {
  slug: 'hierarchical-clustering',
  task: 'clustering',
  needs: { y: 'none', rows: [2, 5000], features: [1, 500] },
  params: [
    { id: 'linkage', label: 'Distance between groups', kind: 'choice', def: 'ward', choices: [['ward', 'Ward, least growth of the squares'], ['average', 'Mean of all distances'], ['complete', 'The farthest two rows'], ['single', 'The nearest two rows']], say: 'What “near” means for two groups. It decides the shape of the groups.' },
    { id: 'k', label: 'Groups after the cut', sign: 'k', kind: 'whole', min: 1, max: 20, step: 1, def: 3, say: 'The tree is cut at the height where this many groups are left.' },
    { id: 'gap', label: 'Cut at the longest gap', kind: 'switch', def: false, say: 'The cut goes where the heights of the last 12 joins jump most. The number above is not used then.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Without it the column with the greatest numbers decides which rows are near.' },
  ],
  ways: [
    { id: 'table', label: 'Closest pair first', say: 'Of all pairs of groups the closest one is joined, so the tree grows from low to high.' },
    { id: 'chain', label: 'Nearest-neighbour chain', say: 'From group to nearest group until two are nearest to each other. Never more than some n² steps.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, look }) {
    const pairs = (n * (n - 1)) / 2, pictures = look ? 21 * 72 * 54 * n * (d + 2) + 120 * n * 40 + pairs * 3 * (d + 2) : 0;
    return { ops: 1.4 * (pairs * (2.2 * d + 8) + n * n * 32) * (look ? 2 : 1) + Math.min(n, 2000) ** 2 * (1.2 * d + 8) + n * d * 40 + pictures + 2e5, bytes: 8 * pairs + 24 * n * d + 260 * n + 2e6 + (look ? 2e7 + 400 * n : 0) };
  },
  grads: 'none: nothing here goes downhill. Each join is the best one of a list that is looked through.',
  train,
  predict,
  space: ({ mean, scale, d }, X, n) => apply(X, n, d, { mean, scale }),
  score: ({ fit }) => ({ cophenetic: fit }),
  scoreNames: { cophenetic: { label: 'Heights in the tree against true distances', better: 'up', form: 'number' } },
  save: ({ Z, labels, n, d, mean, scale, heights, fit }) => ({ rows: Array.from({ length: n }, (_, i) => Array.from(Z.subarray(i * d, i * d + d))), labels: Array.from(labels), heights: Array.from(heights), mean: Array.from(mean), scale: Array.from(scale), fit }),
  load: ({ rows, labels, heights, mean, scale, fit }) => ({ Z: Float64Array.from(rows.flat()), labels: Int32Array.from(labels), heights: Float64Array.from(heights), n: rows.length, d: mean.length, mean: Float64Array.from(mean), scale: Float64Array.from(scale), fit }),
};
