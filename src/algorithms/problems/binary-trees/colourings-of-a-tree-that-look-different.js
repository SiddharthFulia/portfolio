const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const MOD = 1000000007
const times = (a, b) => (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD
function power(a, e) { let out = 1; for (; e > 0; e = Math.floor(e / 2)) { if (e % 2) out = times(out, a); a = times(a, a) } return out }
// Ways to take m out of c looks, the same look as often as you like.
function picks(c, m) { let up = 1, down = 1; for (let j = 1; j <= m; j++) { up = times(up, (c + j - 1) % MOD); down = times(down, j) } return times(up, power(down, MOD - 2)) }
// The beads that hang directly from each bead, in the order of their numbers.
const below = (above) => { const out = above.map(() => []); above.forEach((p, i) => { if (i) out[p].push(i) }); return out }
// Beads 1 to n - 1 in threads of the given length, all on bead 0.
const threads = (n, length) => range(0, n).map((i) => (i === 0 ? -1 : i % length === 1 || length === 1 ? 0 : i - 1))
const LETTERS = 'ABCDEFGHI'

// The best solution with one place left open, for the answers that go wrong there.
const slipped = ({ key = '[...held[i]].sort((a, b) => a - b)', list = 'sorted', pick = 'times(ways[x] + run - 1, inverse(run))', run = '(met.get(x) || 0) + 1', mult = '(((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD', looks = 'total' }) => `
function differentEarrings(above, colours) {
  const MOD = 1000000007;
  const times = (a, b) => ${mult};
  const power = (a, e) => {
    let out = 1;
    for (; e > 0; e = Math.floor(e / 2), a = times(a, a)) if (e % 2) out = times(out, a);
    return out;
  };
  const inverse = (a) => power(a, MOD - 2);
  const held = above.map(() => []), kinds = new Map(), ways = [], size = above.map(() => 1);
  let total = 0;
  for (let i = above.length - 1; i >= 0; i--) {
    const sorted = ${key}, key = sorted.join(' ');
    if (i > 0) size[above[i]] += size[i];
    if (!kinds.has(key)) {
      kinds.set(key, ways.length);
      total = colours;
      const met = new Map();
      let last = -1;
      for (const x of ${list}) {
        const run = ${run};
        met.set(x, run);
        last = x;
        total = times(total, ${pick});
      }
      ways.push(${looks});
    }
    if (i > 0) held[above[i]].push(kinds.get(key));
    else return total;
  }
}
`

export default {
  rank: 12026,
  title: 'Colourings of a tree that look different',
  known: ['Stars and bars'],
  also: ['count colourings up to isomorphism', 'non-equivalent colourings of a rooted tree', 'multisets of subtrees', 'Burnside on trees', 'combinations with repetition modulo a prime'],
  level: 'very hard',
  sections: ['number-theory', 'tree-techniques'],
  parts: { 'binary-trees': 'shapes-of-trees' },
  tags: ['tree', 'combinations', 'hash map', 'remainders'],
  topics: ['trees', 'hash-tables'],
  about: 'Glass beads hang from glass beads, and the threads swing freely. In how many colourings does the earring look different?',

  task: [
    'A jeweller makes earrings out of glass beads, numbered from 0. Bead 0 is at the top. Every other bead `i` hangs on a thread of its own from bead `above[i]`, which has a smaller number; `above[0]` is -1. So the beads form a tree with bead 0 as its root, and any number of threads can hang from a bead.',
    'Each bead gets one of `colours` colours. The threads that hang from a bead swing freely and change places all the time. Two earrings look the same if the threads of the one can be swung, at every bead, until all colours agree with the other.',
    'Return how many earrings look different. The number gets huge, so return its remainder when divided by 1,000,000,007.',
  ],
  call: {
    name: 'differentEarrings',
    takes: {
      above: { type: 'int[]', label: 'The bead above each bead', min: -1, max: 99998, least: 1, upTo: 100000, most: 9 },
      colours: { type: 'int', label: 'Colours', min: 1, max: 1000000000, most: 3 },
    },
    gives: 'int',
    valid: ({ above }) => { const i = above.findIndex((p, i) => (i ? p < 0 || p >= i : p !== -1)); return i < 0 ? null : i ? `bead ${i} must hang from a bead with a smaller number` : 'nothing is above bead 0, so the list begins with -1' },
  },
  examples: [
    { in: { above: [-1, 0, 0, 0, 1, 3], colours: 2 }, out: 40, why: 'The beads 1 and 3 carry one bead each. Such a thread has 4 colourings, and two of them that may change places give 10 different pairs. Bead 2 can take 2 colours, bead 0 as well: 10 · 2 · 2 = 40.' },
    { in: { above: [-1, 0, 1, 1, 1], colours: 3 }, out: 90, why: 'Three single beads hang from bead 1. With 3 colours there are 10 ways to choose theirs without order, and 3 colours each for bead 0 and bead 1.' },
    { in: { above: [-1, 0, 1, 2], colours: 3 }, out: 81, why: 'One long thread. Nothing can change places, so all 3 · 3 · 3 · 3 colourings look different.' },
  ],
  limits: [
    { is: '1 to 100,000 beads', so: 'Up to 99,999 equal threads can hang from one bead. Going through all pairs of them takes 5 billion steps.' },
    { is: '1 to 1,000,000,000 colours', so: 'Even three beads have more colourings than anybody can go through. Only formulas help.' },
    { is: 'Up to 100,000 levels', so: 'All beads can hang one below the other. A function that calls itself per level gets too deep.', met: ({ above }) => above.length === 100000 && above.every((p, i) => p === i - 1) },
  ],
  hints: [
    'Two threads at the same bead can only be taken for each other if they have the same shape. How do you find out which threads do, when the order below each bead doesn\'t count?',
    'Say three equal threads hang from a bead, and one alone could look c different ways. Which c comes up how often is all that can be seen. How many possibilities are that?',
    'Choosing m out of c with repetition gives c · (c + 1) · … · (c + m - 1), divided by 1 · 2 · … · m. The number c is enormous, but does the formula need more of it than its remainder?',
  ],
  asks: {
    views: { beads: { type: 'tree', label: 'in each bead: its colour' } },
    *steps({ above }) {
      const draw = (say, colours, tone = {}) => ({ say, beads: { cells: [...colours], kids: below(above), root: 0, tone } })
      yield draw('Six beads in two colours, A and B. Three threads hang from the top one.', 'AAAAAA')
      yield draw('Here the last bead on the left has colour B.', 'AAAABA', { pair: [1, 4] })
      yield draw('And here the one on the right. Swing the two long threads round, and it is the same earring as before.', 'AAAAAB', { pair: [3, 5] })
      yield draw('With B on the short thread it looks different. That thread has no other bead below, so it can\'t pass for a long one.', 'AABAAA', { bad: [2] })
      yield draw('Of all 64 colourings, 40 look different.', 'ABAABB', { good: [0, 1, 2, 3, 4, 5] })
    },
  },
  hidden: [
    { name: 'A single bead', in: { above: [-1], colours: 3 }, breaks: 'Code that waits for a first thread. One bead looks as many ways as there are colours.' },
    { name: 'Three equal beads', in: { above: [-1, 0, 0, 0], colours: 2 }, breaks: 'Three single beads in 2 colours have 0, 1, 2 or 3 of the second colour: 4 looks. Dividing 2 · 2 · 2 by 6 is not even a whole number.', catches: ['Takes all threads for different', 'Divides by the number of rearrangements', 'Lets each look come up only once'] },
    { name: 'More threads than colours', in: { above: [-1, 0, 0, 0, 0], colours: 2 }, breaks: 'Four equal threads, but only 2 looks for each. If they all had to differ, no earring would be left.', catches: ['Lets each look come up only once'] },
    { name: 'Equal threads that are not neighbours', in: { above: [-1, 0, 0, 0, 0, 1, 3], colours: 2 }, breaks: 'Long and short threads take turns below the top bead. Whoever compares only a thread and the one before finds no equal ones.', catches: ['Sees only neighbours as equal'] },
    { name: 'The same shape the other way round', in: { above: [-1, 0, 0, 1, 1, 2, 2, 4, 5], colours: 2 }, breaks: 'Bead 1 names its short thread first, bead 2 its long one. Both parts have the same shape, and that shows only in the sorted lists.', catches: ['Compares the threads in the order given'] },
    { name: 'The difference lies one level lower', in: { above: [-1, 0, 0, 1, 2, 3, 3, 4, 4, 5, 8], colours: 2 }, breaks: 'The lists have to be sorted at every bead. Here the order differs only below the beads 3 and 4, two levels under the top one.', catches: ['Compares the threads in the order given'] },
    { name: 'Equal threads below equal threads', in: { above: [-1, 0, 0, 1, 1, 2, 2], colours: 2 }, breaks: 'Each half has 8 colourings but only 6 looks, because the two beads at its end can swap. Choosing from 8 counts too much.', catches: ['Counts one thread without its own swaps'] },
    { name: 'Only one colour', in: { above: [-1, 0, 0, 1, 1, 2], colours: 1 }, breaks: 'With one colour there is one look, whatever the shape. A division by rearrangements makes a fraction of it.', catches: ['Divides by the number of rearrangements'] },
    { name: 'A billion colours, few beads', size: 5, make: (r, n) => ({ above: threads(n, 1), colours: 1000000000 }), breaks: 'Two factors near a billion have a product of up to 19 digits. Without 64-bit numbers, or splitting one factor in JavaScript, the last digits are lost.', catches: ['all-colourings', 'Multiplies beyond 53 bits'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Many kinds, and most of them come up again and again with other neighbours. Equal threads lie anywhere in the lists.', catches: ['all-colourings', 'Takes all threads for different', 'Sees only neighbours as equal', 'Compares the threads in the order given'] },
    { name: 'Largest size, one long thread', size: 100000, make: (r, n) => ({ above: range(-1, n - 1), colours: 999999999 }), want: ({ above, colours }) => power(colours, above.length), breaks: '100,000 levels. A function that calls itself per level breaks off, and a description that contains all those below it grows too long.', catches: ['all-colourings'] },
    { name: 'Largest size, all on the top bead', size: 100000, make: (r, n) => ({ above: threads(n, 1), colours: 99991 }), want: ({ above, colours }) => times(colours, picks(colours, above.length - 1)), breaks: '99,999 equal threads at one bead. Adding up all smaller picks for each size takes 5 billion additions.', catches: ['all-colourings', 'one-copy-after-the-other'] },
    { name: 'Largest size, threads of fifty beads', size: 100000, make: (r, n) => ({ above: threads(n, 50), colours: 1000000000 }), breaks: 'One thread has 10 to the power of 450 looks. Only the remainder of that goes into the choice for 1,999 threads, and no factorial of it can be had.', catches: ['all-colourings', 'Divides by the number of rearrangements', 'Lets each look come up only once'] },
    { name: 'Largest size, two below every bead', size: 100000, make: (r, n) => ({ above: range(0, n).map((i) => (i ? (i - 1) >> 1 : -1)), colours: 123456789 }), breaks: 'Nearly every bead holds two equal halves, level upon level. A mistake in the lowest pair goes through every choice above it.', catches: ['all-colourings', 'Counts one thread without its own swaps'] },
  ],
  random: (r, n) => (n ? { above: range(0, n).map((i) => (i ? r.int(0, i - 1) : -1)), colours: r.int(500000000, 1000000000) } : { above: range(0, r.int(1, 7)).map((i) => (i ? r.int(0, Math.min(i - 1, 2)) : -1)), colours: r.int(1, 3) }),
  worst: (n) => ({ above: threads(n, 1), colours: 1000000000 }),

  approaches: [
    {
      id: 'all-colourings',
      name: 'Go through all colourings, note each look once',
      time: 'O(kⁿ · n log n)', space: 'O(kⁿ · n)',
      cost: 'With k colours and n beads there are kⁿ colourings: 64 in the first example, more than 3 billion with 20 beads and 3 colours. For each one all beads are looked at, and what hangs below them is sorted.',
      idea: [
        'To see whether two earrings look the same, bring both into a form that no longer knows the order of the threads. Go from the last bead to the first. A part is described by the colour of its top bead and the sorted list of the numbers of the parts below. Each new description gets a new number.',
        'Two earrings look the same exactly when their top beads get the same number. So count with a wheel for each bead through all colourings, like a counter in a car, and collect the numbers of the top bead in a set.',
      ],
      right: 'Parts with the same number have a top bead of the same colour and below it the same parts, each equally often, so one can be swung into the other. Parts with different numbers differ in the colour or in the parts below, and no swinging changes that. The wheels pass every colouring once, so no look is left out.',
      use: 'For a handful of beads, and as a check for a formula. Nothing in it can go wrong by a clever mistake.',
      views: { beads: { type: 'tree', label: 'in each bead: its colour' }, looks: { type: 'row', label: 'last looks, in brackets what hangs below', index: false } },
      *steps({ above, colours }) {
        const n = above.length, kids = below(above), colour = Array(n).fill(0), seen = new Map(), all = colours ** n
        const text = (i) => LETTERS[colour[i]] + (kids[i].length ? `(${kids[i].map(text).sort().join(' ')})` : '')
        const draw = (tone, last) => ({ beads: { cells: colour.map((c) => LETTERS[c]), kids, root: 0, tone }, looks: { cells: [...seen.keys()].slice(-2), tone: last ? { [last]: [Math.min(seen.size, 2) - 1] } : {} } })
        yield { at: 'begin', say: `${n} ${n === 1 ? 'bead' : 'beads'} in ${colours} ${colours === 1 ? 'colour' : 'colours'} give ${range(0, n).map(() => colours).join(' · ')}${n > 1 ? ` = ${all}` : ''} ${all === 1 ? 'colouring' : 'colourings'}. Begin with A everywhere.`, vars: { colouring: 0, looks: 0 }, ...draw({}) }
        let twice = 0, fresh = 0, skipped = 0
        for (let count = 1; ; count++) {
          const look = text(0), old = seen.get(look)
          if (old === undefined) seen.set(look, { count, colour: [...colour] })
          const show = count <= 3 || count === all || (old !== undefined && twice < 3)
          if (!show) { skipped++; if (old === undefined) fresh++ }
          else {
            if (skipped) { yield { at: 'next', say: `The next ${skipped === 1 ? 'colouring brings' : `${skipped} colourings bring`} ${fresh || 'no'} new ${fresh === 1 ? 'look' : 'looks'}.`, vars: { colouring: count - 1, looks: seen.size - (old === undefined ? 1 : 0) }, ...draw({}) }; skipped = fresh = 0 }
            if (old === undefined) yield { at: 'new', say: `Colouring ${count} has a look that was not there before: ${look}.`, vars: { colouring: count, looks: seen.size }, ...draw({ now: range(0, n) }, 'now') }
            else { twice++; yield { at: 'look', say: `Colouring ${count} looks like number ${old.count}. Only the marked beads differ, and their threads can change places.`, vars: { colouring: count, looks: seen.size }, ...draw({ pair: range(0, n).filter((i) => colour[i] !== old.colour[i]) }) } }
          }
          if (count === all) break
          let bead = 0
          while (colour[bead] === colours - 1) colour[bead++] = 0
          colour[bead]++
        }
        yield { at: 'end', say: `Every colouring was there once. ${seen.size} ${seen.size === 1 ? 'look was' : 'different looks were'} found.`, vars: { colouring: all, looks: seen.size }, ...draw({ good: range(0, n) }) }
        return seen.size % MOD
      },
      code: {
        python: `
def different_earrings(above, colours):
    n = len(above)
    colour = [0] * n                                                #@ begin
    numbers, looks = {}, set()                                      #@ begin
    while True:
        parts = [[] for _ in range(n)]
        number = 0
        for i in range(n - 1, -1, -1):
            key = (colour[i], *sorted(parts[i]))                    #@ look
            number = numbers.setdefault(key, len(numbers))          #@ look
            if i > 0:
                parts[above[i]].append(number)
        if number not in looks:
            looks.add(number)                                       #@ new
        bead = 0
        while bead < n and colour[bead] == colours - 1:
            colour[bead] = 0
            bead += 1
        if bead == n:
            return len(looks) % 1000000007                          #@ end
        colour[bead] += 1                                           #@ next
`,
        js: `
function differentEarrings(above, colours) {
  const n = above.length;
  const colour = Array(n).fill(0);                                  //@ begin
  const numbers = new Map(), looks = new Set();                     //@ begin
  for (;;) {
    const parts = above.map(() => []);
    let number = 0;
    for (let i = n - 1; i >= 0; i--) {
      const key = [colour[i], ...parts[i].sort((a, b) => a - b)].join(' ');   //@ look
      if (!numbers.has(key)) numbers.set(key, numbers.size);        //@ look
      number = numbers.get(key);
      if (i > 0) parts[above[i]].push(number);
    }
    if (!looks.has(number)) {
      looks.add(number);                                            //@ new
    }
    let bead = 0;
    while (bead < n && colour[bead] === colours - 1) colour[bead++] = 0;
    if (bead === n) return looks.size % 1000000007;                 //@ end
    colour[bead]++;                                                 //@ next
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int differentEarrings(int[] above, int colours) {
    int n = above.length;
    int[] colour = new int[n];                                      //@ begin
    Map<List<Integer>, Integer> numbers = new HashMap<>();          //@ begin
    Set<Integer> looks = new HashSet<>();                           //@ begin
    while (true) {
      List<List<Integer>> parts = new ArrayList<>();
      for (int i = 0; i < n; i++) parts.add(new ArrayList<>());
      int number = 0;
      for (int i = n - 1; i >= 0; i--) {
        List<Integer> key = parts.get(i);                           //@ look
        Collections.sort(key);                                      //@ look
        key.add(colour[i]);                                         //@ look
        if (!numbers.containsKey(key)) numbers.put(key, numbers.size());
        number = numbers.get(key);
        if (i > 0) parts.get(above[i]).add(number);
      }
      if (!looks.contains(number)) {
        looks.add(number);                                          //@ new
      }
      int bead = 0;
      while (bead < n && colour[bead] == colours - 1) colour[bead++] = 0;
      if (bead == n) return looks.size() % 1000000007;              //@ end
      colour[bead]++;                                               //@ next
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <set>
#include <vector>
using namespace std;

int differentEarrings(vector<int> above, int colours) {
  int n = above.size();
  vector<int> colour(n, 0);                                         //@ begin
  map<vector<int>, int> numbers;                                    //@ begin
  set<int> looks;                                                   //@ begin
  while (true) {
    vector<vector<int>> parts(n);
    int number = 0;
    for (int i = n - 1; i >= 0; i--) {
      vector<int>& key = parts[i];                                  //@ look
      sort(key.begin(), key.end());                                 //@ look
      key.push_back(colour[i]);                                     //@ look
      int fresh = numbers.size();
      number = numbers.emplace(key, fresh).first->second;
      if (i > 0) parts[above[i]].push_back(number);
    }
    if (!looks.count(number)) {
      looks.insert(number);                                         //@ new
    }
    int bead = 0;
    while (bead < n && colour[bead] == colours - 1) colour[bead++] = 0;
    if (bead == n) return looks.size() % 1000000007;                //@ end
    colour[bead]++;                                                 //@ next
  }
}
`,
      },
    },
    {
      id: 'one-copy-after-the-other',
      name: 'Build the picks for a group from the smaller ones',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For a group of m equal threads all smaller picks are added up again for each size, m · m / 2 additions. If 99,999 single beads hang from the top one, that is 5 billion.',
      idea: [
        'Threads can only be mixed up if they have the same shape. So give each shape a kind: the sorted list of the kinds below a bead. All parts of one kind have the same number of looks, and that number is worked out once.',
        'Now m threads of one kind hang from a bead, and one alone has c looks. Let p(m) be the number of ways they can look together. Take such a pick, point at one of its looks and remove one, two or all of its copies. There are m ways to do that, and what remains is a smaller pick. Backwards, any look can be added to any smaller pick. So m · p(m) = c · (p(0) + p(1) + … + p(m - 1)).',
      ],
      right: 'Both sides of the equation count the same pairs. On the left: a pick of m and a way to take copies of one look away. A look that is there three times allows three ways, so over all looks it is m. On the right: a look and the smaller pick that remains, from which the first pair can be read off again. Threads of different kinds never pass for each other, so their numbers are multiplied, and so is the colour of the bead itself.',
      use: 'When you can\'t recall the formula for choosing with repetition. Keep the sum from size to size, and this becomes as fast as the formula.',
      views: {
        beads: { type: 'tree', label: 'below each bead: the kind of its part' },
        picks: { type: 'row', label: 'ways to pick 0, 1, 2 … threads of one kind' },
        kinds: { type: 'map', label: 'kinds below, then own kind: looks' },
      },
      *steps({ above, colours }) {
        const n = above.length, kids = below(above), held = above.map(() => []), kinds = new Map(), ways = [0], notes = {}
        const table = (now) => ({ pairs: [...kinds].map(([key, k]) => [key || 'nothing', `#${k}: ${ways[k]}`]), tone: now === undefined ? {} : { now: [now || 'nothing'] } })
        const draw = (tone = {}) => ({ beads: { cells: range(0, n), kids, root: 0, notes: { ...notes }, tone } })
        yield { at: 'begin', say: 'Begin with the last bead. Then everything below a bead is done before the bead itself.', vars: { total: 0 }, ...draw(), picks: { cells: [] }, kinds: table() }
        for (let i = n - 1; i >= 0; i--) {
          const list = [...held[i]].sort((a, b) => a - b), key = list.map((k) => `#${k}`).join(' ')
          if (!kinds.has(key)) {
            let total = colours
            yield { at: 'own', say: `${list.length ? `Below bead ${i} ${list.length === 1 ? 'hangs a part' : 'hang parts'} of kind ${and(list.map((k) => `#${k}`))}` : `Nothing hangs below bead ${i}`}. That is new. The bead itself has ${colours} ${colours === 1 ? 'colour' : 'colours'}.`, vars: { total }, ...draw({ now: [i], pair: kids[i] }), picks: { cells: [] }, kinds: table() }
            for (const x of new Set(list)) {
              const m = list.filter((k) => k === x).length, c = ways[x], same = kids[i].filter((k) => notes[k] === `#${x}`), picks = [1]
              for (let size = 1; size <= m; size++) {
                picks.push((c * picks.reduce((a, b) => a + b, 0)) / size)
                if (size > 1) yield { at: 'group', say: `${size} threads of kind #${x}, each with ${c} ${c === 1 ? 'look' : 'looks'}: ${c} · (${picks.slice(0, -1).join(' + ')}) / ${size} = ${picks[size]}.`, ...draw({ now: [i], pair: same }), picks: { cells: [...picks], tone: { now: [size], pair: range(0, size) } } }
              }
              total *= picks[m]
              yield { at: m > 1 ? 'total' : ['group', 'total'], say: m > 1 ? `So the ${m} threads multiply by ${picks[m]}: ${total / picks[m]} · ${picks[m]} = ${total}.` : `Only one thread of kind #${x}. Its ${c === 1 ? 'one look multiplies' : `${c} looks multiply`}: ${total / c} · ${c} = ${total}.`, vars: { total }, ...draw({ now: [i], pair: same }), picks: { cells: [...picks], tone: { now: [m] } } }
            }
            kinds.set(key, ways.length)
            ways.push(total)
          }
          const k = kinds.get(key), known = Object.values(notes).includes(`#${k}`)
          notes[i] = `#${k}`
          if (i) held[above[i]].push(k)
          yield { at: known ? 'hand' : ['new', ...(i ? ['hand'] : [])], say: known ? `Bead ${i}: ${key ? `below it ${key}` : 'nothing below it'}, as before. So it is kind #${k} with ${ways[k]} ${ways[k] === 1 ? 'look' : 'looks'}.` : `Bead ${i} becomes kind #${k} with ${ways[k]} ${ways[k] === 1 ? 'look' : 'looks'}.`, vars: { total: ways[k] }, ...draw({ [known ? 'pair' : 'now']: known ? range(0, n).filter((j) => notes[j] === `#${k}`) : [i] }), picks: { cells: [] }, kinds: table(key) }
        }
        const all = ways[kinds.get(held[0].sort((a, b) => a - b).map((k) => `#${k}`).join(' '))]
        yield { at: 'end', say: `The kind of bead 0 has ${all} ${all === 1 ? 'look' : 'looks'}, and that is the answer.`, ...draw({ good: range(0, n) }), kinds: table() }
        return all % MOD
      },
      code: {
        python: `
def different_earrings(above, colours):
    MOD = 1000000007
    inverse = [0, 1]
    for j in range(2, len(above)):
        inverse.append((MOD - MOD // j) * inverse[MOD % j] % MOD)
    held = [[] for _ in above]
    kinds, ways = {}, []                                            #@ begin
    for i in range(len(above) - 1, -1, -1):
        key = tuple(sorted(held[i]))
        if key not in kinds:
            total = colours                                         #@ own
            start = 0
            while start < len(key):
                m = 1
                while start + m < len(key) and key[start + m] == key[start]:
                    m += 1
                picks = [1]
                for size in range(1, m + 1):
                    part = sum(picks) % MOD * ways[key[start]]
                    picks.append(part * inverse[size] % MOD)        #@ group
                total = total * picks[m] % MOD                      #@ total
                start += m
            kinds[key] = len(ways)                                  #@ new
            ways.append(total)                                      #@ new
        if i > 0:
            held[above[i]].append(kinds[key])                       #@ hand
    return ways[-1]                                                 #@ end
`,
        js: `
function differentEarrings(above, colours) {
  const MOD = 1000000007;
  const times = (a, b) => (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
  const inverse = [0, 1];
  for (let j = 2; j < above.length; j++) {
    inverse.push(times(MOD - Math.floor(MOD / j), inverse[MOD % j]));
  }
  const held = above.map(() => []);
  const kinds = new Map(), ways = [];                               //@ begin
  for (let i = above.length - 1; i >= 0; i--) {
    const list = held[i].sort((a, b) => a - b), key = list.join(' ');
    if (!kinds.has(key)) {
      let total = colours;                                          //@ own
      for (let start = 0, m; start < list.length; start += m) {
        m = 1;
        while (list[start + m] === list[start]) m++;
        const picks = [1];
        for (let size = 1; size <= m; size++) {
          let sum = 0;
          for (const p of picks) sum = (sum + p) % MOD;
          picks.push(times(times(sum, ways[list[start]]), inverse[size]));   //@ group
        }
        total = times(total, picks[m]);                             //@ total
      }
      kinds.set(key, ways.length);                                  //@ new
      ways.push(total);                                             //@ new
    }
    if (i > 0) held[above[i]].push(kinds.get(key));                 //@ hand
  }
  return ways[ways.length - 1];                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int differentEarrings(int[] above, int colours) {
    final long MOD = 1000000007;
    int n = above.length;
    long[] inverse = new long[n + 2];
    inverse[1] = 1;
    for (int j = 2; j < n; j++) {
      inverse[j] = (MOD - MOD / j) * inverse[(int) (MOD % j)] % MOD;
    }
    List<List<Integer>> held = new ArrayList<>();
    for (int i = 0; i < n; i++) held.add(new ArrayList<>());
    Map<List<Integer>, Integer> kinds = new HashMap<>();            //@ begin
    List<Long> ways = new ArrayList<>();                            //@ begin
    for (int i = n - 1; i >= 0; i--) {
      List<Integer> key = held.get(i);
      Collections.sort(key);
      if (!kinds.containsKey(key)) {
        long total = colours;                                       //@ own
        for (int start = 0, m; start < key.size(); start += m) {
          m = 1;
          while (start + m < key.size() && key.get(start + m).equals(key.get(start))) m++;
          long[] picks = new long[m + 1];
          picks[0] = 1;
          for (int size = 1; size <= m; size++) {
            long sum = 0;
            for (int j = 0; j < size; j++) sum = (sum + picks[j]) % MOD;
            picks[size] = sum * ways.get(key.get(start)) % MOD * inverse[size] % MOD;   //@ group
          }
          total = total * picks[m] % MOD;                           //@ total
        }
        kinds.put(key, ways.size());                                //@ new
        ways.add(total);                                            //@ new
      }
      if (i > 0) held.get(above[i]).add(kinds.get(key));            //@ hand
    }
    return (int) (long) ways.get(ways.size() - 1);                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

int differentEarrings(vector<int> above, int colours) {
  const long long MOD = 1000000007;
  int n = above.size();
  vector<long long> inverse(n + 2, 1);
  for (int j = 2; j < n; j++) {
    inverse[j] = (MOD - MOD / j) * inverse[MOD % j] % MOD;
  }
  vector<vector<int>> held(n);
  map<vector<int>, int> kinds;                                      //@ begin
  vector<long long> ways;                                           //@ begin
  for (int i = n - 1; i >= 0; i--) {
    vector<int>& key = held[i];
    sort(key.begin(), key.end());
    if (!kinds.count(key)) {
      long long total = colours;                                    //@ own
      for (size_t start = 0, m; start < key.size(); start += m) {
        m = 1;
        while (start + m < key.size() && key[start + m] == key[start]) m++;
        vector<long long> picks = {1};
        for (size_t size = 1; size <= m; size++) {
          long long sum = 0;
          for (long long p : picks) sum = (sum + p) % MOD;
          picks.push_back(sum * ways[key[start]] % MOD * inverse[size] % MOD);   //@ group
        }
        total = total * picks[m] % MOD;                             //@ total
      }
      kinds[key] = ways.size();                                     //@ new
      ways.push_back(total);                                        //@ new
    }
    if (i > 0) held[above[i]].push_back(kinds[key]);                //@ hand
  }
  return ways.back();                                               //@ end
}
`,
      },
    },
    {
      id: 'choose-with-repetition',
      name: 'Multiply in one thread at a time',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each thread is sorted once into the list of the bead above it and multiplied in once. The inverses of 1 to n are made beforehand, one step each.',
      idea: [
        'Go through the beads from the last to the first and number the kinds: equal sorted lists of kinds below mean equal shapes. For a new kind, start with the colours of the bead itself and multiply in one thread after the other.',
        'How much does a thread bring? Write the c looks of its kind side by side with a bar between each two, and put a dot for each thread under its look. m dots and c - 1 bars in a row: there are c · (c + 1) · … · (c + m - 1) / (1 · 2 · … · m) such rows. So the first thread of a kind multiplies by c, the second by (c + 1) / 2, the third by (c + 2) / 3.',
        'The true c has far too many digits, only its remainder is at hand. That is enough, because the formula has just m factors and c stands in each of them only once.',
      ],
      right: 'What you can see at a bead is its colour and, for each kind, how often each look comes up. Every such choice belongs to exactly one look of the whole part, and choices for different kinds don\'t disturb each other, so the numbers are multiplied. Remainders may be taken in every factor of a product. Dividing by 1 to m is allowed as well: 1,000,000,007 is a prime and larger than m, so each of these numbers has an inverse.',
      use: 'Whenever equal parts may change places and you count what can still be told apart. The steps are always the same: find equal parts, count one of them, choose with repetition.',
      views: {
        beads: { type: 'tree', label: 'below each bead: the kind of its part' },
        kinds: { type: 'map', label: 'kinds below, then own kind: looks' },
      },
      *steps({ above, colours }) {
        const n = above.length, kids = below(above), held = above.map(() => []), kinds = new Map(), ways = [0], notes = {}
        const looks = (c) => `${c} ${c === 1 ? 'look' : 'looks'}`
        const table = (now) => ({ pairs: [...kinds].map(([key, k]) => [key || 'nothing', `#${k}: ${ways[k]}`]), tone: now === undefined ? {} : { now: [now || 'nothing'] } })
        const draw = (tone = {}) => ({ beads: { cells: range(0, n), kids, root: 0, notes: { ...notes }, tone } })
        yield { at: 'begin', say: 'No kind is known yet. Go from the last bead up to bead 0, which comes at the very end.', vars: { total: 0 }, ...draw(), kinds: table() }
        for (let i = n - 1; i >= 0; i--) {
          const list = [...held[i]].sort((a, b) => a - b), key = list.map((k) => `#${k}`).join(' '), known = kinds.has(key)
          if (known) {
            const k = kinds.get(key)
            notes[i] = `#${k}`
            held[above[i]].push(k)
            yield { at: 'hand', say: `${key ? `Below bead ${i} hangs ${key}, a list that was there before` : `Nothing hangs below bead ${i} either`}. It is kind #${k} again, with ${looks(ways[k])}.`, vars: { total: ways[k] }, ...draw({ pair: range(0, n).filter((j) => notes[j] === `#${k}`) }), kinds: table(key) }
            continue
          }
          let total = colours, run = 0
          if (list.length) {
            yield { at: 'own', say: `Bead ${i} has ${key} below it, a new list. Its own ${colours === 1 ? 'colour is' : 'colours are'} the start: ${colours}.`, vars: { total }, ...draw({ now: [i], pair: kids[i] }), kinds: table() }
            for (let a = 0; a < list.length; a++) {
              const x = list[a], c = ways[x], before = total, same = kids[i].filter((k) => notes[k] === `#${x}`)
              run = a && list[a - 1] === x ? run + 1 : 1
              total = (total * (c + run - 1)) / run
              yield { at: 'pick', say: run === 1 ? `The first thread of kind #${x} can have any of its ${looks(c)}: ${before} · ${c} = ${total}.` : `Thread number ${run} of kind #${x} may repeat a look, and order doesn't count: ${before} · (${c} + ${run - 1}) / ${run} = ${total}.`, vars: { total, run }, ...draw({ now: [i], pair: same.slice(0, run) }) }
            }
          }
          kinds.set(key, ways.length)
          ways.push(total)
          notes[i] = `#${ways.length - 1}`
          if (i) held[above[i]].push(ways.length - 1)
          yield { at: ['new', ...(i ? ['hand'] : [])], say: list.length ? `All threads below bead ${i} are in. It is kind #${ways.length - 1} with ${looks(total)}.` : `Nothing hangs below bead ${i}. Only its own colour counts, so kind #${ways.length - 1} has ${looks(total)}.`, vars: { total }, ...draw({ now: [i] }), kinds: table(key) }
        }
        const all = ways.at(-1)
        yield { at: 'end', say: `Bead 0 was the last one. The whole earring has ${looks(all)}.`, vars: { total: all }, ...draw({ good: range(0, n) }), kinds: table() }
        return all % MOD
      },
      code: {
        python: `
def different_earrings(above, colours):
    MOD = 1000000007
    inverse = [0, 1]
    for j in range(2, len(above)):
        inverse.append((MOD - MOD // j) * inverse[MOD % j] % MOD)
    held = [[] for _ in above]
    kinds, ways = {}, []                                            #@ begin
    for i in range(len(above) - 1, -1, -1):
        key = tuple(sorted(held[i]))
        if key not in kinds:
            total = colours                                         #@ own
            last, run = -1, 0
            for kind in key:
                run = run + 1 if kind == last else 1
                last = kind
                total = total * (ways[kind] + run - 1) % MOD * inverse[run] % MOD   #@ pick
            kinds[key] = len(ways)                                  #@ new
            ways.append(total)                                      #@ new
        if i > 0:
            held[above[i]].append(kinds[key])                       #@ hand
    return ways[-1]                                                 #@ end
`,
        js: `
function differentEarrings(above, colours) {
  const MOD = 1000000007;
  const times = (a, b) => (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
  const inverse = [0, 1];
  for (let j = 2; j < above.length; j++) {
    inverse.push(times(MOD - Math.floor(MOD / j), inverse[MOD % j]));
  }
  const held = above.map(() => []);
  const kinds = new Map(), ways = [];                               //@ begin
  for (let i = above.length - 1; i >= 0; i--) {
    const list = held[i].sort((a, b) => a - b), key = list.join(' ');
    if (!kinds.has(key)) {
      let total = colours;                                          //@ own
      let last = -1, run = 0;
      for (const kind of list) {
        run = kind === last ? run + 1 : 1;
        last = kind;
        total = times(times(total, ways[kind] + run - 1), inverse[run]);   //@ pick
      }
      kinds.set(key, ways.length);                                  //@ new
      ways.push(total);                                             //@ new
    }
    if (i > 0) held[above[i]].push(kinds.get(key));                 //@ hand
  }
  return ways[ways.length - 1];                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int differentEarrings(int[] above, int colours) {
    final long MOD = 1000000007;
    int n = above.length;
    long[] inverse = new long[n + 2];
    inverse[1] = 1;
    for (int j = 2; j < n; j++) {
      inverse[j] = (MOD - MOD / j) * inverse[(int) (MOD % j)] % MOD;
    }
    List<List<Integer>> held = new ArrayList<>();
    for (int i = 0; i < n; i++) held.add(new ArrayList<>());
    Map<List<Integer>, Integer> kinds = new HashMap<>();            //@ begin
    List<Long> ways = new ArrayList<>();                            //@ begin
    for (int i = n - 1; i >= 0; i--) {
      List<Integer> key = held.get(i);
      Collections.sort(key);
      if (!kinds.containsKey(key)) {
        long total = colours;                                       //@ own
        int last = -1, run = 0;
        for (int kind : key) {
          run = kind == last ? run + 1 : 1;
          last = kind;
          total = total * (ways.get(kind) + run - 1) % MOD * inverse[run] % MOD;   //@ pick
        }
        kinds.put(key, ways.size());                                //@ new
        ways.add(total);                                            //@ new
      }
      if (i > 0) held.get(above[i]).add(kinds.get(key));            //@ hand
    }
    return (int) (long) ways.get(ways.size() - 1);                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

int differentEarrings(vector<int> above, int colours) {
  const long long MOD = 1000000007;
  int n = above.size();
  vector<long long> inverse(n + 2, 1);
  for (int j = 2; j < n; j++) {
    inverse[j] = (MOD - MOD / j) * inverse[MOD % j] % MOD;
  }
  vector<vector<int>> held(n);
  map<vector<int>, int> kinds;                                      //@ begin
  vector<long long> ways;                                           //@ begin
  for (int i = n - 1; i >= 0; i--) {
    vector<int>& key = held[i];
    sort(key.begin(), key.end());
    if (!kinds.count(key)) {
      long long total = colours;                                    //@ own
      int last = -1, run = 0;
      for (int kind : key) {
        run = kind == last ? run + 1 : 1;
        last = kind;
        total = total * (ways[kind] + run - 1) % MOD * inverse[run] % MOD;   //@ pick
      }
      kinds[key] = ways.size();                                     //@ new
      ways.push_back(total);                                        //@ new
    }
    if (i > 0) held[above[i]].push_back(kinds[key]);                //@ hand
  }
  return ways.back();                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes all threads for different', js: slipped({ pick: 'ways[x]' }) },
    { name: 'Divides by the number of rearrangements', js: slipped({ pick: 'times(ways[x], inverse(run))' }) },
    { name: 'Lets each look come up only once', js: slipped({ pick: 'times((ways[x] - run + 1 + MOD) % MOD, inverse(run))' }) },
    { name: 'Compares the threads in the order given', js: slipped({ key: 'held[i]' }) },
    { name: 'Sees only neighbours as equal', js: slipped({ list: 'held[i]', run: 'x === last ? met.get(x) + 1 : 1' }) },
    { name: 'Counts one thread without its own swaps', js: slipped({ looks: 'power(colours, size[i])' }) },
    { name: 'Multiplies beyond 53 bits', js: slipped({ mult: '(a * b) % MOD' }) },
  ],
  mistakes: [
    { title: 'Dividing by the rearrangements', text: 'With m equal threads and c looks it is tempting to divide c · c · … · c by 1 · 2 · … · m. But if two threads have the same look, swapping them gives nothing new, so these cases were not counted that often. Three single beads in 2 colours give 4 looks, not 8 / 6.', wrong: 'Divides by the number of rearrangements', shows: { above: [-1, 0, 0, 0], colours: 2 } },
    { title: 'Choosing without repetition', text: 'Two threads may look the same. With `c - 1` in place of `c + 1` for the second one you count only earrings on which all equal threads differ, and with more threads than looks nothing is left.', wrong: 'Lets each look come up only once', shows: { above: [-1, 0, 0, 0, 0], colours: 2 } },
    { title: 'Not sorting the kinds', text: 'The threads below a bead come in any order. The parts below bead 1 and bead 2 can have the same shape although the one names its longer thread first and the other its shorter one. Only the sorted list shows that.', wrong: 'Compares the threads in the order given', shows: { above: [-1, 0, 0, 1, 1, 2, 2, 4, 5], colours: 2 } },
    { title: 'Forgetting what can swing further down', text: 'A thread with s beads has colours to the power of s colourings, but fewer looks as soon as something can swing inside it. Put the number of looks into the formula, the one that was just worked out for this kind.', wrong: 'Counts one thread without its own swaps', shows: { above: [-1, 0, 0, 1, 1, 2, 2], colours: 2 } },
    { title: 'Factorials of a remainder', text: 'The formula is often written with factorials of c + m - 1. Here c is a number of thousands of digits, and the factorial of its remainder is something else and has up to a billion factors. Write out the m factors instead.' },
  ],
  questions: [
    { q: 'Why may I replace c by its remainder?', a: 'Because c only comes up in a product of m factors, and a product keeps its remainder if you reduce its factors. The division is by 1 · 2 · … · m, in which the prime 1,000,000,007 does not occur as long as m is smaller. With more than a billion equal threads it would no longer work.' },
    { q: 'How do you divide when only the remainder is known?', a: 'Multiply by the inverse: the number that gives remainder 1 together with the divisor. For 2 that is 500,000,004, because twice this is 1,000,000,008. All inverses from 1 to n come from smaller ones, each in one step.' },
    { q: 'Can Burnside\'s lemma do this as well?', a: 'Yes. It says: go through all rearrangements, count the colourings each one leaves as they are, and take the average. For three single beads in 2 colours that is (8 + 4 + 4 + 4 + 2 + 2) / 6 = 4. With many threads there are far too many rearrangements, so the formula for choosing is the shorter way.' },
    { q: 'What if the tree has no top?', a: 'Hang it up at its centre, the middle of a longest way through the tree. If the middle is a bead, count as here. If it is the thread between two beads, cut it: two halves of different shape multiply, two equal halves with c looks give c · (c + 1) / 2.' },
  ],
  related: ['kinds-of-branches-when-order-does-not-matter', 'share-things-among-people'],
}
