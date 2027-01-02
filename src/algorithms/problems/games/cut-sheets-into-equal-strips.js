const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const by = (w, h) => `${w}×${h}`
// The odd prime factors of x, the same one several times if it is in there several times
function oddPrimes(x) {
  const out = []
  while (x % 2 === 0) x /= 2
  for (let p = 3; p * p <= x; p += 2) while (x % p === 0) { out.push(p); x /= p }
  return x > 1 ? [...out, x] : out
}
const missing = (set) => { let g = 0; while (set.has(g)) g++; return g }
// A sheet drawn in squares, `w` across and `h` down. `across` strips side by side or `down` strips one below the other get turns of colours
function draw(wide, high, { across = 1, down = 1, tones = ['now', 'pair'] } = {}) {
  const w = Math.min(wide, 10), h = Math.min(high, 10)
  const tone = {}
  if (across > 1 || down > 1) for (const r of upTo(h)) for (const c of upTo(w)) { const i = across > 1 ? Math.floor((c * across) / w) : Math.floor((r * down) / h), t = tones[i % tones.length]; (tone[t] ??= []).push([r, c]) }
  return { rows: upTo(h).map(() => upTo(w).map(() => '')), tone }
}
const PAPER = { type: 'grid', look: 'map', label: 'the sheet in front' }
// Which cut turns a sheet into strips that are worth `want` together: how many strips across or down
function cutTo(w, h, want) {
  const a = oddPrimes(w), b = oddPrimes(h), even = w % 2 === 0 || h % 2 === 0 ? 1 : 0
  if (want === 0 && even) return w % 2 === 0 ? { across: 2 } : { down: 2 }
  for (const x of a.keys()) if ((x ^ b.length) + even === want) return { across: a.slice(x).reduce((s, p) => s * p, 1) }
  for (const y of b.keys()) if ((a.length ^ y) + even === want) return { down: b.slice(y).reduce((s, p) => s * p, 1) }
  return undefined
}
const sayCut = (w, h, cut) => (cut.across ? `${cut.across} strips of ${by(w / cut.across, h)}` : `${cut.down} strips of ${by(w, h / cut.down)}`)

