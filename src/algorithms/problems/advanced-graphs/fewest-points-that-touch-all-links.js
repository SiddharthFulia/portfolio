const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const N = (i) => `N${i}`
const S = (i) => `S${i}`
const nameOf = ([a, b]) => `${N(a)}–${S(b)}`
const boxes = (k) => (k === 1 ? '1 box' : `${k} boxes`)
const pairs = (k) => (k === 1 ? '1 pair' : `${k} pairs`)
const nearOf = (north, strings) => { const near = upTo(north).map(() => []); for (const [a, b] of strings) near[a].push(b); return near }
// Two rows, one for each side of the street
function painter(north, south, strings) {
  const wide = Math.max(north, south, 2) - 1, at = (i, k) => (k === 1 ? wide / 2 : (i * wide) / (k - 1)), lines = (some) => some.map(([a, b]) => [a, north + b])
  const base = { nodes: [...upTo(north).map(N), ...upTo(south).map(S)], edges: lines(strings), pos: [...upTo(north).map((i) => [at(i, north), 0]), ...upTo(south).map((i) => [at(i, south), 1.8])] }
  return (tone = {}, paths = {}) => ({ ...base, tone, paths: Object.fromEntries(Object.entries(paths).map(([k, some]) => [k, lines(some)])) })
}
// The largest number of pairs among the strings that touch none of the houses in `out`
function pairUp(north, south, strings, out = new Set()) {
  const near = nearOf(north, strings.filter(([a, b]) => !out.has(a) && !out.has(north + b))), partner = Array(south).fill(-1)
  const find = (a, asked) => near[a].some((b) => { if (asked.has(b)) return false; asked.add(b); if (partner[b] >= 0 && !find(partner[b], asked)) return false; partner[b] = a; return true })
  for (const a of upTo(north)) find(a, new Set())
  return partner.flatMap((a, b) => (a < 0 ? [] : [[a, b]])).sort((x, y) => x[0] - y[0])
}

