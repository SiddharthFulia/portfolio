const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const MOST = 1000000, LATEST = 1000000000
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`

const sizesOf = (steps) => steps.reduce((sizes, [kind, s, x]) => { sizes.push(kind === 1 ? sizes[s] + 1 : kind === 2 ? Math.max(0, sizes[s] - 1) : sizes[s] + sizes[x]); return sizes }, [0])

// The lines of all sheets written out, for the small pictures
function sheetsOf(steps) {
  const sheets = [[]], out = []
  for (const [kind, s, x] of steps) {
    const line = kind === 1 ? [...sheets[s], x] : kind === 3 ? [...sheets[s], ...sheets[x]] : [...sheets[s]]
    line.sort((a, b) => a - b)
    if (kind === 2) out.push(line.length ? line.shift() : -1)
    sheets.push(line)
  }
  return { sheets, out }
}
const SHEETS = { type: 'grid', label: 'sheets and their orders, smallest first', look: 'table' }
function table(sheets, tone = {}) {
  const wide = Math.max(1, ...sheets.map((line) => line.length))
  return { left: sheets.map((_, i) => String(i)), rows: sheets.map((line) => range(0, wide).map((c) => line[c] ?? '')), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, [...new Set(list)].flatMap((r) => range(0, wide).map((c) => [r, c]))])) }
}

// Steps by chance that keep to the rules. Lengths are counted along
function stepsBy(r, n, { most = LATEST, kinds = [1, 1, 1, 2, 2, 3], near = Infinity, longest = MOST } = {}) {
  const sizes = [0], steps = []
  while (steps.length < n) {
    const last = sizes.length - 1, old = () => r.int(Math.max(0, last - near), last), s = old()
    let kind = r.pick(kinds), x = kind === 1 ? r.int(0, most) : r.int(0, 3) ? old() : r.int(0, last)
    if (kind === 3 && sizes[s] + sizes[x] > longest || kind === 1 && sizes[s] >= longest) kind = 2
    steps.push(kind === 2 ? [2, s] : [kind, s, x])
    sizes.push(kind === 1 ? sizes[s] + 1 : kind === 2 ? Math.max(0, sizes[s] - 1) : sizes[s] + sizes[x])
  }
  return { steps }
}

// Doubling and adding one order comes to exactly 1,000,000, and then some are baked
function million() {
  const steps = [[1, 0, LATEST]]
  for (const bit of MOST.toString(2).slice(1)) {
    steps.push([3, steps.length, steps.length])
    if (bit === '1') steps.push([1, steps.length, MOST + 7 * (steps.length - 2)])
  }
  return [...steps, ...range(0, 5).map((i) => [2, steps.length + i])]
}

// The trees of the last way, for the pictures. Empty branches are null
const edge = (t) => (t ? t.edge : 0)
function zip(a, b, fresh) {
  if (!a || !b) return a ?? b
  if (b.number < a.number) [a, b] = [b, a]
  let left = a.left, right = zip(a.right, b, fresh)
  if (edge(left) < edge(right)) [left, right] = [right, left]
  const t = { number: a.number, edge: edge(right) + 1, left, right }
  fresh.add(t)
  return t
}
function drawTrees(roots, tones) {
  const cells = [], kids = [], notes = [], tone = {}
  const put = (t, spine) => {
    if (!t) return null
    const at = cells.length
    cells.push(t.number)
    kids.push([])
    notes.push('')
    for (const [name, test] of Object.entries(tones)) if (test(t, spine)) (tone[name] ??= []).push(at)
    kids[at] = [put(t.left, false), put(t.right, spine)]
    return at
  }
  return { root: roots.map((t) => put(t, true)).filter((t) => t !== null), cells, kids, notes, tone }
}

const plain = ({ copy = '[...sheets[s]]', add = 'line.push(x);', both = 'line.push(...sheets[x]);', none = 'out.push(-1);', from = 's' } = {}) => `
function ordersBaked(steps) {
  const sheets = [[]], out = [];
  if (steps.length > 2000) return out;
  for (const [kind, older, x] of steps) {
    const s = ${from === 's' ? 'older' : from}, line = ${copy};
    if (line.length > 5000) return out;
    if (kind === 1) { ${add} }
    if (kind === 3) { ${both} }
    if (kind === 2) {
      if (line.length === 0) { ${none} } else {
        let best = 0;
        for (let i = 1; i < line.length; i++) if (line[i] < line[best]) best = i;
        out.push(line.splice(best, 1)[0]);
      }
    }
    sheets.push(line);
  }
  return out;
}
`

export default {
  rank: 11021,
  title: 'Join waiting lines of any older version',
  known: ['leftist heap', 'persistent heap'],
  also: ['persistent mergeable heap', 'meld two heaps and keep both', 'priority queue with versions'],
  level: 'very hard',
  sections: ['design', 'binary-trees'],
  parts: { heaps: 'undo-and-combine', design: 'undo-and-versions' },
  tags: ['heap', 'tree', 'recursion', 'design'],
  topics: ['heaps', 'trees'],
  about: 'A bakery joins waiting lines, also a line with itself, and every older sheet stays valid. Which order is baked next?',

  task: [
    'A bakery plans its day on sheets of paper. On each sheet stands a waiting line of orders, and an order is just a number: the minute at which it has to be ready. Sheet 0 is empty. Step `i`, counted from 1, writes sheet `i`, and all older sheets stay as they are.',
    '`[1, s, x]` writes the line of sheet `s` with one more order `x`. `[2, s]` writes the line of sheet `s` without its smallest number, because this order is baked first. An empty line stays empty.',
    '`[3, s, t]` writes the orders of the sheets `s` and `t` into one line. Both may be the same sheet, and then every order stands there twice as often as before.',
    'Return for each step of the second kind the number it has taken out, or -1 if the line was empty.',
  ],
  call: {
    name: 'ordersBaked',
    takes: { steps: { type: 'int[][]', label: 'Steps', min: 0, max: LATEST, least: 1, upTo: 50000, most: 8 } },
    gives: 'int[]',
    valid({ steps }) {
      const sizes = [0]
      for (const [i, step] of steps.entries()) {
        const [kind, s, x] = step
        if (![1, 2, 3].includes(kind) || step.length !== (kind === 2 ? 2 : 3)) return 'A step looks like [1, sheet, order], [2, sheet] or [3, sheet, sheet].'
        if (s > i || (kind === 3 && x > i)) return `There is no sheet ${Math.max(s, kind === 3 ? x : 0)} yet at step ${i + 1}.`
        const size = kind === 1 ? sizes[s] + 1 : kind === 2 ? Math.max(0, sizes[s] - 1) : sizes[s] + sizes[x]
        if (size > MOST) return `The line of sheet ${i + 1} would have more than 1,000,000 orders.`
        sizes.push(size)
      }
    },
  },
  examples: [
    { in: { steps: [[1, 0, 8], [1, 1, 5], [3, 2, 2], [2, 3], [2, 4], [2, 5], [2, 2]] }, out: [5, 5, 8, 5], why: 'Sheet 2 holds 5 and 8, and sheet 3 holds both twice: 5, 5, 8, 8. Three orders are baked from there, one after the other. The last step goes back to sheet 2, where the 5 still stands.' },
    { in: { steps: [[1, 0, 7], [1, 0, 3], [1, 2, 9], [3, 1, 3], [2, 4], [2, 5], [2, 3]] }, out: [3, 7, 3], why: 'Sheet 4 joins the 7 of sheet 1 with the 3 and the 9 of sheet 3. First 3 is baked, then 7. Sheet 3 has not changed.' },
    { in: { steps: [[2, 0], [1, 1, 4], [3, 2, 0], [2, 3], [2, 4]] }, out: [-1, 4, -1], why: 'Nothing can be taken from sheet 0, but sheet 1 is written all the same. It is empty, and so is sheet 4.' },
  ],
  limits: [
    { is: '1 to 50,000 steps', so: 'Every sheet may be used again, so none can be thrown away. All of them have to fit into the memory together.' },
    { is: 'No line gets longer than 1,000,000 orders', so: 'A line that is joined with itself doubles, and 20 doublings are enough for that. Nobody can write out thousands of such lines.', met: ({ steps }) => Math.max(...sizesOf(steps)) === MOST },
    { is: 'Orders from 0 to 1,000,000,000', so: 'Equal numbers are allowed. An order with the number 0 is not an empty line.' },
  ],
  hints: [
    'Two sheets that differ in a few orders could share the rest. What kind of heap could do that, one in a list or one made of nodes?',
    'Join two heaps of nodes: the smaller top stays on top, and the other heap is joined with one of its two branches. Which branch would you take so that you are done soon?',
    'Let every node know how many steps it is down its right edge, and exchange both branches where the right one is longer. How many orders must a heap have at least for a right edge of 20 nodes?',
  ],
  asks: {
    views: { sheets: SHEETS },
    *steps({ steps }) {
      const { sheets } = sheetsOf(steps), draw = (say, upTo, tone) => ({ say, sheets: table(sheets.slice(0, upTo + 1), tone) })
      yield draw('Sheet 0 is empty. Two steps add an order each: sheet 1 holds 8, and sheet 2 holds 5 and 8.', 2, { good: [1, 2] })
      yield draw('Sheet 2 is joined with itself. On sheet 3 each of its orders stands twice, and sheet 2 stays as it is.', 3, { now: [2], good: [3] })
      yield draw('The smallest order of sheet 3 is baked, a 5. Sheet 4 holds the rest.', 4, { now: [3], good: [4] })
      yield draw('It goes on from sheet 4 and then from sheet 5. They give 5 and 8.', 6, { now: [4, 5], good: [5, 6] })
      yield draw('The last step goes back to sheet 2. It gives its 5, whatever happened since. Return 5, 5, 8, 5.', 7, { now: [2], good: [7] })
    },
  },
  hidden: [
    { name: 'A single step', in: { steps: [[2, 0]] }, breaks: 'Looking for the smallest of nothing. There is one answer all the same, and it is -1.', catches: ['Says nothing about an empty line'] },
    { name: 'The order with the number 0', in: { steps: [[1, 0, 0], [2, 1], [2, 2], [1, 2, 0], [3, 4, 4], [2, 5], [2, 6], [2, 7]] }, breaks: 'Taking 0 for an empty line. The order 0 is real, and after the self-join it stands there twice.', catches: ['Joins a line with itself only once', 'Writes equal numbers once'] },
    { name: 'The older sheet is asked again', in: { steps: [[1, 0, 6], [1, 1, 2], [2, 2], [2, 2], [3, 1, 2], [2, 1], [2, 2]] }, breaks: 'Changing a sheet that is used again. Sheet 2 gives its 2 three times, and sheet 1 gives 6.', catches: ['Changes the older sheet', 'Always goes on from the newest sheet'] },
    { name: 'Empty lines are sheets as well', in: { steps: [[2, 0], [3, 0, 1], [2, 2], [1, 3, 7], [2, 4], [2, 5]] }, breaks: 'Leaving out a sheet because its line is empty. Then all later numbers mean other sheets.', catches: ['Writes no sheet for an empty line', 'Says nothing about an empty line'] },
    { name: 'Not first come, first served', in: { steps: [[1, 0, 9], [1, 1, 4], [1, 2, 6], [2, 3], [2, 4], [2, 5]] }, breaks: 'Baking in the order in which the numbers came. 9 came first but is baked last.', catches: ['Bakes in the order they came'] },
    { name: 'Equal numbers from two sheets', in: { steps: [[1, 0, 5], [1, 0, 5], [3, 1, 2], [1, 3, 5], [2, 4], [2, 5], [2, 6], [2, 7]] }, breaks: 'Keeping equal numbers only once. Three orders 5 are baked one after the other, and only then the line is empty.', catches: ['Writes equal numbers once'] },
    { name: 'Exactly a million orders', in: { steps: million() }, breaks: 'Writing out the lines. Only the smallest order is baked again and again, but the last sheet holds 1,000,000 of them.' },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Copying whole lines. Many sheets hold thousands of different numbers, and each one is still needed.', catches: ['write-every-line-anew'] },
    { name: 'Largest size, full trees', size: 50000, make: 'worst', breaks: 'Copying more than the two right edges. The trees are as full as they can be, so both edges have 18 nodes at each join.' },
    { name: 'Largest size, one long line for ever', size: 50000, make: (r, n) => { const half = n >> 1; return { steps: [...range(0, half).map((i) => [1, i, i + 1]), ...range(half, n).map((i) => (i % 2 ? [1, half, n + i] : [2, i % 4 ? half : i]))] } }, breaks: 'A heap that is flat only on average. The same long line is used again and again, and each time it costs the whole way.', catches: ['write-every-line-anew'] },
    { name: 'Largest size, one right edge that grows', size: 50000, make: (r, n) => { const half = n >> 1; return { steps: range(0, n).map((i) => (i === n - 1 ? [2, i] : i < half ? [1, i, i % 2 ? 900000000 + i : half - i] : [1, half, 900000000 + i])) } }, breaks: 'Exchanging the branches at every node without looking at the edges. Here that makes a right edge of 12,500 nodes, and every later step has to walk all of it.', catches: ['write-every-line-anew'] },
    { name: 'Largest size, doubled and baked', size: 50000, make: (r, n) => stepsBy(r, n, { kinds: [1, 1, 2, 3, 3], near: 3, most: 30000 }), breaks: 'Writing out lines that double. Nearly all of them come close to a million orders, and many numbers are equal.', catches: ['write-every-line-anew: js, java, cpp'], near: ['write-every-line-anew: python'] },
  ],
  random: (r, n = 0) => (n ? stepsBy(r, n, { near: 3, kinds: [1, 1, 1, 1, 2, 3] }) : stepsBy(r, r.int(1, 8), { most: r.pick([2, 9]), longest: 40 })),
  // Trees that are full on every level, and then the largest one joined with itself over and over
  worst(n) {
    const steps = []
    let full = 0, size = 0, number = 1000
    while (size * 4 + 2 <= MOST && steps.length + 4 <= n) {
      const i = steps.length
      steps.push([1, 0, number--], [3, i + 1, full], [3, i + 2, full])
      full = i + 3
      size = size * 2 + 1
    }
    while (steps.length < n) steps.push(steps.length % 10 ? [3, full, full] : [2, steps.length])
    return { steps }
  },

  approaches: [
    {
      id: 'write-every-line-anew',
      name: 'Write every line anew',
      time: 'O(q · d)', space: 'O(q · d)',
      growth: false,
      cost: 'For q steps and up to d different numbers in a line. Each step copies a whole sheet, and all sheets stay in the memory. With 50,000 sheets of thousands of numbers each that is billions of entries.',
      idea: [
        'Keep for each sheet which numbers stand on it and how often. So a line that doubles needs no more room than before, only its counts grow.',
        'Each step copies the older sheet and changes the copy. To bake an order, look for the smallest number and lower its count.',
      ],
      right: 'The copy is changed and never the original, so every older sheet stays as it was. The counts hold exactly the orders of the line, equal ones too.',
      use: 'When there are few different numbers, or when only some sheets have to be kept.',
      views: { sheets: SHEETS },
      *steps({ steps }) {
        const { sheets, out } = sheetsOf(steps)
        let baked = 0
        yield { at: 'begin', say: 'Sheet 0 is empty.', vars: {}, sheets: table(sheets.slice(0, 1)) }
        for (const [i, [kind, s, x]] of steps.entries()) {
          const one = out[baked], empty = kind === 2 && one === -1
          if (kind === 2) baked++
          yield {
            at: ['copy', ...(kind === 1 ? ['add'] : kind === 3 ? (sheets[x].length ? ['both'] : []) : [empty ? 'none' : 'bake']), 'keep'],
            say: `Sheet ${i + 1}: ${kind === 1 ? `copy sheet ${s} and add the order ${x}` : kind === 3 ? (s === x ? `copy sheet ${s} and count every order twice` : `copy sheet ${s} and add all orders of sheet ${x}`) : empty ? `sheet ${s} is empty, so the answer is -1` : `copy sheet ${s} and take out the smallest order, ${one}`}.`,
            vars: {}, sheets: table(sheets.slice(0, i + 2), { now: kind === 3 ? [s, x] : [s], good: [i + 1] }),
          }
        }
        yield { at: 'done', say: `Return what was baked: ${out.join(', ')}.`, vars: {}, sheets: table(sheets) }
        return out
      },
      code: {
        python: `
