const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const WORD = ['0', '1', 'and', 'or', 'xor', 'not']
const flipsOf = (n) => `${n} ${n === 1 ? 'switch' : 'switches'}`
// The circuit: the two sides of each place, and all places that are used, from the top down.
function circuit(cells) {
  const kids = cells.map(() => [null, null]), all = []
  let at = 1
  cells.forEach((v, i) => { if (v === null) return; all.push(i); for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return { kids, all, words: cells.map((v) => (v === null ? null : WORD[v])) }
}
const gate = (kind, a, b) => (kind === 2 ? a & b : kind === 3 ? a | b : a ^ b)
// What each box passes on, if the switches stand as in `kinds`.
function signals(kinds, { kids, all }) {
  const now = []
  for (const i of [...all].reverse()) { const [a, b] = kids[i]; now[i] = kinds[i] < 2 ? kinds[i] : kinds[i] === 5 ? 1 - now[a ?? b] : gate(kinds[i], now[a], now[b]) }
  return now
}
// The fewest flips for a large circuit, asked from the top: which boxes are needed with which signal?
function known({ root: cells, wished }) {
  const { kids, all } = circuit(cells), price = []
  for (const i of [...all].reverse()) {
    const [a, b] = kids[i], kind = cells[i]
    price[i] = [0, 1].map((want) => {
      if (kind < 2) return kind === want ? 0 : 1
      if (kind === 5) return price[a ?? b][1 - want]
      let best = Infinity
      for (const x of [0, 1]) for (const y of [0, 1]) if (gate(kind, x, y) === want) best = Math.min(best, price[a][x] + price[b][y])
      return best
    })
  }
  return price[0][wished]
}
// A circuit with n parts, filled level by level. pick(k) gives the part with number k: a switch or a box.
function wired(r, n, pick) {
  const cells = [], waiting = [() => {}]
  let made = 1, open = 1
  for (let k = 0; open > 0; k++) {
    let kind = pick(k)
    const left = n - made
    open--
    if (left && !open && kind < 2) kind = r.int(2, 4)
    if (kind > 1 && left < 2) kind = left ? 5 : r.int(0, 1)
    waiting[k] = kind
    const more = kind < 2 ? 0 : kind === 5 ? 1 : 2
    made += more
    open += more
  }
  // Written down with gaps: each part is followed, one level later, by its two sides.
  cells.push(waiting[0])
  let next = 1
  for (let k = 0; k < waiting.length; k++) {
    const kind = waiting[k]
    if (kind < 2) cells.push(null, null)
    else if (kind === 5) cells.push(...(r.chance(0.5) ? [waiting[next++], null] : [null, waiting[next++]]))
    else cells.push(waiting[next++], waiting[next++])
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}

export default {
  rank: 12012,
  title: 'Fewest turned leaves for the wished result',
  also: ['minimum flips in binary tree to get result', 'fewest switch changes in a logic circuit', 'boolean expression tree flips', 'and or xor not tree'],
  level: 'hard',
  sections: ['dp-advanced'],
  parts: { 'binary-trees': 'path-sums' },
  tags: ['tree', 'dynamic programming', 'recursion', 'greedy'],
  topics: ['trees'],
  about: 'Switches feed a tree of and, or, xor and not. How few must be flipped for the result you want?',

  task: [
    'The door of a museum hangs on a circuit. At its lower ends are switches, `0` for off and `1` for on. Above them are boxes. Each box takes the signals from below and passes one signal on, 0 or 1. The signal of the uppermost box, the `root`, moves the door.',
    'There are four kinds of boxes, written as numbers. `2` is **and**: it passes 1 if both signals are 1. `3` is **or**: 1 if at least one is 1. `4` is **xor**: 1 if exactly one is 1. `5` is **not**: it has a single signal below, on the left or on the right, and passes the opposite.',
    'Return the fewest switches you have to flip so that the uppermost box passes `wished`. The boxes stay as they are. If nothing has to be done, that is 0.',
  ],
  call: {
    name: 'fewestFlips',
    takes: {
      root: { type: 'tree', label: 'Circuit, level by level', min: 0, max: 5, least: 1, upTo: 50000, most: 11 },
      wished: { type: 'int', label: 'Signal wished', min: 0, max: 1 },
    },
    gives: 'int',
    valid({ root }) {
      const { kids, all } = circuit(root)
      for (const i of all) {
        const below = kids[i].filter((k) => k !== null).length, kind = root[i]
        if (kind < 2 && below) return 'A switch, 0 or 1, has nothing below it.'
        if (kind === 5 && below !== 1) return 'The box 5, not, needs exactly one signal below it.'
        if (kind > 1 && kind < 5 && below !== 2) return 'The boxes 2, 3 and 4 need two signals below them.'
      }
      return undefined
    },
  },
  examples: [
    { in: { root: [2, 3, 5, 2, 4, 1, null, 0, 0, 1, 1], wished: 1 }, out: 2, why: 'The upper `and` needs two ones. The `not` on the right passes 1 if its switch goes off. On the left it is enough to flip one of the two switches below the `xor`.' },
    { in: { root: [4, 1, 0], wished: 1 }, out: 0, why: 'Exactly one signal is 1, so the `xor` passes 1 already.' },
    { in: { root: [5, null, 3, 1, 1], wished: 1 }, out: 2, why: 'The `or` below the `not` has to pass 0. For that both switches must be off.' },
  ],
  limits: [
    { is: '1 to 50,000 parts, switches and boxes', so: 'With 25,000 switches there are far more settings than you could ever try, even if you only flip a few.' },
    { is: 'Up to 50,000 levels', so: 'A `not` can follow a `not` all the way down. A function that calls itself for each box runs out of stack.', met: ({ root }) => { const { kids, all } = circuit(root), deep = [1]; for (const i of all) for (const k of kids[i]) if (k !== null) deep[k] = deep[i] + 1; return Math.max(...deep.slice(-50).filter(Boolean)) >= 50000 } },
  ],
  hints: [
    'Look at a single box with two switches below. How many flips does it take to get a 1 out of it, and how many for a 0? Do this for each kind of box.',
    'What if there are more boxes below instead of switches? Do you need to know which switches were flipped there, or only how much each signal costs?',
    'One of the two signals costs nothing at every box. Which one, and why?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the circuit, below: signal passed on' } },
    *steps({ root: cells }) {
      const c = circuit(cells), kinds = [...cells]
      const draw = (say, tone) => ({ say, tree: { cells: c.words.map((w, i) => (w === null || kinds[i] > 1 ? w : `${kinds[i]}`)), tone, notes: Object.fromEntries(signals(kinds, c).map((s, i) => [i, s]).filter(([i]) => c.all.includes(i) && kinds[i] > 1)) } })
      yield draw('The switches stand at the ends. Here the uppermost box passes 0, but 1 is wished.', { now: [0] })
      yield draw('It is an “and”, so both signals below it must become 1.', { now: [0], pair: [1, 2] })
      kinds[5] = 0
      yield draw('On the right is a “not”. Flip its switch to 0, and it passes 1.', { now: [5], good: [2] })
      yield draw('On the left an “or” needs a single 1. The “and” below it would take two flips.', { now: [1], bad: [3, 7, 8] })
      kinds[9] = 0
      yield draw('The “xor” takes only one flip: now exactly one of its switches is 1.', { now: [9], good: [4, 1] })
      yield draw('The uppermost box passes 1, after 2 flips. One flip alone is never enough here.', { good: [0, 5, 9] })
    },
  },
  hidden: [
    { name: 'One switch', in: { root: [0], wished: 1 }, breaks: 'A circuit without any box. The switch itself is the result and has to be flipped.' },
    { name: 'The result is right', in: { root: [5, 2, null, 1, 0], wished: 1 }, breaks: 'Returning the price of turning the result, although nobody wants it turned.', catches: ['Pays even if the result is right'] },
    { name: 'The cheap way out of an xor', in: { root: [4, 3, 0, 1, 1], wished: 0 }, breaks: 'Switching the 1 off because the xor should pass 0. Here it is cheaper to make the other signal a 1 as well.', catches: ['Turns an xor off only by its 1'] },
    { name: 'One side is right', in: { root: [2, 1, 2, null, null, 0, 1], wished: 1 }, breaks: 'Adding up both sides of an and, although one of them passes 1 already and costs nothing.', catches: ['Pays for both sides of a box'] },
    { name: 'Not with its signal on the right', in: { root: [5, null, 5, null, 5, null, 0], wished: 0 }, breaks: 'Looking for the signal of a not on the left only. All three have it on the right.', catches: ['Looks for the signal of a not on the left'] },
    { name: 'Every switch counts', in: { root: [2, 2, 2, 0, 0, 0, 0], wished: 1 }, breaks: 'Taking the cheaper side at every box. An and needs both sides, so all four switches have to go on.', catches: ['Takes the cheaper side at every box'] },
    { name: 'Or to 0', in: { root: [3, 1, 3, null, null, 0, 1], wished: 0 }, breaks: 'Flipping one 1 and believing the or is off. It takes both of them, but not the 0.', catches: ['Takes the cheaper side at every box', 'Pays for both sides of a box'] },
    { name: 'Largest size, only and', size: 50000, make: (r, n) => ({ root: wired(r, n, () => 2).map((v, i, all) => (v === null || v > 1 ? v : all.length - i === 1 ? 1 : 0)), wished: 1 }), want: known, breaks: 'Trying sets of switches. Nearly all of the 25,000 switches must be flipped.', catches: ['try-sets-of-switches', 'Takes the cheaper side at every box'] },
    { name: 'Largest size, not after not', size: 50000, make: (r, n) => ({ root: wired(r, n, () => 5), wished: 0 }), want: ({ root }) => { const parts = root.filter((v) => v !== null), end = parts.at(-1); return (parts.length - 1) % 2 ? end ^ 1 : end }, breaks: 'A recursion with 50,000 calls inside each other. There is only one switch, at the very end.', catches: ['Looks for the signal of a not on the left'] },
    { name: 'Largest size, a switch at every level', size: 50000, make: (r, n) => { const kinds = wired(r, n, (k) => (k === 0 || k % 2 === 0 ? r.int(2, 4) : r.int(0, 1))); return { root: kinds, wished: 1 - signals(kinds, circuit(kinds))[0] } }, want: known, breaks: 'A recursion again, 25,000 levels deep, this time through and, or and xor in turn.' },
    { name: 'Largest size, by chance', size: 50000, make: 'random', want: known, breaks: 'A wrong rule for one of the four boxes. In a large circuit it does not stay hidden.', catches: ['try-sets-of-switches', 'Pays for both sides of a box'] },
  ],
  random(r, n = r.int(1, 11)) {
    const root = n > 11 ? wired(r, n, (k) => (k ? r.pick([2, 2, 3, 3, 4, 4, 4, 5]) : 4)) : wired(r, n, () => r.pick([0, 1, 2, 2, 3, 3, 4, 5]))
    return { root, wished: n > 11 || r.chance(0.7) ? 1 - signals(root, circuit(root))[0] : r.int(0, 1) }
  },
  worst(n) { const cells = [2]; while (cells.length < n) cells.push(...(cells.length * 2 + 2 < n ? [2, 2] : [0, 0])); const full = []; for (let i = 0; i < cells.length; i++) full.push(2 * i + 2 < cells.length ? 2 : 0); return { root: full, wished: 1 } },

  approaches: [
    {
      id: 'try-sets-of-switches',
      name: 'Try one switch, then two, then three',
      time: 'O(2ⁿ · n)', space: 'O(n)', growth: false,
      cost: 'If many switches have to be flipped, nearly all sets of them are tried, and for each one the whole circuit is worked out again.',
      idea: [
        'First work out what the circuit passes on as it is. If that is right, nothing has to be flipped.',
        'Otherwise flip every switch alone and look at the result each time. If none of them does it, try all pairs, then all sets of three, and so on. The first set that gives the wished signal has the fewest switches.',
      ],
      right: 'All sets with fewer switches were tried before and failed. So the size of the first set that works is the smallest one. And the search comes to an end, because some setting of the switches always gives the wished signal.',
      use: 'For circuits with about 20 switches, or to check a faster way.',
      views: { tree: { type: 'tree', label: 'the circuit, below: signal passed on' }, set: { type: 'grid', label: 'the switches, flipped ones marked' } },
      *steps({ root: cells, wished }) {
        const c = circuit(cells), kinds = [...cells], ends = c.all.filter((i) => cells[i] < 2), chosen = []
        function* possible(start, flips, size) {
          if (!flips) {
            const now = signals(kinds, c), fits = now[0] === wished
            yield { at: fits ? ['test', 'end'] : 'test', say: `${size ? `${size === 1 ? 'Switch' : 'Switches'} ${and(chosen.map((i) => ends.indexOf(i) + 1))} flipped` : 'Nothing flipped'}: the uppermost ${cells.length === 1 ? 'part' : 'box'} passes ${now[0]}${fits ? `, as wished. The answer is ${size}.` : `, but ${wished} is wished.`}`, vars: { flips: size }, tree: { cells: c.words.map((w, i) => (w !== null && kinds[i] < 2 ? `${kinds[i]}` : w)), tone: { now: [...chosen], [fits ? 'good' : 'bad']: chosen.includes(0) ? [] : [0] }, notes: Object.fromEntries(c.all.filter((i) => kinds[i] > 1).map((i) => [i, now[i]])) }, set: { rows: [ends.map((i) => kinds[i])], top: ends.map((_, k) => `${k + 1}`), tone: { now: ends.map((i, k) => [0, k]).filter(([, k]) => chosen.includes(ends[k])) } } }
            return fits
          }
          for (let k = start; k < ends.length; k++) {
            kinds[ends[k]] ^= 1
            chosen.push(ends[k])
            if (yield* possible(k + 1, flips - 1, size)) return true
            kinds[ends[k]] ^= 1
            chosen.pop()
          }
          return false
        }
        let flips = 0
        while (!(yield* possible(0, flips, flips))) flips++
        return flips
      },
      code: {
        python: `
def fewest_flips(root, wished):
    boxes, left, right = [root], [], []
    for box in boxes:
        for side, below in ((left, box.left), (right, box.right)):
            side.append(len(boxes) if below else 0)
            if below:
                boxes.append(below)
    kind = [box.value for box in boxes]
    switches = [i for i in range(len(boxes)) if kind[i] < 2]

    def result():
        now = kind[:]
        for i in range(len(boxes) - 1, -1, -1):
            a, b = now[left[i]], now[right[i]]
            if kind[i] == 5:
                now[i] = 1 - now[left[i] or right[i]]
            elif kind[i] > 1:
                now[i] = a & b if kind[i] == 2 else a | b if kind[i] == 3 else a ^ b
        return now[0]

    def possible(start, flips):
        if flips == 0:
            return result() == wished             #@ test
        for k in range(start, len(switches)):
            kind[switches[k]] ^= 1
            if possible(k + 1, flips - 1):
                return True
            kind[switches[k]] ^= 1
        return False

    flips = 0
    while not possible(0, flips):
        flips += 1
    return flips                                  #@ end
`,
        js: `
function fewestFlips(root, wished) {
  const boxes = [root], left = [], right = [];
  for (const box of boxes) {
    for (const [side, below] of [[left, box.left], [right, box.right]]) {
      side.push(below ? boxes.length : 0);
      if (below) boxes.push(below);
    }
  }
  const kind = boxes.map((box) => box.value);
  const switches = boxes.map((_, i) => i).filter((i) => kind[i] < 2);
  function result() {
    const now = [...kind];
    for (let i = boxes.length - 1; i >= 0; i--) {
      const a = now[left[i]], b = now[right[i]];
      if (kind[i] === 5) now[i] = 1 - now[left[i] || right[i]];
      else if (kind[i] > 1) now[i] = kind[i] === 2 ? a & b : kind[i] === 3 ? a | b : a ^ b;
    }
    return now[0];
  }
  function possible(start, flips) {
    if (flips === 0) return result() === wished;  //@ test
    for (let k = start; k < switches.length; k++) {
      kind[switches[k]] ^= 1;
      if (possible(k + 1, flips - 1)) return true;
      kind[switches[k]] ^= 1;
    }
    return false;
  }
  let flips = 0;
  while (!possible(0, flips)) flips++;
  return flips;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] kind, left, right, switches;

  static int fewestFlips(TreeNode root, int wished) {
    List<TreeNode> boxes = new ArrayList<>(List.of(root));
    left = new int[50001];
    right = new int[50001];
    for (int i = 0; i < boxes.size(); i++) {
      TreeNode box = boxes.get(i);
      if (box.left != null) { left[i] = boxes.size(); boxes.add(box.left); }
      if (box.right != null) { right[i] = boxes.size(); boxes.add(box.right); }
    }
    kind = boxes.stream().mapToInt(box -> box.value).toArray();
    List<Integer> ends = new ArrayList<>();
    for (int i = 0; i < kind.length; i++) if (kind[i] < 2) ends.add(i);
    switches = ends.stream().mapToInt(i -> i).toArray();
    int flips = 0;
    while (!possible(0, flips, wished)) flips++;
    return flips;                                 //@ end
  }

  static int result() {
    int[] now = kind.clone();
    for (int i = kind.length - 1; i >= 0; i--) {
      int a = now[left[i]], b = now[right[i]];
      if (kind[i] == 5) now[i] = 1 - now[left[i] + right[i]];
      else if (kind[i] > 1) now[i] = kind[i] == 2 ? a & b : kind[i] == 3 ? a | b : a ^ b;
    }
    return now[0];
  }

  static boolean possible(int start, int flips, int wished) {
    if (flips == 0) return result() == wished;    //@ test
    for (int k = start; k < switches.length; k++) {
      kind[switches[k]] ^= 1;
      if (possible(k + 1, flips - 1, wished)) return true;
      kind[switches[k]] ^= 1;
    }
    return false;
  }
}
`,
        cpp: `
#include <functional>
#include <vector>
using namespace std;

int fewestFlips(TreeNode* root, int wished) {
  vector<TreeNode*> boxes = {root};
  vector<int> left, right, kind, switches;
  for (size_t i = 0; i < boxes.size(); i++) {
    TreeNode* box = boxes[i];
    left.push_back(box->left ? boxes.size() : 0);
    if (box->left) boxes.push_back(box->left);
    right.push_back(box->right ? boxes.size() : 0);
    if (box->right) boxes.push_back(box->right);
    kind.push_back(box->value);
    if (box->value < 2) switches.push_back(i);
  }
  auto result = [&]() {
    vector<int> now = kind;
    for (int i = boxes.size() - 1; i >= 0; i--) {
      int a = now[left[i]], b = now[right[i]];
      if (kind[i] == 5) now[i] = 1 - now[left[i] + right[i]];
      else if (kind[i] > 1) now[i] = kind[i] == 2 ? a & b : kind[i] == 3 ? a | b : a ^ b;
    }
    return now[0];
  };
  function<bool(size_t, int)> possible = [&](size_t start, int flips) {
    if (flips == 0) return result() == wished;    //@ test
    for (size_t k = start; k < switches.size(); k++) {
      kind[switches[k]] ^= 1;
      if (possible(k + 1, flips - 1)) return true;
      kind[switches[k]] ^= 1;
    }
    return false;
  };
  int flips = 0;
  while (!possible(0, flips)) flips++;
  return flips;                                   //@ end
}
`,
      },
    },
    {
      id: 'two-prices-per-box',
      name: 'Two prices for every box',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each part two numbers are worked out from at most four others. Each part is looked at once.',
      idea: [
        'The box above does not care which switches were flipped below. It only needs to know: what does it cost to get a 0 from there, and what does it cost to get a 1? So give every part these two prices, `off` and `on`. For a switch one of them is 0 and the other one 1.',
        'An `and` passes 1 only if both sides do, so add their prices for 1. For a 0 one side is enough, take the cheaper one. With `or` it is the other way round. An `xor` can get each result in two ways, take the cheaper one. A `not` exchanges the two prices.',
        'Begin with the switches and work upwards. In a list written level by level, that means from the back to the front.',
      ],
      right: 'The two sides of a box have no switch in common, so what you flip on one side changes nothing on the other. That is why the prices may be added. Where one side decides alone, the other one can stay as it is, and that costs nothing. So each price is the smallest one if those below it are, and for the switches it is.',
      use: 'In all trees where a node has a few possible states. Hand up the best price for each state, then the node above can choose.',
      views: { tree: { type: 'tree', label: 'the circuit, below: price for 0 | price for 1' } },
      *steps({ root: cells, wished }) {
        const c = circuit(cells), off = [], on = [], notes = {}, done = []
        const draw = (at, say, now, pair = []) => ({ at, say, vars: {}, tree: { cells: c.words, tone: { now, pair, kept: done.filter((i) => !now.includes(i) && !pair.includes(i)) }, notes: { ...notes } } })
        let ends = []
        const flush = function* () { if (!ends.length) return; for (const i of ends) notes[i] = `${off[i]}|${on[i]}`; yield draw('switch', `${ends.length === 1 ? 'A switch has' : 'Switches have'} price 0 for the signal ${ends.length === 1 ? 'it gives' : 'they give'} now and price 1 for the other one.`, ends); done.push(...ends); ends = [] }
        for (const i of [...c.all].reverse()) {
          const kind = cells[i], [a, b] = c.kids[i]
          if (kind < 2) { off[i] = kind; on[i] = 1 - kind; ends.push(i); continue }
          yield* flush()
          let say
          if (kind === 5) { const x = a ?? b; off[i] = on[x]; on[i] = off[x]; say = `“not” exchanges the two prices: ${off[i]} for a 0, ${on[i]} for a 1.` }
          if (kind === 2) { off[i] = Math.min(off[a], off[b]); on[i] = on[a] + on[b]; say = `“and”: a 1 needs both sides, ${on[a]} + ${on[b]} = ${on[i]}. For a 0 the cheaper side is enough: ${off[i]}.` }
          if (kind === 3) { off[i] = off[a] + off[b]; on[i] = Math.min(on[a], on[b]); say = `“or”: a 0 needs both sides, ${off[a]} + ${off[b]} = ${off[i]}. For a 1 the cheaper side is enough: ${on[i]}.` }
          if (kind === 4) { off[i] = Math.min(off[a] + off[b], on[a] + on[b]); on[i] = Math.min(off[a] + on[b], on[a] + off[b]); say = `“xor”: equal signals cost ${off[a] + off[b]} or ${on[a] + on[b]}, so a 0 costs ${off[i]}. Different ones cost ${off[a] + on[b]} or ${on[a] + off[b]}, so a 1 costs ${on[i]}.` }
          notes[i] = `${off[i]}|${on[i]}`
          yield draw(WORD[kind], say, [i], [a, b].filter((x) => x !== null))
          done.push(i)
        }
        yield* flush()
        const answer = wished ? on[0] : off[0]
        yield { ...draw('end', `Wished is ${wished}. At the top this signal costs ${flipsOf(answer)}.`, []), tree: { cells: c.words, tone: { good: [0] }, notes: { ...notes } } }
        return answer
      },
      code: {
        python: `
def fewest_flips(root, wished):
    boxes, left, right = [root], [], []
    for box in boxes:
        for side, below in ((left, box.left), (right, box.right)):
            side.append(len(boxes) if below else 0)
            if below:
                boxes.append(below)
    off, on = [0] * len(boxes), [0] * len(boxes)
    for i in range(len(boxes) - 1, -1, -1):
        kind, a, b = boxes[i].value, left[i], right[i]
        if kind < 2:
            off[i], on[i] = kind, 1 - kind                       #@ switch
        elif kind == 2:
            off[i] = min(off[a], off[b])                         #@ and
            on[i] = on[a] + on[b]                                #@ and
        elif kind == 3:
            off[i] = off[a] + off[b]                             #@ or
            on[i] = min(on[a], on[b])                            #@ or
        elif kind == 4:
            off[i] = min(off[a] + off[b], on[a] + on[b])         #@ xor
            on[i] = min(off[a] + on[b], on[a] + off[b])          #@ xor
        else:
            off[i], on[i] = on[a or b], off[a or b]              #@ not
    return on[0] if wished else off[0]                           #@ end
`,
        js: `
function fewestFlips(root, wished) {
  const boxes = [root], left = [], right = [];
  for (const box of boxes) {
    for (const [side, below] of [[left, box.left], [right, box.right]]) {
      side.push(below ? boxes.length : 0);
      if (below) boxes.push(below);
    }
  }
  const off = [], on = [];
  for (let i = boxes.length - 1; i >= 0; i--) {
    const kind = boxes[i].value, a = left[i], b = right[i];
    if (kind < 2) {
      [off[i], on[i]] = [kind, 1 - kind];                        //@ switch
    } else if (kind === 2) {
      off[i] = Math.min(off[a], off[b]);                         //@ and
      on[i] = on[a] + on[b];                                     //@ and
    } else if (kind === 3) {
      off[i] = off[a] + off[b];                                  //@ or
      on[i] = Math.min(on[a], on[b]);                            //@ or
    } else if (kind === 4) {
      off[i] = Math.min(off[a] + off[b], on[a] + on[b]);         //@ xor
      on[i] = Math.min(off[a] + on[b], on[a] + off[b]);          //@ xor
    } else {
      [off[i], on[i]] = [on[a || b], off[a || b]];               //@ not
    }
  }
  return wished ? on[0] : off[0];                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestFlips(TreeNode root, int wished) {
    List<TreeNode> boxes = new ArrayList<>(List.of(root));
    int[] left = new int[50001], right = new int[50001];
    for (int i = 0; i < boxes.size(); i++) {
      TreeNode box = boxes.get(i);
      if (box.left != null) { left[i] = boxes.size(); boxes.add(box.left); }
      if (box.right != null) { right[i] = boxes.size(); boxes.add(box.right); }
    }
    int[] off = new int[boxes.size()], on = new int[boxes.size()];
    for (int i = boxes.size() - 1; i >= 0; i--) {
      int kind = boxes.get(i).value, a = left[i], b = right[i];
      if (kind < 2) {
        off[i] = kind;                                           //@ switch
        on[i] = 1 - kind;                                        //@ switch
      } else if (kind == 2) {
        off[i] = Math.min(off[a], off[b]);                       //@ and
        on[i] = on[a] + on[b];                                   //@ and
      } else if (kind == 3) {
        off[i] = off[a] + off[b];                                //@ or
        on[i] = Math.min(on[a], on[b]);                          //@ or
      } else if (kind == 4) {
        off[i] = Math.min(off[a] + off[b], on[a] + on[b]);       //@ xor
        on[i] = Math.min(off[a] + on[b], on[a] + off[b]);        //@ xor
      } else {
        off[i] = on[a + b];                                      //@ not
        on[i] = off[a + b];                                      //@ not
      }
    }
    return wished == 1 ? on[0] : off[0];                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestFlips(TreeNode* root, int wished) {
  vector<TreeNode*> boxes = {root};
  vector<int> left, right;
  for (size_t i = 0; i < boxes.size(); i++) {
    TreeNode* box = boxes[i];
    left.push_back(box->left ? boxes.size() : 0);
    if (box->left) boxes.push_back(box->left);
    right.push_back(box->right ? boxes.size() : 0);
    if (box->right) boxes.push_back(box->right);
  }
  vector<int> off(boxes.size()), on(boxes.size());
  for (int i = boxes.size() - 1; i >= 0; i--) {
    int kind = boxes[i]->value, a = left[i], b = right[i];
    if (kind < 2) {
      off[i] = kind;                                             //@ switch
      on[i] = 1 - kind;                                          //@ switch
    } else if (kind == 2) {
      off[i] = min(off[a], off[b]);                              //@ and
      on[i] = on[a] + on[b];                                     //@ and
    } else if (kind == 3) {
      off[i] = off[a] + off[b];                                  //@ or
      on[i] = min(on[a], on[b]);                                 //@ or
    } else if (kind == 4) {
      off[i] = min(off[a] + off[b], on[a] + on[b]);              //@ xor
      on[i] = min(off[a] + on[b], on[a] + off[b]);               //@ xor
    } else {
      off[i] = on[a + b];                                        //@ not
      on[i] = off[a + b];                                        //@ not
    }
  }
  return wished ? on[0] : off[0];                                //@ end
}
`,
      },
    },
    {
      id: 'signal-and-price-to-turn',
      name: 'The signal now and the price to turn it',
      time: 'O(n)', space: 'O(n)',
      cost: 'Again every part is looked at once. One price per part is enough, and `and` and `or` share their rule.',
      idea: [
        'One of the two prices is always 0: the signal a part passes on now costs nothing. So keep this signal, `now`, and only the price to turn it into the other one, `turn`.',
        'A single 0 **decides** an `and`, whatever the other side says. A single 1 decides an `or`. To turn a box that is decided, you have to turn every side that decides it: add their prices. If no side decides, one of them has to begin: take the cheaper one.',
        'An `xor` turns whenever one side turns, so take the cheaper one. A `not` turns together with the signal below it.',
      ],
      right: 'Keeping a signal never costs anything, since you can leave all switches below it alone. To turn an `and` from 0 to 1, no 0 may be left below it, so each 0 must be turned and each 1 may stay. To turn it from 1 to 0, a single 0 is enough, and a second one would only cost more. With `or` the signals are exchanged, and turning both sides of an `xor` changes nothing.',
      use: 'Whenever “leave it as it is” is one of the choices. Then half of the table is zeros, and the rules get shorter.',
      views: { tree: { type: 'tree', label: 'the circuit, below: signal, price to turn' } },
      *steps({ root: cells, wished }) {
        const c = circuit(cells), now = [], turn = [], notes = {}, done = []
        const draw = (at, say, here, pair = [], good = []) => ({ at, say, vars: {}, tree: { cells: c.words, tone: { now: here, pair, good, kept: done.filter((i) => ![...here, ...pair, ...good].includes(i)) }, notes: { ...notes } } })
        let ends = []
        const flush = function* () { if (!ends.length) return; for (const i of ends) notes[i] = `${now[i]}, ${turn[i]}`; yield draw('switch', `${ends.length === 1 ? 'A switch passes' : 'The switches pass'} on what is set there, and turning ${ends.length === 1 ? 'it' : 'one'} costs 1.`, ends); done.push(...ends); ends = [] }
        for (const i of [...c.all].reverse()) {
          const kind = cells[i], [a, b] = c.kids[i], sides = [a, b].filter((x) => x !== null), word = `“${WORD[kind]}”`
          if (kind < 2) { now[i] = kind; turn[i] = 1; ends.push(i); continue }
          yield* flush()
          let at, say, good = []
          if (kind === 5) { at = 'not'; now[i] = 1 - now[sides[0]]; turn[i] = turn[sides[0]]; good = sides; say = `${word} passes ${now[i]}, the opposite of ${now[sides[0]]}. It turns with the signal below, for ${turn[i]}.` }
          else if (kind === 4) { at = 'xor'; now[i] = now[a] ^ now[b]; turn[i] = Math.min(turn[a], turn[b]); good = [turn[a] <= turn[b] ? a : b]; say = `${word} of ${now[a]} and ${now[b]} is ${now[i]}. If either side turns, it turns. The cheaper one costs ${turn[i]}.` }
          else {
            const decides = kind - 2, deciding = sides.filter((x) => now[x] === decides)
            at = deciding.length ? 'decided' : 'open'
            now[i] = deciding.length ? decides : 1 - decides
            turn[i] = deciding.length ? deciding.reduce((s, x) => s + turn[x], 0) : Math.min(turn[a], turn[b])
            good = deciding.length ? deciding : [turn[a] <= turn[b] ? a : b]
            say = deciding.length ? `${word} passes ${decides}, ${deciding.length === 2 ? `both sides decide it. To turn it, turn both: ${turn[a]} + ${turn[b]} = ${turn[i]}` : `decided by one side. Turning that one is enough: ${turn[i]}`}.` : `${word}: no side gives the ${decides} that would decide. It passes ${now[i]}, and the cheaper side can turn it for ${turn[i]}.`
          }
          notes[i] = `${now[i]}, ${turn[i]}`
          yield draw(at, say, [i], sides.filter((x) => !good.includes(x)), good)
          done.push(i)
        }
        yield* flush()
        const answer = now[0] === wished ? 0 : turn[0]
        yield { ...draw('end', now[0] === wished ? `At the top comes ${now[0]}, as wished. Nothing has to be flipped.` : `At the top comes ${now[0]}, but ${wished} is wished. Turning it costs ${flipsOf(answer)}.`, []), tree: { cells: c.words, tone: { good: [0] }, notes: { ...notes } } }
        return answer
      },
      code: {
        python: `
def fewest_flips(root, wished):
    boxes, left, right = [root], [], []
    for box in boxes:
        for side, below in ((left, box.left), (right, box.right)):
            side.append(len(boxes) if below else 0)
            if below:
                boxes.append(below)
    now, turn = [box.value for box in boxes], [1] * len(boxes)   #@ switch
    for i in range(len(boxes) - 1, -1, -1):
        kind, a, b = boxes[i].value, left[i], right[i]
        if kind == 5:
            now[i], turn[i] = 1 - now[a or b], turn[a or b]      #@ not
        elif kind == 4:
            now[i], turn[i] = now[a] ^ now[b], min(turn[a], turn[b])    #@ xor
        elif kind > 1:
            decides, price = kind - 2, 0
            if now[a] == decides:
                price += turn[a]
            if now[b] == decides:
                price += turn[b]
            if price > 0:
                now[i], turn[i] = decides, price                 #@ decided
            else:
                now[i], turn[i] = 1 - decides, min(turn[a], turn[b])    #@ open
    return 0 if now[0] == wished else turn[0]                    #@ end
`,
        js: `
function fewestFlips(root, wished) {
  const boxes = [root], left = [], right = [];
  for (const box of boxes) {
    for (const [side, below] of [[left, box.left], [right, box.right]]) {
      side.push(below ? boxes.length : 0);
      if (below) boxes.push(below);
    }
  }
  const now = boxes.map((box) => box.value), turn = boxes.map(() => 1);      //@ switch
  for (let i = boxes.length - 1; i >= 0; i--) {
    const kind = boxes[i].value, a = left[i], b = right[i];
    if (kind === 5) {
      [now[i], turn[i]] = [1 - now[a || b], turn[a || b]];                   //@ not
    } else if (kind === 4) {
      [now[i], turn[i]] = [now[a] ^ now[b], Math.min(turn[a], turn[b])];     //@ xor
    } else if (kind > 1) {
      const decides = kind - 2;
      let price = 0;
      if (now[a] === decides) price += turn[a];
      if (now[b] === decides) price += turn[b];
      if (price > 0) {
        [now[i], turn[i]] = [decides, price];                                //@ decided
      } else {
        [now[i], turn[i]] = [1 - decides, Math.min(turn[a], turn[b])];       //@ open
      }
    }
  }
  return now[0] === wished ? 0 : turn[0];                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestFlips(TreeNode root, int wished) {
    List<TreeNode> boxes = new ArrayList<>(List.of(root));
    int[] left = new int[50001], right = new int[50001];
    for (int i = 0; i < boxes.size(); i++) {
      TreeNode box = boxes.get(i);
      if (box.left != null) { left[i] = boxes.size(); boxes.add(box.left); }
      if (box.right != null) { right[i] = boxes.size(); boxes.add(box.right); }
    }
    int[] now = new int[boxes.size()], turn = new int[boxes.size()];
    for (int i = boxes.size() - 1; i >= 0; i--) {
      int kind = boxes.get(i).value, a = left[i], b = right[i];
      if (kind < 2) {
        now[i] = kind;                                           //@ switch
        turn[i] = 1;                                             //@ switch
      } else if (kind == 5) {
        now[i] = 1 - now[a + b];                                 //@ not
        turn[i] = turn[a + b];                                   //@ not
      } else if (kind == 4) {
        now[i] = now[a] ^ now[b];                                //@ xor
        turn[i] = Math.min(turn[a], turn[b]);                    //@ xor
      } else {
        int decides = kind - 2, price = 0;
        if (now[a] == decides) price += turn[a];
        if (now[b] == decides) price += turn[b];
        if (price > 0) {
          now[i] = decides;                                      //@ decided
          turn[i] = price;                                       //@ decided
        } else {
          now[i] = 1 - decides;                                  //@ open
          turn[i] = Math.min(turn[a], turn[b]);                  //@ open
        }
      }
    }
    return now[0] == wished ? 0 : turn[0];                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestFlips(TreeNode* root, int wished) {
  vector<TreeNode*> boxes = {root};
  vector<int> left, right;
  for (size_t i = 0; i < boxes.size(); i++) {
    TreeNode* box = boxes[i];
    left.push_back(box->left ? boxes.size() : 0);
    if (box->left) boxes.push_back(box->left);
    right.push_back(box->right ? boxes.size() : 0);
    if (box->right) boxes.push_back(box->right);
  }
  vector<int> now(boxes.size()), turn(boxes.size(), 1);          //@ switch
  for (int i = boxes.size() - 1; i >= 0; i--) {
    int kind = boxes[i]->value, a = left[i], b = right[i];
    if (kind < 2) {
      now[i] = kind;                                             //@ switch
    } else if (kind == 5) {
      now[i] = 1 - now[a + b];                                   //@ not
      turn[i] = turn[a + b];                                     //@ not
    } else if (kind == 4) {
      now[i] = now[a] ^ now[b];                                  //@ xor
      turn[i] = min(turn[a], turn[b]);                           //@ xor
    } else {
      int decides = kind - 2, price = 0;
      if (now[a] == decides) price += turn[a];
      if (now[b] == decides) price += turn[b];
      if (price > 0) {
        now[i] = decides;                                        //@ decided
        turn[i] = price;                                         //@ decided
      } else {
        now[i] = 1 - decides;                                    //@ open
        turn[i] = min(turn[a], turn[b]);                         //@ open
      }
    }
  }
  return now[0] == wished ? 0 : turn[0];                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the cheaper side at every box',
      js: `
function fewestFlips(root, wished) {
  const go = (x) => {
    if (x.value < 2) return [x.value, 1];
    if (x.value === 5) { const [s, t] = go(x.left ?? x.right); return [1 - s, t]; }
    const [a, p] = go(x.left), [b, q] = go(x.right);
    return [x.value === 2 ? a & b : x.value === 3 ? a | b : a ^ b, Math.min(p, q)];
  };
  const [now, turn] = go(root);
  return now === wished ? 0 : turn;
}
`,
    },
    {
      name: 'Pays for both sides of a box',
      js: `
function fewestFlips(root, wished) {
  const go = (x) => {
    if (x.value < 2) return [x.value, 1];
    if (x.value === 5) { const [s, t] = go(x.left ?? x.right); return [1 - s, t]; }
    const [a, p] = go(x.left), [b, q] = go(x.right);
    if (x.value === 4) return [a ^ b, Math.min(p, q)];
    const now = x.value === 2 ? a & b : a | b;
    return [now, now === x.value - 2 ? p + q : Math.min(p, q)];
  };
  const [now, turn] = go(root);
  return now === wished ? 0 : turn;
}
`,
    },
    {
      name: 'Turns an xor off only by its 1',
      js: `
function fewestFlips(root, wished) {
  const go = (x) => {
    if (x.value < 2) return [x.value, 1];
    if (x.value === 5) { const [s, t] = go(x.left ?? x.right); return [1 - s, t]; }
    const [a, p] = go(x.left), [b, q] = go(x.right);
    if (x.value === 4) return a === b ? [0, Math.min(p, q)] : [1, a ? p : q];
    const s = x.value - 2, price = (a === s ? p : 0) + (b === s ? q : 0);
    return price ? [s, price] : [1 - s, Math.min(p, q)];
  };
  const [now, turn] = go(root);
  return now === wished ? 0 : turn;
}
`,
    },
    {
      name: 'Looks for the signal of a not on the left',
      js: `
function fewestFlips(root, wished) {
  const go = (x) => {
    if (!x) return [0, 0];
    if (x.value < 2) return [x.value, 1];
    const [a, p] = go(x.left), [b, q] = go(x.right);
    if (x.value === 5) return [1 - a, p];
    if (x.value === 4) return [a ^ b, Math.min(p, q)];
    const s = x.value - 2, both = (a === s ? p : 0) + (b === s ? q : 0);
    return a === s || b === s ? [s, both] : [1 - s, Math.min(p, q)];
  };
  const [now, turn] = go(root);
  return now === wished ? 0 : turn;
}
`,
    },
    {
      name: 'Pays even if the result is right',
      js: `
function fewestFlips(root, wished) {
  const go = (x) => {
    if (x.value < 2) return [x.value, 1];
    if (x.value === 5) { const [s, t] = go(x.left ?? x.right); return [1 - s, t]; }
    const [a, p] = go(x.left), [b, q] = go(x.right);
    if (x.value === 4) return [a ^ b, Math.min(p, q)];
    const s = x.value - 2, price = (a === s ? p : 0) + (b === s ? q : 0);
    return price ? [s, price] : [1 - s, Math.min(p, q)];
  };
  return go(root)[1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Believing that one flip is always enough', text: 'If you take the cheaper side at every box, the answer is never more than 1. An `and` that should pass 1 needs both sides, and so does an `or` that should pass 0. There the prices are added.', wrong: 'Takes the cheaper side at every box', shows: { root: [2, 2, 2, 0, 0, 0, 0], wished: 1 } },
    { title: 'Paying for a side that fits already', text: 'If one side of an `and` passes 1, it can stay as it is. Only the zeros have to be turned.', wrong: 'Pays for both sides of a box', shows: { root: [2, 1, 2, null, null, 0, 1], wished: 1 } },
    { title: 'Forgetting one way through an xor', text: 'An `xor` passes 0 if both signals are 0, and also if both are 1. And there are two ways to a 1 as well. Look at both and take the cheaper one.', wrong: 'Turns an xor off only by its 1', shows: { root: [4, 3, 0, 1, 1], wished: 0 } },
    { title: 'A not with an empty left side', text: 'The box `not` has one signal, and it can be on either side. Code that always reads the left one finds nothing there.', wrong: 'Looks for the signal of a not on the left', shows: { root: [5, null, 5, null, 5, null, 0], wished: 0 } },
  ],
  questions: [
    { q: 'Is there always a way to get the wished signal?', a: 'Yes. A switch can give both signals. And each of the four boxes can give both, if everything below it can. So from the bottom up every box can be brought to 0 and to 1.' },
    { q: 'What if a switch feeds several boxes?', a: 'Then the circuit is no tree any more, and the prices of the two sides may not be added: they could flip the same switch. Finding the best setting then is a hard problem in general. Nobody knows a way that is fast for all circuits.' },
    { q: 'How do I find out which switches to flip?', a: 'Go down from the top with the signal you need at each box. Where both sides are needed go to both, where one is enough go to the cheaper one. Switches that stand the wrong way in the end are the ones to flip.' },
    { q: 'What if flipping one switch costs more than another?', a: 'Give every switch its own price instead of 1. All rules for the boxes stay the same.' },
  ],
  related: ['best-path-in-a-tree', 'largest-sum-without-neighbours-in-a-tree', 'fewest-guards-for-a-tree'],
}
