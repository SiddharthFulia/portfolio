// Learning a table Q(cell, move) by walking: what Q-learning and SARSA have in common. They differ in one place, the target:
// Q-learning takes the best move of the next cell, SARSA the move that is really made there.
//   ways of Q-learning   one · traces (Watkins) · double (two tables) · replay (old moves are learned again)
//   ways of SARSA        one · expected · steps (n rewards before the value) · traces
import { say, sayPair, thin } from '../../core/fit.js';
import { MOVES, MOVE_NAMES, chancesOf, exactValues, firstBest, greatestOf, makeGrid, backup, reachable, routeOf, worldOf, worthOf } from './worlds.js';

const KEEP = 20000;                                                    // moves that are kept for learning them again
/** The chance of a random move in episode k of `of`. */
export const exploring = ({ explore, calm }, k, of) => (calm ? explore * (1 - (k - 1) / Math.max(1, of - 1)) : explore);
/** The rate of the n-th update of one pair: near the full rate for the first hundred, then like 1/n. The sum has no limit, the sum of the squares has one: what Robbins and Monro ask for. */
export const rateOf = ({ rate, fall }, n) => (fall ? (rate * 100) / (99 + n) : rate);

/** One learner with its tables. episode(k, hear) walks one episode; `hear` gets what happens in it, null when nobody wants to know. */
export function makeLearner(g, { rule, way, params, rng }) {
  const { discount: gamma, episodes, lambda = 0, steps: span = 1, replays = 0 } = params, most = g.world.most, size = g.n * 4;
  const Q = new Float64Array(size), A = way === 'double' ? new Float64Array(size) : null, B = A ? new Float64Array(size) : null;
  const count = new Uint32Array(size);
  const active = way === 'traces' ? new Int32Array(size) : null, trace = active ? new Float64Array(size) : null;
  const room = way === 'replay' ? Math.min(KEEP, episodes * most) : 0, memory = room ? { q: new Int32Array(room), next: new Int32Array(room), pay: new Float64Array(room), end: new Uint8Array(room), n: 0 } : null;
  const S = way === 'steps' ? new Int32Array(most + 1) : null, R = S ? new Float64Array(most + 1) : null;
  let epsilon = 0, tracing = 0, made = 0;
  const greedy = (s) => {                                                        // the best move; chance decides between equal ones
    const p = s * 4, best = greatestOf(Q, s);
    let ties = 0, pick = 0;
    for (let a = 0; a < 4; a++) if (Q[p + a] === best) { ties++; pick = a; }
    if (ties === 1) return pick;
    let k = rng.int(ties);
    for (let a = 0; a < 4; a++) if (Q[p + a] === best && k-- === 0) return a;
    return pick;
  };
  const choose = (s) => (epsilon > 0 && rng.next() < epsilon ? rng.int(4) : greedy(s));
  const rateFor = (q) => rateOf(params, ++count[q]);
  const expected = (s) => { const p = s * 4; return (1 - epsilon) * greatestOf(Q, s) + (epsilon * (Q[p] + Q[p + 1] + Q[p + 2] + Q[p + 3])) / 4; };

  const learnDouble = (q, pay, end, next) => {
    const first = rng.next() < 0.5, X = first ? A : B, Y = first ? B : A;
    const target = pay + (end ? 0 : gamma * Y[next * 4 + firstTop(X, next)]), r = rateFor(q);
    X[q] += r * (target - X[q]);
    Q[q] = (A[q] + B[q]) / 2;
    return target;
  };
  const spread = (q, error, decay, hear) => {                                    // the error goes to every pair that still has a trace
    if (!trace[q]) active[tracing++] = q;
    trace[q] = 1;
    rateFor(q);
    if (hear) hear.reach = tracing;
    for (let i = tracing - 1; i >= 0; i--) {
      const p = active[i];
      Q[p] += rateOf(params, Math.max(1, count[p])) * error * trace[p];
      trace[p] *= decay;
      if (trace[p] < 1e-4) { trace[p] = 0; active[i] = active[--tracing]; }
    }
  };
  const forget = () => { for (let i = 0; i < tracing; i++) trace[active[i]] = 0; tracing = 0; };
  const back = (tau, end, T, last) => {                                          // the n-step target of the pair of time tau
    let sum = last >= 0 ? Q[last] : 0;
    for (let t = end; t > tau; t--) sum = R[t] + gamma * sum;
    return sum;
  };

  function episode(k, hear = null) {
    let s = g.start, reward = 0, t = 0, falls = 0, over = false, a = -1;
    epsilon = exploring(params, k, episodes);
    if (active) forget();
    if (S) a = choose(s);
    while (t < most && !over) {
      if (a < 0) a = choose(s);
      const q = s * 4 + a, old = Q[q];
      if (rule === 'best' && active && Q[q] < greatestOf(Q, s)) forget();        // a move that was only a try cuts the trace: what follows says nothing about the best way
      hear?.before(s, a, epsilon);
      const o = g.step(s, a, rng), { next, land, pay, end } = o;
      reward += pay; t++; over = end; if (land !== next) falls++;
      let target = 0, a2 = -1, done = null, note = null;
      if (S) {                                                                   // n-step SARSA: wait for n rewards, then learn the pair of n moves ago
        S[t - 1] = q; R[t] = pay;
        if (!over) a2 = choose(next);
        const last = over || t === most, from = last ? Math.max(0, t - span) : t - span;
        for (let tau = Math.max(0, from); tau <= (last ? t - 1 : t - span); tau++) {
          const p = S[tau], was = Q[p];
          target = back(tau, t, t, over ? -1 : next * 4 + a2);
          Q[p] += rateFor(p) * (target - Q[p]);
          done = { q: p, old: was, target, now: Q[p] };
        }
      } else if (rule === 'next') {
        if (!over) a2 = choose(next);
        const value = over ? 0 : way === 'expected' ? expected(next) : Q[next * 4 + a2];
        target = pay + gamma * value;
        if (active) spread(q, target - Q[q], gamma * lambda, hear && (note = {})); else Q[q] += rateFor(q) * (target - Q[q]);
        done = { q, old, target, now: Q[q], value, ...note };
        if (way === 'expected') a2 = -1;                                         // the next move is drawn anew, the target did not need it
      } else {
        if (A) target = learnDouble(q, pay, end, next);
        else {
          target = pay + (end ? 0 : gamma * greatestOf(Q, next));
          if (active) spread(q, target - Q[q], gamma * lambda, hear && (note = {})); else Q[q] += rateFor(q) * (target - Q[q]);
        }
        done = { q, old, target, now: Q[q], value: end ? 0 : (target - pay) / (gamma || 1), ...note };
        if (memory) {
          const i = memory.n++ % room;
          memory.q[i] = q; memory.next[i] = next; memory.pay[i] = pay; memory.end[i] = end ? 1 : 0;
          for (let j = 0, have = Math.min(memory.n, room); j < replays; j++) {
            const m = rng.int(have), p = memory.q[m];
            Q[p] += rateFor(p) * (memory.pay[m] + (memory.end[m] ? 0 : gamma * greatestOf(Q, memory.next[m])) - Q[p]);
          }
        }
      }
      hear?.after({ s, a, land, next, pay, end: over, a2, ...done, waits: done === null });
      s = next; a = a2;
    }
    made += t;
    return { reward, steps: t, over, falls };
  }
  return { Q, episode, epsilon: () => epsilon, moves: () => made };
}
const firstTop = (Q, s) => { const p = s * 4; let a = 0; for (let b = 1; b < 4; b++) if (Q[p + b] > Q[p + a]) a = b; return a; };

