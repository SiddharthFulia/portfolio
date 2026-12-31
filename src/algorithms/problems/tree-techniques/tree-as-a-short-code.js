const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const linksOf = (sticks) => { const links = range(0, sticks.length + 1).map(() => []); for (const [a, b] of sticks) { links[a]?.push(b); links[b]?.push(a) } return links }
function search(links, start) {
  const up = links.map(() => -1), order = [start], seen = new Set(order)
  for (const v of order) for (const w of links[v]) if (!seen.has(w)) { seen.add(w); up[w] = v; order.push(w) }
  return { up, order }
}
// The model hangs from the last ball, the only one that is sure to stay to the end
function model(sticks) {
  const links = linksOf(sticks), n = links.length, { up, order } = search(links, n - 1), kids = links.map(() => []), cells = range(0, n)
  for (const v of order.slice(1)) kids[up[v]].push(v)
  for (const l of kids) l.sort((a, b) => a - b)
  return { links, up, n, tree: (tone = {}, left) => ({ cells, kids, root: n - 1, tone, ...(left ? { notes: Object.fromEntries(cells.filter((v) => left[v]).map((v) => [v, left[v]])) } : {}) }) }
}
const row = (code, n, tone = {}) => ({ cells: range(0, Math.max(1, n - 2)).map((i) => code[i] ?? ''), tone })
const CODE = { type: 'row', label: 'the code' }
const MODEL = { type: 'tree', label: 'the model, below: sticks left at each ball' }

