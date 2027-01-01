const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const L = (i) => 'ABCDEFGH'[i]
const TONES = ['good', 'kept', 'pair']

// the beads in a circle, A on top, and clockwise from there
const circle = (n) => range(0, n).map((i) => [1.5 * Math.sin((2 * Math.PI * i) / n), -Math.cos((2 * Math.PI * i) / n)])
// arcs as [first bead, beads in it], in the order of the walk
const colours = (arcs, n) => {
  const beads = { good: [], kept: [], pair: [] }, links = { good: [], kept: [], pair: [] }
  arcs.forEach(([from, size], i) => {
    const tone = i && i === arcs.length - 1 && i % 3 === 0 ? 'kept' : TONES[i % 3]
    beads[tone].push(...range(from, from + size).map((b) => b % n))
    links[tone].push(...range(from + 1, from + size).map((b) => [(b - 1) % n, b % n]))
  })
  return { beads, links }
}
// the closed necklace, with arcs in colours. The links between the arcs are cut
function necklace(beads, arcs = [], more = {}) {
  const n = beads.length, { beads: tone, links } = colours(arcs, n)
  const closed = arcs.length && sum(arcs.map(([, size]) => size)) === n
  return { nodes: beads.map(String), edges: range(0, n).map((i) => [(i + n - 1) % n, i]), pos: circle(n), notes: range(0, n).map(L), tone: { ...tone, ...more.tone }, paths: { ...links, gone: closed ? arcs.map(([from]) => [(from + n - 1) % n, from % n]) : [], ...more.paths } }
}
// from one bead once around, each arc as short as possible; what is left joins the last one
function walk(beads, first, least, k) {
  const n = beads.length, arcs = []
  let arc = 0, from = first
  for (const i of range(first, first + n)) {
    arc += beads[i % n]
    if (arc >= least) { arcs.push([from, i + 1 - from, arc]); from = i + 1; arc = 0; if (arcs.length === k) break }
  }
  const count = arcs.length
  if (count === k && from < first + n) { arcs.at(-1)[2] += sum(range(from, first + n).map((i) => beads[i % n])); arcs.at(-1)[1] += first + n - from }
  return { arcs, count }
}
const jumps = (beads, least) => {
  const n = beads.length, twice = [...beads, ...beads], out = []
  let end = 0, arc = 0
  for (const i of range(0, 2 * n)) { while (arc < least && end < 2 * n) arc += twice[end++]; out.push(end); arc -= twice[i] }
  return [...out, 2 * n]
}

// what several wrong answers below share: from how many beads k arcs of `least` fit once around
const STARTS = `
function starts(beads, k, least) {
  const n = beads.length, where = new Int32Array(n);
  let jump = new Int32Array(2 * n + 1), end = 0, arc = 0, good = 0;
  for (let i = 0; i < 2 * n; i++) {
    while (arc < least && end < 2 * n) arc += beads[end++ % n];
    jump[i] = end;
    arc -= beads[i % n];
  }
  jump[2 * n] = 2 * n;
  for (let i = 0; i < n; i++) where[i] = i;
  for (; k > 0; k >>= 1) {
    if (k & 1) for (let i = 0; i < n; i++) where[i] = jump[where[i]];
    const longer = new Int32Array(2 * n + 1);
    for (let i = 0; i <= 2 * n; i++) longer[i] = jump[jump[i]];
    jump = longer;
  }
  for (let i = 0; i < n; i++) if (where[i] <= i + n) good++;
  return good;
}
`