/* ── the run with its pictures ── */
/** What this learner walks towards: Q-learning to the best behaviour of all, SARSA to the best one that still tries something with the last ε. */
export const goalOf = (rule, params) => (rule === 'next' && !params.calm ? params.explore : 0);

export function* trainTable({ data, params, way, rng, look }, { rule, worlds, other }) {
  const world = worldOf(data, worlds), g = makeGrid(world), { episodes, discount: gamma } = params;
  const me = makeLearner(g, { rule, way, params, rng: rng.fork('walker') }), { Q } = me, keep = look ? thin(episodes, 105) : () => true;
  const last = goalOf(rule, params), exact = exactValues(g, gamma, last), seen = reachable(g), cells = seen.reduce((a, b) => a + b, 0);
  const gap = () => { let sum = 0; for (let s = 0; s < g.n; s++) if (seen[s]) sum += Math.abs(worthIn(Q, s) - exact.V[s]); return sum / cells; };
  const worthIn = (T, s) => { const p = s * 4, best = greatestOf(T, s); return last ? (1 - last) * best + (last * (T[p] + T[p + 1] + T[p + 2] + T[p + 3])) / 4 : best; };
  const state = () => ({ world, rule, way, Q, gamma, epsilon: last, episodes: done, moves: me.moves() });
  let done = 0, mean = 0;
  const recent = new Float64Array(20), average = (r) => { recent[done % 20] = r; done++; let m = 0; for (let i = 0; i < Math.min(20, done); i++) m += recent[i]; return (mean = m / Math.min(20, done)); };

  if (!look) {
    if (yield { phase: 'start', step: 0, of: episodes, values: { loss: gap(), reward: 0 } }) return state();
    for (let k = 1, since = 0; k <= episodes; k++) {
      const before = me.moves();
      average(me.episode(k).reward);
      since += (me.moves() - before) * (1 + (params.replays ?? 0) * (way === 'replay') + (way === 'traces' ? 20 : 0));
      if (since > 400000 || k === episodes) { since = 0; if (yield { phase: k === episodes ? 'done' : 'episode', step: k, of: episodes, values: { loss: gap(), reward: mean } }) break; }
    }
    return state();
  }

  const paint = painter(g, { gamma, rule, way, params, exact, seen, last, worthIn, me, rival: makeLearner(g, { rule: rule === 'best' ? 'next' : 'best', way: 'one', params, rng: rng.fork('rival') }), other });
  if (yield { phase: 'start', step: 0, of: episodes, say: `Nothing is known yet: all ${cells} cells a run can come to are worth 0. The exact value of the start is ${say(exact.V[g.start])}.`, eq: 'value', put: { 'Q(s,a)': 0 }, values: { loss: gap(), reward: 0 }, views: paint.first() }) return state();
  let trailOf = [g.xy(g.start)], falls = world.kinds.includes('cliff') ? 0 : 1, goals = 0, stop = false, early = 0;              // the first fall and the first goal are shown in slow motion
  const loss0 = gap();
  for (let k = 1; k <= episodes && !stop; k++) {
    const show = keep(k) || k === episodes, notes = [], open = k === 1 ? 4 : 0, waiting = k <= 60 && (falls === 0 || goals === 0), trail = show ? [g.xy(g.start)] : null;
    let had = null, count = 0, when = null;
    const hear = show || waiting ? {
      before(s, a, epsilon) { had = { s, a, epsilon, Q: count < open || waiting ? Q.slice() : null }; },
      after(o) {
        count++;
        if (trail) { trail.push(g.xy(o.land)); if (o.land !== o.next) trail.push(g.xy(o.next)); if (trail.length > 400) trail.splice(0, 200); }
        const kind = world.kinds[o.land], fell = kind === 'cliff' && falls === 0, home = kind === 'goal' && goals === 0;
        if (fell) falls++; if (home) goals++;
        if (count <= open || ((fell || home) && had.Q)) notes.push({ ...had, ...o, after: Q.slice(), number: count, special: count > open ? (fell ? 'fell' : 'home') : null });
        when = o;
      },
    } : null;
    const r = me.episode(k, hear);
    average(r.reward); paint.also(k); if (trail) trailOf = trail.slice(-200);
    for (const n of notes) {
      for (const frame of paint.moment(n, k)) if (yield { step: k - 1, of: episodes, values: { loss: k === 1 ? loss0 : early, reward: k === 1 ? 0 : mean }, ...frame }) { stop = true; break; }
      if (stop) break;
    }
    if (show || waiting) early = gap();
    if (stop || !show || k === episodes) continue;
    const what = r.over ? (world.kinds[when.land] === 'goal' ? `reached the goal after ${times(r.steps, 'move')}` : `ended in a hole after ${times(r.steps, 'move')}`) : `was cut after ${times(r.steps, 'move')}`;
    if (yield { phase: 'episode', step: k, of: episodes, say: `Episode ${k} ${what}${r.falls ? `, fell ${r.falls === 1 ? 'once' : r.falls === 2 ? 'twice' : `${r.falls} times`},` : ''} and paid ${say(r.reward, 4)}. The start is now worth ${little(worthIn(Q, g.start))}.`, eq: 'return', put: { R: say(r.reward, 4), T: r.steps }, values: { loss: gap(), reward: mean }, views: paint.after(k, mean, trailOf) }) stop = true;
  }
  const sure = !g.count.some((c) => c > 1), tries = params.explore, loose = (T) => worthOf(g, chancesOf(g, T, tries)).reward, route = routeOf(g, Q), worth = worthOf(g, chancesOf(g, Q, 0)), ideal = worthOf(g, chancesOf(g, exact.Q, 0));
  const text = sure
    ? !route.ended ? routeOf(g, exact.Q).ended ? `The best moves do not lead to the goal yet. More episodes${params.fall ? '' : ' or a rate that falls'} help.`
      : `With these settings even the exact table does not lead to the goal. ${gamma < 1 ? 'A greater discount helps.' : last ? 'Fewer random moves help.' : 'A hole costs less than the long way.'}`
      : tries ? `The learned way takes ${times(route.steps, 'move')}. With ${say(100 * tries)} % random moves a run pays ${say(loose(Q), 4)} on average, on the way of ${other} ${say(loose(paint.rivalQ), 4)}.`
      : `The learned way takes ${times(route.steps, 'move')} and pays ${say(worth.reward, 4)}. The way of the exact table pays ${say(ideal.reward, 4)}.`
    : `Without random moves the walker reaches the goal in ${say(100 * worth.goal)} of 100 runs. With the exact table it would be ${say(100 * ideal.goal)}.`;
  yield { phase: 'done', step: stop ? done : episodes, of: episodes, say: text, eq: 'bellman', put: { 'V(s)': say(worthIn(Q, g.start)) }, values: { loss: gap(), reward: mean }, views: paint.after(done, mean, sure ? route.cells : trailOf, true) };
  return state();
}