export default {
  rank: 500,
  title: 'A tree as a short code',
  known: ['Prüfer code', 'Prüfer sequence'],
  also: ['prufer code', 'encode a labelled tree', 'tree to sequence', 'remove the smallest leaf again and again'],
  level: 'medium',
  tags: ['tree', 'heap', 'greedy', 'depth-first search'],
  topics: ['trees', 'heaps'],
  about: 'Turn a tree with numbered nodes into a list of n − 2 numbers by taking off its smallest end node again and again.',

  task: [
    'A model is built from wooden balls and sticks. The balls are numbered from 0, and each stick `[a, b]` joins two of them. The sticks make no ring and nothing is loose, so n balls are held by n − 1 sticks.',
    'To tell a friend on the phone how the model looks, you take it apart: pull off the ball with the smallest number among those that have only one stick left, and say the number of the ball it was stuck to. Go on until two balls are left. Return the numbers you said, in this order. For two balls the list is empty.',
  ],
  call: {
    name: 'shortCode',
    takes: { sticks: { type: 'int[][]', label: 'Sticks between balls', min: 0, max: 49999, least: 1, upTo: 49999, most: 8 } },
    gives: 'int[]',
    valid({ sticks }) {
      const n = sticks.length + 1
      if (sticks.some((s) => s.length !== 2)) return 'Each stick joins two balls.'
      if (sticks.some((s) => s.some((v) => v >= n))) return `With ${n - 1} sticks there are only the balls 0 to ${n - 1}.`
      if (search(linksOf(sticks), 0).order.length < n) return 'Some ball is not held, or the sticks make a ring. All balls have to hang together without a ring.'
      return undefined
    },
  },
  examples: [
    { in: { sticks: [[7, 3], [1, 7], [3, 6], [4, 1], [6, 0], [6, 2], [5, 4]] }, out: [6, 6, 4, 1, 7, 3], why: 'The balls 0, 2 and 5 have one stick. Pull off 0, it was stuck to 6. Then 2, stuck to 6 as well. Then 5, 4, 1 and 6. The balls 3 and 7 are left.' },
    { in: { sticks: [[0, 1], [1, 2], [2, 3], [3, 4]] }, out: [1, 2, 3], why: 'A single row. Ball 0 comes off first, then 1 is at the end and the smallest, then 2.' },
    { in: { sticks: [[4, 0], [4, 1], [4, 2], [4, 3]] }, out: [4, 4, 4], why: 'All balls are stuck to ball 4, so its number is said each time.' },
  ],
  limits: [
    { is: '1 to 49,999 sticks', so: 'That can be 50,000 balls. Looking through all of them for each one that comes off takes up to 2.5 billion steps.' },
    { is: 'n − 1 sticks and no ring', so: 'So there are always at least two balls with a single stick, and one of them is the smallest.', met: () => true },
  ],
  hints: [
    'Keep count of the sticks at every ball. What changes when one ball comes off?',
    'Only one ball can become a new end at each step: the one that was stuck to the ball you pulled off. All other ends are known already.',
    'Go through the numbers once from 0 upwards. If the ball that has just become an end has a smaller number than your place, what do you know about it?',
  ],
  asks: {
    views: { model: { type: 'tree', label: 'the model: balls and sticks' }, code: CODE },
    *steps({ sticks }) {
      const { tree, n } = model(sticks), draw = (say, tone, code = [], marks) => ({ say, model: tree(tone), code: row(code, n, marks) })
      yield draw('Eight balls and seven sticks. How would you tell somebody on the phone how they belong together?')
      yield draw('The balls 0, 2 and 5 have only one stick. The smallest is 0. Pull it off and say the number of the ball it was stuck to, 6.', { now: [0], pair: [2, 5], good: [6] }, [6], { good: [0] })
      yield draw('Next is ball 2. Ball 5 has one stick too, but 2 is smaller, so it is not the turn of 5 yet.', { gone: [0], now: [2], bad: [5], good: [6] }, [6, 6], { good: [1] })
      yield draw('Say the number of the ball that stays, here 4, and not the number of the one that comes off, 5.', { gone: [0, 2], now: [5], good: [4] }, [6, 6, 4], { good: [2] })
      yield draw('When only 3 and 7 are left, stop. Six numbers are enough for eight balls: 6, 6, 4, 1, 7, 3.', { gone: [0, 1, 2, 4, 5, 6], kept: [3, 7] }, [6, 6, 4, 1, 7, 3], { good: range(0, 6) })
    },
  },
  cases: [
    { name: 'Two balls, nothing to say', in: { sticks: [[1, 0]] } },
    { name: 'Three balls', in: { sticks: [[2, 0], [0, 1]] } },
    { name: 'The largest number comes off first', in: { sticks: [[6, 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] } },
    { name: 'The last ball in the middle of a row', in: { sticks: [[0, 3], [3, 5], [5, 6], [6, 4], [4, 1], [1, 2]] } },
    { name: 'All around ball 0', in: { sticks: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5]] } },
    { name: 'New ends with larger numbers wait', in: { sticks: [[0, 6], [1, 5], [6, 7], [5, 7], [2, 4], [4, 7], [3, 7]] } },
    { name: 'Two bushes', in: { sticks: [[3, 0], [3, 1], [3, 7], [7, 2], [2, 4], [2, 5], [6, 2]] } },
    { name: 'New ends with small numbers move up', in: { sticks: [[8, 11], [9, 11], [5, 11], [7, 9], [12, 7], [6, 7], [2, 9], [4, 7], [1, 11], [10, 7], [13, 9], [3, 6], [0, 3]] } },
    { name: 'Many ends at the beginning', in: { sticks: [[7, 3], [12, 3], [8, 3], [13, 8], [10, 3], [4, 8], [9, 3], [6, 9], [0, 3], [1, 0], [5, 9], [2, 8], [11, 6]] } },
  ],
  large: [1000, 49999],
  random(r, n) {
    const count = n === undefined ? r.int(1, 8) : n, near = r.chance(0.6), names = r.shuffle(range(0, count + 1))
    return { sticks: r.shuffle(r.list(count, (i) => { const pair = [names[r.int(near ? Math.max(0, i - 2) : 0, i)], names[i + 1]]; return r.chance(0.5) ? pair : pair.reverse() })) }
  },
  worst: (n) => ({ sticks: range(0, n).map((i) => (i ? [i - 1, i] : [n, 0])) }),

  approaches: [
    {
      id: 'look-for-the-smallest-end',
      name: 'Look for the smallest end each time',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each ball that comes off, all balls are looked at from number 0 on until one with a single stick is found.',
      idea: [
        'Count the sticks at every ball. Go through the numbers from 0 upwards and stop at the first ball with exactly one stick. That is the one to pull off.',
        'Find the ball at the other end of its stick, write down the number and count one stick less there. Begin again at number 0.',
      ],
      right: 'The search goes through the numbers in rising order, so the first ball with one stick is the smallest. Balls that are off have no stick left and are passed over.',
      use: 'For a small model, or to do it by hand. It is exactly what the task says.',
      views: { model: MODEL, code: CODE },
      *steps({ sticks }) {
        const { tree, links, n } = model(sticks), left = links.map((l) => l.length), code = [], off = []
        const draw = (at, say, tone = {}, marks = {}, vars = {}) => ({ at, say, vars, model: tree({ gone: [...off], ...tone }, left), code: row(code, n, marks) })
        yield draw('begin', n === 2 ? 'There are only two balls, so nothing comes off.' : `Count the sticks at each ball. Of the ${n} balls ${n - 2} have to come off.`)
        while (code.length < n - 2) {
          const v = left.indexOf(1), w = links[v].find((x) => left[x] && !off.includes(x)), ends = range(0, n).filter((x) => left[x] === 1 && x !== v)
          left[v] = 0; left[w]--; code.push(w)
          yield draw(['find', 'say'], `${v} is the first ${ends.length ? `of the ends ${said([v, ...ends])}` : 'end'}. Pull it off and write down ${w}. Ball ${w} has ${left[w]} stick${left[w] === 1 ? '' : 's'} left${left[w] === 1 ? ', so it is an end now' : ''}.`, { now: [v], good: [w], pair: ends.filter((x) => x !== w) }, { good: [code.length - 1] }, { v, w })
          off.push(v)
        }
        yield draw('end', n === 2 ? 'The code is empty.' : `Only ${said(range(0, n).filter((x) => !off.includes(x)))} are left. The code is ${code.join(', ')}.`, { kept: range(0, n).filter((x) => !off.includes(x)) }, { good: range(0, code.length) })
        return code
      },
      code: {
        python: `
def short_code(sticks):
    n = len(sticks) + 1
    links = [[] for _ in range(n)]
    for a, b in sticks:
        links[a].append(b)
        links[b].append(a)
    left = [len(l) for l in links]            #@ begin
    code = []
    while len(code) < n - 2:
        v = left.index(1)                     #@ find
        w = next(x for x in links[v] if left[x] > 0)
        left[v] = 0
        left[w] -= 1
        code.append(w)                        #@ say
    return code                               #@ end
`,
        js: `
function shortCode(sticks) {
  const n = sticks.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of sticks) {
    links[a].push(b);
    links[b].push(a);
  }
  const left = links.map((l) => l.length), code = [];   //@ begin
  while (code.length < n - 2) {
    const v = left.indexOf(1);                //@ find
    const w = links[v].find((x) => left[x] > 0);
    left[v] = 0;
    left[w]--;
    code.push(w);                             //@ say
  }
  return code;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] shortCode(int[][] sticks) {
    int n = sticks.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] stick : sticks) {
      links.get(stick[0]).add(stick[1]);
      links.get(stick[1]).add(stick[0]);
    }
    int[] left = new int[n], code = new int[n - 2];
    for (int i = 0; i < n; i++) left[i] = links.get(i).size();   //@ begin
    for (int i = 0; i < n - 2; i++) {
      int v = 0, w = 0;
      while (left[v] != 1) v++;                     //@ find
      for (int x : links.get(v)) if (left[x] > 0) w = x;
      left[v] = 0;
      left[w]--;
      code[i] = w;                                  //@ say
    }
    return code;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> shortCode(const vector<vector<int>>& sticks) {
  int n = sticks.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& stick : sticks) {
    links[stick[0]].push_back(stick[1]);
    links[stick[1]].push_back(stick[0]);
  }
  vector<int> left(n), code;
  for (int i = 0; i < n; i++) left[i] = links[i].size();   //@ begin
  while ((int)code.size() < n - 2) {
    int v = 0, w = 0;
    while (left[v] != 1) v++;                       //@ find
    for (int x : links[v]) if (left[x] > 0) w = x;
    left[v] = 0;
    left[w]--;
    code.push_back(w);                              //@ say
  }
  return code;                                      //@ end
}
`,
      },
    },
    {
      id: 'keep-the-ends-in-a-heap',
      name: 'Keep the ends in a heap',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Every ball goes into the heap once at most and comes out once. Each time costs about log₂ n steps.',
      idea: [
        'Put all balls with one stick into a heap. The smallest number is always on top, so it need not be searched for.',
        'Take the top ball off, write down its neighbour and count one stick less there. If the neighbour has only one stick now, it is an end as well and goes into the heap.',
      ],
      right: 'A ball becomes an end only when a neighbour comes off, and exactly then it is put in. So the heap always holds all ends and nothing else, and its top is the ball that the rule asks for.',
      use: 'When the order does not follow the numbers, for example if the lightest ball has to come off first.',
      views: { model: MODEL, ends: { type: 'heap', label: 'heap of the ends, the smallest on top' }, code: CODE },
      *steps({ sticks }) {
        const { tree, links, n } = model(sticks), left = links.map((l) => l.length), code = [], off = [], ends = left.flatMap((d, i) => (d === 1 ? [i] : []))
        const draw = (at, say, tone = {}, heap = {}, marks = {}, vars = {}) => ({ at, say, vars, model: tree({ gone: [...off], ...tone }, left), ends: { cells: [...ends], tone: heap }, code: row(code, n, marks) })
        yield draw('begin', `The balls ${said(ends)} have one stick each. They go into the heap.`, { pair: [...ends] }, { now: range(0, ends.length) })
        while (code.length < n - 2) {
          const v = ends.shift(), w = links[v].find((x) => left[x] > 0)
          left[v] = 0; left[w]--; code.push(w)
          const end = left[w] === 1
          if (end) { ends.push(w); ends.sort((a, b) => a - b) }
          yield draw(end ? ['take', 'say', 'put'] : ['take', 'say'], `${v} was on top. Pull it off and write down ${w}. ${end ? `Ball ${w} has one stick left, so it goes into the heap.` : `Ball ${w} still has ${left[w]} sticks, so it is no end yet.`}`, { now: [v], good: [w], pair: ends.filter((x) => x !== w) }, end ? { good: [ends.indexOf(w)] } : {}, { good: [code.length - 1] }, { v, w })
          off.push(v)
        }
        yield draw('end', n === 2 ? 'Two balls are the end already. The code is empty.' : `Two balls are left. The code is ${code.join(', ')}.`, { kept: range(0, n).filter((x) => !off.includes(x)) }, {}, { good: range(0, code.length) })
        return code
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def short_code(sticks):
    n = len(sticks) + 1
    links = [[] for _ in range(n)]
    for a, b in sticks:
        links[a].append(b)
        links[b].append(a)
    left = [len(l) for l in links]
    ends = [i for i in range(n) if left[i] == 1]
    heapify(ends)                             #@ begin
    code = []
    while len(code) < n - 2:
        v = heappop(ends)                     #@ take
        w = next(x for x in links[v] if left[x] > 0)
        left[v] = 0
        left[w] -= 1
        code.append(w)                        #@ say
        if left[w] == 1:
            heappush(ends, w)                 #@ put
    return code                               #@ end
`,
        js: `
function shortCode(sticks) {
  const n = sticks.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of sticks) {
    links[a].push(b);
    links[b].push(a);
  }
  const left = links.map((l) => l.length), code = [], heap = [];
  const push = (x) => {
    let i = heap.push(x) - 1;
    for (let p; i > 0 && heap[p = (i - 1) >> 1] > x; i = p) heap[i] = heap[p];
    heap[i] = x;
  };
  const pop = () => {
    const top = heap[0], x = heap.pop();
    if (!heap.length) return top;
    let i = 0;
    for (let c; (c = 2 * i + 1) < heap.length; i = c) {
      if (heap[c + 1] < heap[c]) c++;
      if (heap[c] >= x) break;
      heap[i] = heap[c];
    }
    heap[i] = x;
    return top;
  };

  left.forEach((count, i) => { if (count === 1) push(i); });   //@ begin
  while (code.length < n - 2) {
    const v = pop();                          //@ take
    const w = links[v].find((x) => left[x] > 0);
    left[v] = 0;
    left[w]--;
    code.push(w);                             //@ say
    if (left[w] === 1) push(w);               //@ put
  }
  return code;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] shortCode(int[][] sticks) {
    int n = sticks.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] stick : sticks) {
      links.get(stick[0]).add(stick[1]);
      links.get(stick[1]).add(stick[0]);
    }
    int[] left = new int[n], code = new int[n - 2];
    PriorityQueue<Integer> ends = new PriorityQueue<>();
    for (int i = 0; i < n; i++) {
      left[i] = links.get(i).size();
      if (left[i] == 1) ends.add(i);                //@ begin
    }
    for (int i = 0; i < n - 2; i++) {
      int v = ends.poll(), w = 0;                   //@ take
      for (int x : links.get(v)) if (left[x] > 0) w = x;
      left[v] = 0;
      left[w]--;
      code[i] = w;                                  //@ say
      if (left[w] == 1) ends.add(w);                //@ put
    }
    return code;                                    //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<int> shortCode(const vector<vector<int>>& sticks) {
  int n = sticks.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& stick : sticks) {
    links[stick[0]].push_back(stick[1]);
    links[stick[1]].push_back(stick[0]);
  }
  vector<int> left(n), code;
  priority_queue<int, vector<int>, greater<int>> ends;
  for (int i = 0; i < n; i++) {
    left[i] = links[i].size();
    if (left[i] == 1) ends.push(i);                 //@ begin
  }
  while ((int)code.size() < n - 2) {
    int v = ends.top(), w = 0;                      //@ take
    ends.pop();
    for (int x : links[v]) if (left[x] > 0) w = x;
    left[v] = 0;
    left[w]--;
    code.push_back(w);                              //@ say
    if (left[w] == 1) ends.push(w);                 //@ put
  }
  return code;                                      //@ end
}
`,
      },
    },
    {
      id: 'one-walk-through-the-numbers',
      name: 'Walk through the numbers once',
      time: 'O(n)', space: 'O(n)',
      cost: 'The place `p` only moves up, from 0 to n − 1 at most, and every ball comes off once.',
      idea: [
        'Let the model hang from the last ball. It has the largest number, so it is never pulled off. Then the stick that a ball loses last always leads up to `up[v]`, and nothing has to be searched.',
        'Go through the numbers with a place `p` from 0 upwards. When `p` meets an end, pull it off. This may make the ball above it an end.',
        'If that ball has a smaller number than `p`, pull it off at once, and look at the one above it in the same way. If it has a larger number, leave it. `p` will come to it.',
      ],
      right: 'All ends with numbers up to `p` are off, because `p` has passed there and took them. So when a ball below `p` becomes an end, it is the only one down there and the smallest of all. And if the new end is larger than `p`, going on upwards meets the smallest end first.',
      use: 'The one to write. It needs neither a heap nor a second look at any number.',
      views: { model: MODEL, places: { type: 'row', label: 'the numbers, blue: ends that wait' }, code: CODE },
      *steps({ sticks }) {
        const { tree, links, up, n } = model(sticks), left = links.map((l) => l.length), code = [], off = []
        const ends = () => range(0, n).filter((x) => left[x] === 1)
        const draw = (at, say, tone = {}, p, marks = {}, vars = {}) => ({ at, say, vars, model: tree({ gone: [...off], ...tone }, left), places: { cells: range(0, n), at: p === undefined ? {} : { p }, tone: { gone: [...off], pair: ends().filter((x) => !tone.now?.includes(x)), ...(tone.now ? { now: tone.now } : {}) } }, code: row(code, n, marks) })
        yield draw('begin', `Ball ${n - 1} has the largest number, so it stays to the end. The model hangs from it, and each ball knows the one above it.`, { kept: [n - 1] })
        for (let p = 0; code.length < n - 2; p++) {
          if (left[p] !== 1) { yield draw('move', left[p] ? `Ball ${p} has ${left[p]} sticks. Go on, it may become an end later.` : `Ball ${p} is off already. Go on.`, {}, p, {}, { p }); continue }
          for (let v = p; v <= p && left[v] === 1 && code.length < n - 2;) {
            const w = up[v]
            left[v] = 0; left[w]--; code.push(w)
            const next = left[w] !== 1 ? `Ball ${w} is no end yet.` : code.length === n - 2 ? '' : w < p ? `Ball ${w} is an end now and smaller than p, so it is next.` : `Ball ${w} is an end now, but larger than p. It waits.`
            yield draw(v === p ? ['move', 'take'] : ['chain', 'take'], `Pull off ${v} and write down ${w}. ${next}`.trim(), { now: [v], good: [w] }, p, { good: [code.length - 1] }, { p, v })
            off.push(v)
            v = w
          }
        }
        yield draw('end', n === 2 ? 'Two balls are the end already. The code is empty.' : `Two balls are left. The code is ${code.join(', ')}.`, { kept: range(0, n).filter((x) => !off.includes(x)) }, undefined, { good: range(0, code.length) })
        return code
      },
      code: {
        python: `
