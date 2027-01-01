const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// Sends the wagons to the named sidings, lets leave what can leave, and says how many got away
const play = (wagons, sides) => {
  const sidings = { A: [], B: [] }
  let need = 1
  wagons.forEach((x, i) => {
    sidings[sides[i]].push(x)
    for (let s; (s = sidings.A.at(-1) === need ? sidings.A : sidings.B.at(-1) === need ? sidings.B : null); need++) s.pop()
  })
  return need - 1
}
const letters = (sides) => sides.map((s) => 'AB'[s]).join('')
// Wagons by chance that two sidings can sort: play with two stacks and number the wagons as they leave
const yard = (r, n, arrive) => {
  const row = [], sidings = [[], []]
  let came = 0, left = 0
  while (left < n) {
    const full = sidings.filter((s) => s.length)
    if (came < n && (!full.length || r.chance(arrive))) sidings[r.int(0, 1)].push(came++)
    else row[r.pick(full).pop()] = ++left
  }
  return row
}
// For the drawings: each wagon at its place, the higher the larger its number. Conflicts are lines
const net = (wagons, pairs, sides = {}, focus = {}) => {
  const at = new Map(wagons.map((x, i) => [x, i])), n = wagons.length
  const camp = (s) => wagons.map((x, i) => i).filter((i) => sides[wagons[i]] === s && !Object.values(focus).flat().includes(i))
  return { nodes: wagons, edges: pairs.map(([a, b]) => [at.get(a), at.get(b)]), pos: wagons.map((x, i) => [i * 0.5, (n - x) * 0.25]), tone: { pair: camp(0), kept: camp(1), ...focus } }
}

const HEAP = `class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  get top() { return this.a[0]; }
  push(x) {
    let i = this.a.push(x) - 1;
    for (let up; i > 0 && this.a[(up = (i - 1) >> 1)] > x; i = up) this.a[i] = this.a[up];
    this.a[i] = x;
  }
  pop() {
    const last = this.a.pop(), n = this.a.length;
    let i = 0;
    for (let k = 1; k < n; k = 2 * i + 1) {
      if (k + 1 < n && this.a[k + 1] < this.a[k]) k++;
      if (this.a[k] >= last) break;
      this.a[i] = this.a[k];
      i = k;
    }
    if (n) this.a[i] = last;
  }
}
`
// The blocks and the camps, for the wrong answer that stops there
const FEW = `  const n = wagons.length, quarrels = Array.from({ length: n + 1 }, () => []), waiting = new Heap(), blocks = [];
  let need = 1;
  for (const x of wagons) {
    while (blocks.length && (!waiting.size || waiting.top > blocks.at(-1)[1])) blocks.pop();
    if (blocks.length) blocks.at(-1)[0] = waiting.top;
    let low = x, high = x;
    while (blocks.length && blocks.at(-1)[0] < x) {
      const [a, b] = blocks.pop();
      quarrels[x].push(a);
      quarrels[a].push(x);
      low = Math.min(low, a);
      high = Math.max(high, b);
    }
    blocks.push([low, high]);
    waiting.push(x);
    while (waiting.size && waiting.top === need) { waiting.pop(); need++; }
  }
  const side = Array(n + 1).fill(-1);
  for (const first of wagons) {
    if (side[first] >= 0) continue;
    side[first] = 0;
    const queue = [first];
    for (const x of queue) for (const y of quarrels[x]) if (side[y] < 0) { side[y] = 1 - side[x]; queue.push(y); }
  }
`

