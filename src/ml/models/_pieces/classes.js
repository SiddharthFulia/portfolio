// Learning in pieces for a net that gives one number for each class (convolutional-network, residual-network).
// Every call brings some rows. They are shuffled, cut into batches, learned from, and none of them is kept.
//
//   stream: inPieces({ steps, rates, open, scaled, lossOf, plain, revive, ops, draw })
//     steps, rates   for each way: the optimiser of core/optim.js, and the setting that holds its learning rate
//     open(c)        the net with its first weights, built from the numbers about the whole file (c.stats). It needs { net, classes, see }, and see.out after a call
//     scaled(s, X)   the rows on the scale of the net, in an array of its own
//     lossOf(s, Z, y, order, from, to)   mean loss of some rows, recorded for the way back
//     plain(s), revive(json)             save and load of the model
//     ops({ d, classes, params })        nanoseconds for one row, there and back
//     draw(s, c) → { first, next }       both give views; only asked for when somebody looks and there are rows for the pictures
import { say } from '../../core/fit.js';
import { norm } from '../../core/nn/index.js';
import { makeOptimiser, schedules } from '../../core/optim.js';

const best = (x, at, k) => { let c = 0; for (let j = 1; j < k; j++) if (x[at + j] > x[at + c]) c = j; return c; };

const limitOf = (loss) => 1e4 * (loss + 1);
/** A loss can explode and look harmless again when every unit has died, so each batch is looked at. */
const tooLong = () => Object.assign(new Error('The steps are too long: the loss explodes instead of falling. Take a smaller learning rate.'), { code: 'numbers' });

export function inPieces({ steps, rates, open, scaled, lossOf, plain, revive, ops, draw }) {
  const learner = (s, c) => ({ ...s, learn: { params: c.params, way: c.way, rate: c.params[rates[c.way]], go: makeOptimiser(steps[c.way], { rate: c.params[rates[c.way]] }, s.net.size), steps: 0, bar: null, values: null, paint: c.look && c.sample?.n ? draw(s, c) : null } });
  return {
    passes: [1, 50, 5],
    exact: false,
    mix: true,
    rows: (c) => [1, Math.max(c.params.size, Math.min(8192, Math.floor(1.5e8 / ops(c))))],      // about 0.15 s, so that a run can be stopped
    begin: (c) => learner(open(c), c),
    first: (s, { look }) => (look ? { phase: 'start', say: `${s.net.size} numbers to learn: weights start at random, fixed numbers at 0. Now the rows come in pieces.`, views: s.learn.paint?.first() ?? {} } : null),
    piece(s, { X, y, n }, c) {
      const { learn: l, net, classes: k } = s, { params } = l, size = Math.min(n, params.size), many = n ? Math.ceil(n / size) : 0, rateAt = (share) => (params.fall ? schedules.cosine(c.step + share, c.steps, l.rate) : l.rate);
      const over = c.last && c.pass === c.passes - 1, phase = over ? 'done' : 'step';
      if (n) {
        const Z = scaled(s, X), order = c.rng.order(n);
        let loss = 0, right = 0;
        for (let q = 0; q < many; q++) {
          const from = q * size, to = Math.min(n, from + size);
          net.start();
          const cost = lossOf(s, Z, y, order, from, to), out = s.see.out.data;
          l.bar ??= limitOf(cost.item());
          if (!(cost.item() < l.bar)) throw tooLong();
          loss += cost.item() * (to - from);             // before the net learns from them: an honest number that costs nothing
          for (let i = from; i < to; i++) if (best(out, (i - from) * k, k) === y[order[i]]) right++;
          net.backward(cost);
          l.go(net.theta, net.grad, rateAt(q / many));
        }
        if (!Number.isFinite(norm(net.theta))) throw tooLong();
        l.steps += many;
        l.values = { loss: loss / n, right: right / n };
      }
      if (!c.look) return { phase, values: l.values };
      const { loss = 0, right = 0 } = l.values ?? {}, hit = `${say(100 * right)} % were right.`;
      return { phase, values: l.values, eq: l.way, put: { eta: say(rateAt(many ? (many - 1) / many : 0)) }, ...(l.paint ? { views: l.paint.next() } : {}),
        say: over ? `After ${c.passes} ${c.passes === 1 ? 'pass' : 'passes'} and ${l.steps} steps the last rows cost ${say(loss)} on average. ${hit}`
          : `Pass ${c.pass + 1} of ${c.passes}: ${many} ${many === 1 ? 'step' : 'steps'}. Before learning from them, these ${n} rows cost ${say(loss)} on average. ${hit}` };
    },
    end: ({ learn, ...s }) => s,
    keep: (s) => ({ ...plain(s), theta: s.net.theta, go: s.learn.go.keep(), steps: s.learn.steps, bar: s.learn.bar, values: s.learn.values }),
    back({ go, steps: done, bar = null, values, ...json }, c) {
      const s = learner(revive(json), c);
      s.learn.go.back(go);
      return Object.assign(s, { learn: { ...s.learn, steps: done, bar, values } });
    },
  };
}