def short_code(sticks):
    n = len(sticks) + 1
    links = [[] for _ in range(n)]
    for a, b in sticks:
        links[a].append(b)
        links[b].append(a)
    left = [len(l) for l in links]
    order, up = [n - 1], [-1] * n             #@ begin
    for v in order:
        for w in links[v]:
            if w != up[v]:
                up[w] = v
                order.append(w)

    code, p = [], 0
    while len(code) < n - 2:
        v = p
        while v <= p and left[v] == 1 and len(code) < n - 2:   #@ chain
            left[v] = 0
            v = up[v]
            left[v] -= 1
            code.append(v)                    #@ take
        p += 1                                #@ move
    return code                               #@ end
`,
        js: `
function shortCode(sticks) {
  const n = sticks.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of sticks) {
    links[a].push(b);
    links[b].push(a);
  }
  const left = links.map((l) => l.length);
  const order = [n - 1], up = Array(n).fill(-1);   //@ begin
  for (let i = 0; i < n; i++) {
    for (const w of links[order[i]]) {
      if (w === up[order[i]]) continue;
      up[w] = order[i];
      order.push(w);
    }
  }

  const code = [];
  for (let p = 0; code.length < n - 2; p++) {   //@ move
    let v = p;
    while (v <= p && left[v] === 1 && code.length < n - 2) {   //@ chain
      left[v] = 0;
      v = up[v];
      left[v]--;
      code.push(v);                           //@ take
    }
  }
  return code;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] shortCode(int[][] sticks) {
    int n = sticks.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] stick : sticks) {
      links.get(stick[0]).add(stick[1]);
      links.get(stick[1]).add(stick[0]);
    }
    int[] left = new int[n], up = new int[n], order = new int[n];
    order[0] = n - 1;                               //@ begin
    up[n - 1] = -1;
    for (int i = 0, end = 1; i < n; i++) {
      int v = order[i];
      left[v] = links.get(v).size();
      for (int w : links.get(v)) {
        if (w == up[v]) continue;
        up[w] = v;
        order[end++] = w;
      }
    }

    int[] code = new int[n - 2];
    int count = 0;
    for (int p = 0; count < n - 2; p++) {           //@ move
      int v = p;
      while (v <= p && left[v] == 1 && count < n - 2) {   //@ chain
        left[v] = 0;
        v = up[v];
        left[v]--;
        code[count++] = v;                          //@ take
      }
    }
    return code;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> shortCode(const vector<vector<int>>& sticks) {
  int n = sticks.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& stick : sticks) {
    links[stick[0]].push_back(stick[1]);
    links[stick[1]].push_back(stick[0]);
  }
  vector<int> left(n), up(n, -1), order = {n - 1};   //@ begin
  for (int i = 0; i < n; i++) {
    int v = order[i];
    left[v] = links[v].size();
    for (int w : links[v]) {
      if (w == up[v]) continue;
      up[w] = v;
      order.push_back(w);
    }
  }

  vector<int> code;
  for (int p = 0; (int)code.size() < n - 2; p++) {   //@ move
    int v = p;
    while (v <= p && left[v] == 1 && (int)code.size() < n - 2) {   //@ chain
      left[v] = 0;
      v = up[v];
      left[v]--;
      code.push_back(v);                            //@ take
    }
  }
  return code;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Says the ball that comes off',
      js: `
function shortCode(sticks) {
  const n = sticks.length + 1, links = Array.from({ length: n }, () => []), code = [];
  for (const [a, b] of sticks) { links[a].push(b); links[b].push(a); }
  const left = links.map((l) => l.length);
  while (code.length < n - 2) {
    const v = left.indexOf(1), w = links[v].find((x) => left[x] > 0);
    left[v] = 0; left[w]--;
    code.push(v);
  }
  return code;
}
`,
    },
    {
      name: 'Keeps ball 0 to the end',
      js: `
function shortCode(sticks) {
  const n = sticks.length + 1, links = Array.from({ length: n }, () => []), code = [];
  for (const [a, b] of sticks) { links[a].push(b); links[b].push(a); }
  const left = links.map((l) => l.length);
  while (code.length < n - 2) {
    const v = left.indexOf(1, 1), w = links[v].find((x) => left[x] > 0);
    left[v] = 0; left[w]--;
    code.push(w);
  }
  return code;
}
`,
    },
    {
      name: 'Puts new ends at the back of a queue',
      js: `
function shortCode(sticks) {
  const n = sticks.length + 1, links = Array.from({ length: n }, () => []), code = [];
  for (const [a, b] of sticks) { links[a].push(b); links[b].push(a); }
  const left = links.map((l) => l.length), ends = left.flatMap((d, i) => (d === 1 ? [i] : []));
  for (let i = 0; code.length < n - 2; i++) {
    const v = ends[i], w = links[v].find((x) => left[x] > 0);
    left[v] = 0; left[w]--;
    code.push(w);
    if (left[w] === 1) ends.push(w);
  }
  return code;
}
`,
    },
    {
      name: 'Walks past an end that comes up behind it',
      js: `
function shortCode(sticks) {
  const n = sticks.length + 1, links = Array.from({ length: n }, () => []), code = [];
  for (const [a, b] of sticks) { links[a].push(b); links[b].push(a); }
  const left = links.map((l) => l.length);
  for (let p = 0; code.length < n - 2; p = (p + 1) % n) {
    if (left[p] !== 1) continue;
    const w = links[p].find((x) => left[x] > 0);
    left[p] = 0; left[w]--;
    code.push(w);
  }
  return code;
}
`,
    },
  ],
  mistakes: [
    { title: 'Saying the wrong one of the two', text: 'The number of the ball that comes off tells nothing about where it was. The friend needs the ball it was stuck to. Which one came off can be worked out from the code.', wrong: 'Says the ball that comes off', shows: { sticks: [[0, 1], [1, 2]] } },
    { title: 'Hanging the model from ball 0', text: 'Many walks through a tree begin at 0. But ball 0 may have one stick, and then it is the very first to come off. Only the ball with the largest number is sure to stay.', wrong: 'Keeps ball 0 to the end', shows: { sticks: [[0, 1], [1, 2], [2, 3]] } },
    { title: 'Taking the ends in the order they appear', text: 'A new end may have a smaller number than those that have waited for long. Then it goes first. A queue does not notice that, a heap does.', wrong: 'Puts new ends at the back of a queue', shows: { sticks: [[1, 0], [0, 4], [4, 3], [3, 2]] } },
    { title: 'Moving on too early', text: 'After a ball comes off, look at the ball above it before the place moves on. If it is an end with a smaller number, nobody will come past there again in time.', wrong: 'Walks past an end that comes up behind it', shows: { sticks: [[1, 0], [0, 4], [4, 3], [3, 2]] } },
  ],
  questions: [
    { q: 'What is a Prüfer code?', a: 'This list of n − 2 numbers for a tree with n numbered nodes. Each tree has exactly one such code, and each list of n − 2 numbers from 0 to n − 1 belongs to exactly one tree. It is named after Heinz Prüfer, who described it in 1918.' },
    { q: 'How do I get the tree back?', a: 'A ball that appears k times in the code has k + 1 sticks. So the balls that do not appear are the ends. Take the smallest end, join it to the first number of the code, count one stick less at both and go on with the next number. At last join the two that are left.' },
    { q: 'How many different trees are there?', a: 'As many as there are codes: n choices for each of n − 2 places, so n to the power of n − 2. For 4 balls that makes 16 trees, for 8 balls already 262,144.' },
    { q: 'Why is the last ball never pulled off?', a: 'As long as more than two balls are left, there are at least two ends. The one with the smaller number is taken, and that can never be the ball with the largest number of all.' },
    { q: 'Why stop when two balls are left?', a: 'The one stick that is left can only join these two. The ball with the largest number is always one of them, so the next number to say would be n − 1 for every model. It tells the friend nothing new.' },
    { q: 'How long is the usual way to write the tree down?', a: 'A list of all sticks takes 2 · (n − 1) numbers. A list that names for each ball the one above it takes n. The code takes n − 2, and no list of such numbers can be shorter for all trees.' },
  ],
  related: ['balance-point-of-a-tree', 'roots-for-the-lowest-tree', 'fewest-nodes-that-touch-every-line'],
}
