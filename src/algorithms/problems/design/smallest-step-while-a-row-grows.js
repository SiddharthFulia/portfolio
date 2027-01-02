const TOP = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)

// The path for the drawings: the numbers of the stones in the order in which they lie
const lay = (path, behind, me) => path.splice(behind < 0 ? 0 : path.indexOf(behind) + 1, 0, me)
const stepsOf = (path, heights) => path.slice(1).map((b, i) => Math.abs(heights[b] - heights[path[i]]))
const bars = (path, heights, tone = {}) => ({ cells: path.map((s) => heights[s]), tone: Object.fromEntries(Object.entries(tone).map(([t, stones]) => [t, stones.map((s) => path.indexOf(s))])) })
const placed = (behind, heights, me) => `Stone ${me}, height ${heights[me]}, goes ${behind < 0 ? 'to the front' : `behind stone ${behind}`}`
/** A heap of pairs for the drawings, kept as the code keeps it. */
const up = (heap, entry) => { let i = heap.push(entry) - 1; while (i && heap[(i - 1) >> 1][0] > entry[0]) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1 } heap[i] = entry }
const down = (heap) => { const last = heap.pop(); if (!heap.length) return; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c } heap[i] = last }
/** The number i with its binary digits turned round, as a height: each new one lies halfway between two others. */
const halfway = (i) => { let part = 0, unit = 0.5; for (; i > 0; i >>= 1, unit /= 2) part += (i & 1) * unit; return Math.floor(part * TOP) }

// What the two quick ways share for the drawings: the row and the heap of steps
function* quick({ calls }, { first, more, shelve }) {
  const path = [], heights = [], heap = [], out = []
  const view = (rest = {}, tone, top) => ({ row: bars(path, heights, tone), heap: { cells: heap.map(([gap]) => gap), tone: top ? { [top]: [0] } : {} }, ...more(rest) })
  yield { at: 'begin', say: first, vars: {}, ...view() }
  for (const [verb, behind, height] of calls) {
    if (verb === 'put') {
      const me = heights.push(height) - 1
      lay(path, behind, me)
      const at = path.indexOf(me), left = path[at - 1], right = path[at + 1], fresh = [left, right].filter((s) => s !== undefined)
      if (left !== undefined) up(heap, [Math.abs(height - heights[left]), left, me])
      if (right !== undefined) up(heap, [Math.abs(height - heights[right]), me, right])
      out.push(null)
      yield { at: ['link', ...(left === undefined ? [] : ['before']), ...(right === undefined ? [] : ['after'])], say: `${placed(behind, heights, me)}. ${fresh.length === 2 ? `The step between ${heights[left]} and ${heights[right]} is gone, but stays in the heap. ` : ''}${fresh.length ? `New in the heap: ${listed(fresh.map((s) => Math.abs(height - heights[s])))}.` : 'There is no step yet.'}`, vars: {}, ...view({}, { now: [me], pair: fresh }) }
      const drawn = shelve(height, heights, view)
      if (drawn) yield drawn
      continue
    }
    if (verb === 'closest') { const { nearest, ...rest } = more({}, true); out.push(nearest); yield { at: 'ask', say: nearest < 0 ? '`closest()`: there are not two stones yet, so the answer is -1.' : `\`closest()\`: the smallest difference was noted all along, it is ${nearest}.`, vars: { nearest }, ...view(rest) }; continue }
    while (heap.length && path[path.indexOf(heap[0][1]) + 1] !== heap[0][2]) {
      const [gap, a, b] = heap[0], shown = view({}, { bad: [a, b] }, 'bad')
      yield { at: 'drop', say: `\`step()\`: the smallest entry is ${gap}, between ${heights[a]} and ${heights[b]}. They are no longer neighbours, so it is thrown away.`, vars: {}, ...shown }
      down(heap)
    }
    out.push(heap.length ? heap[0][0] : -1)
    yield { at: 'top', say: heap.length ? `\`step()\`: ${heap[0][0]} is on top, and ${heights[heap[0][1]]} and ${heights[heap[0][2]]} are neighbours. That is the answer.` : '`step()`: the heap is empty, there are no two neighbours. The answer is -1.', vars: {}, ...(heap.length ? view({}, { good: [heap[0][1], heap[0][2]] }, 'good') : view()) }
  }
  return out
}

