const M = 1000003
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rest = (x) => ((x % M) + M) % M
// The machine without its gaps: parts numbered level by level, what is below each box, the box above, and the dials from left to right.
function machine(cells) {
  const value = [cells[0]], kids = [[]], above = [-1], dials = [], open = [0]
  let at = 1
  for (let i = 0; i < value.length; i++) {
    if (at < cells.length && cells[at] !== null) { kids[i] = [value.length, value.length + 1]; value.push(cells[at], cells[at + 1]); kids.push([], []); above.push(i, i) }
    at += 2
  }
  while (open.length) { const i = open.pop(); if (kids[i].length) open.push(kids[i][1], kids[i][0]); else dials.push(i) }
  return { value, kids, above, dials }
}
const sign = (m, i) => (m.kids[i].length ? (m.value[i] === 1 ? '+' : '×') : m.value[i])
const work = (m, v, i) => { const [a, b] = m.kids[i].map((k) => v[k]); return m.value[i] === 1 ? (a + b) % M : (a * b) % M }
// What every part passes on at the beginning.
const passed = (m) => { const v = []; for (let i = m.value.length - 1; i >= 0; i--) v[i] = m.kids[i].length ? work(m, v, i) : rest(m.value[i]); return v }
// A machine with so many dials. share(n) says how many of n dials are on the left.
function wired(many, share, box, dial) {
  const cells = [], open = [many]
  for (let i = 0; i < open.length; i++) {
    const n = open[i]
    cells.push(n === 0 ? null : n === 1 ? dial() : box())
    if (n === 1) open.push(0, 0)
    else if (n > 1) { const left = share(n); open.push(left, n - left) }
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
const half = (n) => (n + 1) >> 1
// The answers for one long line, where box number d has dial d on its left: in blocks of 160 boxes, each block one step a·x + b.
function known({ root, dials, numbers }) {
  const parts = root.filter((v) => v !== null), last = parts.length >> 1, side = range(0, last + 1).map((d) => rest(parts[Math.min(2 * d + 1, parts.length - 1)])), blocks = []
  const block = (k) => { let a = 1, b = 0; for (let d = Math.min(last, k * 160 + 160) - 1; d >= k * 160; d--) { if (parts[2 * d] === 1) b = (b + side[d]) % M; else { a = (a * side[d]) % M; b = (b * side[d]) % M } } blocks[k] = [a, b] }
  for (let k = 0; k * 160 < last; k++) block(k)
  return dials.map((d, i) => {
    side[d] = rest(numbers[i])
    if (d < last) block(Math.floor(d / 160))
    return blocks.reduceRight((x, [a, b]) => (a * x + b) % M, side[last])
  })
}
// A step a·x + b in short, for a cell of the drawing.
// A remainder just below 1,000,003 stands for a number below 0, and is shown as that.
const near = (v) => (v > M / 2 ? v - M : v)
const signed = (v) => (near(v) < 0 ? `−${-near(v)}` : `${v}`)
const written = ([a, b], gap) => (a === 0 ? signed(b) : `${a === 1 ? '' : near(a) === -1 ? '−' : signed(a)}x${b ? `${gap}${near(b) < 0 ? '−' : '+'}${gap}${Math.abs(near(b))}` : ''}`)
const long = (step) => written(step, ' ')
const short = (step) => (written(step, '').length > 7 ? (step[0] ? 'ax+b' : '…') : written(step, ''))
const join = ([a, b], [c, d]) => [(a * c) % M, (a * d + b) % M]

export default {
  rank: 12025,
  title: 'Formula tree whose numbers change',
  also: ['dynamic expression tree evaluation', 'heavy light decomposition with affine functions', 'dynamic tree dp', 'update a leaf of an expression tree'],
  level: 'very hard',
  sections: ['range-queries', 'tree-techniques'],
  parts: { 'binary-trees': 'path-sums' },
  tags: ['tree', 'heavy paths', 'segment tree', 'remainders'],
  topics: ['trees', 'segment-trees'],
  about: 'A machine of plus and times boxes is fed by dials. What does it show after each turn of a dial?',

  task: [
    'A calculating machine is built as a tree. At its lower ends are dials, each set to a whole number. All other nodes are boxes with two parts below them: a box with `1` adds the two numbers that come from below, a box with `2` multiplies them. The number of the uppermost part, the `root`, appears on the display.',
    'The dials are counted from left to right, beginning with 0. Now they are turned one after the other: first dial `dials[0]` is set to `numbers[0]`, then dial `dials[1]` to `numbers[1]`, and so on. A dial keeps its number until it is turned again.',
    'Return the number on the display after every turn. As it can get very long, the machine shows only the remainder after a division by 1,000,003, always from 0 to 1,000,002.',
  ],
  call: {
    name: 'displayAfterTurns',
    takes: {
      root: { type: 'tree', label: 'Machine, level by level', min: -1000, max: 1000, least: 1, upTo: 49999, most: 11 },
      dials: { type: 'int[]', label: 'Dial that is turned', min: 0, max: 24999, least: 1, upTo: 50000, most: 5 },
      numbers: { type: 'int[]', label: 'Its new number', min: -1000, max: 1000, least: 1, upTo: 50000, most: 5 },
    },
    gives: 'int[]',
    valid({ root, dials, numbers }) {
      let at = 1, ends = 0
      for (const v of root) {
        if (v === null) continue
        const a = root[at] ?? null, b = root[at + 1] ?? null
        at += 2
        if ((a === null) !== (b === null)) return 'A box needs two parts below it, a dial has none.'
        if (a === null) ends++
        else if (v !== 1 && v !== 2) return 'A box, with parts below it, is 1 for plus or 2 for times.'
      }
      if (dials.length !== numbers.length) return 'Each turn needs a dial and a new number, so both lists are equally long.'
      if (dials.some((d) => d >= ends)) return `The last dial of this machine is number ${ends - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { root: [1, 2, 7, 1, 1, null, null, 2, 5, 1, 3], dials: [3, 0], numbers: [1, 10] }, out: [21, 37], why: 'The dials are 2, 5, 1, 3 and 7, and the display begins with (2 + 5) · (1 + 3) + 7 = 35. With 1 instead of 3 it is 7 · 2 + 7 = 21, and then with 10 instead of 2 it is 15 · 2 + 7 = 37.' },
    { in: { root: [2, 3, 4], dials: [0], numbers: [-1] }, out: [999999], why: 'The result is −4. The remainder has to be from 0 upwards, so it is 1,000,003 − 4.' },
    { in: { root: [5], dials: [0, 0], numbers: [8, 2] }, out: [8, 2], why: 'Without a box the display shows the only dial.' },
  ],
  limits: [
    { is: '1 to 49,999 nodes, boxes and dials together', so: 'Up to 25,000 of them are dials. Working out the whole machine again after each turn takes over two billion steps.' },
    { is: '1 to 50,000 turns', so: 'Each turn may only touch a small part of the machine.' },
    { is: 'Up to 25,000 levels', so: 'The boxes can form one long line. Then even the single way from a dial to the display is too long to be worked out each time.', met: ({ root }) => { const { above } = machine(root), level = [1]; above.forEach((up, i) => { if (i) level[i] = level[up] + 1 }); return level.at(-1) >= 25000 } },
    { is: '−1000 to 1000 on each dial', so: 'Long products fit into no number type. With the remainder after each step, a product of two stays below 10 to the power of 12, and that needs 64 bits.' },
  ],
  hints: [
    'One dial changes and everything else stands still. Which boxes show another number now? And when are there too many of them?',
    'Look at one box while the number on its one side is fixed. What does it do with the number x from the other side? What do two such boxes do, one above the other?',
    'Each box on a long way is a step a·x + b, and two steps in a row are again one. So a way can be kept in a segment tree. Which ways do you choose, so that every dial reaches the display over few of them?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the machine, below: number passed on' }, shown: { type: 'row', label: 'display after each turn', index: false } },
    *steps({ root, dials, numbers }) {
      const m = machine(root), v = passed(m), shown = []
      const draw = (say, tone = {}) => ({ say, vars: {}, tree: { cells: m.value.map((_, i) => sign(m, i)), kids: m.kids, root: 0, tone, notes: Object.fromEntries(m.value.map((_, i) => i).filter((i) => m.kids[i].length).map((i) => [i, v[i]])) }, shown: { cells: [...shown, ...Array(dials.length - shown.length).fill('')], tone: shown.length ? { now: [shown.length - 1] } : {} } })
      const turn = (k) => { let i = m.dials[dials[k]]; const way = [i]; m.value[i] = numbers[k]; v[i] = rest(numbers[k]); while (i) { i = m.above[i]; v[i] = work(m, v, i); way.push(i) } return way }
      yield draw('Five dials at the lower ends, from left to right 2, 5, 1, 3 and 7. The boxes add or multiply.')
      yield draw('At the beginning the display shows 7 · 4 + 7 = 35. Nobody asks for this number.', { now: [0] })
      const first = turn(0); shown.push(v[0])
      yield draw('Dial 3, the fourth from the left, goes from 3 to 1. The display changes to 7 · 2 + 7 = 21.', { now: first })
      const second = turn(1); shown.push(v[0])
      yield draw('Dial 0 goes from 2 to 10. Dial 3 still stands at 1, so the display shows 15 · 2 + 7 = 37.', { now: second, pair: [m.dials[3]] })
      yield draw('Two turns, two numbers: 21 and 37.', { good: [0] })
    },
  },
  hidden: [
    { name: 'A dial alone', in: { root: [-1000], dials: [0], numbers: [1000] }, breaks: 'Looking for a box above the dial. Here the dial is the display.' },
    { name: 'Below zero', in: { root: [2, 3, 4], dials: [1, 0], numbers: [-5, -7] }, breaks: 'A negative remainder. After the first turn the result is −15, and the display shows 999,988.', catches: ['Lets remainders be negative'] },
    { name: 'A zero comes and goes', in: { root: [2, 1, 6, 4, 5], dials: [2, 2, 0], numbers: [0, 3, 1] }, breaks: 'Dividing the old number out of a product. After a 0 nothing can be divided back.', catches: ['Divides the old number out'] },
    { name: 'The same dial three times', in: { root: [1, 2, 2, 3, 4, 5, 6], dials: [1, 1, 1], numbers: [7, -40, 0] }, breaks: 'Mixing up old and new numbers. Each turn replaces what the dial showed before.', catches: ['Lets remainders be negative'] },
    { name: 'Dials on both sides', in: { root: [2, 1, 1, 2, 3, 4, 5], dials: [0, 3, 1, 2], numbers: [6, 7, 8, 9] }, breaks: 'Forgetting the earlier turns, or joining the steps of two boxes the wrong way round. In the end all four dials have new numbers.', catches: ['Forgets the turns before', 'Reads the formula without brackets'] },
    { name: 'Beyond all number types', in: { root: [2, 2, 2, 999, 997, 995, 2, null, null, null, null, null, null, 993, 2, null, null, 991, 989], dials: [0, 5], numbers: [987, 985] }, breaks: 'Taking the remainder only in the end. Six factors of almost 1,000 make a number with 18 digits.', catches: ['Takes the remainder only in the end'] },
    { name: 'Largest size, broad', size: 49999, make: (r, n) => ({ root: wired(half(n), (k) => k >> 1, () => r.int(1, 2), () => r.int(-1000, 1000)), dials: r.list(n + 1, () => r.int(0, half(n) - 1)), numbers: r.list(n + 1, () => r.int(-1000, 1000)) }), breaks: 'Working out the whole machine after each turn. Only about 15 boxes lie above each dial here.', catches: ['Forgets the turns before', 'Divides the old number out'] },
    { name: 'Largest size, by chance', size: 49999, make: 'random', breaks: 'Small mistakes with steps and ways. Long and short ways are mixed.', catches: ['Takes the remainder only in the end', 'Lets remainders be negative'] },
    { name: 'Largest size, one line', size: 49999, make: (r, n) => ({ root: wired(half(n), () => 1, () => r.int(1, 2), () => r.int(-1000, 1000)), dials: [0, ...r.list(n, () => r.int(Math.floor(half(n) * 0.9), half(n) - 1))], numbers: r.list(n + 1, () => r.int(-1000, 1000)) }), want: known, breaks: 'Going up box by box. The machine is one line of 24,999 boxes, and almost all turns happen near its lower end.', catches: ['recompute-the-way-up'] },
  ],
  random(r, n = r.int(1, 11)) {
    const many = half(n), turns = n > 11 ? n + 1 : r.int(1, 5), most = r.pick([9, 30, 1000])
    return { root: wired(many, (k) => (n > 11 && r.chance(0.3) ? r.pick([1, k - 1]) : r.int(1, k - 1)), () => r.int(1, 2), () => r.int(-most, most)), dials: r.list(turns, () => r.int(0, many - 1)), numbers: r.list(turns, () => r.int(-most, most)) }
  },
  worst: (n) => ({ root: wired(half(n), () => 1, () => 1, () => 1), dials: range(0, n).map((i) => half(n) - 1 - (i % Math.min(10, half(n)))), numbers: range(0, n).map((i) => i % 1000) }),

  approaches: [
    {
      id: 'recompute-the-way-up',
      name: 'Work out the boxes above the dial again',
      time: 'O(n + q · h)', space: 'O(n)', growth: false,
      cost: 'q is the number of turns, h the number of levels. Each turn goes through all boxes above its dial. In a broad machine these are 15, in one long line up to 24,999.',
      idea: [
        'Keep the number that each part passes on. Work them all out once, from the lowest level up.',
        'When a dial is turned, only the boxes above it can show another number. Go up from the dial and work out each box again from the two numbers below it. What comes out at the top is the next answer.',
      ],
      right: 'A box depends on nothing but the parts below it. If the dial is not among them, its number stays. On the way up both numbers below a box are right already when it is its turn: one was just worked out, the other did not change.',
      use: 'For machines with few levels, or when dials are turned only now and then.',
      views: { tree: { type: 'tree', label: 'the machine, below: number passed on' }, shown: { type: 'row', label: 'display after each turn', index: false } },
      *steps({ root, dials, numbers }) {
        const m = machine(root), v = passed(m), shown = []
        const draw = (at, say, vars, tone) => ({ at, say, vars, tree: { cells: m.value.map((_, i) => sign(m, i)), kids: m.kids, root: 0, tone, notes: Object.fromEntries(m.value.map((_, i) => i).filter((i) => m.kids[i].length || v[i] !== m.value[i]).map((i) => [i, v[i]])) }, shown: { cells: [...shown, ...Array(dials.length - shown.length).fill('')], tone: { kept: range(0, shown.length) } } })
        yield draw(m.kids[0].length ? ['own', 'begin'] : 'own', `${m.kids[0].length ? 'Work out every box once, from the lowest level up.' : 'There is no box, only one dial.'} The display begins with ${v[0]}.`, {}, { kept: range(0, m.value.length).filter((i) => m.kids[i].length) })
        for (const [k, d] of dials.entries()) {
          let i = m.dials[d]
          const way = [i], was = m.value[i]
          m.value[i] = numbers[k]
          v[i] = rest(numbers[k])
          if (i === 0) shown.push(v[0])
          yield draw(i ? 'set' : ['set', 'note'], `Turn ${k + 1}: dial ${d} goes from ${was} to ${numbers[k]}${v[i] === numbers[k] ? '' : `, as a remainder ${v[i]}`}.${i ? ' Only the boxes above it can change.' : ' It is the display.'}`, { dial: d, number: numbers[k] }, { now: [i] })
          while (i) {
            i = m.above[i]
            const [a, b] = m.kids[i].map((x) => v[x]), old = v[i]
            v[i] = work(m, v, i)
            if (i === 0) shown.push(v[0])
            const sum = m.value[i] === 1 ? a + b : a * b
            yield draw([m.value[i] === 1 ? 'plus' : 'times', ...(i ? [] : ['note'])], `${a} ${m.value[i] === 1 ? '+' : '·'} ${b} = ${sum}${sum === v[i] ? '' : `, remainder ${v[i]}`}. ${i ? `This box showed ${old} before.` : `That is the top, so ${v[0]} goes into the answer.`}`, { dial: d, number: numbers[k] }, { now: [i], pair: m.kids[i], kept: way.slice(0, -1) })
            way.push(i)
          }
        }
        yield draw('end', `All turns are done: ${shown.join(', ')}.`, {}, { good: [0] })
        return shown
      },
      code: {
        python: `
def display_after_turns(root, dials, numbers):
    m = 1000003
    parts, above, low = [root], [0], []
    for i, part in enumerate(parts):
        low.append(len(parts) if part.left else 0)
        if part.left:
            parts += [part.left, part.right]
            above += [i, i]
    ends, waiting = [], [0]
    while waiting:
        i = waiting.pop()
        if low[i]:
            waiting += [low[i] + 1, low[i]]
        else:
            ends.append(i)
    value = [part.value % m for part in parts]                   #@ own
    for i in range(len(parts) - 1, -1, -1):
        if low[i]:
            a, b = value[low[i]], value[low[i] + 1]
            value[i] = (a + b if parts[i].value == 1 else a * b) % m  #@ begin
    shown = []
    for dial, number in zip(dials, numbers):
        i = ends[dial]
        value[i] = number % m                                    #@ set
        while i:
            i = above[i]
            a, b = value[low[i]], value[low[i] + 1]
            if parts[i].value == 1:
                value[i] = (a + b) % m                           #@ plus
            else:
                value[i] = a * b % m                             #@ times
        shown.append(value[0])                                   #@ note
    return shown                                                 #@ end
`,
        js: `
function displayAfterTurns(root, dials, numbers) {
  const m = 1000003, parts = [root], above = [0], low = [];
  for (let i = 0; i < parts.length; i++) {
    low[i] = parts[i].left ? parts.length : 0;
    if (!low[i]) continue;
    parts.push(parts[i].left, parts[i].right);
    above.push(i, i);
  }
  const ends = [], waiting = [0];
  while (waiting.length) {
    const i = waiting.pop();
    if (low[i]) waiting.push(low[i] + 1, low[i]);
    else ends.push(i);
  }
  const value = parts.map((part) => ((part.value % m) + m) % m);  //@ own
  for (let i = parts.length - 1; i >= 0; i--) {
    if (!low[i]) continue;
    const a = value[low[i]], b = value[low[i] + 1];
    value[i] = (parts[i].value === 1 ? a + b : a * b) % m;       //@ begin
  }
  const shown = [];
  dials.forEach((dial, k) => {
    let i = ends[dial];
    value[i] = ((numbers[k] % m) + m) % m;                       //@ set
    while (i > 0) {
      i = above[i];
      const a = value[low[i]], b = value[low[i] + 1];
      if (parts[i].value === 1) value[i] = (a + b) % m;          //@ plus
      else value[i] = (a * b) % m;                               //@ times
    }
    shown.push(value[0]);                                        //@ note
  });
  return shown;                                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] displayAfterTurns(TreeNode root, int[] dials, int[] numbers) {
    int m = 1000003;
    List<TreeNode> parts = new ArrayList<>(List.of(root));
    int[] above = new int[50001], low = new int[50001], kind = new int[50001];
    for (int i = 0; i < parts.size(); i++) {
      TreeNode part = parts.get(i);
      kind[i] = part.value;
      if (part.left == null) continue;
      low[i] = parts.size();
      above[low[i]] = above[low[i] + 1] = i;
      parts.addAll(List.of(part.left, part.right));
    }
    List<Integer> ends = new ArrayList<>();
    Deque<Integer> waiting = new ArrayDeque<>(List.of(0));
    while (!waiting.isEmpty()) {
      int i = waiting.pop();
      if (low[i] == 0) { ends.add(i); continue; }
      waiting.push(low[i] + 1);
      waiting.push(low[i]);
    }
    long[] value = new long[parts.size()];
    for (int i = parts.size() - 1; i >= 0; i--) {
      if (low[i] == 0) { value[i] = Math.floorMod(kind[i], m); continue; }  //@ own
      long a = value[low[i]], b = value[low[i] + 1];
      value[i] = (kind[i] == 1 ? a + b : a * b) % m;             //@ begin
    }
    int[] shown = new int[dials.length];
    for (int k = 0; k < dials.length; k++) {
      int i = ends.get(dials[k]);
      value[i] = Math.floorMod(numbers[k], m);                   //@ set
      while (i > 0) {
        i = above[i];
        long a = value[low[i]], b = value[low[i] + 1];
        if (kind[i] == 1) value[i] = (a + b) % m;                //@ plus
        else value[i] = a * b % m;                               //@ times
      }
      shown[k] = (int) value[0];                                 //@ note
    }
    return shown;                                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> displayAfterTurns(TreeNode* root, const vector<int>& dials,
                              const vector<int>& numbers) {
  const long long m = 1000003;
  vector<TreeNode*> parts = {root};
  vector<int> above = {0}, low, kind;
  for (int i = 0; i < (int)parts.size(); i++) {
    TreeNode* part = parts[i];
    kind.push_back(part->value);
    low.push_back(part->left ? parts.size() : 0);
    if (!part->left) continue;
    parts.insert(parts.end(), {part->left, part->right});
    above.insert(above.end(), {i, i});
  }
  vector<int> ends, waiting = {0}, shown;
  while (!waiting.empty()) {
    int i = waiting.back();
    waiting.pop_back();
    if (low[i]) waiting.insert(waiting.end(), {low[i] + 1, low[i]});
    else ends.push_back(i);
  }
  vector<long long> value(parts.size());
  for (int i = (int)parts.size() - 1; i >= 0; i--) {
    if (!low[i]) { value[i] = (kind[i] + m) % m; continue; }     //@ own
    long long a = value[low[i]], b = value[low[i] + 1];
    value[i] = (kind[i] == 1 ? a + b : a * b) % m;               //@ begin
  }
  for (size_t k = 0; k < dials.size(); k++) {
    int i = ends[dials[k]];
    value[i] = (numbers[k] + m) % m;                             //@ set
    while (i > 0) {
      i = above[i];
      long long a = value[low[i]], b = value[low[i] + 1];
      if (kind[i] == 1) value[i] = (a + b) % m;                  //@ plus
      else value[i] = a * b % m;                                 //@ times
    }
    shown.push_back(value[0]);                                   //@ note
  }
  return shown;                                                  //@ end
}
`,
      },
    },
    {
      id: 'heavy-ways-as-steps',
      name: 'Heavy ways, each one chain of steps',
      time: 'O(n + q · log² n)', space: 'O(n)', growth: false,
      cost: 'q is the number of turns. A dial reaches the display over at most 15 ways, and on each one a segment tree mends at most 15 places. Long ways are few, so it is far less in practice.',
      idea: [
        'A box with a fixed number s on one side does a small step with the number x from the other side: x + s or s · x. Both have the form a·x + b. If a second step c·x + d lies below it, both together are a·(c·x + d) + b, again one step. So any stretch of a way melts into a single step, and a segment tree keeps these stretches ready.',
        'Now cut the machine into ways. From each box go on to the side with more parts below it, down to a dial. The other side begins a way of its own. The dial at the lower end is a step too: 0·x + its number.',
        'A turn changes one step at the lower end of a way. The segment tree of this way gives its new result, and that is the number s at the side of a box on the next way above. This goes on until the way that begins at the top.',
      ],
      right: 'Joining steps is only putting one into the other, so a way always gives what its boxes would give one by one. The upper step has to stay on the left, because the two cannot be exchanged. And each time you leave a way at its top, you come from the smaller side of a box. The part of the machine below you at least doubles there, and with 49,999 nodes that happens at most 15 times.',
      use: 'When single numbers of a tree change and a result from the whole tree is asked each time. It works for all rules that are a step of one kind on a way, also for the best choice with or without a node.',
      views: { tree: { type: 'tree', label: 'the machine, heavy ways as thick lines' }, way: { type: 'grid', label: 'one way from the top down, and its joins' }, shown: { type: 'row', label: 'display after each turn', index: false } },
      *steps({ root, dials, numbers }) {
        const m = machine(root), n = m.value.length, size = Array(n).fill(1), top = range(0, n), place = Array(n).fill(0), ways = {}, shown = []
        for (let i = n - 1; i > 0; i--) size[m.above[i]] += size[i]
        for (let i = 0; i < n; i++) if (m.kids[i].length) { const [a, b] = m.kids[i], big = size[a] >= size[b] ? a : b; top[big] = top[i]; place[big] = place[i] + 1 }
        for (let i = 0; i < n; i++) (ways[top[i]] ??= { parts: [] }).parts.push(i)
        const wide = Math.max(...Object.values(ways).map((w) => { w.width = 1; while (w.width < w.parts.length) w.width *= 2; w.step = Array(2 * w.width).fill(null).map(() => [1, 0]); return w.width }))
        const rows = Math.log2(wide) + 1
        const step = (i, x) => (m.value[i] === 1 ? [1, x] : [x, 0]), sideOf = (i) => m.kids[i].find((k) => top[k] === k)
        for (let i = n - 1; i >= 0; i--) {
          const w = ways[top[i]]
          w.step[w.width + place[i]] = m.kids[i].length ? step(i, ways[sideOf(i)].step[1][1]) : [0, rest(m.value[i])]
          if (top[i] === i) for (let k = w.width - 1; k > 0; k--) w.step[k] = join(w.step[2 * k], w.step[2 * k + 1])
        }
        // Place k of the segment tree: its row, counted from the steps themselves, and its first column.
        const cellOf = (w, k) => { let low = k, up = 0; while (low < w.width) { low *= 2; up++ } return [up, low - w.width] }
        const grid = (w, tone = {}) => {
          const out = range(0, rows).map(() => Array(wide).fill(''))
          for (let k = 1; k < 2 * w.width; k++) { const [r, c] = cellOf(w, k); if (k < w.width || c < w.parts.length) out[r][c] = short(w.step[k]) }
          return { rows: out, left: range(0, rows).map((r) => (r ? `${2 ** r} joined` : 'steps')), tone: Object.fromEntries(Object.entries(tone).map(([name, ks]) => [name, ks.map((k) => cellOf(w, k))])) }
        }
        const main = ways[0].parts, others = Object.values(ways).filter((w) => w !== ways[0] && w.parts.length > 1).flatMap((w) => w.parts)
        const draw = (at, say, vars, now, way) => ({ at, say, vars, tree: { cells: m.value.map((_, i) => sign(m, i)), kids: m.kids, root: 0, tone: { kept: main.filter((i) => !now.includes(i)), pair: others.filter((i) => !now.includes(i)), now } }, ...(way && { way }), shown: { cells: [...shown, ...Array(dials.length - shown.length).fill('')], tone: { kept: range(0, shown.length) } } })
        yield draw(n === 1 ? [] : 'ways', n === 1 ? 'One dial and no box, so there is a single way with one step.' : 'From each box the way goes on to the side with more parts. If both are equal, it goes left.', {}, [], grid(ways[0]))
        if (n > 1) { const i = 0, s = ways[sideOf(0)].step[1][1]; yield draw('steps', `The box at the top has ${signed(s)} at its side, so it makes ${long(step(i, s))} out of x. Each box on the way is such a step.`, {}, [0, sideOf(0)], grid(ways[0], { now: [ways[0].width] })) }
        for (const [k, d] of dials.entries()) {
          let i = m.dials[d], fresh = [0, rest(numbers[k])]
          const vars = { dial: d, number: numbers[k] }, was = m.value[i]
          m.value[i] = numbers[k]
          for (let first = true; ; first = false) {
            const w = ways[top[i]], at = w.width + place[i], x = fresh[0] === 0 || m.value[i] === 1 ? fresh[1] : fresh[0]
            w.step[at] = fresh
            const say = first ? `Turn ${k + 1}: dial ${d} goes from ${was} to ${numbers[k]}. It is the lower end of ${w.parts.length === 1 ? 'a way of its own' : `a way with ${w.parts.length} parts`}.` : `The result ${signed(x)} is at the side of this ${m.value[i] === 1 ? 'plus' : 'times'} box, on the next way. Its step is now ${long(fresh)}.`
            yield draw(['put', ...(first ? [] : ['side'])], say, vars, [i], grid(w, { now: [at] }))
            for (let p = at >> 1; p > 0; p >>= 1) {
              const upper = w.step[2 * p], lower = w.step[2 * p + 1], empty = cellOf(w, 2 * p + 1)[1] >= w.parts.length
              w.step[p] = join(upper, lower)
              yield draw('join', empty ? `Nothing lies further down here, so ${long(upper)} stays as it is.` : lower[0] === 0 ? `Put ${signed(lower[1])} into ${long(upper)}: that gives ${long(w.step[p])}.` : `Put ${long(lower)} into ${long(upper)} above it: that gives ${long(w.step[p])}.`, vars, [i], grid(w, { now: [p], pair: empty ? [2 * p] : [2 * p, 2 * p + 1] }))
            }
            if (top[i] === 0) break
            const s = w.step[1][1]
            i = m.above[top[i]]
            fresh = step(i, s)
          }
          shown.push(ways[0].step[1][1])
          yield draw('note', near(shown.at(-1)) < 0 ? `This way begins at the top. Its result ${signed(shown.at(-1))} is the remainder ${shown.at(-1)}, and that is on the display.` : `This way begins at the top, so its result ${shown.at(-1)} is on the display.`, vars, [0], grid(ways[0], { good: [1] }))
        }
        return shown
      },
      code: {
        python: `
def display_after_turns(root, dials, numbers):
    m = 1000003
    parts, above, low = [root], [0], []
    for i, part in enumerate(parts):
        low.append(len(parts) if part.left else 0)
        if part.left:
            parts += [part.left, part.right]
            above += [i, i]
    n = len(parts)
    size, top, place, longest = [1] * n, list(range(n)), [0] * n, [1] * n
    for i in range(n - 1, 0, -1):
        size[above[i]] += size[i]
    for i in range(n):
        if low[i]:
            big = low[i] + (size[low[i]] < size[low[i] + 1])
            top[big], place[big] = top[i], place[i] + 1          #@ ways
            longest[top[i]] = place[big] + 1
    ends, waiting = [], [0]
    while waiting:
        i = waiting.pop()
        if low[i]:
            waiting += [low[i] + 1, low[i]]
        else:
            ends.append(i)
    ways, width = [None] * n, [0] * n
    for i in range(n - 1, -1, -1):
        t = top[i]
        if not ways[t]:
            width[t] = 1
            while width[t] < longest[t]:
                width[t] *= 2
            ways[t] = [1] * (2 * width[t]), [0] * (2 * width[t])
        a, b = ways[t]
        k = width[t] + place[i]
        if not low[i]:
            a[k], b[k] = 0, parts[i].value % m
        else:
            side = low[i] + (top[low[i]] == t)
            s = ways[side][1][1]
            a[k], b[k] = (1, s) if parts[i].value == 1 else (s, 0)  #@ steps
        if t == i:
            for k in range(width[t] - 1, 0, -1):
                a[k] = a[2 * k] * a[2 * k + 1] % m
                b[k] = (a[2 * k] * b[2 * k + 1] + b[2 * k]) % m
    shown = []
    for dial, number in zip(dials, numbers):
        i, step = ends[dial], (0, number % m)
        while True:
            t = top[i]
            a, b = ways[t]
            k = width[t] + place[i]
            a[k], b[k] = step                                    #@ put
            k //= 2
            while k:
                a[k] = a[2 * k] * a[2 * k + 1] % m               #@ join
                b[k] = (a[2 * k] * b[2 * k + 1] + b[2 * k]) % m  #@ join
                k //= 2
            if t == 0:
                break
            i = above[t]
            step = (1, b[1]) if parts[i].value == 1 else (b[1], 0)  #@ side
        shown.append(b[1])                                       #@ note
    return shown
`,
        js: `
function displayAfterTurns(root, dials, numbers) {
  const m = 1000003, parts = [root], above = [0], low = [];
  for (let i = 0; i < parts.length; i++) {
    low[i] = parts[i].left ? parts.length : 0;
    if (!low[i]) continue;
    parts.push(parts[i].left, parts[i].right);
    above.push(i, i);
  }
  const n = parts.length, size = new Array(n).fill(1), top = parts.map((_, i) => i);
  const place = new Array(n).fill(0), longest = new Array(n).fill(1);
  for (let i = n - 1; i > 0; i--) size[above[i]] += size[i];
  for (let i = 0; i < n; i++) {
    if (!low[i]) continue;
    const big = size[low[i]] < size[low[i] + 1] ? low[i] + 1 : low[i];
    top[big] = top[i];                                           //@ ways
    place[big] = place[i] + 1;                                   //@ ways
    longest[top[i]] = place[big] + 1;
  }
  const ends = [], waiting = [0], start = [], width = [], a = [], b = [];
  while (waiting.length) {
    const i = waiting.pop();
    if (low[i]) waiting.push(low[i] + 1, low[i]);
    else ends.push(i);
  }
  const join = (t, k) => {
    const here = start[t] + k, upper = start[t] + 2 * k, lower = upper + 1;
    a[here] = (a[upper] * a[lower]) % m;                         //@ join
    b[here] = (a[upper] * b[lower] + b[upper]) % m;              //@ join
  };
  for (let i = n - 1; i >= 0; i--) {
    const t = top[i];
    if (start[t] === undefined) {
      width[t] = 1;
      while (width[t] < longest[t]) width[t] *= 2;
      start[t] = a.length;
      for (let k = 0; k < 2 * width[t]; k++) { a.push(1); b.push(0); }
    }
    const k = start[t] + width[t] + place[i];
    if (!low[i]) {
      a[k] = 0;
      b[k] = ((parts[i].value % m) + m) % m;
    } else {
      const side = top[low[i]] === t ? low[i] + 1 : low[i], s = b[start[side] + 1];
      [a[k], b[k]] = parts[i].value === 1 ? [1, s] : [s, 0];     //@ steps
    }
    if (t === i) for (let j = width[t] - 1; j > 0; j--) join(t, j);
  }
  return dials.map((dial, turn) => {
    let i = ends[dial], step = [0, ((numbers[turn] % m) + m) % m];
    while (true) {
      const t = top[i];
      let k = width[t] + place[i];
      a[start[t] + k] = step[0];                                 //@ put
      b[start[t] + k] = step[1];                                 //@ put
      for (k >>= 1; k > 0; k >>= 1) join(t, k);
      const s = b[start[t] + 1];
      if (t === 0) return s;                                     //@ note
      i = above[t];
      step = parts[i].value === 1 ? [1, s] : [s, 0];             //@ side
    }
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static final int M = 1000003, MOST = 50001;
  static long[] a = new long[4 * MOST], b = new long[4 * MOST];

  static int[] displayAfterTurns(TreeNode root, int[] dials, int[] numbers) {
    List<TreeNode> parts = new ArrayList<>(List.of(root));
    int[] above = new int[MOST], low = new int[MOST];
    int[] kind = new int[MOST], size = new int[MOST];
    for (int i = 0; i < parts.size(); i++) {
      TreeNode part = parts.get(i);
      kind[i] = part.value;
      if (part.left == null) continue;
      low[i] = parts.size();
      above[low[i]] = above[low[i] + 1] = i;
      parts.addAll(List.of(part.left, part.right));
    }
    int n = parts.size(), used = 0;
    int[] top = new int[n], place = new int[n], longest = new int[n];
    int[] start = new int[n], width = new int[n];
    for (int i = n - 1; i >= 0; i--) {
      top[i] = i;
      size[i]++;
      if (i > 0) size[above[i]] += size[i];
    }
    for (int i = 0; i < n; i++) {
      longest[top[i]] = place[i] + 1;
      if (low[i] == 0) continue;
      int big = size[low[i]] < size[low[i] + 1] ? low[i] + 1 : low[i];
      top[big] = top[i];                                         //@ ways
      place[big] = place[i] + 1;                                 //@ ways
    }
    List<Integer> ends = new ArrayList<>();
    Deque<Integer> waiting = new ArrayDeque<>(List.of(0));
    while (!waiting.isEmpty()) {
      int i = waiting.pop();
      if (low[i] == 0) { ends.add(i); continue; }
      waiting.push(low[i] + 1);
      waiting.push(low[i]);
    }
    for (int i = n - 1; i >= 0; i--) {
      int t = top[i];
      if (width[t] == 0) {
        width[t] = 1;
        while (width[t] < longest[t]) width[t] *= 2;
        start[t] = used;
        used += 2 * width[t];
        for (int k = start[t]; k < used; k++) { a[k] = 1; b[k] = 0; }
      }
      int side = low[i] > 0 && top[low[i]] == t ? low[i] + 1 : low[i];
      int k = start[t] + width[t] + place[i];
      if (low[i] == 0) put(k, 0, Math.floorMod(kind[i], M));
      else put(k, kind[i], b[start[side] + 1]);                  //@ steps
      if (t == i) for (int j = width[t] - 1; j > 0; j--) join(start[t], j);
    }
    int[] shown = new int[dials.length];
    for (int turn = 0; turn < dials.length; turn++) {
      int i = ends.get(dials[turn]), rule = 0;
      long s = Math.floorMod(numbers[turn], M);
      while (true) {
        int t = top[i], k = width[t] + place[i];
        put(start[t] + k, rule, s);                              //@ put
        for (k /= 2; k > 0; k /= 2) join(start[t], k);
        s = b[start[t] + 1];
        if (t == 0) break;
        i = above[t];
        rule = kind[i];                                          //@ side
      }
      shown[turn] = (int) s;                                     //@ note
    }
    return shown;
  }

  // A dial is 0x + s, a plus box x + s, a times box sx.
  static void put(int k, int rule, long s) {
    a[k] = rule == 0 ? 0 : rule == 1 ? 1 : s;
    b[k] = rule == 2 ? 0 : s;
  }

  static void join(int start, int k) {
    int upper = start + 2 * k, lower = upper + 1;
    a[start + k] = a[upper] * a[lower] % M;                      //@ join
    b[start + k] = (a[upper] * b[lower] + b[upper]) % M;         //@ join
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const long long M = 1000003;
struct Step { long long a = 1, b = 0; };
Step below(Step upper, Step lower) {
  return {upper.a * lower.a % M, (upper.a * lower.b + upper.b) % M}; //@ join
}

vector<int> displayAfterTurns(TreeNode* root, const vector<int>& dials,
                              const vector<int>& numbers) {
  vector<TreeNode*> parts = {root};
  vector<int> above = {0}, low, kind;
  for (int i = 0; i < (int)parts.size(); i++) {
    TreeNode* part = parts[i];
    kind.push_back(part->value);
    low.push_back(part->left ? parts.size() : 0);
    if (!part->left) continue;
    parts.insert(parts.end(), {part->left, part->right});
    above.insert(above.end(), {i, i});
  }
  int n = parts.size();
  vector<int> size(n, 1), top(n), place(n), longest(n), width(n);
  for (int i = n - 1; i >= 0; i--) { top[i] = i; if (i > 0) size[above[i]] += size[i]; }
  for (int i = 0; i < n; i++) {
    longest[top[i]] = place[i] + 1;
    if (!low[i]) continue;
    int big = size[low[i]] < size[low[i] + 1] ? low[i] + 1 : low[i];
    top[big] = top[i];                                           //@ ways
    place[big] = place[i] + 1;                                   //@ ways
  }
  vector<int> ends, waiting = {0}, shown;
  while (!waiting.empty()) {
    int i = waiting.back();
    waiting.pop_back();
    if (low[i]) waiting.insert(waiting.end(), {low[i] + 1, low[i]});
    else ends.push_back(i);
  }
  auto stepOf = [&](int i, long long s) { return kind[i] == 1 ? Step{1, s} : Step{s, 0}; };
  vector<vector<Step>> ways(n);
  for (int i = n - 1; i >= 0; i--) {
    int t = top[i];
    if (!width[t]) {
      for (width[t] = 1; width[t] < longest[t];) width[t] *= 2;
      ways[t].resize(2 * width[t]);
    }
    Step& here = ways[t][width[t] + place[i]];
    if (!low[i]) here = {0, (kind[i] + M) % M};
    else here = stepOf(i, ways[top[low[i]] == t ? low[i] + 1 : low[i]][1].b); //@ steps
    if (t != i) continue;
    vector<Step>& way = ways[t];
    for (int k = width[t] - 1; k > 0; k--) way[k] = below(way[2 * k], way[2 * k + 1]);
  }
  for (int turn = 0; turn < (int)dials.size(); turn++) {
    int i = ends[dials[turn]];
    Step step = {0, (numbers[turn] + M) % M};
    while (true) {
      vector<Step>& way = ways[top[i]];
      int k = width[top[i]] + place[i];
      way[k] = step;                                             //@ put
      for (k /= 2; k > 0; k /= 2) way[k] = below(way[2 * k], way[2 * k + 1]);
      step = way[1];
      if (top[i] == 0) break;
      i = above[top[i]];
      step = stepOf(i, step.b);                                  //@ side
    }
    shown.push_back(step.b);                                     //@ note
  }
  return shown;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the turns before',
      js: `
function displayAfterTurns(root, dials, numbers) {
  const m = 1000003, ends = [], above = new Map(), open = [root];
  while (open.length) {
    const x = open.pop();
    if (!x.left) { ends.push(x); continue; }
    above.set(x.left, x).set(x.right, x);
    open.push(x.right, x.left);
  }
  const order = [root], now = new Map();
  for (const x of order) if (x.left) order.push(x.left, x.right);
  for (const x of order.reverse()) now.set(x, x.left ? (x.value === 1 ? now.get(x.left) + now.get(x.right) : now.get(x.left) * now.get(x.right)) % m : (x.value + m) % m);
  return dials.map((d, k) => {
    let x = ends[d], v = (numbers[k] + m) % m;
    for (let up = above.get(x); up; x = up, up = above.get(up)) {
      const other = now.get(up.left === x ? up.right : up.left);
      v = (up.value === 1 ? v + other : v * other) % m;
    }
    return v;
  });
}
`,
    },
    {
      name: 'Lets remainders be negative',
      js: `
function displayAfterTurns(root, dials, numbers) {
  const m = 1000003, ends = [], above = new Map(), open = [root], order = [root], now = new Map();
  while (open.length) {
    const x = open.pop();
    if (!x.left) { ends.push(x); continue; }
    above.set(x.left, x).set(x.right, x);
    open.push(x.right, x.left);
  }
  const work = (x) => (x.value === 1 ? now.get(x.left) + now.get(x.right) : now.get(x.left) * now.get(x.right)) % m;
  for (const x of order) if (x.left) order.push(x.left, x.right);
  for (const x of order.reverse()) now.set(x, x.left ? work(x) : x.value);
  return dials.map((d, k) => {
    let x = ends[d];
    now.set(x, numbers[k]);
    while ((x = above.get(x))) now.set(x, work(x));
    return now.get(root);
  });
}
`,
    },
    {
      name: 'Takes the remainder only in the end',
      js: `
function displayAfterTurns(root, dials, numbers) {
  const m = 1000003, ends = [], above = new Map(), open = [root], order = [root], now = new Map();
  while (open.length) {
    const x = open.pop();
    if (!x.left) { ends.push(x); continue; }
    above.set(x.left, x).set(x.right, x);
    open.push(x.right, x.left);
  }
  const work = (x) => (x.value === 1 ? now.get(x.left) + now.get(x.right) : now.get(x.left) * now.get(x.right));
  for (const x of order) if (x.left) order.push(x.left, x.right);
  for (const x of order.reverse()) now.set(x, x.left ? work(x) : x.value);
  return dials.map((d, k) => {
    let x = ends[d];
    now.set(x, numbers[k]);
    while ((x = above.get(x))) now.set(x, work(x));
    const v = now.get(root);
    return Number.isFinite(v) ? ((v % m) + m) % m : 0;
  });
}
`,
    },
    {
      name: 'Divides the old number out',
      js: `
function displayAfterTurns(root, dials, numbers) {
  const m = 1000003, ends = [], above = new Map(), open = [root], order = [root], now = new Map();
  while (open.length) {
    const x = open.pop();
    if (!x.left) { ends.push(x); continue; }
    above.set(x.left, x).set(x.right, x);
    open.push(x.right, x.left);
  }
  for (const x of order) if (x.left) order.push(x.left, x.right);
  for (const x of order.reverse()) now.set(x, x.left ? (x.value === 1 ? now.get(x.left) + now.get(x.right) : now.get(x.left) * now.get(x.right)) : x.value);
  return dials.map((d, k) => {
    let x = ends[d], was = now.get(x), v = numbers[k];
    now.set(x, v);
    while ((x = above.get(x))) {
      const old = now.get(x);
      v = x.value === 1 ? old - was + v : was === 0 ? 0 : old / was * v;
      now.set(x, v);
      was = old;
    }
    const end = Math.round(now.get(root));
    return Number.isFinite(end) ? ((end % m) + m) % m : 0;
  });
}
`,
    },
    {
      name: 'Reads the formula without brackets',
      js: `
function displayAfterTurns(root, dials, numbers) {
  const m = 1000003, line = [], signs = [], open = [root];
  while (open.length) {
    const x = open.pop();
    if (typeof x === 'number') signs.push(x);
    else if (x.left) open.push(x.right, x.value, x.left);
    else line.push((x.value + m) % m);
  }
  return dials.map((d, k) => {
    line[d] = (numbers[k] + m) % m;
    let sum = 0, product = line[0];
    signs.forEach((s, i) => {
      if (s === 2) product = product * line[i + 1] % m;
      else { sum += product; product = line[i + 1]; }
    });
    return (sum + product) % m;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Joining two steps the wrong way round', text: 'x + 5 first and then 2x gives 2x + 10, but 2x first and then x + 5 gives 2x + 5. In the segment tree the left place is the upper box, and it comes last: put the lower step into the upper one.' },
    { title: 'Keeping negative remainders', text: 'In JavaScript, Java and C++ `-4 % 1000003` is −4. Add 1,000,003 when a number comes in from a dial. After that, sums and products stay at 0 or above.', wrong: 'Lets remainders be negative', shows: { root: [2, 3, 4], dials: [0], numbers: [-1] } },
    { title: 'Repairing a product by dividing', text: '“Divide by the old factor, multiply by the new one” breaks at the first 0, and with remainders a plain division is wrong anyway. Work out the product again from both sides.', wrong: 'Divides the old number out', shows: { root: [2, 1, 6, 4, 5], dials: [2, 2, 0], numbers: [0, 3, 1] } },
    { title: 'Letting products grow', text: 'A few factors of 1,000 are enough to lose the last digits of a number with decimals, or to run over 64 bits. Take the remainder after every single step.', wrong: 'Takes the remainder only in the end', shows: { root: [2, 2, 2, 999, 997, 995, 2, null, null, null, null, null, null, 993, 2, null, null, 991, 989], dials: [0, 5], numbers: [987, 985] } },
  ],
  questions: [
    { q: 'Why not a segment tree over the whole formula?', a: 'Written as a line, the formula has brackets, and stretches of the line have no value of their own. On a way from top to bottom everything beside it is a finished number. That is what makes the boxes there small steps that can be joined.' },
    { q: 'What if a box could subtract?', a: 'Nothing changes. Left minus right is x − s if the way goes on to the left and −x + s if it goes on to the right. Both are steps a·x + b.' },
    { q: 'Could the boxes change as well?', a: 'Yes. A box that turns from plus to times gets another step at its place, with the same number at its side. Put it there, mend the joins above it and go on as after a turn.' },
    { q: 'Is there a way with only one log?', a: 'Yes. You can build the trees so that a way with a heavy side branch has that place closer to its root. Then all ways together are only O(log n) levels high. The code is trickier and rarely faster at this size.' },
    { q: 'What if all turns are known beforehand?', a: 'Then you can split the list of turns in halves, and each time melt together all boxes whose dials are not turned in that half. It needs no heavy ways, but it cannot answer at once.' },
  ],
  related: ['sums-below-a-node-while-values-change', 'fewest-turned-leaves-for-the-wished-result', 'distance-between-many-pairs'],
}
