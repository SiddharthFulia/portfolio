const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a + 1).map((i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// The best price for each weight, as a map from grams to points
const pricesOf = (things) => { const price = new Map(); for (const [g, p] of things) price.set(g, Math.max(p, price.get(g) ?? 0)); return new Map([...price].sort((a, b) => a[0] - b[0])) }
const bestKind = (price) => [...price].reduce((a, b) => (b[1] * a[0] > a[1] * b[0] ? b : a))
// Most points for every room from 0 to `room`, and the thing that was packed last
const tableOf = (price, room) => {
  const most = [0], last = [0]
  for (let r = 1; r <= room; r++) {
    most.push(most[r - 1]); last.push(0)
    for (const [g, p] of price) if (g <= r && most[r - g] + p > most[r]) { most[r] = most[r - g] + p; last[r] = g }
  }
  return { most, last }
}
// What lies in a bag with this much room
const packed = ({ last }, room) => { const out = []; for (let r = room; r > 0;) { if (last[r]) { out.push(last[r]); r -= last[r] } else r-- } return out.sort((a, b) => b - a) }
// Seven rooms in a line, so that the table fits on a phone. `known` says which of them have a number yet
const sheet = (most, size, known, tone = {}, arrows = []) => {
  const lines = upTo(Math.ceil(size / 7)), cols = Math.min(7, size), cell = (r) => [Math.floor(r / 7), r % 7]
  return { rows: lines.map((t) => upTo(cols).map((c) => { const r = 7 * t + c; return r < size && known(r) ? most[r] : '' })), top: upTo(cols), left: lines.length > 1 ? lines.map((t) => 7 * t) : undefined, tone: { ...Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map(cell)])), gone: upTo(7 * lines.length).filter((r) => r >= size && r % 7 < cols).map(cell) }, arrows: arrows.map(([a, b]) => [cell(a), cell(b)]) }
}
const table = (things, good = []) => ({ rows: [things.map((t) => t[0]), things.map((t) => t[1])], left: ['grams', 'points'], tone: { good: good.flatMap((i) => [[0, i], [1, i]]) } })
// The bag as a bar: first `sand` pieces of one kind, then single things
const bag = (limit, sand, w, loose, tone = 'good') => {
  const bars = [[0, limit, `room ${limit}`]]
  let at = sand * w
  if (sand) bars.push([0, at, `${sand} × ${w}`])
  const first = bars.length
  for (const g of loose) { bars.push([at, at + g, String(g)]); at += g }
  return { bars, row: bars.map((_, i) => (i ? 1 : 0)), tone: { kept: sand ? [1] : [], [tone]: upTo(bars.length).slice(first) } }
}