// The plain way in short, with one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
class StoneRow {
  constructor() { this.height = []; this.path = []; }
  put(behind, height) {
    const me = this.height.push(height) - 1;
    this.path.splice(behind < 0 ? 0 : this.path.indexOf(behind) + 1, 0, me);
  }
  step() { return this.least(this.path.map((s) => this.height[s])); }
  closest() { return this.least([...this.height].sort((a, b) => a - b)); }
  least(list) {
    let best = -1;
    for (let i = 1; i < list.length; i++) { const gap = Math.abs(list[i] - list[i - 1]); if (best < 0 || gap < best) best = gap; }
    return best;
  }
}
`)

export default {
  rank: 31013,
  title: 'Smallest step while a row grows',
  known: ['Lazy deletion from a heap', 'Bucketing by width'],
  also: ['minimum gap between adjacent elements after insertions', 'closest pair of values online', 'insert and query minimum difference'],
  level: 'hard',
  sections: ['heaps', 'linked-lists'],
  parts: { design: 'ordered-sets', heaps: 'undo-and-combine', 'linked-lists': 'lists-inside-structures' },
  tags: ['design', 'heap', 'linked list', 'hash map'],
  topics: ['heaps', 'linked-lists', 'hash-tables'],
  about: 'Stones are laid into a garden path one by one. At any time, find the smallest step between neighbours and between any two.',

  task: [
    'A garden path grows stone by stone. The stones are numbered 0, 1, 2 and so on in the order in which they come, and each has a height. Build the class `StoneRow` with three methods.',
    '`put(behind, height)` lays the next stone directly behind stone number `behind`, or at the very front if `behind` is -1. The stones that were there move on by one place, but they keep their numbers.',
    '`step()` returns the smallest difference in height between two stones that lie next to each other. `closest()` returns the smallest difference in height between any two stones of the path. Both return -1 as long as there are fewer than two stones.',
  ],
  call: {
    kind: 'class',
    name: 'StoneRow',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: -1, max: TOP, least: 1, upTo: 250000, most: 9 } },
    does: { put: { takes: { behind: 'int', height: 'int' } }, step: { takes: {}, gives: 'int' }, closest: { takes: {}, gives: 'int' } },
    valid({ calls }) {
      let stones = 0
      for (const [verb, behind, height] of calls) {
        if (verb !== 'put') continue
        if (behind >= stones) return '`behind` is -1 or the number of a stone that lies there already.'
        if (height < 0) return 'No stone has a height below 0.'
        stones++
      }
    },
  },
  examples: [
    { in: { calls: [['put', -1, 50], ['step'], ['put', 0, 72], ['put', 0, 59], ['step'], ['put', 0, 81], ['step'], ['closest']] }, out: [null, -1, null, null, 9, null, 13, 9], why: 'After three stones the path is 50, 59, 72 with the steps 9 and 13. Then 81 is laid between 50 and 59. The step of 9 is gone, and the smallest one is now 13, between 59 and 72. But 50 and 59 are still both in the path, so `closest()` is 9.' },
    { in: { calls: [['put', -1, 8], ['put', -1, 8], ['step'], ['put', 1, 20], ['step'], ['put', -1, 13], ['closest'], ['put', 0, 6], ['step']] }, out: [null, null, 0, null, 12, null, 0, null, 2], why: 'Stone 1 is laid in front of stone 0. When stone 2 comes behind stone 1, it parts the two stones of height 8. At the end the heights are 13, 8, 20, 8, 6.' },
  ],
  limits: [
    { is: 'Up to 250,000 calls', so: 'With 225,000 stones, looking along the path at 25,000 questions takes 5.6 billion steps.' },
    { is: 'Heights up to 1,000,000,000', so: 'There are far too many for a list with a place for each height.' },
    { is: '`behind` is a stone that lies there, or -1', so: 'It is the number of the stone and not its place, and the two differ as soon as a stone is laid in between.' },
  ],
  hints: [
    'How many pairs of neighbours does one new stone change? Which of them go, and which are new?',
    'A heap gives you the smallest step, but a broken one may lie anywhere in its middle, hard to find. Does it have to go? When does an old entry do harm, and how do you notice that it is old?',
    'No stone is ever taken away. What does that mean for the answer of `closest()` over time? Once you know the smallest difference so far, how wide can drawers for heights be so that no two stones share one? Which drawers does a new stone look into?',
  ],
  asks: {
    views: { row: { type: 'row', bars: true, label: 'heights along the path', index: false } },
    *steps() {
      const row = (cells, tone = {}) => ({ cells, tone })
      yield { say: 'The first stone has height 50. There is no second one, so `step()` is -1.', row: row([50], { now: [0] }) }
      yield { say: '72 is laid behind stone 0.', row: row([50, 72], { now: [1] }) }
      yield { say: '59 is laid behind stone 0 as well, so it comes between the two.', row: row([50, 59, 72], { now: [1] }) }
      yield { say: '`step()` looks at neighbours: 59 is 9 above 50, and 72 is 13 above 59. The smaller one is 9.', row: row([50, 59, 72], { good: [0, 1] }) }
      yield { say: 'Now 81 is laid behind stone 0. 50 and 59 are no longer neighbours.', row: row([50, 81, 59, 72], { now: [1], bad: [0, 2] }) }
      yield { say: 'The steps are 31, 22 and 13. So `step()` is 13, larger than before.', row: row([50, 81, 59, 72], { good: [2, 3] }) }
      yield { say: '`closest()` takes any two stones, wherever they lie. 50 and 59 are still 9 apart.', row: row([50, 81, 59, 72], { good: [0, 2] }) }
    },
  },
  hidden: [
    { name: 'No stone at all', in: { calls: [['step']] }, breaks: 'Looking at the top of an empty heap. Without two stones there is no step, and the answer is -1.' },
    { name: 'A single stone', in: { calls: [['put', -1, 7], ['closest'], ['step'], ['put', 0, 7], ['closest']] }, breaks: 'Starting with 0 or a huge number as the smallest difference. One stone has no partner, and then there are two that are alike.' },
    { name: 'The smallest step is broken twice', in: { calls: [['put', -1, 40], ['put', 0, 41], ['put', 0, 90], ['step'], ['put', 0, 43], ['step'], ['put', 0, 400], ['step']] }, breaks: 'Keeping a step in the heap after a stone came between. First 40 and 41 are parted, then 40 and 43.', catches: ['Keeps a step that was broken'] },
    { name: 'The number is not the place', in: { calls: [['put', -1, 100], ['put', -1, 130], ['put', -1, 170], ['put', 0, 101], ['step'], ['put', 2, 134], ['step']] }, breaks: 'Laying the stone behind place 0 and not behind stone 0. Stone 0 lies at the end here, because the others came in front.', catches: ['Takes the number for a place'] },
    { name: 'Alike, but far apart', in: { calls: [['put', -1, 64], ['put', 0, 5], ['put', 1, 300], ['put', 2, 64], ['step'], ['closest']] }, breaks: 'Comparing a new stone only with its neighbours. The two stones of height 64 lie at both ends, and their difference is 0.', catches: ['Asks only neighbours for the closest two'] },
    { name: 'Close on both sides of a border', in: { calls: [['put', -1, 31], ['put', 0, 0], ['put', 1, 127], ['put', 2, 32], ['closest'], ['put', 3, 128], ['closest'], ['put', 0, 32], ['closest']] }, breaks: 'Looking only into the drawer of the stone itself. 31 and 32 lie in different drawers, whatever the width, and still they are 1 apart.', catches: ['Looks only into its own drawer'] },
    { name: 'Downhill', in: { calls: [['put', -1, 900], ['put', 0, 500], ['put', 1, 200], ['step'], ['closest'], ['put', 2, 190], ['step']] }, breaks: 'Taking the next height minus the last one without looking at the sign. Downhill that is negative, and no step is.', catches: ['Forgets that a step can go down'] },
    { name: 'Only the step behind it is small', in: { calls: [['put', -1, 60], ['put', -1, 64], ['step'], ['put', -1, 66], ['step'], ['put', 2, 65], ['step']] }, breaks: 'Noting only the step in front of a new stone. Here every stone comes to the front and has a neighbour behind it only.', catches: ['Notes only the step in front'] },
    { name: 'The lowest and the highest', in: { calls: [['put', -1, 0], ['put', 0, TOP], ['step'], ['closest'], ['put', 0, TOP / 2], ['step'], ['put', 2, 1], ['step'], ['closest']] }, breaks: 'A start value that is too small. The first two stones are 1,000,000,000 apart, and this is the answer.' },
    { name: 'Two paths in one', in: { calls: [['put', -1, 10], ['put', 0, 12], ['step'], ['put', 0, 1000], ['step'], ['closest'], ['put', 2, 1009], ['step'], ['closest']] }, breaks: 'Mixing up the two questions. A step that is broken no longer counts for `step()`, but for `closest()` its stones are as close as before.', catches: ['Keeps a step that was broken'] },
    { name: 'Largest size, always halfway between', size: 250000, make: 'worst', breaks: 'Walking along the whole path for each question. There are 225,000 stones, and the smallest difference gets smaller again and again.', catches: ['along-the-path'], near: ['sorted-heights'] },
    { name: 'Largest size, from the top down', size: 250000, make: (r, n) => ({ calls: range(0, n).map((i) => (i % 50 === 49 ? [i % 100 === 99 ? 'step' : 'closest'] : ['put', r.int(-1, i - Math.floor(i / 50) - 1), TOP - 3999 * i - r.int(0, 2000)])) }), breaks: 'Keeping all heights in one sorted list. Every new one is the lowest, so all others move by one place, 245,000 of them at the end.', catches: ['along-the-path', 'sorted-heights: python, cpp'], near: ['sorted-heights: java, js'] },
    { name: 'Largest size, by chance', size: 250000, make: 'random', breaks: 'Walking along the whole path for each question. With so many stones two of them soon have the same height.', catches: ['along-the-path'], near: ['sorted-heights'] },
  ],
  random(r, n = r.int(2, 9)) {
    const small = n <= 9, top = small ? r.pick([6, 40, 300]) : TOP, calls = []
    for (let i = 0, stones = 0; i < n; i++) {
      if ((small && i < 2) || r.chance(0.5)) calls.push(['put', r.int(-1, stones++ - 1), r.int(0, top)])
      else calls.push([r.chance(0.6) ? 'step' : 'closest'])
    }
    return { calls }
  },
  worst(n) {
    const calls = []
    for (let i = 0, k = 0; i < n; i++) {
      if (i < 0.9 * n || i % 50 === 0) { calls.push(['put', k ? ((k * 7919) % k + (k >> 1)) % k : -1, halfway(k + 1)]); k++ }
      else calls.push([i % 2 ? 'step' : 'closest'])
    }
    return { calls }
  },

  approaches: [
    {
      id: 'along-the-path',
      name: 'Walk along the path for each question',
      time: 'O(n² · log n)', space: 'O(n)',
      cost: 'For n calls. Laying a stone is quick. But `step()` passes all stones, and `closest()` even sorts them. With 225,000 stones and 25,000 questions these are billions of steps.',
      idea: [
        'Let each stone know which one lies behind it. A new stone takes over the one behind stone `behind`, and stone `behind` gets the new one.',
        'For `step()` follow the path from the front and keep the smallest difference between a stone and the next one.',
        'For `closest()` sort a copy of all heights. The two closest lie next to each other then, so look at neighbours again.',
      ],
      right: '`step()` sees each pair of neighbours once. In sorted order any two heights that are not next to each other have another one between them, which is at least as close to both. So the smallest difference is found among neighbours there, too.',
      use: 'For a path of some hundred stones, or when there are only a few questions at the end.',
      views: { row: { type: 'row', bars: true, label: 'heights along the path', index: false }, sorted: { type: 'row', label: 'heights, sorted for closest()', index: false } },
      *steps({ calls }) {
        const path = [], heights = [], out = [], none = { cells: [] }
        yield { at: 'begin', say: 'The path is empty. Place 0 in the lists stands for the front, so stone 0 gets place 1.', vars: {}, row: none, sorted: none }
        for (const [verb, behind, height] of calls) {
          if (verb === 'put') {
            const me = heights.push(height) - 1
            lay(path, behind, me)
            out.push(null)
            const after = path[path.indexOf(me) + 1]
            yield { at: 'link', say: `${placed(behind, heights, me)}. ${after === undefined ? 'Nothing lies behind it.' : `Behind it lies ${heights[after]}.`}`, vars: {}, row: bars(path, heights, { now: [me] }), sorted: none }
            continue
          }
          const list = verb === 'step' ? path.map((s) => heights[s]) : [...heights].sort((a, b) => a - b), gaps = list.slice(1).map((h, i) => Math.abs(h - list[i])), best = gaps.length ? Math.min(...gaps) : -1, i = gaps.indexOf(best)
          out.push(best)
          if (!gaps.length) yield { at: verb === 'step' ? [] : ['sort'], say: `\`${verb}()\`: there are not two stones to compare, so the answer is -1.`, vars: { best }, row: bars(path, heights), sorted: none }
          else if (verb === 'step') yield { at: ['walk', 'less'], say: `\`step()\`: along the path the ${gaps.length === 1 ? 'only step is' : 'steps are'} ${listed(gaps)}. ${gaps.length > 1 ? `The smallest is ${best}.` : ''}`.trim(), vars: { best }, row: { cells: list, tone: { good: [i, i + 1] } }, sorted: none }
          else yield { at: ['sort', 'pairs'], say: `\`closest()\`: in sorted order the ${gaps.length === 1 ? 'difference is' : 'differences are'} ${listed(gaps)}. ${gaps.length > 1 ? `The smallest is ${best}.` : ''}`.trim(), vars: { best }, row: bars(path, heights), sorted: { cells: list, tone: { good: [i, i + 1] } } }
        }
        return out
      },
      code: {
        python: `
class StoneRow:
    def __init__(self):
        self.height = [0]                        #@ begin
        self.behind = [0]                        #@ begin

    def put(self, behind, height):
        left, me = behind + 1, len(self.height)
        self.height.append(height)               #@ link
        self.behind.append(self.behind[left])    #@ link
        self.behind[left] = me                   #@ link

    def step(self):
        best, a = -1, self.behind[0]
        while a > 0 and self.behind[a] > 0:
            b = self.behind[a]                   #@ walk
            gap = abs(self.height[a] - self.height[b])   #@ walk
            if best < 0 or gap < best:
                best = gap                       #@ less
            a = b
        return best

    def closest(self):
        order = sorted(self.height[1:])          #@ sort
        best = -1
        for i in range(1, len(order)):
            gap = order[i] - order[i - 1]        #@ pairs
            if best < 0 or gap < best:
                best = gap                       #@ pairs
        return best
`,
        js: `
class StoneRow {
  constructor() {
    this.height = [0];                           //@ begin
    this.behind = [0];                           //@ begin
  }
  put(behind, height) {
    const left = behind + 1, me = this.height.length;
    this.height.push(height);                    //@ link
    this.behind.push(this.behind[left]);         //@ link
    this.behind[left] = me;                      //@ link
  }
  step() {
    let best = -1, a = this.behind[0];
    while (a > 0 && this.behind[a] > 0) {
      const b = this.behind[a];                  //@ walk
      const gap = Math.abs(this.height[a] - this.height[b]);   //@ walk
      if (best < 0 || gap < best) best = gap;    //@ less
      a = b;
    }
    return best;
  }
  closest() {
    const order = this.height.slice(1).sort((a, b) => a - b);   //@ sort
    let best = -1;
    for (let i = 1; i < order.length; i++) {
      const gap = order[i] - order[i - 1];       //@ pairs
      if (best < 0 || gap < best) best = gap;    //@ pairs
    }
    return best;
  }
}
`,
        java: `
import java.util.*;

class StoneRow {
  private final List<Integer> height = new ArrayList<>(List.of(0));   //@ begin
  private final List<Integer> behind = new ArrayList<>(List.of(0));   //@ begin

  void put(int behindStone, int h) {
    int left = behindStone + 1, me = height.size();
    height.add(h);                               //@ link
    behind.add(behind.get(left));                //@ link
    behind.set(left, me);                        //@ link
  }

  int step() {
    int best = -1, a = behind.get(0);
    while (a > 0 && behind.get(a) > 0) {
      int b = behind.get(a);                     //@ walk
      int gap = Math.abs(height.get(a) - height.get(b));   //@ walk
      if (best < 0 || gap < best) best = gap;    //@ less
      a = b;
    }
    return best;
  }

  int closest() {
    int[] order = height.stream().skip(1).mapToInt(x -> x).sorted().toArray();   //@ sort
    int best = -1;
    for (int i = 1; i < order.length; i++) {
      int gap = order[i] - order[i - 1];         //@ pairs
      if (best < 0 || gap < best) best = gap;    //@ pairs
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

class StoneRow {
  vector<int> height = {0}, behind = {0};        //@ begin

 public:
  void put(int behindStone, int h) {
    int left = behindStone + 1, me = height.size();
    height.push_back(h);                         //@ link
    behind.push_back(behind[left]);              //@ link
    behind[left] = me;                           //@ link
  }

  int step() {
    int best = -1, a = behind[0];
    while (a > 0 && behind[a] > 0) {
      int b = behind[a];                         //@ walk
      int gap = abs(height[a] - height[b]);      //@ walk
      if (best < 0 || gap < best) best = gap;    //@ less
      a = b;
    }
    return best;
  }

  int closest() {
    vector<int> order(height.begin() + 1, height.end());
    sort(order.begin(), order.end());            //@ sort
    int best = -1;
    for (size_t i = 1; i < order.size(); i++) {
      int gap = order[i] - order[i - 1];         //@ pairs
      if (best < 0 || gap < best) best = gap;    //@ pairs
    }
    return best;
  }
};
`,
      },
    },
    {
      id: 'sorted-heights',
      name: 'A heap for steps, a sorted list for heights',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. The heap needs about 18 looks for each stone. But a height that goes into a sorted list pushes all larger ones aside. Memory is moved quickly, so for a while that looks free. If the heights fall, 245,000 stones move 30 billion numbers.',
      idea: [
        'Every pair of neighbours goes into a heap with its step, the smallest on top. A new stone breaks one pair and makes two. The broken one is hard to find in the heap, so it just stays there.',
        'For `step()` look at the top. Are its two stones still neighbours? If not, throw the entry away and look at the next one. Since stones are never taken out, a broken pair stays broken.',
        '`closest()` can only get smaller, as stones only come. So keep the answer. A new stone can only make it smaller together with the next lower or the next higher height. Keep all heights sorted, then a binary search finds these two.',
      ],
      right: 'Every pair of neighbours is in the heap, because it was put in when it came about. So the first entry from the top that is still true is the smallest step. For `closest()`, a stone that lies further away in sorted order cannot be closer than the two beside the new one.',
      use: 'Up to some ten thousand stones this is as quick as anything, and short to write.',
      views: { row: { type: 'row', bars: true, label: 'heights along the path', index: false }, heap: { type: 'heap', label: 'heap of steps, old ones too' }, sorted: { type: 'row', label: 'all heights, sorted', index: false } },
      *steps(input) {
        const sorted = []
        let nearest = -1
        return yield* quick(input, {
          first: 'No stone yet, so there is no step and no smallest difference.',
          more: (rest, ask) => (ask ? { nearest } : { sorted: { cells: [...sorted], tone: rest.tone ?? {} } }),
          shelve(height, heights, view) {
            const was = nearest, at = sorted.filter((h) => h < height).length, beside = [sorted[at - 1], sorted[at]].filter((h) => h !== undefined)
            if (nearest === 0) return
            for (const h of beside) if (nearest < 0 || Math.abs(h - height) < nearest) nearest = Math.abs(h - height)
            sorted.splice(at, 0, height)
            return { at: [...(beside.length ? ['look'] : []), ...(nearest !== was ? ['less'] : []), 'shelve'], say: beside.length ? `In sorted order ${height} comes ${beside.length === 2 ? `between ${beside[0]} and ${beside[1]}` : sorted[0] === height ? `before ${beside[0]}` : `after ${beside[0]}`}. ${nearest === was ? `Not closer than ${was}, so the smallest difference stays.` : `The smallest difference is now ${nearest}.`}` : `${height} is the first height in the sorted list.`, vars: { nearest }, ...view({ tone: { now: [at], pair: [at - 1, at + 1].filter((j) => j >= 0 && j < sorted.length) } }) }
          },
        })
      },
      code: {
        python: `
from bisect import bisect_left
from heapq import heappop, heappush

class StoneRow:
    def __init__(self):
        self.height, self.behind = [0], [0]      #@ begin
        self.steps, self.order = [], []          #@ begin
        self.nearest = -1                        #@ begin

    def put(self, behind, height):
        left, me = behind + 1, len(self.height)
        right = self.behind[left]
        self.height.append(height)               #@ link
        self.behind.append(right)                #@ link
        self.behind[left] = me                   #@ link
        if left > 0:
            heappush(self.steps, (abs(height - self.height[left]), left, me))   #@ before
        if right > 0:
            heappush(self.steps, (abs(height - self.height[right]), me, right))   #@ after
        if self.nearest != 0:
            self.shelve(height)

    def shelve(self, height):
        at = bisect_left(self.order, height)
        for h in self.order[max(0, at - 1):at + 1]:
            gap = abs(h - height)                #@ look
            if self.nearest < 0 or gap < self.nearest:
                self.nearest = gap               #@ less
        self.order.insert(at, height)            #@ shelve

    def step(self):
        while self.steps and self.behind[self.steps[0][1]] != self.steps[0][2]:
            heappop(self.steps)                  #@ drop
        return self.steps[0][0] if self.steps else -1   #@ top

    def closest(self):
        return self.nearest                      #@ ask
`,
        js: `
class StoneRow {
  constructor() {
    this.height = [0];                           //@ begin
    this.behind = [0];                           //@ begin
    this.steps = new Heap();                     //@ begin
    this.order = [];                             //@ begin
    this.nearest = -1;                           //@ begin
  }
  put(behind, height) {
    const left = behind + 1, me = this.height.length, right = this.behind[left];
    this.height.push(height);                    //@ link
    this.behind.push(right);                     //@ link
    this.behind[left] = me;                      //@ link
    if (left > 0) this.steps.push([Math.abs(height - this.height[left]), left, me]);   //@ before
    if (right > 0) this.steps.push([Math.abs(height - this.height[right]), me, right]);   //@ after
    if (this.nearest !== 0) this.shelve(height);
  }
  shelve(height) {
    let from = 0, to = this.order.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (this.order[middle] < height) from = middle + 1;
      else to = middle;
    }
    for (let i = Math.max(0, from - 1); i <= from && i < this.order.length; i++) {
      const gap = Math.abs(this.order[i] - height);   //@ look
      if (this.nearest < 0 || gap < this.nearest) this.nearest = gap;   //@ less
    }
    this.order.splice(from, 0, height);          //@ shelve
  }
  step() {
    const { list } = this.steps;
    while (list.length && this.behind[list[0][1]] !== list[0][2]) this.steps.pop();   //@ drop
    return list.length ? list[0][0] : -1;        //@ top
  }
  closest() {
    return this.nearest;                         //@ ask
  }
}
class Heap {
  constructor() { this.list = []; }
  push(entry) {
    const a = this.list;
    let i = a.push(entry) - 1;
    for (; i > 0 && a[(i - 1) >> 1][0] > entry[0]; i = (i - 1) >> 1) a[i] = a[(i - 1) >> 1];
    a[i] = entry;
  }
  pop() {
    const a = this.list, last = a.pop();
    if (a.length === 0) return;
    let i = 0;
    for (let c = 1; c < a.length; c = 2 * i + 1) {
      if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++;
      if (a[c][0] >= last[0]) break;
      a[i] = a[c];
      i = c;
    }
    a[i] = last;
  }
}
`,
        java: `
import java.util.*;

class StoneRow {
  private final List<Integer> height = new ArrayList<>(List.of(0));   //@ begin
  private final List<Integer> behind = new ArrayList<>(List.of(0));   //@ begin
  private final Queue<int[]> steps = new PriorityQueue<>((a, b) -> a[0] - b[0]);   //@ begin
  private final List<Integer> order = new ArrayList<>();   //@ begin
  private int nearest = -1;                      //@ begin

  void put(int behindStone, int h) {
    int left = behindStone + 1, me = height.size(), right = behind.get(left);
    height.add(h);                               //@ link
    behind.add(right);                           //@ link
    behind.set(left, me);                        //@ link
    if (left > 0) steps.add(new int[] {Math.abs(h - height.get(left)), left, me});   //@ before
    if (right > 0) steps.add(new int[] {Math.abs(h - height.get(right)), me, right});   //@ after
    if (nearest != 0) shelve(h);
  }

  private void shelve(int h) {
    int at = Collections.binarySearch(order, h);
    if (at < 0) at = -at - 1;
    for (int i = Math.max(0, at - 1); i <= at && i < order.size(); i++) {
      int gap = Math.abs(order.get(i) - h);      //@ look
      if (nearest < 0 || gap < nearest) nearest = gap;   //@ less
    }
    order.add(at, h);                            //@ shelve
  }

  int step() {
    while (!steps.isEmpty() && behind.get(steps.peek()[1]) != steps.peek()[2]) {
      steps.poll();                              //@ drop
    }
    return steps.isEmpty() ? -1 : steps.peek()[0];   //@ top
  }

  int closest() {
    return nearest;                              //@ ask
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <cstdlib>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

class StoneRow {
  vector<int> height = {0}, behind = {0}, order;   //@ begin
  priority_queue<array<int, 3>, vector<array<int, 3>>, greater<>> steps;   //@ begin
  int nearest = -1;                              //@ begin

  void shelve(int h) {
    size_t at = lower_bound(order.begin(), order.end(), h) - order.begin();
    for (size_t i = at > 0 ? at - 1 : 0; i <= at && i < order.size(); i++) {
      int gap = abs(order[i] - h);               //@ look
      if (nearest < 0 || gap < nearest) nearest = gap;   //@ less
    }
    order.insert(order.begin() + at, h);         //@ shelve
  }

 public:
  void put(int behindStone, int h) {
    int left = behindStone + 1, me = height.size(), right = behind[left];
    height.push_back(h);                         //@ link
    behind.push_back(right);                     //@ link
    behind[left] = me;                           //@ link
    if (left > 0) steps.push({abs(h - height[left]), left, me});   //@ before
    if (right > 0) steps.push({abs(h - height[right]), me, right});   //@ after
    if (nearest != 0) shelve(h);
  }

  int step() {
    while (!steps.empty() && behind[steps.top()[1]] != steps.top()[2]) steps.pop();   //@ drop
    return steps.empty() ? -1 : steps.top()[0];   //@ top
  }

  int closest() {
    return nearest;                              //@ ask
  }
};
`,
      },
    },
    {
      id: 'drawers',
      name: 'A heap for steps, drawers for heights',
      time: 'O(n · log n)', space: 'O(n)',
      cost: 'For n calls. Each stone goes through the heap in about 18 looks and opens five drawers. All stones move to narrower drawers at most 30 times, and that only when the smallest difference has halved.',
      idea: [
        'Keep the steps as before: a heap in which broken pairs stay, until they come to the top and `step()` throws them out.',
        '`closest()` can only get smaller. Keep the answer, and put the heights into drawers whose width is the largest power of two that is not larger than it. Two stones in one drawer would be closer than that, so each drawer holds at most one.',
        'A new stone looks into its own drawer and two on each side. What is closer than the answer so far must lie there, because that is less than two widths away. If the answer falls below the width, take a narrower one and put all stones in again.',
      ],
      right: 'The heap holds every pair of neighbours, so the first true entry from the top is the smallest step. The width w and the answer d keep w ≤ d < 2w. Any height nearer than d is less than 2w away and so at most two drawers off. Nothing that could improve the answer is overlooked.',
      use: 'When only the smallest difference counts and nothing is ever taken out. Shifting a number by some bits takes the place of a whole search tree.',
      views: { row: { type: 'row', bars: true, label: 'heights along the path', index: false }, heap: { type: 'heap', label: 'heap of steps, old ones too' }, drawers: { type: 'map', label: 'drawers and the height in each' } },
      *steps(input) {
        let nearest = -1, shift = 30, drawers = new Map()
        return yield* quick(input, {
          first: 'No stone yet. One drawer of width 2^30 would hold every height.',
          more: (rest, ask) => (ask ? { nearest } : { drawers: { pairs: [...drawers].sort((a, b) => a[0] - b[0]), tone: rest.tone ?? {} } }),
          shelve(height, heights, view) {
            if (nearest === 0) return
            const was = nearest, width = 2 ** shift, key = height >> shift, seen = range(key - 2, key + 3).filter((k) => drawers.has(k)), found = seen.map((k) => drawers.get(k))
            for (const h of found) if (nearest < 0 || Math.abs(h - height) < nearest) nearest = Math.abs(h - height)
            drawers.set(key, height)
            const closer = nearest !== was, moved = nearest > 0 && width > nearest
            if (moved) { shift = 31 - Math.clz32(nearest); drawers = new Map(heights.map((h) => [h >> shift, h])) }
            const where = shift === 30 || (moved && width === 2 ** 30) ? '' : `Drawer ${key} of width ${width}. `
            return { at: [...(found.length ? ['look'] : []), ...(closer ? ['less'] : []), 'shelve', ...(moved ? ['narrow'] : [])], say: `${where}${found.length ? `${closer ? 'Closest is' : 'Near it lies'} ${listed(closer ? [found.find((h) => Math.abs(h - height) === nearest)] : found)}, ${closer ? `${nearest} away` : `but nothing is closer than ${was}`}.` : was < 0 ? `${height} is alone in the only drawer.` : 'The drawers around it are empty.'}${moved ? ` New width ${2 ** shift}, all go to new drawers.` : ''}`, vars: { nearest, width: 2 ** shift }, ...view({ tone: nearest === 0 ? {} : { now: [height >> shift], ...(moved ? {} : { pair: seen }) } }) }
          },
        })
      },
      code: {
        python: `
from heapq import heappop, heappush

class StoneRow:
    def __init__(self):
        self.height, self.behind = [0], [0]      #@ begin
        self.steps = []                          #@ begin
        self.drawers, self.shift = {}, 30        #@ begin
        self.nearest = -1                        #@ begin

    def put(self, behind, height):
        left, me = behind + 1, len(self.height)
        right = self.behind[left]
        self.height.append(height)               #@ link
        self.behind.append(right)                #@ link
        self.behind[left] = me                   #@ link
        if left > 0:
            heappush(self.steps, (abs(height - self.height[left]), left, me))   #@ before
        if right > 0:
            heappush(self.steps, (abs(height - self.height[right]), me, right))   #@ after
        if self.nearest != 0:
            self.shelve(height)

    def shelve(self, height):
        key = height >> self.shift
        for k in range(key - 2, key + 3):
            if k in self.drawers:
                gap = abs(self.drawers[k] - height)   #@ look
                if self.nearest < 0 or gap < self.nearest:
                    self.nearest = gap           #@ less
        self.drawers[key] = height               #@ shelve
        if 0 < self.nearest < 1 << self.shift:
            self.shift = self.nearest.bit_length() - 1   #@ narrow
            self.drawers = {h >> self.shift: h for h in self.height[1:]}   #@ narrow

    def step(self):
        while self.steps and self.behind[self.steps[0][1]] != self.steps[0][2]:
            heappop(self.steps)                  #@ drop
        return self.steps[0][0] if self.steps else -1   #@ top

    def closest(self):
        return self.nearest                      #@ ask
`,
        js: `
class StoneRow {
  constructor() {
    this.height = [0];                           //@ begin
    this.behind = [0];                           //@ begin
    this.steps = new Heap();                     //@ begin
    this.drawers = new Map();                    //@ begin
    this.shift = 30;                             //@ begin
    this.nearest = -1;                           //@ begin
  }
  put(behind, height) {
    const left = behind + 1, me = this.height.length, right = this.behind[left];
    this.height.push(height);                    //@ link
    this.behind.push(right);                     //@ link
    this.behind[left] = me;                      //@ link
    if (left > 0) this.steps.push([Math.abs(height - this.height[left]), left, me]);   //@ before
    if (right > 0) this.steps.push([Math.abs(height - this.height[right]), me, right]);   //@ after
    if (this.nearest !== 0) this.shelve(height);
  }
  shelve(height) {
    const key = height >> this.shift;
    for (let k = key - 2; k <= key + 2; k++) {
      const other = this.drawers.get(k);
      if (other === undefined) continue;
      const gap = Math.abs(other - height);      //@ look
      if (this.nearest < 0 || gap < this.nearest) this.nearest = gap;   //@ less
    }
    this.drawers.set(key, height);               //@ shelve
    if (this.nearest > 0 && this.nearest < 2 ** this.shift) {
      this.shift = 31 - Math.clz32(this.nearest);   //@ narrow
      this.drawers = new Map();                  //@ narrow
      for (const h of this.height.slice(1)) this.drawers.set(h >> this.shift, h);   //@ narrow
    }
  }
  step() {
    const { list } = this.steps;
    while (list.length && this.behind[list[0][1]] !== list[0][2]) this.steps.pop();   //@ drop
    return list.length ? list[0][0] : -1;        //@ top
  }
  closest() {
    return this.nearest;                         //@ ask
  }
}
class Heap {
  constructor() { this.list = []; }
  push(entry) {
    const a = this.list;
    let i = a.push(entry) - 1;
    for (; i > 0 && a[(i - 1) >> 1][0] > entry[0]; i = (i - 1) >> 1) a[i] = a[(i - 1) >> 1];
    a[i] = entry;
  }
  pop() {
    const a = this.list, last = a.pop();
    if (a.length === 0) return;
    let i = 0;
    for (let c = 1; c < a.length; c = 2 * i + 1) {
      if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++;
      if (a[c][0] >= last[0]) break;
      a[i] = a[c];
      i = c;
    }
    a[i] = last;
  }
}
`,
        java: `
import java.util.*;

class StoneRow {
  private final List<Integer> height = new ArrayList<>(List.of(0));   //@ begin
  private final List<Integer> behind = new ArrayList<>(List.of(0));   //@ begin
  private final Queue<int[]> steps = new PriorityQueue<>((a, b) -> a[0] - b[0]);   //@ begin
  private final Map<Integer, Integer> drawers = new HashMap<>();   //@ begin
  private int shift = 30, nearest = -1;          //@ begin

  void put(int behindStone, int h) {
    int left = behindStone + 1, me = height.size(), right = behind.get(left);
    height.add(h);                               //@ link
    behind.add(right);                           //@ link
    behind.set(left, me);                        //@ link
    if (left > 0) steps.add(new int[] {Math.abs(h - height.get(left)), left, me});   //@ before
    if (right > 0) steps.add(new int[] {Math.abs(h - height.get(right)), me, right});   //@ after
    if (nearest != 0) shelve(h);
  }

  private void shelve(int h) {
    int key = h >> shift;
    for (int k = key - 2; k <= key + 2; k++) {
      Integer other = drawers.get(k);
      if (other == null) continue;
      int gap = Math.abs(other - h);             //@ look
      if (nearest < 0 || gap < nearest) nearest = gap;   //@ less
    }
    drawers.put(key, h);                         //@ shelve
    if (nearest > 0 && nearest < 1 << shift) {
      shift = 31 - Integer.numberOfLeadingZeros(nearest);   //@ narrow
      drawers.clear();                           //@ narrow
      for (int i = 1; i < height.size(); i++) {
        drawers.put(height.get(i) >> shift, height.get(i));   //@ narrow
      }
    }
  }

  int step() {
    while (!steps.isEmpty() && behind.get(steps.peek()[1]) != steps.peek()[2]) {
      steps.poll();                              //@ drop
    }
    return steps.isEmpty() ? -1 : steps.peek()[0];   //@ top
  }

  int closest() {
    return nearest;                              //@ ask
  }
}
`,
        cpp: `
#include <array>
#include <cstdlib>
#include <functional>
#include <queue>
#include <unordered_map>
#include <vector>
using namespace std;

class StoneRow {
  vector<int> height = {0}, behind = {0};        //@ begin
  priority_queue<array<int, 3>, vector<array<int, 3>>, greater<>> steps;   //@ begin
  unordered_map<int, int> drawers;               //@ begin
  int shift = 30, nearest = -1;                  //@ begin

  void shelve(int h) {
    int key = h >> shift;
    for (int k = key - 2; k <= key + 2; k++) {
      auto other = drawers.find(k);
      if (other == drawers.end()) continue;
      int gap = abs(other->second - h);          //@ look
      if (nearest < 0 || gap < nearest) nearest = gap;   //@ less
    }
    drawers[key] = h;                            //@ shelve
    if (nearest > 0 && nearest < 1 << shift) {
      shift = 31 - __builtin_clz(nearest);       //@ narrow
      drawers.clear();                           //@ narrow
      for (size_t i = 1; i < height.size(); i++) drawers[height[i] >> shift] = height[i];   //@ narrow
    }
  }

 public:
  void put(int behindStone, int h) {
    int left = behindStone + 1, me = height.size(), right = behind[left];
    height.push_back(h);                         //@ link
    behind.push_back(right);                     //@ link
    behind[left] = me;                           //@ link
    if (left > 0) steps.push({abs(h - height[left]), left, me});   //@ before
    if (right > 0) steps.push({abs(h - height[right]), me, right});   //@ after
    if (nearest != 0) shelve(h);
  }

  int step() {
    while (!steps.empty() && behind[steps.top()[1]] != steps.top()[2]) steps.pop();   //@ drop
    return steps.empty() ? -1 : steps.top()[0];   //@ top
  }

  int closest() {
    return nearest;                              //@ ask
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps a step that was broken',
      js: `
class StoneRow {
  constructor() { this.height = []; this.path = []; this.best = -1; }
  put(behind, height) {
    const me = this.height.push(height) - 1, at = behind < 0 ? 0 : this.path.indexOf(behind) + 1;
    this.path.splice(at, 0, me);
    for (const s of [this.path[at - 1], this.path[at + 1]]) if (s !== undefined) { const gap = Math.abs(this.height[s] - height); if (this.best < 0 || gap < this.best) this.best = gap; }
  }
  step() { return this.best; }
  closest() { const s = [...this.height].sort((a, b) => a - b); return s.length < 2 ? -1 : s.slice(1).reduce((best, h, i) => Math.min(best, h - s[i]), Infinity); }
}
`,
    },
    { name: 'Takes the number for a place', js: flaw(['behind < 0 ? 0 : this.path.indexOf(behind) + 1', 'behind + 1']) },
    { name: 'Asks only neighbours for the closest two', js: flaw(['constructor() {', 'constructor() { this.seen = -1;'], ['closest() { return this.least([...this.height].sort((a, b) => a - b)); }', 'closest() { return this.seen; }'], ['splice(behind < 0 ? 0 : this.path.indexOf(behind) + 1, 0, me);', 'splice(behind < 0 ? 0 : this.path.indexOf(behind) + 1, 0, me);\n    const now = this.step();\n    if (this.seen < 0 || now < this.seen) this.seen = now;']) },
    { name: 'Looks only into its own drawer', js: flaw(['closest() { return this.least([...this.height].sort((a, b) => a - b)); }', 'closest() {\n    let best = -1;\n    for (let shift = 30; ; ) {\n      const drawers = new Map();\n      let found = false;\n      for (const h of this.height) { const key = h >> shift; if (drawers.has(key)) { best = Math.abs(h - drawers.get(key)); found = true; break; } drawers.set(key, h); }\n      if (!found || best < 1) return best;\n      shift = 31 - Math.clz32(best);\n    }\n  }']) },
    { name: 'Forgets that a step can go down', js: flaw(['const gap = Math.abs(list[i] - list[i - 1]);', 'const gap = list[i] - list[i - 1];']) },
    { name: 'Notes only the step in front', js: flaw(['constructor() {', 'constructor() { this.noted = new Set();'], ['    this.path.splice(behind < 0 ? 0 : this.path.indexOf(behind) + 1, 0, me);', '    this.path.splice(behind < 0 ? 0 : this.path.indexOf(behind) + 1, 0, me);\n    if (behind >= 0) this.noted.add(behind * 1e6 + me);'], ['step() { return this.least(this.path.map((s) => this.height[s])); }', 'step() {\n    let best = -1;\n    for (let i = 1; i < this.path.length; i++) { const a = this.path[i - 1], b = this.path[i], gap = Math.abs(this.height[a] - this.height[b]); if (this.noted.has(a * 1e6 + b) && (best < 0 || gap < best)) best = gap; }\n    return best;\n  }']) },
  ],
  mistakes: [
    { title: 'Believing the top of the heap', text: 'When a stone comes between two others, their step is over, but it is still in the heap. Look at the top before you use it: are the two stones of the entry neighbours right now? If not, throw it away and look again.', wrong: 'Keeps a step that was broken', shows: { calls: [['put', -1, 3], ['put', 0, 4], ['put', 0, 30], ['step']] } },
    { title: 'Mixing up number and place', text: 'The number of a stone says when it came, not where it lies. A list of places would have to be renumbered with each stone. If each stone knows the one behind it, no places are needed.', wrong: 'Takes the number for a place', shows: { calls: [['put', -1, 20], ['put', -1, 50], ['put', 0, 49], ['step']] } },
    { title: 'Noting one new step and not two', text: 'A stone in the middle makes two new steps, one to each side. At the front there is only the one behind it, and at the end only the one in front.', wrong: 'Notes only the step in front', shows: { calls: [['put', -1, 15], ['put', -1, 18], ['step']] } },
    { title: 'Looking into one drawer only', text: 'Two heights can be very close and still lie in two drawers, one at the end of the first and one at the beginning of the next. So look into the drawers beside your own as well, as far as a smaller difference can reach.', wrong: 'Looks only into its own drawer', shows: { calls: [['put', -1, 15], ['put', 0, 0], ['put', 1, 16], ['closest']] } },
  ],
  questions: [
    { q: 'How long can the heap get?', a: 'Each stone adds at most two entries, and each entry is thrown away at most once. So there are never more than two for each stone, and all the throwing away together is paid for by the putting in.' },
    { q: 'Why can an old entry never come back to life?', a: 'Stones are only added. Once something lies between two stones, something always will. If stones could be taken out as well, two old neighbours might meet again. Then the entry would be put in anew, and finding it twice would do no harm.' },
    { q: 'How often do all stones move to new drawers?', a: 'Only when the width halves. It starts at 2^30 and ends at 1, so that is at most 30 times, no matter how many stones there are. And with many stones in the path, the first halvings came early, when there were few to move.' },
    { q: 'What would a tree with sorted heights do?', a: 'It finds the next lower and the next higher stone in about 17 steps, and the smallest difference is always between two that are neighbours in this order. In C++ and Java such trees are there already. It is a good choice, and it would also allow you to take stones out.' },
    { q: 'And if the two stones may not be neighbours in the path?', a: 'Then `closest()` has to leave out some pairs, and the answer can also grow when a stone parts two others that were neighbours. The nearest height alone is not enough then, you need a few of the nearest ones for each stone.' },
  ],
  related: ['pairs-with-the-smallest-difference', 'smallest-difference-in-a-search-tree', 'queue-with-changing-priorities', 'closest-two-points', 'set-of-number-ranges'],
}
