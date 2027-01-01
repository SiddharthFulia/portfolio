const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The welds of the cheapest way in the order of a stack: pipe i goes to its wider neighbour j.
function weldsByStack(pipes) {
  const stack = [], out = []
  const off = (right) => { const i = stack.pop(), below = stack.at(-1); out.push([i, right === undefined || (below !== undefined && pipes[below] <= pipes[right]) ? below : right]) }
  pipes.forEach((w, i) => { while (stack.length && pipes[stack.at(-1)] <= w) off(i); stack.push(i) })
  while (stack.length > 1) off()
  return out
}
// The same from the narrowest pipe to the widest.
function weldsByWidth(pipes) {
  const there = range(0, pipes.length), order = [...there].sort((a, b) => pipes[a] - pipes[b])
  return order.slice(0, -1).map((i) => { const at = there.indexOf(i), l = there[at - 1], r = there[at + 1]; there.splice(at, 1); return [i, r === undefined || (l !== undefined && pipes[l] <= pipes[r]) ? l : r] })
}
// The tree of these welds. Leaves are the pipes, each weld is a node with its cost, in the order in which they are made.
function treeOf(pipes, welds) {
  const cells = [...pipes], kids = pipes.map(() => []), piece = range(0, pipes.length), notes = {}
  for (const [i, j] of welds) {
    kids.push(i < j ? [piece[i], piece[j]] : [piece[j], piece[i]])
    notes[cells.length] = i < j ? `${pipes[i]} × ${pipes[j]}` : `${pipes[j]} × ${pipes[i]}`
    piece[j] = cells.length; cells.push(pipes[i] * pipes[j])
  }
  return (made, tone = {}) => {
    const known = pipes.length + made, blank = range(known, cells.length)
    return { cells: cells.map((v, id) => (id < known ? v : '')), kids, root: cells.length - 1, notes: Object.fromEntries(Object.entries(notes).filter(([id]) => id < known)), tone: { ...tone, gone: blank } }
  }
}

