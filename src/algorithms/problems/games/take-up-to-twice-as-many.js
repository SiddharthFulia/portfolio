const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const few = (xs, last) => (xs.length > 6 ? `${xs.slice(0, 5).join(', ')} and so on` : spoken(xs, last))
const count = (n) => (n === 1 ? '1 plate' : `${n} plates`)
// rest[i]: all dumplings from plate i on
const restOf = (plates) => { const rest = Array(plates.length + 1).fill(0); for (let i = plates.length - 1; i >= 0; i--) rest[i] = rest[i + 1] + plates[i]; return rest }
// The tree of all turns. A node: from which plate on, the largest turn so far, and how many plates led there
function allTurns(n) {
  const nodes = [], kids = [], above = []
  const open = (start, m, x, parent) => {
    const id = nodes.push({ start, m, x }) - 1
    kids.push([]); above.push(parent)
    if (parent !== null) kids[parent].push(id)
    if (start + 2 * m < n) for (let take = 1; take <= 2 * m; take++) open(start + take, Math.max(m, take), take, id)
  }
  open(0, 1, null, null)
  return { nodes, kids, above }
}

export default {
  rank: 598,
  title: 'Take up to twice as many',
  also: ['stone game ii', 'stone game with growing m', 'take first x piles up to 2m', 'maximum stones first player'],
  level: 'medium',
  tags: ['game theory', 'dynamic programming', 'memoization', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'Take plates from the front of a row, at most twice as many as the largest turn so far. How much can the first player get?',

  task: [
    'Two cousins sit before a row of plates. `plates` says how many dumplings lie on each, from left to right. They take turns, and in a turn one takes the first plates that are still there: at least one, and as many as the rule allows.',
    'The rule: call `m` the largest number of plates that anybody has taken in one turn so far. At the beginning m is 1. Whoever is to move may take up to 2 · m plates, but not more than there are. So the first turn is 1 or 2 plates, and after a turn of 2 plates up to 4 are allowed, for both.',
    'Each wants as many dumplings as possible, and both play as well as they can. Return how many the one who begins gets.',
  ],
  call: {
    name: 'mostDumplings',
    takes: { plates: { type: 'int[]', label: 'Dumplings on the plates', min: 1, max: 10000, least: 1, upTo: 100, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { plates: [7, 6, 5, 2, 9, 8, 9] }, out: 29, why: 'The first takes one plate only. Two plates would bring 13 at once, but then the other one may take four and gets 24 in one go.' },
    { in: { plates: [1, 5, 8, 2, 3, 4, 7, 8] }, out: 21, why: 'The first takes 1 + 5, the other one takes four plates with 17, and the last two bring 7 + 8. That makes 21. Beginning with one plate brings only 17.' },
    { in: { plates: [5, 1, 6] }, out: 6, why: 'With 2 plates the first gets 5 + 1 = 6, and so does the other one. With 1 plate it would be 5 against 7.' },
    { in: { plates: [4, 9] }, out: 13, why: 'Two plates are allowed right away, so the first takes them all.' },
  ],
  limits: [
    { is: '1 to 100 plates', so: 'The tree of all turns has more places than anybody can count, a number with 28 digits. But only 1,211 different situations leave a real choice.' },
    { is: '1 to 10,000 dumplings on a plate', so: 'All together that is at most a million, so an `int` is enough.' },
  ],
  hints: [
    'Suppose 5 plates are left and it is your turn. Which one other number do you need to know before you can work out the best result?',
    'You get what the other one leaves behind. If all plates that are left hold 33 dumplings and the other one will get 9 of what you leave, how many do you get?',
    'A situation is fixed by two numbers: the first plate that is left, and m. Which situations do you need before you can judge this one?',
  ],
  asks: {
    views: { plates: { type: 'row', label: 'dumplings on the plates' } },
    *steps({ plates }) {
      const draw = (say, vars, tone = {}) => ({ say, vars, plates: { cells: plates, tone } })
      yield draw('Seven plates. m is the largest turn so far, and 2 · m plates may be taken. At the beginning m is 1, so 1 or 2 plates are allowed.', { m: 1 }, { now: [0, 1] })
      yield draw('Taking plates out of the middle is not allowed, not even the full ones. Only from the front.', { m: 1 }, { bad: [4, 5] })
      yield draw('Say the first takes 2 plates. That is 7 + 6 = 13 dumplings. The largest turn is 2 now, so up to 4 plates are allowed.', { m: 2 }, { good: [0, 1] })
      yield draw('The other one uses that and takes 4 plates with 24 dumplings. Then the first gets the last 9 and has 22 in all.', { m: 4 }, { good: [0, 1, 6], pair: [2, 3, 4, 5] })
      yield draw('Another first move is better: with it the first gets 29, however well the other one plays. Return 29.', { m: 1 }, { good: [0] })
    },
  },
  cases: [
    { name: 'One plate', in: { plates: [8] } },
    { name: 'One plate too many', in: { plates: [1, 1, 1] } },
    { name: 'All plates are equal', in: { plates: [2, 2, 2, 2, 2, 2, 2, 2] } },
    { name: 'The feast is at the end', in: { plates: [1, 1, 1, 1, 1, 90] } },
    { name: 'The feast is at the front', in: { plates: [90, 1, 1, 1, 1, 1] } },
    { name: 'A small turn after a large one', in: { plates: [6, 5, 4, 2, 1, 3, 7, 7] } },
    { name: 'The large turn still counts', in: { plates: [6, 8, 3, 7, 4, 2, 7, 8, 4] } },
    { name: 'Ten plates', in: { plates: [3, 9, 2, 7, 5, 8, 1, 6, 4, 9] } },
    { name: 'Full plates', in: { plates: [10000, 1, 10000, 10000] } },
  ],
  large: [15, 100],
  random: (r, n) => ({ plates: n ? r.ints(n, 1, 10000) : r.ints(r.int(1, 8), 1, 9) }),
  worst: (n) => ({ plates: upTo(n).map((i) => ((i * 7919) % 97) + 1) }),

  approaches: [
    {
      id: 'try-every-turn',
      name: 'Try every turn to the end',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each plate more makes the tree nearly twice as large. For 7 plates it has 15 places, for 20 plates 20,431.',
      idea: [
        'Call the best result for the one who is to move `most`. It depends on two things: where the row begins now, and how many plates may be taken.',
        'If all plates that are left may be taken, take them. Nobody can get more than everything.',
        'Otherwise try each number of plates. After your turn the other one is in the same position as you were, with a shorter row and perhaps a larger m, and gets the best result there. All the rest is yours, now or later. So `most = rest − what the other one gets`, and you choose the turn after which the other one gets the least.',
      ],
      right: 'Every dumpling ends up with one of the two. So to get the most is the same as to leave the least to the other one. All allowed turns are tried, and for each the best play of the other one is worked out in the same way. The row gets shorter each time, until everything may be taken.',
      use: 'For up to about 25 plates, and to see what a situation consists of.',
      views: { plates: { type: 'row', label: 'plates that are left' }, tree: { type: 'tree', label: 'plates taken in each turn, below it: most' } },
      *steps({ plates }) {
        const n = plates.length, rest = restOf(plates), { nodes, kids, above } = allTurns(n), most = [], done = []
        const wayTo = (id) => { const way = []; for (let x = id; x !== null; x = above[x]) way.unshift(x); return way }
        const draw = (at, say, id, tones = {}) => {
          const { start, m } = nodes[id], way = wayTo(id), shown = n > 7 ? kids.map((list, x) => (x === id || x === above[id] ? list : list.filter((c) => way.includes(c)))) : kids
          const see = (ids) => ids.filter((x) => !x || shown.some((list) => list.includes(x)))
          return {
            at, say, vars: { start, m },
            plates: { cells: plates, tone: { gone: upTo(start), ...tones } },
            tree: { cells: nodes.map(({ x }) => x ?? 0), kids: shown, notes: Object.fromEntries(see(done).map((x) => [x, most[x]])), tone: { kept: see(done.filter((x) => !way.includes(x))), now: way } },
          }
        }
        yield draw('begin', `How many of the ${rest[0]} dumplings can the one who is to move get? most stands for that. It depends on where the row begins (start) and on m.`, 0)
        function* visit(id) {
          const { start, m } = nodes[id], left = n - start
          if (!kids[id].length) {
            most[id] = rest[start]
            done.push(id)
            yield draw('all', `${left === 1 ? '1 plate is' : `${left} plates are`} left, and up to ${2 * m} may be taken. So take ${left === 1 ? 'it' : 'them all'}: most is ${rest[start]}.`, id, { good: upTo(n).slice(start) })
            return
          }
          yield draw('try', `${count(left)} left, and up to ${2 * m} may be taken. Try ${spoken(upTo(2 * m).map((x) => x + 1), 'or')}, and see each time what the other one gets then.`, id, { now: upTo(n).slice(start, start + 2 * m) })
          for (const kid of kids[id]) yield* visit(kid)
          const gets = kids[id].map((kid) => most[kid]), least = Math.min(...gets), x = gets.indexOf(least) + 1
          most[id] = rest[start] - least
          done.push(id)
          yield draw(['try', 'rest'], `After ${few(gets.map((_, i) => i + 1), 'or')} plates the other one gets ${few(gets, 'or')}. ${least} is the least, so take ${x} and get ${rest[start]} − ${least} = ${most[id]} of the ${rest[start]} that are left.`, id, { good: upTo(n).slice(start, start + x) })
        }
        yield* visit(0)
        yield draw('begin', `The one who begins gets ${most[0]} of the ${rest[0]}. The tree has ${nodes.length} ${nodes.length === 1 ? 'place' : 'places'}, and it would have thousands for 20 plates.`, 0)
        return most[0]
      },
      code: {
        python: `
def most_dumplings(plates):
    n = len(plates)

    def most(start, m):
        rest = sum(plates[start:])
        if start + 2 * m >= n:
            return rest                                #@ all
        other = rest
        for x in range(1, 2 * m + 1):
            other = min(other, most(start + x, max(m, x)))   #@ try
        return rest - other                            #@ rest

    return most(0, 1)                                  #@ begin
`,
        js: `
function mostDumplings(plates) {
  const n = plates.length;

  function most(start, m) {
    let rest = 0;
    for (let i = start; i < n; i++) rest += plates[i];
    if (start + 2 * m >= n) return rest;               //@ all
    let other = rest;
    for (let x = 1; x <= 2 * m; x++) {
      other = Math.min(other, most(start + x, Math.max(m, x)));   //@ try
    }
    return rest - other;                               //@ rest
  }

  return most(0, 1);                                   //@ begin
}
`,
        java: `
class Solution {
  static int mostDumplings(int[] plates) {
    return most(plates, 0, 1);                         //@ begin
  }

  static int most(int[] plates, int start, int m) {
    int rest = 0;
    for (int i = start; i < plates.length; i++) rest += plates[i];
    if (start + 2 * m >= plates.length) return rest;   //@ all
    int other = rest;
    for (int x = 1; x <= 2 * m; x++) {
      other = Math.min(other, most(plates, start + x, Math.max(m, x)));   //@ try
    }
    return rest - other;                               //@ rest
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int most(const vector<int>& plates, int start, int m) {
  int n = plates.size(), rest = 0;
  for (int i = start; i < n; i++) rest += plates[i];
  if (start + 2 * m >= n) return rest;                 //@ all
  int other = rest;
  for (int x = 1; x <= 2 * m; x++) {
    other = min(other, most(plates, start + x, max(m, x)));   //@ try
  }
  return rest - other;                                 //@ rest
}

int mostDumplings(const vector<int>& plates) {
  return most(plates, 0, 1);                           //@ begin
}
`,
      },
    },
    {
      id: 'remember-place-and-m',
      name: 'Remember the answer for each place and m',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'A situation is a place in the row and a value of m, so there are fewer than n² of them. For each one up to 2 · m turns are compared, and that is at most n.',
      idea: [
        'In the tree the same situation comes up in several places. If plates 4, 5 and 6 are left and up to 4 may be taken, it does not matter who has eaten what before. The best result from there is always the same.',
        'So write it down when it is found, and look it up the next time.',
        'The place alone is not enough to find it again. **m belongs to it**: from the same plate one may get much more with a larger m. The key is the pair of both.',
      ],
      right: 'What can still happen depends only on the plates that are left and on how many may be taken. What was eaten before changes neither. So two situations with the same place and the same m have the same best result, and one calculation is enough for both.',
      use: 'The shortest step from the first solution to a fast one. It works out only those situations that can really come up.',
      views: { plates: { type: 'row', label: 'plates that are left' }, known: { type: 'map', label: 'written down: from which plate and m, most' } },
      *steps({ plates }) {
        const n = plates.length, rest = restOf(plates), known = new Map(), key = (start, m) => `${start}, m ${m}`
        const draw = (at, say, start, m, tones = {}, keys = {}) => ({ at, say, vars: { start, m }, plates: { cells: plates, tone: { gone: upTo(start), ...tones } }, known: { pairs: known, tone: keys } })
        let again = 0
        yield draw('begin', `Nothing is written down yet. We ask for plate 0 and m = 1, the beginning. Every answer that is found goes into the list, with its place and its m.`, 0, 1)
        function* most(start, m) {
          const here = key(start, m), all = upTo(n)
          if (known.has(here)) {
            again++
            yield draw('known', `Plate ${start} with m = ${m} once more. It is written down: ${known.get(here)}. Nothing has to be worked out.`, start, m, { pair: all.slice(start) }, { good: [here] })
            return known.get(here)
          }
          if (start + 2 * m >= n) {
            known.set(here, rest[start])
            yield draw('all', `From plate ${start} on with m = ${m}: up to ${2 * m} may be taken, and only ${n - start} ${n - start > 1 ? 'are' : 'is'} left. Take all, ${rest[start]}, and write it down.`, start, m, { good: all.slice(start) }, { now: [here] })
            return rest[start]
          }
          const gets = []
          for (let x = 1; x <= 2 * m; x++) gets.push(yield* most(start + x, Math.max(m, x)))
          const least = Math.min(...gets), x = gets.indexOf(least) + 1
          known.set(here, rest[start] - least)
          yield draw(['try', 'note'], `From plate ${start} with m = ${m}: after ${few(gets.map((_, i) => i + 1), 'or')} plates the other one gets ${few(gets, 'or')}. Take ${x} and get ${rest[start]} − ${least} = ${rest[start] - least}. Write it down.`, start, m, { good: all.slice(start, start + x) }, { now: [here], pair: gets.map((_, i) => key(start + i + 1, Math.max(m, i + 1))) })
          return rest[start] - least
        }
        const answer = yield* most(0, 1)
        yield draw('begin', `The one who begins gets ${answer}. ${known.size} answer${known.size > 1 ? 's were' : ' was'} worked out, and ${again ? `${again} time${again > 1 ? 's' : ''} one of them was used again` : 'none of them was needed twice in such a short row'}.`, 0, 1, {}, { good: [key(0, 1)] })
        return answer
      },
      code: {
        python: `
def most_dumplings(plates):
    n = len(plates)
    rest = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        rest[i] = rest[i + 1] + plates[i]
    known = {}

    def most(start, m):
        if (start, m) in known:
            return known[start, m]                     #@ known
        if start + 2 * m >= n:
            known[start, m] = rest[start]              #@ all
            return rest[start]
        other = rest[start]
        for x in range(1, 2 * m + 1):
            other = min(other, most(start + x, max(m, x)))   #@ try
        known[start, m] = rest[start] - other          #@ note
        return known[start, m]

    return most(0, 1)                                  #@ begin
`,
        js: `
function mostDumplings(plates) {
  const n = plates.length;
  const rest = Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) rest[i] = rest[i + 1] + plates[i];
  const known = new Map();

  function most(start, m) {
    const key = start * (n + 1) + m;
    if (known.has(key)) return known.get(key);         //@ known
    if (start + 2 * m >= n) {
      known.set(key, rest[start]);                     //@ all
      return rest[start];
    }
    let other = rest[start];
    for (let x = 1; x <= 2 * m; x++) {
      other = Math.min(other, most(start + x, Math.max(m, x)));   //@ try
    }
    known.set(key, rest[start] - other);               //@ note
    return rest[start] - other;
  }

  return most(0, 1);                                   //@ begin
}
`,
        java: `
class Solution {
  static int n;
  static int[] rest;
  static int[][] known;

  static int mostDumplings(int[] plates) {
    n = plates.length;
    rest = new int[n + 1];
    for (int i = n - 1; i >= 0; i--) rest[i] = rest[i + 1] + plates[i];
    known = new int[n + 1][n + 1];
    return most(0, 1);                                 //@ begin
  }

  static int most(int start, int m) {
    if (known[start][m] > 0) return known[start][m];   //@ known
    if (start + 2 * m >= n) {
      known[start][m] = rest[start];                   //@ all
      return rest[start];
    }
    int other = rest[start];
    for (int x = 1; x <= 2 * m; x++) {
      other = Math.min(other, most(start + x, Math.max(m, x)));   //@ try
    }
    known[start][m] = rest[start] - other;             //@ note
    return known[start][m];
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int most(const vector<int>& rest, vector<vector<int>>& known, int start, int m) {
  int n = rest.size() - 1;
  if (known[start][m] > 0) return known[start][m];     //@ known
  if (start + 2 * m >= n) {
    known[start][m] = rest[start];                     //@ all
    return rest[start];
  }
  int other = rest[start];
  for (int x = 1; x <= 2 * m; x++) {
    other = min(other, most(rest, known, start + x, max(m, x)));   //@ try
  }
  known[start][m] = rest[start] - other;               //@ note
  return known[start][m];
}

int mostDumplings(const vector<int>& plates) {
  int n = plates.size();
  vector<int> rest(n + 1, 0);
  for (int i = n - 1; i >= 0; i--) rest[i] = rest[i + 1] + plates[i];
  vector<vector<int>> known(n + 1, vector<int>(n + 1, 0));
  return most(rest, known, 0, 1);                      //@ begin
}
`,
      },
    },
    {
      id: 'table-from-the-end',
      name: 'Fill a table from the last plate to the first',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'The table has n rows and n columns. Where not everything may be taken, a cell compares 2 · m others. For 100 plates that is about 90,000 steps.',
      idea: [
        'A turn always leads to a plate further right. So begin at the last plate and go to the left. Then all results that are needed stand in the table already, and no recursion is necessary.',
        'One row for each plate, one column for each m. If 2 · m plates are at least as many as are left, the cell holds everything that is left. Otherwise look at the cells for each number of plates x: they stand x rows further down, in the column of the larger one of m and x.',
        'The answer stands in the first row under m = 1. The table also holds cells that can never come up, such as plate 0 with m = 3. They cost a little time and do no harm.',
      ],
      right: 'A cell only asks for cells in lower rows, and these are filled already. None of them lies outside the table: cells are compared only if 2 · m is smaller than the number of plates left, so x stays below n as well. So each cell gets the true best result by the same rule as before.',
      use: 'When the recursion would go too deep, or when you want to see all situations at a glance.',
      views: { table: { type: 'grid', label: 'most: row = first plate left, column = m' }, plates: { type: 'row', label: 'plates that are left' } },
      *steps({ plates }) {
        const n = plates.length, rest = restOf(plates), wide = Math.floor((n - 1) / 2) + 1
        // From this column on everything may be taken in every row, so one column stands for all larger m
        // So many plates are gone at least when m is reached: the turn of m plates itself, and before it one of half as many
        const gone = (m) => (m < 2 ? 0 : m + gone(Math.ceil(m / 2)))
        const most = upTo(n).map(() => Array(wide).fill('')), never = upTo(n).flatMap((start) => upTo(wide).filter((c) => gone(c + 1) > start).map((c) => [start, c]))
        const cellOf = (start, m) => [start, Math.min(m, wide) - 1]
        const draw = (at, say, start, vars = {}, tone = {}, tones = {}) => ({
          at, say, vars, table: { rows: most, top: upTo(wide).map((c) => (c + 1 < wide ? `m=${c + 1}` : `m≥${wide}`)), left: upTo(n), tone },
          plates: { cells: plates, tone: start === null ? {} : { gone: upTo(start), ...tones } },
        })
        yield draw('begin', `Each cell will say how much the one to move gets from this plate on with this m. We fill the last row first.`, null)
        for (let start = n - 1; start >= 0; start--) {
          const free = upTo(wide).filter((c) => start + 2 * (c + 1) >= n)
          for (let m = 1; start + 2 * m < n; m++) {
            const from = upTo(2 * m).map((i) => cellOf(start + i + 1, Math.max(m, i + 1))), gets = from.map(([r, c]) => most[r][c]), least = Math.min(...gets), x = gets.indexOf(least) + 1
            most[start][m - 1] = rest[start] - least
            yield draw(['try', 'rest'], `From plate ${start} with m = ${m}: after ${few(gets.map((_, i) => i + 1), 'or')} plates the other one gets ${few(gets, 'or')}. Take ${x}, so that you get ${rest[start]} − ${least} = ${rest[start] - least}.`, start, { start, m }, { pair: from, good: [from[x - 1]], now: [[start, m - 1]] }, { good: upTo(n).slice(start, start + x) })
          }
          if (free.length) {
            for (const c of free) most[start][c] = rest[start]
            const from = free[0] + 1
            yield draw('all', `${n - start === 1 ? '1 plate is' : `${n - start} plates are`} left from plate ${start} on. With m = ${from} or more ${n - start === 1 ? 'it' : 'all of them'} may be taken: ${rest[start]}.`, start, { start, m: from }, { now: free.map((c) => [start, c]) }, { good: upTo(n).slice(start) })
          }
        }
        yield draw('end', `The cell for plate 0 and m = 1 is the beginning. The one who begins gets ${most[0][0]}.${never.length ? ' The faint cells never come up: so large an m needs more plates before it.' : ''}`, 0, { start: 0, m: 1 }, { gone: never, good: [[0, 0]] })
        return most[0][0]
      },
      code: {
        python: `
def most_dumplings(plates):
    n = len(plates)
    rest = [0] * (n + 1)
    most = [[0] * (n + 1) for _ in range(n)]           #@ begin
    for start in range(n - 1, -1, -1):
        rest[start] = rest[start + 1] + plates[start]
        for m in range(1, n + 1):
            if start + 2 * m >= n:
                most[start][m] = rest[start]           #@ all
                continue
            other = rest[start]
            for x in range(1, 2 * m + 1):
                other = min(other, most[start + x][max(m, x)])   #@ try
            most[start][m] = rest[start] - other       #@ rest
    return most[0][1]                                  #@ end
`,
        js: `
function mostDumplings(plates) {
  const n = plates.length;
  const rest = Array(n + 1).fill(0);
  const most = plates.map(() => Array(n + 1).fill(0));   //@ begin
  for (let start = n - 1; start >= 0; start--) {
    rest[start] = rest[start + 1] + plates[start];
    for (let m = 1; m <= n; m++) {
      if (start + 2 * m >= n) {
        most[start][m] = rest[start];                  //@ all
        continue;
      }
      let other = rest[start];
      for (let x = 1; x <= 2 * m; x++) {
        other = Math.min(other, most[start + x][Math.max(m, x)]);   //@ try
      }
      most[start][m] = rest[start] - other;            //@ rest
    }
  }
  return most[0][1];                                   //@ end
}
`,
        java: `
class Solution {
  static int mostDumplings(int[] plates) {
    int n = plates.length;
    int[] rest = new int[n + 1];
    int[][] most = new int[n][n + 1];                  //@ begin
    for (int start = n - 1; start >= 0; start--) {
      rest[start] = rest[start + 1] + plates[start];
      for (int m = 1; m <= n; m++) {
        if (start + 2 * m >= n) {
          most[start][m] = rest[start];                //@ all
          continue;
        }
        int other = rest[start];
        for (int x = 1; x <= 2 * m; x++) {
          other = Math.min(other, most[start + x][Math.max(m, x)]);   //@ try
        }
        most[start][m] = rest[start] - other;          //@ rest
      }
    }
    return most[0][1];                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostDumplings(const vector<int>& plates) {
  int n = plates.size();
  vector<int> rest(n + 1, 0);
  vector<vector<int>> most(n, vector<int>(n + 1, 0));   //@ begin
  for (int start = n - 1; start >= 0; start--) {
    rest[start] = rest[start + 1] + plates[start];
    for (int m = 1; m <= n; m++) {
      if (start + 2 * m >= n) {
        most[start][m] = rest[start];                  //@ all
        continue;
      }
      int other = rest[start];
      for (int x = 1; x <= 2 * m; x++) {
        other = min(other, most[start + x][max(m, x)]);   //@ try
      }
      most[start][m] = rest[start] - other;            //@ rest
    }
  }
  return most[0][1];                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes as many plates as allowed',
      js: `
function mostDumplings(plates) {
  const got = [0, 0];
  let start = 0, m = 1, who = 0;
  while (start < plates.length) {
    const x = Math.min(2 * m, plates.length - start);
    for (let i = 0; i < x; i++) got[who] += plates[start + i];
    start += x;
    m = Math.max(m, x);
    who = 1 - who;
  }
  return got[0];
}
`,
    },
    {
      name: 'Leaves m at 1, so nobody ever takes more than two plates',
      js: `
function mostDumplings(plates) {
  const n = plates.length, rest = Array(n + 1).fill(0), most = Array(n + 2).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    rest[i] = rest[i + 1] + plates[i];
    most[i] = rest[i] - Math.min(most[i + 1], most[i + 2]);
  }
  return most[0];
}
`,
    },
    {
      name: 'Lets m shrink again after a small turn',
      js: `
function mostDumplings(plates) {
  const n = plates.length, rest = Array(n + 1).fill(0), known = new Map();
  for (let i = n - 1; i >= 0; i--) rest[i] = rest[i + 1] + plates[i];
  const most = (start, m) => {
    if (start + 2 * m >= n) return rest[start];
    const key = start * 1000 + m;
    if (known.has(key)) return known.get(key);
    let other = rest[start];
    for (let x = 1; x <= 2 * m; x++) other = Math.min(other, most(start + x, x));
    known.set(key, rest[start] - other);
    return rest[start] - other;
  };
  return most(0, 1);
}
`,
    },
    {
      name: 'Returns the lead over the other one, not the own dumplings',
      js: `
function mostDumplings(plates) {
  const n = plates.length, rest = Array(n + 1).fill(0), known = new Map();
  for (let i = n - 1; i >= 0; i--) rest[i] = rest[i + 1] + plates[i];
  const most = (start, m) => {
    if (start + 2 * m >= n) return rest[start];
    const key = start * 1000 + m;
    if (known.has(key)) return known.get(key);
    let other = rest[start];
    for (let x = 1; x <= 2 * m; x++) other = Math.min(other, most(start + x, Math.max(m, x)));
    known.set(key, rest[start] - other);
    return rest[start] - other;
  };
  return 2 * most(0, 1) - rest[0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Always taking as many as possible', text: 'A large turn brings dumplings now, and it also gives the other one more room. With 7, 6, 5, 2, 9, 8, 9 two plates bring 13 at once, but then up to four may be taken, and the other one gets 24 of them.', wrong: 'Always takes as many plates as allowed', shows: { plates: [7, 6, 5, 2, 9, 8, 9] } },
    { title: 'Forgetting that m grows', text: 'If only one or two plates were allowed all the time, the place in the row would be enough to know. Here the largest turn so far decides as well, so a list with one number for each plate is too little.', wrong: 'Leaves m at 1, so nobody ever takes more than two plates', shows: { plates: [1, 1, 1, 1, 1, 90] } },
    { title: 'Taking the last turn for m', text: 'm is the largest turn of the whole meal, not the last one. After turns of 2 and 1 plates it is still 2. So the new m is the larger one of m and x.', wrong: 'Lets m shrink again after a small turn', shows: { plates: [1, 5, 8, 2, 3, 4, 7, 8] } },
    { title: 'Returning the lead', text: 'Asked is how many dumplings the first one gets. Whoever works with leads has to turn the result back at the end: the total and the lead added up, divided by two.', wrong: 'Returns the lead over the other one, not the own dumplings', shows: { plates: [5, 1, 6] } },
  ],
  questions: [
    { q: 'Why is it enough to know what the other one gets?', a: 'Because nothing is lost: each dumpling goes to one of the two. If 39 are left and the other one will get 17 of them, the remaining 22 are yours, no matter in how many turns you collect them.' },
    { q: 'Does the first one always get at least half?', a: 'No. With three plates of 1, 1 and 9 the first gets at most 2, because three plates are more than the first turn allows. The other one then takes the 9.' },
    { q: 'How do I find out which turns were the best?', a: 'Keep the table. Begin at plate 0 with m = 1, and look for the x after which the other one gets the least. Then go to plate x with the larger one of m and x, and do the same there for the other one.' },
    { q: 'How large can m get?', a: 'It can double with each turn at most: 2 plates, then 4, then 8. Together these are 14 plates. In general at least 2 · m − 2 plates are gone when m is reached, so with 100 plates m never gets above 51.' },
    { q: 'What is different from taking from both ends?', a: 'There a situation is a part of the row with a left and a right end. Here the row always ends at the last plate, and the second number is m. In both games two numbers fix a situation, and a table with two directions holds all of them.' },
  ],
  related: ['take-from-either-end', 'take-one-to-k-stones'],
}
