const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const meters = (n) => (n === 1 ? '1 meter' : `${n} meters`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const ordered = (map) => [...map].sort((a, b) => a[0] - b[0])
// For each difference the longest first rope, from all splits of these pieces
const splitsOf = (half) => {
  let ways = [[0, 0]]
  for (const p of half) ways = [...ways, ...ways.map(([d, a]) => [d + p, a + p]), ...ways.map(([d, a]) => [d - p, a])]
  const best = new Map()
  for (const [d, a] of ways) best.set(d, Math.max(best.get(d) ?? 0, a))
  return [ways.length, best]
}

export default {
  rank: 20025,
  title: 'Two ropes of the same length',
  known: ['tallest billboard'],
  also: ['two equal sums with leftovers', 'two disjoint subsets with equal sum', 'largest equal partition of some numbers'],
  level: 'hard',
  sections: ['hashing'],
  parts: { 'dp-grids': 'two-at-once' },
  tags: ['dynamic programming', 'hash map', 'meet in the middle'],
  topics: ['dp-knapsack'],
  about: 'A swing hangs on two ropes of the same length. Tie them together from old pieces, as long as possible, and leave over what does not fit.',

  task: [
    'You want to hang up a swing, and it needs two ropes of exactly the same length. In the shed there are some pieces of rope, and `pieces` says how many meters each one has.',
    'You may tie any pieces together, one behind the other, and a knot takes no length away. You must not cut a piece. Each piece goes into the first rope, into the second rope, or stays in the shed.',
    'Return the largest length both ropes can have at the same time. It is the length of one rope, not of both together. If no two ropes of the same length are possible, return 0.',
  ],
  call: {
    name: 'longestSwing',
    takes: { pieces: { type: 'int[]', label: 'Pieces of rope in meters', min: 1, max: 6000, least: 1, upTo: 22, most: 7 } },
    gives: 'int',
    valid: ({ pieces }) => (sum(pieces) > 6000 ? 'All pieces together have at most 6,000 meters.' : undefined),
  },
  examples: [
    { in: { pieces: [2, 4, 6, 3] }, out: 6, why: 'One rope is the piece of 6 meters, the other one is 2 + 4. The piece of 3 meters stays in the shed.' },
    { in: { pieces: [5, 4, 2, 4, 3] }, out: 9, why: '5 + 4 and 2 + 4 + 3. Here nothing is left over, and one rope has more knots than the other.' },
    { in: { pieces: [1, 3, 9] }, out: 0, why: 'Each piece is longer than all shorter ones together, so no two ropes are equal.' },
  ],
  limits: [
    { is: '1 to 22 pieces', so: 'Each piece has three possible places. That makes 3²² = 31 billion ways, too many to try. But half of the pieces has only 177,147.' },
    { is: 'All pieces together have at most 6,000 meters', so: 'One rope can be at most 6,000 meters longer than the other. So there are few differences, no matter how many ways there are.', met: ({ pieces }) => sum(pieces) > 5900 },
    { is: 'Each piece has at least 1 meter', so: 'There are no pieces of length 0, which would change nothing.' },
  ],
  hints: [
    'Tie the ropes piece by piece. Half of the work is done, and one rope is 7 meters longer than the other. Does it matter for the rest whether they have 20 and 13 meters or 50 and 43?',
    'Not for what is possible, but for the result. So which of these two states can you forget?',
    'Keep for each difference the best length of the shorter rope. A new piece goes to the longer rope, to the shorter rope, or nowhere. What happens to the difference and to the shorter rope each time?',
  ],
  asks: {
    views: { pieces: { type: 'row', label: 'pieces in the shed' }, first: { type: 'row', label: 'first rope', index: false }, second: { type: 'row', label: 'second rope', index: false } },
    *steps({ pieces }) {
      const draw = (say, a, b, tone) => ({ say, pieces: { cells: pieces, tone: { now: a, pair: b, gone: a.length ? upTo(pieces.length).filter((i) => !a.includes(i) && !b.includes(i)) : [] } }, first: { cells: a.map((i) => pieces[i]), tone: { [tone]: upTo(a.length) } }, second: { cells: b.map((i) => pieces[i]), tone: { [tone]: upTo(b.length) } } })
      yield draw('Four pieces of rope. Two ropes of the same length are wanted.', [], [], 'now')
      yield draw('4 + 3 and 6 have 7 and 6 meters. The swing would hang crooked.', [1, 3], [2], 'bad')
      yield draw('All four pieces together have 15 meters. That cannot be split evenly, so at least one piece stays over.', [], [], 'now')
      yield draw('2 + 4 and 6 have 6 meters each. The piece of 3 meters stays in the shed. Return 6.', [0, 1], [2], 'good')
    },
  },
  hidden: [
    { name: 'A single piece', in: { pieces: [6000] }, breaks: 'Two ropes need at least two pieces. With one there is nothing to hang up, so the answer is 0.' },
    { name: 'Two pieces alike', in: { pieces: [8, 8] }, breaks: 'Giving the length of both ropes together. One rope has 8 meters.' },
    { name: 'Three pieces alike', in: { pieces: [5, 5, 5] }, breaks: 'Insisting on using every piece. 15 meters cannot be split evenly here, but two of the pieces can.', catches: ['Ties in every piece'] },
    { name: 'One very long piece', in: { pieces: [3, 5, 40, 2] }, breaks: 'Beginning with the longest piece. It has no partner and has to stay in the shed.', catches: ['Gives the longest piece to the shorter rope'] },
    { name: 'Half of everything can be reached', in: { pieces: [10, 5, 10, 4] }, breaks: 'Looking for one rope of about half the total length. 10 + 4 = 14 meters would be one, but the other two pieces do not make a second one.', catches: ['Looks for a sum up to half'] },
    { name: 'The newer pair is the shorter one', in: { pieces: [2, 9, 5, 7] }, breaks: 'Writing into the map without looking. A later way can lead to the same difference with a shorter pair.', catches: ['Overwrites a longer pair', 'Adds the whole piece to the shorter rope'] },
    { name: 'Each twice as long', in: { pieces: [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048] }, breaks: 'Taking a rope that has no partner. All sums of these twelve pieces are different, so there are no two equal ropes.', catches: ['Looks for a sum up to half'] },
    { name: 'Largest size, by chance', size: 22, make: 'random', breaks: 'Trying all three places for each of 22 pieces.', catches: ['every-place'] },
    { name: 'Largest size, all alike', size: 22, make: (r, n) => ({ pieces: r.list(n, () => Math.floor(6000 / n)) }), want: ({ pieces }) => pieces[0] * (pieces.length >> 1), breaks: 'Using a piece twice. Then the ropes get longer than half of all pieces together.', catches: ['every-place', 'Reads the table it writes to'] },
    { name: 'One piece against all others', size: 22, make: (r, n) => { const rest = r.list(n - 1, () => r.int(1, Math.floor(3000 / (n - 1)))); return { pieces: [...rest, sum(rest)] } }, want: ({ pieces }) => pieces.at(-1), breaks: 'Dropping large differences too early. The last piece makes up for everything that the other rope has more.', catches: ['every-place'] },
    { name: 'An odd number of large pieces', size: 21, make: (r, n) => ({ pieces: r.list(n, () => 2 * r.int(Math.floor(2000 / n), Math.floor(3000 / n)) - 1) }), breaks: 'Ties in all pieces, although an odd number of odd lengths can never be split evenly.', catches: ['every-place', 'Ties in every piece'] },
    { name: 'Long and short pieces', size: 22, make: (r, n) => ({ pieces: r.list(n, (i) => (i < 4 ? r.int(600, 1200) : r.int(1, Math.floor(1100 / n)))) }), breaks: 'Going by the longest piece. The short ones are not enough to make up for a wrong pair of long ones.', catches: ['every-place', 'Gives the longest piece to the shorter rope'] },
  ],
  random: (r, n) => ({ pieces: r.ints(n ?? r.int(1, 7), 1, n ? Math.floor(6000 / n) : 9) }),
  worst: (n) => ({ pieces: upTo(n).map((i) => 1 + ((i * 7) % 9)) }),

  approaches: [
    {
      id: 'every-place',
      name: 'Try all three places for each piece',
      time: 'O(3ⁿ)', space: 'O(n)',
      cost: 'Each piece triples the number of ways. Ten pieces have 59,049 of them, 22 pieces have 31 billion.',
      idea: [
        'Go through the pieces one after the other. Each one stays in the shed, goes into the first rope, or goes into the second rope. Carry both lengths along.',
        'After the last piece compare the two lengths. If they are the same, this is a pair for the swing. Keep the longest one.',
      ],
      right: 'A pair of ropes is the same as a place for each piece. All possibilities for these places are tried, so the best pair is among them. Two ropes of length 0 are always possible, and then the answer is 0.',
      use: 'For up to about 13 pieces, or to check the other ways.',
      views: { pieces: { type: 'row', label: 'one color for each rope, pale: in the shed' } },
      *steps({ pieces }) {
        const n = pieces.length, out = []
        let best = 0, seen = 0, even = 0
        const draw = (at, say, vars, a, b, tone = {}) => ({ at, say, vars, pieces: { cells: pieces, tone: { now: a, pair: b, gone: a.length + b.length ? upTo(n).filter((i) => !a.includes(i) && !b.includes(i)) : [], ...tone } } })
        yield draw('begin', `Three places for each of ${many(n, 'piece')}: ${3 ** n} ways.`, {}, [], [])
        const place = (i, a, b) => {
          if (i < n) { place(i + 1, a, b); place(i + 1, [...a, i], b); place(i + 1, a, [...b, i]); return }
          seen++
          const x = sum(a.map((k) => pieces[k])), y = sum(b.map((k) => pieces[k]))
          if (x === y) even++
          const text = `Way ${seen}: ${meters(x)} and ${meters(y)}.`
          if (x === y && x > best) { best = x; out.push(draw('end', `${text} The same, and longer than any pair before.`, { best }, a, b)) } else if (seen < 4) out.push(draw('end', `${text} ${x === y ? 'The same, but there is no rope at all yet' : 'Not the same'}.`, { best }, a, b))
        }
        place(0, [], [])
        yield* out
        yield draw('begin', `${even} of ${seen} ways have two equal ropes. The longest ones have ${meters(best)}.`, { best }, [], [])
        return best
      },
      code: {
        python: `
def longest_swing(pieces):
    def place(i, first, second):
        if i == len(pieces):
            return first if first == second else 0         #@ end
        return max(
            place(i + 1, first, second),
            place(i + 1, first + pieces[i], second),
            place(i + 1, first, second + pieces[i]),
        )

    return place(0, 0, 0)                                  #@ begin
`,
        js: `
function longestSwing(pieces) {
  function place(i, first, second) {
    if (i === pieces.length) return first === second ? first : 0;   //@ end
    return Math.max(
      place(i + 1, first, second),
      place(i + 1, first + pieces[i], second),
      place(i + 1, first, second + pieces[i]),
    );
  }
  return place(0, 0, 0);                                   //@ begin
}
`,
        java: `
class Solution {
  static int longestSwing(int[] pieces) {
    return place(pieces, 0, 0, 0);                         //@ begin
  }

  static int place(int[] pieces, int i, int first, int second) {
    if (i == pieces.length) return first == second ? first : 0;   //@ end
    int shed = place(pieces, i + 1, first, second);
    int one = place(pieces, i + 1, first + pieces[i], second);
    int two = place(pieces, i + 1, first, second + pieces[i]);
    return Math.max(shed, Math.max(one, two));
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int place(const vector<int>& pieces, size_t i, int first, int second) {
  if (i == pieces.size()) return first == second ? first : 0;   //@ end
  int shed = place(pieces, i + 1, first, second);
  int one = place(pieces, i + 1, first + pieces[i], second);
  int two = place(pieces, i + 1, first, second + pieces[i]);
  return max(shed, max(one, two));
}

int longestSwing(const vector<int>& pieces) {
  return place(pieces, 0, 0, 0);                           //@ begin
}
`,
      },
    },
    {
      id: 'two-halves',
      name: 'Split the pieces into two halves',
      time: 'O(3^(n/2))', space: 'O(3^(n/2))',
      cost: 'For 22 pieces each half has 11 of them and 3¹¹ = 177,147 ways. Both halves together are 354,294 ways and not 31 billion.',
      idea: [
        'Make two heaps of pieces. For each heap alone try all ways, and note **how much longer** the first rope is than the second. This number can also be negative. Of all ways with the same difference keep the one with the longest first rope.',
        'Then put the halves together. If the first rope is 6 meters ahead in one half, the second rope must be 6 meters ahead in the other half. So look up the opposite number, and add both parts of the first rope.',
      ],
      right: 'Every way for all pieces is a way for the first heap and one for the second. The ropes are equal exactly when the two differences cancel out. For a fixed difference the parts do not depend on each other, so the longest part of each half gives the longest rope.',
      use: 'When there are few pieces but their lengths are huge, a million meters for example. A table by differences would be too large then.',
      views: { pieces: { type: 'row', label: 'two heaps of pieces' }, left: { type: 'map', label: 'first heap: lead of rope one, its length' }, right: { type: 'map', label: 'second heap: lead of rope one, its length' } },
      *steps({ pieces }) {
        const n = pieces.length, half = n >> 1, [a, left] = splitsOf(pieces.slice(0, half)), [b, right] = splitsOf(pieces.slice(half))
        const draw = (at, say, vars, l, r, tl = {}, tr = {}, tone = {}) => ({ at, say, vars, pieces: { cells: pieces, tone: { kept: upTo(half), pair: upTo(n).slice(half), ...tone } }, left: { pairs: l ? ordered(left) : [], tone: tl }, right: { pairs: r ? ordered(right) : [], tone: tr } })
        yield draw('halves', `The first heap has ${many(half, 'piece')}, the second one ${n - half}.`, {}, false, false)
        yield draw(['halves', 'keep'], `${many(a, 'way')} for the first heap, ${many(left.size, 'difference')}. Each one keeps the longest first rope.`, {}, true, false)
        yield draw(['halves', 'keep'], `${many(b, 'way')} for the second heap, ${many(right.size, 'difference')}.`, {}, true, true)
        let best = 0
        for (const [d, x] of left) {
          const y = right.get(-d), lead = d === 0 ? 'Both ropes equal' : `Rope ${d > 0 ? 'one' : 'two'} ${meters(Math.abs(d))} ahead`
          if (y !== undefined) best = Math.max(best, x + y)
          yield draw(y === undefined ? 'look' : ['look', 'join'], `${lead} in the first heap. ${y === undefined ? `The second heap has no way with ${-d}.` : `The second heap has a way with ${-d}: ${x} + ${y} = ${x + y}.`}`, { best }, true, true, { now: [d] }, y === undefined ? {} : { good: [-d] })
        }
        yield draw('end', `The longest pair of equal ropes has ${meters(best)}.`, { best }, true, true)
        return best
      },
      code: {
        python: `
def longest_swing(pieces):
    def splits(heap):
        ways = [(0, 0)]
        for p in heap:
            ways += [(d + p, a + p) for d, a in ways] + [(d - p, a) for d, a in ways]
        longest = {}
        for lead, first in ways:
            longest[lead] = max(longest.get(lead, 0), first)   #@ keep
        return longest

    half = len(pieces) // 2
    left, right = splits(pieces[:half]), splits(pieces[half:])   #@ halves
    best = 0
    for lead, first in left.items():
        if -lead in right:                                 #@ look
            best = max(best, first + right[-lead])         #@ join
    return best                                            #@ end
`,
        js: `
function longestSwing(pieces) {
  function splits(heap) {
    const ways = [[0, 0]];
    for (const p of heap) {
      const size = ways.length;
      for (let i = 0; i < size; i++) {
        const [lead, first] = ways[i];
        ways.push([lead + p, first + p], [lead - p, first]);
      }
    }
    const longest = new Map();
    for (const [lead, first] of ways) {
      longest.set(lead, Math.max(longest.get(lead) ?? 0, first));   //@ keep
    }
    return longest;
  }
  const half = pieces.length >> 1;
  const left = splits(pieces.slice(0, half)), right = splits(pieces.slice(half));   //@ halves
  let best = 0;
  for (const [lead, first] of left) {
    if (right.has(-lead)) {                                //@ look
      best = Math.max(best, first + right.get(-lead));     //@ join
    }
  }
  return best;                                             //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int longestSwing(int[] pieces) {
    int half = pieces.length / 2;
    Map<Integer, Integer> left = splits(pieces, 0, half);  //@ halves
    Map<Integer, Integer> right = splits(pieces, half, pieces.length);   //@ halves
    int best = 0;
    for (Map.Entry<Integer, Integer> way : left.entrySet()) {
      Integer other = right.get(-way.getKey());            //@ look
      if (other != null) {
        best = Math.max(best, way.getValue() + other);     //@ join
      }
    }
    return best;                                           //@ end
  }

  static Map<Integer, Integer> splits(int[] pieces, int from, int to) {
    List<int[]> ways = new ArrayList<>();
    ways.add(new int[] {0, 0});
    for (int k = from; k < to; k++) {
      int size = ways.size(), p = pieces[k];
      for (int i = 0; i < size; i++) {
        int[] way = ways.get(i);
        ways.add(new int[] {way[0] + p, way[1] + p});
        ways.add(new int[] {way[0] - p, way[1]});
      }
    }
    Map<Integer, Integer> longest = new HashMap<>();
    for (int[] way : ways) longest.merge(way[0], way[1], Math::max);   //@ keep
    return longest;
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

unordered_map<int, int> splits(const vector<int>& heap) {
  vector<pair<int, int>> ways = {{0, 0}};
  for (int p : heap) {
    size_t size = ways.size();
    for (size_t i = 0; i < size; i++) {
      auto [lead, first] = ways[i];
      ways.push_back({lead + p, first + p});
      ways.push_back({lead - p, first});
    }
  }
  unordered_map<int, int> longest;
  for (auto [lead, first] : ways) {
    longest[lead] = max(longest[lead], first);             //@ keep
  }
  return longest;
}

int longestSwing(const vector<int>& pieces) {
  auto middle = pieces.begin() + pieces.size() / 2;
  auto left = splits(vector<int>(pieces.begin(), middle));   //@ halves
  auto right = splits(vector<int>(middle, pieces.end()));   //@ halves
  int best = 0;
  for (auto [lead, first] : left) {
    auto other = right.find(-lead);                        //@ look
    if (other != right.end()) {
      best = max(best, first + other->second);             //@ join
    }
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'by-difference',
      name: 'Remember only the difference',
      time: 'O(n · S)', space: 'O(S)',
      cost: 'S is the length of all pieces together. For 22 pieces and 6,000 meters there are never more than 6,001 differences, so at most 132,000 steps.',
      growth: false,
      idea: [
        'Two unfinished pairs with the same difference have the same future: whatever evens out one of them evens out the other as well. So for each difference only the longer pair is worth keeping. Note the length of its **shorter** rope.',
        'A new piece p has three places. In the shed it changes nothing. On the longer rope the difference d grows to d + p, and the shorter rope stays as it is.',
        'On the shorter rope the difference becomes |d − p|. If p is smaller than d, the shorter rope grows by p. If it is larger, the ropes change roles, and the new shorter one is the old longer one: it grows by d. Both times that is the smaller one of the two numbers.',
      ],
      right: 'After each piece the map holds every difference that can be made so far, with the longest shorter rope for it. A new piece is tried in all three places for each old entry, and no other ways exist. A worse entry with the same difference can be dropped, because everything that follows adds the same to both. In the end the entry for the difference 0 is a pair of equal ropes, and the longest one.',
      use: 'The best way when the total length is moderate. The same thought helps whenever two things are built at the same time and only the distance between them counts.',
      views: { pieces: { type: 'row', label: 'pieces' }, best: { type: 'map', label: 'difference: length of the shorter rope' } },
      *steps({ pieces }) {
        const n = pieces.length
        let best = new Map([[0, 0]])
        const draw = (at, say, vars, tone, marks = {}) => ({ at, say, vars, pieces: { cells: pieces, tone }, best: { pairs: ordered(best), tone: marks } })
        yield draw('begin', 'No piece is used yet. Both ropes have length 0, and so has their difference.', {}, {}, { now: [0] })
        for (let i = 0; i < n; i++) {
          const p = pieces[i], tone = { now: [i], kept: upTo(i) }, d = best.has(p) ? p : Math.max(...best.keys()), s = best.get(d)
          yield draw(d ? ['piece', 'long', 'short'] : ['piece', 'long'], d === 0
            ? `Piece ${p}: both ropes are equal, so one of them gets it. Difference ${p}, and the shorter rope still has 0.`
            : `Piece ${p} at difference ${d}. On the longer rope: ${d + p}, and the shorter keeps ${s}. On the shorter one: ${Math.abs(d - p)}, and the shorter has ${s} + ${Math.min(d, p)} = ${s + Math.min(d, p)}.`, { p }, tone, { now: [d] })
          const next = new Map(best), hit = new Set()
          for (const [diff, short] of best) for (const [to, len] of [[diff + p, short], [Math.abs(diff - p), short + Math.min(diff, p)]]) if (!next.has(to) || next.get(to) < len) { next.set(to, len); hit.add(to) }
          best = next
          yield draw('next', `The same for every old difference, and the longer pair stays. ${hit.size === 1 ? '1 entry is' : `${hit.size} entries are`} new or better. Equal ropes so far: ${best.get(0)}.`, { p }, tone, { good: [...hit] })
        }
        yield draw('end', `Difference 0 stands at ${best.get(0)}. ${best.get(0) ? `So both ropes can have ${meters(best.get(0))}` : 'So no two equal ropes are possible'}.`, {}, {}, { good: [0] })
        return best.get(0)
      },
      code: {
        python: `
def longest_swing(pieces):
    shorter = {0: 0}                                       #@ begin
    for p in pieces:                                       #@ piece
        after = dict(shorter)
        for d, s in shorter.items():
            after[d + p] = max(after.get(d + p, 0), s)     #@ long
            rest = abs(d - p)
            after[rest] = max(after.get(rest, 0), s + min(d, p))   #@ short
        shorter = after                                    #@ next
    return shorter[0]                                      #@ end
`,
        js: `
function longestSwing(pieces) {
  let shorter = new Map([[0, 0]]);                         //@ begin
  for (const p of pieces) {                                //@ piece
    const after = new Map(shorter);
    for (const [d, s] of shorter) {
      after.set(d + p, Math.max(after.get(d + p) ?? 0, s));   //@ long
      const rest = Math.abs(d - p);
      after.set(rest, Math.max(after.get(rest) ?? 0, s + Math.min(d, p)));   //@ short
    }
    shorter = after;                                       //@ next
  }
  return shorter.get(0);                                   //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static int longestSwing(int[] pieces) {
    Map<Integer, Integer> shorter = new HashMap<>();
    shorter.put(0, 0);                                     //@ begin
    for (int p : pieces) {                                 //@ piece
      Map<Integer, Integer> after = new HashMap<>(shorter);
      for (Map.Entry<Integer, Integer> pair : shorter.entrySet()) {
        int d = pair.getKey(), s = pair.getValue();
        after.merge(d + p, s, Math::max);                  //@ long
        after.merge(Math.abs(d - p), s + Math.min(d, p), Math::max);   //@ short
      }
      shorter = after;                                     //@ next
    }
    return shorter.get(0);                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <unordered_map>
#include <vector>
using namespace std;

int longestSwing(const vector<int>& pieces) {
  unordered_map<int, int> shorter;
  shorter[0] = 0;                                          //@ begin
  for (int p : pieces) {                                   //@ piece
    unordered_map<int, int> after = shorter;
    for (auto [d, s] : shorter) {
      after[d + p] = max(after[d + p], s);                 //@ long
      int rest = abs(d - p);
      after[rest] = max(after[rest], s + min(d, p));       //@ short
    }
    shorter = after;                                       //@ next
  }
  return shorter[0];                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks for a sum up to half',
      js: `
function longestSwing(pieces) {
  const total = pieces.reduce((a, b) => a + b, 0);
  let sums = new Set([0]);
  for (const p of pieces) sums = new Set([...sums, ...[...sums].map((s) => s + p)]);
  return Math.max(...[...sums].filter((s) => 2 * s <= total));
}
`,
    },
    { name: 'Ties in every piece', js: wrongWith({ copy: 'new Map()', out: 'shorter.get(0) ?? 0' }) },
    { name: 'Adds the whole piece to the shorter rope', js: wrongWith({ gain: 's + p' }) },
    { name: 'Overwrites a longer pair', js: wrongWith({ keep: 'after.set(d, s)' }) },
    {
      name: 'Reads the table it writes to',
      js: `
function longestSwing(pieces) {
  const total = pieces.reduce((a, b) => a + b, 0);
  const shorter = new Array(total + 1).fill(-1);
  shorter[0] = 0;
  for (const p of pieces) {
    for (let d = total; d >= 0; d--) {
      if (shorter[d] < 0) continue;
      if (d + p <= total) shorter[d + p] = Math.max(shorter[d + p], shorter[d]);
      const rest = Math.abs(d - p);
      shorter[rest] = Math.max(shorter[rest], shorter[d] + Math.min(d, p));
    }
  }
  return shorter[0];
}
`,
    },
    {
      name: 'Gives the longest piece to the shorter rope',
      js: `
function longestSwing(pieces) {
  let long = 0, short = 0, best = 0;
  for (const p of [...pieces].sort((a, b) => b - a)) {
    short += p;
    if (short > long) [long, short] = [short, long];
    if (long === short) best = long;
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Aiming at half of everything', text: 'One rope of almost half the total length is easy to find. But the other rope has to be made from the rest, and it must have the same length. What is left over is the third part of this question.', wrong: 'Looks for a sum up to half', shows: { pieces: [3, 4, 8] } },
    { title: 'Using all pieces', text: 'If each old entry is replaced, no piece ever stays in the shed. Copy the map first, then the old differences live on.', wrong: 'Ties in every piece', shows: { pieces: [6, 2, 6] } },
    { title: 'Adding too much to the shorter rope', text: 'If the piece is longer than the difference, the shorter rope becomes the longer one. The new shorter rope is the old longer one, so only the difference is added, not the whole piece.', wrong: 'Adds the whole piece to the shorter rope', shows: { pieces: [3, 5, 2] } },
    { title: 'One row, filled from the large end', text: 'With a bag this trick is safe, because every step goes to a larger number. Here a step can also lead to a smaller difference, and there the same piece is met again and tied in twice. Write into a new map.', wrong: 'Reads the table it writes to', shows: { pieces: [6, 2, 4] } },
    { title: 'Writing without comparing', text: 'The same difference can be reached in several ways. Keep the longer pair, also when the shorter one comes later.', wrong: 'Overwrites a longer pair', shows: { pieces: [4, 10, 6, 2] } },
  ],
  questions: [
    { q: 'Why not a table over both lengths?', a: 'It would work, but it has a cell for each pair of lengths up to half of the total: 3,000 times 3,000 cells for each piece. The difference alone says the same about the future, and that is one row.' },
    { q: 'Which pieces belong to which rope?', a: 'Keep the maps of all rounds. Begin at the difference 0 after the last piece and ask for each piece which old entry it came from: the same one, one with a longer, or one with a smaller difference. That tells you its place.' },
    { q: 'Can some differences be thrown away early?', a: 'Yes. If one rope is further ahead than all remaining pieces together, the other one never catches up. Dropping these entries makes the map smaller, but it is not needed here.' },
    { q: 'What if three ropes were needed?', a: 'Then two differences are needed, the second rope to the first and the third rope to the first. The map gets a pair of numbers as its key and becomes much larger.' },
  ],
  related: ['split-into-two-equal-sums', 'two-groups-of-equal-size-with-the-closest-sums'],
}

// The map of the last way, with one mistake in it
function wrongWith({ copy = 'new Map(shorter)', gain = 's + Math.min(d, p)', keep = 'after.set(d, Math.max(after.get(d) ?? 0, s))', out = 'shorter.get(0)' }) {
  return `
function longestSwing(pieces) {
  let shorter = new Map([[0, 0]]);
  for (const p of pieces) {
    const after = ${copy};
    const put = (d, s) => ${keep};
    for (const [d, s] of shorter) {
      put(d + p, s);
      put(Math.abs(d - p), ${gain});
    }
    shorter = after;
  }
  return ${out};
}
`
}