export default {
  rank: 8024,
  title: 'Cut a necklace into k even arcs',
  known: ['binary lifting', 'binary search on the answer', 'circular partition'],
  also: ['split a circular array into k parts', 'maximise the minimum sum on a ring', 'sparse jump table'],
  level: 'very hard',
  sections: ['arrays', 'offline-methods'],
  parts: { 'binary-search': 'smallest-and-largest' },
  tags: ['binary search', 'two pointers', 'binary lifting'],
  topics: ['searching', 'arrays'],
  about: 'A closed necklace of beads is cut into arcs. Make the lightest arc as heavy as possible, and count the gaps that no best way ever cuts.',

  task: [
    'A closed necklace has beads of different weights. `beads` lists the weights in the order around the necklace, and after the last bead comes the first one again. Between every two neighbours is a gap where it can be cut.',
    'Cut it at `k` gaps, so that `k` arcs are made. The lightest arc should be as heavy as possible. Often there are several best ways to do that.',
    'Return a list with two numbers: the weight of the lightest arc in a best way, and the number of gaps that are not cut in any best way.',
  ],
  call: {
    name: 'cutNecklace',
    takes: {
      beads: { type: 'int[]', label: 'Weights of the beads', min: 1, max: 10000, least: 2, upTo: 40000, most: 8 },
      k: { type: 'int', label: 'Number of arcs', min: 1, max: 40000, most: 8 },
    },
    gives: 'int[]',
    valid: ({ beads, k }) => (k > beads.length ? 'There are not enough beads for so many arcs.' : undefined),
  },
  examples: [
    { in: { beads: [14, 1, 7, 9, 4, 12, 5, 7], k: 3 }, out: [17, 3], why: 'One best way: 1 + 7 + 9 = 17, then 4 + 12 + 5 = 21, then 7 + 14 = 21. The last arc runs over the end of the list. Three gaps are cut in no best way: the one before the first 14, the one before 9 and the one before 5.' },
    { in: { beads: [1, 9, 2, 8, 3, 7], k: 3 }, out: [10, 3], why: 'All beads weigh 30, so each arc needs exactly 10. Only 1 + 9, 2 + 8 and 3 + 7 do that, and the other three gaps stay whole.' },
    { in: { beads: [6, 6, 6, 6], k: 2 }, out: [12, 0], why: 'Two beads in each arc. There are two ways to do it, and together they cut every gap.' },
  ],
  limits: [
    { is: '2 to 40,000 beads, each weighing 1 to 10,000', so: 'Walking once around from every bead takes 1.6 billion steps, and that again for every guess.' },
    { is: 'k from 1 to the number of beads, so at most 40,000', so: 'Going from arc to arc is no help either when there are thousands of arcs. With k = 1 there is one cut, and it may be anywhere.' },
  ],
  hints: [
    'Suppose every arc should weigh at least 17. If you already know one cut, what is the best way to go on from there?',
    'A list has a beginning, a necklace does not. So for one guess every gap has to be tried as the first cut. What do all these walks have in common?',
    'For every bead, note where the next arc begins. If you know that for one arc, you can find it for two arcs at once, and then for four. How many such tables do you need for k arcs?',
  ],
  asks: {
    views: { ring: { type: 'graph', label: 'the necklace, each bead with its weight' } },
    *steps({ beads, k }) {
      const first = [[0, 2, 15], [2, 3, 20], [5, 3, 24]]
      yield { say: 'Eight beads with their weights. The necklace is closed: H is next to A.', vars: { k }, ring: necklace(beads) }
      yield { say: 'Three cuts make three arcs. Here they weigh 15, 20 and 24, so the lightest has 15.', vars: { k }, ring: necklace(beads, first) }
      yield { say: 'With a cut before B the arcs weigh 17, 21 and 21. More than 17 for all three is not possible.', vars: { k }, ring: necklace(beads, walk(beads, 1, 17, k).arcs) }
      yield { say: 'That is not the only way. A cut before C, before F and before H gives 20, 17 and 22.', vars: { k }, ring: necklace(beads, [[2, 3], [5, 2], [7, 3]]) }
      yield { say: 'The gaps before A, D and G are cut in no best way. So the answer is 17 and 3.', vars: { k }, ring: necklace(beads, [], { paths: { bad: [[7, 0], [2, 3], [5, 6]] } }) }
    },
  },
  hidden: [
    { name: 'Two beads', in: { beads: [5, 9], k: 2 }, breaks: 'Dividing 14 by 2. The beads cannot be split, so the lighter one counts.', catches: ['Divides the weight evenly'] },
    { name: 'A single arc', in: { beads: [3, 8, 2], k: 1 }, breaks: 'Thinking that one arc needs no cut. One cut opens the necklace, and it can be at any gap.', catches: ['Counts the gaps of one best way'] },
    { name: 'Every bead alone', in: { beads: [4, 2, 7, 3, 5], k: 5 }, breaks: 'An arc of two beads somewhere. With five arcs every gap is cut.' },
    { name: 'Three beads, two arcs', in: { beads: [2, 4, 1], k: 2 }, breaks: 'Beginning at the first bead. 2 and 4 + 1 leave only 2 for the lighter arc, but 4 and 1 + 2 give it 3.', catches: ['Fixes the first cut before the first bead'] },
    { name: 'One heavy arc over the end', in: { beads: [4, 3, 9, 1, 8, 5], k: 3 }, breaks: 'Letting no arc run over the end of the list. The best way puts 5 and 4 together.', catches: ['Fixes the first cut before the first bead'] },
    { name: 'All beads alike', in: { beads: [5, 5, 5, 5, 5, 5], k: 3 }, breaks: 'Looking at one best way only. Each way cuts three gaps, but two ways share the six gaps between them.', catches: ['Counts the gaps of one best way'] },
    { name: 'Five of seven', in: { beads: [5, 3, 9, 4, 4, 8, 9], k: 3 }, breaks: 'Returning how many gaps can be cut. Five can, two cannot, and the two are asked for.', catches: ['Counts the gaps that can be cut', 'Fixes the first cut before the first bead'] },
    { name: 'Sixty beads', size: 60, make: (r, n) => ({ beads: r.ints(n, 1, 99), k: Math.max(2, Math.floor(n / 7)) }), breaks: 'Forgetting the last arc. It has to weigh enough as well, and it ends where the first one began.', catches: ['Leaves the last arc unchecked'] },
    { name: 'Largest size, by chance', size: 40000, make: (r, n) => ({ beads: r.ints(n, 1, 10000), k: Math.max(2, 2 ** Math.floor(Math.log2(n / 2)) - 1) }), breaks: 'Walking once around from every bead, for every guess.', catches: ['walk-from-each', 'Divides the weight evenly'] },
    { name: 'Largest size, three arcs', size: 40000, make: (r, n) => ({ beads: r.ints(n, 1, 10000), k: 3 }), breaks: 'Arcs of thousands of beads each. Adding them up again for every beginning takes far too long.', catches: ['walk-from-each', 'Counts with the last guess'] },
    { name: 'Largest size, every bead alone', size: 40000, make: (r, n) => ({ beads: r.ints(n, 1, 10000), k: n }), want: ({ beads }) => [beads.reduce((a, b) => Math.min(a, b)), 0], breaks: 'Going from arc to arc, 40,000 times from each of 40,000 beginnings.', catches: ['walk-from-each', 'Divides the weight evenly'] },
    { name: 'Largest size, arcs that fit exactly', size: 40000, make(r, n) { const k = Math.max(2, n >> 2), beads = range(0, k).flatMap((i) => { const size = Math.floor(((i + 1) * n) / k) - Math.floor((i * n) / k), cut = range(1, size).map(() => r.int(1, 2000)); return [...cut, 10000 - sum(cut)] }); const turn = r.int(1, n - 1); return { beads: [...beads.slice(turn), ...beads.slice(0, turn)], k } }, breaks: 'A first cut in the wrong place. Every arc has to weigh exactly 10,000, and hardly any beginning does that.', catches: ['walk-from-each'] },
    { name: 'Largest size, all weigh 10,000', size: 40000, make: (r, n) => ({ beads: Array(n).fill(10000), k: Math.max(2, n >> 2) - 1 }), want: ({ beads, k }) => [10000 * Math.floor(beads.length / k), 0], breaks: 'Believing that some gaps are special. Turn the necklace by one bead, and every best way becomes another one.', catches: ['walk-from-each', 'Counts the gaps of one best way'] },
  ],
  random(r, n) {
    const size = n ?? r.int(2, 8)
    return { beads: r.ints(size, 1, n > 8 ? 10000 : r.pick([4, 9, 20])), k: r.int(1, n > 8 ? size : Math.min(size, 5)) }
  },

  approaches: [
    {
      id: 'walk-from-each',
      name: 'Guess a weight and walk around from every bead',
      time: 'O(n² · log S)', space: 'O(1)',
      growth: false,
      cost: 'S is the weight of all beads. Each guess walks around the necklace once from every bead. 40,000 beads make 1.6 billion steps for a single guess.',
      idea: [
        'Guess how much every arc should weigh at least. If the place of the first cut is known, the rest is easy: take bead after bead, and cut as soon as the arc is heavy enough. What is left in the end joins the last arc.',
        'The first cut can be at any gap. So do that walk from every bead and count from how many of them `k` arcs come out.',
        'If there is at least one, the guess is possible, and a larger one may be too. Halve until the largest possible weight is found. The beads that still work for it are just the ones with a gap before them that some best way cuts. All others are counted for the second number.',
      ],
      right: 'If some way to cut gives every arc enough and has a cut before this bead, then cutting as early as possible from there does it too: each early cut lies no later than the one of the other way. So a walk finds `k` arcs exactly if a best way with that first cut exists. And because every cut of a best way can be called the first one, each gap is judged rightly.',
      use: 'For a few hundred beads, and as a check for the fast way. In an open chain one walk per guess is enough, as the first cut is known there.',
      views: { range: { type: 'line', label: 'weight of the lightest arc' }, ring: { type: 'graph', label: 'the necklace, cut from one bead on' }, arcs: { type: 'grid', label: 'arcs found when beginning at each bead' } },
      *steps({ beads, k }) {
        const n = beads.length, top = Math.floor(sum(beads) / k), empty = Array(n).fill('')
        let lo = 0, hi = top, round = 0
        const line = (points, at, tone = {}) => ({ from: 0, to: top, points: [...new Set(points)], at, span: lo < hi ? { open: [lo, hi] } : {}, tone })
        const found = (list, tone = {}) => ({ rows: [list], left: ['arcs'], top: range(0, n).map(L), tone })
        yield { at: 'begin', say: `All beads weigh ${sum(beads)}. With ${many(k, 'arc')} the lightest cannot have more than ${top}.`, vars: { k, lo, hi }, range: line([lo, hi], { lo, hi }), ring: necklace(beads), arcs: found(empty) }
        const shape = (w) => (w.count === k ? w.arcs : w.arcs.map((a) => a))
        while (lo < hi) {
          const guess = Math.floor((lo + hi + 1) / 2), walks = range(0, n).map((i) => walk(beads, i, guess, k)), good = range(0, n).filter((i) => walks[i].count === k), w = walks[0]
          round++
          if (round < 3) yield { at: ['guess', 'walk', ...(w.count ? ['arc'] : []), ...(w.count === k ? ['good'] : [])], say: `Can every arc weigh ${guess}? From A on, cut as soon as it is enough: ${w.count ? and(w.arcs.map(([, , s]) => s)) : 'not one arc'}. ${w.count === k ? 'That works.' : `That is not enough for ${k}.`}`, vars: { guess }, range: line([lo, guess, hi], { guess }, { now: [guess] }), ring: necklace(beads, shape(w)), arcs: found(range(0, n).map((i) => (i ? '' : w.count)), { [w.count === k ? 'good' : 'bad']: [[0, 0]] }) }
          if (good.length) lo = guess
          else hi = guess - 1
          const show = good.length ? walks[good[0]] : w
          yield { at: round < 3 ? ['walk', 'arc', good.length ? 'up' : 'down'] : ['guess', 'walk', 'arc', ...(good.length ? ['good', 'up'] : ['down'])], say: `${round < 3 ? 'Now from every other bead.' : `Guess ${guess}, and walk from every bead.`} ${good.length ? `From ${good.length === n ? 'all of them' : good.length === 1 ? L(good[0]) : `${good.length} beads`} ${many(k, 'arc')} come out, so ${guess} is possible.`.replace('1 arc come out', '1 arc comes out') : `No bead gives ${many(k, 'arc')}, so ${guess} is too much.`}`, vars: { guess, lo, hi }, range: line([lo, guess, hi], lo < hi ? { lo, hi } : { lo }, { [good.length ? 'good' : 'bad']: [guess] }), ring: necklace(beads, shape(show)), arcs: found(walks.map((x) => x.count), { good: good.map((i) => [0, i]), bad: range(0, n).filter((i) => !good.includes(i)).map((i) => [0, i]) }) }
        }
        const walks = range(0, n).map((i) => walk(beads, i, lo, k)), good = range(0, n).filter((i) => walks[i].count === k)
        yield { at: 'met', say: `lo and hi have met: ${lo} is the best weight. Now find out which gaps a best way can cut.`, vars: { lo, hi }, range: line([lo], { lo }, { good: [lo] }), ring: necklace(beads), arcs: found(empty) }
        for (const i of range(0, n)) {
          const ok = walks[i].count === k, left = sum(beads) - sum(walks[i].arcs.map(([, , s]) => s))
          yield { at: ['walk', ...(walks[i].count ? ['arc'] : []), ...(ok ? ['good'] : [])], say: `First cut before ${L(i)}: ${and(walks[i].arcs.map(([, , s]) => s))}${ok ? `. A best way can begin here.` : `, and ${left} ${left === 1 ? 'is' : 'are'} left. No best way cuts this gap.`}`, vars: { lo }, ring: necklace(beads, shape(walks[i])), arcs: found(walks.map((x, j) => (j <= i ? x.count : '')), { good: good.filter((j) => j <= i).map((j) => [0, j]), bad: range(0, i + 1).filter((j) => !good.includes(j)).map((j) => [0, j]) }) }
        }
        yield { at: 'done', say: `${good.length} of ${n} gaps can be cut in a best way, so ${n - good.length} ${n - good.length === 1 ? 'is' : 'are'} never cut. The answer is ${lo} and ${n - good.length}.`, vars: { lo }, ring: necklace(beads, [], { paths: { good: good.map((i) => [(i + n - 1) % n, i]), bad: range(0, n).filter((i) => !good.includes(i)).map((i) => [(i + n - 1) % n, i]) } }) }
        return [lo, n - good.length]
      },
      code: {
        python: `
def cut_necklace(beads, k):
    lo, hi = 0, sum(beads) // k                      #@ begin
    while lo < hi:
        guess = (lo + hi + 1) // 2                   #@ guess
        if starts(beads, k, guess) > 0:
            lo = guess                               #@ up
        else:
            hi = guess - 1                           #@ down
    never = len(beads) - starts(beads, k, lo)        #@ met
    return [lo, never]                               #@ done

# from how many beads k arcs fit once around
def starts(beads, k, least):
    n, good = len(beads), 0
    for first in range(n):
        arcs = arc = 0
        for i in range(first, first + n):
            arc += beads[i % n]                      #@ walk
            if arc >= least:
                arcs += 1                            #@ arc
                arc = 0                              #@ arc
        if arcs >= k:
            good += 1                                #@ good
    return good
`,
        js: `
function cutNecklace(beads, k) {
  let lo = 0, hi = Math.floor(beads.reduce((a, b) => a + b, 0) / k);   //@ begin
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);     //@ guess
    if (starts(beads, k, guess) > 0) lo = guess;     //@ up
    else hi = guess - 1;                             //@ down
  }
  const never = beads.length - starts(beads, k, lo);   //@ met
  return [lo, never];                                //@ done
}

// from how many beads k arcs fit once around
function starts(beads, k, least) {
  const n = beads.length;
  let good = 0;
  for (let first = 0; first < n; first++) {
    let arcs = 0, arc = 0;
    for (let i = first; i < first + n; i++) {
      arc += beads[i % n];                           //@ walk
      if (arc >= least) {
        arcs++;                                      //@ arc
        arc = 0;                                     //@ arc
      }
    }
    if (arcs >= k) good++;                           //@ good
  }
  return good;
}
`,
        java: `
class Solution {
  static int[] cutNecklace(int[] beads, int k) {
    int total = 0;
    for (int b : beads) total += b;                  //@ begin
    int lo = 0, hi = total / k;                      //@ begin
    while (lo < hi) {
      int guess = (lo + hi + 1) / 2;                 //@ guess
      if (starts(beads, k, guess) > 0) lo = guess;   //@ up
      else hi = guess - 1;                           //@ down
    }
    int never = beads.length - starts(beads, k, lo);   //@ met
    return new int[] { lo, never };                  //@ done
  }

  // from how many beads k arcs fit once around
  static int starts(int[] beads, int k, int least) {
    int n = beads.length, good = 0;
    for (int first = 0; first < n; first++) {
      int arcs = 0, arc = 0;
      for (int i = first; i < first + n; i++) {
        arc += beads[i % n];                         //@ walk
        if (arc >= least) {
          arcs++;                                    //@ arc
          arc = 0;                                   //@ arc
        }
      }
      if (arcs >= k) good++;                         //@ good
    }
    return good;
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

// from how many beads k arcs fit once around
int starts(const vector<int>& beads, int k, int least) {
  int n = beads.size(), good = 0;
  for (int first = 0; first < n; first++) {
    int arcs = 0, arc = 0;
    for (int i = first; i < first + n; i++) {
      arc += beads[i % n];                           //@ walk
      if (arc >= least) {
        arcs++;                                      //@ arc
        arc = 0;                                     //@ arc
      }
    }
    if (arcs >= k) good++;                           //@ good
  }
  return good;
}

vector<int> cutNecklace(const vector<int>& beads, int k) {
  int lo = 0, hi = accumulate(beads.begin(), beads.end(), 0) / k;   //@ begin
  while (lo < hi) {
    int guess = (lo + hi + 1) / 2;                   //@ guess
    if (starts(beads, k, guess) > 0) lo = guess;     //@ up
    else hi = guess - 1;                             //@ down
  }
  int never = (int)beads.size() - starts(beads, k, lo);   //@ met
  return {lo, never};                                //@ done
}
`,
      },
    },
    {
      id: 'jumps-of-doubling-length',
      name: 'Jump over 1, 2, 4, 8 arcs at once',
      time: 'O(n · log k · log S)', space: 'O(n)',
      growth: false,
      cost: 'A guess needs one walk along the doubled list and then two passes for each binary digit of k. For 40,000 beads and 16,000 arcs that is about 15 guesses with 14 digits each, 26 million steps.',
      idea: [
        'For one guess, where an arc ends depends only on where it begins, not on how the walk got there. So work that out once for every bead: `jump[i]` is the bead at which the next arc begins. Two places that only move forward find all of them in one pass.',
        'To let an arc run over the end, write the beads down twice. Place `i + n` is then the same bead one round later.',
        'Two jumps in a row lead over two arcs. So `jump[jump[i]]` is a table for two arcs, and doing it again gives four, then eight. Write k in binary and take the tables that it needs: for 3 arcs one jump over 1 and one over 2.',
        'If the `k` arcs from bead `i` end at `i + n` or before, they fit once around, and bead `i` is a possible beginning.',
      ],
      right: 'A walk from bead `i` is nothing else than `k` jumps, one after the other. Tables of doubling length put the same jumps together in another way, and that does not change where they end. Everything that runs past the doubled list stays at its end, which is further than once around for every beginning. So the count is the same as with a walk from each bead.',
      use: 'When the same kind of step has to be done many times from many places, and each step depends only on the place. Then log k tables replace k steps.',
      views: { range: { type: 'line', label: 'weight of the lightest arc' }, ring: { type: 'graph', label: 'arrows to where the next arc begins', directed: true }, jump: { type: 'grid', label: 'next begin after so many arcs', look: 'table' } },
      *steps({ beads, k }) {
        const n = beads.length, top = Math.floor(sum(beads) / k), letter = (w) => (w < n ? L(w) : w < 2 * n ? `${L(w - n)}′` : '–')
        let lo = 0, hi = top, round = 0
        const line = (points, at, tone = {}) => ({ from: 0, to: top, points: [...new Set(points)], at, span: lo < hi ? { open: [lo, hi] } : {}, tone })
        const table = (rows, tone = {}) => ({ rows: rows.map(([, list]) => list.slice(0, n).map(letter)), left: rows.map(([name]) => name), top: range(0, n).map(L), tone })
        // arrows for one table, only those that stay within one round
        const arrows = (jump, tone = {}, beadsTone = {}) => ({ nodes: beads.map(String), edges: range(0, n).filter((i) => jump[i] <= i + n).map((i) => [i, jump[i] % n]), pos: circle(n), notes: range(0, n).map(L), tone: beadsTone, paths: tone })
        const arcsOf = (w) => (w === 1 ? '1 arc' : `${w} arcs`)
        yield { at: 'begin', say: `All beads weigh ${sum(beads)}, so no more than ${top} is possible for the lightest of ${many(k, 'arc')}.`, vars: { k, lo, hi }, range: line([lo, hi], { lo, hi }), ring: arrows(Array(n).fill(3 * n)), jump: { rows: [Array(n).fill('')], left: ['1 arc'], top: range(0, n).map(L), tone: {} } }
        const run = function* (least, opening, detail, marks, vars, view) {
          let jump = jumps(beads, least), where = range(0, n), left = k, size = 1, taken = 0
          const rows = [['1 arc', jump]]
          if (detail) yield { at: [...marks, 'one'], say: `${opening} From ${L(0)} on ${jump[0] === 1 ? `a single bead is enough, so the next arc begins at ${letter(jump[0])}` : `${jump[0]} beads are needed, and the next arc begins at ${letter(jump[0])}`}. The same for every bead.`, vars, range: view, ring: arrows(jump), jump: table(rows, { now: range(0, n).map((i) => [0, i]) }) }
          while (left) {
            const took = left & 1
            if (took) { where = where.map((w) => jump[w]); taken += size }
            const before = jump, rest = left >> 1
            jump = jump.map((j) => jump[j])
            if (rest) rows.push([arcsOf(size * 2), jump])
            if (detail) {
              const last = rows.length - 1
              yield { at: took ? ['take', 'double'] : 'double', say: rest ? `${took ? `${k} arcs need a jump over ${size}, so take it. ` : ''}Two jumps over ${size} make one over ${size * 2}: from ${L(0)} to ${letter(before[0])}, and from there to ${letter(before[before[0]])}.` : `The last digit of ${k} takes the jump over ${size}. Now every beginning has done ${taken === 1 ? 'its only arc' : `${taken} arcs`}.`, vars: {}, ring: arrows(rest ? jump : where), jump: rest ? table(rows, { now: range(0, n).map((i) => [last, i]), kept: range(0, n).map((i) => [last - 1, i]) }) : table([...rows, [`all ${k}`, where]], { now: range(0, n).map((i) => [last + 1, i]) }) }
            }
            left = rest
            size *= 2
          }
          const good = range(0, n).filter((i) => where[i] <= i + n)
          return { good, drawn: table([...rows, [`all ${k}`, where]], { good: good.map((i) => [rows.length, i]), bad: range(0, n).filter((i) => !good.includes(i)).map((i) => [rows.length, i]) }) }
        }
        while (lo < hi) {
          const guess = Math.floor((lo + hi + 1) / 2)
          round++
          const detail = round === 1
          const { good, drawn } = yield* run(guess, `Guess ${guess}.`, detail, ['guess'], { guess }, line([lo, guess, hi], { guess }, { now: [guess] }))
          if (good.length) lo = guess
          else hi = guess - 1
          const shown = good.length ? walk(beads, good[0], guess, k).arcs : walk(beads, 0, guess, k).arcs
          yield { at: [...(detail ? [] : ['guess', 'one', 'take', 'double']), 'count', good.length ? 'up' : 'down'], say: `${detail ? 'A letter with ′ is that bead one round later. ' : `Guess ${guess}, with new tables. `}${good.length ? `${good.length === n ? 'All beginnings get' : good.length === 1 ? `${L(good[0])} gets` : `${good.length} beginnings get`} there within one round. So ${guess} is possible.` : `After ${many(k, 'arc')} everybody is further than once around. So ${guess} is too much.`}`, vars: { guess, lo, hi }, range: line([lo, guess, hi], lo < hi ? { lo, hi } : { lo }, { [good.length ? 'good' : 'bad']: [guess] }), ring: arrows(jumps(beads, guess), good.length ? { good: shown.map(([from, size], i) => [from % n, (i === shown.length - 1 ? jumps(beads, guess)[from % n] : from + size) % n]) } : {}), jump: drawn }
        }
        const { good, drawn } = yield* run(lo, '', false)
        const never = range(0, n).filter((i) => !good.includes(i))
        yield { at: ['one', 'take', 'double', 'count', 'met'], say: `lo and hi have met at ${lo}. The tables for ${lo} once more: ${never.length ? `from ${and(never.map(L))} ${many(k, 'arc')} do not fit into one round.`.replace('1 arc do', '1 arc does') : 'every beginning gets around in time.'}`, vars: { lo, hi }, range: line([lo], { lo }, { good: [lo] }), ring: arrows(jumps(beads, lo), {}, { good, bad: never }), jump: drawn }
        yield { at: 'done', say: `${never.length === 1 ? 'One gap is' : never.length ? `${never.length} gaps are` : 'No gap is'} never cut${never.length ? `, the ${never.length === 1 ? 'one' : 'ones'} before ${and(never.map(L))}` : ''}. The answer is ${lo} and ${never.length}.`, vars: { lo, never: never.length }, ring: arrows(jumps(beads, lo), {}, { good, bad: never }), jump: drawn }
        return [lo, never.length]
      },
      code: {
        python: `
def cut_necklace(beads, k):
    lo, hi = 0, sum(beads) // k                      #@ begin
    while lo < hi:
        guess = (lo + hi + 1) // 2                   #@ guess
        if starts(beads, k, guess) > 0:
            lo = guess                               #@ up
        else:
            hi = guess - 1                           #@ down
    never = len(beads) - starts(beads, k, lo)        #@ met
    return [lo, never]                               #@ done

# from how many beads k arcs fit once around
def starts(beads, k, least):
    n, twice = len(beads), beads + beads
    jump, end, arc = [], 0, 0
    for bead in twice:
        while arc < least and end < 2 * n:
            arc += twice[end]                        #@ one
            end += 1                                 #@ one
        jump.append(end)                             #@ one
        arc -= bead
    jump.append(2 * n)
    where = list(range(n))
    while k > 0:
        if k % 2 == 1:
            where = [jump[w] for w in where]         #@ take
        jump = [jump[j] for j in jump]               #@ double
        k //= 2
    return sum(w <= i + n for i, w in enumerate(where))   #@ count
`,
        js: `
function cutNecklace(beads, k) {
  let lo = 0, hi = Math.floor(beads.reduce((a, b) => a + b, 0) / k);   //@ begin
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);     //@ guess
    if (starts(beads, k, guess) > 0) lo = guess;     //@ up
    else hi = guess - 1;                             //@ down
  }
  const never = beads.length - starts(beads, k, lo);   //@ met
  return [lo, never];                                //@ done
}

// from how many beads k arcs fit once around
function starts(beads, k, least) {
  const n = beads.length, where = new Int32Array(n);
  let jump = new Int32Array(2 * n + 1), end = 0, arc = 0, good = 0;
  for (let i = 0; i < 2 * n; i++) {
    while (arc < least && end < 2 * n) arc += beads[end++ % n];   //@ one
    jump[i] = end;                                   //@ one
    arc -= beads[i % n];
  }
  jump[2 * n] = 2 * n;
  for (let i = 0; i < n; i++) where[i] = i;
  for (; k > 0; k >>= 1) {
    if (k & 1) for (let i = 0; i < n; i++) where[i] = jump[where[i]];   //@ take
    const longer = new Int32Array(2 * n + 1);        //@ double
    for (let i = 0; i <= 2 * n; i++) longer[i] = jump[jump[i]];   //@ double
    jump = longer;                                   //@ double
  }
  for (let i = 0; i < n; i++) if (where[i] <= i + n) good++;   //@ count
  return good;
}
`,
        java: `
class Solution {
  static int[] cutNecklace(int[] beads, int k) {
    int total = 0;
    for (int b : beads) total += b;                  //@ begin
    int lo = 0, hi = total / k;                      //@ begin
    while (lo < hi) {
      int guess = (lo + hi + 1) / 2;                 //@ guess
      if (starts(beads, k, guess) > 0) lo = guess;   //@ up
      else hi = guess - 1;                           //@ down
    }
    int never = beads.length - starts(beads, k, lo);   //@ met
    return new int[] { lo, never };                  //@ done
  }

  // from how many beads k arcs fit once around
  static int starts(int[] beads, int k, int least) {
    int n = beads.length, end = 0, arc = 0, good = 0;
    int[] jump = new int[2 * n + 1], where = new int[n];
    for (int i = 0; i < 2 * n; i++) {
      while (arc < least && end < 2 * n) arc += beads[end++ % n];   //@ one
      jump[i] = end;                                 //@ one
      arc -= beads[i % n];
    }
    jump[2 * n] = 2 * n;
    for (int i = 0; i < n; i++) where[i] = i;
    for (; k > 0; k >>= 1) {
      if (k % 2 == 1) for (int i = 0; i < n; i++) where[i] = jump[where[i]];   //@ take
      int[] longer = new int[2 * n + 1];             //@ double
      for (int i = 0; i <= 2 * n; i++) longer[i] = jump[jump[i]];   //@ double
      jump = longer;                                 //@ double
    }
    for (int i = 0; i < n; i++) if (where[i] <= i + n) good++;   //@ count
    return good;
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

// from how many beads k arcs fit once around
int starts(const vector<int>& beads, int k, int least) {
  int n = beads.size(), end = 0, arc = 0, good = 0;
  vector<int> jump(2 * n + 1), where(n), longer(2 * n + 1);
  for (int i = 0; i < 2 * n; i++) {
    while (arc < least && end < 2 * n) arc += beads[end++ % n];   //@ one
    jump[i] = end;                                   //@ one
    arc -= beads[i % n];
  }
  jump[2 * n] = 2 * n;
  iota(where.begin(), where.end(), 0);
  for (; k > 0; k >>= 1) {
    if (k & 1) for (int& w : where) w = jump[w];     //@ take
    for (int i = 0; i <= 2 * n; i++) longer[i] = jump[jump[i]];   //@ double
    swap(jump, longer);                              //@ double
  }
  for (int i = 0; i < n; i++) if (where[i] <= i + n) good++;   //@ count
  return good;
}

vector<int> cutNecklace(const vector<int>& beads, int k) {
  int lo = 0, hi = accumulate(beads.begin(), beads.end(), 0) / k;   //@ begin
  while (lo < hi) {
    int guess = (lo + hi + 1) / 2;                   //@ guess
    if (starts(beads, k, guess) > 0) lo = guess;     //@ up
    else hi = guess - 1;                             //@ down
  }
  int never = (int)beads.size() - starts(beads, k, lo);   //@ met
  return {lo, never};                                //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Fixes the first cut before the first bead',
      js: `
function cutNecklace(beads, k) {
  let lo = 0, hi = Math.floor(beads.reduce((a, b) => a + b, 0) / k);
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    let arcs = 0, arc = 0;
    for (const b of beads) { arc += b; if (arc >= guess) { arcs++; arc = 0; } }
    if (arcs >= k) lo = guess;
    else hi = guess - 1;
  }
  return [lo, beads.length - starts(beads, k, lo)];
}
${STARTS}`,
    },
    {
      name: 'Counts the gaps of one best way',
      js: `
function cutNecklace(beads, k) {
  let lo = 0, hi = Math.floor(beads.reduce((a, b) => a + b, 0) / k);
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    if (starts(beads, k, guess) > 0) lo = guess;
    else hi = guess - 1;
  }
  return [lo, beads.length - k];
}
${STARTS}`,
    },
    {
      name: 'Divides the weight evenly',
      js: `
function cutNecklace(beads, k) {
  const even = Math.floor(beads.reduce((a, b) => a + b, 0) / k);
  return [even, beads.length - starts(beads, k, even)];
}
${STARTS}`,
    },
    {
      name: 'Leaves the last arc unchecked',
      js: `
function cutNecklace(beads, k) {
  const n = beads.length, total = beads.reduce((a, b) => a + b, 0);
  const begins = (least) => {
    const where = new Int32Array(n);
    let jump = new Int32Array(2 * n + 1), end = 0, arc = 0, good = 0;
    for (let i = 0; i < 2 * n; i++) { while (arc < least && end < 2 * n) arc += beads[end++ % n]; jump[i] = end; arc -= beads[i % n]; }
    jump[2 * n] = 2 * n;
    for (let i = 0; i < n; i++) where[i] = i;
    for (let left = k - 1; left > 0; left >>= 1) {
      if (left & 1) for (let i = 0; i < n; i++) where[i] = jump[where[i]];
      const longer = new Int32Array(2 * n + 1);
      for (let i = 0; i <= 2 * n; i++) longer[i] = jump[jump[i]];
      jump = longer;
    }
    for (let i = 0; i < n; i++) if (where[i] < i + n) good++;
    return good;
  };
  if (k === 1) return [total, 0];
  let lo = 0, hi = total;
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    if (begins(guess) > 0) lo = guess;
    else hi = guess - 1;
  }
  return [lo, n - begins(lo)];
}
`,
    },
    {
      name: 'Counts the gaps that can be cut',
      js: `
function cutNecklace(beads, k) {
  let lo = 0, hi = Math.floor(beads.reduce((a, b) => a + b, 0) / k);
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    if (starts(beads, k, guess) > 0) lo = guess;
    else hi = guess - 1;
  }
  return [lo, starts(beads, k, lo)];
}
${STARTS}`,
    },
    {
      name: 'Counts with the last guess',
      js: `