def orders_baked(steps):
    sheets, baked = [{}], []                              #@ begin
    for kind, s, *other in steps:
        line = dict(sheets[s])                            #@ copy
        if kind == 1:
            line[other[0]] = line.get(other[0], 0) + 1    #@ add
        elif kind == 3:
            for order, often in sheets[other[0]].items():
                line[order] = line.get(order, 0) + often  #@ both
        elif line:
            first = min(line)                             #@ bake
            baked.append(first)                           #@ bake
            line[first] -= 1                              #@ bake
            if line[first] == 0:
                del line[first]
        else:
            baked.append(-1)                              #@ none
        sheets.append(line)                               #@ keep
    return baked                                          #@ done
`,
        js: `
function ordersBaked(steps) {
  const sheets = [new Map()], baked = [];                 //@ begin
  for (const [kind, s, other] of steps) {
    const line = new Map(sheets[s]);                      //@ copy
    if (kind === 1) {
      line.set(other, (line.get(other) ?? 0) + 1);        //@ add
    } else if (kind === 3) {
      for (const [order, often] of sheets[other]) {
        line.set(order, (line.get(order) ?? 0) + often);  //@ both
      }
    } else if (line.size > 0) {
      let first = Infinity;                               //@ bake
      for (const order of line.keys()) first = Math.min(first, order);   //@ bake
      baked.push(first);                                  //@ bake
      if (line.get(first) > 1) line.set(first, line.get(first) - 1);   //@ bake
      else line.delete(first);
    } else {
      baked.push(-1);                                     //@ none
    }
    sheets.push(line);                                    //@ keep
  }
  return baked;                                           //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.TreeMap;

class Solution {
  static int[] ordersBaked(int[][] steps) {
    ArrayList<TreeMap<Integer, Integer>> sheets = new ArrayList<>();   //@ begin
    ArrayList<Integer> baked = new ArrayList<>();         //@ begin
    sheets.add(new TreeMap<>());                          //@ begin
    for (int[] step : steps) {
      TreeMap<Integer, Integer> line = new TreeMap<>(sheets.get(step[1]));   //@ copy
      if (step[0] == 1) {
        line.merge(step[2], 1, Integer::sum);             //@ add
      } else if (step[0] == 3) {
        for (var entry : sheets.get(step[2]).entrySet()) {
          line.merge(entry.getKey(), entry.getValue(), Integer::sum);   //@ both
        }
      } else if (!line.isEmpty()) {
        int first = line.firstKey();                      //@ bake
        baked.add(first);                                 //@ bake
        if (line.merge(first, -1, Integer::sum) == 0) line.remove(first);   //@ bake
      } else {
        baked.add(-1);                                    //@ none
      }
      sheets.add(line);                                   //@ keep
    }
    return baked.stream().mapToInt(x -> x).toArray();     //@ done
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

vector<int> ordersBaked(const vector<vector<int>>& steps) {
  vector<map<int, int>> sheets(1);                        //@ begin
  vector<int> baked;                                      //@ begin
  for (const auto& step : steps) {
    map<int, int> line = sheets[step[1]];                 //@ copy
    if (step[0] == 1) {
      line[step[2]]++;                                    //@ add
    } else if (step[0] == 3) {
      for (auto& [order, often] : sheets[step[2]]) line[order] += often;   //@ both
    } else if (!line.empty()) {
      auto first = line.begin();                          //@ bake
      baked.push_back(first->first);                      //@ bake
      if (--first->second == 0) line.erase(first);        //@ bake
    } else {
      baked.push_back(-1);                                //@ none
    }
    sheets.push_back(line);                               //@ keep
  }
  return baked;                                           //@ done
}
`,
      },
    },
    {
      id: 'trees-that-lean-to-the-left',
      name: 'Trees that lean to the left and share their branches',
      time: 'O(q · log L)', space: 'O(q · log L)',
      growth: false,
      cost: 'For q steps and lines of up to L orders. A join walks down two right edges, and each of them has at most about log L nodes. Only these nodes are written anew. With a million orders that is fewer than 40 for each step.',
      idea: [
        'A sheet is a heap made of nodes: no order is larger than those below it, so the smallest is on top. Nodes are never changed. A new sheet gets a few new nodes that point into the older trees.',
        'All three steps are a join. A new order is a small tree of its own, and when the top is taken, its two branches are joined. To join two trees, the smaller top stays on top, and its right branch is joined with the other tree.',
        'Each node knows its edge: how many nodes it counts when you always go right. If the right branch has a longer edge than the left one, both are exchanged. So the long branches lie on the left, where nobody walks.',
      ],
      right: 'If the right edge has k nodes, then on the left of each of them there is an edge at least as long as the one on its right. So the tree is full for k levels and has at least 2^k - 1 nodes. With a million orders k is 19 at most. The order of a heap stays, for the smaller top always comes on top, and as no node is ever changed, no older sheet can notice anything.',
      use: 'When heaps are joined and older versions stay in use. Without old versions, pouring the smaller heap into the larger one is easier.',
      views: { trees: { type: 'tree', label: 'the trees of this step' }, sheets: SHEETS },
      *steps({ steps }) {
        const { sheets, out } = sheetsOf(steps), trees = [null]
        yield { at: 'begin', say: 'Sheet 0 is an empty tree.', vars: {}, trees: drawTrees([], {}), sheets: table(sheets.slice(0, 1)) }
        for (const [i, [kind, s, x]] of steps.entries()) {
          const fresh = new Set(), line = trees[s]
          let next = null
          const rows = (tone) => table(sheets.slice(0, i + 2), tone), done = { now: kind === 3 ? [s, x] : [s], good: [i + 1] }
          if (kind === 1) {
            const one = { number: x, edge: 1, left: null, right: null }
            fresh.add(one)
            next = zip(line, one, fresh)
            const moved = [...fresh].length - 1
            yield { at: ['add', ...(line ? ['small', 'down', 'write'] : ['ready']), 'keep'], say: line ? `Sheet ${i + 1}: join sheet ${s} with a new node ${x}. ${next.number === x ? `${x} is the smallest and comes on top, so all of sheet ${s} is shared` : `${count(moved, 'node')} of sheet ${s} ${moved === 1 ? 'is' : 'are'} written anew`}.` : `Sheet ${i + 1}: sheet ${s} is empty, so the order ${x} is a tree of its own.`, vars: { edge: next.edge }, trees: drawTrees([next], { good: (t) => fresh.has(t) }), sheets: rows(done) }
          } else if (kind === 2 && !line) {
            yield { at: ['none', 'keep'], say: `Sheet ${i + 1}: sheet ${s} is empty. The answer is -1, and the new sheet is empty too.`, vars: {}, trees: drawTrees([], {}), sheets: rows(done) }
          } else {
            const [a, b] = kind === 3 ? [line, trees[x]] : [line.left, line.right]
            const before = kind === 3 ? drawTrees([a, b], { now: (t, spine) => spine }) : drawTrees([line], { now: (t) => t === line })
            next = zip(a, b, fresh)
            const say = kind === 3 ? (a && b ? `Join sheet ${s === x ? `${s} with itself` : `${s} with sheet ${x}`}. Only the two right edges will be walked.` : 'One of the two lines is empty, so the other tree is the answer as it is.') : `The smallest order of sheet ${s} is on top: ${line.number} is baked. Its two branches are left.`
            yield { at: kind === 3 ? 'both' : ['bake', 'rest'], say, vars: {}, trees: before, sheets: table(sheets.slice(0, i + 1), { now: done.now }) }
            yield { at: [...(a && b ? ['small', 'down', 'write'] : ['ready']), 'keep'], say: `Sheet ${i + 1} is written. ${fresh.size ? `${count(fresh.size, 'node')} ${fresh.size === 1 ? 'is' : 'are'} new, all others belong to older sheets` : next ? 'No new node is needed, it points to an older one' : 'It is empty'}.`, vars: next ? { edge: next.edge } : {}, trees: drawTrees([next], { good: (t) => fresh.has(t) }), sheets: rows(done) }
          }
          trees.push(next)
        }
        yield { at: 'done', say: `Return what was baked: ${out.join(', ')}.`, vars: {}, trees: drawTrees([trees.at(-1)], {}), sheets: table(sheets) }
        return out
      },
      code: {
        python: `
EMPTY = (None, 0)                    # a node is (order, edge, left, right) and never changes


def join(a, b):
    if a is EMPTY or b is EMPTY:
        return b if a is EMPTY else a                     #@ ready
    if b[0] < a[0]:                                       #@ small
        a, b = b, a
    order, _, left, right = a
    right = join(right, b)                                #@ down
    if left[1] < right[1]:                                #@ write
        left, right = right, left                         # the longer edge lies on the left
    return order, right[1] + 1, left, right               #@ write


def orders_baked(steps):
    sheets, baked = [EMPTY], []                           #@ begin
    for kind, s, *other in steps:
        line = sheets[s]
        if kind == 1:
            line = join(line, (other[0], 1, EMPTY, EMPTY))   #@ add
        elif kind == 3:
            line = join(line, sheets[other[0]])           #@ both
        elif line is EMPTY:
            baked.append(-1)                              #@ none
        else:
            baked.append(line[0])                         #@ bake
            line = join(line[2], line[3])                 #@ rest
        sheets.append(line)                               #@ keep
    return baked                                          #@ done
`,
        js: `
function ordersBaked(steps) {
  const empty = { edge: 0 };         // edge: so many nodes when you always go right
  const sheets = [empty], baked = [];                     //@ begin

  // Writes new nodes and never changes one
  function join(a, b) {
    if (a === empty || b === empty) return a === empty ? b : a;   //@ ready
    if (b.order < a.order) [a, b] = [b, a];               //@ small
    const left = a.left, right = join(a.right, b);        //@ down
    if (left.edge >= right.edge) {                        //@ write
      return { order: a.order, edge: right.edge + 1, left, right };
    }
    return { order: a.order, edge: left.edge + 1, left: right, right: left };
  }

  for (const [kind, s, other] of steps) {
    let line = sheets[s];
    if (kind === 1) {
      line = join(line, { order: other, edge: 1, left: empty, right: empty });   //@ add
    } else if (kind === 3) {
      line = join(line, sheets[other]);                   //@ both
    } else if (line === empty) {
      baked.push(-1);                                     //@ none
    } else {
      baked.push(line.order);                             //@ bake
      line = join(line.left, line.right);                 //@ rest
    }
    sheets.push(line);                                    //@ keep
  }
  return baked;                                           //@ done
}
`,
        java: `
import java.util.ArrayList;

class Node {                         // never changes
  final int order, edge;             // edge: so many nodes when you always go right
  final Node left, right;

  Node(int order, Node one, Node two) {
    boolean fits = edgeOf(one) >= edgeOf(two);            //@ write
    this.order = order;                                   //@ write
    left = fits ? one : two;                              //@ write
    right = fits ? two : one;                             //@ write
    edge = edgeOf(right) + 1;                             //@ write
  }

  static int edgeOf(Node node) {
    return node == null ? 0 : node.edge;
  }

  static Node join(Node a, Node b) {
    if (a == null || b == null) return a == null ? b : a; //@ ready
    if (b.order < a.order) return join(b, a);             //@ small
    return new Node(a.order, a.left, join(a.right, b));   //@ down
  }
}

class Solution {
  static int[] ordersBaked(int[][] steps) {
    Node[] sheets = new Node[steps.length + 1];           //@ begin
    ArrayList<Integer> baked = new ArrayList<>();         //@ begin
    for (int i = 0; i < steps.length; i++) {
      int[] step = steps[i];
      Node line = sheets[step[1]];
      if (step[0] == 1) {
        line = Node.join(line, new Node(step[2], null, null));   //@ add
      } else if (step[0] == 3) {
        line = Node.join(line, sheets[step[2]]);          //@ both
      } else if (line == null) {
        baked.add(-1);                                    //@ none
      } else {
        baked.add(line.order);                            //@ bake
        line = Node.join(line.left, line.right);          //@ rest
      }
      sheets[i + 1] = line;                               //@ keep
    }
    return baked.stream().mapToInt(x -> x).toArray();     //@ done
  }
}
`,
        cpp: `
#include <deque>
#include <utility>
#include <vector>
using namespace std;

struct Node {                        // never changes
  int order, edge;                   // edge: so many nodes when you always go right
  const Node *left, *right;
};

deque<Node> nodes;

int edgeOf(const Node* node) { return node ? node->edge : 0; }

const Node* join(const Node* a, const Node* b) {
  if (!a || !b) return a ? a : b;                         //@ ready
  if (b->order < a->order) swap(a, b);                    //@ small
  const Node *left = a->left, *right = join(a->right, b); //@ down
  if (edgeOf(left) < edgeOf(right)) swap(left, right);    //@ write
  nodes.push_back({a->order, edgeOf(right) + 1, left, right});   //@ write
  return &nodes.back();                                   //@ write
}

vector<int> ordersBaked(const vector<vector<int>>& steps) {
  nodes.clear();
  vector<const Node*> sheets = {nullptr};                 //@ begin
  vector<int> baked;                                      //@ begin
  for (const auto& step : steps) {
    const Node* line = sheets[step[1]];
    if (step[0] == 1) {
      nodes.push_back({step[2], 1, nullptr, nullptr});    //@ add
      line = join(line, &nodes.back());                   //@ add
    } else if (step[0] == 3) {
      line = join(line, sheets[step[2]]);                 //@ both
    } else if (!line) {
      baked.push_back(-1);                                //@ none
    } else {
      baked.push_back(line->order);                       //@ bake
      line = join(line->left, line->right);               //@ rest
    }
    sheets.push_back(line);                               //@ keep
  }
  return baked;                                           //@ done
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Changes the older sheet', js: plain({ copy: 'sheets[s]', both: 'line.push(...sheets[x].slice());' }) },
    { name: 'Joins a line with itself only once', js: plain({ both: 'if (s !== x) line.push(...sheets[x]);' }) },
    { name: 'Writes equal numbers once', js: plain({ add: 'if (!line.includes(x)) line.push(x);', both: 'for (const y of sheets[x]) if (!line.includes(y)) line.push(y);' }) },
    { name: 'Always goes on from the newest sheet', js: plain({ from: 'sheets.length - 1' }) },
    { name: 'Writes no sheet for an empty line', js: plain({ none: 'out.push(-1); continue;' }) },
    { name: 'Says nothing about an empty line', js: plain({ none: '' }) },
    { name: 'Bakes in the order they came', js: plain().replace('if (line[i] < line[best]) best = i;', 'best = 0;') },
  ],
  mistakes: [
    { title: 'Changing nodes of an older sheet', text: 'Trees share their branches. If you hang a new branch under an old node, every sheet that reaches this node changes as well. So write a new node for each one on the way and leave the old ones alone.', wrong: 'Changes the older sheet', shows: { steps: [[1, 0, 6], [1, 1, 2], [2, 2], [2, 2]] } },
    { title: 'Forgetting that a line can meet itself', text: 'Joining a sheet with itself is a real join: every order stands there twice afterwards. Nodes that never change make this safe, for nobody can destroy the tree that is still being read.', wrong: 'Joins a line with itself only once', shows: { steps: [[1, 0, 4], [3, 1, 1], [2, 2], [2, 3]] } },
    { title: 'Losing the number of an empty sheet', text: 'A step writes a sheet even when nothing could be baked. If you leave it out, all later steps point one sheet too far.', wrong: 'Writes no sheet for an empty line', shows: { steps: [[2, 0], [1, 0, 7], [1, 2, 3], [2, 3]] } },
  ],
  questions: [
    { q: 'Why not just exchange the branches at every node?', a: 'That works too when the older trees are gone, because one slow join makes the next ones quick. But here the same old sheet can be joined a thousand times, and each time the slow way has to be walked again. A heap for versions has to be quick at every single join.' },
    { q: 'Could the sheets share a heap that lies in a list?', a: 'Hardly. To join two of them, all entries of at least one have to move, and a changed entry means a new list. Nodes can point to branches of older trees, and nobody has to copy those.' },
    { q: 'How many nodes does all this need?', a: 'With two lines of half a million orders each right edge has at most 18 nodes, so a join writes 36 nodes at most. For 50,000 steps that is under two million, although the sheets together may stand for billions of orders.' },
  ],
  related: ['join-groups-that-share-a-member', 'crates-of-batteries-that-are-joined', 'search-tree-with-all-its-versions'],
}
