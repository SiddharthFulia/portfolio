// The training of lasso and elastic net: coordinate descent, proximal steps with and without a jump ahead, and the whole path of λ.
// mix says how the penalty is shared: 1 is the lasso, 0 would be ridge.
import { say, thin } from '../../core/fit.js';
import { arrived, bendOf, closest, fitOf, flowPath, gapOf, gatherRows, killsAll, leaps, moveOne, painterOf, partsOf, pathOf, penaltyOf, plain, pullOf, short, soft, solveNet, streamOf, sumsOf, sweeps, used } from './shrink.js';

const shareOf = (k, d) => `${k} of ${d} column${d === 1 ? '' : 's'} ${k === 1 ? 'has' : 'have'} a weight`;

/** table: what sumsOf().table() gave, when the rows were added up before. Then the run begins with the first round, unwatched. */
export function* trainNet(input, mix, table = null) {
  const { X, y, n, d, columns, target, params, way, show, look } = input, lambda = params.strength, l = { l1: lambda * mix, l2: lambda * (1 - mix) };
  const parts = partsOf(n, d, look), most = way === 'path' ? params.values : params.rounds, of = parts + most, pure = mix >= 1;
  const zero = new Float64Array(d), heavy = Math.max(1, Math.min(200, Math.ceil(2e7 / (d * d)))), name = (j) => short(columns[j]);
  let paint = null, goal = null, stop = null, bend = 0;
  const numbers = (P, w, q, s = l) => ({ loss: fitOf(P, w, q) + penaltyOf(w, s.l1, s.l2), penalty: penaltyOf(w, s.l1, s.l2), used: used(w) });

  if (look) {
    // the pictures show the goal from the beginning, so it is worked out before
    const sums = sumsOf(d, { mean: zero.map((_, j) => X[j]), scale: zero.map(() => 1) });
    sums.add(X, y, n);
    const P = sums.table(params.scale);
    bend = bendOf(P);
    goal = solveNet(P, l);
    stop = killsAll(P, mix);
    paint = painterOf({ P, X, y, n, d, columns, target, show, lambda, mix, goal: goal.w, path: pathOf(P, mix, { high: Math.max(1.3 * Math.min(stop, 1e3), lambda), low: Math.min(1e-4, lambda / 2) }), flow: flowPath(P, l, bend), flowName: 'the flow' });
    const views = paint.all(zero, way === 'path' ? { series: paint.weights(fallOf(P).map((v) => -Math.log10(v)), [zero]), strength: fallOf(P)[0] } : {});
    if (yield { phase: 'start', step: 0, of, say: `${target} and its ${d === 1 ? 'column' : `${d} columns`} get mean 0 and deviation 1. Without weights the loss is ${say(0.5 * P.yy)}.`, eq: 'objective', put: { J: say(0.5 * P.yy), lambda }, values: numbers(P, zero, P.c), views }) return plain(P, zero);
  } else if (!table && (yield { phase: 'start', step: 0, of, values: { loss: 0.5, penalty: 0, used: 0 } })) { const s = sumsOf(d, { mean: zero, scale: zero.map(() => 1) }); s.add(X, y, Math.min(n, 1000)); return plain(s.table(true), zero); }

  const { P, step: read, over: left } = table ? { P: table, step: 0 } : yield* gatherRows(input, { of, parts, loss: { loss: 0.5, penalty: 0, used: 0 } }, (rows, sums) => {
    const Q = sums.table(params.scale), [a, b, r] = closest(Q);
    return { say: rows < 2 || d < 2 ? `${rows} of ${n} rows are in the table of products.` : `${rows} of ${n} rows are in the table. ${name(a)} and ${name(b)} are the closest pair, correlation ${say(r)}.`, eq: 'table', put: { n: rows }, views: { matrix: paint.alike(Q) } };
  });
  if (left) return plain(P, solveNet(P, l, { rounds: 50 }).w);
  if (way === 'ista' || way === 'fista') bend = bendOf(P);

  if (way === 'path') return yield* follow();
  return yield* (way === 'coordinate' ? turns() : steps());

  /* ── one weight after the other ── */
  function* turns() {
    const w = new Float64Array(d), q = pullOf(P, w);
    let round = 0, still = false;
    if (look) {
      const keep = thin(Math.min(most, goal.rounds), 90), few = Array.from({ length: d }, (_, j) => j).sort((a, b) => Math.abs(P.c[b]) - Math.abs(P.c[a]) || a - b).slice(0, 12), watched = new Set(few);
      for (round = 1; round <= Math.min(2, most); round++) {
        let far = 0;
        for (let j = 0; j < d; j++) {
          const own = P.G[j * d + j], rho = q[j] + own * w[j], alone = own > 0 ? rho / own : 0, step = read + round;
          if (round === 1 && watched.has(j)) {
            if (yield { phase: 'rest', step, of, say: `Without a penalty the best weight of ${name(j)} would now be ${say(alone)}.`, eq: 'rest', put: { j: j + 1, rho_j: say(rho) }, values: numbers(P, w, q), views: { matrix: { lit: litOf(j) } } }) return plain(P, w);
          }
          const went = moveOne(P, w, q, j, l.l1, l.l2);
          far = Math.max(far, went);
          paint.add(w);
          if (watched.has(j) && (round === 1 || went > 1e-4)) if (yield { phase: 'cut', step, of, say: cutSays(j, rho, own, w[j]), eq: 'cut', put: { j: j + 1, rho_j: say(rho), w_j: say(w[j]) }, values: numbers(P, w, q), views: paint.now(w) }) return plain(P, w);
        }
        if (arrived(P, w, q, l, far)) { still = true; round++; break; }
      }
      round--;
      if (round < most && !still) for (const r of sweeps(P, l, { w, q, from: round, rounds: most })) {
        round = r.round; still = r.there;
        paint.add(w);
        if (r.over || !keep(r.round)) continue;
        if (yield { phase: 'round', step: read + r.round, of, say: `Round ${r.round}: the longest move is ${say(r.most)}, by ${name(r.who)}. ${cap(shareOf(used(w), d))}.`, eq: 'cut', put: { lambda }, values: numbers(P, w, q), views: { ...paint.now(w), matrix: { lit: null } } }) return plain(P, w);
      }
      yield done(w, q, round, still);
      return plain(P, w);
    }
    for (const r of sweeps(P, l, { w, q, rounds: most })) if (r.over || r.round % heavy === 0) if (yield { phase: r.over ? 'done' : 'round', step: read + r.round, of, values: numbers(P, w, q) }) break;
    return plain(P, w);
  }
  function litOf(j) { const at = paint.table.indexOf(j); return at < 0 ? null : Array.from({ length: paint.table.length + 1 }, (_, k) => [at, k]); }
  function cutSays(j, rho, own, now) {
    if (!(own > 0)) return `${cap(name(j))} has the same value in every row, so it gets no weight.`;
    const cut = l.l1 / own;
    if (now === 0) return `${say(Math.abs(rho / own))} is not more than the cut of ${say(cut)}: ${name(j)} gets the weight 0.`;
    return pure ? `The penalty takes ${say(cut)} away: ${name(j)} gets the weight ${say(now)}.` : `The penalty takes ${say(cut)} away and divides by ${say(1 + l.l2 / own)}: ${name(j)} gets the weight ${say(now)}.`;
  }
  function done(w, q, round, there, why = null) {
    const gap = gapOf(P, w, q, l), far = gap < 1e-15 ? 'The loss is the lowest there is.' : `The loss is at most ${say(gap, 2)} above the lowest one.`;
    return { phase: 'done', step: read + round, of, say: `${why ?? (there ? `Nothing moves any more after ${round} round${round === 1 ? '' : 's'}.` : `The ${round} round${round === 1 ? ' is' : 's are'} used up.`)} ${cap(shareOf(used(w), d))}. ${far}`, eq: 'gap', put: { delta: say(gap, 2) }, values: numbers(P, w, q), views: { ...paint.now(w), matrix: { lit: null } } };
  }

  /* ── all weights at once ── */
  function* steps() {
    const fast = way === 'fista', eta = params.length / bend, set = { eta, fast, rounds: most };
    let keep = () => true, best = Infinity, kept = zero;
    if (look) { let total = 1; for (const r of leaps(P, l, set)) total = r.round; keep = thin(total, 110); }
    let w = zero, q = P.c;
    for (const r of leaps(P, l, set)) {
      const near = look && r.round <= 3, step = read + r.round, old = w, pull = q;
      if (near) {
        if (fast && r.beta > 0) { if (yield { phase: 'ahead', step, of, say: `First a jump ahead: every weight goes on by ${say(r.beta)} of its last move.`, eq: 'ahead', put: { beta: say(r.beta) }, values: numbers(P, old, pull) }) return plain(P, kept); }
        let j = 0;
        for (let k = 1; k < d; k++) if (Math.abs(pull[k]) > Math.abs(pull[j])) j = k;
        if (yield { phase: 'slope', step, of, say: `The errors pull hardest at ${name(j)}: one unit more of its weight would change the loss by ${say(-pull[j])}.`, eq: 'slope', put: { j: j + 1, g_j: say(-pull[j]) }, values: numbers(P, old, pull), views: { matrix: { lit: litOf(j) } } }) return plain(P, kept);
      }
      w = r.w; q = r.q;
      const now = numbers(P, w, q);
      if (!r.lost && now.loss <= best) { best = now.loss; kept = w; }
      if (!look) { if (r.over || r.round % heavy === 0) if (yield { phase: r.over ? 'done' : 'round', step, of, values: r.lost ? numbers(P, kept, pullOf(P, kept)) : now }) break; continue; }
      paint.add(w);
      if (r.over) {
        yield done(kept, pullOf(P, kept), r.round, r.there, r.lost ? 'The steps are too long, the loss grows. The best weights so far are kept.' : null);
        break;
      }
      if (near) { if (yield { phase: 'cut', step, of, say: `A step of ${say(eta)} times the slope, then ${say(eta * l.l1)} towards 0${pure ? '' : ` and a division by ${say(1 + eta * l.l2, 4)}`}. ${cap(shareOf(now.used, d))}.`, eq: 'prox', put: { eta: say(eta), lambda }, values: now, views: { ...paint.now(w), matrix: { lit: null } } }) break; } else if (keep(r.round)) {
        if (yield { phase: 'round', step, of, say: `Round ${r.round}: the longest move is ${say(r.most)}, by ${name(r.who)}. ${cap(shareOf(now.used, d))}.`, eq: fast ? 'ahead' : 'prox', put: fast ? { beta: say(r.beta) } : { eta: say(eta) }, values: now, views: paint.now(w) }) break;
      }
    }
    return plain(P, kept);
  }

  /* ── from the λ that leaves nothing down to the wanted one ── */
  function fallOf(P) { const high = Math.max(killsAll(P, mix), lambda), count = high > lambda ? most : 1; return Array.from({ length: count }, (_, k) => (k === count - 1 ? lambda : high * (lambda / high) ** (k / (count - 1)))); }
  function begins(high, some) {
    if (some) return `λ starts at ${say(high)}. So strong a penalty leaves little of each weight, but sets none to 0.`;
    return pure ? `λ starts at ${say(high)}. That is as strong as the strongest pull, so every weight is 0.` : `λ starts at ${say(high)}. Its part α·λ = ${say(high * mix)} is as strong as the strongest pull, so every weight is 0.`;
  }
  function* follow() {
    const list = fallOf(P), count = list.length, keep = thin(count, 130), x = list.map((v) => -Math.log10(v)), W = [];
    let w = zero, q = P.c, before = zero, full = false;
    for (let k = 0; k < count; k++) {
      const s = { l1: list[k] * mix, l2: list[k] * (1 - mix) }, last = k === count - 1, step = read + k + 1;
      const r = solveNet(P, s, { start: w, rounds: 2000 });
      before = w; w = r.w; q = r.q;
      if (look) W.push(w);
      const now = numbers(P, w, q, s);
      if (!look) { if (yield { phase: last ? 'done' : 'path', step, of, values: now }) { full = true; break; } continue; }
      const came = [], went = [];
      for (let j = 0; j < d; j++) { if (w[j] !== 0 && before[j] === 0) came.push(j); if (w[j] === 0 && before[j] !== 0) went.push(j); }
      paint.add(w);
      if (!last && !came.length && !went.length && !keep(k)) continue;
      const words = came.length ? `${came.slice(0, 2).map(name).join(' and ')} ${came.length > 1 ? 'get' : 'gets'} a first weight.` : went.length ? `the weight of ${name(went[0])} falls back to 0.` : `${cap(shareOf(now.used, d))}.`;
      const end = last ? { phase: 'done', say: count === 1 && !now.used ? `${pure ? 'λ' : 'α·λ'} = ${say(l.l1)} is not less than the strongest pull of ${say(killsAll(P, 1))}, so no column gets a weight.` : `λ has arrived at ${say(lambda)}. ${cap(shareOf(now.used, d))}, and the loss is ${say(now.loss)}.`, eq: 'objective', put: { J: say(now.loss), lambda } } : { phase: 'path', say: k === 0 ? begins(list[0], now.used) : `λ = ${say(list[k])}: ${words}`, eq: 'path', put: { lambda: say(list[k]) } };
      if (yield { ...end, step, of, values: now, views: { ...paint.anew(w, list[k]), series: { ...paint.along(x, W), ...paint.at(list[k]) } } }) { full = true; break; }
    }
    if (full) return plain(P, solveNet(P, l, { start: w, rounds: 50 }).w);
    return plain(P, w);
  }
}
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** What both cost: one pass over the rows, then rounds on the small table. On the path each λ needs more rounds the weaker it is and the more columns there are. */
export function costOf({ n, d, params, way, look }) {
  const c = d + 2, each = Math.min(200 + 6 * d, 1500, Math.max(4, ((10 + 0.6 * d) * 0.05) / params.strength)), rounds = way === 'path' ? params.values * each : params.rounds;
  const pictures = look ? 1.5e7 + 3000 * d * d * 3 + 60 * d * d * d + 400 * d * 200 + 49 * (d > 60 ? 300 : 900) * d * d : 0, seen = look ? 8e6 + 3000 * 8 * d + 400 * 8 * 200 : 0;
  return { ops: 3 * n * c + 1.2 * n * c * c + rounds * (2.5 * d * d + 20 * d) + (way === 'ista' || way === 'fista' ? 30 * d * d * Math.min(d, 200) : 0) + pictures + 1e6, bytes: 8 * (8 * c * c + 34000) + (way === 'path' ? 8 * d * params.values : 0) + 2e6 + seen };
}