function cutNecklace(beads, k) {
  let lo = 0, hi = Math.floor(beads.reduce((a, b) => a + b, 0) / k), good = 0;
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    good = starts(beads, k, guess);
    if (good > 0) lo = guess;
    else hi = guess - 1;
  }
  return [lo, beads.length - good];
}
${STARTS}`,
    },
  ],
  mistakes: [
    { title: 'Beginning at the first bead', text: 'The list has to begin somewhere, the necklace does not. Here a cut before the first bead leaves only 15 for the lightest arc, while 17 is possible with an arc that runs over the end.', wrong: 'Fixes the first cut before the first bead', shows: { beads: [14, 1, 7, 9, 4, 12, 5, 7], k: 3 } },
    { title: 'Leaving the last arc unchecked', text: 'After k − 1 arcs the rest is an arc as well, and it may be too light. Check that all k arcs fit once around, or count the weight of the rest.', wrong: 'Leaves the last arc unchecked', shows: { beads: [4, 3, 9, 1, 8, 5], k: 3 } },
    { title: 'Taking one best way for all of them', text: 'Another best way can cut other gaps. With six equal beads and three arcs there are two ways, and together they use every gap.', wrong: 'Counts the gaps of one best way', shows: { beads: [5, 5, 5, 5, 5, 5], k: 3 } },
    { title: 'Counting with the last guess', text: 'The last guess of the halving may have been too much, and then no beginning works for it. Count once more with the weight that was found.', wrong: 'Counts with the last guess', shows: { beads: [14, 1, 7, 9, 4, 12, 5, 7], k: 3 } },
  ],
  questions: [
    { q: 'Why does a walk from a bead tell whether its gap is ever cut?', a: 'If a best way cuts this gap, call it the first cut. Cutting as early as possible from there never falls behind that way, so the walk finds k arcs too. If the walk fails, there is no such way.' },
    { q: 'Do I really have to try every beginning for each guess?', a: 'For the yes or no of a guess, fewer are enough. Take any arc that is as short as possible: every way to cut can be moved so that it has a cut in it or at its end. Trying the beads of the shortest such arc takes about n steps in all. For the count at the end all beads are needed.' },
    { q: 'Why is the list written twice?', a: 'So that an arc can run over the end without any special case. Place i + n is bead i, one round later, and “once around” is a simple comparison of two places.' },
    { q: 'What happens to walks that run past the doubled list?', a: 'They stay at its end, place 2n. From a beginning below n, once around ends below 2n, so whoever stands at 2n has certainly gone too far.' },
    { q: 'What changes if the heaviest arc should be as light as possible?', a: 'An arc then ends before it gets too heavy, and the k arcs have to reach at least once around instead of at most. The tables stay the same.' },
  ],
  related: ['split-a-list-so-the-largest-part-is-small', 'where-am-i-after-k-steps', 'largest-distance-between-k-places', 'cut-a-grid-so-the-poorest-piece-is-best'],
}