export default {
  rank: 463,
  title: 'Fewest points that touch every link',
  known: ['minimum vertex cover', 'Kőnig’s theorem'],
  also: ['vertex cover in a bipartite graph', 'konig theorem', 'cover all edges with the fewest nodes'],
  level: 'very hard',
  tags: ['matching', 'graph', 'depth-first search', 'backtracking', 'recursion'],
  topics: ['graphs', 'graph-traversal'],
  about: 'Strings of lights hang across a street. Each needs power at one of its two ends. How few houses can supply all of them?',

  task: [
    'For the winter festival strings of lights are hung across a street. A string `[a, b]` leads from house `a` on the north side to house `b` on the south side. There are `north` houses on one side and `south` on the other, both numbered from 0.',
    'A string lights up as soon as one of its two houses has a power box. One box is enough for all strings of a house, however many there are.',
    'Return two lists: the houses on the north side that get a box, and those on the south side. Every string has to light up, with as few boxes as possible in all. The order does not matter, and if there are several ways, any of them is right.',
  ],
  call: {
    name: 'placeBoxes',
    takes: {
      north: { type: 'int', label: 'Houses on the north side', min: 1, max: 300, most: 5 },
      south: { type: 'int', label: 'Houses on the south side', min: 1, max: 300, most: 5 },
      strings: { type: 'int[][]', label: 'Strings (north, south)', min: 0, max: 299, least: 0, upTo: 1000, most: 9 },
    },
    gives: 'int[][]',
    valid({ north, south, strings }) {
      if (strings.some((s) => s.length !== 2)) return 'Each string needs a house on the north side and one on the south side, such as [0, 3].'
      const a = strings.find(([x]) => x >= north), b = strings.find(([, y]) => y >= south)
      if (a) return `There is no house ${a[0]} on the north side. The last one is ${north - 1}.`
      if (b) return `There is no house ${b[1]} on the south side. The last one is ${south - 1}.`
      if (new Set(strings.map(([x, y]) => x * 1000 + y)).size < strings.length) return 'Between two houses there is only one string.'
    },
  },
  same(got, want, { north, south, strings }) {
    if (!Array.isArray(got) || got.length !== 2 || !got.every(Array.isArray)) return false
    const [a, b] = got.map((xs) => new Set(xs)), fine = (xs, set, k) => set.size === xs.length && xs.every((x) => Number.isInteger(x) && x >= 0 && x < k)
    return fine(got[0], a, north) && fine(got[1], b, south) && a.size + b.size === want[0].length + want[1].length && strings.every(([x, y]) => a.has(x) || b.has(y))
  },
  examples: [
    { in: { north: 4, south: 4, strings: [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [2, 2], [3, 3]] }, out: [[0], [2, 3]], why: 'N0 supplies three strings, S2 and S3 the other four. Two boxes cannot do it: the strings N0–S0, N2–S2 and N3–S3 share no house, so each needs a box of its own.' },
    { in: { north: 3, south: 2, strings: [[0, 0], [2, 0], [1, 0]] }, out: [[], [0]], why: 'All three strings end at the same house on the south side.' },
    { in: { north: 2, south: 3, strings: [[0, 0], [1, 0], [1, 2]] }, out: [[1], [0]], why: 'House 1 on the north side takes two strings, and the one that is left needs one of its houses. So [[0, 1], []] is right as well.' },
  ],
  limits: [
    { is: '1 to 300 houses on each side', so: 'Each house can have a box or not. For 600 houses that is a number with 181 digits.' },
    { is: '0 to 1,000 strings, at most one between two houses', so: 'A single walk over all strings is cheap. Even one walk for each house is still less than a million steps.' },
  ],
  hints: [
    'Suppose you find five strings of which no two share a house. What does that say about the number of boxes?',
    'Now take the largest set of such strings. Every box should then serve exactly one of these pairs of houses. What follows for a house that is in no pair?',
    'A house without a box forces boxes on all houses at the other ends of its strings. And a box at one house of a pair means that its partner gets none.',
  ],
  asks: {
    views: { street: { type: 'graph', label: 'above: north side, below: south side' } },
    *steps({ north, south, strings }) {
      const paint = painter(north, south, strings), lit = (own) => strings.filter(([a, b]) => own.includes(a) || own.includes(north + b))
      const draw = (say, own = [], bad = []) => ({ say, street: paint({ good: own }, { good: lit(own), bad }) })
      yield draw('Four houses on the north side, N0 to N3, and four on the south side, S0 to S3. Each line is a string of lights across the street.')
      yield draw('N0 gets a power box. All three strings of this house light up.', [0])
      yield draw('Wanted are the fewest boxes that light up all seven strings.', [0], strings.filter(([a]) => a !== 0))
      yield draw('A box at N1 would light up two more strings. But N2–S2 and N3–S3 stay dark, and they share no house. That would make 4 boxes.', [0, 1], [[2, 2], [3, 3]])
      yield draw('Boxes at S2 and S3 are better: together with N0 they supply everything. That makes 3.', [0, 6, 7])
      yield draw('The answer is two lists, first the north side, then the south side: [0] and [2, 3].', [0, 6, 7])
    },
  },
  hidden: [
    { name: 'No strings', in: { north: 2, south: 3, strings: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'A single string', in: { north: 1, south: 1, strings: [[0, 0]] }, breaks: 'Code that gives a box to both houses of a string that is still dark.', catches: ['Gives a box to both houses of a string that is still dark'] },
    { name: 'One string for each house', in: { north: 4, south: 4, strings: [[0, 2], [1, 0], [2, 3], [3, 1]] }, breaks: 'Code that gives a box to both houses of a string that is still dark.', catches: ['Gives a box to both houses of a string that is still dark'] },
    { name: 'The busiest house is not needed', in: { north: 4, south: 3, strings: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 1], [3, 2]] }, breaks: 'Code that always takes the house with the most dark strings.', catches: ['Always takes the house with the most dark strings', 'Gives the box to the house in the north of every pair', 'Gives a box to both houses of a string that is still dark'] },
    { name: 'A zigzag through all houses', in: { north: 4, south: 4, strings: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2], [3, 3]] }, breaks: 'Code that gives a box to both houses of a string that is still dark.', catches: ['Gives a box to both houses of a string that is still dark'] },
    { name: 'Two bunches', in: { north: 5, south: 5, strings: [[0, 0], [1, 0], [2, 0], [3, 1], [3, 2], [3, 3], [3, 4]] }, breaks: 'Code that puts all boxes on the side with fewer houses in use.', catches: ['Gives the box to the house in the north of every pair', 'Puts all boxes on the side with fewer houses in use', 'Gives a box to both houses of a string that is still dark'] },
    { name: 'Everybody with everybody', in: { north: 3, south: 3, strings: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]] }, breaks: 'Code that gives a box to both houses of a string that is still dark.', catches: ['Gives a box to both houses of a string that is still dark'] },
    { name: 'More houses in the north', in: { north: 5, south: 2, strings: [[0, 1], [1, 0], [2, 1], [3, 0], [3, 1], [4, 1]] }, breaks: 'Code that gives the box to the house in the north of every pair.', catches: ['Gives the box to the house in the north of every pair', 'Gives a box to both houses of a string that is still dark'] },
    { name: 'Partners change first', in: { north: 4, south: 5, strings: [[0, 0], [0, 1], [1, 0], [2, 1], [2, 2], [3, 2], [3, 3], [3, 4]] }, breaks: 'Code that gives a box to both houses of a string that is still dark.', catches: ['Gives a box to both houses of a string that is still dark'] },
    { name: 'Random, size 300', size: 300, make: 'random', breaks: 'Ways that are right but too slow. “Decide each string: its north or its south house” runs out of time here.', catches: ['decide-each-string', 'Always takes the house with the most dark strings', 'Gives the box to the house in the north of every pair', 'Puts all boxes on the side with fewer houses in use', 'Gives a box to both houses of a string that is still dark'] },
    { name: 'Hardest, size 300', size: 300, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Decide each string: its north or its south house” runs out of time here.', catches: ['decide-each-string', 'Always takes the house with the most dark strings', 'Gives the box to the house in the north of every pair', 'Gives a box to both houses of a string that is still dark'] },
  ],
  random(r, n) {
    const north = n || r.int(1, 5), south = n || r.int(1, 5), most = n ? Math.floor((10 * n) / 3) : 9, strings = new Map()
    for (let tries = n ? most : r.int(1, most); tries > 0; tries--) { const a = r.chance(0.4) ? r.int(0, Math.floor(north / 3)) : r.int(0, north - 1), b = r.chance(0.4) ? r.int(0, Math.floor(south / 3)) : r.int(0, south - 1); strings.set(a * 1000 + b, [a, b]) }
    while (n && strings.size < Math.min(most, n * n)) { const a = r.int(0, n - 1), b = r.int(0, n - 1); strings.set(a * 1000 + b, [a, b]) }
    return { north, south, strings: r.shuffle([...strings.values()]) }
  },
  // A long zigzag in which everybody has a partner, and many houses that try in vain to change that
  worst(n) {
    const k = Math.max(1, n >> 1), strings = []
    for (let i = 0; i < k; i++) { strings.push([i, i]); if (i + 1 < k) strings.push([i, i + 1]) }
    for (let i = k; i < n; i++) strings.push([i, 0])
    return { north: n, south: n, strings }
  },

  approaches: [
    {
      id: 'decide-each-string',
      name: 'Decide each string: its north or its south house',
      time: 'O(m · 2ⁿ)', space: 'O(n + m)',
      cost: 'n is the number of houses, m the number of strings. Every dark string has two possibilities, and at most n boxes stand at once, so there are about 2ⁿ cases at most, with a look at all strings in each. Mostly it is far fewer.',
      idea: [
        'Take the first string that is still dark. One of its two houses **has to** get a box, there is no third possibility. So try the house in the north and solve the rest, then try the house in the south.',
        'When nothing is dark any more, compare the number of boxes with the best so far. And if a string is dark while only one box is left to be better, go back at once.',
      ],
      right: 'Every solution has a box at one end of the string that is looked at, and both ends are tried. So each solution is found, unless a branch is left because it cannot become better than one that is known already.',
      use: 'When the answer is small, up to about 20 boxes. It does not need two sides either: it also works in a network where anybody can be linked with anybody.',
      views: { street: { type: 'graph', label: 'green: houses with a box, strings that are lit' } },
      *steps({ north, south, strings }) {
        const paint = painter(north, south, strings), own = [], side = (h) => (h < north ? N(h) : S(h - north))
        let best = null
        const draw = (at, say, tone = {}, dark = [], has = own) => ({ at, say, vars: { boxes: has.length, best: best ? best.length : '∞' }, street: paint({ good: [...has], ...tone }, { good: strings.filter(([a, b]) => has.includes(a) || has.includes(north + b)), now: dark }) })
        yield draw('begin', strings.length ? 'Wanted are the fewest boxes. Each dark string gives only two possibilities: a box at its house in the north, or one at its house in the south.' : 'There is no string at all, so nothing has to be supplied.')
        const choose = function* () {
          const dark = strings.find(([a, b]) => !own.includes(a) && !own.includes(north + b))
          if (best && own.length + (dark ? 1 : 0) >= best.length) {
            yield draw('skip', dark ? `${boxes(own.length)}, and ${nameOf(dark)} is still dark. That will make at least ${own.length + 1}, not better than ${best.length}. So go back.` : `Nothing is dark any more, but it takes ${boxes(own.length)} again. Not better than ${best.length}, so go back.`, {}, dark ? [dark] : [])
            return
          }
          if (!dark) {
            const first = !best
            best = [...own]
            yield draw('best', `Nothing is dark any more. That takes ${boxes(best.length)}${best.length ? `${first ? '' : ', fewer than before'}. Remember it, and see whether another choice is better` : ', and it could not be less'}.`)
            return
          }
          for (const h of [dark[0], north + dark[1]]) {
            own.push(h)
            yield draw('try', `${nameOf(dark)} is dark. ${h < north ? 'Try' : 'Now try'} a box at ${side(h)}.`, { now: [h] }, [dark])
            yield* choose()
            own.pop()
          }
        }
        yield* choose()
        const answer = [best.filter((h) => h < north), best.filter((h) => h >= north).map((h) => h - north)]
        yield draw('end', `All possibilities are used up. ${boxes(best.length)} ${best.length === 1 ? 'is' : 'are'} the fewest${best.length ? `: ${list(best.map(side))}` : ''}.`, {}, [], best)
        return answer
      },
      code: {
        python: `
def place_boxes(north, south, strings):
    boxed = [False] * (north + south)          # a house b in the south is number north + b
    best = [True] * (north + south)

    def choose(count):
        nonlocal best
        dark = next((s for s in strings if not (boxed[s[0]] or boxed[north + s[1]])), None)
        if count + (dark is not None) >= sum(best):   #@ skip
            return                             #@ skip
        if dark is None:
            best = boxed[:]                    #@ best
            return
        for house in (dark[0], north + dark[1]):
            boxed[house] = True                #@ try
            choose(count + 1)                  #@ try
            boxed[house] = False

    choose(0)                                  #@ begin
    return [[a for a in range(north) if best[a]],   #@ end
            [b for b in range(south) if best[north + b]]]   #@ end
`,
        js: `
function placeBoxes(north, south, strings) {
  const boxed = new Set();                     // a house b in the south is number north + b
  let best = null;

  function choose() {
    const dark = strings.find(([a, b]) => !boxed.has(a) && !boxed.has(north + b));
    if (best && boxed.size + (dark ? 1 : 0) >= best.length) return;   //@ skip
    if (!dark) {
      best = [...boxed];                       //@ best
      return;
    }
    for (const house of [dark[0], north + dark[1]]) {
      boxed.add(house);                        //@ try
      choose();                                //@ try
      boxed.delete(house);
    }
  }

  choose();                                    //@ begin
  return [
    best.filter((house) => house < north),     //@ end
    best.filter((house) => house >= north).map((house) => house - north),   //@ end
  ];
}
`,
        java: `
import java.util.*;

class Solution {
  static Set<Integer> boxed;                   // a house b in the south is number north + b
  static List<Integer> best;

  static void choose(int north, int[][] strings) {
    int[] dark = null;
    for (int[] s : strings) {
      if (dark == null && !boxed.contains(s[0]) && !boxed.contains(north + s[1])) dark = s;
    }
    int least = boxed.size() + (dark == null ? 0 : 1);
    if (best != null && least >= best.size()) return;   //@ skip
    if (dark == null) {
      best = new ArrayList<>(boxed);           //@ best
      return;
    }
    for (int house : new int[] {dark[0], north + dark[1]}) {
      boxed.add(house);                        //@ try
      choose(north, strings);                  //@ try
      boxed.remove(house);
    }
  }

  static int[][] placeBoxes(int north, int south, int[][] strings) {
    boxed = new HashSet<>();
    best = null;
    choose(north, strings);                    //@ begin
    return new int[][] {
      best.stream().filter(h -> h < north).mapToInt(h -> h).toArray(),   //@ end
      best.stream().filter(h -> h >= north).mapToInt(h -> h - north).toArray(),   //@ end
    };
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

struct Street {
  int north;
  const vector<vector<int>>& strings;
  set<int> boxed, best;                        // a house b in the south is number north + b
  bool found = false;

  void choose() {
    const vector<int>* dark = nullptr;
    for (const auto& s : strings) {
      if (!dark && !boxed.count(s[0]) && !boxed.count(north + s[1])) dark = &s;
    }
    if (found && boxed.size() + (dark ? 1 : 0) >= best.size()) return;   //@ skip
    if (!dark) {
      best = boxed;                            //@ best
      found = true;
      return;
    }
    for (int house : {(*dark)[0], north + (*dark)[1]}) {
      boxed.insert(house);                     //@ try
      choose();                                //@ try
      boxed.erase(house);
    }
  }
};

vector<vector<int>> placeBoxes(int north, int south, const vector<vector<int>>& strings) {
  Street street{north, strings};
  street.choose();                             //@ begin
  vector<vector<int>> answer(2);
  for (int house : street.best) {
    if (house < north) answer[0].push_back(house);   //@ end
    else answer[1].push_back(house - north);   //@ end
  }
  return answer;
}
`,
      },
    },
    {
      id: 'ask-each-house',
      name: 'Ask of each house whether a pair is lost',
      time: 'O(n² · m)', space: 'O(n + m)',
      growth: false,
      cost: 'There are n houses. For each one the largest number of pairs is worked out anew, with up to n searches over m strings.',
      idea: [
        'Look for strings that share no house, and call their ends a **pair**. Each pair needs a box of its own, so there must be at least as many boxes as there are pairs. Kőnig’s theorem says more: for two sides exactly that many are enough.',
        'So the largest number of pairs tells how many boxes are needed, even without knowing where. Use that as a question: put a box at a house and take away its strings. If the rest has one pair less, this box was well spent and stays. If not, take it back.',
      ],
      right: 'A box is in some best solution exactly when the rest can do with one box less, and the number of pairs says whether it can. So after every box that stays, what is left is a smaller street with a best solution of its own. At the end the number of pairs is 0, and then there is no dark string.',
      use: 'When a function for the largest number of pairs is there already. It also answers the question for one single house: is it worth a box at all?',
      views: { street: { type: 'graph', label: 'green: boxes, blue: pairs in the rest' } },
      *steps({ north, south, strings }) {
        const paint = painter(north, south, strings), own = new Set(), side = (h) => (h < north ? N(h) : S(h - north))
        let now = pairUp(north, south, strings)
        const ends = (some) => some.flatMap(([a, b]) => [a, north + b])
        const draw = (at, say, tone = {}, some = now, gone = own) => ({ at, say, vars: { pairs: now.length }, street: paint({ pair: ends(some), good: [...own], ...tone }, { pair: some, gone: strings.filter(([a, b]) => gone.has(a) || gone.has(north + b)) }) })
        yield draw('count', now.length ? `At most ${pairs(now.length)} of houses can be formed that share no house: ${list(now.map(nameOf))}. Each needs a box of its own, so ${boxes(now.length)} are needed.` : 'There are no strings, so there are no pairs, and no box is needed.')
        for (const h of upTo(north + south)) {
          const rest = pairUp(north, south, strings, new Set([...own, h])), less = rest.length < now.length
          if (less) {
            own.add(h)
            now = rest
            yield draw(['without', 'box'], `Without the strings of ${side(h)} ${rest.length ? `only ${pairs(rest.length)}` : 'no pair'} can be formed. So a box at ${side(h)} saves one elsewhere. It stays.`, { now: [h] })
          } else yield draw(['without', 'keep'], now.length ? `Without the strings of ${side(h)} still ${pairs(rest.length)} can be formed. A box at ${side(h)} would save nothing, so it gets none.` : `Everything is lit, so ${side(h)} needs no box.`, { bad: [h] }, rest, new Set([...own, h]))
        }
        const answer = [upTo(north).filter((h) => own.has(h)), upTo(south).filter((b) => own.has(north + b))]
        yield draw('end', `Every house was asked. ${own.size ? `The boxes stand at ${list([...own].map(side))}` : 'Nobody gets a box'}.`)
        return answer
      },
      code: {
        python: `
def place_boxes(north, south, strings):
    near = [[] for _ in range(north)]
    for a, b in strings:
        near[a].append(b)
    boxed = [False] * (north + south)          # a house b in the south is number north + b

    def most_pairs():                          # among the strings that are still dark
        partner = [-1] * south

        def find(a, asked):
            for b in near[a]:
                if boxed[north + b] or b in asked:
                    continue
                asked.add(b)
                if partner[b] < 0 or find(partner[b], asked):
                    partner[b] = a
                    return True
            return False

        return sum(find(a, set()) for a in range(north) if not boxed[a])

    pairs = most_pairs()                       #@ count
    for house in range(north + south):
        boxed[house] = True                    #@ without
        if most_pairs() < pairs:               #@ without
            pairs -= 1                         #@ box
        else:
            boxed[house] = False               #@ keep
    return [[a for a in range(north) if boxed[a]],   #@ end
            [b for b in range(south) if boxed[north + b]]]   #@ end
`,
        js: `
function placeBoxes(north, south, strings) {
  const near = Array.from({ length: north }, () => []);
  for (const [a, b] of strings) near[a].push(b);
  // A house b in the south is number north + b
  const boxed = Array(north + south).fill(false);

  function mostPairs() {                       // among the strings that are still dark
    const partner = Array(south).fill(-1);
    const find = (a, asked) => {
      for (const b of near[a]) {
        if (boxed[north + b] || asked.has(b)) continue;
        asked.add(b);
        if (partner[b] < 0 || find(partner[b], asked)) {
          partner[b] = a;
          return true;
        }
      }
      return false;
    };
    let count = 0;
    for (let a = 0; a < north; a++) if (!boxed[a] && find(a, new Set())) count++;
    return count;
  }

  let pairs = mostPairs();                     //@ count
  for (let house = 0; house < north + south; house++) {
    boxed[house] = true;                       //@ without
    if (mostPairs() < pairs) pairs--;          //@ without box
    else boxed[house] = false;                 //@ keep
  }
  const all = [...boxed.keys()].filter((house) => boxed[house]);
  return [
    all.filter((house) => house < north),      //@ end
    all.filter((house) => house >= north).map((house) => house - north),   //@ end
  ];
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> near;
  static boolean[] boxed;                      // a house b in the south is number north + b

  static boolean find(int a, int[] partner, boolean[] asked) {
    for (int b : near.get(a)) {
      if (boxed[near.size() + b] || asked[b]) continue;
      asked[b] = true;
      if (partner[b] < 0 || find(partner[b], partner, asked)) {
        partner[b] = a;
        return true;
      }
    }
    return false;
  }

  static int mostPairs(int north, int south) { // among the strings that are still dark
    int[] partner = new int[south];
    Arrays.fill(partner, -1);
    int count = 0;
    for (int a = 0; a < north; a++) {
      if (!boxed[a] && find(a, partner, new boolean[south])) count++;
    }
    return count;
  }

  static int[] chosen(int first, int size) {
    int[] houses = new int[size];
    int count = 0;
    for (int i = 0; i < size; i++) if (boxed[first + i]) houses[count++] = i;
    return Arrays.copyOf(houses, count);
  }

  static int[][] placeBoxes(int north, int south, int[][] strings) {
    near = new ArrayList<>();
    for (int a = 0; a < north; a++) near.add(new ArrayList<>());
    for (int[] s : strings) near.get(s[0]).add(s[1]);
    boxed = new boolean[north + south];

    int pairs = mostPairs(north, south);       //@ count
    for (int house = 0; house < north + south; house++) {
      boxed[house] = true;                     //@ without
      if (mostPairs(north, south) < pairs) pairs--;   //@ without box
      else boxed[house] = false;               //@ keep
    }
    return new int[][] {chosen(0, north), chosen(north, south)};   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Street {
  int north, south;
  vector<vector<int>> near;
  vector<bool> boxed;                          // a house b in the south is number north + b

  bool find(int a, vector<int>& partner, vector<bool>& asked) {
    for (int b : near[a]) {
      if (boxed[north + b] || asked[b]) continue;
      asked[b] = true;
      if (partner[b] < 0 || find(partner[b], partner, asked)) {
        partner[b] = a;
        return true;
      }
    }
    return false;
  }

  int mostPairs() {                            // among the strings that are still dark
    vector<int> partner(south, -1);
    int count = 0;
    for (int a = 0; a < north; a++) {
      vector<bool> asked(south, false);
      if (!boxed[a] && find(a, partner, asked)) count++;
    }
    return count;
  }
};

vector<vector<int>> placeBoxes(int north, int south, const vector<vector<int>>& strings) {
  Street street{north, south, vector<vector<int>>(north), vector<bool>(north + south)};
  for (const auto& s : strings) street.near[s[0]].push_back(s[1]);

  int pairs = street.mostPairs();              //@ count
  for (int house = 0; house < north + south; house++) {
    street.boxed[house] = true;                //@ without
    if (street.mostPairs() < pairs) pairs--;   //@ without box
    else street.boxed[house] = false;          //@ keep
  }
  vector<vector<int>> answer(2);
  for (int house = 0; house < north + south; house++) {
    if (!street.boxed[house]) continue;
    if (house < north) answer[0].push_back(house);   //@ end
    else answer[1].push_back(house - north);   //@ end
  }
  return answer;
}
`,
      },
    },
    {
      id: 'one-box-for-each-pair',
      name: 'One box for each pair, and see who is forced',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'Forming the pairs takes one search over the m strings for each of the n houses in the north. The walk afterwards passes each string once.',
      idea: [
        'Form as many pairs as possible, along strings that share no house. If a house finds only partners that are taken, ask whether one of them can change to another partner.',
        'Now every pair shall get exactly one box, at one of its two houses. A house in the north without a partner gets none, so all its strings must be supplied from the south: these houses get a box. Their partners in the north then get none, so **their** strings need boxes in the south as well, and so on.',
        'Follow this until nothing new comes up. Nobody forces anything on the other pairs. There the house in the north takes the box.',
      ],
      right: [
        'All strings light up: a house in the north has a box, or it was reached by the walk, and then all houses at the other ends of its strings have one.',
        'And there are no more boxes than pairs. A house that gets a box is in a pair, for otherwise one more pair could have been formed. No pair gets two, because the partner of a box in the south was reached and has none. Fewer is impossible, as each pair needs its own.',
      ],
      use: 'The usual way. The pairs take nearly all of the time, so for a hundred thousand houses form them with a quicker method and leave the walk as it is.',
      views: { street: { type: 'graph', label: 'blue: pairs, green: boxes, violet: gets none' } },
      *steps({ north, south, strings }) {
        const paint = painter(north, south, strings), near = nearOf(north, strings), partner = Array(south).fill(-1)
        const now = () => partner.flatMap((a, b) => (a < 0 ? [] : [[a, b]])), ends = (some) => some.flatMap(([a, b]) => [a, north + b])
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, vars: {}, street: paint({ pair: ends(now()), ...tone }, { pair: now(), ...paths }) })
        yield draw('begin', strings.length ? 'First form as many pairs as possible, along strings that share no house. Every pair will need a box of its own.' : 'No strings, so no pairs and no boxes.')
        for (const a of upTo(north)) {
          if (!near[a].length) continue
          const before = [...partner], asked = new Set()
          const find = (x) => { for (const b of near[x]) { if (asked.has(b)) continue; asked.add(b); if (partner[b] < 0 || find(partner[b])) { partner[b] = x; return true } } return false }
          if (find(a)) {
            const moved = partner.flatMap((x, b) => (x >= 0 && x !== a && before[b] !== x ? [`${N(x)} changes to ${S(b)}`] : [])), b = partner.indexOf(a)
            yield draw(['pair', 'join'], moved.length ? `${N(a)} needs a partner. ${list(moved)}, and so ${S(b)} is free for ${N(a)}.` : `${N(a)} finds ${S(b)}, which is free. They are a pair.`, { now: [a, north + b] }, { now: partner.flatMap((x, y) => (x >= 0 && before[y] !== x ? [[x, y]] : [])) })
          } else yield draw('pair', `${N(a)} knows only ${list(near[a].map(S))}, and ${near[a].length === 1 ? 'its partner cannot' : 'their partners cannot'} change to anybody else. So ${N(a)} stays alone.`, { bad: [a] }, { bad: near[a].map((b) => [a, b]) })
        }
        const line = upTo(north).filter((a) => !partner.includes(a) && near[a].length), alone = line.length, served = []
        const tones = () => ({ kept: [...line], good: served.map((b) => north + b) })
        if (now().length) yield draw('alone', `${pairs(now().length)}, so ${boxes(now().length)}: one for each pair. ${alone ? `${list(line.map(N))} ${alone > 1 ? 'are' : 'is'} in no pair, so a box there would be one too many.` : 'Everybody in the north has a partner, so nothing is forced.'}`, tones())
        for (let k = 0; k < line.length; k++) {
          const a = line[k], fresh = near[a].filter((b) => !served.includes(b)), own = partner.indexOf(a)
          served.push(...fresh)
          for (const b of fresh) line.push(partner[b])
          yield draw(fresh.length ? ['walk', 'give'] : 'walk', `${own < 0 ? `${N(a)} gets no box` : `The pair ${N(a)}–${S(own)} has its box, so ${N(a)} gets none`}. ${fresh.length ? `Its ${own < 0 ? '' : 'other '}${fresh.length > 1 ? 'strings need' : 'string needs'} power from the south: a box at ${list(fresh.map(S))}.` : 'All its strings are supplied already.'}`, { ...tones(), now: [a, ...fresh.map((b) => north + b)] }, { now: fresh.map((b) => [a, b]) })
        }
        const top = upTo(north).filter((a) => partner.includes(a) && !line.includes(a)), answer = [top, [...served].sort((x, y) => x - y)]
        yield draw('end', `${top.length ? `Nobody forces anything on ${list(top.map((a) => `${N(a)}–${S(partner.indexOf(a))}`))}. There the house in the north gets the box: ${list(top.map(N))}.` : 'Every pair has its box now.'} ${boxes(top.length + served.length)} for ${pairs(now().length)}.`, { ...tones(), good: [...top, ...served.map((b) => north + b)] })
        return answer
      },
      code: {
        python: `
def place_boxes(north, south, strings):
    near = [[] for _ in range(north)]
    for a, b in strings:
        near[a].append(b)
    partner = [-1] * south                     #@ begin

    def find(a, asked):
        for b in near[a]:                      #@ pair
            if b in asked:
                continue
            asked.add(b)
            if partner[b] < 0 or find(partner[b], asked):   #@ pair
                partner[b] = a                 #@ join
                return True
        return False

    alone = [a for a in range(north) if not find(a, set())]   #@ alone
    reached = [False] * north
    boxed = [False] * south
    line = alone
    for a in line:
        reached[a] = True
        for b in near[a]:                      #@ walk
            if not boxed[b]:
                boxed[b] = True                #@ give
                line.append(partner[b])        #@ give
    return [[a for a in range(north) if not reached[a]],   #@ end
            [b for b in range(south) if boxed[b]]]   #@ end
`,
        js: `
function placeBoxes(north, south, strings) {
  const near = Array.from({ length: north }, () => []);
  for (const [a, b] of strings) near[a].push(b);
  const partner = Array(south).fill(-1);       //@ begin

  function find(a, asked) {
    for (const b of near[a]) {                 //@ pair
      if (asked.has(b)) continue;
      asked.add(b);
      if (partner[b] < 0 || find(partner[b], asked)) {   //@ pair
        partner[b] = a;                        //@ join
        return true;
      }
    }
    return false;
  }

  const line = [];
  for (let a = 0; a < north; a++) {
    if (!find(a, new Set())) line.push(a);     //@ alone
  }
  const boxed = new Set();
  for (const a of line) {
    for (const b of near[a]) {                 //@ walk
      if (boxed.has(b)) continue;
      boxed.add(b);                            //@ give
      line.push(partner[b]);                   //@ give
    }
  }
  const reached = new Set(line);
  return [[...near.keys()].filter((a) => !reached.has(a)), [...boxed]];   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> near;
  static int[] partner;

  static boolean find(int a, boolean[] asked) {
    for (int b : near.get(a)) {                //@ pair
      if (asked[b]) continue;
      asked[b] = true;
      if (partner[b] < 0 || find(partner[b], asked)) {   //@ pair
        partner[b] = a;                        //@ join
        return true;
      }
    }
    return false;
  }

  static int[] places(boolean[] marks, boolean wanted) {
    int[] all = new int[marks.length];
    int count = 0;
    for (int i = 0; i < marks.length; i++) if (marks[i] == wanted) all[count++] = i;
    return Arrays.copyOf(all, count);
  }

  static int[][] placeBoxes(int north, int south, int[][] strings) {
    near = new ArrayList<>();
    for (int a = 0; a < north; a++) near.add(new ArrayList<>());
    for (int[] s : strings) near.get(s[0]).add(s[1]);
    partner = new int[south];
    Arrays.fill(partner, -1);                  //@ begin

    List<Integer> line = new ArrayList<>();
    for (int a = 0; a < north; a++) {
      if (!find(a, new boolean[south])) line.add(a);   //@ alone
    }
    boolean[] reached = new boolean[north], boxed = new boolean[south];
    for (int k = 0; k < line.size(); k++) {
      reached[line.get(k)] = true;
      for (int b : near.get(line.get(k))) {    //@ walk
        if (boxed[b]) continue;
        boxed[b] = true;                       //@ give
        line.add(partner[b]);                  //@ give
      }
    }
    return new int[][] {places(reached, false), places(boxed, true)};   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Street {
  vector<vector<int>> near;
  vector<int> partner;

  bool find(int a, vector<bool>& asked) {
    for (int b : near[a]) {                    //@ pair
      if (asked[b]) continue;
      asked[b] = true;
      if (partner[b] < 0 || find(partner[b], asked)) {   //@ pair
        partner[b] = a;                        //@ join
        return true;
      }
    }
    return false;
  }
};

vector<vector<int>> placeBoxes(int north, int south, const vector<vector<int>>& strings) {
  Street street{vector<vector<int>>(north), vector<int>(south, -1)};   //@ begin
  for (const auto& s : strings) street.near[s[0]].push_back(s[1]);

  vector<int> line;
  for (int a = 0; a < north; a++) {
    vector<bool> asked(south, false);
    if (!street.find(a, asked)) line.push_back(a);   //@ alone
  }
  vector<bool> reached(north, false), boxed(south, false);
  for (size_t k = 0; k < line.size(); k++) {
    int a = line[k];
    reached[a] = true;
    for (int b : street.near[a]) {             //@ walk
      if (boxed[b]) continue;
      boxed[b] = true;                         //@ give
      line.push_back(street.partner[b]);       //@ give
    }
  }

  vector<vector<int>> answer(2);
  for (int a = 0; a < north; a++) if (!reached[a]) answer[0].push_back(a);   //@ end
  for (int b = 0; b < south; b++) if (boxed[b]) answer[1].push_back(b);   //@ end
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the house with the most dark strings',
      js: `
function placeBoxes(north, south, strings) {
  const own = [];
  let dark = strings.map(([a, b]) => [a, north + b]);
  while (dark.length) {
    const count = Array(north + south).fill(0);
    for (const [a, b] of dark) { count[a]++; count[b]++; }
    const house = count.indexOf(Math.max(...count));
    own.push(house);
    dark = dark.filter((s) => !s.includes(house));
  }
  return [own.filter((h) => h < north), own.filter((h) => h >= north).map((h) => h - north)];
}
`,
    },
    {
      name: 'Gives the box to the house in the north of every pair',
      js: `
function placeBoxes(north, south, strings) {
  const near = Array.from({ length: north }, () => []), partner = Array(south).fill(-1);
  for (const [a, b] of strings) near[a].push(b);
  const find = (a, asked) => near[a].some((b) => { if (asked.has(b)) return false; asked.add(b); if (partner[b] >= 0 && !find(partner[b], asked)) return false; partner[b] = a; return true; });
  for (let a = 0; a < north; a++) find(a, new Set());
  return [partner.filter((a) => a >= 0), []];
}
`,
    },
    {
      name: 'Puts all boxes on the side with fewer houses in use',
      js: `
function placeBoxes(north, south, strings) {
  const a = [...new Set(strings.map((s) => s[0]))], b = [...new Set(strings.map((s) => s[1]))];
  return a.length <= b.length ? [a, []] : [[], b];
}
`,
    },
    {
      name: 'Gives a box to both houses of a string that is still dark',
      js: `
function placeBoxes(north, south, strings) {
  const a = new Set(), b = new Set();
  for (const [x, y] of strings) if (!a.has(x) && !b.has(y)) { a.add(x); b.add(y); }
  return [[...a], [...b]];
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning with the busiest house', text: 'It sounds sensible and is often right. But three strings of the busiest house may lead to three houses that need a box anyhow, because of other strings. Then the first box was for nothing.', wrong: 'Always takes the house with the most dark strings', shows: { north: 4, south: 3, strings: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 1], [3, 2]] } },
    { title: 'Choosing a fixed side for every pair', text: 'The number of boxes is right then, but some strings stay dark. Which house of a pair gets the box depends on the houses without a partner: they force the south side first, and this goes on from pair to pair.', wrong: 'Gives the box to the house in the north of every pair', shows: { north: 2, south: 1, strings: [[0, 0], [1, 0]] } },
    { title: 'Deciding for a whole side', text: 'All houses on one side together supply everything, but that is rarely the least. Often a few houses in the north and a few in the south share the work.', wrong: 'Puts all boxes on the side with fewer houses in use', shows: { north: 3, south: 3, strings: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]] } },
    { title: 'Serving a string twice', text: 'With a box at both houses of a dark string nothing stays dark, and there are never more than twice as many boxes as needed. That is good enough for some purposes, but it is not the smallest number.', wrong: 'Gives a box to both houses of a string that is still dark', shows: { north: 1, south: 1, strings: [[0, 0]] } },
  ],
  questions: [
    { q: 'What does Kőnig’s theorem say?', a: 'In a network with two sides, the largest number of links that share no point is equal to the smallest number of points that touch all links. That the second number cannot be smaller is clear. That it is never larger is what the walk of the last approach shows.' },
    { q: 'Does it hold without two sides?', a: 'No. Take a triangle: only one link can be chosen without sharing a point, but two points are needed to touch all three. For networks of any shape no quick method is known, this problem is NP-complete.' },
    { q: 'What about the largest set of houses without a string between them?', a: 'Those are all houses that get no box. If every string touches a box, no string runs between two houses without one. So the smallest set of the one kind leaves the largest set of the other.' },
    { q: 'What if boxes have different prices?', a: 'Then it becomes a question of the cheapest border: a pipe from a source to each house in the north, one from each house in the south to a drain, as wide as the box is expensive, and very wide pipes for the strings.' },
    { q: 'Where does this come up outside of a street?', a: 'Rows and columns are two sides as well. To cover all marked cells of a table with as few whole rows and columns as possible is the same question, with a link for each marked cell.' },
  ],
  related: ['most-pairs-between-two-sides', 'can-the-points-be-split-into-two-camps'],
}
