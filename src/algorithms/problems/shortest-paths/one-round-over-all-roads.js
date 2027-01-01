const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const places = (k) => (k === 1 ? '1 place' : `${k} places`)
const FIRST = [[2, 1, 3], [3, 5, 2], [1, 3, -2], [3, 4, 6], [1, 4, 1], [0, 2, 5]]
const spots = (streets) => (String(streets) === String(FIRST) ? { pos: [[0, 0.7], [2, 0], [0.9, 1.5], [3, 0.95], [3.3, -0.25], [2.1, 1.75]] } : {})
const tableOf = ({ n, known }) => { const best = Array(n).fill(Infinity); for (const [place, charge] of known) best[place] = charge; return best }
const picture = (best, streets) => ({ nodes: range(0, best.length), edges: streets, notes: [...best], ...spots(streets) })
const inOrder = (streets, tone = {}) => ({ cells: streets.length ? streets.map(([a, b]) => `${a}→${b}`) : ['none'], tone })
const sum = (x, use) => `${x} ${use < 0 ? '-' : '+'} ${Math.abs(use)} = ${x + use}`
// The best solution with some lines changed, for the wrong answers
const changed = ({ far = 'Infinity', from = 'best', skip = 'if (best[a] === FAR) continue;', than = '>=', list = 'streets', mark = 'improved[b] = true;', rounds = 1 }) => `
function oneRound(n, known, streets) {
  const FAR = ${far}, best = Array(n).fill(FAR), improved = Array(n).fill(false);
  for (const [place, charge] of known) best[place] = charge;
  const old = best.slice(), twice = [];
  for (let round = 0; round < ${rounds}; round++) for (const [a, b, use] of ${list}) {
    ${skip}
    const sum = ${from}[a] + use;
    if (sum ${than} best[b]) continue;
    best[b] = sum;
    ${mark}
  }
  const gained = [];
  for (let v = 0; v < n; v++) if (improved[v]) gained.push([v, best[v]]);
  return gained;
}
`