const times = (n, what) => `${n === 1 ? '1' : say(n, 4)} ${what}${n === 1 ? '' : 's'}`, little = (v) => (v && Math.abs(v) < 1e-3 ? 'hardly more than 0' : say(v));

function painter(g, { gamma, rule, way, params, exact, seen, worthIn, me, rival, other }) {
  const { world, w, h, n } = g, { Q } = me, kinds = world.kinds, plain = (T) => Float32Array.from({ length: n }, (_, s) => (g.count[s * 4] ? greatestOf(T, s) : 0));
  const arrows = (T) => Array.from({ length: n }, (_, s) => { const p = s * 4; return g.count[p] && seen[s] && (T[p] !== T[p + 1] || T[p] !== T[p + 2] || T[p] !== T[p + 3]) ? MOVES[firstBest(T, s)] : null; });
  const place = (s) => { const [x, y] = g.xy(s); return `column ${x + 1}, row ${y + 1}`; };
  const bars = (T, s, a = -1) => { const b = firstBest(T, s), flat = arrows(T)[s] === null; return { title: 'The four moves', items: MOVE_NAMES.map((label, k) => ({ label, value: T[s * 4 + k], tone: k === a ? 'main' : k === b && !flat ? 'good' : 'quiet' })) }; };
  // The same rule, averaged: no drawn numbers, only shares. m is how the walker is spread over the cells, one move after the other, and every pair learns
  // as much as the share of moves it gets: dQ/dt = α d(s, a) (TQ − Q). Nothing of the run goes in but the number of its moves. Long runs take several moves at once.
  const E = new Float64Array(n * 4), V = new Float64Array(n), seenBy = new Float64Array(n * 4), most = Math.min(400, Math.max(60, Math.round(15000 / n)));
  let m = new Float64Array(n), m2 = new Float64Array(n), walked = 0;
  m[g.start] = 1;
  const flow = (epsilon) => {
    for (let to = me.moves(), dt = Math.ceil((to - walked) / most); walked < to; walked += dt) {
      dt = Math.min(dt, to - walked);
      for (let s = 0; s < n; s++) { const p = s * 4, best = greatestOf(E, s); V[s] = rule === 'next' ? (1 - epsilon) * best + (epsilon * (E[p] + E[p + 1] + E[p + 2] + E[p + 3])) / 4 : best; }
      m2.fill(0);
      for (let s = 0; s < n; s++) {
        if (!(m[s] > 1e-12)) continue;
        const p = s * 4, best = greatestOf(E, s);
        let ties = 0;
        for (let q = p; q < p + 4; q++) if (E[q] === best) ties++;
        for (let q = p; q < p + 4; q++) {
          const share = m[s] * (epsilon / 4 + (E[q] === best ? (1 - epsilon) / ties : 0));
          if (!share) continue;
          for (let k = 0, o = q * 3; k < g.count[q]; k++, o++) m2[g.end[o] ? g.start : g.next[o]] += share * g.prob[o];
          seenBy[q] += share * dt;
          const target = backup(g, V, gamma, q), now = rateOf(params, Math.max(1, seenBy[q])) * share * dt;
          E[q] = target + (E[q] - target) * Math.exp(-now);
        }
      }
      [m, m2] = [m2, m];
    }
  };
  const worst = exact.V[g.start], cut = worst < 0 ? 100 * Math.min(-1, Math.round((worst * 5) / 100)) : null, clip = (v) => (cut === null ? v : Math.max(cut, v));
  const x = [0], mine = [], theirs = [], start = [0], solved = [0], goal = [exact.V[g.start], exact.V[g.start]], pays = [];
  let sumR = 0;
  const last20 = [], names = { best: 'Q-learning', next: 'SARSA' };
  const rewards = () => ({ title: 'Reward', x: pays.slice(), span: [0, params.episodes], axes: { x: 'episode', y: `mean of 20 episodes${cut === null ? '' : `, cut off below ${cut}`}` }, lines: [{ label: names[rule], y: mine.slice(), tone: 'main' }, { label: `${other}, same settings`, y: theirs.slice(), tone: 'b', dash: true }] });
  const values = () => ({ title: 'Worth of the start', x: x.slice(), span: [0, params.episodes], axes: { x: 'episode', y: 'worth' }, lines: [{ label: 'learned', y: start.slice(), tone: 'main' }, { label: way === 'one' ? 'the averaged equation' : 'the averaged equation of one step', y: solved.slice(), tone: 'b', dash: true }, { label: 'exact', x: [0, params.episodes], y: goal, tone: 'quiet', dash: true }] });
  const sure = !g.count.some((c) => c > 1), rivalView = () => ({ values: plain(rival.Q), arrows: arrows(rival.Q), ...(sure ? { trail: routeOf(g, rival.Q).cells } : {}) });
  return {
    rivalQ: rival.Q,
    first() {
      pays.push(0); mine.push(0); theirs.push(0);
      return {
        cells: { title: 'What is learned', w, h, kinds, values: plain(Q), arrows: arrows(Q), agent: g.xy(g.start), trail: [g.xy(g.start)] },
        bars: bars(Q, g.start), series: rewards(), 'series:flow': values(),
        'cells:other': { title: `Way of ${other}`, w, h, kinds, ...rivalView(), agent: g.xy(g.start) },
      };
    },
    /** The rival walks as many episodes, and nobody hears it. */
    also(k) { const r = rival.episode(k).reward; last20.push(r); sumR += r; if (last20.length > 20) sumR -= last20.shift(); },
    after(k, mean, trail, over = false) {
      if (x[x.length - 1] !== k) {
        flow(me.epsilon());
        x.push(k); start.push(worthIn(Q, g.start)); solved.push(worthIn(E, g.start));
        pays.push(k); mine.push(clip(mean)); theirs.push(clip(sumR / Math.max(1, last20.length)));
      }
      return { cells: { values: plain(Q), arrows: arrows(Q), agent: trail[trail.length - 1], trail }, bars: bars(Q, g.start), series: rewards(), 'series:flow': values(), 'cells:other': { ...rivalView(), ...(over && sure ? { agent: routeOf(g, rival.Q).cells.at(-1) } : {}) } };
    },
    /** One move in slow motion: choose, move, learn. */
    * moment(o, k) {
      const four = [0, 1, 2, 3].map((a) => o.Q[o.s * 4 + a]), best = Math.max(...four), tries = four[o.a] < best, ties = four.filter((v) => v === best).length, kind = kinds[o.land], from = place(o.s);
      const drawn = rule === 'next' && way !== 'expected' && o.number > 1, slip = g.count[o.s * 4 + o.a] > 1 && o.land !== g.land[(o.s * 4 + o.a) * 3], blown = kinds[o.s] === 'wind' || kinds[o.s] === 'gale', stays = o.land === o.s, pays = `It pays ${say(o.pay)}.`;
      const trail = o.land !== o.next ? [g.xy(o.s), g.xy(o.land), g.xy(o.next)] : [g.xy(o.s), g.xy(o.land)];
      if (!o.special) yield {
        phase: 'choose', eq: 'policy', put: { '\\varepsilon': say(o.epsilon) }, say: drawn ? `At ${from} the walker makes the move that it drew before the last correction: ${MOVE_NAMES[o.a]}, now worth ${say(four[o.a])}.` : ties === 4 ? `At ${from} all four moves are worth the same. Chance takes ${MOVE_NAMES[o.a]}.` : ties > 1 && !tries ? `At ${from} ${ties === 2 ? 'two' : 'three'} moves share the best worth, ${say(best)}. Chance takes ${MOVE_NAMES[o.a]}.` : tries ? `At ${from} the walker tries ${MOVE_NAMES[o.a]}, worth ${say(four[o.a])}, though another move is worth ${say(best)}.` : `At ${from} the walker takes the best move it knows: ${MOVE_NAMES[o.a]}, worth ${say(four[o.a])}.`,
        views: { cells: { values: plain(o.Q), arrows: arrows(o.Q), agent: g.xy(o.s), trail: [g.xy(o.s)] }, bars: bars(o.Q, o.s, o.a) },
      };
      yield {
        phase: 'move', eq: 'move', put: { r: o.pay }, views: { cells: { values: plain(o.Q), arrows: arrows(o.Q), agent: g.xy(o.next), trail }, bars: bars(o.Q, o.s, o.a) },
        say: kind === 'cliff' ? `Episode ${k}: ${slip ? 'the walker slips' : `one move ${MOVE_NAMES[o.a]}`}, and down the cliff. That pays ${say(o.pay)}, and the walker is back at the start.` : kind === 'goal' ? `Episode ${k}, move ${o.number}: the goal! This move pays ${say(o.pay)} and the episode is over.` : kind === 'hole' ? `Move ${o.number} ends in a hole. It pays ${say(o.pay)}, and the episode is over.` : slip ? `The walker wants to go ${MOVE_NAMES[o.a]}, but slips ${stays ? 'and stays where it is' : `to ${place(o.land)}`}. ${pays}`
          : blown ? `One move ${MOVE_NAMES[o.a]}, and with the wind the walker ${stays ? 'stays where it is' : `comes to ${place(o.land)}`}. ${pays}` : stays ? `The way ${MOVE_NAMES[o.a]} is blocked. The move pays ${say(o.pay)} all the same.` : `One move ${MOVE_NAMES[o.a]} to ${place(o.land)}. ${pays}`,
      };
      const eq = way === 'one' ? 'update' : way, rate = say(rateOf(params, 1)), number = (v) => say(v, 4);
      if (o.waits) yield { phase: 'learn', eq, put: { n: params.steps }, say: `Nothing is learned yet: the target is made of ${params.steps} rewards, and there ${o.number === 1 ? 'is' : 'are'} only ${o.number} so far.`, views: { cells: { values: plain(o.after), arrows: arrows(o.after) } } };
      else {
        const next = o.end ? 'The episode is over' : way === 'steps' ? `${times(Math.min(params.steps, o.number), 'reward')} and the value after ${Math.min(params.steps, o.number) === 1 ? 'it' : 'them'} are added up` : way === 'expected' ? `The mean of all next moves is ${number(o.value)}`
          : way === 'double' ? `The other table says ${number(o.value)} for the next cell` : rule === 'next' ? `The next move will be ${MOVE_NAMES[o.a2]}, worth ${number(o.value)}` : `The best next move is worth ${number(o.value)}`;
        const moved = way === 'traces' ? `The error goes to ${o.reach === 1 ? '1 pair' : `${o.reach} pairs`} with a trace` : `${way === 'double' ? 'The mean of both tables' : 'The entry'} ${sayPair(o.old, o.now, { show: (v, d) => say(v, d + 1) })}${way === 'replay' ? `, then ${params.replays === 1 ? '1 old move is' : `${params.replays} old moves are`} learned again` : ''}`;
        yield {
          phase: 'learn', eq, say: `${next}, so the target is ${number(o.target)}. ${moved}.`,
          put: {
            ...(params.fall && o.number > 1 ? {} : { '\\alpha': rate }), [way === 'steps' ? 'Q(s_0,a_0)' : 'Q(s,a)']: number(o.old), ...(way === 'steps' ? { n: params.steps, G: number(o.target) } : { r: o.pay, '\\gamma': params.discount }), ...(way === 'traces' ? { '\\lambda': params.lambda } : {}),
            ...(way === 'one' || way === 'traces' || way === 'replay' ? { [rule === 'next' ? "Q(s',a')" : "\\max_{a'} Q(s',a')"]: number(o.value) } : {}),
          },
          views: { cells: { values: plain(o.after), arrows: arrows(o.after) }, bars: bars(o.after, Math.floor(o.q / 4), o.q % 4) },
        };
      }
    },
  };
}