export default {
  rank: 23061,
  title: 'Cut sheets into equal strips',
  also: ['paper cutting game', 'divide a rectangle into equal parts', 'grundy numbers of rectangles', 'prime factor nim'],
  level: 'hard',
  sections: ['numbers', 'number-theory'],
  parts: { games: 'first-moves' },
  tags: ['game theory', 'primes', 'maths'],
  topics: [],
  about: 'Two apprentices cut paper into equal strips until no cut is possible. On how many sheets can the first one make a first cut that wins?',

  task: [
    'Some sheets of paper lie next to the cutter of a print shop. Sheet `[w, h]` in `sheets` is w millimetres wide and h millimetres high. Two apprentices cut in turn. Each time one of them takes **any one piece** from the table and cuts it along one direction into two or more **equal strips**. Width and height of the strips have to be whole numbers again. All strips go back to the table.',
    'So a piece of 6×3 can become 2 pieces of 3×3, 3 of 2×3, 6 of 1×3, or 3 of 6×1. A piece of 1×1 cannot be cut. Whoever finds nothing to cut loses, and both play as well as they can.',
    'The first apprentice begins. Return on how many of the sheets he can make his first cut so that he wins for certain. If he loses whatever he does, that is 0.',
  ],
  call: {
    name: 'sheetsToBegin',
    takes: { sheets: { type: 'int[][]', label: 'Sheets (width, height)', min: 1, max: 1000000000, least: 1, upTo: 100, most: 4 } },
    gives: 'int',
    valid: ({ sheets }) => (sheets.some((s) => s.length !== 2) ? 'Each sheet has a width and a height.' : undefined),
  },
  examples: [
    { in: { sheets: [[6, 3], [5, 5]] }, out: 2, why: 'He can cut the first sheet into 2 pieces of 3×3. Whatever happens to one of them he repeats on the other, and on 5×5 he has the last word too. Or he cuts 5×5 into 5 strips. They cancel in pairs, and the one that remains balances the first sheet.' },
    { in: { sheets: [[1, 7], [8, 1]] }, out: 0, why: 'If he cuts 1×7, the other one makes 8 strips of 8×1, and nothing is left to cut. If he cuts 8×1, he gets an even number of strips, which cancel, and the other one cuts 1×7.' },
    { in: { sheets: [[9, 5], [2, 7], [1, 1]] }, out: 1, why: 'Only the first sheet will do. He cuts it into 5 strips of 9×1. Four of them cancel, and the last one is worth as much as 2×7.' },
  ],
  limits: [
    { is: '1 to 100 sheets', so: 'But one cut can make a billion strips. Nobody can keep a list of all pieces on the table.' },
    { is: 'Sides from 1 to 1,000,000,000', so: 'Going up to the root of a side takes some 32,000 steps, and that is fine for 200 sides. Trying every number of strips up to the side is not.' },
  ],
  hints: [
    'Two equal pieces lie on the table. Why may you put both aside without changing who wins? What does that mean for a cut into 4 strips, and for a cut into 5?',
    'Give each piece a number: 0 if it cannot be cut, otherwise the smallest number that no cut of it leads to. A set of strips counts as all its numbers joined with XOR. Work out some numbers for pieces of height 1.',
    'Only odd prime factors can be taken away with something left over. Width and height are like two piles of them. Then look at what a factor 2 adds to that. And which cuts lead to the number you need?',
  ],
  asks: {
    views: { paper: PAPER },
    *steps({ sheets }) {
      const [[w, h], [v, k]] = sheets
      yield { say: `Two sheets lie there, ${by(w, h)} and ${by(v, k)}. This is the first one.`, paper: draw(w, h) }
      yield { say: 'It can be cut into 3 equal strips of 2×3. Then these three pieces lie on the table instead of the sheet, and each can be cut further.', paper: draw(w, h, { across: 3 }) }
      yield { say: 'Or the other way, into 3 strips of 6×1.', paper: draw(w, h, { down: 3 }) }
      yield { say: 'Four strips side by side are not allowed: they would be one and a half millimetres wide.', paper: { ...draw(w, h), tone: { bad: upTo(h).flatMap((r) => [[r, 1], [r, 4]]) } } }
      yield { say: 'The second sheet has a side of 5, so it can only be cut into 5 strips, one way or the other.', paper: draw(v, k, { across: 5 }) }
      yield { say: 'The first cut may be made on either sheet, and he wins. Return 2.', paper: { ...draw(w, h), tone: { good: upTo(h).flatMap((r) => upTo(w).map((c) => [r, c])) } } }
    },
  },
  hidden: [
    { name: 'Nothing to cut', in: { sheets: [[1, 1]] }, breaks: 'Counting a sheet although it cannot be cut. The first apprentice loses at once.', catches: ['Counts all sheets when he can win'] },
    { name: 'One sheet with equal sides', in: { sheets: [[7, 7]] }, breaks: 'Adding the primes of both sides. They are two piles of one each, so the other one answers with the same cut in the other direction.', catches: ['Adds the primes of both sides'] },
    { name: 'Many factors of 2', in: { sheets: [[64, 1], [2, 1]] }, breaks: 'Counting each factor 2. Any even number of strips cancels, so 64 is worth no more than 2, and these two sheets balance.', catches: ['Counts every factor 2'] },
    { name: 'Both sides even', in: { sheets: [[4, 6], [1, 10]] }, breaks: 'Adding 1 for each even side. Two even sides give no more than one, because both only offer the cut that leaves nothing.', catches: ['Counts an even side twice'] },
    { name: 'The same prime three times', in: { sheets: [[27, 1], [1, 5]] }, breaks: 'Counting different primes only. 27 can be cut into 3, 9 or 27 strips, so it is worth 3 and not 1.', catches: ['Counts each prime only once'] },
    { name: 'A sheet that is worth nothing', in: { sheets: [[3, 3], [11, 1]] }, breaks: 'Beginning only where a worth gets smaller. 3×3 is worth 0, but cut into 3 strips it is worth 1 and balances the other sheet.', catches: ['Only looks for a smaller worth'] },
    { name: 'A sheet that fits nowhere', in: { sheets: [[9, 1], [1, 15], [3, 25], [1, 1]] }, breaks: 'Calling every sheet good once the first one can win. Here only one cut on one sheet leads to a balance.', catches: ['Counts all sheets when he can win'] },
    { name: 'Most sheets, sides by chance', size: 100, make: 'random', breaks: 'Trying every number of strips up to the side. One side alone can mean a billion of them.', catches: ['try-every-cut'] },
    { name: 'Most sheets, largest primes', size: 100, make: 'worst', breaks: 'Stopping only at the side itself when looking for factors. These sides are primes, so the search has to end at the root.', catches: ['try-every-cut', 'Forgets the last prime'] },
    { name: 'As many factors as possible', size: 100, make: (r, n) => ({ sheets: upTo(Math.min(100, n)).map((i) => [[3 ** r.int(9, 18), 3 ** r.int(0, 18)], [2 * 3 ** r.int(0, 18), 5 ** r.int(0, 12)], [5 ** r.int(6, 12), 3 ** r.int(6, 18)]][i % 3]) }), breaks: 'Following each cut with all that comes after it. A side of 387,420,489 is 3 eighteen times.', catches: ['try-every-cut', 'Adds the primes of both sides', 'Counts each prime only once'] },
    { name: 'A large prime', size: 999999937, make: (r, n) => ({ sheets: [[n, n], [2, 1]] }), want: () => 2, breaks: 'Forgetting what is left of a side after the search for factors. Here it is the whole side, a prime, and the only cut that it allows wins.', catches: ['Forgets the last prime', 'try-every-cut'] },
    { name: 'A large prime times itself', size: 999002449, make: (r, n) => ({ sheets: [[n, 1], [9, 1], [1, n], [n, 1]] }), want: () => 0, breaks: 'Ending the search for factors too early, at a round number such as 31,000. This side is 31,607 times 31,607, two primes, just like 9 is 3 times 3.', catches: ['try-every-cut'] },
    { name: 'The largest sheet of all', size: 1000000000, make: (r, n) => ({ sheets: [[n, n], [2, 1]] }), want: () => 0, breaks: 'Calling a huge sheet a win. Both sides have nine primes 5, which cancel, and the many factors 2 add no more than 1.', catches: ['Counts an even side twice', 'try-every-cut'] },
  ],
  random: (r, n) => ({ sheets: n ? r.list(Math.min(100, n), () => [r.int(1, 1000000000), r.chance(0.2) ? 1 : r.int(1, 1000000000)]) : r.list(r.int(1, 4), () => [r.int(1, r.pick([9, 30])), r.int(1, r.pick([3, 16]))]) }),
  worst: (n) => ({ sheets: upTo(Math.min(100, n)).map((i) => [999999937, i ? 999999929 : 1]) }),

  approaches: [
    {
      id: 'try-every-cut',
      name: 'Work out a number for each size of a piece',
      time: 'O(z · V)', space: 'O(z)', growth: false,
      cost: 'V is the longest side, z the number of different sizes that come up. For each of them all numbers of strips up to the side are tried. With a side of a billion that is too much even once.',
      idea: [
        'A game that falls into independent parts can be told by **one number for each part**: the smallest number, from 0 up, that no cut of this piece leads to. Call it the worth of the piece. 1×1 has the worth 0.',
        'The worths of several pieces are joined with XOR. Equal ones cancel, so an even number of equal strips counts as 0, and an odd number as much as a single strip.',
        'So find the worth of a piece from the worths of its strips, and keep each one that is known. The player in turn loses exactly if the XOR of all pieces is 0. At the end look on each sheet for a cut that makes the whole table 0.',
      ],
      right: 'If the XOR is 0, each cut changes the worth of one piece, as no cut leads to the worth the piece has now. So it is not 0 afterwards. If it is not 0, some piece has a worth that gets smaller by the needed XOR, and all smaller worths can be reached. So whoever leaves 0 once can leave it each time, and at the end there is nothing to cut and the XOR is 0.',
      use: 'For small sizes, and to see which rule the numbers follow before you try to prove it.',
      views: { paper: PAPER, worth: { type: 'map', label: 'size → worth' } },
      *steps({ sheets }) {
        const known = new Map(), fresh = []
        const cuts = (w, h) => { const out = new Set(); for (let d = 2; d <= w; d++) if (w % d === 0) out.add(d % 2 ? worth(w / d, h) : 0); for (let d = 2; d <= h; d++) if (h % d === 0) out.add(d % 2 ? worth(w, h / d) : 0); return out }
        const worth = (w, h) => { const key = by(w, h); if (!known.has(key)) { const there = cuts(w, h); known.set(key, missing(there)); fresh.push([w, h, [...there].sort((a, b) => a - b)]) } return known.get(key) }
        const shown = new Map(), show = (tone = {}) => { const pairs = new Map([...shown].slice(-9)); return { pairs, tone: Object.fromEntries(Object.entries(tone).map(([k, keys]) => [k, keys.filter((x) => pairs.has(x))])) } }
        let total = 0
        for (const [w, h] of sheets) {
          total ^= worth(w, h)
          const many = fresh.splice(0)
          for (const [i, [x, y, there]] of many.entries()) {
            shown.set(by(x, y), known.get(by(x, y)))
            if (i < 4 || i >= many.length - 2) yield { at: ['cuts', 'worth'], say: there.length ? `${by(x, y)}: its cuts lead to ${there.length > 1 ? `the worths ${sayAll(there)}` : `the worth ${there[0]}`}. The smallest number that is missing is ${known.get(by(x, y))}.` : `${by(x, y)} cannot be cut, so its worth is 0.`, vars: {}, paper: draw(x, y), worth: show({ now: [by(x, y)] }) }
          }
        }
        yield { at: 'total', say: `All sheets together: ${sheets.map(([w, h]) => worth(w, h)).join(' XOR ')} is ${total}. ${total ? 'That is not 0, so the first one can win.' : 'So the first one loses.'}`, vars: { total }, paper: draw(...sheets[0]), worth: show({ pair: sheets.map(([w, h]) => by(w, h)) }) }
        let count = 0
        for (const [i, [w, h]] of sheets.entries()) {
          const want = total ^ worth(w, h), good = cuts(w, h).has(want)
          if (good) count++
          if (total && i < 5) yield { at: 'begin', say: good ? `On ${by(w, h)} he needs a cut that leads to ${want}: ${sayCut(w, h, cutTo(w, h, want))}. This sheet counts.` : `On ${by(w, h)} he would need a cut that leads to ${want}, and there is none.`, vars: { total }, paper: draw(w, h, good ? cutTo(w, h, want) : {}), worth: show({ [good ? 'good' : 'bad']: [by(w, h)] }) }
        }
        yield { at: 'begin', say: `He can begin on ${count} of the sheets. Return ${count}.`, vars: { total }, paper: draw(...sheets.at(-1)), worth: show() }
        return count
      },
      code: {
        python: `
def sheets_to_begin(sheets):
    known = {}

    def cuts(w, h):      # the worths that one cut can lead to
        out = set()
        for d in range(2, w + 1):
            if w % d == 0:
                out.add(0 if d % 2 == 0 else worth(w // d, h))   #@ cuts
        for d in range(2, h + 1):
            if h % d == 0:
                out.add(0 if d % 2 == 0 else worth(w, h // d))   #@ cuts
        return out

    def worth(w, h):
        if (w, h) not in known:
            there, smallest = cuts(w, h), 0
            while smallest in there:
                smallest += 1
            known[w, h] = smallest                   #@ worth
        return known[w, h]

    total = 0
    for w, h in sheets:
        total ^= worth(w, h)                         #@ total
    return sum((total ^ worth(w, h)) in cuts(w, h) for w, h in sheets)   #@ begin
`,
        js: `
function sheetsToBegin(sheets) {
  const known = new Map();
  function cuts(w, h) {   // the worths that one cut can lead to
    const out = new Set();
    for (let d = 2; d <= w; d++) {
      if (w % d === 0) out.add(d % 2 === 0 ? 0 : worth(w / d, h));   //@ cuts
    }
    for (let d = 2; d <= h; d++) {
      if (h % d === 0) out.add(d % 2 === 0 ? 0 : worth(w, h / d));   //@ cuts
    }
    return out;
  }
  function worth(w, h) {
    const key = w + ' ' + h;
    if (!known.has(key)) {
      const there = cuts(w, h);
      let smallest = 0;
      while (there.has(smallest)) smallest++;
      known.set(key, smallest);                      //@ worth
    }
    return known.get(key);
  }
  let total = 0;
  for (const [w, h] of sheets) total ^= worth(w, h);   //@ total
  let count = 0;
  for (const [w, h] of sheets) {
    if (cuts(w, h).has(total ^ worth(w, h))) count++;   //@ begin
  }
  return count;
}
`,
        java: `
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

class Solution {
  static Map<Long, Integer> known = new HashMap<>();

  static Set<Integer> cuts(int w, int h) {   // the worths that one cut can lead to
    Set<Integer> out = new HashSet<>();
    for (int d = 2; d <= w; d++) {
      if (w % d == 0) out.add(d % 2 == 0 ? 0 : worth(w / d, h));   //@ cuts
    }
    for (int d = 2; d <= h; d++) {
      if (h % d == 0) out.add(d % 2 == 0 ? 0 : worth(w, h / d));   //@ cuts
    }
    return out;
  }

  static int worth(int w, int h) {
    long key = (long) w << 32 | h;
    if (!known.containsKey(key)) {
      Set<Integer> there = cuts(w, h);
      int smallest = 0;
      while (there.contains(smallest)) smallest++;
      known.put(key, smallest);                      //@ worth
    }
    return known.get(key);
  }

  static int sheetsToBegin(int[][] sheets) {
    int total = 0, count = 0;
    for (int[] s : sheets) total ^= worth(s[0], s[1]);   //@ total
    for (int[] s : sheets) {
      if (cuts(s[0], s[1]).contains(total ^ worth(s[0], s[1]))) count++;   //@ begin
    }
    return count;
  }
}
`,
        cpp: `
#include <map>
#include <set>
#include <vector>
using namespace std;

struct Table {
  map<pair<int, int>, int> known;

  set<int> cuts(int w, int h) {   // the worths that one cut can lead to
    set<int> out;
    for (int d = 2; d <= w; d++) {
      if (w % d == 0) out.insert(d % 2 == 0 ? 0 : worth(w / d, h));   //@ cuts
    }
    for (int d = 2; d <= h; d++) {
      if (h % d == 0) out.insert(d % 2 == 0 ? 0 : worth(w, h / d));   //@ cuts
    }
    return out;
  }

  int worth(int w, int h) {
    if (!known.count({w, h})) {
      const set<int> there = cuts(w, h);
      int smallest = 0;
      while (there.count(smallest)) smallest++;
      known[{w, h}] = smallest;                      //@ worth
    }
    return known[{w, h}];
  }
};

int sheetsToBegin(const vector<vector<int>>& sheets) {
  Table table;
  int total = 0, count = 0;
  for (const auto& s : sheets) total ^= table.worth(s[0], s[1]);   //@ total
  for (const auto& s : sheets) {
    if (table.cuts(s[0], s[1]).count(total ^ table.worth(s[0], s[1]))) count++;   //@ begin
  }
  return count;
}
`,
      },
    },
    {
      id: 'table-of-counts',
      name: 'Count odd primes and fill a small table',
      time: 'O(s · √V)', space: 'O(1)', growth: false,
      cost: 's is the number of sheets, V the longest side. Splitting a side into primes takes at most 16,000 divisions. The table has 19 by 19 fields for each of two cases, because 3 fits into a billion at most 18 times.',
      idea: [
        'The size of a piece says too much. What can be cut depends only on the **prime factors** of the two sides, and not on which primes they are. Cutting into d strips takes the primes of d away from one side.',
        'An even number of strips counts as 0. So it only matters **whether** a side is even, not how often 2 goes into it. And cutting into an odd number of strips leaves every 2 where it is.',
        'So each piece is told by three numbers: how many odd primes the width has, how many the height has, and whether one of them is even. Work out the worths for all these cases in a small table, always as the smallest number that no cut leads to.',
      ],
      right: 'Two pieces with the same three numbers offer the same cuts, if you look at those three numbers only. For any number of odd primes from one side up to all of them there is a cut that takes just so many. If a side is even, there is also a cut that leaves 0. So by induction both have the same worth, and the table holds it.',
      use: 'When you have seen that only counts matter but have no formula yet. It works the same way for three sides instead of two.',
      views: { table: { type: 'grid', look: 'table', label: 'worth by odd primes of both sides' }, sheets: { type: 'map', label: 'sheet → odd primes, even or odd' } },
      *steps({ sheets }) {
        const counts = sheets.map(([w, h]) => [oddPrimes(w).length, oddPrimes(h).length, w % 2 === 0 || h % 2 === 0 ? 1 : 0])
        const A = Math.max(...counts.map((c) => c[0])), B = Math.max(...counts.map((c) => c[1]))
        const worth = [0, 1].map(() => upTo(A + 1).map(() => Array(B + 1).fill('')))
        const reach = (a, b, even) => new Set([...(even ? [0] : []), ...upTo(a).map((x) => worth[even][x][b]), ...upTo(b).map((y) => worth[even][a][y])])
        const show = (even, tone = {}) => ({ rows: worth[even].map((r) => [...r]), top: upTo(B + 1).map((b) => `${b}`), left: upTo(A + 1).map((a) => `${even ? 'even' : 'odd'} ${a}`), tone })
        const list = new Map(), cards = (tone = {}) => ({ pairs: new Map(list), tone })
        for (const [i, [w, h]] of sheets.entries()) {
          const [a, b, even] = counts[i]
          list.set(`${i + 1}: ${by(w, h)}`, `${a}, ${b}, ${even ? 'even' : 'odd'}`)
          if (i < 4) yield { at: 'primes', say: `${by(w, h)}: the width has ${a} odd ${a === 1 ? 'prime' : 'primes'}, the height ${b}. ${even ? 'One side is even, so a cut can leave 0.' : 'Both sides are odd.'}`, vars: {}, table: show(even), sheets: cards({ now: [`${i + 1}: ${by(w, h)}`] }) }
        }
        for (const even of [0, 1]) for (let a = 0; a <= A; a++) {
          for (let b = 0; b <= B; b++) worth[even][a][b] = missing(reach(a, b, even))
          const last = [...reach(a, B, even)].sort((x, y) => x - y)
          yield { at: 'fill', say: `${even ? 'A side is even' : 'Both sides odd'}, ${a} odd ${a === 1 ? 'prime' : 'primes'} in the width: ${last.length ? `the last field can reach ${sayAll(last)}, so it gets ${worth[even][a][B]}` : 'nothing to cut in the last field, so 0'}.`, vars: {}, table: show(even, { now: upTo(B + 1).map((b) => [a, b]), pair: upTo(a).map((x) => [x, B]) }), sheets: cards() }
        }
        const total = counts.reduce((t, [a, b, even]) => t ^ worth[even][a][b], 0)
        let count = 0
        yield { at: 'total', say: `The worths are ${sayAll(counts.map(([a, b, even]) => worth[even][a][b]))}. With XOR that makes ${total}.`, vars: { total }, table: show(1), sheets: cards({ pair: [...list.keys()] }) }
        for (const [i, [a, b, even]] of counts.entries()) {
          const want = total ^ worth[even][a][b], good = reach(a, b, even).has(want)
          if (good) count++
          if (total && i < 4) yield { at: 'begin', say: `Sheet ${i + 1} has to lead to ${want}. ${good ? (want === 0 && even ? 'With an even number of strips it does.' : 'A field to the left or above has this worth.') : 'No cut does that.'}`, vars: { total }, table: show(even, { now: [[a, b]], ...(good && !(want === 0 && even) ? { good: [...upTo(a).map((x) => [x, b]), ...upTo(b).map((y) => [a, y])].filter(([x, y]) => worth[even][x][y] === want) } : {}) }), sheets: cards({ [good ? 'good' : 'bad']: [[...list.keys()][i]] }) }
        }
        yield { at: 'begin', say: `${count} of the sheets ${count === 1 ? 'is' : 'are'} good for the first cut. Return ${count}.`, vars: { total }, table: show(1), sheets: cards() }
        return count
      },
      code: {
        python: `
MOST = 19


def odd_primes(x):
    while x % 2 == 0:
        x //= 2
    count, p = 0, 3
    while p * p <= x:
        while x % p == 0:
            count, x = count + 1, x // p
        p += 2
    return count + (x > 1)


def sheets_to_begin(sheets):
    worth = [[[0] * MOST for _ in range(MOST)] for _ in range(2)]

    def cuts(a, b, even):
        out = {worth[even][x][b] for x in range(a)} | {worth[even][a][y] for y in range(b)}
        return out | {0} if even else out

    for even in range(2):
        for a in range(MOST):
            for b in range(MOST):
                there = cuts(a, b, even)
                while worth[even][a][b] in there:
                    worth[even][a][b] += 1           #@ fill
    counts = []
    for w, h in sheets:
        even = int(w % 2 == 0 or h % 2 == 0)
        counts.append((odd_primes(w), odd_primes(h), even))   #@ primes
    total = 0
    for a, b, even in counts:
        total ^= worth[even][a][b]                   #@ total
    return sum((total ^ worth[even][a][b]) in cuts(a, b, even) for a, b, even in counts)   #@ begin
`,
        js: `
const MOST = 19;

function oddPrimes(x) {
  while (x % 2 === 0) x /= 2;
  let count = 0;
  for (let p = 3; p * p <= x; p += 2) {
    while (x % p === 0) { x /= p; count++; }
  }
  return x > 1 ? count + 1 : count;
}

function sheetsToBegin(sheets) {
  const grid = () => Array.from({ length: MOST }, () => new Array(MOST).fill(0));
  const worth = [grid(), grid()];
  function cuts(a, b, even) {
    const out = new Set(even ? [0] : []);
    for (let x = 0; x < a; x++) out.add(worth[even][x][b]);
    for (let y = 0; y < b; y++) out.add(worth[even][a][y]);
    return out;
  }
  for (let even = 0; even < 2; even++) {
    for (let a = 0; a < MOST; a++) {
      for (let b = 0; b < MOST; b++) {
        const there = cuts(a, b, even);
        while (there.has(worth[even][a][b])) worth[even][a][b]++;   //@ fill
      }
    }
  }
  const counts = [];
  for (const [w, h] of sheets) {
    const even = w % 2 === 0 || h % 2 === 0 ? 1 : 0;
    counts.push([oddPrimes(w), oddPrimes(h), even]);   //@ primes
  }
  let total = 0, good = 0;
  for (const [a, b, even] of counts) total ^= worth[even][a][b];   //@ total
  for (const [a, b, even] of counts) {
    if (cuts(a, b, even).has(total ^ worth[even][a][b])) good++;   //@ begin
  }
  return good;
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

class Solution {
  static final int MOST = 19;
  static int[][][] worth = new int[2][MOST][MOST];

  static int oddPrimes(int x) {
    while (x % 2 == 0) x /= 2;
    int count = 0;
    for (int p = 3; p * p <= x; p += 2) {
      while (x % p == 0) { x /= p; count++; }
    }
    return x > 1 ? count + 1 : count;
  }

  static Set<Integer> cuts(int a, int b, int even) {
    Set<Integer> out = new HashSet<>();
    if (even == 1) out.add(0);
    for (int x = 0; x < a; x++) out.add(worth[even][x][b]);
    for (int y = 0; y < b; y++) out.add(worth[even][a][y]);
    return out;
  }

  static int sheetsToBegin(int[][] sheets) {
    worth = new int[2][MOST][MOST];
    for (int even = 0; even < 2; even++) {
      for (int a = 0; a < MOST; a++) {
        for (int b = 0; b < MOST; b++) {
          Set<Integer> there = cuts(a, b, even);
          while (there.contains(worth[even][a][b])) worth[even][a][b]++;   //@ fill
        }
      }
    }
    List<int[]> counts = new ArrayList<>();
    for (int[] s : sheets) {
      int even = s[0] % 2 == 0 || s[1] % 2 == 0 ? 1 : 0;
      counts.add(new int[] {oddPrimes(s[0]), oddPrimes(s[1]), even});   //@ primes
    }
    int total = 0, good = 0;
    for (int[] c : counts) total ^= worth[c[2]][c[0]][c[1]];   //@ total
    for (int[] c : counts) {
      if (cuts(c[0], c[1], c[2]).contains(total ^ worth[c[2]][c[0]][c[1]])) good++;   //@ begin
    }
    return good;
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

const int MOST = 19;
int worth[2][MOST][MOST];

int oddPrimes(int x) {
  while (x % 2 == 0) x /= 2;
  int count = 0;
  for (int p = 3; p * p <= x; p += 2) {
    while (x % p == 0) { x /= p; count++; }
  }
  return x > 1 ? count + 1 : count;
}

set<int> cuts(int a, int b, int even) {
  set<int> out;
  if (even) out.insert(0);
  for (int x = 0; x < a; x++) out.insert(worth[even][x][b]);
  for (int y = 0; y < b; y++) out.insert(worth[even][a][y]);
  return out;
}

int sheetsToBegin(const vector<vector<int>>& sheets) {
  for (int even = 0; even < 2; even++) {
    for (int a = 0; a < MOST; a++) {
      for (int b = 0; b < MOST; b++) {
        const set<int> there = cuts(a, b, even);
        worth[even][a][b] = 0;
        while (there.count(worth[even][a][b])) worth[even][a][b]++;   //@ fill
      }
    }
  }
  vector<vector<int>> counts;
  for (const auto& s : sheets) {
    const int even = s[0] % 2 == 0 || s[1] % 2 == 0;
    counts.push_back({oddPrimes(s[0]), oddPrimes(s[1]), even});   //@ primes
  }
  int total = 0, good = 0;
  for (const auto& c : counts) total ^= worth[c[2]][c[0]][c[1]];   //@ total
  for (const auto& c : counts) {
    if (cuts(c[0], c[1], c[2]).count(total ^ worth[c[2]][c[0]][c[1]])) good++;   //@ begin
  }
  return good;
}
`,
      },
    },
    {
      id: 'two-piles-of-primes',
      name: 'Two piles of primes, and one more if a side is even',
      time: 'O(s · √V)', space: 'O(s)', growth: false,
      cost: 's is the number of sheets, V the longest side. What takes time is only the splitting into primes: for 200 sides at most 3.2 million divisions. After that each sheet needs two comparisons.',
      idea: [
        'Equal strips cancel in pairs. If a sheet with two **odd** sides is cut, one strip remains, and one side has lost some of its primes. That is the game with **two piles**: take any number from one of them. So the worth is a XOR b, where a and b count the odd primes of the sides.',
        'An **even** side adds one more cut, the one into an even number of strips. It leaves 0. All other worths move up by one to make room for it: the worth is (a XOR b) + 1. A second even side offers nothing new.',
        'Join all worths with XOR. On each sheet he needs a cut that leads to the worth of all others together. Take 1 off that for an even sheet, join it with the other pile, and see whether the result is smaller than the pile.',
      ],
      right: [
        'For two odd sides it is the known rule for piles: from a XOR b every smaller number can be reached, and the number itself cannot. With an even side the reachable worths are 0 and, by induction, each of the former ones plus 1. So the smallest missing number is the former one plus 1.',
        'The check finds every good first cut. A cut on the width leaves x < a odd primes, and ((x XOR b) plus the 1 for even) has to be the wanted worth. There is only one such x, and it is worked out. The height is the same, and the cut that leaves 0 is asked for by itself. It may even be a cut that makes a worth larger.',
      ],
      use: 'For this game in any size. And as a pattern: when strange numbers of a game are hard to guess, sort the moves into those that cancel and those that do not.',
      views: { paper: PAPER, table: { type: 'grid', look: 'table', label: 'the sheets' } },
      *steps({ sheets }) {
        const rows = [], top = ['odd primes', 'even', 'worth'], left = []
        const show = (tone = {}) => ({ rows: rows.length ? rows.map((r) => [...r]) : [['', '', '']], top, left: left.length ? [...left] : [''], tone })
        const facts = sheets.map(([w, h]) => ({ a: oddPrimes(w), b: oddPrimes(h), even: w % 2 === 0 || h % 2 === 0 ? 1 : 0 }))
        const at = facts.findIndex((f) => f.a.length + f.b.length)
        if (at >= 0) {
          const [w, h] = sheets[at], { a, b } = facts[at], wide = a.length > 0, d = wide ? a[0] : b[0]
          yield { at: [], say: `Cut ${by(w, h)} into ${d} strips. Whatever one player does to one strip, the other can copy on its twin. So strips cancel in pairs, and a single one counts.`, vars: {}, paper: draw(w, h, { [wide ? 'across' : 'down']: d, tones: [...Array(d - 1).fill('gone'), 'good'] }), table: show() }
        }
        let total = 0
        for (const [i, [w, h]] of sheets.entries()) {
          const { a, b, even } = facts[i], worth = (a.length ^ b.length) + even
          total ^= worth
          rows.push([`${a.length} and ${b.length}`, even ? 'yes' : 'no', worth]); left.push(by(w, h))
          if (i < 5) yield { at: 'worth', say: `${by(w, h)} has ${a.length} odd ${a.length === 1 ? 'prime' : 'primes'} in the width and ${b.length} in the height. As two piles: ${a.length} XOR ${b.length} is ${a.length ^ b.length}. ${even ? `A side is even, so 1 more: ${worth}.` : 'No side is even.'}`, vars: {}, paper: draw(w, h), table: show({ now: upTo(3).map((c) => [i, c]) }) }
        }
        yield { at: 'total', say: `All worths joined: ${rows.map((r) => r[2]).join(' XOR ')} is ${total}. ${total ? 'Not 0, so the first one can win.' : 'So the first one loses. Return 0.'}`, vars: { total }, paper: draw(...sheets.at(-1)), table: show({ pair: rows.map((_, i) => [i, 2]) }) }
        let count = 0
        for (const [i, [w, h]] of sheets.entries()) {
          const want = total ^ rows[i][2], cut = cutTo(w, h, want)
          if (cut) count++
          if (total && i < 5) yield { at: cut ? ['want', 'count'] : 'want', say: cut ? `The others make ${want}, so this sheet has to become ${want}: ${sayCut(w, h, cut)}. ${Object.values(cut)[0] % 2 ? 'One strip remains of them.' : 'They all cancel.'}` : `The others make ${want}. No cut of ${by(w, h)} leads to ${want}.`, vars: { total, want }, paper: draw(w, h, cut ? { ...cut, tones: Object.values(cut)[0] % 2 ? [...Array(Object.values(cut)[0] - 1).fill('gone'), 'good'] : ['gone'] } : {}), table: show({ [cut ? 'good' : 'bad']: upTo(3).map((c) => [i, c]) }) }
        }
        if (total) yield { at: 'end', say: `${count} of ${sheets.length} sheets can take the first cut. Return ${count}.`, vars: { total }, paper: draw(...sheets.at(-1)), table: show() }
        return count
      },
      code: {
        python: `
def odd_primes(x):
    while x % 2 == 0:
        x //= 2
    count, p = 0, 3
    while p * p <= x:
        while x % p == 0:
            count, x = count + 1, x // p
        p += 2
    return count + (x > 1)


def sheets_to_begin(sheets):
    facts, total = [], 0
    for w, h in sheets:
        a, b = odd_primes(w), odd_primes(h)
        even = int(w % 2 == 0 or h % 2 == 0)
        facts.append((a, b, even, (a ^ b) + even))   #@ worth
        total ^= (a ^ b) + even                      #@ total
    good = 0
    for a, b, even, worth in facts:
        want = total ^ worth                         #@ want
        rest = want - even
        if want == 0 and even or rest >= 0 and (rest ^ b < a or rest ^ a < b):
            good += 1                                #@ count
    return good                                      #@ end
`,
        js: `
function oddPrimes(x) {
  while (x % 2 === 0) x /= 2;
  let count = 0;
  for (let p = 3; p * p <= x; p += 2) {
    while (x % p === 0) { x /= p; count++; }
  }
  return x > 1 ? count + 1 : count;
}

function sheetsToBegin(sheets) {
  const facts = [];
  let total = 0, good = 0;
  for (const [w, h] of sheets) {
    const a = oddPrimes(w), b = oddPrimes(h);
    const even = w % 2 === 0 || h % 2 === 0 ? 1 : 0;
    facts.push([a, b, even, (a ^ b) + even]);        //@ worth
    total ^= (a ^ b) + even;                         //@ total
  }
  for (const [a, b, even, worth] of facts) {
    const want = total ^ worth;                      //@ want
    const rest = want - even;
    if ((want === 0 && even === 1) || (rest >= 0 && ((rest ^ b) < a || (rest ^ a) < b))) {
      good++;                                        //@ count
    }
  }
  return good;                                       //@ end
}
`,
        java: `
class Solution {
  static int oddPrimes(int x) {
    while (x % 2 == 0) x /= 2;
    int count = 0;
    for (int p = 3; p * p <= x; p += 2) {
      while (x % p == 0) { x /= p; count++; }
    }
    return x > 1 ? count + 1 : count;
  }

  static int sheetsToBegin(int[][] sheets) {
    int[][] facts = new int[sheets.length][];
    int total = 0, good = 0;
    for (int i = 0; i < sheets.length; i++) {
      int w = sheets[i][0], h = sheets[i][1];
      int a = oddPrimes(w), b = oddPrimes(h);
      int even = w % 2 == 0 || h % 2 == 0 ? 1 : 0;
      facts[i] = new int[] {a, b, even, (a ^ b) + even};   //@ worth
      total ^= (a ^ b) + even;                       //@ total
    }
    for (int[] f : facts) {
      int a = f[0], b = f[1], even = f[2], worth = f[3];
      int want = total ^ worth;                      //@ want
      int rest = want - even;
      if ((want == 0 && even == 1) || (rest >= 0 && ((rest ^ b) < a || (rest ^ a) < b))) {
        good++;                                      //@ count
      }
    }
    return good;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int oddPrimes(int x) {
  while (x % 2 == 0) x /= 2;
  int count = 0;
  for (int p = 3; p * p <= x; p += 2) {
    while (x % p == 0) { x /= p; count++; }
  }
  return x > 1 ? count + 1 : count;
}

int sheetsToBegin(const vector<vector<int>>& sheets) {
  vector<vector<int>> facts;
  int total = 0, good = 0;
  for (const auto& s : sheets) {
    const int a = oddPrimes(s[0]), b = oddPrimes(s[1]);
    const int even = s[0] % 2 == 0 || s[1] % 2 == 0;
    facts.push_back({a, b, even, (a ^ b) + even});   //@ worth
    total ^= (a ^ b) + even;                         //@ total
  }
  for (const auto& f : facts) {
    const int a = f[0], b = f[1], even = f[2], worth = f[3];
    const int want = total ^ worth;                  //@ want
    const int rest = want - even;
    if ((want == 0 && even) || (rest >= 0 && ((rest ^ b) < a || (rest ^ a) < b))) {
      good++;                                        //@ count
    }
  }
  return good;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    ...[
      ['Adds the primes of both sides', 'a + b + even', 'true', '(want === 0 && even) || (want >= even && want < a + b + even)', 'x /= p, count++', 'x > 1 ? count + 1 : count'],
      ['Only looks for a smaller worth', '(a ^ b) + even', 'true', 'want < worth', 'x /= p, count++', 'x > 1 ? count + 1 : count'],
      ['Counts all sheets when he can win', '(a ^ b) + even', 'true', 'total > 0 || w * h === 1', 'x /= p, count++', 'x > 1 ? count + 1 : count'],
      ['Counts an even side twice', '(a ^ b) + (w % 2 === 0 ? 1 : 0) + (h % 2 === 0 ? 1 : 0)', 'true', 'want < worth || (want >= even && (((want - even) ^ b) < a || ((want - even) ^ a) < b))', 'x /= p, count++', 'x > 1 ? count + 1 : count'],
      ['Counts each prime only once', '(a ^ b) + even', 'true', 'CHECK', 'x /= p, once = 1', 'x > 1 ? count + 1 : count'],
      ['Forgets the last prime', '(a ^ b) + even', 'true', 'CHECK', 'x /= p, count++', 'count'],
    ].map(([name, worth, , good, take, rest]) => ({
      name,
      js: `
function sheetsToBegin(sheets) {
  const primes = (x) => {
    while (x % 2 === 0) x /= 2;
    let count = 0;
    for (let p = 3; p * p <= x; p += 2) {
      let once = 0;
      while (x % p === 0) ${take};
      count += once;
    }
    return ${rest};
  };
  const facts = sheets.map(([w, h]) => {
    const a = primes(w), b = primes(h), even = w % 2 === 0 || h % 2 === 0 ? 1 : 0;
    return { w, h, a, b, even, worth: ${worth} };
  });
  const total = facts.reduce((t, f) => t ^ f.worth, 0);
  return facts.filter(({ w, h, a, b, even, worth }) => {
    const want = total ^ worth;
    return ${good === 'CHECK' ? '(want === 0 && worth > 0 && even) || (want >= even && (((want - even) ^ b) < a || ((want - even) ^ a) < b))' : good};
  }).length;
}
`,
    })),
    {
      name: 'Counts every factor 2',
      js: `
function sheetsToBegin(sheets) {
  const primes = (x) => {
    let count = 0;
    for (let p = 2; p * p <= x; p++) while (x % p === 0) x /= p, count++;
    return x > 1 ? count + 1 : count;
  };
  const facts = sheets.map(([w, h]) => [primes(w), primes(h)]);
  const total = facts.reduce((t, [a, b]) => t ^ a ^ b, 0);
  return facts.filter(([a, b]) => (total ^ a) < a || (total ^ b) < b).length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Throwing both sides together', text: 'A cut goes along one direction, so it takes primes from one side only. Two primes in the width and none in the height are more than one in each: 7×7 is worth 0.', wrong: 'Adds the primes of both sides', shows: { sheets: [[13, 11]] } },
    { title: 'Counting each factor 2', text: 'Any even number of strips leaves 0, be it 2 or 64. So it only matters that a side is even, and then the worth goes up by one. Nothing is gained by a second 2.', wrong: 'Counts every factor 2', shows: { sheets: [[32, 1], [1, 4]] } },
    { title: 'Adding one for each even side', text: 'The second even side offers the same cut as the first one, a cut that leaves 0. A number that is reached twice does not move the smallest missing number.', wrong: 'Counts an even side twice', shows: { sheets: [[8, 2], [1, 4]] } },
    { title: 'Looking only for worths that get smaller', text: 'With piles of stones a winning move always makes a pile smaller. Here a cut may lead to a larger worth too: 5×5 is worth 0, and 5 strips of it are worth 1. If just 1 is needed, that cut wins.', wrong: 'Only looks for a smaller worth', shows: { sheets: [[17, 17], [3, 1]] } },
    { title: 'Forgetting what is left of a side', text: 'The search for factors ends at the root. What remains then is 1 or one more prime, and it has to be counted.', wrong: 'Forgets the last prime', shows: { sheets: [[19, 1], [4, 1]] } },
  ],
  questions: [
    { q: 'How does the winner go on after the first cut?', a: 'In the same way. After each cut of the other one he works out the worths again and looks for a cut that brings the XOR back to 0. There always is one. Equal pieces he can leave aside until one of them is touched, and then he copies the cut on its twin.' },
    { q: 'Why may I ignore pairs of equal strips?', a: 'Because the answer to any cut on one of them is the same cut on the other. Such a pair never helps or harms anybody. In numbers: x XOR x is 0.' },
    { q: 'What if the strips did not have to be equal?', a: 'Then it is another game, close to breaking a bar of chocolate. Each strip would have a worth of its own, and prime factors would say nothing any more.' },
    { q: 'How long can a game last?', a: 'Very long with the wrong cuts. Each cut of a sheet of 1,000 by 1 into halves, quarters and so on makes new pieces, and every one of them goes on. That is why counting moves leads nowhere and a number for each piece is needed.' },
    { q: 'Would a list of all primes be quicker?', a: 'Yes, if there were many more sheets. There are 3,401 primes up to the root of a billion, against 15,811 odd numbers. For 200 sides the plain loop is quick enough in every language.' },
  ],
  related: ['split-a-pile-into-two-unequal-ones', 'break-the-bar-of-chocolate', 'eat-from-a-bar-of-chocolate', 'divide-until-only-ones-are-left', 'piles-of-stones'],
}
