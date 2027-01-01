// The frame of model.js for the three recurrent nets. Each of them gives its cell, its own settings and the words for one step of it.
import { say } from '../../core/fit.js';
import { answer, emptyState, goOn, gradsOf, load, open, percent, predict, readRow, save } from './net.js';
import { piecesOf } from './pieces.js';
import { costOf, trainer } from './train.js';

const SETTINGS = [
  { id: 'units', label: 'Units', sign: 'm', kind: 'whole', min: 1, max: 128, step: 1, def: 16, say: 'How many numbers the state has. More of them remember more and take longer.' },
  { id: 'back', label: 'Steps in a passage', sign: 'T', kind: 'whole', min: 1, max: 200, step: 1, def: 40, say: 'How far back the gradient may go. What lies further back can only be learned by luck.' },
  { id: 'size', label: 'Passages side by side', sign: 'B', kind: 'whole', min: 1, max: 64, step: 1, def: 8, say: 'The rows are cut into so many streams that are read at the same time.' },
  { id: 'steps', label: 'Updates', sign: 'K', kind: 'whole', min: 1, max: 5000, step: 1, def: 600, say: 'How often the weights are changed.' },
  { id: 'pace', label: 'Learning rate of Adam', sign: '\\eta', kind: 'number', min: 0.0001, max: 0.3, step: 0.0001, def: 0.03, log: true, ways: ['adam'], say: 'About how far each weight moves in one update.' },
  { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.001, max: 10, step: 0.001, def: 1, log: true, ways: ['clipped', 'free'], say: 'How far an update goes: this number times the gradient.' },
  { id: 'clip', label: 'Longest gradient', sign: 'c', kind: 'number', min: 0.05, max: 100, step: 0.05, def: 1, log: true, ways: ['adam', 'clipped'], say: 'A longer gradient is shortened to this length. Its direction stays.' },
  { id: 'fall', label: 'Let the rate fall', kind: 'switch', def: false, say: 'The updates become shorter along a cosine, down to zero at the end.' },
];
const BESIDE = { id: 'beside', label: 'Train the other two beside it', kind: 'switch', def: true, say: 'Only for the pictures. The other two cells get the same rows, units and updates.' };