export default {
  rank: 10025,
  title: 'Sort wagons with two sidings',
  known: ['permutation sorting with two parallel stacks'],
  also: ['two stack sorting', 'sorting with two stacks in parallel', 'double stack sort', 'railway switching with two tracks'],
  level: 'very hard',
  sections: ['graph-search'],
  parts: { 'stacks-and-queues': 'simulate' },
  tags: ['stack', 'graph', 'breadth-first search', 'greedy', 'heap'],
  topics: ['stacks', 'graph-traversal'],
  about: 'Mixed up wagons roll in, and there are two dead-end tracks to sort them. Choose a track for each so that they leave in order.',

  task: [
    'The wagons 1 to n of a train arrive one after the other, but mixed up: `wagons` gives their numbers in the order of arrival. Each one is pushed into one of two sidings, A or B, as soon as it arrives. A siding is a track with one open end, so only the wagon that came in last can roll out.',
    'The train has to leave in the order 1, 2, 3 and so on. A wagon may leave at any moment, also before all have arrived, if it is its turn and it stands at the open end. Wagons never change the siding.',
    'Return a text with one letter for each wagon in the order of arrival, `A` or `B`, that makes this possible. Any choice that works is right. If there is none, return an empty text.',
  ],
  call: {
    name: 'chooseSidings',
    takes: { wagons: { type: 'int[]', label: 'Numbers in the order of arrival', min: 1, max: 200000, least: 1, upTo: 200000, most: 8 } },
    gives: 'string',
    valid({ wagons }) {
      const n = wagons.length, seen = new Set(wagons)
      if (seen.size !== n || wagons.some((x) => x > n)) return `With ${n === 1 ? 'one wagon' : `${n} wagons`} each number from 1 to ${n} has to come exactly once.`
    },
  },
  examples: [
    { in: { wagons: [6, 3, 5, 2, 1, 8, 4, 7] }, out: 'BABAAAAA', why: 'The 6 and the 5 stand in B, the others go to A. After the 1 has come, 1, 2 and 3 roll out. So the 8 finds siding A empty, the 4 stops in front of it, and then 4, 5 and 6 can leave, and at last 7 and 8.' },
    { in: { wagons: [2, 4, 3, 5, 1] }, out: '', why: 'Nobody can leave before the 1, and it comes last. Until then 2, 4 and 5 all wait. Each of the three would block a smaller one in the same siding, and there are only two sidings.' },
    { in: { wagons: [4, 3, 1, 2] }, out: 'AAAA', why: 'One siding is enough. The 1 leaves at once, then the 2, and 3 and 4 follow.' },
  ],
  limits: [
    { is: '1 to 200,000 wagons', so: 'Two sidings for each wagon make 2 to the power of 200,000 choices. And there are 20 billion pairs of wagons that could be in each other’s way.' },
    { is: 'The numbers 1 to n, each once', so: 'At any moment it is clear which wagon has to leave next.' },
  ],
  hints: [
    'When exactly can two wagons not stand in the same siding? It takes a third one that comes later.',
    'Look at the moment when wagon x rolls in. All smaller wagons that still wait have to leave before it. What does that say about the sidings they stand in?',
    'So waiting wagons form blocks in which one choice decides all the others. Do not choose yet. Keep for each block only what stands opposite what, and turn a block as a whole when a new wagon needs it.',
  ],
  same: (got, want, { wagons }) => (want === '' ? got === '' : typeof got === 'string' && got.length === wagons.length && !/[^AB]/.test(got) && play(wagons, got) === wagons.length),
  asks: {
    views: { wagons: { type: 'row', label: 'wagons in the order of arrival' }, a: { type: 'stack', label: 'siding A' }, b: { type: 'stack', label: 'siding B' } },
    *steps({ wagons }) {
      const draw = (say, tone, a, b, ta = {}, tb = {}) => ({ say, wagons: { cells: wagons, tone }, a: { cells: a, tone: ta }, b: { cells: b, tone: tb } })
      yield draw('Eight wagons roll in, the 6 first. They have to leave as 1, 2, 3 and so on.', {}, [], [])
      yield draw('Say the 6 goes to A, the 3 to B and the 5 to A. Nobody can leave, the 1 is not there yet.', { kept: [0, 1, 2] }, [6, 5], [3])
      yield draw('The 2 and the 1 go to B. Now 1, 2 and 3 roll out, each one from the open end.', { kept: [0, 1, 2], good: [3, 4] }, [6, 5], [3, 2, 1], {}, { good: [0, 1, 2] })
      yield draw('The 8 must not go on top of the 5. Siding B is empty, so it can wait there.', { gone: [1, 3, 4], kept: [0, 2], now: [5] }, [6, 5], [8], {}, { now: [0] })
      yield draw('If the 5 had gone to B instead, the 8 would block a smaller one in both sidings.', { gone: [1, 3, 4], bad: [0, 2], now: [5] }, [6], [5], { bad: [0] }, { bad: [0] })
      yield draw('The 4 goes to A, and 4, 5 and 6 leave.', { gone: [1, 3, 4], kept: [0, 2, 5], good: [6] }, [6, 5, 4], [8], { good: [0, 1, 2] })
      yield draw('The 7 stops on top of the 8 or in A, both work. The choice was A, B, A, B, B, B, A, A.', { good: range(0, 8) }, [7], [8], { good: [0] }, { good: [0] })
    },
  },
  hidden: [
    { name: 'A single wagon', in: { wagons: [1] }, breaks: 'Waiting for more wagons. It rolls in and out again, and either letter is right.' },
    { name: 'In order already', in: { wagons: [1, 2, 3, 4, 5] }, breaks: 'Believing that all have to arrive before the first one leaves. Each of these can go at once, so nobody is in the way.', catches: ['Lets nobody leave before all have come'] },
    { name: 'Two that wait for the 1', in: { wagons: [3, 1, 4, 2] }, breaks: 'Comparing only wagons that arrive one right after the other. The 3 and the 4 have the 1 between them and still must not share a siding.', catches: ['Compares only wagons that follow each other'] },
    { name: 'A free choice that matters later', in: { wagons: [2, 5, 1, 4, 6, 3] }, breaks: 'Deciding for a siding as soon as one is free. The 4 may go into the empty one or in front of the 5, and only the 6 shows which was right.', catches: ['Takes the first siding that is free'] },
    { name: 'More than the smallest one', in: { wagons: [1, 3, 6, 2, 5, 7, 4] }, breaks: 'Asking only the smallest wagon that waits. The 7 quarrels with the 5 and with the 6, so both have to stand opposite.', catches: ['Takes the first siding that is free'] },
    { name: 'The last one leaves too late', in: { wagons: [3, 4, 2, 5, 1] }, breaks: 'Returning sides without playing them through. The 3, the 4 and the 5 all wait for the 1, and there is no third siding.', catches: ['Never plays its choice through'] },
    { name: 'No three in a quarrel, and still not', in: { wagons: [5, 2, 7, 4, 1, 6, 3] }, breaks: 'Searching for three wagons that are all in each other’s way. Here there are none, but five of them quarrel in a ring.', catches: ['Never plays its choice through'] },
    { name: 'Two blocks turned at once', in: { wagons: [1, 6, 3, 5, 2, 7, 4] }, breaks: 'Turning only the block on top. The 7 meets smaller wagons of two blocks, and both have to stand on the same side.', catches: ['Takes the first siding that is free', 'Takes the siding with the closest larger wagon'] },
    { name: 'Smaller and smaller', in: { wagons: [7, 6, 5, 4, 3, 2, 1] }, breaks: 'Using both sidings where one is enough is fine. But all seven wait until the end, and then they leave in one go.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Comparing all pairs, 20 billion of them. Or a wrong turn somewhere in the middle that shows only at the end.', catches: ['every-pair-in-two-camps', 'Takes the first siding that is free', 'Takes the siding with the closest larger wagon', 'Compares only wagons that follow each other'] },
    { name: 'Largest size, low and high in turn', size: 200000, make: 'worst', want: ({ wagons: w }) => w.map((x, i) => (i === w.length - 1 || x <= w.length >> 1 ? 'A' : 'B')).join(''), breaks: 'Storing every pair that is in each other’s way. Here that are about 5 billion, because all wait for the 1 at the very end.', catches: ['every-pair-in-two-camps', 'Compares only wagons that follow each other'] },
    { name: 'Largest size, in order', size: 200000, make: (r, n) => ({ wagons: range(1, n + 1) }), want: ({ wagons }) => 'A'.repeat(wagons.length), breaks: 'Keeping wagons that have left long ago. Each of the 200,000 leaves at once, and nobody ever waits.', catches: ['every-pair-in-two-camps', 'Lets nobody leave before all have come'] },
    { name: 'Largest size, one quarrel at the end', size: 200000, make: (r, n) => ({ wagons: [...range(6, n + 1).reverse(), ...[2, 4, 3, 5, 1].slice(0, Math.min(5, n))] }), want: () => '', breaks: 'Stopping too early with a yes. 199,995 wagons stand in perfect order, and the last five cannot be sorted.', catches: ['every-pair-in-two-camps', 'Never plays its choice through'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ wagons: n > 8 ? yard(r, n, 0.55) : r.chance(0.5) ? yard(r, n, 0.6) : r.shuffle(range(1, n + 1)) }),
  worst: (n) => {
    const h = n >> 1, row = []
    for (let k = 0; k < n; k++) { if (h - k > 1) row.push(h - k); if (n - k > h) row.push(n - k) }
    return { wagons: [...row, 1] }
  },

  approaches: [
    {
      id: 'every-pair-in-two-camps',
      name: 'Compare all pairs and split into two camps',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each wagon all others are looked at once. For 200,000 wagons that is 40 billion looks, even if nobody is in the way.',
      idea: [
        'Take two wagons i and j, where i came first and has the smaller number. If they share a siding, j stands in front of i. That is bad only if i cannot leave before j arrives, and i cannot leave as long as a smaller wagon is still missing. So two wagons quarrel when i is smaller than j and some wagon smaller than i arrives after j.',
        'For each wagon note the place at which the last smaller one arrives. Then each pair can be checked in one step.',
        'Now it is a question about two camps. Put a wagon into A, all that quarrel with it into B, all that quarrel with those into A, and so on. If two in the same camp quarrel, there is no way.',
      ],
      right: 'If two that quarrel share a siding, the larger one stands in front when the smaller one has to leave, so such a choice never works. If no two in a siding quarrel, every wagon finds its way free when its turn comes: whoever stood in front of it would be larger and would have come while it still had to wait. So the good choices are exactly the ones without a quarrel inside a camp, and the camps are forced, step by step, from the first wagon of each group.',
      use: 'For a few thousand wagons. It is also the clearest way to see why some rows cannot be sorted.',
      views: { net: { type: 'graph', label: 'lines join those that quarrel' }, sides: { type: 'row', label: 'sidings' } },
      *steps({ wagons }) {
        const n = wagons.length, until = Array(n).fill(-1), side = Array(n).fill(null), pairs = []
        wagons.forEach((x, i) => wagons.forEach((y, k) => { if (y < x) until[i] = Math.max(until[i], k) }))
        const camps = () => Object.fromEntries(wagons.map((x, i) => [x, side[i]]))
        const draw = (at, say, focus = {}) => ({ at, say, vars: {}, net: net(wagons, pairs, camps(), focus), sides: { cells: side.map((s) => (s === null ? '' : 'AB'[s])), tone: { pair: range(0, n).filter((i) => side[i] === 0), kept: range(0, n).filter((i) => side[i] === 1) } } })
        yield draw('begin', 'The wagons from left to right as they arrive, larger numbers higher up. We note until when each one has to wait.')
        for (let first = 0; first < n; first++) {
          if (side[first] !== null) continue
          side[first] = 0
          const queue = [first]
          for (const i of queue) {
            const fresh = [], known = []
            for (let j = 0; j < n; j++) {
              const a = Math.min(i, j), b = Math.max(i, j)
              if (wagons[a] < wagons[b] && b < until[a]) {
                const pair = [wagons[a], wagons[b]]
                if (!pairs.some(([p, q]) => p === pair[0] && q === pair[1])) pairs.push(pair)
                if (side[j] === null) { side[j] = 1 - side[i]; queue.push(j); fresh.push(j) }
                else if (side[j] === side[i]) {
                  yield draw(['look', 'clash'], `The ${wagons[i]} and the ${wagons[j]} quarrel, but both already have to stand in ${'AB'[side[i]]}. So two sidings are not enough.`, { bad: [i, j] })
                  return ''
                }
                else known.push(j)
              }
            }
            const start = i === first ? `The ${wagons[i]} is free to choose and goes to A. ` : ''
            yield draw([...(i === first ? ['start'] : []), 'look', ...(fresh.length ? ['opposite'] : [])], fresh.length ? `${start}${start ? 'It' : `The ${wagons[i]}`} quarrels with the ${spoken(fresh.map((j) => wagons[j]))}, so ${fresh.length > 1 ? 'they go' : 'that one goes'} to ${'AB'[1 - side[i]]}.` : known.length ? `${start}${start ? 'It' : `The ${wagons[i]}`} quarrels only with the ${spoken(known.map((j) => wagons[j]))}, which ${known.length > 1 ? 'stand' : 'stands'} in the other siding.` : `${start}Nobody quarrels with it.`, { now: [i] })
          }
        }
        yield draw('done', 'No two in the same siding quarrel. So everybody can leave when it is their turn.')
        return letters(side)
      },
      code: {
        python: `
def choose_sidings(wagons):
    n = len(wagons)
    place = {x: i for i, x in enumerate(wagons)}   #@ begin
    until, last = [0] * n, -1                    #@ begin
    for x in range(1, n + 1):                    #@ begin
        until[place[x]] = last                   #@ begin
        last = max(last, place[x])               #@ begin
    side = [None] * n                            #@ begin
    for first in range(n):
        if side[first] is not None:
            continue
        side[first] = 0                          #@ start
        queue = [first]                          #@ start
        for i in queue:
            for j in range(n):                   #@ look
                a, b = min(i, j), max(i, j)      #@ look
                if wagons[a] < wagons[b] and b < until[a]:   #@ look
                    if side[j] is None:
                        side[j] = 1 - side[i]    #@ opposite
                        queue.append(j)          #@ opposite
                    elif side[j] == side[i]:
                        return ''                #@ clash
    return ''.join('AB'[s] for s in side)        #@ done
`,
        js: `
function chooseSidings(wagons) {
  const n = wagons.length;
  const place = [], until = [];                  //@ begin
  wagons.forEach((x, i) => { place[x] = i; });   //@ begin
  let last = -1;                                 //@ begin
  for (let x = 1; x <= n; x++) {                 //@ begin
    until[place[x]] = last;                      //@ begin
    last = Math.max(last, place[x]);             //@ begin
  }
  const side = Array(n).fill(null);              //@ begin
  for (let first = 0; first < n; first++) {
    if (side[first] !== null) continue;
    side[first] = 0;                             //@ start
    const queue = [first];                       //@ start
    for (const i of queue) {
      for (let j = 0; j < n; j++) {              //@ look
        const a = Math.min(i, j), b = Math.max(i, j);   //@ look
        if (wagons[a] < wagons[b] && b < until[a]) {   //@ look
          if (side[j] === null) {
            side[j] = 1 - side[i];               //@ opposite
            queue.push(j);                       //@ opposite
          } else if (side[j] === side[i]) {
            return '';                           //@ clash
          }
        }
      }
    }
  }
  return side.map((s) => 'AB'[s]).join('');      //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static String chooseSidings(int[] wagons) {
    int n = wagons.length, last = -1;
    int[] place = new int[n + 1], until = new int[n], side = new int[n];   //@ begin
    for (int i = 0; i < n; i++) place[wagons[i]] = i;   //@ begin
    for (int x = 1; x <= n; x++) {               //@ begin
      until[place[x]] = last;                    //@ begin
      last = Math.max(last, place[x]);           //@ begin
    }
    Arrays.fill(side, -1);                       //@ begin
    for (int first = 0; first < n; first++) {
      if (side[first] >= 0) continue;
      side[first] = 0;                           //@ start
      Queue<Integer> queue = new ArrayDeque<>(List.of(first));   //@ start
      while (!queue.isEmpty()) {
        int i = queue.poll();                    //@ look
        for (int j = 0; j < n; j++) {            //@ look
          int a = Math.min(i, j), b = Math.max(i, j);   //@ look
          if (wagons[a] < wagons[b] && b < until[a]) {   //@ look
            if (side[j] < 0) {
              side[j] = 1 - side[i];             //@ opposite
              queue.add(j);                      //@ opposite
            } else if (side[j] == side[i]) {
              return "";                         //@ clash
            }
          }
        }
      }
    }
    StringBuilder text = new StringBuilder();    //@ done
    for (int s : side) text.append("AB".charAt(s));   //@ done
    return text.toString();                      //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string chooseSidings(vector<int>& wagons) {
  int n = wagons.size(), last = -1;
  vector<int> place(n + 1), until(n), side(n, -1);   //@ begin
  for (int i = 0; i < n; i++) place[wagons[i]] = i;   //@ begin
  for (int x = 1; x <= n; x++) {                 //@ begin
    until[place[x]] = last;                      //@ begin
    last = max(last, place[x]);                  //@ begin
  }
  for (int first = 0; first < n; first++) {
    if (side[first] >= 0) continue;
    side[first] = 0;                             //@ start
    vector<int> queue = {first};                 //@ start
    for (size_t next = 0; next < queue.size(); next++) {
      int i = queue[next];                       //@ look
      for (int j = 0; j < n; j++) {              //@ look
        int a = min(i, j), b = max(i, j);        //@ look
        if (wagons[a] < wagons[b] && b < until[a]) {   //@ look
          if (side[j] < 0) {
            side[j] = 1 - side[i];               //@ opposite
            queue.push_back(j);                  //@ opposite
          } else if (side[j] == side[i]) {
            return "";                           //@ clash
          }
        }
      }
    }
  }
  string text;                                   //@ done
  for (int s : side) text += "AB"[s];            //@ done
  return text;                                   //@ done
}
`,
      },
    },
    {
      id: 'one-quarrel-for-each-block',
      name: 'One quarrel for each block, then play it through',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each new wagon swallows blocks, and a swallowed block never comes back, so there are fewer quarrels to note than wagons. The heap that tells the smallest waiting wagon costs log n steps each time.',
      idea: [
        'When wagon x rolls in, it quarrels with every smaller one that still waits. Wagons that quarrel with each other, directly or over others, form a block: if one of them gets its side, all others have theirs.',
        'Sort the waiting wagons by number. Then the blocks lie side by side, because x joins everything below it into one block. So a stack of blocks is enough, each with its smallest and its largest wagon, and the one with the smallest numbers on top. A new x takes off all blocks that begin below it, notes one quarrel with the smallest wagon of each, and puts one larger block back.',
        'These few quarrels give everybody a siding, as with two camps. But they are not all quarrels. So play the choice through with two real sidings. If a wagon gets stuck, return an empty text.',
      ],
      right: 'The noted quarrels are real ones, so every good choice has to respect them. They tie each block together, so inside a block there is only one choice and its mirror image. Now suppose a good choice exists. Inside each block it agrees with ours or is its mirror image, and turning whole blocks round creates no quarrel, since no wagon ever quarrels with another block. So ours is good too. If no good choice exists, playing it through finds that out.',
      use: 'When there are many conditions but a few of them already fix everything: build from the few, then check against all.',
      views: { net: { type: 'graph', label: 'noted quarrels' }, blocks: { type: 'stack', label: 'blocks that wait, smallest..largest' } },
      *steps({ wagons }) {
        const n = wagons.length, quarrels = range(0, n + 1).map(() => []), pairs = [], blocks = [], waiting = new Set(), sides = {}
        let need = 1
        const show = () => blocks.map(([a, b]) => (a === b ? `${a}` : `${a}..${b}`))
        const draw = (at, say, vars, focus = {}, tone = {}) => ({ at, say, vars, net: net(wagons, pairs, sides, focus), blocks: { cells: show(), tone } })
        const at = new Map(wagons.map((x, i) => [x, i]))
        yield draw('begin', 'No wagon waits, and there are no blocks. Later an empty block stays until the next wagon comes, and only then it is cleared away.', { need })
        for (const x of wagons) {
          while (blocks.length && (!waiting.size || Math.min(...waiting) > blocks.at(-1)[1])) blocks.pop()
          if (blocks.length) blocks.at(-1)[0] = Math.min(...waiting)
          let low = x, high = x
          const met = []
          while (blocks.length && blocks.at(-1)[0] < x) {
            const [a, b] = blocks.pop()
            quarrels[x].push(a)
            quarrels[a].push(x)
            pairs.push([a, x])
            met.push(a)
            low = Math.min(low, a)
            high = Math.max(high, b)
          }
          blocks.push([low, high])
          waiting.add(x)
          const left = []
          while (waiting.delete(need)) left.push(need++)
          yield draw(['tidy', ...(met.length ? ['quarrel'] : []), 'block', ...(left.length ? ['leave'] : [])],
            `The ${x} comes${met.length ? ` and quarrels with the ${spoken(met)}${met.length > 1 ? `, the smallest of ${met.length} blocks. They become one` : ', so it joins that block'}` : blocks.length > 1 ? ' and is smaller than all that wait: a new block' : ' and is a block of its own'}.${left.length ? ` Then ${left.length > 1 ? `${spoken(left)} leave` : `the ${left[0]} leaves`}.` : ''}`,
            { need }, { now: [at.get(x)], good: met.map((y) => at.get(y)) }, { now: [blocks.length - 1] })
        }
        const side = Array(n + 1).fill(-1)
        for (const first of wagons) {
          if (side[first] >= 0) continue
          side[first] = 0
          const queue = [first]
          for (const x of queue) for (const y of quarrels[x]) if (side[y] < 0) { side[y] = 1 - side[x]; queue.push(y) }
        }
        for (const x of wagons) sides[x] = side[x]
        const text = letters(wagons.map((x) => side[x])), away = play(wagons, text), works = away === n
        yield draw('camps', `The noted quarrels are enough to give everybody a side: ${spoken(wagons.filter((x) => !side[x]))} to A${side.slice(1).includes(1) ? `, ${spoken(wagons.filter((x) => side[x] === 1))} to B` : ''}.`, {})
        yield draw(['play', works ? 'done' : 'stuck'], works ? `Play it through: all ${n} leave in the right order.` : `Play it through: ${away ? `after the ${away}` : 'at once'} a wagon gets stuck behind a larger one. So no choice works at all.`, {}, works ? {} : { bad: wagons.map((x, i) => i).filter((i) => wagons[i] > away) })
        return works ? text : ''
      },
      code: {
        python: `
from heapq import heappush, heappop

def choose_sidings(wagons):
    n = len(wagons)
    quarrels = [[] for _ in range(n + 1)]        #@ begin
    waiting, blocks, need = [], [], 1            #@ begin
    for x in wagons:
        while blocks and (not waiting or waiting[0] > blocks[-1][1]):   #@ tidy
            blocks.pop()
        if blocks:                               #@ tidy
            blocks[-1][0] = waiting[0]
        low = high = x                           #@ tidy
        while blocks and blocks[-1][0] < x:
            a, b = blocks.pop()                  #@ quarrel
            quarrels[x].append(a)                #@ quarrel
            quarrels[a].append(x)                #@ quarrel
            low, high = min(low, a), max(high, b)   #@ quarrel
        blocks.append([low, high])               #@ block
        heappush(waiting, x)                     #@ block
        while waiting and waiting[0] == need:
            heappop(waiting)                     #@ leave
            need += 1                            #@ leave

    side = [-1] * (n + 1)                        #@ camps
    for first in wagons:                         #@ camps
        if side[first] < 0:                      #@ camps
            side[first] = 0                      #@ camps
            queue = [first]                      #@ camps
            for x in queue:                      #@ camps
                for y in quarrels[x]:            #@ camps
                    if side[y] < 0:
                        side[y] = 1 - side[x]
                        queue.append(y)

    sidings, need = [[], []], 1                  #@ play
    for x in wagons:                             #@ play
        sidings[side[x]].append(x)               #@ play
        while need <= n and sidings[side[need]] and sidings[side[need]][-1] == need:   #@ play
            sidings[side[need]].pop()
            need += 1
    if need <= n:                                #@ play
        return ''                                #@ stuck
    return ''.join('AB'[side[x]] for x in wagons)   #@ done
`,
        js: `
${HEAP}
function chooseSidings(wagons) {
  const n = wagons.length;
  const quarrels = Array.from({ length: n + 1 }, () => []);   //@ begin
  const waiting = new Heap(), blocks = [];       //@ begin
  let need = 1;                                  //@ begin
  for (const x of wagons) {
    while (blocks.length && (!waiting.size || waiting.top > blocks.at(-1)[1])) {   //@ tidy
      blocks.pop();
    }
    if (blocks.length) {                         //@ tidy
      blocks.at(-1)[0] = waiting.top;
    }
    let low = x, high = x;                       //@ tidy
    while (blocks.length && blocks.at(-1)[0] < x) {
      const [a, b] = blocks.pop();               //@ quarrel
      quarrels[x].push(a);                       //@ quarrel
      quarrels[a].push(x);                       //@ quarrel
      low = Math.min(low, a);                    //@ quarrel
      high = Math.max(high, b);                  //@ quarrel
    }
    blocks.push([low, high]);                    //@ block
    waiting.push(x);                             //@ block
    while (waiting.size && waiting.top === need) {
      waiting.pop();                             //@ leave
      need++;                                    //@ leave
    }
  }

  const side = Array(n + 1).fill(-1);            //@ camps
  for (const first of wagons) {                  //@ camps
    if (side[first] >= 0) continue;              //@ camps
    side[first] = 0;                             //@ camps
    const queue = [first];                       //@ camps
    for (const x of queue) {                     //@ camps
      for (const y of quarrels[x]) {             //@ camps
        if (side[y] < 0) {
          side[y] = 1 - side[x];
          queue.push(y);
        }
      }
    }
  }

  const sidings = [[], []];                      //@ play
  need = 1;                                      //@ play
  for (const x of wagons) {                      //@ play
    sidings[side[x]].push(x);                    //@ play
    while (need <= n && sidings[side[need]].at(-1) === need) {   //@ play
      sidings[side[need]].pop();
      need++;
    }
  }
  if (need <= n) {                               //@ play
    return '';                                   //@ stuck
  }
  return wagons.map((x) => 'AB'[side[x]]).join('');   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static String chooseSidings(int[] wagons) {
    int n = wagons.length, need = 1;             //@ begin
    List<List<Integer>> quarrels = new ArrayList<>();   //@ begin
    for (int x = 0; x <= n; x++) quarrels.add(new ArrayList<>(2));   //@ begin
    PriorityQueue<Integer> waiting = new PriorityQueue<>();   //@ begin
    Deque<int[]> blocks = new ArrayDeque<>();    //@ begin
    for (int x : wagons) {
      while (!blocks.isEmpty()                   //@ tidy
          && (waiting.isEmpty() || waiting.peek() > blocks.peek()[1])) {   //@ tidy
        blocks.pop();
      }
      if (!blocks.isEmpty()) {                   //@ tidy
        blocks.peek()[0] = waiting.peek();
      }
      int low = x, high = x;                     //@ tidy
      while (!blocks.isEmpty() && blocks.peek()[0] < x) {
        int[] block = blocks.pop();              //@ quarrel
        quarrels.get(x).add(block[0]);           //@ quarrel
        quarrels.get(block[0]).add(x);           //@ quarrel
        low = Math.min(low, block[0]);           //@ quarrel
        high = Math.max(high, block[1]);         //@ quarrel
      }
      blocks.push(new int[]{low, high});         //@ block
      waiting.add(x);                            //@ block
      while (!waiting.isEmpty() && waiting.peek() == need) {
        waiting.poll();                          //@ leave
        need++;                                  //@ leave
      }
    }

    int[] side = new int[n + 1];                 //@ camps
    Arrays.fill(side, -1);                       //@ camps
    for (int first : wagons) {                   //@ camps
      if (side[first] >= 0) continue;            //@ camps
      side[first] = 0;                           //@ camps
      Queue<Integer> queue = new ArrayDeque<>(List.of(first));   //@ camps
      while (!queue.isEmpty()) {                 //@ camps
        int x = queue.poll();                    //@ camps
        for (int y : quarrels.get(x)) {          //@ camps
          if (side[y] < 0) {
            side[y] = 1 - side[x];
            queue.add(y);
          }
        }
      }
    }

    int[][] sidings = new int[2][n];             //@ play
    int[] size = new int[2];                     //@ play
    need = 1;                                    //@ play
    for (int x : wagons) {                       //@ play
      sidings[side[x]][size[side[x]]++] = x;     //@ play
      while (need <= n) {                        //@ play
        int s = side[need];
        if (size[s] == 0 || sidings[s][size[s] - 1] != need) break;
        size[s]--;
        need++;
      }
    }
    if (need <= n) {                             //@ play
      return "";                                 //@ stuck
    }
    StringBuilder text = new StringBuilder();    //@ done
    for (int x : wagons) text.append("AB".charAt(side[x]));   //@ done
    return text.toString();                      //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

string chooseSidings(vector<int>& wagons) {
  int n = wagons.size(), need = 1;               //@ begin
  vector<vector<int>> quarrels(n + 1);           //@ begin
  priority_queue<int, vector<int>, greater<int>> waiting;   //@ begin
  vector<pair<int, int>> blocks;                 //@ begin
  for (int x : wagons) {
    while (!blocks.empty() && (waiting.empty() || waiting.top() > blocks.back().second)) {   //@ tidy
      blocks.pop_back();
    }
    if (!blocks.empty()) {                       //@ tidy
      blocks.back().first = waiting.top();
    }
    int low = x, high = x;                       //@ tidy
    while (!blocks.empty() && blocks.back().first < x) {
      auto [a, b] = blocks.back();               //@ quarrel
      blocks.pop_back();                         //@ quarrel
      quarrels[x].push_back(a);                  //@ quarrel
      quarrels[a].push_back(x);                  //@ quarrel
      low = min(low, a);                         //@ quarrel
      high = max(high, b);                       //@ quarrel
    }
    blocks.push_back({low, high});               //@ block
    waiting.push(x);                             //@ block
    while (!waiting.empty() && waiting.top() == need) {
      waiting.pop();                             //@ leave
      need++;                                    //@ leave
    }
  }

  vector<int> side(n + 1, -1);                   //@ camps
  for (int first : wagons) {                     //@ camps
    if (side[first] >= 0) continue;              //@ camps
    side[first] = 0;                             //@ camps
    vector<int> queue = {first};                 //@ camps
    for (size_t next = 0; next < queue.size(); next++) {   //@ camps
      int x = queue[next];                       //@ camps
      for (int y : quarrels[x]) {                //@ camps
        if (side[y] < 0) {
          side[y] = 1 - side[x];
          queue.push_back(y);
        }
      }
    }
  }

  vector<int> sidings[2];                        //@ play
  need = 1;                                      //@ play
  for (int x : wagons) {                         //@ play
    sidings[side[x]].push_back(x);               //@ play
    while (need <= n) {                          //@ play
      vector<int>& siding = sidings[side[need]];
      if (siding.empty() || siding.back() != need) break;
      siding.pop_back();
      need++;
    }
  }
  if (need <= n) {                               //@ play
    return "";                                   //@ stuck
  }
  string text;                                   //@ done
  for (int x : wagons) text += "AB"[side[x]];    //@ done
  return text;                                   //@ done
}
`,
      },
    },
    {
      id: 'blocks-that-turn-round',
      name: 'Blocks with two sides that can turn round',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each wagon founds one block, is joined to the next one once at most, and leaves once. Two rows are joined by writing down one number, no matter how long they are.',
      idea: [
        'Build the blocks as real sidings in small. Each waiting block has two sides, and each side is a stack with the smallest wagon at the open end. What stands on the same side will share a siding. Which of the two sides becomes A stays open.',
        'When wagon x rolls in, look at all blocks with a smaller one, from the top down. The smaller ones have to be on one side of their block. If they stand on both, there is no way at all. Else turn the block so that the smaller ones are all on the far side, and push the blocks together. Then x goes onto the near side.',
        'The letters come at the end. When a block is swallowed, its newest wagon notes who swallowed it and whether it stands opposite. So walk back from the last wagon to the first: each one takes the letter of the one it has noted, or the other letter.',
      ],
      right: 'A smaller wagon that still waits has to leave before x, so it cannot stand in the siding of x. That rules out the near side for all smaller ones, and nothing else is asked. Joining keeps every side in order: the smaller block lies nearer to the open end, and only the deepest block can have wagons larger than x. So each side always works as a siding, and a no is given only when both sides of a block hold a smaller one, which every choice would have, or its mirror image.',
      use: 'When wagons should be judged as they come: the no is known at the first moment when it is sure. The trick of noting “same or opposite” and deciding later helps with many choices between two.',
      views: { wagons: { type: 'row', label: 'wagons in the order of arrival' }, blocks: { type: 'grid', look: 'table', label: 'waiting blocks, open end on the right' } },
      *steps({ wagons }) {
        const n = wagons.length, blocks = [], partner = Array(n + 1).fill(0), turned = Array(n + 1).fill(false)
        let need = 1
        const gone = () => wagons.map((_, i) => i).filter((i) => wagons[i] < need)
        const picture = (tone = {}) => ({ rows: [0, 1].map((s) => (blocks.length ? blocks.map((b) => b[s].join(' ')) : [''])), top: blocks.length ? blocks.map((_, k) => (k === blocks.length - 1 ? 'top' : '')) : [''], left: ['near', 'far'], tone })
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, wagons: { cells: wagons, tone: { gone: gone(), ...tone } }, blocks: picture(marks) })
        yield draw('begin', 'Nobody waits yet. In each block the near side is the one where its newest wagon stands.', { need })
        for (const [i, x] of wagons.entries()) {
          const near = [x], far = [], met = []
          let turns = 0
          while (blocks.length) {
            const [a, b, newest] = blocks.at(-1), nearSmall = a.some((y) => y < x), farSmall = b.some((y) => y < x)
            if (!nearSmall && !farSmall) break
            if (nearSmall && farSmall) {
              yield draw(['top', 'both'], `The ${x} comes, but in the block on top smaller ones stand on both sides, the ${a.at(-1)} and the ${b.at(-1)}. Neither siding is free for it.`, { need }, { bad: [i] }, { bad: [[0, blocks.length - 1], [1, blocks.length - 1]] })
              return ''
            }
            blocks.pop()
            partner[newest] = x
            turned[newest] = nearSmall
            if (nearSmall) turns++
            const [same, opposite] = nearSmall ? [b, a] : [a, b]
            met.push(...opposite.filter((y) => y < x))
            near.unshift(...same)
            far.unshift(...opposite)
          }
          blocks.push([near, far, x])
          const count = wagons.slice(0, i).filter((y) => partner[y] === x).length
          yield draw(['top', ...(count ? ['turn'] : []), 'push'],
            count
              ? `The ${x} comes. In ${count === 1 ? 'the block on top' : `each of the ${count} blocks on top`} the smaller ones stand on one side: ${spoken(met.sort((a, b) => a - b))}. ${turns === 0 ? 'The' : count === 1 ? 'The block turns, and the' : turns === count ? `${count === 2 ? 'Both' : 'All'} turn, and the` : 'One turns, and the'} ${x} goes opposite.`
              : `The ${x} comes. ${blocks.length > 1 ? 'All who wait are larger, so it founds a new block on top' : 'Nobody waits, so it founds a block'}.`,
            { need }, { now: [i] }, { now: [[0, blocks.length - 1]] })
          const left = []
          while (blocks.length) {
            const [a, b] = blocks.at(-1), side = a.at(-1) === need ? a : b.at(-1) === need ? b : null
            if (!side) break
            left.push(side.pop())
            need++
            if (!a.length && !b.length) blocks.pop()
          }
          if (left.length) yield draw('leave', `The ${spoken(left)} ${left.length === 1 ? 'is at an open end and leaves' : 'leave one after the other'}. ${blocks.length ? 'What is left keeps its sides.' : 'Nobody waits any more.'}`, { need })
        }
        const side = Array(n + 1).fill(0)
        for (const x of [...wagons].reverse()) if (partner[x]) side[x] = turned[x] ? 1 - side[partner[x]] : side[partner[x]]
        const sides = wagons.map((x) => side[x])
        yield { at: ['letters', 'done'], say: `Walk back: the last one takes A, and each one before it takes the same or the other letter as the one it noted. That gives ${letters(sides)}.`, vars: {}, wagons: { cells: wagons, tone: { pair: range(0, n).filter((i) => !sides[i]), kept: range(0, n).filter((i) => sides[i]) } }, blocks: picture() }
        return letters(sides)
      },
      code: {
        python: `
def choose_sidings(wagons):
    n = len(wagons)
    below = [0] * (n + 1)                        #@ begin
    partner, turned = [0] * (n + 1), [0] * (n + 1)   #@ begin
    blocks, need = [], 1                         #@ begin

    # A side is [wagon at the open end, wagon at the closed end], 0 for none.
    def put_behind(front, back):
        if back[0]:
            if front[0]:
                below[front[1]] = back[0]
            else:
                front[0] = back[0]
            front[1] = back[1]

    for x in wagons:
        own, other = [x, x], [0, 0]              #@ top
        while blocks:
            near, far, newest = blocks[-1]
            near_small, far_small = 0 < near[0] < x, 0 < far[0] < x
            if near_small and far_small:
                return ''                        #@ both
            if not near_small and not far_small:
                break
            blocks.pop()                         #@ turn
            partner[newest], turned[newest] = x, near_small   #@ turn
            put_behind(own, far if near_small else near)   #@ turn
            put_behind(other, near if near_small else far)   #@ turn
        blocks.append((own, other, x))           #@ push
        while blocks and need in (blocks[-1][0][0], blocks[-1][1][0]):
            near, far, _ = blocks[-1]            #@ leave
            side = near if near[0] == need else far   #@ leave
            side[0] = 0 if side[0] == side[1] else below[need]   #@ leave
            need += 1                            #@ leave
            if not near[0] and not far[0]:       #@ leave
                blocks.pop()

    letter = [0] * (n + 1)                       #@ letters
    for x in reversed(wagons):                   #@ letters
        letter[x] = letter[partner[x]] ^ turned[x]   #@ letters
    return ''.join('AB'[letter[x]] for x in wagons)   #@ done
`,
        js: `
function chooseSidings(wagons) {
  const n = wagons.length;
  const below = Array(n + 1).fill(0);            //@ begin
  const partner = Array(n + 1).fill(0), turned = Array(n + 1).fill(0);   //@ begin
  const blocks = [];                             //@ begin
  let need = 1;                                  //@ begin

  // A side is [wagon at the open end, wagon at the closed end], 0 for none.
  function putBehind(front, back) {
    if (!back[0]) return;
    if (front[0]) below[front[1]] = back[0];
    else front[0] = back[0];
    front[1] = back[1];
  }

  for (const x of wagons) {
    const own = [x, x], other = [0, 0];          //@ top
    while (blocks.length) {
      const [near, far, newest] = blocks.at(-1);
      const nearSmall = near[0] > 0 && near[0] < x, farSmall = far[0] > 0 && far[0] < x;
      if (nearSmall && farSmall) return '';      //@ both
      if (!nearSmall && !farSmall) break;
      blocks.pop();                              //@ turn
      partner[newest] = x;                       //@ turn
      turned[newest] = nearSmall ? 1 : 0;        //@ turn
      putBehind(own, nearSmall ? far : near);    //@ turn
      putBehind(other, nearSmall ? near : far);  //@ turn
    }
    blocks.push([own, other, x]);                //@ push
    while (blocks.length) {
      const [near, far] = blocks.at(-1);
      if (near[0] !== need && far[0] !== need) break;
      const side = near[0] === need ? near : far;   //@ leave
      side[0] = side[0] === side[1] ? 0 : below[need];   //@ leave
      need++;                                    //@ leave
      if (!near[0] && !far[0]) {                 //@ leave
        blocks.pop();
      }
    }
  }

  const letter = Array(n + 1).fill(0);           //@ letters
  for (let i = n - 1; i >= 0; i--) {             //@ letters
    letter[wagons[i]] = letter[partner[wagons[i]]] ^ turned[wagons[i]];   //@ letters
  }
  return wagons.map((x) => 'AB'[letter[x]]).join('');   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  // A side is {wagon at the open end, wagon at the closed end}, 0 for none.
  private static class Block {
    int[] near, far;
    int newest;
  }

  static String chooseSidings(int[] wagons) {
    int n = wagons.length, need = 1;             //@ begin
    int[] below = new int[n + 1];                //@ begin
    int[] partner = new int[n + 1], turned = new int[n + 1];   //@ begin
    Deque<Block> blocks = new ArrayDeque<>();    //@ begin
    for (int x : wagons) {
      int[] own = {x, x}, other = {0, 0};        //@ top
      while (!blocks.isEmpty()) {
        Block top = blocks.peek();
        boolean nearSmall = top.near[0] > 0 && top.near[0] < x;
        boolean farSmall = top.far[0] > 0 && top.far[0] < x;
        if (nearSmall && farSmall) return "";    //@ both
        if (!nearSmall && !farSmall) break;
        blocks.pop();                            //@ turn
        partner[top.newest] = x;                 //@ turn
        turned[top.newest] = nearSmall ? 1 : 0;  //@ turn
        putBehind(own, nearSmall ? top.far : top.near, below);   //@ turn
        putBehind(other, nearSmall ? top.near : top.far, below);   //@ turn
      }
      Block block = new Block();                 //@ push
      block.near = own;                          //@ push
      block.far = other;                         //@ push
      block.newest = x;                          //@ push
      blocks.push(block);                        //@ push
      while (!blocks.isEmpty()) {
        Block top = blocks.peek();
        if (top.near[0] != need && top.far[0] != need) break;
        int[] side = top.near[0] == need ? top.near : top.far;   //@ leave
        side[0] = side[0] == side[1] ? 0 : below[need];   //@ leave
        need++;                                  //@ leave
        if (top.near[0] == 0 && top.far[0] == 0) {   //@ leave
          blocks.pop();
        }
      }
    }

    int[] letter = new int[n + 1];               //@ letters
    for (int i = n - 1; i >= 0; i--) {           //@ letters
      letter[wagons[i]] = letter[partner[wagons[i]]] ^ turned[wagons[i]];   //@ letters
    }
    StringBuilder text = new StringBuilder();    //@ done
    for (int x : wagons) text.append("AB".charAt(letter[x]));   //@ done
    return text.toString();                      //@ done
  }

  private static void putBehind(int[] front, int[] back, int[] below) {
    if (back[0] == 0) return;
    if (front[0] > 0) below[front[1]] = back[0];
    else front[0] = back[0];
    front[1] = back[1];
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Side { int open, closed; };   // the wagons at both ends, 0 for none
struct Block { Side near, far; int newest; };

string chooseSidings(vector<int>& wagons) {
  int n = wagons.size(), need = 1;               //@ begin
  vector<int> below(n + 1), partner(n + 1), turned(n + 1);   //@ begin
  vector<Block> blocks;                          //@ begin
  auto putBehind = [&](Side& front, const Side& back) {
    if (!back.open) return;
    if (front.open) below[front.closed] = back.open;
    else front.open = back.open;
    front.closed = back.closed;
  };
  for (int x : wagons) {
    Side own = {x, x}, other = {0, 0};           //@ top
    while (!blocks.empty()) {
      Block top = blocks.back();
      bool nearSmall = top.near.open > 0 && top.near.open < x;
      bool farSmall = top.far.open > 0 && top.far.open < x;
      if (nearSmall && farSmall) return "";      //@ both
      if (!nearSmall && !farSmall) break;
      blocks.pop_back();                         //@ turn
      partner[top.newest] = x;                   //@ turn
      turned[top.newest] = nearSmall;            //@ turn
      putBehind(own, nearSmall ? top.far : top.near);   //@ turn
      putBehind(other, nearSmall ? top.near : top.far);   //@ turn
    }
    blocks.push_back({own, other, x});           //@ push
    while (!blocks.empty()) {
      Block& top = blocks.back();
      if (top.near.open != need && top.far.open != need) break;
      Side& side = top.near.open == need ? top.near : top.far;   //@ leave
      side.open = side.open == side.closed ? 0 : below[need];   //@ leave
      need++;                                    //@ leave
      if (!top.near.open && !top.far.open) {     //@ leave
        blocks.pop_back();
      }
    }
  }

  vector<int> letter(n + 1);                     //@ letters
  for (int i = n - 1; i >= 0; i--) {             //@ letters
    letter[wagons[i]] = letter[partner[wagons[i]]] ^ turned[wagons[i]];   //@ letters
  }
  string text;                                   //@ done
  for (int x : wagons) text += "AB"[letter[x]];  //@ done
  return text;                                   //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the first siding that is free',
      js: `
function chooseSidings(wagons) {
  const sidings = [[], []];
  let need = 1, text = '';
  for (const x of wagons) {
    const s = sidings.findIndex((row) => !row.length || row.at(-1) > x);
    if (s < 0) return '';
    sidings[s].push(x);
    text += 'AB'[s];
    for (let t; (t = sidings.findIndex((row) => row.at(-1) === need)) >= 0; need++) sidings[t].pop();
  }
  return text;
}
`,
    },
    {
      name: 'Takes the siding with the closest larger wagon',
      js: `
function chooseSidings(wagons) {
  const sidings = [[], []];
  let need = 1, text = '';
  for (const x of wagons) {
    const [a, b] = sidings.map((row) => row.at(-1) ?? Infinity);
    if (a < x && b < x) return '';
    const s = b < x || (a > x && a <= b) ? 0 : 1;
    sidings[s].push(x);
    text += 'AB'[s];
    for (let t; (t = sidings.findIndex((row) => row.at(-1) === need)) >= 0; need++) sidings[t].pop();
  }
  return text;
}
`,
    },
    {
      name: 'Lets nobody leave before all have come',
      js: `
function chooseSidings(wagons) {
  const last = [Infinity, Infinity];
  let text = '';
  for (const x of wagons) {
    const [a, b] = last;
    if (a < x && b < x) return '';
    const s = b < x || (a > x && a <= b) ? 0 : 1;
    last[s] = x;
    text += 'AB'[s];
  }
  return text;
}
`,
    },
    {
      name: 'Compares only wagons that follow each other',
      js: `
function chooseSidings(wagons) {
  const n = wagons.length, place = [], until = [];
  wagons.forEach((x, i) => { place[x] = i; });
  for (let x = 1, last = -1; x <= n; x++) { until[place[x]] = last; last = Math.max(last, place[x]); }
  let side = 0, text = 'A';
  for (let i = 1; i < n; i++) {
    side = wagons[i - 1] < wagons[i] && i < until[i - 1] ? 1 - side : 0;
    text += 'AB'[side];
  }
  return text;
}
`,
    },
    {
      name: 'Never plays its choice through',
      js: `
${HEAP}
function chooseSidings(wagons) {
${FEW}  return wagons.map((x) => 'AB'[side[x]]).join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Choosing a siding at once', text: 'Often both sidings are free, and it looks as if it did not matter. But the choice ties later wagons together, and a wagon much further back can need it the other way round. So note only who stands opposite whom, and decide at the end.', wrong: 'Takes the first siding that is free', shows: { wagons: [2, 5, 1, 4, 6, 3] } },
    { title: 'Preferring the closest larger wagon', text: 'This is a good rule when nobody leaves before all have come. Here wagons leave in between, and the rule then keeps two blocks on different sides that a later wagon needs on the same side.', wrong: 'Takes the siding with the closest larger wagon', shows: { wagons: [1, 6, 3, 5, 2, 7, 4] } },
    { title: 'Forgetting that wagons leave early', text: 'A smaller wagon in front of a larger one is harmless if the smaller one is gone when the larger one arrives. Two wagons quarrel only if something smaller than both still has to come.', wrong: 'Lets nobody leave before all have come', shows: { wagons: [1, 2, 3, 4, 5] } },
    { title: 'Trusting a few quarrels', text: 'One quarrel for each block decides all sides, but it does not prove that they work. Without playing the choice through, or looking at both sides of each block, you return a choice where there is none.', wrong: 'Never plays its choice through', shows: { wagons: [3, 4, 2, 5, 1] } },
  ],
  questions: [
    { q: 'My letters differ from the ones shown. Is that wrong?', a: 'No, if the wagons really leave as 1, 2, 3. A and B can always be exchanged, and the same holds for each block that never met another one. The check plays your text through and accepts every choice that works.' },
    { q: 'Would a third siding make it easier?', a: 'For the train yes, for the program no. With three sidings three camps are needed. Then one wagon no longer decides where its neighbours go, and no quick way is known for large rows once there are four or more.' },
    { q: 'How do I know that two wagons quarrel, in one sentence?', a: 'The first one is smaller than the second, and something even smaller arrives after both. In letters: i before j before k in the row, and k smaller than i smaller than j.' },
    { q: 'What if a wagon could go from one siding into the other?', a: 'Then it is another question. If each wagon passes first one stack and then a second one, the sides do not help any more, because the order in the second stack depends on when you move.' },
    { q: 'How many rows can be sorted with two sidings?', a: 'All rows of 3, and 23 of the 24 rows of 4 wagons. With 7 wagons it is 2,760 of 5,040, a little more than half. For long rows by chance there is practically never a way, so the large tests are made by playing backwards.' },
  ],
  related: ['can-this-be-the-order-of-leaving', 'can-the-points-be-split-into-two-camps', 'row-from-its-next-larger-places'],
}
