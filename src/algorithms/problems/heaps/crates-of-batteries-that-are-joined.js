const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
// Pairs of equal size first, then pairs of pairs: every battery of the first n changes its crate as often as it can
const inRounds = (n) => { const joins = []; for (let s = 1; s < n; s *= 2) for (let i = 0; i + s < n; i += 2 * s) joins.push([i, i + s]); return joins }
const pairRow = (joins, tone = {}) => ({ cells: joins.map(([a, b]) => `${a}+${b}`), tone })
// Crates as lists of battery numbers, for the question and for the simplest way
const rowsOf = (crates, charges, tone = () => ({})) => {
  const shown = range(0, crates.length).filter((c) => crates[c].length), marks = {}
  shown.forEach((c, r) => crates[c].forEach((i, k) => { const t = tone(c, i); if (typeof t === 'string') (marks[t] ??= []).push([r, k]) }))
  return { left: shown.map((c) => `crate ${c}`), rows: shown.map((c) => crates[c].map((i) => charges[i])), tone: marks }
}
// The wrong answers are the best way with one place changed
const zip = ({ put = '    const x = find(a), y = find(b);\n    if (x === y) {\n      answer.push(-1);\n      continue;\n    }\n    top[x] = meld(use(top[x]), use(top[y]));\n    crate[y] = x;\n    answer.push(charges[top[x]]);', half = '>> 1', sink = 'return meld(rest, x);' }) => `
function strongestAfterJoins(charges, joins) {
  const none = charges.length, answer = [];
  const left = Array(none).fill(none), right = Array(none).fill(none);
  const edge = [...Array(none).fill(1), 0];
  const crate = charges.map((_, i) => i), top = charges.map((_, i) => i);
  for (const [a, b] of joins) {
${put}
  }
  return answer;

  function find(x) {
    while (crate[x] !== x) x = crate[x] = crate[crate[x]];
    return x;
  }
  function use(x) {
    const rest = meld(left[x], right[x]);
    left[x] = right[x] = none;
    edge[x] = 1;
    charges[x] = charges[x] ${half};
    ${sink}
  }
  function meld(a, b) {
    if (a === none) return b;
    if (b === none) return a;
    if (charges[b] > charges[a]) [a, b] = [b, a];
    right[a] = meld(right[a], b);
    if (edge[left[a]] < edge[right[a]]) [left[a], right[a]] = [right[a], left[a]];
    edge[a] = edge[right[a]] + 1;
    return a;
  }
}
`