export default {
  rank: 20031,
  title: 'Very large bag, small things',
  known: ['unbounded knapsack with a huge capacity'],
  also: ['complete knapsack with large capacity', 'unbounded knapsack periodicity', 'min-plus convolution knapsack', 'residue class knapsack'],
  level: 'very hard',
  sections: ['greedy'],
  parts: { 'dp-grids': 'coin-change' },
  tags: ['dynamic programming', 'greedy', 'remainders', 'divide and conquer'],
  topics: ['dp-knapsack', 'greedy-knapsack'],
  about: 'A bag for ten thousand tonnes, and things of a few grams that you may take as often as you like. Find the most points it can hold.',

  task: [
    'You have won a prize: fill one bag in a warehouse of small things. Each kind is a pair `[grams, points]`, what one piece weighs and how many points it is worth. Every kind is there in any number, and two kinds may weigh the same.',
    'The bag carries up to `limit` grams, and that can be ten billion. It need not be full.',
    'Return the most points you can take home.',
  ],
  call: {
    name: 'mostPoints',
    takes: {
      things: { type: 'int[][]', label: 'Kinds [grams, points]', min: 1, max: 100000, least: 1, upTo: 100000, most: 5, width: 2 },
      limit: { type: 'long', label: 'Grams the bag carries', min: 0, max: 10000000000, most: 60 },
    },
    gives: 'long',
    valid: ({ things }) => (things.every((t) => t.length === 2 && t[0] <= 100) ? undefined : 'Each kind needs two numbers: 1 to 100 grams, and its points.'),
  },
  examples: [
    { in: { things: [[4, 41], [5, 52], [3, 29]], limit: 36 }, out: 372, why: 'Four pieces of 4 grams and four of 5 grams: 164 + 208. Seven pieces of 5 grams would leave one gram empty, and that gives only 364.' },
    { in: { things: [[4, 9], [6, 15]], limit: 9 }, out: 18, why: 'Two small pieces are worth more than one large one. One gram stays empty.' },
    { in: { things: [[1, 3], [2, 10], [1, 8]], limit: 25 }, out: 200, why: 'Two kinds weigh 1 gram, and the one for 8 points is also better than 10 points for 2 grams. 25 pieces of it fit.' },
  ],
  limits: [
    { is: 'The bag carries 0 to 10,000,000,000 grams', so: 'Nobody can work out a number for every room up to there. Most of the bag has to be filled in one step.' },
    { is: '1 to 100,000 kinds, each of 1 to 100 grams', met: ({ things }) => things.some((t) => t[0] === 100), so: 'At most 100 different weights exist. Of two kinds with the same weight only the better one matters.' },
    { is: '1 to 100,000 points for each piece', so: 'The bag can be worth up to 10¹⁵ points, which needs 64 bits.' },
  ],
  hints: [
    'If the bag carries ten thousand tonnes, what will most of it be filled with? And which few grams need real thought?',
    'Let the kind with the most points per gram weigh `w`. Look at `w` other pieces in the bag and add up their weights one after the other, as remainders when divided by `w`. What must happen?',
    'So how many pieces of all other kinds can there be at most in a best bag, and how many grams do they need together? Everything else can be filled in one step.',
  ],
  asks: {
    views: { things: { type: 'grid', label: 'one column for each kind' }, bag: { type: 'intervals', label: 'the bag, in grams' } },
    *steps({ things, limit }) {
      const draw = (say, sand, w, loose, tone, good) => ({ say, things: table(things, good), bag: bag(limit, sand, w, loose, tone) })
      yield draw('Three kinds of things, each in any number, and a bag for 36 grams.', 0, 0, [])
      yield draw('5 grams for 52 points is the most for each gram. Seven pieces give 364 points, and 1 gram stays empty.', 0, 0, Array(7).fill(5), 'now', [1])
      yield draw('The last gram cannot be filled with a fifth of a piece. Nothing is cut up.', 0, 0, [...Array(7).fill(5), 1], 'bad')
      yield draw('With four pieces of 4 grams the bag gets full: 4 × 41 + 4 × 52 = 372.', 0, 0, [5, 5, 5, 5, 4, 4, 4, 4], 'good', [0, 1])
      yield draw('Nothing else is worth more. Return 372. In the tests the bag can be 300 million times as large.', 0, 0, [5, 5, 5, 5, 4, 4, 4, 4], 'good', [0, 1])
    },
  },
  hidden: [
    { name: 'No room at all', in: { things: [[2, 5], [1, 1]], limit: 0 }, breaks: 'Filling in sand without looking at the limit. Nothing fits, so the answer is 0.' },
    { name: 'Too heavy to lift', in: { things: [[5, 9], [7, 20]], limit: 4 }, breaks: 'A table that has no entry for rooms in which nothing fits. The bag stays empty here.' },
    { name: 'One gram too many', in: { things: [[4, 20], [3, 14]], limit: 9 }, breaks: 'Filling with the best kind as far as it goes. Two pieces leave a useless gram, three pieces of the other kind leave none.', catches: ['Fills as far as it goes, then packs the rest', 'Always takes the best kind that still fits'] },
    { name: 'Six that stand in for five', in: { things: [[7, 70], [6, 59]], limit: 43 }, breaks: 'Leaving free only as much room as two or three pieces need. Here six pieces of 6 grams are worth it, which is 36 grams.', catches: ['Keeps a stretch for two heavy things only'] },
    { name: 'Four heavier ones fill the bag', in: { things: [[5, 50], [6, 59]], limit: 24 }, breaks: 'Keeping the last stretch one piece too short. Four pieces of 6 grams fill the bag, and a single piece of 5 grams in it already spoils that.', catches: ['Keeps a stretch for two heavy things only'] },
    { name: 'Heavy and dear', in: { things: [[5, 20], [2, 9]], limit: 36 }, breaks: 'Filling with the kind that has the most points for a piece. Five light pieces weigh as much as two heavy ones and bring 45, not 40.', catches: ['Fills with the kind that has the most points'] },
    { name: 'A close race', in: { things: [[2, 9], [3, 14]], limit: 21 }, breaks: 'Comparing points per gram as whole numbers. 9 / 2 and 14 / 3 both become 4, but 14 / 3 is more.', catches: ['Compares points per gram without the fraction'] },
    { name: 'What fits is not what is best', in: { things: [[6, 28], [2, 9], [3, 13]], limit: 15 }, breaks: 'Going through the kinds from the best to the worst. After two pieces of 6 grams the kind that comes next leaves one gram empty, the last kind fills it up.', catches: ['Always takes the best kind that still fits'] },
    { name: 'Three kinds at once', in: { things: [[5, 21], [3, 14], [2, 8]], limit: 40 }, breaks: 'Rounding points per gram down. All three kinds become 4, and the first one in the row would be the sand.', catches: ['Compares points per gram without the fraction', 'Fills with the kind that has the most points'] },
    { name: 'Nothing for the last gram', in: { things: [[2, 7]], limit: 31 }, breaks: 'Asking for a bag that is exactly full. With pieces of 2 grams one gram always stays empty.', catches: ['Wants a full bag'] },
    { name: 'Largest bag, 99 that stand in for 98', size: 10000000000, make: (r, n) => ({ things: [[100, 100000], [99, 98999]], limit: n < 20000 ? n : n - 99 }), breaks: 'Any shorter stretch than the proof gives. Only 99 pieces of 99 grams together use the last gram, and that is worth 901 points.', catches: ['gram-by-gram', 'Keeps a stretch for two heavy things only', 'Fills as far as it goes, then packs the rest'] },
    { name: 'Largest bag, dearest grams', size: 10000000000, make: (r, n) => ({ things: [[1, 100000], [100, 99999]], limit: n }), want: ({ limit }) => limit * 100000, breaks: 'Sums in 32 bits, or walking through every gram of the room. The answer has 16 digits.', catches: ['gram-by-gram'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going through all 100,000 kinds for each room in the table. Only the best one of each weight counts, and that leaves 100.', catches: ['gram-by-gram'] },
    { name: 'Largest size, one weight', size: 100000, make: (r, n) => ({ things: r.list(n, () => [97, r.int(1, 100000)]), limit: 9999999999 }), want: ({ things, limit }) => Math.floor(limit / 97) * Math.max(...things.map((t) => t[1])), breaks: 'Taking the first kind of a weight, or the last one. All 100,000 weigh 97 grams here, and one of them is the best.', catches: ['gram-by-gram'] },
  ],
  random(r, n) {
    if (n) return { things: r.list(n, () => { const g = r.int(1, 100); return [g, g * 900 + r.int(1, 9000)] }), limit: r.int(9000000000, 10000000000) }
    return { things: r.list(r.int(1, 5), () => { const g = r.int(1, 7); return [g, g * 5 + r.int(0, 4)] }), limit: r.int(0, 60) }
  },

  approaches: [
    {
      id: 'gram-by-gram',
      name: 'Gram by gram with a short memory',
      time: 'O(n + limit · k)', space: 'O(w)', growth: false,
      cost: 'n is the number of kinds, k the number of different weights and w the largest one. Every gram of room looks at k earlier numbers. With 10 billion grams that takes minutes even for a single kind.',
      idea: [
        'Ask for the most points in a bag with room for 1 gram, then for 2 grams and so on. The thing packed last weighs some `g`, and before it the best bag for `g` grams less was packed. Try every kind as the last one.',
        'No thing weighs more than 100 grams. So the last 100 numbers are enough, and they can lie in a ring where the newest one overwrites the oldest.',
      ],
      right: 'Every packed bag is either not full, and then it also fits into one gram less, or it has a last thing. Without that thing it is a bag for the smaller room, and it cannot be better than the best one there. All kinds are tried, so none of these cases is missed.',
      use: 'For bags of up to some million grams. It needs hardly any memory.',
      views: { things: { type: 'grid', label: 'one column for each kind' }, most: { type: 'grid', label: 'most points for each room' } },
      *steps({ things, limit }) {
        const price = pricesOf(things), t = tableOf(price, limit), size = limit + 1
        const draw = (at, say, vars, to, tone = {}, arrows = []) => ({ at, say, vars, things: table(things), most: sheet(t.most, size, (r) => r <= to, tone, arrows) })
        yield draw('begin', 'A bag without room holds 0 points. The table shows all numbers, the program keeps only the last few.', {}, 0, { good: [0] })
        const one = (r) => (t.last[r] ? `the ${t.last[r]} g last, ${t.most[r]} = ${t.most[r - t.last[r]]} + ${price.get(t.last[r])}` : r && t.most[r] ? `one gram stays empty, so ${t.most[r]} as before` : 'nothing fits, 0')
        for (let r = 1; r <= limit;) {
          const to = r < 7 ? r : Math.min(limit, r - (r % 7) + 6), from = t.last[to] ? to - t.last[to] : to - 1
          yield draw(['skip', ...([...price.keys()].some((g) => g <= to) ? ['look'] : [])], `${r === to ? `Room ${r}` : `Rooms ${r} to ${to} in the same way. Room ${to}`}: ${one(to)}.`, { room: to }, to, { now: between(r, to), pair: from < r ? [from] : [] }, [[from, to]])
          r = to + 1
        }
        yield draw('end', `The last number is the answer: ${t.most[limit]} points.`, {}, limit, { good: [limit] })
        return t.most[limit]
      },
      code: {
        python: `
def most_points(things, limit):
    price = {}
    for g, points in things:
        price[g] = max(points, price.get(g, 0))
    kinds = sorted(price)
    most = [0] * 101                                         #@ begin
    room = 1
    while room <= limit:
        best = most[(room - 1) % 101]                        #@ skip
        for g in kinds:
            if g > room:
                break
            best = max(best, most[(room - g) % 101] + price[g])   #@ look
        most[room % 101] = best
        room += 1
    return most[limit % 101]                                 #@ end
`,
        js: `
function mostPoints(things, limit) {
  const price = new Array(101).fill(0);
  for (const [g, points] of things) price[g] = Math.max(price[g], points);
  const kinds = [];
  for (let g = 1; g <= 100; g++) if (price[g] > 0) kinds.push(g);
  const most = new Array(101).fill(0);                       //@ begin
  for (let room = 1; room <= limit; room++) {
    let best = most[(room - 1) % 101];                       //@ skip
    for (const g of kinds) {
      if (g > room) break;
      best = Math.max(best, most[(room - g) % 101] + price[g]);   //@ look
    }
    most[room % 101] = best;
  }
  return most[limit % 101];                                  //@ end
}
`,
        java: `
class Solution {
  static long mostPoints(int[][] things, long limit) {
    int[] price = new int[101];
    for (int[] thing : things) price[thing[0]] = Math.max(price[thing[0]], thing[1]);
    long[] most = new long[101];                             //@ begin
    for (long room = 1; room <= limit; room++) {
      long best = most[(int) ((room - 1) % 101)];            //@ skip
      for (int g = 1; g <= 100 && g <= room; g++) {
        if (price[g] > 0) best = Math.max(best, most[(int) ((room - g) % 101)] + price[g]);   //@ look
      }
      most[(int) (room % 101)] = best;
    }
    return most[(int) (limit % 101)];                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long mostPoints(const vector<vector<int>>& things, long long limit) {
  vector<int> price(101, 0);
  for (const auto& thing : things) price[thing[0]] = max(price[thing[0]], thing[1]);
  vector<long long> most(101, 0);                            //@ begin
  for (long long room = 1; room <= limit; room++) {
    long long best = most[(room - 1) % 101];                 //@ skip
    for (int g = 1; g <= 100 && g <= room; g++) {
      if (price[g] > 0) best = max(best, most[(room - g) % 101] + price[g]);   //@ look
    }
    most[room % 101] = best;
  }
  return most[limit % 101];                                  //@ end
}
`,
      },
    },
    {
      id: 'halve-the-bag',
      name: 'Cut the bag into two halves',
      time: 'O(n + w² · log limit)', space: 'O(w · log limit)', growth: false,
      cost: 'w is the largest weight. Each cut halves the room, so 27 cuts lead from 10 billion grams down to 100. On each level only about 2 · w rooms are asked for, each with up to w / 2 places for the cut. That is less than half a million sums.',
      idea: [
        'A packed bag can be divided into two smaller bags. If the two rooms are known, the best for both together is the sum of the two bests.',
        'And the cut can always be close to the middle. No thing weighs more than `w`, so some border between two things lies at most `w / 2` grams away from it. Try all cuts in this range.',
        'Each half is a question of the same kind, and all halves of one level lie close together. So with a memory only a few rooms on each level are ever asked for.',
      ],
      right: 'Lay the things of a best bag end to end. The middle of the room falls into one of them, or behind the last one. The nearer end of that thing is at most half its weight away from the middle, so a cut there is tried. On both sides lie whole things that fit into their part, and no part can hold more than its best. So the best sum over all cuts is neither too small nor too large.',
      use: 'When no proof about the best kind is at hand. The same halving works for other questions in which a large answer is put together from small pieces.',
      views: { bag: { type: 'intervals', label: 'this bag and its best cut' }, most: { type: 'grid', label: 'most points, rooms asked for' } },
      *steps({ things, limit }) {
        const price = pricesOf(things), w = Math.max(...price.keys()), t = tableOf(price, limit + w), size = Math.max(w, limit) + 1, known = new Set(upTo(w + 1)), out = []
        const draw = (at, say, vars, room, left, tone) => ({ at, say, vars, bag: { bars: left === undefined ? [[0, Math.max(1, room), `room ${room}`]] : [[0, room, `room ${room}`], [0, left, String(left)], [left, room, String(room - left)]], row: left === undefined ? [0] : [0, 1, 1], tone: left === undefined ? {} : { kept: [0], pair: [1, 2] } }, most: sheet(t.most, size, (r) => known.has(r), tone) })
        yield draw(['begin', 'small'], `No thing weighs more than ${w} grams. Up to that room the numbers are worked out in the usual way.`, { w }, limit, undefined, { now: upTo(w + 1) })
        const go = (room) => {
          if (known.has(room)) return
          const cuts = between(Math.ceil((room - w) / 2), Math.floor(room / 2))
          for (const left of cuts) { go(left); go(room - left) }
          known.add(room)
          const best = cuts.reduce((a, b) => (t.most[b] + t.most[room - b] > t.most[a] + t.most[room - a] ? b : a))
          out.push(draw(['split', 'known'], `Room ${room}: ${cuts.length > 1 ? `cuts after ${cuts[0]} to ${cuts.at(-1)}. Best after ${best}` : `the only cut is after ${best}`}, ${t.most[best]} + ${t.most[room - best]} = ${t.most[room]}.`, { room, best: t.most[room] }, room, best, { now: [room], pair: [...new Set([best, room - best])] }))
        }
        go(limit)
        yield* out
        yield draw('end', `Of ${limit} rooms only ${[...known].filter((r) => r > w).length} were asked for besides the small ones. The bag holds ${t.most[limit]} points.`, {}, limit, undefined, { good: [limit] })
        return t.most[limit]
      },
      code: {
        python: `
def most_points(things, limit):
    price = {}
    for g, points in things:
        price[g] = max(points, price.get(g, 0))
    w = max(price)
    small = [0] * (w + 1)                                    #@ begin
    for room in range(1, w + 1):
        small[room] = small[room - 1]
        for g in price:
            if g <= room:
                small[room] = max(small[room], small[room - g] + price[g])   #@ small
    known = {}

    def most(room):
        if room <= w:
            return small[room]
        if room not in known:
            best = 0
            for left in range((room - w + 1) // 2, room // 2 + 1):
                best = max(best, most(left) + most(room - left))   #@ split
            known[room] = best                               #@ known
        return known[room]

    return most(limit)                                       #@ end
`,
        js: `
function mostPoints(things, limit) {
  const price = new Array(101).fill(0);
  for (const [g, points] of things) price[g] = Math.max(price[g], points);
  const kinds = [];
  for (let g = 1; g <= 100; g++) if (price[g] > 0) kinds.push(g);
  const w = kinds[kinds.length - 1];
  const small = [0];                                         //@ begin
  for (let room = 1; room <= w; room++) {
    small[room] = small[room - 1];
    for (const g of kinds) {
      if (g <= room) small[room] = Math.max(small[room], small[room - g] + price[g]);   //@ small
    }
  }
  const known = new Map();
  function most(room) {
    if (room <= w) return small[room];
    if (!known.has(room)) {
      let best = 0;
      for (let left = Math.ceil((room - w) / 2); left <= room - left; left++) {
        best = Math.max(best, most(left) + most(room - left));   //@ split
      }
      known.set(room, best);                                 //@ known
    }
    return known.get(room);
  }
  return most(limit);                                        //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static long mostPoints(int[][] things, long limit) {
    int[] price = new int[101];
    for (int[] thing : things) price[thing[0]] = Math.max(price[thing[0]], thing[1]);
    int w = 100;
    while (price[w] == 0) w--;
    long[] small = new long[w + 1];                          //@ begin
    for (int room = 1; room <= w; room++) {
      small[room] = small[room - 1];
      for (int g = 1; g <= room; g++) {
        if (price[g] > 0) small[room] = Math.max(small[room], small[room - g] + price[g]);   //@ small
      }
    }
    return most(limit, w, small, new HashMap<>());           //@ end
  }

  static long most(long room, int w, long[] small, Map<Long, Long> known) {
    if (room <= w) return small[(int) room];
    Long old = known.get(room);
    if (old != null) return old;
    long best = 0;
    for (long left = (room - w + 1) / 2; left <= room - left; left++) {
      long right = most(room - left, w, small, known);
      best = Math.max(best, most(left, w, small, known) + right);   //@ split
    }
    known.put(room, best);                                   //@ known
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

long long most(long long room, int w, const vector<long long>& small,
               unordered_map<long long, long long>& known) {
  if (room <= w) return small[room];
  auto old = known.find(room);
  if (old != known.end()) return old->second;
  long long best = 0;
  for (long long left = (room - w + 1) / 2; left <= room - left; left++) {
    best = max(best, most(left, w, small, known) + most(room - left, w, small, known));   //@ split
  }
  known[room] = best;                                        //@ known
  return best;
}

long long mostPoints(const vector<vector<int>>& things, long long limit) {
  vector<int> price(101, 0);
  for (const auto& thing : things) price[thing[0]] = max(price[thing[0]], thing[1]);
  int w = 100;
  while (price[w] == 0) w--;
  vector<long long> small(w + 1, 0);                         //@ begin
  for (int room = 1; room <= w; room++) {
    small[room] = small[room - 1];
    for (int g = 1; g <= room; g++) {
      if (price[g] > 0) small[room] = max(small[room], small[room - g] + price[g]);   //@ small
    }
  }
  unordered_map<long long, long long> known;
  return most(limit, w, small, known);                       //@ end
}
`,
      },
    },
    {
      id: 'sand-and-a-last-stretch',
      name: 'Sand first, then a table for the last stretch',
      time: 'O(n + w² · k)', space: 'O(w²)', growth: false,
      cost: 'n is the number of kinds, k the number of different weights and w the largest one. The table ends after about w · w grams, whatever the bag carries, and each of its numbers looks at k others. With weights up to 100 that is about a million looks.',
      idea: [
        'The kind with the most points per gram is the sand that fills the bag. Let one piece of it weigh `w` grams. If the room is a multiple of `w`, nothing beats a bag full of sand.',
        'Other things are only good for using up the last few grams, and fewer than `w` of them are enough. Whenever there are `w` others, some group of them weighs exactly as much as a number of pieces of sand, and the swap never costs points.',
        'So all others together need less than `w` times the heaviest weight. Everything in front of this last stretch can be filled with sand in one step, and for the stretch itself the usual table is short.',
      ],
      right: 'Put `w` other things in a row and add up their weights one by one, as remainders when divided by `w`. With the 0 before the first thing these are `w + 1` remainders, but only `w` different ones exist. So two are equal, and the things between them weigh a multiple of `w` together. Swapped for sand of the same weight they bring at least as much. Repeat this until fewer than `w` others are left. Then the bag in front of the last stretch holds nothing but sand, or empty room for it.',
      use: 'The way for a huge bag and small weights. Its time does not depend on the bag at all.',
      views: { things: { type: 'grid', label: 'one column for each kind' }, bag: { type: 'intervals', label: 'the bag, in grams' }, most: { type: 'grid', label: 'most points, last stretch' } },
      *steps({ things, limit }) {
        const price = pricesOf(things), [w, best] = bestKind(price), heaviest = Math.max(...price.keys()), stretch = w * heaviest, count = Math.max(0, Math.floor((limit - stretch) / w)), rest = limit - count * w, t = tableOf(price, rest), size = rest + 1
        const nr = things.findIndex((x) => x[0] === w && x[1] === best), good = [nr], room = Math.max(1, limit)
        const draw = (at, say, vars, view, to, tone, arrows, kinds = good) => ({ at, say, vars, things: table(things, kinds), bag: view, most: sheet(t.most, size, (r) => r <= to, tone, arrows) })
        const open = { bars: [[0, room, `room ${limit}`], ...(count ? [[0, count * w, `${count} × ${w}`]] : []), ...(rest ? [[count * w, limit, `${rest} open`]] : [])], tone: { kept: count ? [1] : [], now: rest ? [count ? 2 : 1] : [] } }
        open.row = open.bars.map((_, i) => (i ? 1 : 0))
        yield draw('sand', `${best} points for ${w} grams is the most for each gram${price.size > 1 ? ', compared with all others' : ''}. This kind is the sand.`, {}, { bars: [[0, room, `room ${limit}`]], row: [0], tone: {} }, -1)
        const other = [...price].filter(([g]) => g !== w).sort((a, b) => b[1] / b[0] - a[1] / a[0])[0]
        if (other) yield draw('stretch', `${w} others can always be swapped in part. For example ${w} × ${other[0]} g weigh as much as ${other[0]} × ${w} g of sand, and ${w * other[1]} points are no more than ${other[0] * best}.`, {}, { bars: [...upTo(w).map((i) => [i * other[0], (i + 1) * other[0], String(other[0])]), ...upTo(other[0]).map((i) => [i * w, (i + 1) * w, String(w)])], row: [...Array(w).fill(0), ...Array(other[0]).fill(1)], tone: { bad: upTo(w), kept: upTo(other[0]).map((i) => w + i) } }, -1)
        yield draw('fill', `So fewer than ${w} others, none above ${heaviest} g: leave ${stretch} g free. ${count ? `${count} × ${w} g of sand go in at once, ${rest} g stay open.` : 'The bag is not longer than that, so all of it stays open.'}`, {}, open, -1)
        yield draw('begin', `Now the usual table, but only for the ${rest} g that are open. Without room there are 0 points.`, {}, open, 0, { good: [0] })
        for (let r = 1; r <= rest;) {
          const to = Math.min(rest, r - (r % 7) + 6), g = t.last[to], from = g ? to - g : to - 1
          yield draw(['skip', ...(Math.min(...price.keys()) <= to ? ['look'] : [])], `${r === to ? `Room ${to}` : `Rooms ${r} to ${to}, one after the other. Room ${to}`}: ${g ? `${g} g last, ${t.most[from]} + ${price.get(g)} = ${t.most[to]}` : t.most[to] ? `one gram stays empty, ${t.most[to]} as before` : 'nothing fits, 0'}.`, { room: to }, open, to, { now: between(r, to), pair: from < r ? [from] : [] }, [[from, to]])
          r = to + 1
        }
        const loose = packed(t, rest)
        yield draw('end', `${loose.length ? `The last stretch holds ${spoken([...new Set(loose)].map((g) => `${loose.filter((x) => x === g).length} × ${g} g`))}` : 'The last stretch stays empty'}: ${t.most[rest]} points. With the sand ${count * best} + ${t.most[rest]} = ${count * best + t.most[rest]}.`, {}, rest || count ? bag(room, count, w, loose) : { bars: [[0, 1, 'room 0']], row: [0], tone: {} }, rest, { good: [rest] }, [], things.flatMap((x, i) => (i === nr || (loose.includes(x[0]) && price.get(x[0]) === x[1]) ? [i] : [])))
        return count * best + t.most[rest]
      },
      code: {
        python: `
def most_points(things, limit):
    price = {}
    for g, points in things:
        price[g] = max(points, price.get(g, 0))
    kinds = sorted(price)
    w = kinds[0]
    for g in kinds:
        if price[g] * w > price[w] * g:                      #@ sand
            w = g
    stretch = w * kinds[-1]                                  #@ stretch
    count = max(0, (limit - stretch) // w)
    rest = limit - count * w                                 #@ fill
    most = [0] * (rest + 1)                                  #@ begin
    for room in range(1, rest + 1):
        best = most[room - 1]                                #@ skip
        for g in kinds:
            if g > room:
                break
            if most[room - g] + price[g] > best:             #@ look
                best = most[room - g] + price[g]
        most[room] = best
    return count * price[w] + most[rest]                     #@ end
`,
        js: `
function mostPoints(things, limit) {
  const price = new Array(101).fill(0);
  for (const [g, points] of things) price[g] = Math.max(price[g], points);
  const kinds = [];
  for (let g = 1; g <= 100; g++) if (price[g] > 0) kinds.push(g);
  let w = kinds[0];
  for (const g of kinds) {
    if (price[g] * w > price[w] * g) w = g;                  //@ sand
  }
  const stretch = w * kinds[kinds.length - 1];               //@ stretch
  const count = Math.max(0, Math.floor((limit - stretch) / w));
  const rest = limit - count * w;                            //@ fill
  const most = new Array(rest + 1).fill(0);                  //@ begin
  for (let room = 1; room <= rest; room++) {
    let best = most[room - 1];                               //@ skip
    for (const g of kinds) {
      if (g > room) break;
      best = Math.max(best, most[room - g] + price[g]);      //@ look
    }
    most[room] = best;
  }
  return count * price[w] + most[rest];                      //@ end
}
`,
        java: `
class Solution {
  static long mostPoints(int[][] things, long limit) {
    int[] price = new int[101];
    for (int[] thing : things) price[thing[0]] = Math.max(price[thing[0]], thing[1]);
    int w = 0, heaviest = 0;
    for (int g = 1; g <= 100; g++) {
      if (price[g] == 0) continue;
      if (w == 0 || (long) price[g] * w > (long) price[w] * g) w = g;   //@ sand
      heaviest = g;
    }
    int stretch = w * heaviest;                              //@ stretch
    long count = Math.max(0, (limit - stretch) / w);
    int rest = (int) (limit - count * w);                    //@ fill
    long[] most = new long[rest + 1];                        //@ begin
    for (int room = 1; room <= rest; room++) {
      long best = most[room - 1];                            //@ skip
      for (int g = 1; g <= heaviest && g <= room; g++) {
        if (price[g] > 0) best = Math.max(best, most[room - g] + price[g]);   //@ look
      }
      most[room] = best;
    }
    return count * price[w] + most[rest];                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long mostPoints(const vector<vector<int>>& things, long long limit) {
  vector<int> price(101, 0);
  for (const auto& thing : things) price[thing[0]] = max(price[thing[0]], thing[1]);
  int w = 0, heaviest = 0;
  for (int g = 1; g <= 100; g++) {
    if (price[g] == 0) continue;
    if (w == 0 || (long long)price[g] * w > (long long)price[w] * g) w = g;   //@ sand
    heaviest = g;
  }
  int stretch = w * heaviest;                                //@ stretch
  long long count = max(0LL, (limit - stretch) / w);
  int rest = limit - count * w;                              //@ fill
  vector<long long> most(rest + 1, 0);                       //@ begin
  for (int room = 1; room <= rest; room++) {
    long long best = most[room - 1];                         //@ skip
    for (int g = 1; g <= heaviest && g <= room; g++) {
      if (price[g] > 0) best = max(best, most[room - g] + price[g]);   //@ look
    }
    most[room] = best;
  }
  return count * price[w] + most[rest];                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Fills as far as it goes, then packs the rest',
      js: `
function mostPoints(things, limit) {
  let sand = things[0];
  for (const t of things) if (t[1] * sand[0] > sand[1] * t[0]) sand = t;
  const count = Math.floor(limit / sand[0]), rest = limit - count * sand[0], most = [0];
  for (let room = 1; room <= rest; room++) {
    most[room] = most[room - 1];
    for (const [g, points] of things) if (g <= room) most[room] = Math.max(most[room], most[room - g] + points);
  }
  return count * sand[1] + most[rest];
}
`,
    },
    {
      name: 'Always takes the best kind that still fits',
      js: `
function mostPoints(things, limit) {
  let sum = 0;
  for (const [g, points] of things.slice().sort((a, b) => b[1] / b[0] - a[1] / a[0])) {
    const count = Math.floor(limit / g);
    sum += count * points;
    limit -= count * g;
  }
  return sum;
}
`,
    },
    {
      name: 'Keeps a stretch for two heavy things only',
      js: `
function mostPoints(things, limit) {
  const price = new Array(101).fill(0);
  for (const [g, points] of things) price[g] = Math.max(price[g], points);
  const kinds = price.map((_, g) => g).filter((g) => price[g] > 0);
  const w = kinds.reduce((a, b) => (price[b] * a > price[a] * b ? b : a));
  const count = Math.max(0, Math.floor((limit - 2 * kinds[kinds.length - 1]) / w)), rest = limit - count * w, most = [0];
  for (let room = 1; room <= rest; room++) {
    most[room] = most[room - 1];
    for (const g of kinds) if (g <= room) most[room] = Math.max(most[room], most[room - g] + price[g]);
  }
  return count * price[w] + most[rest];
}
`,
    },
    {
      name: 'Fills with the kind that has the most points',
      js: `
function mostPoints(things, limit) {
  const price = new Array(101).fill(0);
  for (const [g, points] of things) price[g] = Math.max(price[g], points);
  const kinds = price.map((_, g) => g).filter((g) => price[g] > 0);
  const w = kinds.reduce((a, b) => (price[b] > price[a] ? b : a));
  const count = Math.max(0, Math.floor((limit - w * kinds[kinds.length - 1]) / w)), rest = limit - count * w, most = [0];
  for (let room = 1; room <= rest; room++) {
    most[room] = most[room - 1];
    for (const g of kinds) if (g <= room) most[room] = Math.max(most[room], most[room - g] + price[g]);
  }
  return count * price[w] + most[rest];
}
`,
    },
    {
      name: 'Compares points per gram without the fraction',
      js: `
function mostPoints(things, limit) {
  const price = new Array(101).fill(0);
  for (const [g, points] of things) price[g] = Math.max(price[g], points);
  const kinds = price.map((_, g) => g).filter((g) => price[g] > 0);
  const w = kinds.reduce((a, b) => (Math.floor(price[b] / b) > Math.floor(price[a] / a) ? b : a));
  const count = Math.max(0, Math.floor((limit - w * kinds[kinds.length - 1]) / w)), rest = limit - count * w, most = [0];
  for (let room = 1; room <= rest; room++) {
    most[room] = most[room - 1];
    for (const g of kinds) if (g <= room) most[room] = Math.max(most[room], most[room - g] + price[g]);
  }
  return count * price[w] + most[rest];
}
`,
    },
    {
      name: 'Wants a full bag',
      js: `
function mostPoints(things, limit) {
  const price = new Array(101).fill(0);
  for (const [g, points] of things) price[g] = Math.max(price[g], points);
  const kinds = price.map((_, g) => g).filter((g) => price[g] > 0);
  const w = kinds.reduce((a, b) => (price[b] * a > price[a] * b ? b : a));
  const count = Math.max(0, Math.floor((limit - w * kinds[kinds.length - 1]) / w)), rest = limit - count * w, most = [0];
  for (let room = 1; room <= rest; room++) {
    most[room] = -Infinity;
    for (const g of kinds) if (g <= room) most[room] = Math.max(most[room], most[room - g] + price[g]);
  }
  return Math.max(0, count * price[w] + most[rest]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Filling up to the brim', text: 'The best kind is right for most of the bag, but not up to the last piece. Sometimes several pieces of sand have to come out again, so that other things can use up the last grams.', wrong: 'Fills as far as it goes, then packs the rest', shows: { things: [[5, 30], [4, 23]], limit: 12 } },
    { title: 'Guessing the length of the last stretch', text: 'Room for a few pieces works in most tests. But with a best kind of 100 grams up to 99 others can be needed. The proof says how much to leave free, a feeling does not.', wrong: 'Keeps a stretch for two heavy things only', shows: { things: [[6, 60], [5, 49]], limit: 25 } },
    { title: 'Taking the dearest piece for the sand', text: 'What counts is points per gram, not points per piece. Compare `a / b` and `c / d` by multiplying crosswise, then no fraction gets lost.', wrong: 'Fills with the kind that has the most points', shows: { things: [[4, 9], [1, 3]], limit: 30 } },
    { title: 'Asking for a full bag', text: 'If no combination weighs exactly as much as the limit, a table for exact weights has no answer there. One gram less has to be allowed in each step.', wrong: 'Wants a full bag', shows: { things: [[3, 8]], limit: 7 } },
  ],
  questions: [
    { q: 'Why are w others enough to find a group for the swap?', a: 'Their running sums, divided by `w`, leave only `w` different remainders, but there are `w + 1` sums if the 0 at the beginning counts. Two of them leave the same remainder. What lies between these two weighs a multiple of `w`.' },
    { q: 'Could the table be even shorter?', a: 'Yes. Keep one number for each remainder by `w`: how many points are lost against a bag full of sand. That needs only `w` numbers, and each kind is walked around the circle of remainders twice. Then the time is about `w` times the number of weights.' },
    { q: 'What if each kind is there only a few times?', a: 'Then the sand can run out, and the swap is not always possible. The question becomes another one, and the numbers of pieces have to come into the table.' },
    { q: 'Why does the answer fit into a JavaScript number?', a: 'At most 10¹⁰ grams times 100,000 points per gram are 10¹⁵ points. Whole numbers are exact up to about 9 · 10¹⁵ there. In Java and C++ use 64 bits, also for the limit.' },
    { q: 'Which two ideas work only together here?', a: 'The greedy choice fills nearly everything, but fails at the end. The table is exact, but far too long for the whole bag. The proof with remainders says where one may stop and the other has to begin.' },
  ],
  related: ['items-you-may-take-again', 'heaviest-load-within-the-limit', 'pay-with-two-kinds-of-coins'],
}