/** Words for the questions: what a letter of the visitor means to the net. */
const signOf = (s, letter) => s.signs?.indexOf(letter) ?? -1;
const ASK = [
  {
    id: 'distance', title: 'How long does it remember?', button: 'Ask it', say: 'One mark, then quiet steps, then the question. For the set “Remember the mark”.',
    fields: [
      { id: 'quiet', label: 'Steps back to the mark', kind: 'whole', min: 1, max: 200, step: 1, def: 60, say: 'In training the mark was at most 40 steps back.' },
    ],
    answer(s, { quiet }) {
      const marks = (s.signs ?? []).filter((w) => s.names?.includes(w)), rest = (s.signs ?? []).filter((w) => !s.names?.includes(w));
      if (marks.length < 2 || rest.length !== 2) return { text: 'This question needs a net that was trained on the set “Remember the mark”.' };
      const B = marks.length, ids = marks.map((w) => signOf(s, w)), [wait, query] = rest.map((w) => signOf(s, w)), k = s.classes, lines = marks.map(() => new Float32Array(quiet)), last = [];
      let kept = emptyState(s, B);
      const one = (rows, state) => { s.net.start({ train: false }); const next = readRow(s, Float64Array.from(rows), (b) => b, B, open(s, state, B)); return { z: s.out(next.h).data, kept: { h: Float64Array.from(next.h.data), ...(next.c ? { c: Float64Array.from(next.c.data) } : {}) } }; };
      kept = one(ids, kept).kept;
      for (let i = 0; i < quiet; i++) {
        const { z } = one(marks.map(() => query), kept);
        marks.forEach((w, b) => {
          const row = z.slice(b * k, (b + 1) * k), top = Math.max(...row), share = row.map((v) => Math.exp(v - top)), sum = share.reduce((a, v) => a + v, 0);
          lines[b][i] = share[s.names.indexOf(w)] / sum;
          if (i === quiet - 1) last[b] = s.names[row.indexOf(top)];
        });
        if (i < quiet - 1) kept = one(marks.map(() => wait), kept).kept;
      }
      const right = last.filter((w, b) => w === marks[b]).length;
      return {
        text: `${marks.map((w, b) => `After ${w} and ${quiet - 1} quiet steps it says ${last[b]}, and gives ${w} a chance of ${percent(lines[b][quiet - 1])}.`).join(' ')} ${right} of ${B} right.`,
        views: { 'series:memory': { title: 'Chance given to the right mark', x: Float64Array.from({ length: quiet }, (_, i) => i + 1), lines: marks.map((w, b) => ({ label: w, tone: 'ba'[b] ?? 'c', y: lines[b] })), range: [0, 1], axes: { x: 'steps back to the mark', y: 'chance' } } },
      };
    },
  },
  {
    id: 'write', title: 'Let it write on', button: 'Write', say: 'It reads your beginning and goes on alone, letter by letter. For the set of sonnets.',
    fields: [
      { id: 'begin', label: 'Beginning', kind: 'text', most: 60, def: 'shall i compare thee to', say: 'Letters the net does not know are left out.' },
      { id: 'count', label: 'Letters', kind: 'whole', min: 10, max: 400, step: 10, def: 160, say: 'How many letters it writes.' },
      { id: 'warmth', label: 'Warmth', kind: 'number', min: 0, max: 1.5, step: 0.05, def: 0.6, say: 'At 0 it always takes the likeliest letter. Higher is bolder, with more mistakes.' },
    ],
    answer(s, { begin, count, warmth }, { rng }) {
      if (!s.loops || !s.classes || s.names.some((w) => w.length > 2)) return { text: 'This question needs a net that was trained on letters, for example on the sonnets.' };
      const known = [...begin].map((w) => (signOf(s, w) < 0 ? signOf(s, w.toLowerCase()) : signOf(s, w))).filter((i) => i >= 0);
      if (!known.length) return { text: 'None of these letters was in the text it learned from. Write another beginning.' };
      return { text: `${known.map((i) => s.names[i]).join('')}${Array.from(goOn(s, Float64Array.from(known), count, { rng, warmth }), (i) => s.names[i]).join('')}` };
    },
  },
];

/** Share right where the answer is not the usual one, and for a series the error of repeating the last value. */
function score(s, { X, y, n }) {
  const out = {};
  if (!y || !n) return out;
  if (s.classes && s.usual !== null) {
    const p = predict(s, X, n);
    let hit = 0, all = 0;
    for (let i = 0; i < n; i++) if (y[i] !== s.usual) { all++; if (p[i] === y[i]) hit++; }
    if (all) out.recall = hit / all;
  }
  if (!s.classes && (s.loops || s.clock) && n > 1) {
    let sum = 0;
    for (let i = s.loops ? 0 : 1; i < n; i++) sum += (y[i] - (s.loops ? X[i] : y[i - 1])) ** 2;
    out.naive = Math.sqrt(sum / (s.loops ? n : n - 1));
  }
  return out;
}

export const recurrent = ({ slug, cell, tell, params }) => ({
  slug,
  task: 'sequence',
  needs: { y: 'either', rows: [2, 200000], features: [1, 500] },
  split: 'time',
  whole: true,
  params: [...SETTINGS, ...params, BESIDE],
  ways: [
    { id: 'adam', label: 'Adam', say: 'Every weight gets a step length of its own. Long gradients are shortened.' },
    { id: 'clipped', label: 'SGD, shortened', say: 'The gradient times the learning rate, after a gradient that is too long was shortened.' },
    { id: 'free', label: 'SGD, not shortened', say: 'The gradient as it comes. One very long one can throw the weights far away.' },
  ],
  where: ['browser', 'server', 'gpu'],
  scoreNames: { recall: { label: 'Right where the answer is not the usual one', better: 'up', form: 'percent' } },
  cost: costOf(cell),
  train: trainer(cell, tell),
  predict,
  proba: answer,
  score,
  grads: gradsOf(cell),
  ask: ASK,
  save,
  load,
  stream: piecesOf(cell),
});