export default {
  rank: 11020,
  title: 'Crates of batteries that are joined',
  known: ['leftist heap', 'mergeable heap'],
  also: ['meldable priority queue', 'small to large merging of heaps', 'skew heap', 'union-find with heaps'],
  level: 'hard',
  sections: ['binary-trees', 'graph-search'],
  parts: { heaps: 'undo-and-combine' },
  tags: ['heap', 'tree', 'union-find', 'recursion'],
  topics: ['heaps', 'dsu'],
  about: 'Crates are poured together again and again, and each time the strongest battery of both loses half its charge. Which is the strongest then?',

  task: [
    'In a workshop lie `charges.length` batteries, numbered from 0, and battery `i` holds `charges[i]` units. At first each one lies in a crate of its own. Then the crates are poured together, two at a time.',
    'The entry `[a, b]` of `joins` stands for the crate in which battery `a` lies now and the one in which battery `b` lies now. If they are different crates, a small crane lifts them, and the **strongest battery of each** drives it. Afterwards it holds half of its charge, rounded down. Both batteries go back, and all batteries of the two crates come into one.',
    'Return one number for each entry: the charge of the strongest battery in the new crate. If `a` and `b` lie in the same crate already, nothing is lifted and no battery is used. The number is -1 then.',
  ],
  call: {
    name: 'strongestAfterJoins',
    takes: {
      charges: { type: 'int[]', label: 'Charge of each battery', min: 0, max: 1000000000, least: 2, upTo: 150000, most: 7 },
      joins: { type: 'int[][]', label: 'Batteries whose crates join', min: 0, max: 149999, least: 1, upTo: 150000, most: 7 },
    },
    gives: 'int[]',
    valid: ({ charges, joins }) => (joins.some((p) => p.length !== 2) ? 'Each join names two batteries.' : joins.some(([a, b]) => a >= charges.length || b >= charges.length) ? `There are ${charges.length} batteries, and the last one has the number ${charges.length - 1}.` : undefined),
  },
  examples: [
    { in: { charges: [20, 7, 26, 30, 5, 18], joins: [[0, 2], [3, 1], [1, 0], [2, 3], [4, 5], [5, 2]] }, out: [13, 15, 10, -1, 9, 7], why: 'The third join is the interesting one. The crates hold 10, 13 and 15, 3. The 15 and the 13 are used and become 7 and 6, so now the 10 is the strongest. After that batteries 2 and 3 lie in the same crate.' },
    { in: { charges: [40, 36, 9], joins: [[0, 1], [2, 1]] }, out: [20, 18], why: 'First 40 and 36 become 20 and 18. Then the 20 and the 9 are used. The 18 lies in the same crate as the 20 and is not touched, so it is the strongest in the end.' },
    { in: { charges: [1, 6, 1], joins: [[2, 2], [0, 2], [0, 1]] }, out: [-1, 0, 3], why: 'A battery always lies in the same crate as itself. Half of 1, rounded down, is 0.' },
  ],
  limits: [
    { is: '2 to 150,000 batteries with 0 to 1,000,000,000 units', so: 'A crate can get so large that looking through it for every join takes billions of looks.' },
    { is: '1 to 150,000 joins', so: 'At most 149,999 of them really join two crates. All others are answered with -1.' },
  ],
  hints: [
    'There are two questions in each join: in which crate does this battery lie, and which battery is the strongest there. They need different structures.',
    'A heap knows its strongest battery. But two heaps in lists cannot be put together quickly. What would it cost if always the smaller one were emptied into the larger one?',
    'A heap does not have to be a full tree. Draw two trees with the strongest on top and join them only along their right edges. What keeps these edges short?',
  ],
  asks: {
    views: { joins: { type: 'row', label: 'joins' }, crates: { type: 'grid', label: 'charges in each crate' }, answer: { type: 'row', label: 'strongest afterwards' } },
    *steps({ charges, joins }) {
      charges = [...charges]
      const crates = charges.map((_, i) => [i]), answer = []
      const where = (i) => crates.findIndex((c) => c.includes(i)), best = (c) => crates[c].reduce((p, q) => (charges[q] > charges[p] ? q : p))
      yield { say: `${charges.length} batteries, each in a crate of its own. \`joins\` names two batteries whose crates are poured together.`, joins: pairRow(joins), crates: rowsOf(crates, charges), answer: { cells: [] } }
      for (const [k, [a, b]] of joins.entries()) {
        const x = where(a), y = where(b)
        if (x === y) {
          answer.push(-1)
          yield { say: `Batteries ${a} and ${b} lie in the same crate already. No battery is used, and the number is -1.`, joins: pairRow(joins, { now: [k] }), crates: rowsOf(crates, charges, (_, i) => (i === a || i === b) && 'bad'), answer: { cells: [...answer], tone: { now: [k] } } }
          continue
        }
        const p = best(x), q = best(y), old = [charges[p], charges[q]]
        charges[p] >>= 1
        charges[q] >>= 1
        crates[x].push(...crates[y])
        crates[y] = []
        const top = best(x)
        answer.push(charges[top])
        yield { say: `The strongest two are used: ${old[0]} becomes ${charges[p]}, ${old[1]} becomes ${charges[q]}. ${top === p || top === q ? `In the new crate ${charges[top]} is the most.` : `Now the ${charges[top]} is the strongest, and it was not used.`}`, joins: pairRow(joins, { now: [k] }), crates: rowsOf(crates, charges, (_, i) => (i === top ? 'good' : (i === p || i === q) && 'now')), answer: { cells: [...answer], tone: { now: [k] } } }
      }
    },
  },
  hidden: [
    { name: 'Two empty batteries', in: { charges: [0, 0], joins: [[1, 0], [0, 1]] }, breaks: 'Taking 0 for a crate without batteries. The first join is a real one, the second is not.' },
    { name: 'Twice the same pair', in: { charges: [90, 4, 8], joins: [[0, 1], [1, 0], [0, 2]] }, breaks: 'Using the strongest battery although nothing is lifted. The 45 must still be there for the last join.', catches: ['Uses a battery also when nothing is lifted'] },
    { name: 'An odd charge', in: { charges: [5, 0], joins: [[0, 1]] }, breaks: 'Rounding up. Half of 5 is 2 here.', catches: ['Rounds the half up'] },
    { name: 'The second crate pays as well', in: { charges: [3, 50], joins: [[0, 1]] }, breaks: 'Halving only the battery of the first crate. The 50 becomes 25.', catches: ['Halves only the strongest of the first crate'] },
    { name: 'A third one is the strongest', in: { charges: [16, 15, 8], joins: [[0, 1], [0, 2], [1, 2], [2, 2]] }, breaks: 'Comparing only the two batteries that were just used. After the second join they hold 4 and 4, and the third one holds 7.', catches: ['Compares only the two that were just used', 'Leaves the used battery on top'] },
    { name: 'The two strongest in one crate', in: { charges: [60, 50, 2], joins: [[0, 1], [2, 0]] }, breaks: 'Pouring first and then halving the two strongest. Both 30 and 25 lie in the same crate, and only one of them is used.', catches: ['Pours first and then halves the two strongest'] },
    { name: 'Battery by its crate', in: { charges: [9, 12, 7, 31], joins: [[0, 1], [2, 3], [3, 1], [0, 2]] }, breaks: 'Moving only the battery that is named. After the third join all four lie in one crate, so the last one is a -1.', catches: ['Moves only the battery that is named'] },
    { name: 'The same one again and again', in: { charges: [1000000000, 1, 1, 1, 1, 1], joins: [[0, 1], [2, 0], [0, 3], [4, 0], [5, 4]] }, breaks: 'Halving each battery only once. The first one is still the strongest every time.', catches: ['Halves only the strongest of the first crate', 'Moves only the battery that is named'] },
    { name: 'Equal charges', in: { charges: [8, 8, 8, 8], joins: [[0, 1], [2, 3], [0, 3], [1, 2]] }, breaks: 'Halving all batteries that are equally strong. Only one of each crate drives the crane.', catches: ['Leaves the used battery on top', 'Moves only the battery that is named'] },
    { name: 'Largest size, by chance', size: 150000, make: (r, n) => ({ charges: r.ints(n, 0, 1000000000), joins: range(0, n).map(() => [r.int(0, n - 1), r.int(0, n - 1)]) }), breaks: 'Looking through a whole crate for its strongest battery. Soon most of the batteries lie in one large crate.', catches: ['lists-that-are-searched', 'Uses a battery also when nothing is lifted', 'Compares only the two that were just used'] },
    { name: 'Largest size, one large crate', size: 150000, make: (r, n) => ({ charges: r.ints(n, 500000000, 1000000000), joins: range(1, n).map((i) => [i, 0]) }), breaks: 'Emptying the crate that is named second, without asking which one is larger. That moves 11 billion batteries.', catches: ['lists-that-are-searched', 'Halves only the strongest of the first crate'] },
    { name: 'Largest size, all equally weak', size: 150000, make: (r, n) => ({ charges: Array(n).fill(0), joins: range(1, n).map((i) => [0, i]) }), want: ({ joins }) => joins.map(() => 0), breaks: 'A tree that never changes its sides. Then all 150,000 batteries hang on one long right edge, and recursion gets too deep.', catches: ['lists-that-are-searched'] },
    { name: 'Largest size, in rounds', size: 150000, make: (r, n) => { const joins = inRounds(n); return { charges: r.ints(n, 0, 1000000000), joins: [...joins, ...range(0, n - joins.length).map(() => [0, n - 1])] } }, breaks: 'Small mistakes that grow. Pairs become fours, fours become eights, and every battery changes its crate 17 times.', catches: ['Leaves the used battery on top', 'Pours first and then halves the two strongest'] },
    { name: 'Largest size, a chain of names', size: 150000, make: (r, n) => ({ charges: r.ints(n, 0, 1000000000), joins: [...range(0, n >> 1).map((i) => [i + 1, i]), ...range(0, n - (n >> 1)).map(() => [0, r.int(0, n >> 1)])] }), breaks: 'Walking from crate to crate through 75,000 old names. Somebody who never shortens this way walks it 75,000 times.', catches: ['lists-that-are-searched'] },
  ],
  random(r, n = r.int(2, 7)) {
    const last = n > 7 ? 1000000000 : r.pick([9, 40, 99])
    return { charges: r.ints(n, 0, last), joins: range(0, n > 7 ? n : r.int(1, 7)).map(() => [r.int(0, n - 1), r.int(0, n - 1)]) }
  },
  worst(n) {
    const h = Math.max(1, n >> 1)
    return { charges: range(0, n).map((i) => 1000000000 - ((i * 7919) % 1000003)), joins: [...inRounds(h), ...range(h, n).map((i) => [i, 0])] }
  },

  approaches: [
    {
      id: 'lists-that-are-searched',
      name: 'A list for each crate, and search it',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each join looks through both crates and moves the second one. With up to 150,000 batteries in a crate and as many joins that makes billions of looks.',
      idea: [
        'Keep a list of its batteries for every crate, and for every battery the number of its crate.',
        'For a join walk through both lists and find the strongest battery of each. Halve the two, move the batteries of the second crate behind those of the first, and write down their new crate. Then walk through the joined list for the answer.',
      ],
      right: 'It does by hand what the task describes, in the same order. Each battery knows its crate at any time, because every battery that moves gets the new number. So the two crates are the right ones, and a search that sees all batteries cannot miss the strongest.',
      use: 'To check a faster way on small inputs, or for some hundred batteries.',
      views: { joins: { type: 'row', label: 'joins' }, crates: { type: 'grid', label: 'charges in each crate' }, answer: { type: 'row', label: 'answer' } },
      *steps({ charges, joins }) {
        charges = [...charges]
        const crates = charges.map((_, i) => [i]), where = charges.map((_, i) => i), answer = []
        const best = (c) => crates[c].reduce((p, q) => (charges[q] > charges[p] ? q : p))
        yield { at: 'begin', say: `Every battery begins in a crate of its own, and the crate gets its number.`, vars: {}, joins: pairRow(joins), crates: rowsOf(crates, charges), answer: { cells: [] } }
        for (const [k, [a, b]] of joins.entries()) {
          const x = where[a], y = where[b]
          if (x === y) {
            answer.push(-1)
            yield { at: ['where', 'same'], say: `Batteries ${a} and ${b}: both are in crate ${x}. Write down -1 and touch nothing.`, vars: { x, y }, joins: pairRow(joins, { now: [k] }), crates: rowsOf(crates, charges, (c) => c === x && 'bad'), answer: { cells: [...answer], tone: { now: [k] } } }
            continue
          }
          const p = best(x), q = best(y), seen = crates[x].length + crates[y].length
          yield { at: ['where', 'search'], say: `Battery ${a} is in crate ${x}, battery ${b} in crate ${y}. Looking through ${seen} batteries gives ${charges[p]} and ${charges[q]} as the strongest.`, vars: { x, y }, joins: pairRow(joins, { now: [k] }), crates: rowsOf(crates, charges, (c, i) => (i === p || i === q ? 'now' : (c === x || c === y) && 'pair')), answer: { cells: [...answer] } }
          charges[p] >>= 1
          charges[q] >>= 1
          for (const i of crates[y]) { where[i] = x; crates[x].push(i) }
          const moved = crates[y].length
          crates[y] = []
          const top = best(x)
          answer.push(charges[top])
          yield { at: ['half', 'move', 'again'], say: `They keep ${charges[p]} and ${charges[q]}. ${many(moved, 'battery').replace('batterys', 'batteries')} ${moved === 1 ? 'moves' : 'move'} to crate ${x}, and a new search finds ${charges[top]}.`, vars: { x, y }, joins: pairRow(joins, { now: [k] }), crates: rowsOf(crates, charges, (_, i) => i === top && 'good'), answer: { cells: [...answer], tone: { now: [k] } } }
        }
        yield { at: 'end', say: 'One number for each join, and the answer is complete.', vars: {}, joins: pairRow(joins), crates: rowsOf(crates, charges), answer: { cells: [...answer], tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def strongest_after_joins(charges, joins):
    crates = [[i] for i in range(len(charges))]          #@ begin
    where = list(range(len(charges)))                    #@ begin
    answer = []

    def strongest(crate):
        best = crate[0]                                  #@ search again
        for i in crate:                                  #@ search again
            if charges[i] > charges[best]:               #@ search again
                best = i                                 #@ search again
        return best                                      #@ search again

    for a, b in joins:
        x, y = where[a], where[b]                        #@ where
        if x == y:                                       #@ where
            answer.append(-1)                            #@ same
            continue
        for used in (strongest(crates[x]), strongest(crates[y])):   #@ search
            charges[used] //= 2                          #@ half
        for i in crates[y]:                              #@ move
            where[i] = x                                 #@ move
            crates[x].append(i)                          #@ move
        crates[y] = []                                   #@ move
        answer.append(charges[strongest(crates[x])])     #@ again
    return answer                                        #@ end
`,
        js: `
function strongestAfterJoins(charges, joins) {
  const crates = charges.map((_, i) => [i]);             //@ begin
  const where = charges.map((_, i) => i);                //@ begin
  const answer = [];
  for (const [a, b] of joins) {
    const x = where[a], y = where[b];                    //@ where
    if (x === y) {                                       //@ where
      answer.push(-1);                                   //@ same
      continue;
    }
    const p = strongest(crates[x]), q = strongest(crates[y]);   //@ search
    charges[p] >>= 1;                                    //@ half
    charges[q] >>= 1;                                    //@ half
    for (const i of crates[y]) {                         //@ move
      where[i] = x;                                      //@ move
      crates[x].push(i);                                 //@ move
    }
    crates[y] = [];                                      //@ move
    answer.push(charges[strongest(crates[x])]);          //@ again
  }
  return answer;                                         //@ end

  function strongest(crate) {
    let best = crate[0];                                 //@ search again
    for (const i of crate) {                             //@ search again
      if (charges[i] > charges[best]) best = i;          //@ search again
    }
    return best;                                         //@ search again
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] strongestAfterJoins(int[] charges, int[][] joins) {
    int n = charges.length;
    List<List<Integer>> crates = new ArrayList<>();      //@ begin
    int[] where = new int[n], answer = new int[joins.length];   //@ begin
    for (int i = 0; i < n; i++) {                        //@ begin
      crates.add(new ArrayList<>(List.of(i)));           //@ begin
      where[i] = i;                                      //@ begin
    }
    for (int k = 0; k < joins.length; k++) {
      int x = where[joins[k][0]], y = where[joins[k][1]];   //@ where
      if (x == y) {                                      //@ where
        answer[k] = -1;                                  //@ same
        continue;
      }
      int p = strongest(crates.get(x), charges);         //@ search
      int q = strongest(crates.get(y), charges);         //@ search
      charges[p] /= 2;                                   //@ half
      charges[q] /= 2;                                   //@ half
      for (int i : crates.get(y)) where[i] = x;          //@ move
      crates.get(x).addAll(crates.get(y));               //@ move
      crates.set(y, new ArrayList<>());                  //@ move
      answer[k] = charges[strongest(crates.get(x), charges)];   //@ again
    }
    return answer;                                       //@ end
  }

  static int strongest(List<Integer> crate, int[] charges) {
    int best = crate.get(0);                             //@ search again
    for (int i : crate) {                                //@ search again
      if (charges[i] > charges[best]) best = i;          //@ search again
    }
    return best;                                         //@ search again
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

static int strongest(const vector<int>& crate, const vector<int>& charges) {
  int best = crate[0];                                   //@ search again
  for (int i : crate) {                                  //@ search again
    if (charges[i] > charges[best]) best = i;            //@ search again
  }
  return best;                                           //@ search again
}

vector<int> strongestAfterJoins(vector<int> charges, const vector<vector<int>>& joins) {
  int n = charges.size();
  vector<vector<int>> crates(n);                         //@ begin
  vector<int> where(n), answer;                          //@ begin
  for (int i = 0; i < n; i++) {                          //@ begin
    crates[i] = {i};                                     //@ begin
    where[i] = i;                                        //@ begin
  }
  for (const auto& join : joins) {
    int x = where[join[0]], y = where[join[1]];          //@ where
    if (x == y) {                                        //@ where
      answer.push_back(-1);                              //@ same
      continue;
    }
    int p = strongest(crates[x], charges), q = strongest(crates[y], charges);   //@ search
    charges[p] /= 2;                                     //@ half
    charges[q] /= 2;                                     //@ half
    for (int i : crates[y]) {                            //@ move
      where[i] = x;                                      //@ move
      crates[x].push_back(i);                            //@ move
    }
    crates[y].clear();                                   //@ move
    answer.push_back(charges[strongest(crates[x], charges)]);   //@ again
  }
  return answer;                                         //@ end
}
`,
      },
    },
    {
      id: 'pour-the-smaller-into-the-larger',
      name: 'A heap for each crate, the smaller one is emptied',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'A battery only moves into a crate at least twice as large as its old one, so at most 17 times. Each move costs up to 17 levels in the heap.',
      idea: [
        'Give each crate a heap with the strongest battery on top. Then the strongest is found at once, and after halving it sinks to its place.',
        'Two heaps in lists cannot be tied together, so one of them has to be emptied into the other, battery by battery. Always empty the **smaller** one.',
        'Which crate a battery lies in is a question of its own. Each crate that was emptied remembers into which one it went, and whoever asks follows these notes and shortens them on the way.',
      ],
      right: 'The top of a heap is always its strongest battery, also after one value has sunk or some have been added. So the two right batteries are halved, and the top of the joined heap is the answer. The moves stay few because of the sizes: whoever moves finds itself in a crate at least twice as large, and doubling from 1 to 150,000 works 17 times at most.',
      use: 'The way to begin with. It needs only the heap of the library, and it is quick enough for most tasks with groups that grow together.',
      views: { joins: { type: 'row', label: 'joins' }, crates: { type: 'tree', label: 'one heap for each crate' }, answer: { type: 'row', label: 'answer' } },
      *steps({ charges, joins }) {
        const n = charges.length, heaps = charges.map((_, i) => [i]), crate = range(0, n), answer = [], now = [...charges]
        const find = (x) => { while (crate[x] !== x) x = crate[x] = crate[crate[x]]; return x }
        const sink = (h) => { for (let i = 0; ;) { let m = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < h.length && now[h[k]] > now[h[m]]) m = k; if (m === i) return; [h[i], h[m]] = [h[m], h[i]]; i = m } }
        const rise = (h, x) => { let i = h.push(x) - 1; for (; i && now[h[i]] > now[h[(i - 1) >> 1]]; i = (i - 1) >> 1) [h[i], h[(i - 1) >> 1]] = [h[(i - 1) >> 1], h[i]] }
        const draw = (tone) => {
          const kids = range(0, n).map(() => [null, null])
          for (const h of heaps) h.forEach((x, i) => { kids[x] = [h[2 * i + 1] ?? null, h[2 * i + 2] ?? null] })
          return { cells: [...now], kids, root: heaps.filter((h) => h.length).map((h) => h[0]), tone }
        }
        yield { at: 'begin', say: 'Every crate gets a heap. At first there is one battery in each.', vars: {}, joins: pairRow(joins), crates: draw({}), answer: { cells: [] } }
        for (const [k, [a, b]] of joins.entries()) {
          let x = find(a), y = find(b)
          if (x === y) {
            answer.push(-1)
            yield { at: ['find', 'same'], say: `Batteries ${a} and ${b} lead to the same heap. Write down -1.`, vars: {}, joins: pairRow(joins, { now: [k] }), crates: draw({ bad: heaps[x] }), answer: { cells: [...answer], tone: { now: [k] } } }
            continue
          }
          const tops = [heaps[x][0], heaps[y][0]], old = tops.map((i) => now[i])
          for (const c of [x, y]) { now[heaps[c][0]] >>= 1; sink(heaps[c]) }
          yield { at: ['find', 'half'], say: `The two tops are halved: ${old[0]} becomes ${now[tops[0]]}, ${old[1]} becomes ${now[tops[1]]}. ${heaps[x][0] !== tops[0] || heaps[y][0] !== tops[1] ? 'A stronger one takes the top.' : 'Both stay on top.'}`, vars: {}, joins: pairRow(joins, { now: [k] }), crates: draw({ now: tops, pair: [...heaps[x], ...heaps[y]].filter((i) => !tops.includes(i)) }), answer: { cells: [...answer] } }
          if (heaps[x].length < heaps[y].length) [x, y] = [y, x]
          const moving = heaps[y], sizes = [heaps[x].length, moving.length]
          for (const i of moving) rise(heaps[x], i)
          heaps[y] = []
          crate[y] = x
          answer.push(now[heaps[x][0]])
          yield { at: ['smaller', 'pour', 'write'], say: `${sizes[0] === sizes[1] ? `Both heaps have ${many(sizes[0], 'battery').replace('batterys', 'batteries')}, so either may be emptied` : `The heap with ${sizes[1]} goes into the one with ${sizes[0]}`}. On top is ${now[heaps[x][0]]}.`, vars: {}, joins: pairRow(joins, { now: [k] }), crates: draw({ now: moving.filter((i) => i !== heaps[x][0]), good: [heaps[x][0]] }), answer: { cells: [...answer], tone: { now: [k] } } }
        }
        yield { at: 'end', say: 'All joins are done. A battery moved only when its crate was the smaller one.', vars: {}, joins: pairRow(joins), crates: draw({}), answer: { cells: [...answer], tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
from heapq import heappush, heapreplace

def strongest_after_joins(charges, joins):
    heaps = [[-charge] for charge in charges]            #@ begin
    crate = list(range(len(charges)))                    #@ begin
    answer = []

    def find(x):
        while crate[x] != x:                             #@ find
            crate[x] = crate[crate[x]]
            x = crate[x]
        return x                                         #@ find

    for a, b in joins:
        x, y = find(a), find(b)                          #@ find
        if x == y:                                       #@ find
            answer.append(-1)                            #@ same
            continue
        for heap in (heaps[x], heaps[y]):                #@ half
            heapreplace(heap, -(-heap[0] // 2))          #@ half
        if len(heaps[x]) < len(heaps[y]):                #@ smaller
            x, y = y, x
        for charge in heaps[y]:                          #@ pour
            heappush(heaps[x], charge)                   #@ pour
        heaps[y] = []                                    #@ pour
        crate[y] = x                                     #@ pour
        answer.append(-heaps[x][0])                      #@ write
    return answer                                        #@ end
`,
        js: `
function strongestAfterJoins(charges, joins) {
  const heaps = charges.map((charge) => [charge]);       //@ begin
  const crate = charges.map((_, i) => i);                //@ begin
  const answer = [];
  for (const [a, b] of joins) {
    let x = find(a), y = find(b);                        //@ find
    if (x === y) {                                       //@ find
      answer.push(-1);                                   //@ same
      continue;
    }
    for (const heap of [heaps[x], heaps[y]]) sink(heap, heap[0] >> 1);   //@ half
    if (heaps[x].length < heaps[y].length) [x, y] = [y, x];   //@ smaller
    for (const charge of heaps[y]) add(heaps[x], charge);   //@ pour
    heaps[y] = [];                                       //@ pour
    crate[y] = x;                                        //@ pour
    answer.push(heaps[x][0]);                            //@ write
  }
  return answer;                                         //@ end

  function find(x) {
    while (crate[x] !== x) x = crate[x] = crate[crate[x]];   //@ find
    return x;                                            //@ find
  }
}

function add(heap, x) {
  let i = heap.push(x) - 1;
  for (; i > 0 && heap[(i - 1) >> 1] < x; i = (i - 1) >> 1) heap[i] = heap[(i - 1) >> 1];
  heap[i] = x;
}

function sink(heap, x) {
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (heap[child] <= x) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = x;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] strongestAfterJoins(int[] charges, int[][] joins) {
    int n = charges.length;
    List<PriorityQueue<Integer>> heaps = new ArrayList<>();   //@ begin
    int[] crate = new int[n], answer = new int[joins.length];   //@ begin
    for (int i = 0; i < n; i++) {                        //@ begin
      heaps.add(new PriorityQueue<>(1, Collections.reverseOrder()));   //@ begin
      heaps.get(i).add(charges[i]);                      //@ begin
      crate[i] = i;                                      //@ begin
    }
    for (int k = 0; k < joins.length; k++) {
      int x = find(crate, joins[k][0]), y = find(crate, joins[k][1]);   //@ find
      if (x == y) {                                      //@ find
        answer[k] = -1;                                  //@ same
        continue;
      }
      heaps.get(x).add(heaps.get(x).poll() / 2);         //@ half
      heaps.get(y).add(heaps.get(y).poll() / 2);         //@ half
      if (heaps.get(x).size() < heaps.get(y).size()) {   //@ smaller
        int other = x;
        x = y;
        y = other;
      }
      for (int charge : heaps.get(y)) heaps.get(x).add(charge);   //@ pour
      heaps.set(y, null);                                //@ pour
      crate[y] = x;                                      //@ pour
      answer[k] = heaps.get(x).peek();                   //@ write
    }
    return answer;                                       //@ end
  }

  static int find(int[] crate, int x) {
    while (crate[x] != x) {                              //@ find
      crate[x] = crate[crate[x]];
      x = crate[x];
    }
    return x;                                            //@ find
  }
}
`,
        cpp: `
#include <numeric>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

static int find(vector<int>& crate, int x) {
  while (crate[x] != x) x = crate[x] = crate[crate[x]];  //@ find
  return x;                                              //@ find
}

vector<int> strongestAfterJoins(vector<int> charges, const vector<vector<int>>& joins) {
  int n = charges.size();
  vector<priority_queue<int>> heaps(n);                  //@ begin
  vector<int> crate(n), answer;                          //@ begin
  iota(crate.begin(), crate.end(), 0);                   //@ begin
  for (int i = 0; i < n; i++) heaps[i].push(charges[i]);   //@ begin
  for (const auto& join : joins) {
    int x = find(crate, join[0]), y = find(crate, join[1]);   //@ find
    if (x == y) {                                        //@ find
      answer.push_back(-1);                              //@ same
      continue;
    }
    for (int c : {x, y}) {                               //@ half
      int half = heaps[c].top() / 2;                     //@ half
      heaps[c].pop();                                    //@ half
      heaps[c].push(half);                               //@ half
    }
    if (heaps[x].size() < heaps[y].size()) swap(x, y);   //@ smaller
    while (!heaps[y].empty()) {                          //@ pour
      heaps[x].push(heaps[y].top());                     //@ pour
      heaps[y].pop();                                    //@ pour
    }
    crate[y] = x;                                        //@ pour
    answer.push_back(heaps[x].top());                    //@ write
  }
  return answer;                                         //@ end
}
`,
      },
    },
    {
      id: 'trees-that-close-like-a-zip',
      name: 'Trees that close like a zip on the right',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'A join closes at most five zips, and each has at most 17 batteries on either side. No battery that hangs further left is touched.',
      idea: [
        'Build the heap as a tree of batteries that point to each other. The strongest is on top, and below each one hang a left and a right part with weaker ones.',
        'Two such trees are joined along their right edges, like a zip: the stronger top stays on top, and its right part is joined with the other tree in the same way. All left parts stay as they are.',
        'So the right edges have to be short. `edge` holds for each battery how long the right edge below it is. On the way back up, if the right side has become longer than the left one, the two sides change places.',
        'Taking the top off is the same work: its two parts are zipped together. Then it comes back with half its charge as a tree of one.',
      ],
      right: 'The stronger of two tops is the strongest of all, and by the same reason the order is right all the way down. Changing sides does not disturb it, since left and right have no meaning. If the right part of a battery has an edge of 3, its left part has one of at least 3, and so on all the way down. So a tree with a right edge of r has at least 2^r - 1 batteries, and 150,000 of them allow no more than 17.',
      use: 'When heaps are joined often. It moves nothing, and the same picture also works for heaps of which old versions have to stay.',
      views: { joins: { type: 'row', label: 'joins' }, crates: { type: 'tree', label: 'one tree for each crate' }, answer: { type: 'row', label: 'answer' } },
      *steps({ charges, joins }) {
        const n = charges.length, none = n, now = [...charges], left = Array(n).fill(none), right = Array(n).fill(none), edge = [...Array(n).fill(1), 0]
        const crate = range(0, n), top = range(0, n), answer = []
        let turned = []
        const find = (x) => { while (crate[x] !== x) x = crate[x] = crate[crate[x]]; return x }
        const meld = (a, b) => {
          if (a === none) return b
          if (b === none) return a
          if (now[b] > now[a]) [a, b] = [b, a]
          right[a] = meld(right[a], b)
          if (edge[left[a]] < edge[right[a]]) { [left[a], right[a]] = [right[a], left[a]]; turned.push(a) }
          edge[a] = edge[right[a]] + 1
          return a
        }
        const use = (x) => { const rest = meld(left[x], right[x]); left[x] = right[x] = none; edge[x] = 1; now[x] >>= 1; return meld(rest, x) }
        const edgeOf = (x) => { const way = []; for (; x !== none; x = right[x]) way.push(x); return way }
        const draw = (tone) => ({ cells: [...now], kids: range(0, n).map((i) => [left[i], right[i]].map((k) => (k === none ? null : k))), root: range(0, n).filter((c) => crate[c] === c).map((c) => top[c]), tone })
        yield { at: 'begin', say: 'Each battery is a tree of its own, with nothing on its left and nothing on its right.', vars: {}, joins: pairRow(joins), crates: draw({}), answer: { cells: [] } }
        for (const [k, [a, b]] of joins.entries()) {
          const x = find(a), y = find(b)
          if (x === y) {
            answer.push(-1)
            yield { at: ['find', 'same'], say: `Batteries ${a} and ${b} hang in the same tree. Write down -1.`, vars: {}, joins: pairRow(joins, { now: [k] }), crates: draw({ bad: [...new Set([a, b])] }), answer: { cells: [...answer], tone: { now: [k] } } }
            continue
          }
          const tops = [top[x], top[y]], old = tops.map((i) => now[i])
          top[x] = use(top[x])
          top[y] = use(top[y])
          const edges = [edgeOf(top[x]), edgeOf(top[y])]
          yield { at: ['find', 'use'], say: `${old[0]} becomes ${now[tops[0]]} and ${old[1]} becomes ${now[tops[1]]}. ${now[top[x]] === now[tops[0]] && now[top[y]] === now[tops[1]] ? 'Both stay on top.' : 'They sink in their trees.'} ${answer.length ? `The right edges are ${edges.map((e) => e.map((i) => now[i]).join(', ')).join(' and ')}.` : 'The coloured right edges are the two sides of the zip.'}`, vars: {}, joins: pairRow(joins, { now: [k] }), crates: draw({ now: edges[0], pair: edges[1] }), answer: { cells: [...answer] } }
          turned = []
          const order = edges.flat().sort((p, q) => now[q] - now[p])
          top[x] = meld(top[x], top[y])
          crate[y] = x
          answer.push(now[top[x]])
          yield { at: ['zip', 'write'], say: `The zip closes from the top, the stronger one first: ${order.map((i) => now[i]).join(', ')}. ${turned.length ? `Below ${turned.map((i) => now[i]).join(' and ')} the longer right side moves to the left.` : 'No side has to change.'}`, vars: {}, joins: pairRow(joins, { now: [k] }), crates: draw({ good: [top[x]], now: order.filter((i) => i !== top[x]) }), answer: { cells: [...answer], tone: { now: [k] } } }
        }
        yield { at: 'end', say: 'Only batteries on right edges were ever touched. Whatever hung on the left came along by itself.', vars: {}, joins: pairRow(joins), crates: draw({}), answer: { cells: [...answer], tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def strongest_after_joins(charges, joins):
    none = len(charges)                                  #@ begin
    left, right = [none] * none, [none] * none           #@ begin
    edge = [1] * none + [0]                              #@ begin
    crate, top = list(range(none)), list(range(none))    #@ begin
    answer = []

    def find(x):
        while crate[x] != x:                             #@ find
            crate[x] = crate[crate[x]]
            x = crate[x]
        return x                                         #@ find

    def use(x):
        rest = meld(left[x], right[x])                   #@ use
        left[x] = right[x] = none                        #@ use
        edge[x] = 1                                      #@ use
        charges[x] //= 2                                 #@ use
        return meld(rest, x)                             #@ use

    def meld(a, b):
        if a == none:                                    #@ zip
            return b
        if b == none:                                    #@ zip
            return a
        if charges[b] > charges[a]:                      #@ zip
            a, b = b, a
        right[a] = meld(right[a], b)                     #@ zip
        if edge[left[a]] < edge[right[a]]:               #@ zip
            left[a], right[a] = right[a], left[a]
        edge[a] = edge[right[a]] + 1                     #@ zip
        return a                                         #@ zip

    for a, b in joins:
        x, y = find(a), find(b)                          #@ find
        if x == y:                                       #@ find
            answer.append(-1)                            #@ same
            continue
        top[x], top[y] = use(top[x]), use(top[y])        #@ use
        top[x] = meld(top[x], top[y])                    #@ zip
        crate[y] = x                                     #@ write
        answer.append(charges[top[x]])                   #@ write
    return answer                                        #@ end
`,
        js: `
function strongestAfterJoins(charges, joins) {
  const none = charges.length, answer = [];              //@ begin
  const left = Array(none).fill(none), right = Array(none).fill(none);   //@ begin
  const edge = [...Array(none).fill(1), 0];              //@ begin
  const crate = charges.map((_, i) => i), top = charges.map((_, i) => i);   //@ begin
  for (const [a, b] of joins) {
    const x = find(a), y = find(b);                      //@ find
    if (x === y) {                                       //@ find
      answer.push(-1);                                   //@ same
      continue;
    }
    top[x] = use(top[x]);                                //@ use
    top[y] = use(top[y]);                                //@ use
    top[x] = meld(top[x], top[y]);                       //@ zip
    crate[y] = x;                                        //@ write
    answer.push(charges[top[x]]);                        //@ write
  }
  return answer;                                         //@ end

  function find(x) {
    while (crate[x] !== x) x = crate[x] = crate[crate[x]];   //@ find
    return x;                                            //@ find
  }

  function use(x) {
    const rest = meld(left[x], right[x]);                //@ use
    left[x] = right[x] = none;                           //@ use
    edge[x] = 1;                                         //@ use
    charges[x] >>= 1;                                    //@ use
    return meld(rest, x);                                //@ use
  }

  function meld(a, b) {
    if (a === none) return b;                            //@ zip
    if (b === none) return a;                            //@ zip
    if (charges[b] > charges[a]) [a, b] = [b, a];        //@ zip
    right[a] = meld(right[a], b);                        //@ zip
    if (edge[left[a]] < edge[right[a]]) [left[a], right[a]] = [right[a], left[a]];   //@ zip
    edge[a] = edge[right[a]] + 1;                        //@ zip
    return a;                                            //@ zip
  }
}
`,
        java: `
class Solution {
  static int none;
  static int[] charges, left, right, edge, crate;

  static int[] strongestAfterJoins(int[] given, int[][] joins) {
    charges = given;                                     //@ begin
    none = charges.length;                               //@ begin
    left = new int[none];                                //@ begin
    right = new int[none];                               //@ begin
    edge = new int[none + 1];                            //@ begin
    crate = new int[none];                               //@ begin
    int[] top = new int[none], answer = new int[joins.length];   //@ begin
    for (int i = 0; i < none; i++) {                     //@ begin
      left[i] = right[i] = none;                         //@ begin
      edge[i] = 1;                                       //@ begin
      crate[i] = top[i] = i;                             //@ begin
    }
    for (int k = 0; k < joins.length; k++) {
      int x = find(joins[k][0]), y = find(joins[k][1]);  //@ find
      if (x == y) {                                      //@ find
        answer[k] = -1;                                  //@ same
        continue;
      }
      top[x] = use(top[x]);                              //@ use
      top[y] = use(top[y]);                              //@ use
      top[x] = meld(top[x], top[y]);                     //@ zip
      crate[y] = x;                                      //@ write
      answer[k] = charges[top[x]];                       //@ write
    }
    return answer;                                       //@ end
  }

  static int find(int x) {
    while (crate[x] != x) {                              //@ find
      crate[x] = crate[crate[x]];
      x = crate[x];
    }
    return x;                                            //@ find
  }

  static int use(int x) {
    int rest = meld(left[x], right[x]);                  //@ use
    left[x] = right[x] = none;                           //@ use
    edge[x] = 1;                                         //@ use
    charges[x] /= 2;                                     //@ use
    return meld(rest, x);                                //@ use
  }

  static int meld(int a, int b) {
    if (a == none) return b;                             //@ zip
    if (b == none) return a;                             //@ zip
    if (charges[b] > charges[a]) return meld(b, a);      //@ zip
    int below = meld(right[a], b);                       //@ zip
    boolean longer = edge[left[a]] < edge[below];        //@ zip
    right[a] = longer ? left[a] : below;                 //@ zip
    if (longer) left[a] = below;                         //@ zip
    edge[a] = edge[right[a]] + 1;                        //@ zip
    return a;                                            //@ zip
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

static int none;
static vector<int> charge, lft, rgt, edge, crate;

static int find(int x) {
  while (crate[x] != x) x = crate[x] = crate[crate[x]];  //@ find
  return x;                                              //@ find
}

static int meld(int a, int b) {
  if (a == none) return b;                               //@ zip
  if (b == none) return a;                               //@ zip
  if (charge[b] > charge[a]) swap(a, b);                 //@ zip
  rgt[a] = meld(rgt[a], b);                              //@ zip
  if (edge[lft[a]] < edge[rgt[a]]) swap(lft[a], rgt[a]);   //@ zip
  edge[a] = edge[rgt[a]] + 1;                            //@ zip
  return a;                                              //@ zip
}

static int use(int x) {
  int rest = meld(lft[x], rgt[x]);                       //@ use
  lft[x] = rgt[x] = none;                                //@ use
  edge[x] = 1;                                           //@ use
  charge[x] /= 2;                                        //@ use
  return meld(rest, x);                                  //@ use
}

vector<int> strongestAfterJoins(vector<int> charges, const vector<vector<int>>& joins) {
  charge = charges;                                      //@ begin
  none = charges.size();                                 //@ begin
  lft.assign(none, none);                                //@ begin
  rgt.assign(none, none);                                //@ begin
  edge.assign(none + 1, 1);                              //@ begin
  edge[none] = 0;                                        //@ begin
  crate.resize(none);                                    //@ begin
  iota(crate.begin(), crate.end(), 0);                   //@ begin
  vector<int> top = crate, answer;                       //@ begin
  for (const auto& join : joins) {
    int x = find(join[0]), y = find(join[1]);            //@ find
    if (x == y) {                                        //@ find
      answer.push_back(-1);                              //@ same
      continue;
    }
    top[x] = use(top[x]);                                //@ use
    top[y] = use(top[y]);                                //@ use
    top[x] = meld(top[x], top[y]);                       //@ zip
    crate[y] = x;                                        //@ write
    answer.push_back(charge[top[x]]);                    //@ write
  }
  return answer;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Compares only the two that were just used', js: zip({ put: `    const x = find(a), y = find(b);
    if (x === y) {
      answer.push(-1);
      continue;
    }
    const p = top[x], q = top[y];
    top[x] = meld(use(p), use(q));
    crate[y] = x;
    answer.push(Math.max(charges[p], charges[q]));` }) },
    { name: 'Leaves the used battery on top', js: zip({ sink: 'left[x] = rest;\n    return x;' }) },
    { name: 'Pours first and then halves the two strongest', js: zip({ put: `    const x = find(a), y = find(b);
    if (x === y) {
      answer.push(-1);
      continue;
    }
    let all = meld(top[x], top[y]);
    const rest = meld(left[all], right[all]);
    left[all] = right[all] = none;
    edge[all] = 1;
    charges[all] = charges[all] >> 1;
    top[x] = meld(use(rest), all);
    crate[y] = x;
    answer.push(charges[top[x]]);` }) },
    { name: 'Uses a battery also when nothing is lifted', js: zip({ put: `    const x = find(a), y = find(b);
    if (x === y) {
      top[x] = use(top[x]);
      answer.push(-1);
      continue;
    }
    top[x] = meld(use(top[x]), use(top[y]));
    crate[y] = x;
    answer.push(charges[top[x]]);` }) },
    { name: 'Halves only the strongest of the first crate', js: zip({ put: `    const x = find(a), y = find(b);
    if (x === y) {
      answer.push(-1);
      continue;
    }
    top[x] = meld(use(top[x]), top[y]);
    crate[y] = x;
    answer.push(charges[top[x]]);` }) },
    { name: 'Rounds the half up', js: zip({ half: '- (charges[x] >> 1)' }) },
    {
      name: 'Moves only the battery that is named',
      js: `
function strongestAfterJoins(charges, joins) {
  const where = charges.map((_, i) => i), crates = charges.map((_, i) => [i]);
  const strongest = (crate) => crate.reduce((p, q) => (charges[q] > charges[p] ? q : p));
  return joins.map(([a, b]) => {
    const x = where[a], y = where[b];
    if (x === y) return -1;
    const p = strongest(crates[x]), q = strongest(crates[y]);
    charges[p] >>= 1;
    charges[q] >>= 1;
    crates[y] = crates[y].filter((i) => i !== b);
    crates[x].push(b);
    where[b] = x;
    return charges[strongest(crates[x])];
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the two used batteries', text: 'They were the strongest of their crates before they were used. Halved, both can be weaker than a battery that nobody touched.', wrong: 'Compares only the two that were just used', shows: { charges: [16, 15, 8], joins: [[0, 1], [0, 2]] } },
    { title: 'Halving the top and leaving it there', text: 'The top of a heap has to be the strongest. After halving it has to go down to its place, else the next join uses the wrong battery.', wrong: 'Leaves the used battery on top', shows: { charges: [40, 36, 9], joins: [[0, 1], [2, 1]] } },
    { title: 'Pouring before halving', text: 'The two strongest of the joined crate may both come from the same side. The task takes one from each crate, so halve first.', wrong: 'Pours first and then halves the two strongest', shows: { charges: [60, 50, 2], joins: [[0, 1], [2, 0]] } },
    { title: 'Never changing the sides', text: 'Without the comparison of the two edges the answers are right, but a right edge can hold all batteries. Then every join walks along it, and recursion breaks off at a few thousand calls.' },
    { title: 'Following the tree up to find the crate', text: 'It looks tempting to climb from a battery to the top of its tree. But these trees may be very deep on the left side. Keep the names of the crates apart from the trees, and shorten the way each time.' },
  ],
  questions: [
    { q: 'Is the zip really faster than emptying the smaller crate?', a: 'In theory by one logarithm. In practice the heap of the library is so quick that both take about the same time for 150,000 batteries. The zip wins when a crate has to keep its old versions, or when there is no room to copy.' },
    { q: 'Why may the left side be as deep as it likes?', a: 'Nobody ever walks down there. A join follows right edges only, and taking the top off joins its two parts, which again follows right edges. So a left side with 1,000 levels costs nothing.' },
    { q: 'Could I leave out the numbers in edge?', a: 'Yes, if you change the sides at every battery on the way back, without asking. That is a skew heap. A single join can be slow then, but all joins together still take O(n log n).' },
    { q: 'Which crate gives its number to the new one?', a: 'It does not matter for the answer. Each way to a name is shortened when it is used, so even a long chain of old names is walked only once.' },
  ],
  related: ['build-a-min-heap', 'queue-with-changing-priorities', 'smash-the-two-heaviest', 'double-the-smallest-k-times'],
}