export default {
  rank: 16003,
  title: 'One round over all roads',
  known: ['Bellman-Ford algorithm', 'edge relaxation'],
  also: ['one iteration of Bellman-Ford', 'relax all edges once', 'single relaxation pass'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'shortest-paths': 'negative-edges' },
  tags: ['shortest path', 'graph'],
  topics: ['dijkstra-bellman', 'graphs'],
  about: 'Electric cargo bikes use charge uphill and gain some downhill. Go through all streets once: for how many places does the table improve?',

  task: [
    'In an old town on a hill there are `n` places, numbered from 0. All streets are one-way: an entry `[a, b, use]` of `streets` leads from place `a` to place `b`, and `use` is the charge an electric cargo bike needs for it. Downhill the battery is charged, so `use` can be negative.',
    'The list `known` has an entry `[place, charge]` for each place to which a ride from the depot is known, with the least charge so far. A place that is missing there has no ride yet.',
    'Go through the streets **once**, in the given order. Whenever a ride to `a` is known and going on to `b` needs less charge than the best ride to `b` so far, or `b` has none yet, this is the new best ride to `b`, at once. Return the pairs `[place, charge]` of all places that are better off after this round than before, in rising order of the places. A first ride counts, too.',
  ],
  call: {
    name: 'oneRound',
    takes: {
      n: { type: 'int', label: 'Places', min: 1, max: 50000, most: 7 },
      known: { type: 'int[][]', label: 'Known rides (place, charge)', min: -100000000, max: 100000000, least: 0, upTo: 50000, most: 7 },
      streets: { type: 'int[][]', label: 'Streets (from, to, use)', min: -1000, max: 49999, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'int[][]',
    valid({ n, known, streets }) {
      const seen = new Set()
      for (const ride of known) {
        if (ride.length !== 2) return 'Each known ride needs a place and a charge, such as [0, 12].'
        if (ride[0] < 0 || ride[0] >= n) return `There is no place ${ride[0]}. With ${n} places the last one is ${n - 1}.`
        if (seen.has(ride[0])) return `Place ${ride[0]} stands twice among the known rides.`
        seen.add(ride[0])
      }
      for (const street of streets) {
        if (street.length !== 3) return 'Each street needs two places and its use, such as [0, 2, -5].'
        if (street[0] < 0 || street[1] < 0) return 'Places are numbered from 0.'
        if (street[0] >= n || street[1] >= n) return `There is no place ${Math.max(street[0], street[1])}. With ${n} places the last one is ${n - 1}.`
        if (street[0] === street[1]) return `A street leads from place ${street[0]} to itself.`
        if (street[2] > 1000) return 'A street uses at most 1,000.'
      }
    },
  },
  examples: [
    { in: { n: 6, known: [[0, 0], [1, 9], [2, 4], [4, 12]], streets: FIRST }, out: [[1, 7], [3, 5], [4, 8]], why: 'Place 1 goes from 9 to 7, place 3 is reached with 5, and place 4 goes from 12 to 11 and then to 8. The street from 3 to 5 came too early: nobody had been at 3 yet.' },
    { in: { n: 3, known: [[0, 0], [2, 6]], streets: [[1, 2, -4], [0, 2, 6]] }, out: [], why: 'No ride to place 1 is known, so its street is no use. From 0 to 2 it takes 6, and that is no better than the 6 that is known.' },
    { in: { n: 3, known: [[0, 0]], streets: [[0, 1, 3], [1, 2, 1], [2, 0, -5]] }, out: [[0, -1], [1, 3], [2, 4]], why: 'This circle gives back more than it uses. A second round would make all numbers smaller again, but only one is asked for.' },
  ],
  limits: [
    { is: '1 to 50,000 places', so: 'A mark for each place is no problem. Comparing each place with each street would be 5 billion steps.' },
    { is: '0 to 100,000 streets' },
    { is: 'Each use between -1,000 and 1,000', so: 'One round changes a number by at most 100 million, so everything stays far inside 32 bits.', met: ({ streets }) => streets.some((s) => s[2] === -1000) && streets.some((s) => s[2] === 1000) },
    { is: 'Each known charge between -100,000,000 and 100,000,000', met: ({ known }) => known.some((x) => x[1] === -100000000) && known.some((x) => x[1] === 100000000) },
  ],
  hints: [
    'For one street you only need two numbers and its use. What do you compare, and what if one of the two is missing?',
    'Write the new number down at once. Why can a later street of the same round already profit from it?',
    'One place may get better several times, but it stands in the answer once. What do you have to remember about it?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'one-way streets, charge known so far', directed: true }, order: { type: 'row', label: 'streets in their order' } },
    *steps(input) {
      const { streets } = input, now = tableOf(input), draw = (say, tone = {}, paths = {}, cells = {}) => ({ say, map: { ...picture(now, streets), tone, paths }, order: inOrder(streets, cells) })
      yield draw('Beside each place stands the charge of the best ride so far. ∞ means that none is known yet.')
      now[1] = 7
      yield draw('The first street: 4 to place 2, and 3 more to place 1. That is 7, less than 9.', { now: [2, 1] }, { now: [[2, 1]] }, { now: [0] })
      yield draw('The next street begins at place 3, where nobody has been yet. It is no use.', { bad: [3] }, { bad: [[3, 5]] }, { bad: [1] })
      now[3] = 5
      yield draw('From 1 to 3 the battery is charged by 2. The new 7 counts already: 7 - 2 = 5.', { now: [1, 3] }, { now: [[1, 3]] }, { now: [2] })
      now[4] = 8
      yield draw('Place 4 gets 11 first and then 8. In the answer it stands once, with 8.', { now: [4] }, { now: [[3, 4], [1, 4]] }, { now: [3, 4] })
      yield draw('After one round the places 1, 3 and 4 are better off: with 7, 5 and 8. Place 5 has to wait.', { good: [1, 3, 4] }, {}, { kept: range(0, 6) })
    },
  },
  hidden: [
    { name: 'One place without streets', in: { n: 1, known: [], streets: [] }, breaks: 'Taking it for granted that the depot is in the list. Nothing is known here and nothing gets better, so the answer is empty.' },
    { name: 'Nobody has been at the start', in: { n: 3, known: [[0, 0]], streets: [[1, 2, -5]] }, breaks: 'Calculating with a large number for "no ride". Minus 5 it is a smaller one, and place 2 would seem to be reached.', catches: ['Goes on from places without a ride'] },
    { name: 'From nowhere to nowhere, twice', in: { n: 4, known: [[3, 7]], streets: [[0, 1, -1], [1, 2, -1]] }, breaks: 'Calculating with a large number for "no ride". Then the places 1 and 2 pass it on to each other, a little smaller each time.', catches: ['Goes on from places without a ride'] },
    { name: 'One place gets better three times', in: { n: 3, known: [[0, 0], [1, 20], [2, 1]], streets: [[0, 1, 9], [2, 1, 5], [0, 1, 2]] }, breaks: 'Writing a pair for every improvement. There are three, but all at the same place.', catches: ['Lists a place for every improvement'] },
    { name: 'A lucky order', in: { n: 4, known: [[0, 0]], streets: [[0, 1, 2], [1, 2, 2], [2, 3, 2]] }, breaks: 'Reading all numbers from the list before the round. Each street builds on the one before, so place 3 is reached with 6.', catches: ['Reads the numbers from before the round', 'Leaves out places that are reached for the first time'] },
    { name: 'An unlucky order', in: { n: 4, known: [[0, 0]], streets: [[2, 3, 2], [1, 2, 2], [0, 1, 2]] }, breaks: 'Going on until nothing changes any more. After one round only place 1 is reached.', catches: ['Goes on until nothing changes'] },
    { name: 'The street leads the other way', in: { n: 2, known: [[0, 5], [1, 0]], streets: [[0, 1, 3]] }, breaks: 'Riding up a one-way street. From 1 to 0 it would be 3, but the street leads from 0 to 1.', catches: ['Uses each street in both directions'] },
    { name: 'Just as good is not better', in: { n: 3, known: [[2, 7], [0, 0], [1, 4]], streets: [[0, 1, 4], [1, 2, 3]] }, breaks: 'Listing a place whose number stays the same. Both streets lead to the value that is known already.', catches: ['Takes an equal number for a better one'] },
    { name: 'Downhill and uphill', in: { n: 3, known: [[0, 3], [1, 3], [2, 3]], streets: [[2, 1, -1000], [0, 1, 1000]] }, breaks: 'Leaving out streets that charge the battery. Place 1 gets 3 - 1,000 = -997.', catches: ['Leaves out streets with a negative use'] },
    { name: 'Smallest and largest charge', in: { n: 3, known: [[0, -100000000], [1, 100000000]], streets: [[1, 2, 1000], [0, 1, -1000]] }, breaks: 'Taking 100,000,000 for "no ride". A ride with it is known, so place 2 gets 100,001,000.', catches: ['Leaves out places that are reached for the first time'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Writing a pair for every improvement. With two streets to each place many improve more than once.', catches: ['Lists a place for every improvement', 'Reads the numbers from before the round'] },
    { name: 'Largest size, downhill in order', size: 100000, make: (r, m) => { const n = Math.min(50000, (m >> 1) + 1); return { n, known: [[0, 0]], streets: range(0, m).map((i) => [i % n, (i + 1) % n, -1000]) } }, want: ({ n }) => (n === 50000 ? range(0, n).map((v) => [v, v ? -1000 * (n + v) : -2000 * n]) : undefined), breaks: 'Reading the numbers from before the round. Each street passes its number on to the next, twice round the town.', catches: ['Reads the numbers from before the round', 'Leaves out streets with a negative use'] },
    { name: 'Largest size, no ride is known', size: 100000, make: (r, m) => { const n = Math.min(50000, Math.max(2, m >> 1)); return { n, known: [], streets: r.list(m, () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n, r.int(-1000, 0)] }) } }, want: () => [], breaks: 'Calculating with a large number for "no ride". Nobody has left the depot, so 100,000 streets downhill change nothing.', catches: ['Goes on from places without a ride'] },
    { name: 'Largest size, all just as good', size: 100000, make: (r, m) => { const n = Math.min(50000, m + 1); return { n, known: r.shuffle(range(0, n)).map((v) => [v, 3 * v]), streets: range(0, m).map((i) => [i % (n - 1), (i % (n - 1)) + 1, 3]) } }, want: () => [], breaks: 'Asking for "less than or equal". Each street leads to just the number that is known already, and the answer is empty.', catches: ['Takes an equal number for a better one'] },
  ],
  random(r, n) {
    if (n) { const size = Math.min(50000, Math.max(2, n >> 1)); return { n: size, known: r.shuffle(range(0, size)).slice(0, size - (size >> 2)).map((v) => [v, r.int(-1000, 1000)]), streets: r.list(n, () => { const a = r.int(0, size - 1); return [a, (a + r.int(1, size - 1)) % size, r.int(-1000, 1000)] }) } }
    const few = r.int(3, 6), pairs = r.shuffle(range(0, few).flatMap((a) => range(0, few).filter((b) => b !== a).map((b) => [a, b]))).slice(0, r.int(0, 8))
    return { n: few, known: r.shuffle(range(0, few)).slice(0, r.int(1, few - 1)).map((v) => [v, r.int(0, 15)]), streets: pairs.map(([a, b]) => [a, b, r.int(-4, 9)]) }
  },
  worst: (n) => ({ n, known: [[0, 0]], streets: range(1, n).map((v) => [v - 1, v, 1]) }),

  approaches: [
    {
      id: 'map-and-compare',
      name: 'Keep a map of rides and compare at the end',
      time: 'O(n log n + m)', space: 'O(n)',
      cost: 'One look into the map for each of the m streets. Putting up to 50,000 places into rising order at the end takes about 800,000 comparisons.',
      idea: [
        'A map from a place to its charge holds just the rides that are known. A place that is not in it has none, so no number has to stand for "nothing".',
        'For each street, ask whether its beginning is in the map. If so, add its use. The sum goes into the map if the end is not there yet or has a larger number.',
        'Keep a copy of the map from before the round. Which places are better off can wait until the last street is read: they are new in the map, or their number is smaller than in the copy.',
      ],
      right: 'The round is done just as the task says, in the same order, and the map always holds the newest numbers. An entry only ever gets smaller. So comparing the first number with the last one tells for certain whether anything got better, however often it changed in between.',
      use: 'When only a few of very many places are known, or when you would rather not mix the counting into the loop.',
      views: { map: { type: 'graph', label: 'one-way streets, charge known so far', directed: true }, before: { type: 'map', label: 'rides before the round' }, best: { type: 'map', label: 'best rides now' } },
      *steps(input) {
        const { known, streets } = input, before = new Map(known), best = new Map(known), now = tableOf(input)
        const draw = (at, say, vars = {}, tone = {}, paths = {}, cells = {}) => ({ at, say, vars, map: { ...picture(now, streets), tone, paths }, before: { pairs: [...before] }, best: { pairs: [...best], tone: cells } })
        yield draw('copy', `${known.length === 1 ? '1 ride is' : `${known.length} rides are`} known. Put them into a map, and keep a copy for the end.`)
        for (const [a, b, use] of streets) {
          if (!best.has(a)) { yield draw('skip', `From ${a} to ${b}: place ${a} is not in the map, so go on to the next street.`, { a, b }, { bad: [a] }, { bad: [[a, b]] }); continue }
          const old = best.get(b), way = sum(best.get(a), use), next = best.get(a) + use, better = old === undefined || next < old
          if (better) { best.set(b, next); now[b] = next }
          yield draw(['look', ...(better ? ['better'] : [])], `From ${a} to ${b}: ${way}. ${old === undefined ? 'That is the first ride to this place.' : better ? `Less than ${old}, so write it down.` : `The ${old} stays.`}`, { a, b }, { now: [a, b] }, { now: [[a, b]] }, { now: [b], pair: [a] })
        }
        const won = [...best.keys()].sort((x, y) => x - y).filter((v) => !before.has(v) || best.get(v) < before.get(v))
        yield draw('end', `The round is over. Compare both maps: ${won.length ? `${listed(won)} ${won.length === 1 ? 'is' : 'are'} new or smaller now` : 'nothing is new, and no number is smaller'}.`, {}, { good: won }, {}, { good: won })
        return won.map((v) => [v, best.get(v)])
      },
      code: {
        python: `
def one_round(n, known, streets):
    before = {place: charge for place, charge in known}        #@ copy
    best = dict(before)                              #@ copy
    for a, b, use in streets:
        if a not in best:
            continue                                 #@ skip
        if b not in best or best[a] + use < best[b]:    #@ look
            best[b] = best[a] + use                  #@ better

    gained = []
    for v in sorted(best):                           #@ end
        if v not in before or best[v] < before[v]:   #@ end
            gained.append([v, best[v]])
    return gained                                    #@ end
`,
        js: `
function oneRound(n, known, streets) {
  const before = new Map(known), best = new Map(known);    //@ copy
  for (const [a, b, use] of streets) {
    if (!best.has(a)) continue;                      //@ skip
    const sum = best.get(a) + use;                   //@ look
    if (!best.has(b) || sum < best.get(b)) {         //@ look
      best.set(b, sum);                              //@ better
    }
  }

  const gained = [];
  for (const v of [...best.keys()].sort((x, y) => x - y)) {    //@ end
    if (!before.has(v) || best.get(v) < before.get(v)) {       //@ end
      gained.push([v, best.get(v)]);
    }
  }
  return gained;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] oneRound(int n, int[][] known, int[][] streets) {
    Map<Integer, Integer> before = new HashMap<>();            //@ copy
    for (int[] ride : known) before.put(ride[0], ride[1]);     //@ copy
    Map<Integer, Integer> best = new HashMap<>(before);        //@ copy
    for (int[] street : streets) {
      Integer start = best.get(street[0]);
      if (start == null) continue;                   //@ skip
      Integer old = best.get(street[1]);             //@ look
      if (old == null || start + street[2] < old) {  //@ look
        best.put(street[1], start + street[2]);      //@ better
      }
    }

    List<int[]> gained = new ArrayList<>();
    for (int v : new TreeSet<>(best.keySet())) {     //@ end
      if (!before.containsKey(v) || best.get(v) < before.get(v)) {       //@ end
        gained.add(new int[] {v, best.get(v)});
      }
    }
    return gained.toArray(new int[0][]);             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<vector<int>> oneRound(int n, const vector<vector<int>>& known,
                             const vector<vector<int>>& streets) {
  unordered_map<int, int> before;                    //@ copy
  for (const auto& ride : known) before[ride[0]] = ride[1];    //@ copy
  unordered_map<int, int> best = before;             //@ copy
  for (const auto& street : streets) {
    auto start = best.find(street[0]);
    if (start == best.end()) continue;               //@ skip
    int sum = start->second + street[2];             //@ look
    auto old = best.find(street[1]);                 //@ look
    if (old == best.end() || sum < old->second) {    //@ look
      best[street[1]] = sum;                         //@ better
    }
  }

  vector<vector<int>> gained;
  for (auto [v, charge] : best) {                    //@ end
    auto old = before.find(v);                       //@ end
    if (old == before.end() || charge < old->second) gained.push_back({v, charge});    //@ end
  }
  sort(gained.begin(), gained.end());                //@ end
  return gained;                                     //@ end
}
`,
      },
    },
    {
      id: 'table-with-marks',
      name: 'A table with ∞, and a mark for each gain',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Setting up the table and the marks takes n steps, the round m, and collecting the answer n again. That makes about 200,000 at the largest size.',
      idea: [
        'Places are numbered, so a plain table does the work of the map. A place without a ride gets ∞ there, and then a first ride is always less than what stood there before.',
        'Each place also has a mark that says whether it got better in this round. Setting a mark twice does no harm, so it does not matter how often a number shrinks.',
        'At the end walk along the places from 0 up and pick those with a mark. They come in rising order by themselves, and nothing has to be sorted.',
      ],
      right: 'A mark is set exactly when a number shrinks, and numbers never grow again. So a place has a mark if and only if it is better off than before. As every number is written at once, later streets calculate with it, as the task demands.',
      use: 'Repeat this round until no mark is set and you have the algorithm of Bellman and Ford. It finds shortest ways even with negative lengths, as long as no circle gives back more than it takes.',
      views: { map: { type: 'graph', label: 'one-way streets, charge known so far', directed: true }, order: { type: 'row', label: 'streets in their order' }, improved: { type: 'set', label: 'places with a mark' } },
      *steps(input) {
        const { n, known, streets } = input, best = tableOf(input), marked = []
        const draw = (at, say, vars = {}, tone = {}, paths = {}, cells = {}, fresh = []) => ({ at, say, vars, map: { ...picture(best, streets), tone: { good: marked.filter((v) => !Object.values(tone).flat().includes(v)), ...tone }, paths }, order: inOrder(streets, cells), improved: { cells: [...marked], tone: { now: fresh } } })
        yield draw('begin', known.length < n ? 'Places without a ride get ∞ in the table. No place has a mark yet.' : 'The table is filled, and no place has a mark yet.')
        for (const [i, [a, b, use]] of streets.entries()) {
          const old = best[b]
          if (best[a] === Infinity) { yield draw('skip', `Street ${a}→${b}: nobody has come to ${a} yet. Whether a ride turns up later does not matter in this round.`, { a, b }, { bad: [a] }, { bad: [[a, b]] }, { bad: [i] }); continue }
          const way = sum(best[a], use), next = best[a] + use
          if (next >= old) { yield draw('keep', `Street ${a}→${b}: ${way}. ${next === old ? 'Just as much is known already' : `Place ${b} has ${old}, which is less`}, so it does not help.`, { a, b }, { now: [a, b] }, { now: [[a, b]] }, { now: [i] }); continue }
          best[b] = next
          const first = !marked.includes(b)
          if (first) marked.push(b)
          yield draw('better', `Street ${a}→${b}: ${way}, and ${old === Infinity ? '∞ stood there before' : `place ${b} had ${old}`}. ${first ? `It gets a mark, that makes ${places(marked.length)}.` : 'The mark is set already.'}`, { a, b }, { now: [a, b] }, { now: [[a, b]] }, { now: [i] }, [b])
        }
        marked.sort((x, y) => x - y)
        yield draw('end', marked.length ? `The round is over. From 0 up, the marks are at ${listed(marked)}. A further round may still help.` : 'The round is over, and no mark is set. So this table is finished, and the answer is empty.')
        return marked.map((v) => [v, best[v]])
      },
      code: {
        python: `
def one_round(n, known, streets):
    far = float("inf")
    best = [far] * n                                 #@ begin
    for place, charge in known:
        best[place] = charge
    improved = [False] * n                           #@ begin

    for a, b, use in streets:
        if best[a] == far:
            continue                                 #@ skip
        if best[a] + use >= best[b]:
            continue                                 #@ keep
        best[b] = best[a] + use                      #@ better
        improved[b] = True                           #@ better
    return [[v, best[v]] for v in range(n) if improved[v]]     #@ end
`,
        js: `
function oneRound(n, known, streets) {
  const best = Array(n).fill(Infinity);              //@ begin
  for (const [place, charge] of known) best[place] = charge;
  const improved = Array(n).fill(false);             //@ begin

  for (const [a, b, use] of streets) {
    if (best[a] === Infinity) continue;              //@ skip
    if (best[a] + use >= best[b]) continue;          //@ keep
    best[b] = best[a] + use;                         //@ better
    improved[b] = true;                              //@ better
  }

  const gained = [];                                 //@ end
  for (let v = 0; v < n; v++) {                      //@ end
    if (improved[v]) gained.push([v, best[v]]);      //@ end
  }
  return gained;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] oneRound(int n, int[][] known, int[][] streets) {
    final int FAR = Integer.MAX_VALUE;
    int[] best = new int[n];
    Arrays.fill(best, FAR);                          //@ begin
    for (int[] ride : known) best[ride[0]] = ride[1];
    boolean[] improved = new boolean[n];             //@ begin

    for (int[] street : streets) {
      int a = street[0], b = street[1], use = street[2];
      if (best[a] == FAR) continue;                  //@ skip
      if (best[a] + use >= best[b]) continue;        //@ keep
      best[b] = best[a] + use;                       //@ better
      improved[b] = true;                            //@ better
    }

    List<int[]> gained = new ArrayList<>();          //@ end
    for (int v = 0; v < n; v++) {                    //@ end
      if (improved[v]) gained.add(new int[] {v, best[v]});     //@ end
    }
    return gained.toArray(new int[0][]);             //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

vector<vector<int>> oneRound(int n, const vector<vector<int>>& known,
                             const vector<vector<int>>& streets) {
  const int FAR = INT_MAX;
  vector<int> best(n, FAR);                          //@ begin
  for (const auto& ride : known) best[ride[0]] = ride[1];
  vector<bool> improved(n, false);                   //@ begin

  for (const auto& street : streets) {
    int a = street[0], b = street[1], use = street[2];
    if (best[a] == FAR) continue;                    //@ skip
    if (best[a] + use >= best[b]) continue;          //@ keep
    best[b] = best[a] + use;                         //@ better
    improved[b] = true;                              //@ better
  }

  vector<vector<int>> gained;                        //@ end
  for (int v = 0; v < n; v++) {                      //@ end
    if (improved[v]) gained.push_back({v, best[v]});           //@ end
  }
  return gained;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Reads the numbers from before the round', js: changed({ from: 'old', skip: 'if (old[a] === FAR) continue;' }) },
    { name: 'Lists a place for every improvement', js: changed({ mark: 'twice.push([b, sum]);' }).replace('return gained;', 'return twice.sort((x, y) => x[0] - y[0]);') },
    { name: 'Goes on from places without a ride', js: changed({ far: '1000000000', skip: '' }) },
    { name: 'Goes on until nothing changes', js: changed({ rounds: 'Math.min(n, 200)' }) },
    { name: 'Uses each street in both directions', js: changed({ list: 'streets.flatMap(([x, y, z]) => [[x, y, z], [y, x, z]])' }) },
    { name: 'Takes an equal number for a better one', js: changed({ than: '>' }) },
    { name: 'Leaves out streets with a negative use', js: changed({ skip: 'if (best[a] === FAR || use < 0) continue;' }) },
    { name: 'Leaves out places that are reached for the first time', js: changed({ mark: 'if (old[b] !== FAR) improved[b] = true;' }) },
  ],
  mistakes: [
    { title: 'Calculating from the old numbers', text: 'If all sums are made from the numbers before the round, a street cannot use what the one before it has just found. That is another method, which counts streets exactly. Here the newest number always counts.', wrong: 'Reads the numbers from before the round', shows: { n: 3, known: [[0, 0]], streets: [[0, 1, 1], [1, 2, 1]] } },
    { title: 'Using the sign for endless as a number', text: 'With a negative use, a very large number minus something is a smaller one. A place nobody can reach then makes another one look reached. Ask first whether there is a ride at all.', wrong: 'Goes on from places without a ride', shows: { n: 3, known: [[0, 0]], streets: [[2, 1, -3]] } },
    { title: 'Noting each improvement', text: 'One place can improve several times in a round. The answer is about places, so each needs a mark, or its old number to compare with.', wrong: 'Lists a place for every improvement', shows: { n: 3, known: [[0, 0], [1, 9], [2, 2]], streets: [[0, 1, 7], [2, 1, 2]] } },
    { title: 'Being satisfied with equal', text: 'A ride with the same charge is no improvement. Whoever repeats such rounds until nothing changes would never come to an end with "less than or equal".', wrong: 'Takes an equal number for a better one', shows: { n: 2, known: [[0, 0], [1, 5]], streets: [[0, 1, 5]] } },
  ],
  questions: [
    { q: 'How many rounds does it take until all rides are the best ones?', a: 'Without a circle that gives back more than it takes, at most one less than there are places, because a best ride comes to no place twice. Often it is far fewer, as a lucky order of the streets does several steps in one round.' },
    { q: 'What does an empty answer mean?', a: 'Then no street can improve anything, and the next round would read the same numbers again. The table is finished, and you can stop, however many rounds were planned.' },
    { q: 'Does the order of the streets change the result?', a: 'After one round, yes, as the first sample shows: the street from 3 to 5 comes before anybody is at place 3. The finished table after many rounds is the same for every order.' },
    { q: 'Why not take the nearest place first, as Dijkstra does?', a: 'That relies on rides only getting longer. Here a street downhill gives charge back, so a place farther away can still improve a nearer one. Going through all streets does not care about the sign.' },
  ],
  related: ['shortest-path-with-negative-lengths', 'new-road-in-a-finished-table', 'find-a-negative-circle', 'cheapest-way-with-few-stops'],
}