/** Half the mean squared error alone, and with its penalty away from the corners, both counted row by row; the slopes come from the table. */
export const gradsOf = (mix) => ({ X, y, n, d, params, rng }) => {
  const sums = sumsOf(d, { mean: new Float64Array(d), scale: new Float64Array(d).fill(1) });
  sums.add(X, y, n);
  const P = sums.table(params.scale), m = mix ?? params.mix, l1 = params.strength * m, l2 = params.strength * (1 - m);
  const rowsSay = (w) => { let s = 0; for (let i = 0; i < n; i++) { let e = -(y[i] - P.my) / P.sy; for (let j = 0; j < d; j++) e += w[j] * (X[i * d + j] - P.mean[j]) / P.scale[j]; s += e * e; } return s / (2 * n); };
  const start = Float64Array.from({ length: d }, () => { const v = rng.normal(); return v + Math.sign(v) * 0.1; });
  return [
    { name: 'half the mean squared error', start, f: (w, grad) => { pullOf(P, w, grad); for (let j = 0; j < d; j++) grad[j] = -grad[j]; return rowsSay(w); } },
    { name: 'the whole loss, where no weight is 0', start, f: (w, grad) => { pullOf(P, w, grad); for (let j = 0; j < d; j++) grad[j] = -grad[j] + l1 * Math.sign(w[j]) + l2 * w[j]; return rowsSay(w) + penaltyOf(w, l1, l2); } },
  ];
};
/** Learning in pieces: the rows are added up once, then every way runs on the finished table. So the answer is the one of all rows at once. */
export const netStream = (mixOf) => streamOf({
  mixOf,
  now: (P, params, start) => { const mix = mixOf(params), l = { l1: params.strength * mix, l2: params.strength * (1 - mix) }, { w, q } = solveNet(P, l, { start, rounds: 200 }); return { w, values: { loss: fitOf(P, w, q) + penaltyOf(w, l.l1, l.l2), penalty: penaltyOf(w, l.l1, l.l2), used: used(w) }, tell: cap(shareOf(used(w), P.d)) }; },
  path: (P, params) => pathOf(P, mixOf(params), { high: Math.max(1.3 * Math.min(killsAll(P, mixOf(params)), 1e3), params.strength), low: Math.min(1e-4, params.strength / 2) }),
  last: (input, P) => trainNet(input, mixOf(input.params), P),
});
export { soft };
