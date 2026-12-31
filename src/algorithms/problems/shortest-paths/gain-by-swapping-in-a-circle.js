const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const short = (x) => String(Number(x.toPrecision(3)))
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const swaps = (k) => (k === 1 ? '1 swap' : `${k} swaps`)
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const FIRST = '1,2,0,0,0,0.4,1,2,3,0,0.3,0,1,1,0,0,0,0,1,0.5,0.5,0,0,0,1'
const map = (rates, more = {}) => ({
  nodes: upTo(rates.length),
  edges: rates.flatMap((row, a) => row.flatMap((x, b) => (a !== b && x ? [[a, b, short(x)]] : []))),
  ...(String(rates) === FIRST ? { pos: [[0, 0.9], [1.35, 0.1], [1.35, 1.1], [2.7, 0.9], [1.35, 1.95]] } : {}),
  ...more,
})
const times = (rates, way) => pairs(way).map(([a, b]) => short(rates[a][b])).join(' · ')
// Ways of a first and a second table put behind each other: the best grams, and how they come about
const join = (one, two) => one.map((row, a) => row.map((_, c) => {
  let top = { x: 0, way: [], mid: a }
  for (const [m, half] of row.entries()) if (half.x * two[m][c].x > top.x * (1 + 1e-9)) top = { x: half.x * two[m][c].x, way: [...half.way, ...two[m][c].way.slice(1)], mid: m, cut: half.way.length - 1 }
  return top
}))
const plain = (rates) => rates.map((row, a) => row.map((x, b) => ({ x, way: x ? (a === b ? [a] : [a, b]) : [] })))
const gainOf = (table) => upTo(table.length).filter((a) => table[a][a].x > 1.005)
const cells = (table) => table.map((row) => row.map((c) => (c.x ? short(c.x) : '')))
// Powers of two, so that all products are exact: one planted round doubles, all others bring nothing
const planted = (n, ring, level, loss) => {
  const rates = upTo(n).map((a) => upTo(n).map((b) => { const l = a === b ? 0 : loss(a, b); return a === b ? 1 : l < 0 ? 0 : 2 ** (level[b] - level[a] - l) }))
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; rates[a][b] = 2 ** (level[b] - level[a] + (i ? 0 : 1)) })
  return { rates }
}