/* ── what both models answer ── */
/** One row [column, row] of X is one cell, the answer is the number of the best move: 0 up, 1 right, 2 down, 3 left. Places outside the world are moved to its edge. */
export function predictMove(state, X, n) {
  const { w, h } = state.world, out = new Float64Array(n), at = (v, most) => Math.min(most - 1, Math.max(0, Math.round(v) || 0));
  for (let i = 0; i < n; i++) out[i] = firstBest(state.Q, at(X[i * 2 + 1], h) * w + at(X[i * 2], w));
  return out;
}
export function saveTable({ world, rule, way, Q, gamma, epsilon, episodes, moves }) {
  const g = makeGrid(world), route = routeOf(g, Q);
  return { world, rule, way, gamma, epsilon, episodes, moves, q: Array.from(Q), values: Array.from({ length: g.n }, (_, s) => (g.count[s * 4] ? greatestOf(Q, s) : 0)), route: route.cells.map(([x, y]) => [x, y]) };
}
export const loadTable = ({ world, rule, way, q, gamma, epsilon, episodes, moves }) => ({ world, rule, way, Q: Float64Array.from(q), gamma, epsilon, episodes, moves });
/** Worked out, not drawn: what a run pays without random moves, what it pays while the walker still tries, and how far the table is from the exact values. */
export function scoreTable({ world, Q, gamma, epsilon }, tries = 0.1) {
  const g = makeGrid(world), calm = worthOf(g, chancesOf(g, Q, 0)), loose = worthOf(g, chancesOf(g, Q, tries)), exact = exactValues(g, gamma, epsilon), seen = reachable(g);
  let sum = 0, cells = 0;
  for (let s = 0; s < g.n; s++) if (seen[s]) { const p = s * 4, best = greatestOf(Q, s); sum += Math.abs((1 - epsilon) * best + (epsilon * (Q[p] + Q[p + 1] + Q[p + 2] + Q[p + 3])) / 4 - exact.V[s]); cells++; }
  return { reward: calm.reward, trying: loose.reward, found: calm.goal, steps: calm.steps, gap: sum / cells };
}
export const tableScores = {
  trying: { label: 'Reward with 10 % random moves', better: 'up', form: 'number' },
  found: { label: 'Runs that reach the goal', better: 'up', form: 'percent' },
};
export function costTable(worlds, { params, way, look }) {
  // The world is not known here. Measured in all of them: with the usual settings an episode has up to 100 moves, with replay up to 160. Chance, a small discount and traces without an end
  // let the walker wander until the episode is cut, and so do the first episodes, the more of them the smaller the rate is.
  const big = worlds.reduce((m, w) => Math.max(m, w.most), 0), { episodes, explore, calm, discount, rate, lambda = 0 } = params, usual = way === 'replay' ? 160 : 80;
  const lost = Math.min(1, explore ** 4 * (calm ? 0.35 : 1) + Math.min(1, 3 * (1 - discount)) + (way === 'traces' ? lambda ** 20 : 0)), moves = episodes * (usual + lost * (big - usual)) + Math.min(episodes, 60 / rate) * big;
  const each = 100 + (way === 'replay' ? 30 * params.replays : 0) + (way === 'traces' ? 400 * lambda ** 4 : 0) + (way === 'steps' ? 4 * params.steps : 0);
  return { ops: moves * each * (look ? 2.5 : 1) + (look ? 3e8 : 5e6), bytes: 3e6 + (way === 'replay' ? 21 * KEEP : 0) + (look ? 12e6 : 0) };
}
