const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
// How far the wheel of each colour stands after 0, 1, 2 … beads
function wheelsOf(beads) {
  const kinds = [...new Set(beads)], all = [kinds.map(() => 0)]
  for (const bead of beads) all.push(all.at(-1).map((w, i) => (kinds[i] === bead ? (w + 1) % 3 : w)))
  return { kinds, all }
}
// Small numbers for the picture that look rolled: rolled again until different wheels have different marks.
function marksOf(beads) {
  const { kinds, all } = wheelsOf(beads), pictures = new Set(all.map((w) => w.join())).size
  for (let t = 1; ; t++) {
    const number = kinds.map((_, i) => 31 + (((i + 3) * (i + 1) * 193 + i * 71 + 58) * t) % 367), marks = all.map((w) => w.reduce((sum, x, i) => sum + x * number[i], 0))
    if (new Set(marks).size === pictures && new Set(number).size === kinds.length) return { kinds, all, number, marks }
  }
}

export default {
  rank: 2017,
  title: 'Stretches in which each value occurs exactly three times',
  also: ['subarrays where every element appears exactly three times', 'triple counts', 'hash of counts modulo 3'],
  level: 'very hard',
  sections: ['sliding-window', 'arrays'],
  parts: { hashing: 'random-fingerprints', 'sliding-window': 'count-subarrays' },
  tags: ['randomness', 'hash map', 'prefix sums', 'sliding window'],
  topics: ['hash-tables', 'arrays'],
  about: 'Count the pieces of a string of beads in which every colour that occurs is there exactly three times, not twice and not six times.',

  task: [
    'Glass beads of different colours hang on a long string. `beads` holds the number of the colour of each bead, from left to right.',
    'You may cut out one piece of neighbouring beads. It is good for a pattern in threes if every colour that occurs in it occurs **exactly three times**. Colours that do not occur in the piece play no part.',
    'Return how many such pieces there are. Two pieces are different if they begin or end at different places. An empty piece does not count.',
  ],
  call: {
    name: 'piecesInThrees',
    takes: { beads: { type: 'int[]', label: 'Colours', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 9 } },
    gives: 'long',
  },
  examples: [
    { in: { beads: [5, 5, 5, 2, 5, 2, 2, 5, 5] }, out: 4, why: 'The first three beads are three times 5. The other pieces are the beads 1 to 6, 2 to 7 and 3 to 8, each with three 5 and three 2. The whole string has six times 5, so it does not count.' },
    { in: { beads: [4, 4, 4, 4, 4, 4] }, out: 4, why: 'Any three neighbours fit. All six together do not: 4 is there six times.' },
    { in: { beads: [8, 1, 8, 1, 8] }, out: 0, why: 'There are three 8, but a piece that holds them all also holds 1 twice.' },
  ],
  limits: [
    { is: '1 to 200,000 beads', so: 'There are 20 billion pieces. More than 2.2 billion of them can be good, and that is too much for a signed number of 32 bits.' },
    { is: 'Colours from 1 to 1,000,000,000', so: 'A list with one place for each possible colour would be too long, so a map has to hold what you note about them.' },
  ],
  hints: [
    'Split the demand in two: the count of each colour can be divided by three, and no colour comes more than three times. Each half has a way of its own.',
    'For the first half, note for each colour how many beads have come so far, but only the remainder by three. Between two moments with the same remainders each colour came 0, 3, 6 … times.',
    'All remainders together are too much to compare. Press them into one number with random numbers, count in a map how often each came, and let a window take out the beginnings that are too far back.',
  ],
  asks: {
    views: { beads: { type: 'row', label: 'beads' } },
    *steps({ beads }) {
      const draw = (say, tone = {}, span = {}) => ({ say, beads: { cells: beads, tone, span } })
      yield draw('Nine beads on a string, in the colours 5 and 2.')
      yield draw('Three times 5 and nothing else. This piece is good.', { good: [0, 1, 2] }, { piece: [0, 2] })
      yield draw('Six beads in two colours, but four times 5 and twice 2. That is not good.', { bad: [0, 1, 2, 4] }, { piece: [0, 5] })
      yield draw('One bead further, each colour is there three times. Good.', { good: range(1, 7) }, { piece: [1, 6] })
      yield draw('The same goes for the next two pieces, 2 to 7 and 3 to 8.', { good: range(2, 9) }, { one: [2, 7], two: [3, 8] })
      yield draw('The whole string has three 2, but six 5. Six is not three, so the answer stays 4.', { bad: [0, 1, 2, 4, 7, 8] }, { all: [0, 8] })
    },
  },
  hidden: [
    { name: 'One bead', in: { beads: [6] }, breaks: 'Counting the empty piece. One bead has no piece in threes, so the answer is 0.' },
    { name: 'Nine of one colour', in: { beads: [3, 3, 3, 3, 3, 3, 3, 3, 3] }, breaks: 'Asking only whether the count can be divided by three. Pieces of six and nine beads do not count, which leaves 7.', catches: ['Counts six and nine times as well', 'Begins anew at the fourth bead'] },
    { name: 'Good from the first bead on', in: { beads: [1, 2, 2, 1, 1, 2] }, breaks: 'A map without an entry for the beginning. The only good piece starts with the first bead.', catches: ['Forgets the pieces from the first bead on'] },
    { name: 'The right number of beads', in: { beads: [1, 1, 2, 2, 2, 2] }, breaks: 'Comparing the length with three times the number of colours. Six beads in two colours can also be two and four.', catches: ['Asks only for three beads per colour on average'] },
    { name: 'Colours that add up', in: { beads: [3, 1, 2, 3, 3, 3] }, breaks: 'Taking the colours themselves in place of random numbers. 1 and 2 add up to 3, and a piece with 1, 2, 3 and 3 looks good.', catches: ['Adds the colours themselves'] },
    { name: 'A fourth bead in between', in: { beads: [7, 7, 9, 7, 7, 9, 9, 7] }, breaks: 'Throwing everything away when a colour comes the fourth time. The piece from place 1 to 6 begins before that bead.', catches: ['Begins anew at the fourth bead'] },
    { name: 'The largest colours', in: { beads: [1000000000, 999999999, 1000000000, 999999999, 999999999, 1000000000, 1] }, breaks: 'Keeping the counts in an array with a cell for each colour up to the largest one. That is more memory than there is.', catches: ['Forgets the pieces from the first bead on'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Walking on from each start until a colour comes the fourth time. With tens of thousands of colours that takes thousands of steps.', catches: ['every-start'] },
    { name: 'Largest size, one colour', size: 200000, make: (r, n) => ({ beads: Array(n).fill(1000000000) }), want: ({ beads }) => Math.max(0, beads.length - 2), breaks: 'A window that never closes. All pieces of 3, 6, 9 … beads would count, more than 6 billion.', catches: ['Counts six and nine times as well'] },
    { name: 'Largest size, three colours in turns', size: 200000, make: (r, n) => ({ beads: range(0, n).map((i) => 1 + (i % 3)) }), want: ({ beads }) => Math.max(0, beads.length - 8), breaks: 'Keeping beginnings in the map after they have left the window. The same remainders come back every nine beads.', catches: ['Counts six and nine times as well'] },
    { name: 'Largest size, threes side by side', size: 200000, make: (r, n) => { const colours = r.shuffle(range(1, Math.ceil(n / 3) + 1)); return { beads: range(0, n).map((i) => colours[Math.floor(i / 3)]) } }, want: ({ beads }) => { const k = Math.floor(beads.length / 3); return (k * (k + 1)) / 2 }, breaks: 'Counting in 32 bits. There are 2,222,211,111 good pieces. And from each start the walk goes on to the end.', catches: ['every-start', 'Counts in 32 bits'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 9), beads = []
    // Groups of a few colours, each three times and mixed, so that there is something to find
    while (beads.length < size) { const few = r.ints(r.int(1, n ? 5 : 2), 1, n ? Math.ceil(n / 4) : 3); beads.push(...r.shuffle([...few, ...few, ...few])) }
    beads.length = size
    if (!n && r.chance(0.5)) beads[r.int(0, size - 1)] = r.int(1, 3)
    return { beads }
  },
  worst: (n) => ({ beads: range(0, n).map((i) => Math.floor(i / 3) + 1) }),

  approaches: [
    {
      id: 'every-start',
      name: 'Walk from each start and count the colours',
      time: 'O(n²)', space: 'O(n)',
      cost: 'From each of n starts the walk goes on until a colour comes the fourth time. If no colour has four beads, it goes on to the end: 20 billion steps for 200,000 beads.',
      idea: [
        'Begin at every bead once and take in one bead after the other. Count how often each colour has come, and how many colours are at three.',
        'The piece is good whenever all colours in it are at three. As soon as one comes the fourth time, this start is done, for its count can only grow.',
      ],
      right: 'Every piece without a fourth bead of a colour is looked at, and only those can be good. The number of colours at three equals the number of all colours exactly when none of them is at one or two.',
      use: 'For short strings. It is also the check for the quick way, which rests on chance.',
      views: { beads: { type: 'row', label: 'beads' }, count: { type: 'map', label: 'colour → how often in this walk' } },
      *steps({ beads }) {
        let pieces = 0
        yield { at: 'begin', say: 'Try each bead as the first one of a piece.', vars: { pieces }, beads: { cells: beads }, count: { pairs: [] } }
        for (const left of range(0, beads.length)) {
          const count = new Map(), ends = []
          let threes = 0, r = left
          for (; r < beads.length && (count.get(beads[r]) ?? 0) < 3; r++) { const k = (count.get(beads[r]) ?? 0) + 1; count.set(beads[r], k); if (k === 3) threes++; if (threes === count.size) ends.push(r) }
          pieces += ends.length
          yield {
            at: ['start', 'walk', ...(ends.length ? ['found'] : [])], vars: { left, threes, pieces },
            say: `From bead ${left} ${r < beads.length ? `to ${r - 1}, then the fourth ${beads[r]} ends the walk` : 'to the end of the string'}. ${ends.length ? `All colours are at three at bead ${join(ends)}.` : 'Never are all colours at three.'}`,
            beads: { cells: beads, at: { left }, span: { walk: [left, r - 1] }, tone: { good: ends, ...(r < beads.length ? { bad: [r] } : {}) } }, count: { pairs: [...count] },
          }
        }
        yield { at: 'end', say: `All starts have been tried. That makes ${pieces}.`, vars: { pieces }, beads: { cells: beads }, count: { pairs: [] } }
        return pieces
      },
      code: {
        python: `
def pieces_in_threes(beads):
    pieces = 0                                     #@ begin
    for left in range(len(beads)):
        count, threes = {}, 0                      #@ start
        for r in range(left, len(beads)):          #@ walk
            k = count.get(beads[r], 0) + 1         #@ walk
            if k > 3:                              #@ walk
                break
            count[beads[r]] = k                    #@ walk
            if k == 3:                             #@ walk
                threes += 1
            if threes == len(count):
                pieces += 1                        #@ found
    return pieces                                  #@ end
`,
        js: `
function piecesInThrees(beads) {
  let pieces = 0;                                  //@ begin
  for (let left = 0; left < beads.length; left++) {
    const count = new Map();                       //@ start
    let threes = 0;                                //@ start
    for (let r = left; r < beads.length; r++) {    //@ walk
      const k = (count.get(beads[r]) ?? 0) + 1;    //@ walk
      if (k > 3) break;                            //@ walk
      count.set(beads[r], k);                      //@ walk
      if (k === 3) threes++;                       //@ walk
      if (threes === count.size) pieces++;         //@ found
    }
  }
  return pieces;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long piecesInThrees(int[] beads) {
    long pieces = 0;                               //@ begin
    for (int left = 0; left < beads.length; left++) {
      Map<Integer, Integer> count = new HashMap<>();       //@ start
      int threes = 0;                              //@ start
      for (int r = left; r < beads.length; r++) {  //@ walk
        int k = count.getOrDefault(beads[r], 0) + 1;       //@ walk
        if (k > 3) break;                          //@ walk
        count.put(beads[r], k);                    //@ walk
        if (k == 3) threes++;                      //@ walk
        if (threes == count.size()) pieces++;      //@ found
      }
    }
    return pieces;                                 //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long piecesInThrees(const vector<int>& beads) {
  long long pieces = 0;                            //@ begin
  for (int left = 0; left < (int)beads.size(); left++) {
    unordered_map<int, int> count;                 //@ start
    int threes = 0;                                //@ start
    for (int r = left; r < (int)beads.size(); r++) {       //@ walk
      int k = ++count[beads[r]];                   //@ walk
      if (k > 3) break;                            //@ walk
      if (k == 3) threes++;                        //@ walk
      if (threes == (int)count.size()) pieces++;   //@ found
    }
  }
  return pieces;                                   //@ end
}
`,
      },
    },
    {
      id: 'wheels-and-window',
      name: 'A fingerprint of the remainders and a window',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each bead turns one wheel and looks into the map twice, and each beginning leaves the map at most once. That is about a million steps for 200,000 beads.',
      idea: [
        'Give each colour a wheel with the positions 0, 1 and 2. Each bead turns the wheel of its colour by one, and after 2 comes 0. If all wheels stand alike at two moments, each colour came 0, 3, 6 … times in between.',
        'One number stands for all wheels: every colour has a large random number, and the mark is the sum of position times number. A bead adds its number once, and when its wheel goes back to 0, twice the number is taken away.',
        'A map counts how often each mark came among the possible beginnings. To keep out six and nine times, a window holds at most three beads of each colour. At the fourth, all beginnings up to the first of the four leave the map.',
      ],
      right: 'A piece is good exactly when every count in it can be divided by three and none is above three. Equal marks at its beginning and behind its end stand for the first half, and the window for the second: it holds just those beginnings from which no colour comes four times. What is counted at a bead are all good pieces that end there. Two different pictures of the wheels have the same mark only if a random number hits one of at most two values out of 2⁵² or more.',
      use: 'When counts have to match in all kinds at once. With two positions in place of three it finds even counts, and without the window the counts that can be divided.',
      views: { beads: { type: 'row', label: 'beads' }, wheels: { type: 'grid', label: 'wheel of each colour after 0, 1, 2 … beads' } },
      *steps({ beads }) {
        const n = beads.length, { kinds, all, number, marks } = marksOf(beads), places = new Map()
        let left = 0, pieces = 0, known = 1
        const draw = (r, tone = {}, span) => ({
          beads: { cells: beads, ...(r >= 0 && r < n ? { at: { r } } : {}), span: span ?? (r >= left && r < n ? { window: [left, r] } : {}), tone: tone.beads ?? {} },
          wheels: { top: range(0, n + 1), left: [...kinds.map((kind) => `${kind}`), 'mark'], rows: [...kinds.map((_, k) => all.map((w, i) => (i < known ? w[k] : ''))), marks.map((m, i) => (i < known ? m : ''))], tone: { gone: range(0, left).flatMap((i) => range(0, kinds.length + 1).map((k) => [k, i])), ...tone.wheels } },
        })
        const column = (i) => range(0, kinds.length + 1).map((k) => [k, i])
        yield { at: 'begin', say: `All wheels begin at 0, and so does the mark. In this drawing ${join(kinds.slice(0, 3).map((kind, k) => `${kind} has the number ${number[k]}`))}.`, vars: { left, pieces }, ...draw(-1, { wheels: { now: column(0) } }) }
        for (const r of range(0, n)) {
          const colour = beads[r], k = kinds.indexOf(colour), fresh = !places.has(colour), seen = places.get(colour) ?? [], wheel = all[r + 1][k]
          places.set(colour, [...seen, r])
          known = r + 2
          const first = seen.length >= 3 ? seen.at(-3) + 1 : 0, drop = first > left
          const turn = `${colour} turns its wheel ${wheel ? `to ${wheel}: ${marks[r]} + ${number[k]} = ${marks[r + 1]}` : `back to 0: ${marks[r]} − 2 · ${number[k]} = ${marks[r + 1]}`}.`
          if (drop) {
            const four = [...seen.slice(-3), r]
            left = first
            yield { at: [...(fresh ? ['roll'] : []), 'turn', 'drop'], say: `${turn} This would be a fourth ${colour} in the window, so a piece can begin only behind the one at place ${first - 1}.`, vars: { left, pieces }, ...draw(r, { beads: { bad: four }, wheels: { now: [[k, r + 1], [kinds.length, r + 1]] } }) }
          } else yield { at: [...(fresh ? ['roll'] : []), 'turn'], say: turn, vars: { left, pieces }, ...draw(r, { beads: { now: [r] }, wheels: { now: [[k, r + 1], [kinds.length, r + 1]] } }) }
          const same = range(left, r + 1).filter((i) => marks[i] === marks[r + 1]), away = range(0, left).filter((i) => marks[i] === marks[r + 1])
          pieces += same.length
          const spans = same.length ? Object.fromEntries(same.slice(-2).map((i, j) => [same.length > 1 ? `piece ${j + 1}` : 'piece', [i, r]])) : undefined
          if (same.length || away.length || r === n - 1) yield { at: ['count', 'keep'], say: same.length ? `The mark ${marks[r + 1]} came after ${join(same)} ${same.length === 1 && same[0] === 1 ? 'bead' : 'beads'} too. So ${same.length === 1 ? `the piece from bead ${same[0]} to ${r} is good` : `${same.length} good pieces end at bead ${r}`}.${away.length ? ` The one after ${join(away)} has left the window.` : ''}` : away.length ? `The mark ${marks[r + 1]} came after ${join(away)} ${away.length === 1 && away[0] === 1 ? 'bead' : 'beads'}, but that beginning has left the window. Nothing to count.` : `The mark ${marks[r + 1]} is not there yet. No good piece ends here.`, vars: { left, pieces }, ...draw(r, { beads: same.length ? { good: range(same[0], r + 1) } : {}, wheels: same.length ? { good: [...same, r + 1].flatMap(column) } : { bad: [...away, r + 1].map((i) => [kinds.length, i]) } }, spans) }
          else yield { at: ['count', 'keep'], say: `No beginning in the window has the mark ${marks[r + 1]}. Keep it for later.`, vars: { left, pieces }, ...draw(r, { wheels: { pair: [[kinds.length, r + 1]] } }) }
        }
        yield { at: 'end', say: `The string is done. There ${pieces === 1 ? 'is 1 good piece' : `are ${pieces} good pieces`}.`, vars: { left, pieces }, ...draw(-1) }
        return pieces
      },
      code: {
        python: `
import random

def pieces_in_threes(beads):
    number, places = {}, {}                        #@ begin
    marks, many = [0], {0: 1}                      #@ begin
    left = mark = pieces = 0                       #@ begin
    for r, colour in enumerate(beads):
        if colour not in number:
            number[colour] = random.getrandbits(64)        #@ roll
            places[colour] = []                    #@ roll
        seen = places[colour]
        seen.append(r)                             #@ turn
        mark += number[colour] if len(seen) % 3 else -2 * number[colour]   #@ turn
        first = seen[-4] + 1 if len(seen) > 3 else 0
        while left < first:
            many[marks[left]] -= 1                 #@ drop
            left += 1                              #@ drop
        pieces += many.get(mark, 0)                #@ count
        marks.append(mark)                         #@ keep
        many[mark] = many.get(mark, 0) + 1         #@ keep
    return pieces                                  #@ end
`,
        js: `
const LIMIT = 2 ** 52;

function piecesInThrees(beads) {
  const number = new Map(), places = new Map();    //@ begin
  const marks = [0], many = new Map([[0, 1]]);     //@ begin
  let left = 0, mark = 0, pieces = 0;              //@ begin
  for (let r = 0; r < beads.length; r++) {
    const colour = beads[r];
    if (!number.has(colour)) {
      number.set(colour, Math.floor(Math.random() * LIMIT));       //@ roll
      places.set(colour, []);                      //@ roll
    }
    const seen = places.get(colour);
    seen.push(r);                                  //@ turn
    const change = seen.length % 3 ? number.get(colour) : -2 * number.get(colour);     //@ turn
    mark = ((mark + change) % LIMIT + LIMIT) % LIMIT;      //@ turn
    const first = seen.length > 3 ? seen[seen.length - 4] + 1 : 0;
    while (left < first) {
      many.set(marks[left], many.get(marks[left]) - 1);    //@ drop
      left++;                                      //@ drop
    }
    pieces += many.get(mark) ?? 0;                 //@ count
    marks.push(mark);                              //@ keep
    many.set(mark, (many.get(mark) ?? 0) + 1);     //@ keep
  }
  return pieces;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long piecesInThrees(int[] beads) {
    SplittableRandom random = new SplittableRandom();
    Map<Integer, Long> number = new HashMap<>();   //@ begin
    Map<Integer, List<Integer>> places = new HashMap<>();          //@ begin
    Map<Long, Integer> many = new HashMap<>();     //@ begin
    long[] marks = new long[beads.length + 1];     //@ begin
    many.put(0L, 1);                               //@ begin
    long mark = 0, pieces = 0;                     //@ begin
    int left = 0;                                  //@ begin
    for (int r = 0; r < beads.length; r++) {
      int colour = beads[r];
      if (!number.containsKey(colour)) {
        number.put(colour, random.nextLong());     //@ roll
        places.put(colour, new ArrayList<>());     //@ roll
      }
      List<Integer> seen = places.get(colour);
      seen.add(r);                                 //@ turn
      long own = number.get(colour);               //@ turn
      mark += seen.size() % 3 != 0 ? own : -2 * own;       //@ turn
      int first = seen.size() > 3 ? seen.get(seen.size() - 4) + 1 : 0;
      while (left < first) {
        many.merge(marks[left], -1, Integer::sum); //@ drop
        left++;                                    //@ drop
      }
      pieces += many.getOrDefault(mark, 0);        //@ count
      marks[r + 1] = mark;                         //@ keep
      many.merge(mark, 1, Integer::sum);           //@ keep
    }
    return pieces;                                 //@ end
  }
}
`,
        cpp: `
#include <cstdint>
#include <random>
#include <unordered_map>
#include <vector>
using namespace std;

long long piecesInThrees(const vector<int>& beads) {
  mt19937_64 random(random_device{}());
  unordered_map<int, uint64_t> number;             //@ begin
  unordered_map<int, vector<int>> places;          //@ begin
  unordered_map<uint64_t, int> many = {{0, 1}};    //@ begin
  vector<uint64_t> marks = {0};                    //@ begin
  uint64_t mark = 0;                               //@ begin
  long long pieces = 0;                            //@ begin
  int left = 0;                                    //@ begin
  for (int r = 0; r < (int)beads.size(); r++) {
    int colour = beads[r];
    if (!number.count(colour)) {
      number[colour] = random();                   //@ roll
    }
    vector<int>& seen = places[colour];
    seen.push_back(r);                             //@ turn
    uint64_t own = number[colour];                 //@ turn
    mark = seen.size() % 3 ? mark + own : mark - 2 * own;  //@ turn
    int first = seen.size() > 3 ? seen[seen.size() - 4] + 1 : 0;
    while (left < first) {
      many[marks[left]]--;                         //@ drop
      left++;                                      //@ drop
    }
    pieces += many[mark];                          //@ count
    marks.push_back(mark);                         //@ keep
    many[mark]++;                                  //@ keep
  }
  return pieces;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts six and nine times as well',
      js: `
function piecesInThrees(beads) {
  const number = new Map(), count = new Map(), many = new Map([[0, 1]]), LIMIT = 2 ** 52;
  let mark = 0, pieces = 0;
  for (const colour of beads) {
    if (!number.has(colour)) number.set(colour, Math.floor(Math.random() * LIMIT));
    const k = (count.get(colour) ?? 0) + 1;
    count.set(colour, k);
    const change = k % 3 ? number.get(colour) : -2 * number.get(colour);
    mark = ((mark + change) % LIMIT + LIMIT) % LIMIT;
    pieces += many.get(mark) ?? 0;
    many.set(mark, (many.get(mark) ?? 0) + 1);
  }
  return pieces;
}
`,
    },
    {
      name: 'Asks only for three beads per colour on average',
      js: `
function piecesInThrees(beads) {
  let pieces = 0;
  for (let left = 0; left < beads.length; left++) {
    const colours = new Set();
    for (let r = left; r < beads.length; r++) {
      colours.add(beads[r]);
      if (r - left + 1 === 3 * colours.size) pieces++;
    }
  }
  return pieces;
}
`,
    },
    {
      name: 'Adds the colours themselves',
      js: `
function piecesInThrees(beads) {
  const places = new Map(), marks = [0], many = new Map([[0, 1]]);
  let left = 0, mark = 0, pieces = 0;
  for (let r = 0; r < beads.length; r++) {
    const colour = beads[r];
    if (!places.has(colour)) places.set(colour, []);
    const seen = places.get(colour);
    seen.push(r);
    mark += seen.length % 3 ? colour : -2 * colour;
    const first = seen.length > 3 ? seen[seen.length - 4] + 1 : 0;
    for (; left < first; left++) many.set(marks[left], many.get(marks[left]) - 1);
    pieces += many.get(mark) ?? 0;
    marks.push(mark);
    many.set(mark, (many.get(mark) ?? 0) + 1);
  }
  return pieces;
}
`,
    },
    {
      name: 'Begins anew at the fourth bead',
      js: `
function piecesInThrees(beads) {
  let count = new Map(), marks = new Map([['', 1]]), pieces = 0;
  for (const colour of beads) {
    if (count.get(colour) === 3) {
      count = new Map();
      marks = new Map([['', 1]]);
    }
    count.set(colour, (count.get(colour) ?? 0) + 1);
    const mark = [...count].filter(([, k]) => k % 3).map(([c, k]) => c + ':' + k).sort().join(' ');
    pieces += marks.get(mark) ?? 0;
    marks.set(mark, (marks.get(mark) ?? 0) + 1);
  }
  return pieces;
}
`,
    },
    {
      name: 'Forgets the pieces from the first bead on',
      js: `
function piecesInThrees(beads) {
  const number = new Map(), places = new Map(), marks = [0], many = new Map([[0, 0]]), LIMIT = 2 ** 52;
  let left = 0, mark = 0, pieces = 0;
  for (let r = 0; r < beads.length; r++) {
    const colour = beads[r];
    if (!number.has(colour)) {
      number.set(colour, Math.floor(Math.random() * LIMIT));
      places.set(colour, []);
    }
    const seen = places.get(colour);
    seen.push(r);
    const change = seen.length % 3 ? number.get(colour) : -2 * number.get(colour);
    mark = ((mark + change) % LIMIT + LIMIT) % LIMIT;
    const first = seen.length > 3 ? seen[seen.length - 4] + 1 : 0;
    for (; left < first; left++) if (left) many.set(marks[left], many.get(marks[left]) - 1);
    pieces += many.get(mark) ?? 0;
    marks.push(mark);
    many.set(mark, (many.get(mark) ?? 0) + 1);
  }
  return pieces;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      why: 'More than 2,147,483,647 good pieces need nearly all of the 200,000 beads in threes side by side.',
      js: `
function piecesInThrees(beads) {
  const number = new Map(), places = new Map(), marks = [0], many = new Map([[0, 1]]), LIMIT = 2 ** 52;
  let left = 0, mark = 0, pieces = 0;
  for (let r = 0; r < beads.length; r++) {
    const colour = beads[r];
    if (!number.has(colour)) {
      number.set(colour, Math.floor(Math.random() * LIMIT));
      places.set(colour, []);
    }
    const seen = places.get(colour);
    seen.push(r);
    const change = seen.length % 3 ? number.get(colour) : -2 * number.get(colour);
    mark = ((mark + change) % LIMIT + LIMIT) % LIMIT;
    const first = seen.length > 3 ? seen[seen.length - 4] + 1 : 0;
    for (; left < first; left++) many.set(marks[left], many.get(marks[left]) - 1);
    pieces = (pieces + (many.get(mark) ?? 0)) | 0;
    marks.push(mark);
    many.set(mark, (many.get(mark) ?? 0) + 1);
  }
  return pieces;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the remainders', text: 'Equal remainders by three only say that a colour came 0, 3, 6 or 9 times. The window has to sort out the larger ones, and the beginnings that leave it have to leave the map as well.', wrong: 'Counts six and nine times as well', shows: { beads: [4, 4, 4, 4, 4, 4] } },
    { title: 'Emptying everything at the fourth bead', text: 'A fourth bead of a colour only rules out the beginnings up to the first of the four. All later ones stay possible, and good pieces can begin there.', wrong: 'Begins anew at the fourth bead', shows: { beads: [7, 7, 9, 7, 7, 9, 9, 7] } },
    { title: 'Counting beads instead of each colour', text: 'Six beads in two colours are three each only on average. Two and four give the same numbers. The count of every single colour has to fit.', wrong: 'Asks only for three beads per colour on average', shows: { beads: [1, 1, 2, 2, 2, 2] } },
    { title: 'Using the colours as their own numbers', text: 'The mark has to tell all pictures of the wheels apart. With the colours themselves one 3 looks like one 1 and one 2. Random numbers out of a huge range do not meet like that.', wrong: 'Adds the colours themselves', shows: { beads: [3, 1, 2, 3, 3, 3] } },
  ],
  questions: [
    { q: 'Why does the window never lose a good piece?', a: 'A beginning leaves only when four beads of one colour lie between it and the current bead. Every later piece from there holds these four as well, so it can never be good again.' },
    { q: 'How likely is it that two different pictures get the same mark?', a: 'For 200,000 beads there are 20 billion pairs of moments. With marks of 64 bits the chance that any two agree by accident is below one in 400 million, with the 52 bits in JavaScript about one in 100,000.' },
    { q: 'Is there a way without chance?', a: 'Yes. For each end, every colour allows certain beginnings: those behind its last bead and those with exactly three beads. A segment tree can count the beginnings that all colours allow. It needs O(n log n) and a good deal more code.' },
    { q: 'What changes for exactly k times?', a: 'The wheels get k positions, and the window holds at most k beads of each colour. Going back to 0 takes away k − 1 times the random number. The rest stays as it is.' },
  ],
  related: ['stretches-that-hold-exactly-one-to-their-length', 'one-value-among-triples', 'do-two-beginnings-hold-the-same-values', 'longest-stretch-without-repeats'],
}