export default {
  rank: 12015,
  title: 'Cheapest tree over a row of leaves',
  also: ['minimum cost tree with given leaves', 'join neighbours, pay the product of the maxima', 'monotonic stack instead of interval dp'],
  level: 'hard',
  sections: ['stacks-and-queues', 'dp-grids'],
  parts: { 'binary-trees': 'shapes-of-trees' },
  tags: ['monotonic stack', 'greedy', 'dynamic programming', 'sorting'],
  topics: ['trees', 'stacks'],
  about: 'Weld a row of pipes into one. Each weld costs the widest pipe on its left times the widest on its right.',

  task: [
    'Pipes lie in a row and are to become one long line. Each weld joins two pieces that lie next to each other, and a piece may already consist of several pipes. A weld costs the width of the widest pipe in the left piece times the width of the widest pipe in the right piece.',
    'You choose the order of the welds, but no pipe changes its place. Every such order is a binary tree: the pipes are its leaves from left to right, and each inner node is a weld.',
    'The list `pipes` holds the widths. Return the least total cost of all welds. A single pipe costs nothing.',
  ],
  call: {
    name: 'cheapestWelds',
    takes: { pipes: { type: 'int[]', label: 'Widths of the pipes', min: 1, max: 1000, least: 1, upTo: 50000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { pipes: [7, 3, 2, 6, 5] }, out: 96, why: 'Weld 3 and 2 for 6, then the 6 to this piece for 3 × 6 = 18, then the 5 for 6 × 5 = 30, and the 7 last for 7 × 6 = 42. That makes 96.' },
    { in: { pipes: [4, 4, 4] }, out: 32, why: 'Two welds, and each has a 4 as the widest pipe on both sides: 16 + 16.' },
    { in: { pipes: [8] }, out: 0, why: 'One pipe is one line already.' },
  ],
  limits: [
    { is: '1 to 50,000 pipes', so: 'A table over all stretches of the row would have more than a billion entries. Go for n or n log n steps.' },
    { is: 'Widths from 1 to 1,000', so: 'One weld costs up to a million, all of them together up to 50 billion. That does not fit into 32 bits.' },
  ],
  hints: [
    'For a short row you can think from the end: the last weld has some pipes on its left and the rest on its right. Both sides are smaller tasks of the same kind.',
    'Now look at a single pipe. As long as it is the widest of its piece, it takes part in the price. When does that end, and how often can it end for one pipe?',
    'Every pipe but the widest one is beaten exactly once, by a pipe that is at least as wide. It pays its own width times the other one. Which pipes come into question on its left and on its right?',
  ],
  asks: {
    views: { pipes: { type: 'row', bars: true, index: false, label: 'pipes' }, welds: { type: 'tree', label: 'the welds, each with its cost' } },
    *steps({ pipes }) {
      const draw = treeOf(pipes, weldsByStack(pipes)), at = (...widths) => widths.map((w) => pipes.indexOf(w)), row = (tone) => ({ cells: pipes, tone })
      yield { say: 'Five pipes lie in a row. Four welds make one line of them.', pipes: row({}), welds: draw(0) }
      yield { say: 'Weld the 3 and the 2 first. That costs 3 × 2 = 6.', pipes: row({ now: at(3, 2) }), welds: draw(1, { now: [5] }) }
      yield { say: 'Now the 6 joins this piece. The 2 touches it, but the widest pipe in the piece counts: 3 × 6 = 18.', pipes: row({ now: at(3, 6), bad: at(2) }), welds: draw(2, { now: [6] }) }
      yield { say: 'The 5 joins next. The widest pipe on its left is the 6: 6 × 5 = 30.', pipes: row({ now: at(6, 5) }), welds: draw(3, { now: [7] }) }
      yield { say: 'The 7 comes last, again with the 6: 7 × 6 = 42.', pipes: row({ now: at(7, 6) }), welds: draw(4, { now: [8] }) }
      yield { say: '6 + 18 + 30 + 42 = 96. No other order of the welds is cheaper.', pipes: row({ good: range(0, 5) }), welds: draw(4, { good: range(5, 9) }) }
    },
  },
  hidden: [
    { name: 'Two pipes, the wider one first', in: { pipes: [8, 6] }, breaks: 'Paying only when a wider pipe comes. Nothing follows the 6, and the weld with the 8 is still due.', catches: ['Forgets the pipes that are left on the stack'] },
    { name: 'A narrow one beside a wide one', in: { pipes: [9, 1, 4] }, breaks: 'Welding the narrowest pipe to its left neighbour without a look to the right. 1 × 4 is cheaper than 9 × 1.', catches: ['Welds the narrowest pipe to its left neighbour'] },
    { name: 'Two narrow twins', in: { pipes: [6, 2, 2, 6] }, breaks: 'Dropping a pipe of the same width for free. The weld between the twins costs 4 as well.', catches: ['Takes a twin off for free'] },
    { name: 'Each pipe narrower than the one before', in: { pipes: [9, 7, 4, 2] }, breaks: 'Leaving pipes on the stack at the end. Here all four still lie there.', catches: ['Forgets the pipes that are left on the stack'] },
    { name: 'Each pipe wider than the one before', in: { pipes: [2, 3, 5, 8] }, breaks: 'Welding in two halves. 2 and 3 first is right, but then the 5 has to come before the 8.', catches: ['Halves the row again and again'] },
    { name: 'The widest at both ends', in: { pipes: [8, 3, 5, 8] }, breaks: 'Going from left to right in one line. The 8 would take part in every weld.', catches: ['Welds from left to right'] },
    { name: 'The widest one hides in the middle', in: { pipes: [2, 9, 3, 1, 8] }, breaks: 'Multiplying the two pipes that touch. Between a piece with the 9 and one with the 8 a 3 and a 1 may meet.', catches: ['Multiplies the two pipes that touch'] },
    { name: 'A valley', in: { pipes: [9, 6, 1, 3, 7] }, breaks: 'Comparing a pipe only with the one that comes, and not with the one below it on the stack.', catches: ['Pays with the new pipe and never looks below'] },
    { name: 'A hundred and twenty pipes', size: 120, make: (r, n) => ({ pipes: r.ints(n, 1, 1000) }), breaks: 'Trying each last weld without writing anything down. The same stretches come up again and again.' },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'A table with one entry for each stretch. 50,000 pipes have 1.25 billion stretches.', catches: ['each-stretch'] },
    { name: 'Largest size, all as wide as can be', size: 50000, make: (r, n) => ({ pipes: Array(n).fill(1000) }), breaks: 'Adding up in 32 bits. 49,999 welds for a million each make almost 50 billion.', catches: ['each-stretch', 'Keeps the total in 32 bits'] },
    { name: 'Largest size, narrower and narrower', size: 50000, make: (r, n) => ({ pipes: r.ints(n, 1, 1000).sort((a, b) => b - a) }), breaks: 'A function that calls itself once per pipe. The whole row waits until the end.', catches: ['each-stretch'] },
    { name: 'Largest size, a long zigzag', size: 50000, make: (r, n) => ({ pipes: range(0, n).map((i) => (i % 2 ? r.int(1, 20) : Math.max(21, 1000 - Math.floor((i * 979) / n)))) }), breaks: 'Looking for the next wider pipe by walking along the row each time.', catches: ['each-stretch'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ pipes: r.ints(n, 1, n > 8 ? 1000 : 9) }),
  worst: (n) => ({ pipes: range(0, n).map((i) => 1 + ((i * 617) % 1000)) }),

  approaches: [
    {
      id: 'each-stretch',
      name: 'The least cost for each stretch of the row',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are about n² / 2 stretches, and each can have its last weld at up to n - 1 places. 120 pipes need 300,000 tries, 50,000 pipes about 20 trillion.',
      idea: [
        'Look at a stretch of neighbouring pipes and ask for its last weld. It parts the stretch into a left and a right piece. Both had to be made before, each as cheaply as possible, and the last weld costs the widest on the left times the widest on the right.',
        'Try all places for the last weld and keep the cheapest. Begin with stretches of one pipe, then two, then three. So both pieces are known already whenever you need them.',
      ],
      right: 'Every way to weld a stretch has one last weld. In front of it two pieces were made on their own, and neither changes what the other one costs or how wide its widest pipe is. So the best way for the stretch consists of the best ways for both pieces. All places for the last weld are tried, therefore the best one is among them.',
      use: 'For a few hundred pipes, or when a weld costs something that has no such shortcut.',
      views: { pipes: { type: 'row', bars: true, index: false, label: 'pipes' }, least: { type: 'grid', look: 'table', label: 'least cost, by length and first pipe' } },
      *steps({ pipes }) {
        const n = pipes.length, least = [pipes.map(() => 0)], most = (a, b) => Math.max(...pipes.slice(a, b)), name = (a, b) => pipes.slice(a, b).join(' ')
        const table = (tone = {}) => ({ top: pipes, left: range(1, n + 1), rows: range(0, n).map((s) => range(0, n).map((i) => least[s]?.[i] ?? '')), tone })
        yield { at: 'begin', say: 'One pipe alone costs nothing. The line for length 1 is done.', vars: { n }, pipes: { cells: pipes }, least: table({ now: pipes.map((_, i) => [0, i]) }) }
        for (let size = 2; size <= n; size++) {
          least.push([])
          for (let i = 0; i + size <= n; i++) {
            const costs = range(1, size).map((a) => least[a - 1][i] + least[size - a - 1][i + a] + most(i, i + a) * most(i + a, i + size)), best = Math.min(...costs), a = costs.indexOf(best) + 1, l = least[a - 1][i], r = least[size - a - 1][i + a]
            least[size - 1].push(best)
            const sum = `${most(i, i + a)} × ${most(i + a, i + size)}${l || r ? ` + ${[l, r].filter(Boolean).join(' + ')}` : ''} = ${best}`
            yield { at: ['try', 'keep'], say: size === 2 ? `${name(i, i + 2)}: only one weld, ${sum}.` : `${name(i, i + size)}: the last weld is best between ${name(i, i + a)} and ${name(i + a, i + size)}, ${sum}.`, vars: { size }, pipes: { cells: pipes, tone: { now: range(i, i + a), pair: range(i + a, i + size) } }, least: table({ good: [[size - 1, i]], now: [[a - 1, i]], pair: [[size - a - 1, i + a]] }) }
          }
        }
        yield { at: 'end', say: `The stretch with all ${n} ${n === 1 ? 'pipe' : 'pipes'} costs ${least[n - 1][0]}.`, pipes: { cells: pipes, tone: { good: range(0, n) } }, least: table({ good: [[n - 1, 0]] }) }
        return least[n - 1][0]
      },
      code: {
        python: `
def cheapest_welds(pipes):
    n = len(pipes)
    widest, least = [pipes], [[0] * n]                          #@ begin
    for size in range(2, n + 1):
        widest.append([])
        least.append([])
        for i in range(n - size + 1):
            widest[-1].append(max(widest[-2][i], pipes[i + size - 1]))
            best = float("inf")
            for a in range(1, size):
                b = size - a
                weld = widest[a - 1][i] * widest[b - 1][i + a]  #@ try
                best = min(best, least[a - 1][i] + least[b - 1][i + a] + weld)  #@ try
            least[-1].append(best)                              #@ keep
    return least[-1][0]                                         #@ end
`,
        js: `
function cheapestWelds(pipes) {
  const n = pipes.length;
  const widest = [pipes], least = [new Array(n).fill(0)];       //@ begin
  for (let size = 2; size <= n; size++) {
    const wide = [], row = [];
    for (let i = 0; i + size <= n; i++) {
      wide.push(Math.max(widest[size - 2][i], pipes[i + size - 1]));
      let best = Infinity;
      for (let a = 1; a < size; a++) {
        const b = size - a;
        const weld = widest[a - 1][i] * widest[b - 1][i + a];   //@ try
        best = Math.min(best, least[a - 1][i] + least[b - 1][i + a] + weld);   //@ try
      }
      row.push(best);                                           //@ keep
    }
    widest.push(wide);
    least.push(row);
  }
  return least[n - 1][0];                                       //@ end
}
`,
        java: `
class Solution {
  static long cheapestWelds(int[] pipes) {
    int n = pipes.length;
    int[][] widest = new int[n][];
    long[][] least = new long[n][];
    widest[0] = pipes;                                          //@ begin
    least[0] = new long[n];                                     //@ begin
    for (int size = 2; size <= n; size++) {
      widest[size - 1] = new int[n - size + 1];
      least[size - 1] = new long[n - size + 1];
      for (int i = 0; i + size <= n; i++) {
        widest[size - 1][i] = Math.max(widest[size - 2][i], pipes[i + size - 1]);
        long best = Long.MAX_VALUE;
        for (int a = 1; a < size; a++) {
          int b = size - a;
          long weld = (long) widest[a - 1][i] * widest[b - 1][i + a];   //@ try
          best = Math.min(best, least[a - 1][i] + least[b - 1][i + a] + weld);   //@ try
        }
        least[size - 1][i] = best;                              //@ keep
      }
    }
    return least[n - 1][0];                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long cheapestWelds(vector<int> pipes) {
  int n = pipes.size();
  vector<vector<int>> widest = {pipes};                         //@ begin
  vector<vector<long long>> least = {vector<long long>(n)};     //@ begin
  for (int size = 2; size <= n; size++) {
    vector<int> wide;
    vector<long long> row;
    for (int i = 0; i + size <= n; i++) {
      wide.push_back(max(widest[size - 2][i], pipes[i + size - 1]));
      long long best = LLONG_MAX;
      for (int a = 1; a < size; a++) {
        int b = size - a;
        long long weld = (long long)widest[a - 1][i] * widest[b - 1][i + a];   //@ try
        best = min(best, least[a - 1][i] + least[b - 1][i + a] + weld);   //@ try
      }
      row.push_back(best);                                      //@ keep
    }
    widest.push_back(wide);
    least.push_back(row);
  }
  return least[n - 1][0];                                       //@ end
}
`,
      },
    },
    {
      id: 'narrowest-first',
      name: 'Weld the narrowest pipe away first',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the pipes takes n log n steps. After that each weld is a look at two neighbours and two changed links. 50,000 pipes need less than a million steps.',
      idea: [
        'Turn the question round and follow one pipe instead of one stretch. A pipe counts as long as it is the widest of its piece. Then a weld brings a pipe that is at least as wide, and from there on it never counts again. So each pipe but the widest pays once: its width times the width of the one that beats it.',
        'Take the narrowest pipe of all. Any pipe may beat it, so weld it to the narrower one of its two neighbours. The piece is as wide as this neighbour, so you can forget the narrow pipe and go on with a row that is one shorter.',
      ],
      right: 'Think of a pipe p and the nearest pipes on its left and right that are at least as wide. Before a pipe further away can reach p, one of these two lies in the same piece with it. So p pays at least its width times the narrower of them, whatever you do. When p is the narrowest one left, everything between it and these two is gone already, and it pays exactly this. No pipe can pay less, so the total is the least. If widths are equal, count the right one as the wider.',
      use: 'When you want to see clearly why the quick way is right. The order of the widths does all the work.',
      views: { pipes: { type: 'row', bars: true, index: false, label: 'pipes' }, welds: { type: 'tree', label: 'the welds, each with its cost' } },
      *steps({ pipes }) {
        const n = pipes.length, welds = weldsByWidth(pipes), draw = treeOf(pipes, welds), gone = []
        let total = 0
        yield { at: 'begin', say: n === 1 ? 'There is only one pipe, so no weld is due.' : 'Each pipe knows its neighbours. Go through the pipes from the narrowest to the widest.', vars: { total }, pipes: { cells: pipes }, welds: draw(0) }
        for (const [t, [i, j]] of welds.entries()) {
          const rest = range(0, n).filter((x) => !gone.includes(x)), at = rest.indexOf(i), sides = [rest[at - 1], rest[at + 1]].filter((x) => x !== undefined), cost = pipes[i] * pipes[j]
          total += cost
          yield { at: ['pay', 'close'], say: `${pipes[i]} is the narrowest. ${sides.length === 2 ? `Its neighbours are ${pipes[sides[0]]} and ${pipes[sides[1]]}, so weld it to the ${pipes[j]}` : `Only the ${pipes[j]} is left beside it`}: ${pipes[i]} × ${pipes[j]} = ${cost}.`, vars: { total }, pipes: { cells: pipes, tone: { now: [i], pair: sides, gone: [...gone] } }, welds: draw(t + 1, { now: [n + t] }) }
          gone.push(i)
        }
        yield { at: 'end', say: `Only the widest pipe has never been beaten. The total is ${total}.`, vars: { total }, pipes: { cells: pipes, tone: { good: range(0, n).filter((x) => !gone.includes(x)), gone } }, welds: draw(n - 1, { good: range(n, 2 * n - 1) }) }
        return total
      },
      code: {
        python: `
def cheapest_welds(pipes):
    n = len(pipes)
    wide = [float("inf")] + pipes + [float("inf")]              #@ begin
    left = [i - 1 for i in range(n + 2)]                        #@ begin
    right = [i + 1 for i in range(n + 2)]                       #@ begin
    total = 0
    order = sorted(range(1, n + 1), key=lambda i: wide[i])
    for i in order[:-1]:
        total += wide[i] * min(wide[left[i]], wide[right[i]])   #@ pay
        right[left[i]] = right[i]                               #@ close
        left[right[i]] = left[i]                                #@ close
    return total                                                #@ end
`,
        js: `
function cheapestWelds(pipes) {
  const n = pipes.length;
  const wide = [Infinity, ...pipes, Infinity];                  //@ begin
  const left = wide.map((_, i) => i - 1);                       //@ begin
  const right = wide.map((_, i) => i + 1);                      //@ begin
  let total = 0;
  const order = pipes.map((_, i) => i + 1).sort((a, b) => wide[a] - wide[b]);
  for (const i of order.slice(0, n - 1)) {
    total += wide[i] * Math.min(wide[left[i]], wide[right[i]]); //@ pay
    right[left[i]] = right[i];                                  //@ close
    left[right[i]] = left[i];                                   //@ close
  }
  return total;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long cheapestWelds(int[] pipes) {
    int n = pipes.length;
    int[] wide = new int[n + 2], left = new int[n + 2], right = new int[n + 2];
    List<Integer> order = new ArrayList<>();
    for (int i = 0; i < n + 2; i++) {
      boolean end = i == 0 || i == n + 1;
      wide[i] = end ? Integer.MAX_VALUE : pipes[i - 1];         //@ begin
      left[i] = i - 1;                                          //@ begin
      right[i] = i + 1;                                         //@ begin
      if (!end) order.add(i);
    }
    long total = 0;
    order.sort(Comparator.comparingInt(i -> wide[i]));
    for (int i : order.subList(0, n - 1)) {
      total += (long) wide[i] * Math.min(wide[left[i]], wide[right[i]]);   //@ pay
      right[left[i]] = right[i];                                //@ close
      left[right[i]] = left[i];                                 //@ close
    }
    return total;                                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long cheapestWelds(vector<int> pipes) {
  int n = pipes.size();
  vector<int> wide(n + 2, INT_MAX), left(n + 2), right(n + 2), order;
  for (int i = 0; i < n + 2; i++) {
    bool end = i == 0 || i == n + 1;
    if (!end) wide[i] = pipes[i - 1];                           //@ begin
    left[i] = i - 1;                                            //@ begin
    right[i] = i + 1;                                           //@ begin
    if (!end) order.push_back(i);
  }
  long long total = 0;
  stable_sort(order.begin(), order.end(), [&](int a, int b) { return wide[a] < wide[b]; });
  order.pop_back();
  for (int i : order) {
    total += (long long)wide[i] * min(wide[left[i]], wide[right[i]]);   //@ pay
    right[left[i]] = right[i];                                  //@ close
    left[right[i]] = left[i];                                   //@ close
  }
  return total;                                                 //@ end
}
`,
      },
    },
    {
      id: 'wider-below',
      name: 'A stack on which each pipe lies on a wider one',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each pipe is put on the stack once and taken off once. For 50,000 pipes that is 100,000 moves, and no sorting is needed.',
      idea: [
        'Each pipe pays its width times the narrower of two others: the nearest one on its left and the nearest one on its right that are at least as wide. You do not have to sort for that. One walk along the row finds both.',
        'Keep the pipes that have not been beaten yet on a stack. Each one lies on a wider one. When a new pipe comes and the top is not wider than it, the top has found both: the new pipe on its right, and the one below it on its left. It pays and goes. Then the new one is laid on top.',
        'At the end the stack runs from wide to narrow. Nothing comes from the right any more, so each pipe from the top down pays with the one below it.',
      ],
      right: 'Whatever lay between the top and the pipe below it was no wider than the top and has been taken off before, so the one below is the nearest wider pipe on the left. The new pipe is the first one on the right that is at least as wide, otherwise the top would be gone by now. So each pipe pays exactly the least it has to pay anyway, and the widest one is left without a price.',
      use: 'The one to remember. The same stack finds the nearest larger value on both sides in every task of this kind.',
      views: { pipes: { type: 'row', bars: true, index: false, label: 'pipes' }, stack: { type: 'stack', label: 'stack, not beaten yet' }, welds: { type: 'tree', label: 'the welds, each with its cost' } },
      *steps({ pipes }) {
        const n = pipes.length, draw = treeOf(pipes, weldsByStack(pipes)), stack = [], gone = []
        let total = 0, made = 0
        const row = (tone, i) => ({ cells: pipes, tone: { ...tone, gone: [...gone] }, at: i === undefined ? {} : { width: i } }), pile = (tone = {}) => ({ cells: stack.map((i) => pipes[i]), tone })
        yield { at: 'begin', say: 'Walk along the row once. The stack is empty, and nothing is paid yet.', vars: { total }, pipes: row({}), stack: pile(), welds: draw(0) }
        for (let i = 0; i < n; i++) {
          while (stack.length && pipes[stack.at(-1)] <= pipes[i]) {
            const top = stack.pop(), below = stack.at(-1), other = below !== undefined && pipes[below] <= pipes[i] ? below : i, cost = pipes[top] * pipes[other]
            total += cost; made++
            yield { at: 'weld', say: `The ${pipes[i]} beats the ${pipes[top]} on the stack. ${below === undefined ? 'Nothing lies below it, so they are welded' : `Below it lies ${pipes[below]}. The narrower one of ${pipes[below]} and ${pipes[i]} gets it`}: ${pipes[top]} × ${pipes[other]} = ${cost}.`, vars: { total }, pipes: row({ now: [top], pair: [below, i].filter((x) => x !== undefined) }, i), stack: pile(below === undefined ? {} : { pair: [stack.length - 1] }), welds: draw(made, { now: [n + made - 1] }) }
            gone.push(top)
          }
          const below = stack.at(-1)
          stack.push(i)
          yield { at: 'push', say: below === undefined ? `Lay the ${pipes[i]} on the empty stack.` : `The ${pipes[i]} is narrower than the ${pipes[below]}. Lay it on top.`, vars: { total }, pipes: row({ now: [i] }, i), stack: pile({ now: [stack.length - 1] }), welds: draw(made) }
        }
        while (stack.length > 1) {
          const top = stack.pop(), below = stack.at(-1), cost = pipes[top] * pipes[below]
          total += cost; made++
          yield { at: 'rest', say: `No pipe follows. The ${pipes[top]} on top is welded to the ${pipes[below]} below it: ${pipes[top]} × ${pipes[below]} = ${cost}.`, vars: { total }, pipes: row({ now: [top], pair: [below] }), stack: pile({ pair: [stack.length - 1] }), welds: draw(made, { now: [n + made - 1] }) }
          gone.push(top)
        }
        yield { at: 'end', say: `The ${pipes[stack[0]]} is left, nothing beats it. All welds together cost ${total}.`, vars: { total }, pipes: row({ good: [stack[0]] }), stack: pile({ good: [0] }), welds: draw(made, { good: range(n, 2 * n - 1) }) }
        return total
      },
      code: {
        python: `
def cheapest_welds(pipes):
    total = 0                                                   #@ begin
    stack = [float("inf")]                                      #@ begin
    for width in pipes:
        while stack[-1] <= width:
            narrow = stack.pop()                                #@ weld
            total += narrow * min(stack[-1], width)             #@ weld
        stack.append(width)                                     #@ push
    while len(stack) > 2:
        narrow = stack.pop()                                    #@ rest
        total += narrow * stack[-1]                             #@ rest
    return total                                                #@ end
`,
        js: `
function cheapestWelds(pipes) {
  let total = 0;                                                //@ begin
  const stack = [Infinity];                                     //@ begin
  for (const width of pipes) {
    while (stack[stack.length - 1] <= width) {
      const narrow = stack.pop();                               //@ weld
      total += narrow * Math.min(stack[stack.length - 1], width);   //@ weld
    }
    stack.push(width);                                          //@ push
  }
  while (stack.length > 2) {
    const narrow = stack.pop();                                 //@ rest
    total += narrow * stack[stack.length - 1];                  //@ rest
  }
  return total;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long cheapestWelds(int[] pipes) {
    long total = 0;                                             //@ begin
    Deque<Integer> stack = new ArrayDeque<>();                  //@ begin
    stack.push(Integer.MAX_VALUE);                              //@ begin
    for (int width : pipes) {
      while (stack.peek() <= width) {
        int narrow = stack.pop();                               //@ weld
        total += (long) narrow * Math.min(stack.peek(), width); //@ weld
      }
      stack.push(width);                                        //@ push
    }
    while (stack.size() > 2) {
      int narrow = stack.pop();                                 //@ rest
      total += (long) narrow * stack.peek();                    //@ rest
    }
    return total;                                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long cheapestWelds(vector<int> pipes) {
  long long total = 0;                                          //@ begin
  vector<int> stack = {INT_MAX};                                //@ begin
  for (int width : pipes) {
    while (stack.back() <= width) {
      int narrow = stack.back();                                //@ weld
      stack.pop_back();                                         //@ weld
      total += (long long)narrow * min(stack.back(), width);    //@ weld
    }
    stack.push_back(width);                                     //@ push
  }
  while (stack.size() > 2) {
    int narrow = stack.back();                                  //@ rest
    stack.pop_back();                                           //@ rest
    total += (long long)narrow * stack.back();                  //@ rest
  }
  return total;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Welds the narrowest pipe to its left neighbour',
      js: `
function cheapestWelds(pipes) {
  const wide = [Infinity, ...pipes, Infinity], left = wide.map((_, i) => i - 1), right = wide.map((_, i) => i + 1);
  let total = 0;
  for (const i of pipes.map((_, i) => i + 1).sort((a, b) => wide[a] - wide[b]).slice(0, -1)) {
    total += wide[i] * (wide[left[i]] === Infinity ? wide[right[i]] : wide[left[i]]);
    right[left[i]] = right[i];
    left[right[i]] = left[i];
  }
  return total;
}
`,
    },
    {
      name: 'Multiplies the two pipes that touch',
      js: `
function cheapestWelds(pipes) {
  let total = 0;
  for (let i = 1; i < pipes.length; i++) total += pipes[i - 1] * pipes[i];
  return total;
}
`,
    },
    {
      name: 'Welds from left to right',
      js: `
function cheapestWelds(pipes) {
  let total = 0, widest = pipes[0];
  for (let i = 1; i < pipes.length; i++) {
    total += widest * pipes[i];
    widest = Math.max(widest, pipes[i]);
  }
  return total;
}
`,
    },
    {
      name: 'Halves the row again and again',
      js: `
function cheapestWelds(pipes) {
  let total = 0;
  const weld = (a, b) => {
    if (b - a === 1) return pipes[a];
    const half = (a + b) >> 1, left = weld(a, half), right = weld(half, b);
    total += left * right;
    return Math.max(left, right);
  };
  weld(0, pipes.length);
  return total;
}
`,
    },
    {
      name: 'Forgets the pipes that are left on the stack',
      js: `
function cheapestWelds(pipes) {
  let total = 0;
  const stack = [Infinity];
  for (const width of pipes) {
    while (stack[stack.length - 1] <= width) total += stack.pop() * Math.min(stack[stack.length - 1], width);
    stack.push(width);
  }
  return total;
}
`,
    },
    {
      name: 'Takes a twin off for free',
      js: `
function cheapestWelds(pipes) {
  let total = 0;
  const stack = [Infinity];
  for (const width of pipes) {
    while (stack[stack.length - 1] < width) total += stack.pop() * Math.min(stack[stack.length - 1], width);
    if (stack[stack.length - 1] !== width) stack.push(width);
  }
  while (stack.length > 2) total += stack.pop() * stack[stack.length - 1];
  return total;
}
`,
    },
    {
      name: 'Pays with the new pipe and never looks below',
      js: `
function cheapestWelds(pipes) {
  let total = 0;
  const stack = [Infinity];
  for (const width of pipes) {
    while (stack[stack.length - 1] <= width) total += stack.pop() * width;
    stack.push(width);
  }
  while (stack.length > 2) total += stack.pop() * stack[stack.length - 1];
  return total;
}
`,
    },
    {
      name: 'Keeps the total in 32 bits',
      js: `
function cheapestWelds(pipes) {
  let total = 0;
  const stack = [Infinity];
  for (const width of pipes) {
    while (stack[stack.length - 1] <= width) total = (total + stack.pop() * Math.min(stack[stack.length - 1], width)) | 0;
    stack.push(width);
  }
  while (stack.length > 2) total = (total + stack.pop() * stack[stack.length - 1]) | 0;
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking to one side only', text: 'A pipe may be beaten from the left or from the right, and the narrower of the two is the cheaper one. Whoever always takes the left neighbour welds a narrow pipe to a wide one without need.', wrong: 'Welds the narrowest pipe to its left neighbour', shows: { pipes: [9, 1, 4] } },
    { title: 'Forgetting what lies below on the stack', text: 'When a new pipe takes one off the stack, it is only the neighbour on the right. The one below is the neighbour on the left and may be narrower.', wrong: 'Pays with the new pipe and never looks below', shows: { pipes: [9, 6, 1, 3, 7] } },
    { title: 'Stopping when the row ends', text: 'Pipes that never met a wider one on their right are still on the stack, from wide to narrow. They have to be welded too, each with the one below it.', wrong: 'Forgets the pipes that are left on the stack', shows: { pipes: [9, 7, 4, 2] } },
    { title: 'Treating twins as one pipe', text: 'Two neighbours of the same width still need a weld, and it costs the width times itself. Taking one of them off without a price makes the total too small.', wrong: 'Takes a twin off for free', shows: { pipes: [6, 2, 2, 6] } },
    { title: 'A total that is too small for its number', text: 'In Java and C++ the product of two widths fits into an int, but the sum of 50,000 of them does not. Use long or long long for the total, and for the product as well.' },
  ],
  questions: [
    { q: 'May I also begin with the cheapest weld of all?', a: 'Yes. Say the cheapest weld joins two neighbours a and b, and a is the narrower one. If the other neighbour of a were narrower than b, that weld would be cheaper still. So b is the better side for a, and this is a weld that the quick way makes as well.' },
    { q: 'Why does this not work for piles that are raked together?', a: 'There a new pile weighs as much as both old ones, so every merge makes all later ones dearer. Here a piece is only as wide as its widest pipe. The narrow one vanishes from all later prices, and that is what the quick way lives on.' },
    { q: 'What changes if a weld costs the sum of both widths?', a: 'Almost nothing. Each pipe is still beaten once, and a narrower opponent is still the cheaper one. Pay the sum instead of the product, and the same stack gives the least total. It works for every price that does not fall when the wider pipe gets wider.' },
    { q: 'How do I get the tree and not only its price?', a: 'Let each pipe on the stack carry the root of its piece, at first a leaf. Each weld makes a new node with both roots as children, in the order in which they lie, and the wider pipe carries it from there on.' },
    { q: 'What if I am asked for the dearest tree?', a: 'The stack does not help there, because a pipe could wait for an opponent far away. The table over all stretches still works: look for the largest instead of the least total.' },
  ],
  related: ['merge-neighbouring-piles', 'next-larger-value-to-the-right', 'shortest-code-for-letters'],
}
