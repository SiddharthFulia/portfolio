const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, word) => (n === 1 ? `1 ${word}` : `${n} ${word}s`)
// Every coat is a line of its own. Where there are too many of them, a line stands for all coats between two heights that occur.
const layers = (coats) => {
  const high = Math.max(0, ...coats)
  if (high <= 6) return range(0, high).map((x) => [x, x + 1])
  const steps = [0, ...new Set(coats.filter((x) => x > 0).sort((a, b) => a - b))]
  return steps.slice(1).map((x, i) => [steps[i], x])
}
const named = ([low, high]) => (high - low === 1 ? `${high}.` : `to ${high}`)
// The coats as a table with the highest one on top. An entry says how many coats the line stands for.
const table = (coats, tone = {}) => {
  const lines = layers(coats).reverse()
  return {
    rows: lines.map(([low, high]) => coats.map((_, i) => (coats[i] > low ? high - low : ''))), top: coats.map((_, i) => `${i + 1}`), left: lines.map(named),
    tone: Object.fromEntries(Object.entries(tone).map(([name, test]) => [name, lines.flatMap(([low], r) => coats.flatMap((_, i) => (coats[i] > low && test(i, low) ? [[r, i]] : [])))])),
  }
}
const begins = (coats) => (i, low) => i === 0 || coats[i - 1] <= low