export default {
  rank: 460,
  title: 'Gain by swapping in a circle',
  known: ['Floyd-Warshall algorithm', 'binary lifting', 'Bellman-Ford algorithm'],
  also: ['currency arbitrage', 'arbitrage detection', 'exchange rate cycle'],
  level: 'medium',
  tags: ['graph', 'matrix', 'dynamic programming', 'binary lifting'],
  topics: ['floyd-warshall', 'dijkstra-bellman', 'graphs'],
  about: 'Children swap modelling clay, and each swap has its own rate. How soon can you hold more of a colour than you started with, by swapping in a circle?',

  task: [
    'On a schoolyard, children swap modelling clay in `n` colours, numbered from 0 to `n - 1`. For 1 gram of colour `a` you get `rates[a][b]` grams of colour `b`. A 0 means that nobody makes this swap. Keeping a colour changes nothing, so `rates[a][a]` is 1.',
    'You begin with 1 gram of a colour you choose and always swap everything you hold. Return the smallest number of swaps after which you hold more of the colour you began with, or 0 if that can never happen.',
    'Computers round when they multiply such numbers. So this is promised: a round trip that visits no colour twice brings either no gain at all, or a gain of more than one per cent.',
  ],
  call: {
    name: 'fewestSwaps',
    takes: { rates: { type: 'double[][]', label: 'Rates (row: from, column: to)', min: 0, max: 100, least: 1, upTo: 50, most: 5 } },
    gives: 'int',
    valid({ rates }) {
      const n = rates.length
      if (rates.some((row) => row.length !== n)) return `There are ${n} rows, so each row needs ${n} rates.`
      if (rates.some((row, a) => row[a] !== 1)) return 'Keeping a colour changes nothing: the rate from a colour to itself has to be 1.'
      let small = null
      const go = (way, x) => {
        for (let b = way[0]; b < n && !small; b++) {
          const next = x * rates[way.at(-1)][b]
          if (b === way[0] && way.length > 1 && next > 1 + 1e-9 && next <= 1.01) small = [...way, b]
          if (next && !way.includes(b)) go([...way, b], next)
        }
      }
      if (n <= 6) for (let a = 0; a < n; a++) go([a], 1)
      if (small) return `The round ${small.join(', ')} brings a gain, but not more than one per cent. That is excluded here.`
    },
  },
  examples: [
    { in: { rates: [[1, 2, 0, 0, 0], [0.4, 1, 2, 3, 0], [0.3, 0, 1, 1, 0], [0, 0, 0, 1, 0.5], [0.5, 0, 0, 0, 1]] }, out: 3, why: 'From 0 to 1, 2 and back to 0: 2 · 2 · 0.3 = 1.2 grams. The round over 1, 3 and 4 brings 1.5 grams, but takes 4 swaps.' },
    { in: { rates: [[1, 0.5, 0], [1.5, 1, 4], [0.2, 0.3, 1]] }, out: 2, why: 'From 1 to 2 and back: 4 · 0.3 = 1.2. If you begin with colour 0, you have to swap longer.' },
    { in: { rates: [[1, 0.1, 0], [0, 1, 0.1], [100, 0, 1]] }, out: 0, why: 'There is one round, and it gives 0.1 · 0.1 · 100 = 1 gram. That is what you had, not more.' },
  ],
  limits: [
    { is: '1 to 50 colours', so: 'There are more round trips than anybody could try. A table with 2,500 entries is small, and you can afford to go through it many times.' },
    { is: 'Rates from 0 to 100', so: 'A single good rate proves nothing. What counts is the product of all rates on the way round.' },
    { is: 'A gain is always more than one per cent', met: ({ rates }) => rates.length > 1, so: 'A product a tiny bit above 1 comes from rounding. Compare with 1.005, and you are safe on both sides.' },
  ],
  hints: [
    'Say you know the most grams of every colour that you can hold after 3 swaps. How do you get the same numbers for 4 swaps?',
    'Do this for every colour you could begin with. Where in the table do you see that you hold more than at the start?',
    'If you know the best ways with up to 4 swaps, you can put two of them behind each other. How many swaps do you know about then?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'arrow: grams you get for 1 gram', directed: true } },
    *steps({ rates }) {
      const draw = (say, way = [], look = 'pair', notes = {}, vars = {}) => ({ say, vars, map: map(rates, { tone: { [look]: [...new Set(way)] }, paths: { [look]: pairs(way) }, notes }) })
      yield draw('Five colours of clay. The arrow from 0 to 1 with a 2 says: for 1 gram of colour 0 you get 2 grams of colour 1.')
      yield draw('Swap 0 for 1 and back: 1 gram becomes 2, then 2 · 0.4 = 0.8. You have lost some.', [0, 1, 0], 'bad', { 0: '0.8 g', 1: '2 g' }, { swaps: 2, grams: 0.8 })
      yield draw('Go round over 1 and 2: you hold 2 grams, 4 grams, and then 4 · 0.3 = 1.2 grams of colour 0. A gain after 3 swaps.', [0, 1, 2, 0], 'good', { 0: '1.2 g', 1: '2 g', 2: '4 g' }, { swaps: 3, grams: 1.2 })
      yield draw('The round over 1, 3 and 4 even gives 1.5 grams. But it needs 4 swaps.', [0, 1, 3, 4, 0], 'pair', { 0: '1.5 g', 1: '2 g', 3: '6 g', 4: '3 g' }, { swaps: 4, grams: 1.5 })
      yield draw('Wanted is the fewest swaps, not the largest gain. The answer is 3.', [0, 1, 2, 0], 'good', {}, { swaps: 3 })
    },
  },
  cases: [
    { name: 'One colour', in: { rates: [[1]] } },
    { name: 'Nobody swaps', in: { rates: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] } },
    { name: 'There and back for nothing', in: { rates: [[1, 100], [0.01, 1]] } },
    { name: 'Colour 0 leads in, but not back', in: { rates: [[1, 5, 0, 0, 0], [0, 1, 3, 0, 0], [0, 0, 1, 0.5, 0], [0, 0, 0, 1, 2], [0, 0.4, 0, 0, 1]] } },
    { name: 'A round through all colours', in: { rates: [[1, 0, 0, 2, 0], [0, 1, 0, 0, 3], [0.5, 0, 1, 0, 0.1], [0, 0.5, 0, 1, 0], [0.2, 0, 1, 0, 1]] } },
    { name: 'Seven colours, the numbers go down', in: { rates: [[1, 0, 0, 0, 0, 0, 2], [0.5, 1, 0, 0, 0, 0, 0], [0, 2, 1, 0, 0, 0, 0], [0, 0, 0.5, 1, 0, 0, 0], [0, 0, 0, 2, 1, 0, 0], [0, 0, 0, 0, 0.5, 1, 0], [0, 0, 0, 0, 0, 2, 1]] } },
    { name: 'A gain of two per cent', in: { rates: [[1, 1.2, 0.3], [0.85, 1, 0.5], [0.5, 0.5, 1]] } },
    { name: 'Back to one gram, rounded on the way', in: { rates: [[1, 0.2, 0], [0, 1, 0.2], [25, 0, 1]] } },
    { name: 'A way out of exactly one gram', in: { rates: [[1, 0.4, 0, 0], [0, 1, 0.4, 0], [6.25, 0, 1, 2], [0, 0, 0.5, 1]] } },
    { name: 'Two rounds, the longer one gains more', in: { rates: [[1, 2, 0, 0, 0], [0, 1, 2, 0, 0], [0.3, 0, 1, 2, 0], [0, 0, 0, 1, 2], [2, 0, 0, 0, 1]] } },
  ],
  large: [20, 50],
  random(r, n = r.int(2, 5)) {
    if (n <= 5) return { rates: upTo(n).map((a) => upTo(n).map((b) => (a === b ? 1 : r.pick([0, 0, 0, 0.25, 0.25, 0.5, 0.5, 1, 2, 4])))) }
    return planted(n, r.shuffle(upTo(n)).slice(0, r.int(Math.ceil(n / 2), n)), r.ints(n, 0, 3), () => (r.chance(0.2) ? -1 : r.int(1, 2)))
  },
  worst: (n) => planted(n, upTo(n).reverse(), upTo(n).map((i) => i % 4), (a, b) => 1 + ((a + b) % 2)),

  approaches: [
    {
      id: 'every-round-trip',
      name: 'Try every round trip',
      time: 'O(n!)', space: 'O(n)',
      cost: 'From each colour you can go on to all that were not used yet. With 10 colours that is more than a million rounds, with 50 far too many.',
      idea: [
        'Begin with 1 gram of a colour and go on to every colour that was not used yet. Multiply by the rate at each swap. Whenever you can swap back to the first colour, look whether you hold more than 1 gram.',
        'A round looks the same from each of its colours. So count it only once: from its smallest number, and never visit a smaller one.',
      ],
      right: 'If a way comes to a colour twice, it contains a smaller round. If all together gain, then at least one of the parts gains too, with fewer swaps. So the shortest round with a gain visits no colour twice, and all of those are tried.',
      use: 'For up to about 9 colours, or to check a faster solution.',
      views: { map: { type: 'graph', label: 'green: a gain, red: none', directed: true } },
      *steps({ rates }) {
        const n = rates.length, found = []
        let best = 0
        const go = (way, x) => { for (let b = way[0]; b < n; b++) { const next = x * rates[way.at(-1)][b]; if (!next) continue; if (b === way[0] && way.length > 1) found.push({ way: [...way, b], x: next }); else if (!way.includes(b)) go([...way, b], next) } }
        for (let a = 0; a < n; a++) go([a], 1)
        yield { at: 'begin', say: 'Walk along the arrows, and look at every way that comes back to its first colour.', vars: { best }, map: map(rates) }
        for (const [i, { way, x }] of found.entries()) {
          const k = way.length - 1, gain = x > 1.005, better = gain && (!best || k < best)
          if (better) best = k
          if (i > 11 && !better) continue
          yield { at: better ? ['closed', 'best'] : 'closed', say: `Round ${way.join(', ')}: ${times(rates, way)} = ${short(x)}. ${gain ? `A gain with ${swaps(k)}${better ? ', the fewest so far' : `, but ${best} are enough`}.` : 'No gain.'}`, vars: { best }, map: map(rates, { tone: { [gain ? 'good' : 'bad']: way.slice(1) }, paths: { [gain ? 'good' : 'bad']: pairs(way) } }) }
        }
        yield { at: 'end', say: `${found.length === 1 ? 'That was the only round' : `All ${found.length} rounds are tried`}. ${best ? `The fewest swaps with a gain are ${best}.` : 'None brings a gain: 0.'}`, vars: { best }, map: map(rates) }
        return best
      },
      code: {
        python: `
def fewest_swaps(rates):
    n = len(rates)
    used = [False] * n
    best = 0                                      #@ begin

    def go(first, at, grams, swaps):
        nonlocal best
        for other in range(first, n):
            if rates[at][other] == 0:
                continue
            after = grams * rates[at][other]
            if other == first and swaps > 0:
                if after > 1.005 and (best == 0 or swaps + 1 < best):   #@ closed
                    best = swaps + 1              #@ best
            elif not used[other]:
                used[other] = True
                go(first, other, after, swaps + 1)
                used[other] = False

    for first in range(n):
        used[first] = True
        go(first, first, 1.0, 0)
    return best                                   #@ end
`,
        js: `
function fewestSwaps(rates) {
  const n = rates.length, used = Array(n).fill(false);
  let best = 0;                                   //@ begin

  function go(first, at, grams, swaps) {
    for (let other = first; other < n; other++) {
      if (rates[at][other] === 0) continue;
      const after = grams * rates[at][other];
      if (other === first && swaps > 0) {
        if (after > 1.005 && (best === 0 || swaps + 1 < best)) best = swaps + 1;   //@ closed best
      } else if (!used[other]) {
        used[other] = true;
        go(first, other, after, swaps + 1);
        used[other] = false;
      }
    }
  }

  for (let first = 0; first < n; first++) {
    used[first] = true;
    go(first, first, 1, 0);
  }
  return best;                                    //@ end
}
`,
        java: `
class Solution {
  static double[][] rates;
  static boolean[] used;
  static int best;

  static int fewestSwaps(double[][] table) {
    rates = table;
    used = new boolean[rates.length];
    best = 0;                                     //@ begin
    for (int first = 0; first < rates.length; first++) {
      used[first] = true;
      go(first, first, 1, 0);
    }
    return best;                                  //@ end
  }

  static void go(int first, int at, double grams, int swaps) {
    for (int other = first; other < rates.length; other++) {
      if (rates[at][other] == 0) continue;
      double after = grams * rates[at][other];
      if (other == first && swaps > 0) {
        if (after > 1.005 && (best == 0 || swaps + 1 < best)) best = swaps + 1;   //@ closed best
      } else if (!used[other]) {
        used[other] = true;
        go(first, other, after, swaps + 1);
        used[other] = false;
      }
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void go(const vector<vector<double>>& rates, vector<bool>& used, int& best,
        int first, int at, double grams, int swaps) {
  for (int other = first; other < (int)rates.size(); other++) {
    if (rates[at][other] == 0) continue;
    double after = grams * rates[at][other];
    if (other == first && swaps > 0) {
      if (after > 1.005 && (best == 0 || swaps + 1 < best)) best = swaps + 1;   //@ closed best
    } else if (!used[other]) {
      used[other] = true;
      go(rates, used, best, first, other, after, swaps + 1);
      used[other] = false;
    }
  }
}

int fewestSwaps(const vector<vector<double>>& rates) {
  int n = rates.size(), best = 0;                 //@ begin
  vector<bool> used(n, false);
  for (int first = 0; first < n; first++) {
    used[first] = true;
    go(rates, used, best, first, first, 1, 0);
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'one-more-swap',
      name: 'One more swap in every round',
      time: 'O(n⁴)', space: 'O(n²)',
      cost: 'In each of up to n rounds, all n² entries are made anew, and each one is the best of n products.',
      idea: [
        'Keep a table `best`. Row `a`, column `b` holds the most grams of colour `b` you can have if you began with 1 gram of `a`. After no swap you hold what you began with, and after one swap it is the table of rates.',
        'For one swap more, look at every colour `m` you could hold before the last swap: that gives `best[a][m] · rates[m][b]`. Take the largest of these products. Since `rates[b][b]` is 1, "do nothing" is among them.',
        'After each round look at the diagonal, where start and end are the same colour. The first round with a number above 1 there is the answer.',
      ],
      right: 'The last swap of a best way starts from some colour, and nobody would hold less of it than possible. So the largest product is right for every round. If there is a gain, there is one that visits no colour twice. It has at most n swaps, so n rounds are enough.',
      use: 'When it is enough to be right and short. It also shows how much you can make of each colour.',
      views: { map: { type: 'graph', label: 'most grams of each colour, start in orange', directed: true }, best: { type: 'grid', label: 'row: begin with 1 g, column: hold at the end' } },
      *steps({ rates }) {
        const n = rates.length, one = plain(rates)
        let best = one
        const draw = (at, say, vars, table, tone, more) => ({ at, say, vars, map: map(rates, more), best: { rows: cells(table), top: upTo(n), left: upTo(n), tone } })
        yield draw('begin', 'After 1 swap the best is the table of rates. On the diagonal stands 1: you kept your clay.', { swaps: 1 }, best, { kept: upTo(n).map((a) => [a, a]) }, {})
        for (let k = 2; k <= n; k++) {
          const next = join(best, one), shown = best.map((row) => [...row])
          for (let a = 0; a < n; a++) {
            const fresh = upTo(n).filter((b) => next[a][b].x > best[a][b].x * (1 + 1e-9)), back = next[a][a]
            shown[a] = next[a]
            const news = fresh.filter((b) => b !== a).map((b) => `${short(next[a][b].x)} g of ${b}`), gain = back.x > 1.005
            yield draw('row', `Up to ${k} swaps, begin with colour ${a}. ${news.length ? `New: ${list(news)}. ` : gain ? '' : 'Nothing gets better. '}${gain ? `Back in ${a} you hold ${short(back.x)} g, a gain.` : `Back in ${a} there is no gain.`}`, { swaps: k }, shown, { now: fresh.map((b) => [a, b]), [gain ? 'good' : 'kept']: [[a, a]] }, { notes: Object.fromEntries(next[a].flatMap((c, b) => (c.x ? [[b, `${short(c.x)} g`]] : []))), tone: { now: [a], pair: fresh.filter((b) => b !== a) }, paths: gain ? { good: pairs(back.way) } : { pair: fresh.flatMap((b) => pairs(next[a][b].way)) } })
          }
          best = next
          const hit = gainOf(best)
          if (hit.length) {
            yield draw('check', `The diagonal is above 1 at ${list(hit)}. With ${k - 1} there was nothing yet, so ${swaps(k)} are the fewest.`, { swaps: k }, best, { good: hit.map((a) => [a, a]) }, { tone: { good: best[hit[0]][hit[0]].way }, paths: { good: pairs(best[hit[0]][hit[0]].way) } })
            return k
          }
        }
        yield draw('end', `${n === 1 ? 'There is nothing to swap' : `No gain with up to ${swaps(n)}, so there is none at all`}. The answer is 0.`, { swaps: n }, best, { kept: upTo(n).map((a) => [a, a]) }, {})
        return 0
      },
      code: {
        python: `
def fewest_swaps(rates):
    n = len(rates)
    best = rates                                  #@ begin
    for swaps in range(2, n + 1):
        longer = [[0.0] * n for _ in range(n)]
        for a in range(n):                        #@ row
            for m in range(n):
                if best[a][m] == 0:
                    continue
                for b in range(n):
                    grams = best[a][m] * rates[m][b]   #@ row
                    if grams > longer[a][b]:
                        longer[a][b] = grams      #@ row
        best = longer
        if any(best[a][a] > 1.005 for a in range(n)):   #@ check
            return swaps                          #@ check
    return 0                                      #@ end
`,
        js: `
function fewestSwaps(rates) {
  const n = rates.length;
  let best = rates;                               //@ begin
  for (let swaps = 2; swaps <= n; swaps++) {
    const longer = Array.from({ length: n }, () => Array(n).fill(0));
    for (let a = 0; a < n; a++) {                 //@ row
      for (let m = 0; m < n; m++) {
        for (let b = 0; b < n; b++) {
          longer[a][b] = Math.max(longer[a][b], best[a][m] * rates[m][b]);   //@ row
        }
      }
    }
    best = longer;
    if (best.some((row, a) => row[a] > 1.005)) return swaps;   //@ check
  }
  return 0;                                       //@ end
}
`,
        java: `
class Solution {
  static int fewestSwaps(double[][] rates) {
    int n = rates.length;
    double[][] best = rates;                      //@ begin
    for (int swaps = 2; swaps <= n; swaps++) {
      double[][] longer = new double[n][n];
      for (int a = 0; a < n; a++) {               //@ row
        for (int m = 0; m < n; m++) {
          for (int b = 0; b < n; b++) {
            longer[a][b] = Math.max(longer[a][b], best[a][m] * rates[m][b]);   //@ row
          }
        }
      }
      best = longer;
      for (int a = 0; a < n; a++) if (best[a][a] > 1.005) return swaps;   //@ check
    }
    return 0;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestSwaps(const vector<vector<double>>& rates) {
  int n = rates.size();
  vector<vector<double>> best = rates;            //@ begin
  for (int swaps = 2; swaps <= n; swaps++) {
    vector<vector<double>> longer(n, vector<double>(n, 0));
    for (int a = 0; a < n; a++) {                 //@ row
      for (int m = 0; m < n; m++) {
        for (int b = 0; b < n; b++) {
          longer[a][b] = max(longer[a][b], best[a][m] * rates[m][b]);   //@ row
        }
      }
    }
    best = longer;
    for (int a = 0; a < n; a++) if (best[a][a] > 1.005) return swaps;   //@ check
  }
  return 0;                                       //@ end
}
`,
      },
    },
    {
      id: 'double-the-swaps',
      name: 'Double the swaps, then feel the way back',
      time: 'O(n³ log n)', space: 'O(n² log n)',
      cost: 'Two tables are joined in n³ steps. It takes about log n joins to double up, and as many again to find the exact number.',
      idea: [
        'A best way of up to 4 swaps consists of two halves of up to 2 swaps. So join the table with itself: from `a` over any colour `m` to `b`, both halves out of the same table. In this way you get the tables for 1, 2, 4, 8 swaps and so on. Keep them all.',
        'Stop as soon as the diagonal shows a gain. Say this happens at 8. Then 4 swaps are too few and 8 are enough.',
        'Now go on from the table for 4 and try to add 2 swaps, then 1. If the joined table still shows no gain, take it over. If it does, leave it. In the end you hold the largest number of swaps without a gain, and the answer is one more.',
      ],
      right: 'With more swaps allowed the numbers never get smaller, because you may also do nothing. So there is one border: below it no gain, from there on always. The steps back halve the part in which this border can lie, as in a binary search.',
      use: 'For many colours. The same idea finds the smallest number of steps for other questions about ways, if more steps never do harm.',
      views: { map: { type: 'graph', label: 'blue: first half, violet: second half', directed: true }, table: { type: 'grid', label: 'most grams, from the row to the column' } },
      *steps({ rates }) {
        const n = rates.length, tables = [plain(rates)], diagonal = upTo(n).map((a) => [a, a])
        const draw = (at, say, vars, table, tone, more) => ({ at, say, vars, map: map(rates, more), table: { rows: cells(table), top: upTo(n), left: upTo(n), tone } })
        const show = (table) => {
          const hit = gainOf(table), all = hit.length ? hit.map((a) => [a, a]) : upTo(n * n).map((i) => [Math.floor(i / n), i % n]).filter(([a, b]) => a !== b && table[a][b].cut > 0 && table[a][b].cut < table[a][b].way.length - 1)
          const top = all.reduce((p, q) => (!p || table[q[0]][q[1]].x > table[p[0]][p[1]].x ? q : p), null)
          if (!top) return { hit, text: 'Joining two ways makes nothing better.', tone: { kept: diagonal }, more: {} }
          const [a, b] = top, c = table[a][b], left = c.way.slice(0, c.cut + 1), right = c.way.slice(c.cut)
          return { hit, text: `Such as ${left.join(', ')} and then ${right.join(', ')}: ${short(c.x)} g.`, tone: { kept: hit.length ? [] : diagonal, [hit.length ? 'good' : 'now']: hit.length ? hit.map((x) => [x, x]) : [top] }, more: { tone: { now: [a], ...(a === b ? {} : { good: [b] }) }, paths: { pair: pairs(left), kept: pairs(right) } } }
        }
        let k = 1
        yield draw('begin', 'The table of rates holds the best ways with up to 1 swap. The diagonal shows no gain.', { swaps: 1 }, tables[0], { kept: diagonal }, {})
        while (!gainOf(tables.at(-1)).length && k < n) {
          tables.push(join(tables.at(-1), tables.at(-1)))
          k *= 2
          const s = show(tables.at(-1))
          yield draw('double', `Join two ways of up to ${swaps(k / 2)}. ${s.text} ${s.hit.length ? `A gain: up to ${k} are enough.` : `No gain with up to ${k}.`}`, { swaps: k }, tables.at(-1), s.tone, s.more)
        }
        if (!gainOf(tables.at(-1)).length) {
          yield draw('none', `Up to ${swaps(k)} without a gain, and there are only ${n} colours. So there is none: 0.`, { swaps: k }, tables.at(-1), { kept: diagonal }, {})
          return 0
        }
        let now = tables.at(-2), done = k / 2
        for (let i = tables.length - 3; i >= 0; i--) {
          const step = 2 ** i, longer = join(now, tables[i]), s = show(longer)
          if (!s.hit.length) { now = longer; done += step }
          yield draw('back', s.hit.length ? `${done} are too few. Add ${step}: a gain, so up to ${done + step} are enough. ${s.text} Do not take it over.` : `Add ${step}: still no gain, so ${done} are too few. Take it over.`, { swaps: done + (s.hit.length ? step : 0), done }, longer, s.tone, s.more)
        }
        yield draw('end', `With ${swaps(done)} there is no gain, with one more there is. The answer is ${done + 1}.`, { done }, now, { kept: diagonal }, {})
        return done + 1
      },
      code: {
        python: `
def fewest_swaps(rates):
    n = len(rates)

    def join(first, second):
        columns = list(zip(*second))
        return [[max(x * y for x, y in zip(row, column)) for column in columns]
                for row in first]

    def gain(table):
        return any(table[a][a] > 1.005 for a in range(n))

    tables, swaps = [rates], 1                    #@ begin
    while not gain(tables[-1]) and swaps < n:
        tables.append(join(tables[-1], tables[-1]))   #@ double
        swaps *= 2                                #@ double
    if not gain(tables[-1]):                      #@ none
        return 0                                  #@ none

    now = tables[-2]
    done = step = swaps // 2
    for table in reversed(tables[:-2]):
        step //= 2
        longer = join(now, table)                 #@ back
        if not gain(longer):                      #@ back
            now = longer
            done += step
    return done + 1                               #@ end
`,
        js: `
function fewestSwaps(rates) {
  const n = rates.length;
  const gain = (table) => table.some((row, a) => row[a] > 1.005);

  const tables = [rates];                         //@ begin
  let swaps = 1;
  while (!gain(tables.at(-1)) && swaps < n) {
    tables.push(join(tables.at(-1), tables.at(-1)));   //@ double
    swaps *= 2;                                   //@ double
  }
  if (!gain(tables.at(-1))) return 0;             //@ none

  let step = swaps / 2, done = step, now = tables.at(-2);
  for (let i = tables.length - 3; i >= 0; i--) {
    step /= 2;
    const longer = join(now, tables[i]);          //@ back
    if (gain(longer)) continue;                   //@ back
    now = longer;
    done += step;
  }
  return done + 1;                                //@ end
}

function join(first, second) {
  const n = first.length;
  const out = Array.from({ length: n }, () => Array(n).fill(0));
  for (let a = 0; a < n; a++) {
    for (let m = 0; m < n; m++) {
      for (let b = 0; b < n; b++) {
        out[a][b] = Math.max(out[a][b], first[a][m] * second[m][b]);
      }
    }
  }
  return out;
}
`,
        java: `
import java.util.*;

class Solution {
  static double[][] join(double[][] first, double[][] second) {
    int n = first.length;
    double[][] out = new double[n][n];
    for (int a = 0; a < n; a++) {
      for (int m = 0; m < n; m++) {
        for (int b = 0; b < n; b++) {
          out[a][b] = Math.max(out[a][b], first[a][m] * second[m][b]);
        }
      }
    }
    return out;
  }

  static boolean gain(double[][] table) {
    for (int a = 0; a < table.length; a++) if (table[a][a] > 1.005) return true;
    return false;
  }

  static int fewestSwaps(double[][] rates) {
    List<double[][]> tables = new ArrayList<>();
    tables.add(rates);                            //@ begin
    int swaps = 1, last = 0;
    while (!gain(tables.get(last)) && swaps < rates.length) {
      tables.add(join(tables.get(last), tables.get(last)));   //@ double
      last++;
      swaps *= 2;                                 //@ double
    }
    if (!gain(tables.get(last))) return 0;        //@ none

    int step = swaps / 2, done = step;
    double[][] now = tables.get(last - 1);
    for (int i = last - 2; i >= 0; i--) {
      step /= 2;
      double[][] longer = join(now, tables.get(i));   //@ back
      if (gain(longer)) continue;                 //@ back
      now = longer;
      done += step;
    }
    return done + 1;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

using Table = vector<vector<double>>;

Table join(const Table& first, const Table& second) {
  int n = first.size();
  Table out(n, vector<double>(n, 0));
  for (int a = 0; a < n; a++) {
    for (int m = 0; m < n; m++) {
      for (int b = 0; b < n; b++) {
        out[a][b] = max(out[a][b], first[a][m] * second[m][b]);
      }
    }
  }
  return out;
}

bool gain(const Table& table) {
  for (size_t a = 0; a < table.size(); a++) if (table[a][a] > 1.005) return true;
  return false;
}

int fewestSwaps(const Table& rates) {
  int n = rates.size(), swaps = 1;
  vector<Table> tables = {rates};                 //@ begin
  while (!gain(tables.back()) && swaps < n) {
    tables.push_back(join(tables.back(), tables.back()));   //@ double
    swaps *= 2;                                   //@ double
  }
  if (!gain(tables.back())) return 0;             //@ none

  int step = swaps / 2, done = step;
  Table now = tables[tables.size() - 2];
  for (int i = (int)tables.size() - 3; i >= 0; i--) {
    step /= 2;
    Table longer = join(now, tables[i]);          //@ back
    if (gain(longer)) continue;                   //@ back
    now = longer;
    done += step;
  }
  return done + 1;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes into the table while still reading it',
      js: `
function fewestSwaps(rates) {
  const n = rates.length, best = rates.map((row) => [...row]);
  for (let swaps = 2; swaps <= n; swaps++) {
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let m = 0; m < n; m++) best[a][b] = Math.max(best[a][b], best[a][m] * rates[m][b]);
    if (best.some((row, a) => row[a] > 1.005)) return swaps;
  }
  return 0;
}
`,
    },
    {
      name: 'Counts every product above 1 as a gain',
      js: `
function fewestSwaps(rates) {
  const n = rates.length;
  let best = rates;
  for (let swaps = 2; swaps <= n; swaps++) {
    const longer = Array.from({ length: n }, () => Array(n).fill(0));
    for (let a = 0; a < n; a++) for (let m = 0; m < n; m++) for (let b = 0; b < n; b++) longer[a][b] = Math.max(longer[a][b], best[a][m] * rates[m][b]);
    best = longer;
    if (best.some((row, a) => row[a] > 1)) return swaps;
  }
  return 0;
}
`,
    },
    {
      name: 'Begins with colour 0 only',
      js: `
function fewestSwaps(rates) {
  const n = rates.length;
  let best = rates[0];
  for (let swaps = 2; swaps <= n; swaps++) {
    best = best.map((_, b) => Math.max(...best.map((x, m) => x * rates[m][b])));
    if (best[0] > 1.005) return swaps;
  }
  return 0;
}
`,
    },
    {
      name: 'Always takes the best rate',
      js: `
function fewestSwaps(rates) {
  const n = rates.length;
  let fewest = 0;
  for (let first = 0; first < n; first++) {
    const used = new Set([first]);
    let at = first, grams = 1;
    for (let swaps = 1; swaps <= n; swaps++) {
      if (swaps > 1 && grams * rates[at][first] > 1.005) { if (!fewest || swaps < fewest) fewest = swaps; break; }
      let next = -1;
      for (let b = 0; b < n; b++) if (!used.has(b) && rates[at][b] > 0 && (next < 0 || rates[at][b] > rates[at][next])) next = b;
      if (next < 0) break;
      grams *= rates[at][next];
      used.add(next);
      at = next;
    }
  }
  return fewest;
}
`,
    },
  ],
  mistakes: [
    { title: 'Changing the table while reading it', text: 'A number that was made better in this round then counts for the next entry already, with one swap too many. A gain shows up, but the number of swaps is too small. Write into a new table.', wrong: 'Writes into the table while still reading it', shows: { rates: [[1, 2, 0], [0, 1, 2], [0.5, 0, 1]] } },
    { title: 'Comparing with exactly 1', text: 'Numbers such as 0.1 are not exact in a computer. The product 0.1 · 0.1 · 100 comes out a tiny bit above 1, and a gain is reported that does not exist. Leave some room, here 1.005.', wrong: 'Counts every product above 1 as a gain', shows: { rates: [[1, 0.1, 0], [0, 1, 0.1], [100, 0, 1]] } },
    { title: 'Beginning with one colour only', text: 'The round with the gain does not have to touch colour 0. And if it can be reached from there, the way to it and back costs swaps and clay.', wrong: 'Begins with colour 0 only', shows: { rates: [[1, 0.5, 0], [1.5, 1, 4], [0.2, 0.3, 1]] } },
    { title: 'Following the best rate', text: 'A high rate can lead to a colour that hardly anybody wants back. Only the product of the whole round counts, so all swaps have to be compared.', wrong: 'Always takes the best rate', shows: { rates: [[1, 2, 0, 0, 0], [0.4, 1, 2, 3, 0], [0.3, 0, 1, 1, 0], [0, 0, 0, 1, 0.5], [0.5, 0, 0, 0, 1]] } },
  ],
  questions: [
    { q: 'What is this called with money?', a: 'Arbitrage: changing money from one currency into others and back, and ending with more. Real rates contain a fee, and many programs look for such rounds, so a gain is small and gone quickly.' },
    { q: 'Can I turn the products into sums?', a: 'Yes. Take minus the logarithm of every rate. Then a product above 1 becomes a sum below 0, and you look for a round with a negative length, for example with Bellman-Ford. The rounding stays, so you still need some room.' },
    { q: 'How do I find the round itself?', a: 'Note for each entry which colour `m` was in the middle when it got its largest value. From the entry on the diagonal you can then take the way apart, half by half, until only single swaps are left.' },
    { q: 'Would it be better to go round twice?', a: 'For a larger gain yes: two rounds of 1.2 make 1.44. For the first gain never. If a longer way gains, one of the simple rounds in it gains as well, with fewer swaps.' },
    { q: 'Would Floyd-Warshall do the job?', a: 'It allows one colour after the other as a stop and tells you after n³ steps whether there is a gain at all. But it does not count swaps, so it cannot say which round is the shortest.' },
  ],
  related: ['find-a-negative-circle', 'shortest-paths-between-all-pairs', 'power-by-halving'],
}