export default {
  rank: 1005,
  title: 'Fewest strokes for walls with several coats',
  also: ['minimum number of increments on subarrays', 'build an array with range increments', 'sum of positive differences'],
  level: 'medium',
  sections: ['greedy', 'stacks-and-queues'],
  parts: { arrays: 'first-steps', greedy: 'neighbours' },
  tags: ['greedy', 'difference array', 'divide and conquer'],
  topics: ['arrays'],
  about: 'Each wall in a row needs its own number of coats, and a stroke covers neighbouring walls. How few strokes will do?',

  task: [
    'Some walls stand side by side. Old ones need several coats of paint, others fewer or none at all. The list `coats` says for each wall, from left to right, how many coats it needs.',
    'With one stroke of a very wide roller you put one coat on each wall of a stretch: one wall, or several that stand next to each other. You choose anew for every stroke where it begins and where it ends.',
    'Return the fewest strokes after which every wall has exactly the coats it needs. A wall that needs nothing stays as it is, so no stroke may run over it.',
  ],
  call: {
    name: 'fewestStrokes',
    takes: { coats: { type: 'int[]', label: 'Coats each wall needs', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { coats: [3, 5, 2, 2, 4, 0, 1] }, out: 8, why: 'Two strokes run over the first five walls, one more over the first two, and two over the second alone. The fifth wall still needs two of its own, and the last wall one: 2 + 1 + 2 + 2 + 1 = 8.' },
    { in: { coats: [9, 7, 4] }, out: 9, why: 'All nine strokes begin at the first wall. Four of them run to the third wall, three end at the second, two cover the first one only.' },
    { in: { coats: [0, 5, 0, 5] }, out: 10, why: 'The wall between the two old ones needs no paint. No stroke may run over it, so nothing can be shared.' },
  ],
  limits: [
    { is: '1 to 200,000 walls', so: 'Looking through a whole stretch again for each new stroke can take about 20 billion steps.' },
    { is: '0 to 1,000,000,000 coats for each wall', so: 'Never do the strokes one by one. Their number can reach 100,000,000,000,000, which needs 64 bits.' },
  ],
  hints: [
    'Take two walls side by side. Which strokes of the left one can go on over the right one, and when do you need new ones?',
    'Count the strokes where they begin. How many have to begin at a wall that needs 7 coats when the wall before it needs 4? And how many when the wall before it needs 9?',
    'In front of the first wall nothing is painted, as if a wall with 0 coats stood there. Walk along the row once and compare each wall with the one before.',
  ],
  asks: {
    views: { coats: { type: 'row', bars: true, index: false, label: 'coats that are still missing' } },
    *steps({ coats }) {
      const draw = (say, cells, tone = {}, stroke) => ({ say, coats: { cells, tone, span: stroke ? { stroke } : {} } })
      const after = (list, from, to) => list.map((x, i) => (i >= from && i <= to ? x - 1 : x))
      const one = after(coats, 0, 4), two = after(one, 0, 1)
      yield draw('Seven walls. The first needs 3 coats, the second 5, and the one before the last needs none.', coats)
      yield draw('One stroke puts one coat on each wall of a stretch, here on the first five.', one, { now: range(0, 5) }, [0, 4])
      yield draw('The next stroke may be shorter. This one covers the first two walls.', two, { now: [0, 1] }, [0, 1])
      yield draw('A stroke over the last three walls is not allowed: the wall in the middle needs no paint.', two, { bad: [5] }, [4, 6])
      yield draw('When nothing is missing anywhere, you are done. With 8 strokes that is possible, with 7 it is not. Return 8.', coats.map(() => 0), { good: range(0, 7) })
    },
  },
  hidden: [
    { name: 'One wall', in: { coats: [7] }, breaks: 'Only comparing walls with each other. There is no second wall here, and this one needs seven strokes.', catches: ['Forgets the first wall'] },
    { name: 'Nothing to paint', in: { coats: [0, 0, 0] }, breaks: 'Counting a stroke for every group of equal walls. Nobody has to paint at all.', catches: ['Counts each group of equal walls once'] },
    { name: 'Only higher and higher', in: { coats: [1, 3, 4, 8] }, breaks: 'Leaving out the coats of the first wall. Its stroke goes on to the end, but it has to begin somewhere.', catches: ['Forgets the first wall'] },
    { name: 'Only lower and lower', in: { coats: [8, 5, 2, 1] }, breaks: 'Paying for the way down as well. A stroke that ends costs nothing, so eight are enough.', catches: ['Adds up the falls too'] },
    { name: 'A low wall between two high ones', in: { coats: [5, 1, 4] }, breaks: 'Adding up the high walls in full. One stroke runs over all three walls and serves both of them.', catches: ['Pays for every high wall in full', 'Takes the wall that needs most'] },
    { name: 'The highest wall is twice as wide', in: { coats: [2, 6, 6, 3] }, breaks: 'Looking for walls that are higher than both neighbours. Neither of the two sixes is, and their strokes get lost.', catches: ['Misses a top of equal walls'] },
    { name: 'Two walls far apart', in: { coats: [4, 0, 0, 4] }, breaks: 'Taking the largest number. The same number of coats at two places is not the same paint.', catches: ['Takes the wall that needs most', 'Counts each group of equal walls once'] },
    { name: 'Three walls, a billion coats each', in: { coats: [1000000000, 0, 1000000000, 0, 1000000000] }, breaks: 'A sum in 32 bits. Three of the largest numbers are too much for it already.', catches: ['Adds up in 32 bits', 'Takes the wall that needs most'] },
    { name: 'Largest size, every second wall', size: 200000, make: (r, n) => ({ coats: range(0, n).map((i) => (i % 2 ? 1000000000 : 0)) }), want: ({ coats: { length: n } }) => (n >> 1) * 1000000000, breaks: 'A sum in 32 bits, and searching the lowest wall again for what is left: there is always a next wall with 0.', catches: ['lowest-first', 'Adds up in 32 bits', 'Takes the wall that needs most'] },
    { name: 'Largest size, falling', size: 200000, make: (r, n) => ({ coats: range(0, n).map((i) => 5000 * (n - i)) }), want: ({ coats }) => coats[0], breaks: 'The lowest wall is always the last one. Each search runs over everything and takes off a single wall.', catches: ['lowest-first', 'Adds up the falls too'] },
    { name: 'Largest size, all alike', size: 200000, make: (r, n) => ({ coats: Array(n).fill(1000000000) }), want: () => 1000000000, breaks: 'Searching the whole row again for each wall, although one look at two neighbours would do.', catches: ['lowest-first', 'Forgets the first wall'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'A sum in 32 bits. About 33,000,000,000,000 strokes are needed here.', catches: ['Adds up in 32 bits', 'Adds up the falls too'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ coats: n > 8 ? r.ints(n, 0, 1000000000) : r.chance(0.1) ? r.ints(n, 0, 30) : r.list(n, () => (r.chance(0.15) ? 0 : r.int(0, 5))) }),
  worst: (n) => ({ coats: range(0, n).map((i) => n - i) }),

  approaches: [
    {
      id: 'lowest-first',
      name: 'Paint for the lowest wall, then both sides',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each wall is the lowest one once, and to find it the whole part is searched. If it always lies at an end, that adds up to n · (n + 1) / 2 looks, about 20 billion for 200,000 walls.',
      idea: [
        'As long as every wall of a part needs paint, let the strokes run over the whole part. That works until the lowest wall has all its coats.',
        'This wall is finished, and no stroke may touch it any more. So the walls to the left of it and those to the right have nothing to do with each other from now on. Treat each side the same way.',
        'A part is its two ends and the number of coats it has already. The parts that still wait lie on a stack.',
      ],
      right: 'Swapping ends shows that wide strokes never harm. Suppose two strokes meet inside a part, one ending where the next begins: then one stroke can do the work of both. And if two overlap, one can take over the whole width and the other only the piece both had. So the strokes over the full width can be done first, as many as the lowest wall allows. After that the finished wall separates the two sides.',
      use: 'When you want to know the strokes themselves, for up to some thousand walls. With a quicker search for the lowest wall it is fast as well.',
      views: { coats: { type: 'row', bars: true, index: false, label: 'coats that are still missing' } },
      *steps({ coats }) {
        const left = [...coats], parts = [[0, coats.length - 1, 0]]
        let strokes = 0
        const size = (a, b) => (a === b ? 'This one wall' : b - a === coats.length - 1 ? 'All walls' : `These ${b - a + 1} walls`)
        yield { at: 'begin', say: 'The whole row is the first part. Nothing is painted yet.', vars: { strokes }, coats: { cells: [...left] } }
        while (parts.length) {
          const [from, to, done] = parts.pop()
          let low = from
          for (let i = from; i <= to; i++) if (coats[i] < coats[low]) low = i
          const more = coats[low] - done
          strokes += more
          for (let i = from; i <= to; i++) left[i] -= more
          if (low < to) parts.push([low + 1, to, coats[low]])
          if (from < low) parts.push([from, low - 1, coats[low]])
          yield {
            at: ['lowest', 'paint', ...(low < to ? ['right'] : []), ...(from < low ? ['left'] : [])],
            say: more ? `${size(from, to)} ${from === to ? 'misses' : 'miss at least'} ${many(more, 'coat')}, so ${more === 1 ? '1 stroke covers' : `${more} strokes cover`} ${from === to ? 'it' : 'the whole part'}.${from < to ? ' The lowest wall is done and parts the rest.' : ''}` : `One wall here misses nothing. No stroke may cross it, so ${low > from && low < to ? 'both sides go on alone' : 'the rest goes on alone'}.`,
            vars: { strokes, done }, coats: { cells: [...left], span: { part: [from, to] }, tone: { kept: [low], gone: range(0, coats.length).filter((i) => i !== low && !left[i] && (i < from || i > to)) } },
          }
        }
        yield { at: 'end', say: `No part is waiting any more. ${many(strokes, 'stroke')} ${strokes === 1 ? 'was' : 'were'} enough.`, vars: { strokes }, coats: { cells: left, tone: { good: range(0, coats.length) } } }
        return strokes
      },
      code: {
        python: `
def fewest_strokes(coats):
    strokes = 0                                           #@ begin
    parts = [(0, len(coats) - 1, 0)]                      #@ begin
    while parts:
        left, right, done = parts.pop()                   #@ lowest
        low = left                                        #@ lowest
        for i in range(left, right + 1):                  #@ lowest
            if coats[i] < coats[low]:                     #@ lowest
                low = i                                   #@ lowest
        strokes += coats[low] - done                      #@ paint
        if low < right:                                   #@ paint
            parts.append((low + 1, right, coats[low]))    #@ right
        if left < low:                                    #@ paint
            parts.append((left, low - 1, coats[low]))     #@ left
    return strokes                                        #@ end
`,
        js: `
function fewestStrokes(coats) {
  let strokes = 0;                                            //@ begin
  const parts = [[0, coats.length - 1, 0]];                   //@ begin
  while (parts.length) {
    const [left, right, done] = parts.pop();                  //@ lowest
    let low = left;                                           //@ lowest
    for (let i = left; i <= right; i++) {                     //@ lowest
      if (coats[i] < coats[low]) low = i;                     //@ lowest
    }
    strokes += coats[low] - done;                             //@ paint
    if (low < right) parts.push([low + 1, right, coats[low]]); //@ paint right
    if (left < low) parts.push([left, low - 1, coats[low]]);  //@ paint left
  }
  return strokes;                                             //@ end
}
`,
        java: `
import java.util.ArrayDeque;

class Solution {
  static long fewestStrokes(int[] coats) {
    long strokes = 0;                                                     //@ begin
    ArrayDeque<int[]> parts = new ArrayDeque<>();                         //@ begin
    parts.push(new int[] {0, coats.length - 1, 0});                       //@ begin
    while (!parts.isEmpty()) {
      int[] part = parts.pop();                                           //@ lowest
      int left = part[0], right = part[1], done = part[2], low = left;    //@ lowest
      for (int i = left; i <= right; i++) {                               //@ lowest
        if (coats[i] < coats[low]) low = i;                               //@ lowest
      }
      strokes += coats[low] - done;                                       //@ paint
      if (low < right) parts.push(new int[] {low + 1, right, coats[low]}); //@ paint right
      if (left < low) parts.push(new int[] {left, low - 1, coats[low]});  //@ paint left
    }
    return strokes;                                                       //@ end
  }
}
`,
        cpp: `
#include <array>
#include <vector>
using namespace std;

long long fewestStrokes(const vector<int>& coats) {
  long long strokes = 0;                                            //@ begin
  vector<array<int, 3>> parts = {{0, (int)coats.size() - 1, 0}};    //@ begin
  while (!parts.empty()) {
    auto [left, right, done] = parts.back();                        //@ lowest
    parts.pop_back();                                               //@ lowest
    int low = left;                                                 //@ lowest
    for (int i = left; i <= right; i++) {                           //@ lowest
      if (coats[i] < coats[low]) low = i;                           //@ lowest
    }
    strokes += coats[low] - done;                                   //@ paint
    if (low < right) parts.push_back({low + 1, right, coats[low]}); //@ paint right
    if (left < low) parts.push_back({left, low - 1, coats[low]});   //@ paint left
  }
  return strokes;                                                   //@ end
}
`,
      },
    },
    {
      id: 'by-coat',
      name: 'Count the pieces of every coat',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the walls costs most of it. After that each wall joins once and looks at its two neighbours.',
      idea: [
        'Look at one coat alone, say the third. All walls that need three coats or more get it, and a stroke can cover those that stand side by side. So this coat needs as many strokes as it has pieces.',
        'Begin with the highest wall and let the others join in order of their coats. A wall without a neighbour in the group begins a new piece. Between two pieces it joins them to one.',
        'Until the next lower wall joins, the pieces stay the same for some coats. Add the number of pieces once for each of these coats.',
      ],
      right: 'A stroke gives no wall two coats, so it can be counted for one coat of one piece. Within a coat the pieces are separated by walls that do not need it, and no single stroke can serve two of them. So a coat costs at least its number of pieces, and with one stroke for each piece it costs no more.',
      use: 'When the walls come sorted already, or when you need the number of pieces at every height too.',
      views: { table: { type: 'grid', label: 'walls, and the coats each one needs' } },
      *steps({ coats }) {
        const n = coats.length, order = range(0, n).sort((a, b) => coats[b] - coats[a]), inside = Array(n + 2).fill(0)
        let strokes = 0, pieces = 0
        yield { at: 'order', say: 'Each column is a wall, each line a coat. Let the walls join, the one with the most coats first.', vars: { pieces, strokes }, table: table(coats) }
        for (let k = 0; k < n; k++) {
          const i = order[k], beside = inside[i] + inside[i + 2], below = k + 1 < n ? coats[order[k + 1]] : 0, lines = coats[i] - below
          pieces += 1 - beside
          inside[i + 1] = 1
          strokes += pieces * lines
          yield {
            at: ['join', 'add'],
            say: `${beside === 0 ? `Wall ${i + 1} stands alone: a new piece` : beside === 1 ? `Wall ${i + 1} joins the piece beside it` : `Wall ${i + 1} ties two pieces together`}, now ${many(pieces, 'piece')}. ${lines ? `This holds for ${many(lines, 'coat')}: ${pieces} · ${lines} = ${many(pieces * lines, 'stroke')}.` : below ? 'The next wall is as high, so nothing to add yet.' : 'It needs no paint, so nothing to add.'}`,
            vars: { pieces, strokes }, table: table(coats, { now: (c, low) => inside[c + 1] && low >= below && low < coats[i], good: (c, low) => low >= coats[i] }),
          }
        }
        yield { at: 'end', say: `Every coat is counted. Together that is ${many(strokes, 'stroke')}.`, vars: { strokes }, table: table(coats, { good: () => true }) }
        return strokes
      },
      code: {
        python: `
def fewest_strokes(coats):
    n = len(coats)                                               #@ order
    order = sorted(range(n), key=lambda i: -coats[i])            #@ order
    inside = [0] * (n + 2)                                       #@ order
    strokes = pieces = 0                                         #@ order
    for k in range(n):
        i = order[k]                                             #@ join
        pieces += 1 - inside[i] - inside[i + 2]                  #@ join
        inside[i + 1] = 1                                        #@ join
        below = coats[order[k + 1]] if k + 1 < n else 0          #@ add
        strokes += pieces * (coats[i] - below)                   #@ add
    return strokes                                               #@ end
`,
        js: `
function fewestStrokes(coats) {
  const n = coats.length, order = coats.map((_, i) => i);        //@ order
  order.sort((a, b) => coats[b] - coats[a]);                     //@ order
  const inside = new Uint8Array(n + 2);                          //@ order
  let strokes = 0, pieces = 0;                                   //@ order
  for (let k = 0; k < n; k++) {
    const i = order[k];                                          //@ join
    pieces += 1 - inside[i] - inside[i + 2];                     //@ join
    inside[i + 1] = 1;                                           //@ join
    const below = k + 1 < n ? coats[order[k + 1]] : 0;           //@ add
    strokes += pieces * (coats[i] - below);                      //@ add
  }
  return strokes;                                                //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long fewestStrokes(int[] coats) {
    int n = coats.length;                                        //@ order
    Integer[] order = new Integer[n];                            //@ order
    for (int i = 0; i < n; i++) order[i] = i;                    //@ order
    Arrays.sort(order, (a, b) -> coats[b] - coats[a]);           //@ order
    int[] inside = new int[n + 2];                               //@ order
    long strokes = 0, pieces = 0;                                //@ order
    for (int k = 0; k < n; k++) {
      int i = order[k];                                          //@ join
      pieces += 1 - inside[i] - inside[i + 2];                   //@ join
      inside[i + 1] = 1;                                         //@ join
      int below = k + 1 < n ? coats[order[k + 1]] : 0;           //@ add
      strokes += pieces * (coats[i] - below);                    //@ add
    }
    return strokes;                                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

long long fewestStrokes(const vector<int>& coats) {
  int n = coats.size();                                          //@ order
  vector<int> order(n), inside(n + 2);                           //@ order
  iota(order.begin(), order.end(), 0);                           //@ order
  sort(order.begin(), order.end(),                               //@ order
       [&](int a, int b) { return coats[a] > coats[b]; });       //@ order
  long long strokes = 0, pieces = 0;                             //@ order
  for (int k = 0; k < n; k++) {
    int i = order[k];                                            //@ join
    pieces += 1 - inside[i] - inside[i + 2];                     //@ join
    inside[i + 1] = 1;                                           //@ join
    int below = k + 1 < n ? coats[order[k + 1]] : 0;             //@ add
    strokes += pieces * (coats[i] - below);                      //@ add
  }
  return strokes;                                                //@ end
}
`,
      },
    },
    {
      id: 'rises',
      name: 'Add up only the rises',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each wall and two numbers to remember, however many coats the walls need.',
      idea: [
        'Walk along the walls with the strokes that are running. If the next wall needs more coats than the last one, all of them go on, and the difference has to begin here.',
        'If it needs fewer, some of them end at this point. Ending costs nothing, because a stroke was counted where it began.',
        'So every wall adds the coats it needs more than the wall before it, or nothing. In front of the first wall no stroke is running.',
      ],
      right: 'Fewer is impossible: the strokes that run over both walls give the left one no less than the right one, so what the right one needs on top can only come from strokes that begin there. And this number is enough: let all running strokes go on, end as many as are too many, begin the ones that are missing. Then every wall gets exactly its coats.',
      use: 'Always, for the number of strokes. The same walk tells where each of them begins and ends.',
      views: { table: { type: 'grid', label: 'walls and coats, green where a stroke begins' } },
      *steps({ coats }) {
        let running = 0, strokes = 0
        const first = begins(coats)
        yield { at: 'begin', say: 'Nothing is painted in front of the first wall: no stroke is running.', vars: { running, strokes }, table: table(coats, { gone: () => true }) }
        for (let i = 0; i < coats.length; i++) {
          const need = coats[i], more = Math.max(0, need - running), old = running
          strokes += more
          running = need
          yield {
            at: ['look', ...(more ? ['more'] : [])],
            say: `Wall ${i + 1} needs ${need}, and ${old || 'none'} ${old < 2 ? 'is' : 'are'} running. ${more ? `${old ? (old === 1 ? 'It goes on, and' : 'All go on, and') : 'So'} ${more} ${more === 1 ? 'begins' : 'begin'} here.` : need === old ? (need ? 'They just go on, for nothing.' : 'Nothing to do.') : `${old - need} ${old - need === 1 ? 'ends' : 'end'}, which costs nothing.`}`,
            vars: { need, running, strokes }, table: table(coats, { good: (c, low) => c <= i && first(c, low), pair: (c, low) => c === i && !first(c, low), gone: (c) => c > i }),
          }
        }
        yield { at: 'end', say: `The green places are the beginnings. There are ${many(strokes, 'stroke')} in all.`.replace('There are 1 ', 'There is 1 '), vars: { strokes }, table: table(coats, { good: first }) }
        return strokes
      },
      code: {
        python: `
def fewest_strokes(coats):
    running = strokes = 0                #@ begin
    for need in coats:
        if need > running:               #@ look
            strokes += need - running    #@ more
        running = need                   #@ look
    return strokes                       #@ end
`,
        js: `
function fewestStrokes(coats) {
  let running = 0, strokes = 0;                     //@ begin
  for (const need of coats) {
    if (need > running) strokes += need - running;  //@ look more
    running = need;                                 //@ look
  }
  return strokes;                                   //@ end
}
`,
        java: `
class Solution {
  static long fewestStrokes(int[] coats) {
    long running = 0, strokes = 0;                    //@ begin
    for (int need : coats) {
      if (need > running) strokes += need - running;  //@ look more
      running = need;                                 //@ look
    }
    return strokes;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long fewestStrokes(const vector<int>& coats) {
  long long running = 0, strokes = 0;               //@ begin
  for (int need : coats) {
    if (need > running) strokes += need - running;  //@ look more
    running = need;                                 //@ look
  }
  return strokes;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the wall that needs most',
      js: `
function fewestStrokes(coats) {
  let most = 0;
  for (const need of coats) most = Math.max(most, need);
  return most;
}
`,
    },
    {
      name: 'Adds up the falls too',
      js: `
function fewestStrokes(coats) {
  let running = 0, strokes = 0;
  for (const need of coats) {
    strokes += Math.abs(need - running);
    running = need;
  }
  return strokes;
}
`,
    },
    {
      name: 'Forgets the first wall',
      js: `
function fewestStrokes(coats) {
  let strokes = 0;
  for (let i = 1; i < coats.length; i++) {
    if (coats[i] > coats[i - 1]) strokes += coats[i] - coats[i - 1];
  }
  return strokes;
}
`,
    },
    {
      name: 'Pays for every high wall in full',
      js: `
function fewestStrokes(coats) {
  let strokes = 0;
  for (let i = 0; i < coats.length; i++) {
    const before = i ? coats[i - 1] : 0, after = i + 1 < coats.length ? coats[i + 1] : 0;
    if (coats[i] > before && coats[i] >= after) strokes += coats[i];
  }
  return strokes;
}
`,
    },
    {
      name: 'Misses a top of equal walls',
      js: `
function fewestStrokes(coats) {
  const row = [0, ...coats, 0];
  let strokes = 0;
  for (let i = 1; i <= coats.length; i++) {
    if (row[i] > row[i - 1] && row[i] > row[i + 1]) strokes += row[i];
    if (row[i] < row[i - 1] && row[i] <= row[i + 1]) strokes -= row[i];
  }
  return Math.max(0, strokes);
}
`,
    },
    {
      name: 'Counts each group of equal walls once',
      js: `
function fewestStrokes(coats) {
  let strokes = 0;
  for (let i = 0; i < coats.length; i++) {
    if (i === 0 || coats[i] !== coats[i - 1]) strokes++;
  }
  return strokes;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function fewestStrokes(coats) {
  let running = 0, strokes = 0;
  for (const need of coats) {
    if (need > running) strokes = (strokes + need - running) | 0;
    running = need;
  }
  return strokes;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the largest number', text: 'The wall that needs most sets a lower bound, no more. A second high wall behind a low one can only share the strokes that the low wall lets through.', wrong: 'Takes the wall that needs most', shows: { coats: [5, 1, 4] } },
    { title: 'Counting the falls as well', text: 'With 9, 7 and 4 coats the differences are −2 and −3. There the strokes end. Each of them was counted at the first wall, and counting its end too makes 14 out of 9.', wrong: 'Adds up the falls too', shows: { coats: [9, 7, 4] } },
    { title: 'Leaving out the first wall', text: 'A loop over pairs of neighbours never sees the strokes that begin at the very first wall. Put a wall with 0 coats in front of it, or start the running number at 0.', wrong: 'Forgets the first wall', shows: { coats: [1, 3, 4, 8] } },
    { title: 'Adding the tops and taking off the dips', text: 'This is right as long as no two neighbours are equal. On a top of two equal walls a strict comparison finds no highest one, and its strokes are lost. Adding up the rises has no such case.', wrong: 'Misses a top of equal walls', shows: { coats: [2, 6, 6, 3] } },
    { title: 'Counting in 32 bits', text: 'Every wall fits into 32 bits, the sum of the rises does not. Three walls that need 1,000,000,000 coats each, with unpainted ones between them, are too much already.' },
  ],
  questions: [
    { q: 'How do I get the strokes themselves and not only their number?', a: 'Keep the walls at which running strokes began on a stack. Where the next wall needs more, put its place on the stack once for each new stroke. Where it needs fewer, take places off: each one is a stroke from there to the wall before. What is left at the end runs to the last wall.' },
    { q: 'What does this have to do with a difference array?', a: 'Write down for each wall how much it needs more than the one before, with one closing wall of 0 coats at the end. A stroke then is a +1 where it begins and a −1 right behind its end. So all positive entries together are the number of strokes.' },
    { q: 'Is the answer the same from right to left?', a: 'Yes. The row begins and ends at 0, so going along it you climb as much as you fall. The rises from the left are the falls from the right.' },
    { q: 'What if a wall may get more coats than it needs?', a: 'Then you could run every stroke over the whole row, and the largest number would be the answer. Only the word “exactly” makes the low walls count.' },
  ],
  related: ['add-to-many-ranges', 'turn-the-wheels-of-a-lock-in-stretches', 'largest-rectangle-under-a-skyline', 'fewest-flips-of-k-neighbours'],
}
