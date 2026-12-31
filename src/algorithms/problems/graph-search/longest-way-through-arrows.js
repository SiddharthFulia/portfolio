const things = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const swaps = (k) => (k === 1 ? '1 swap' : `${k} swaps`)
const nextOf = (n, offers) => { const next = things(n).map(() => []); for (const [a, b] of offers) next[a].push(b); return next }
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
// The first sample: the long chain runs along the bottom, the shortcuts above it
const spots = (n, offers) => (String(offers) === '5,4,1,5,3,1,0,3,0,5,2,1,0,1' ? { pos: [[0, 0.3], [1.6, 0.9], [1.1, 1.6], [0.6, 0.9], [3.2, 0.3], [2.3, 0.3]] } : {})
const market = (n, offers, more = {}) => ({ nodes: things(n), edges: offers, ...spots(n, offers), ...more })
const runsInCircle = (n, offers) => {
  const next = nextOf(n, offers), into = Array(n).fill(0)
  for (const [, b] of offers) into[b]++
  const free = things(n).filter((x) => !into[x])
  for (const x of free) for (const y of next[x]) if (--into[y] === 0) free.push(y)
  return free.length < n
}

export default {
  rank: 304,
  title: 'Longest way through arrows',
  known: ['longest path in a DAG', 'topological sort'],
  also: ['longest path in a directed acyclic graph', 'critical path', 'longest chain'],
  level: 'medium',
  tags: ['topological order', 'dynamic programming', 'graph', 'memoization'],
  topics: ['topological-sort', 'graph-traversal', 'dijkstra-bellman'],
  about: 'Swap a thing for a slightly better one, again and again. How many swaps in a row are possible at a flea market with fixed offers?',

  task: [
    'At a flea market `n` things are around, numbered from 0 to `n - 1`. An offer `[a, b]` means that somebody gives you `b` for `a`. Everybody only gives away something for a thing they like better, so no chain of swaps ever leads back to a thing you had before.',
    'You choose one thing to begin with, any one, and then swap as long as you like. Return the largest number of swaps you can make in a row. If there are no offers, that is 0.',
  ],
  call: {
    name: 'mostSwaps',
    takes: {
      n: { type: 'int', label: 'Things', min: 1, max: 100000, most: 8 },
      offers: { type: 'int[][]', label: 'Offers (give, get)', min: 0, max: 99999, least: 0, upTo: 100000, most: 11 },
    },
    gives: 'int',
    valid({ n, offers }) {
      if (offers.some((o) => o.length !== 2)) return 'Each offer needs two things, such as [0, 3].'
      const far = offers.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no thing ${far}. With ${n} things the last one is ${n - 1}.`
      if (runsInCircle(n, offers)) return 'With these offers a chain of swaps can lead back to where it began. The task says that does not happen.'
    },
  },
  examples: [
    { in: { n: 6, offers: [[5, 4], [1, 5], [3, 1], [0, 3], [0, 5], [2, 1], [0, 1]] }, out: 4, why: 'Begin with 0 and swap it for 3, 1, 5 and 4. That is 4 swaps. Whoever swaps 0 for 5 at once is finished after 2.' },
    { in: { n: 5, offers: [[2, 0], [2, 3], [1, 4], [2, 4]] }, out: 1, why: 'Nobody wants 0, 3 or 4, so after one swap it is over, whatever you begin with.' },
    { in: { n: 4, offers: [] }, out: 0, why: 'Without offers there is nothing to swap.' },
  ],
  limits: [
    { is: '1 to 100,000 things', so: 'The answer can be nearly as large. To begin anew with each thing would take billions of steps.' },
    { is: '0 to 100,000 offers', so: 'With forks one after the other there are more chains than anybody can count. Each offer may be looked at a few times only.' },
  ],
  hints: [
    'Many chains share their end. If you know how many swaps are possible from thing 1, does it matter how you came to it?',
    'Give each thing a number: the most swaps with which you can arrive at it. When is this number final?',
    'As soon as every offer that leads to the thing has been looked at. In which order do you have to go through the things so that this is always the case?',
  ],
  asks: {
    views: { market: { type: 'graph', label: 'arrows lead from what you give to what you get', directed: true } },
    *steps({ n, offers }) {
      const draw = (say, vars = {}, tone = {}, paths = {}) => ({ say, vars, market: market(n, offers, { tone, paths }) })
      yield draw('Six things, and an arrow for each offer: whoever has 0 can get 3, 5 or 1 for it. Wanted is the largest number of swaps in a row.')
      yield draw('Swap 0 for 5 and 5 for 4. Nobody wants 4, so it is over after 2 swaps.', { swaps: 2 }, { bad: [0, 5, 4] }, { bad: pairs([0, 5, 4]) })
      yield draw('It is better to take the small steps: 0, 3, 1, 5, 4. That makes 4 swaps.', { swaps: 4 }, { good: [0, 3, 1, 5, 4] }, { good: pairs([0, 3, 1, 5, 4]) })
      yield draw('You may begin with any thing. With 2 it would be 2, 1, 5, 4, only 3 swaps.', { swaps: 3 }, { pair: [2, 1, 5, 4] }, { pair: pairs([2, 1, 5, 4]) })
      yield draw('Asked for is the number of swaps in the longest chain, not the number of things in it: 4.', { swaps: 4 }, { good: [0, 3, 1, 5, 4] }, { good: pairs([0, 3, 1, 5, 4]) })
    },
  },
  cases: [
    { name: 'One thing', in: { n: 1, offers: [] } },
    { name: 'One offer', in: { n: 2, offers: [[1, 0]] } },
    { name: 'One long chain, listed backwards', in: { n: 7, offers: [[5, 6], [4, 5], [3, 4], [2, 3], [1, 2], [0, 1]] } },
    { name: 'The long chain does not begin with 0', in: { n: 7, offers: [[0, 6], [3, 5], [5, 1], [1, 2], [2, 4]] } },
    { name: 'A shortcut past every thing', in: { n: 6, offers: [[0, 5], [0, 4], [0, 3], [0, 2], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] } },
    { name: 'Forks one after the other', in: { n: 7, offers: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6]] } },
    { name: 'The same offer twice', in: { n: 3, offers: [[2, 1], [2, 1], [1, 0]] } },
    { name: 'Two separate markets', in: { n: 8, offers: [[0, 1], [1, 2], [6, 5], [5, 4], [4, 3], [6, 3]] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    // Offers lead from right to left in a hidden order
    const order = r.shuffle(things(n)), m = n < 2 ? 0 : n > 8 ? n : r.int(0, 11), near = n > 8 ? 60 : 8
    return { n, offers: r.list(m, () => { const i = r.int(1, n - 1); return [order[i], order[r.int(Math.max(0, i - near), i - 1)]] }) }
  },
  // A chain of up to 4,000 things with the offers in the worst order, and all others hang in at its end
  worst(n) {
    const long = Math.min(n, 4000), offers = []
    for (let i = long - 1; i > 0; i--) offers.push([i - 1, i])
    for (let i = long; i < n; i++) offers.push([long - 1 - (i % 9 === 0 ? 1 : 0), i])
    while (offers.length < n) offers.push([0, long - 1])
    return { n, offers }
  },

  approaches: [
    {
      id: 'every-chain',
      name: 'Follow every chain of swaps',
      time: 'O(2ⁿ)', space: 'O(n + m)',
      cost: 'After each fork the rest is walked once for every branch. Thirty forks one after the other are over a billion chains.',
      idea: [
        'Do what you would do at the market. Begin with some thing, take one of the offers for it, then one for the new thing, until nobody wants what you have. Count the swaps.',
        'Then go back to the last thing with another offer and try that one. Do the same for each thing you could begin with, and keep the largest number.',
      ],
      right: 'Every chain begins with some thing and takes one offer after the other, and all of these choices are tried. No chain can go on for ever, because it never comes back to a thing. So the longest one is among those that are counted.',
      use: 'Only for a handful of things. But look at what it does twice: the next two solutions save exactly that.',
      views: { market: { type: 'graph', label: 'arrows lead from what you give to what you get', directed: true }, best: { type: 'row', label: 'the longest chain so far', index: false } },
      *steps({ n, offers }) {
        const next = nextOf(n, offers), seen = new Set(), shown = 40
        let best = [], tried = 0, more = 0
        const draw = (at, say, vars = {}, tone = {}, paths = {}) => ({ at, say, vars, market: market(n, offers, { tone, paths }), best: { cells: best } })
        yield draw('begin', 'Wanted is the longest chain of swaps. Begin with each thing in turn, and try all its chains to the end.')
        const chains = function* (way) { const last = way.at(-1); if (!next[last].length) yield way; else for (const to of new Set(next[last])) yield* chains([...way, to]) }
        for (let start = 0; start < n; start++) for (const way of chains([start])) {
          tried++
          const longer = way.length > best.length
          if (longer) best = way
          // The longest end of this chain that was walked before
          const known = way.findIndex((_, i) => way.length - i > 1 && seen.has(way.slice(i).join()))
          for (let i = 0; i < way.length; i++) seen.add(way.slice(i).join())
          if (tried > shown) { more++; continue }
          const again = known >= 0 && known < way.length ? way.slice(known) : []
          yield draw(['walk', ...(way.length > 1 ? ['on'] : []), ...(longer ? ['longer'] : [])], way.length === 1 ? `Begin with ${start}. Nobody wants it, so there is no swap.` : `Begin with ${start}: ${way.join(', ')}. That is ${swaps(way.length - 1)}${longer ? ', more than before' : ''}.${again.length ? ` The end ${again.join(', ')} was walked before.` : ''}`, { start, best: best.length - 1 }, { [longer ? 'good' : 'pair']: way.filter((x) => !again.includes(x)), bad: again }, { [longer ? 'good' : 'pair']: pairs(way).filter(([a]) => !again.includes(a)), bad: pairs(again) })
        }
        const answer = best.length - 1
        yield draw('end', `${more ? `${more} more chains were tried. ` : ''}All chains are tried. The longest has ${swaps(answer)}.`, { best: answer }, { good: best }, { good: pairs(best) })
        return answer
      },
      code: {
        python: `
def most_swaps(n, offers):
    wanted_by = [[] for _ in range(n)]
    for a, b in offers:
        wanted_by[a].append(b)

    def longest(thing):
        most = 0
        for other in wanted_by[thing]:             #@ walk
            most = max(most, 1 + longest(other))   #@ on
        return most

    best = 0                                       #@ begin
    for start in range(n):
        best = max(best, longest(start))           #@ longer
    return best                                    #@ end
`,
        js: `
function mostSwaps(n, offers) {
  const wantedBy = Array.from({ length: n }, () => []);
  for (const [a, b] of offers) wantedBy[a].push(b);

  function longest(thing) {
    let most = 0;
    for (const other of wantedBy[thing]) {           //@ walk
      most = Math.max(most, 1 + longest(other));     //@ on
    }
    return most;
  }

  let best = 0;                                      //@ begin
  for (let start = 0; start < n; start++) {
    best = Math.max(best, longest(start));           //@ longer
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> wantedBy;

  static int longest(int thing) {
    int most = 0;
    for (int other : wantedBy.get(thing)) {          //@ walk
      most = Math.max(most, 1 + longest(other));     //@ on
    }
    return most;
  }

  static int mostSwaps(int n, int[][] offers) {
    wantedBy = new ArrayList<>();
    for (int i = 0; i < n; i++) wantedBy.add(new ArrayList<>());
    for (int[] offer : offers) wantedBy.get(offer[0]).add(offer[1]);

    int best = 0;                                    //@ begin
    for (int start = 0; start < n; start++) {
      best = Math.max(best, longest(start));         //@ longer
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longest(const vector<vector<int>>& wantedBy, int thing) {
  int most = 0;
  for (int other : wantedBy[thing]) {                //@ walk
    most = max(most, 1 + longest(wantedBy, other));  //@ on
  }
  return most;
}

int mostSwaps(int n, const vector<vector<int>>& offers) {
  vector<vector<int>> wantedBy(n);
  for (const auto& offer : offers) wantedBy[offer[0]].push_back(offer[1]);

  int best = 0;                                      //@ begin
  for (int start = 0; start < n; start++) {
    best = max(best, longest(wantedBy, start));      //@ longer
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'write-it-down',
      name: 'Write down what each thing is good for',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each thing is worked out once, and then each of the m offers is looked at once. Every further question is answered from the notes.',
      idea: [
        'How many swaps are possible from a thing does not depend on how you got it. So it has to be worked out only once: write the number next to the thing, and look it up the next time.',
        'The number of a thing is 1 more than the largest number among those you can get for it, and 0 if nobody wants it. To know it, ask for the numbers of those things first.',
      ],
      right: 'The best chain from a thing consists of one swap and the best chain from what you get. All offers are compared, so the number is right if the numbers behind it are. Those with 0 are right by themselves, and as no chain leads back, every question comes down to them.',
      use: 'The shortest step from the slow solution to a fast one. With chains of many thousand swaps the function calls itself too deep, in Python after about 1,000. Then go in order instead.',
      views: { market: { type: 'graph', label: 'number at a thing: most swaps from there on', directed: true }, asked: { type: 'stack', label: 'asked, and waiting for an answer' } },
      *steps({ n, offers }) {
        const next = nextOf(n, offers), from = Array(n).fill(null), asked = [], done = () => things(n).filter((x) => from[x] !== null)
        const draw = (at, say, vars = {}, now = [], paths = {}) => ({ at, say, vars, market: market(n, offers, { notes: from.map((x) => x ?? ''), tone: { good: done(), kept: asked, now }, paths }), asked: { cells: asked } })
        yield draw('begin', 'Wanted is the longest chain of swaps. For each thing, write down how many swaps are possible from there on. Nothing is known yet.')
        const ask = function* (x) {
          asked.push(x)
          const out = [...new Set(next[x])]
          if (out.length) yield draw('ask', `How many swaps from ${x}? That depends on ${list(out)}. ${out.some((y) => from[y] === null) ? `Ask for ${list(out.filter((y) => from[y] === null))} first.` : 'All of that is written down already.'}`, { thing: x }, [x], { now: out.map((y) => [x, y]) })
          for (const y of out) if (from[y] === null) yield* ask(y)
          from[x] = out.length ? 1 + Math.max(...out.map((y) => from[y])) : 0
          asked.pop()
          const via = out.find((y) => from[y] === from[x] - 1)
          yield draw('note', out.length ? `${out.length > 1 ? `The best offer for ${x} is thing ${via}` : `Thing ${via}`}${out.length > 1 ? ',' : ' is'} good for ${from[via] ? swaps(from[via]) : 'no other swap'}. The swap to it comes on top and makes ${from[x]}: write this at ${x}, for good.` : `Nobody wants ${x}, so no swap is possible from there. Write 0 at ${x}, for good.`, { thing: x }, [x], out.length ? { good: [[x, via]] } : {})
        }
        for (let x = 0; x < n; x++) if (from[x] === null) yield* ask(x)
        const answer = Math.max(...from), start = from.indexOf(answer), way = [start]
        while (from[way.at(-1)]) way.push(next[way.at(-1)].find((y) => from[y] === from[way.at(-1)] - 1))
        yield { ...draw('end', `Every thing has its number. The largest is ${answer}, at ${start}: ${answer ? `so ${way.join(', ')} is a longest chain` : 'there is nothing to swap'}.`), market: market(n, offers, { notes: from, tone: { good: way }, paths: { good: pairs(way) } }) }
        return answer
      },
      code: {
        python: `
def most_swaps(n, offers):
    wanted_by = [[] for _ in range(n)]
    for a, b in offers:
        wanted_by[a].append(b)
    known = [None] * n                             #@ begin

    def longest(thing):
        if known[thing] is None:
            most = 0
            for other in wanted_by[thing]:         #@ ask
                most = max(most, 1 + longest(other))   #@ ask
            known[thing] = most                    #@ note
        return known[thing]

    return max(longest(thing) for thing in range(n))   #@ end
`,
        js: `
function mostSwaps(n, offers) {
  const wantedBy = Array.from({ length: n }, () => []);
  for (const [a, b] of offers) wantedBy[a].push(b);
  const known = Array(n).fill(null);                 //@ begin

  function longest(thing) {
    if (known[thing] !== null) return known[thing];
    let most = 0;
    for (const other of wantedBy[thing]) {           //@ ask
      most = Math.max(most, 1 + longest(other));     //@ ask
    }
    known[thing] = most;                             //@ note
    return most;
  }

  let best = 0;
  for (let thing = 0; thing < n; thing++) best = Math.max(best, longest(thing));   //@ end
  return best;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> wantedBy;
  static int[] known;

  static int longest(int thing) {
    if (known[thing] >= 0) return known[thing];
    int most = 0;
    for (int other : wantedBy.get(thing)) {          //@ ask
      most = Math.max(most, 1 + longest(other));     //@ ask
    }
    known[thing] = most;                             //@ note
    return most;
  }

  static int mostSwaps(int n, int[][] offers) {
    wantedBy = new ArrayList<>();
    for (int i = 0; i < n; i++) wantedBy.add(new ArrayList<>());
    for (int[] offer : offers) wantedBy.get(offer[0]).add(offer[1]);
    known = new int[n];
    Arrays.fill(known, -1);                          //@ begin

    int best = 0;
    for (int thing = 0; thing < n; thing++) best = Math.max(best, longest(thing));   //@ end
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longest(const vector<vector<int>>& wantedBy, vector<int>& known, int thing) {
  if (known[thing] >= 0) return known[thing];
  int most = 0;
  for (int other : wantedBy[thing]) {                //@ ask
    most = max(most, 1 + longest(wantedBy, known, other));   //@ ask
  }
  known[thing] = most;                               //@ note
  return most;
}

int mostSwaps(int n, const vector<vector<int>>& offers) {
  vector<vector<int>> wantedBy(n);
  for (const auto& offer : offers) wantedBy[offer[0]].push_back(offer[1]);
  vector<int> known(n, -1);                          //@ begin

  int best = 0;
  for (int thing = 0; thing < n; thing++) {
    best = max(best, longest(wantedBy, known, thing));   //@ end
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'in-order',
      name: 'Go through the things in order',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each thing is taken once, and each of its offers is looked at once at that moment.',
      idea: [
        'This time the number at a thing says with how many swaps you can arrive at it, at most. It begins at 0 and can only grow while offers that lead to the thing are looked at.',
        'So the order matters. Count for each thing how many offers lead to it. A thing with 0 is `ready`: its number cannot grow any more. Take it, and look at each offer for it. What you get can be reached with one swap more, and one offer less leads to it now.',
        'When the last offer into a thing has been looked at, that thing is ready in turn. The largest number you have written down is the answer.',
      ],
      right: 'The longest chain to a thing comes over one of the offers that lead to it. A thing is taken only after all of these have been looked at, each at a moment when the number on its other side was final. So its own number is final too. Every thing gets its turn, because without a circle there is always one that no open offer leads to.',
      use: 'The one to remember: for the longest way, the shortest way and the number of ways in any network without circles. It has no trouble with long chains.',
      views: { market: { type: 'graph', label: 'number at a thing: most swaps to get there', directed: true }, table: { type: 'grid', label: 'what is still open' }, ready: { type: 'queue', label: 'ready: the number is final' } },
      *steps({ n, offers }) {
        const next = nextOf(n, offers), open = Array(n).fill(0), swapsTo = Array(n).fill(0), from = Array(n).fill(null), done = []
        for (const [, b] of offers) open[b]++
        const ready = things(n).filter((x) => !open[x])
        const draw = (at, say, vars = {}, now = [], paths = {}, tone = {}) => ({ at, say, vars, market: market(n, offers, { notes: swapsTo, tone: { good: done, kept: ready, now, ...tone }, paths: { good: done.filter((x) => from[x] !== null).map((x) => [from[x], x]), ...paths } }), table: { rows: [open], top: things(n), left: ['open'], tone: { kept: ready.map((x) => [0, x]), good: done.map((x) => [0, x]) } }, ready: { cells: ready } })
        yield { ...draw('count', 'Wanted is the longest chain of swaps. The table counts for each thing how many offers lead to it and are not looked at yet.'), ready: { cells: [] }, market: market(n, offers, { notes: swapsTo }), table: { rows: [open], top: things(n), left: ['open'] } }
        yield draw('ready', `No offer leads to ${list(ready)}, so nobody arrives there by a swap. The 0 written there is final, and ${ready.length > 1 ? 'they are' : 'it is'} ready.`)
        let best = 0
        while (ready.length) {
          const x = ready.shift(), k = swapsTo[x] + 1, grown = [], same = []
          for (const y of next[x]) {
            open[y]--
            if (k > swapsTo[y]) { swapsTo[y] = k; from[y] = x; grown.push(y) } else if (from[y] !== x && !same.includes(y)) same.push(y)
            if (!open[y]) ready.push(y)
          }
          best = Math.max(best, swapsTo[x])
          const fresh = [...new Set(next[x])].filter((y) => !open[y])
          yield draw(next[x].length ? ['take', 'hand'] : 'take', next[x].length ? `Take ${x}, ${swapsTo[x] ? `reached with ${swaps(swapsTo[x])}` : 'a thing to begin with'}. ${grown.length ? `One more swap leads to ${list(grown)}: write ${k} there.` : ''}${grown.length && same.length ? ' ' : ''}${same.length ? `${list(same)} ${same.length > 1 ? 'have' : 'has'} as much already.` : ''}${fresh.length ? ` No open offer leads to ${list(fresh)} any more: ready.` : ''}` : `Take ${x}, ${swapsTo[x] ? `reached with ${swaps(swapsTo[x])}` : 'a thing to begin with'}. Nobody wants it, so here a chain ends.`, { thing: x, best }, [x], { now: next[x].map((y) => [x, y]) })
          done.push(x)
        }
        const way = [swapsTo.indexOf(best)]
        while (from[way[0]] !== null) way.unshift(from[way[0]])
        yield { ...draw('end', best ? `All numbers are final. The largest is ${best}, at ${way.at(-1)}: the chain ${way.join(', ')}.` : 'All numbers are 0. There is nothing to swap.', { best }), market: market(n, offers, { notes: swapsTo, tone: { good: way }, paths: { good: pairs(way) } }) }
        return best
      },
      code: {
        python: `
def most_swaps(n, offers):
    wanted_by = [[] for _ in range(n)]
    still_open = [0] * n                           #@ count
    for a, b in offers:
        wanted_by[a].append(b)
        still_open[b] += 1                         #@ count

    swaps = [0] * n
    ready = [x for x in range(n) if still_open[x] == 0]   #@ ready
    for thing in ready:                            #@ take
        for other in wanted_by[thing]:
            swaps[other] = max(swaps[other], swaps[thing] + 1)   #@ hand
            still_open[other] -= 1                 #@ hand
            if still_open[other] == 0:
                ready.append(other)
    return max(swaps)                              #@ end
`,
        js: `
function mostSwaps(n, offers) {
  const wantedBy = Array.from({ length: n }, () => []);
  const stillOpen = Array(n).fill(0);                //@ count
  for (const [a, b] of offers) {
    wantedBy[a].push(b);
    stillOpen[b]++;                                  //@ count
  }

  const swaps = Array(n).fill(0), ready = [];
  for (let x = 0; x < n; x++) if (stillOpen[x] === 0) ready.push(x);   //@ ready
  let best = 0;
  for (const thing of ready) {                       //@ take
    best = Math.max(best, swaps[thing]);
    for (const other of wantedBy[thing]) {
      swaps[other] = Math.max(swaps[other], swaps[thing] + 1);         //@ hand
      stillOpen[other]--;                            //@ hand
      if (stillOpen[other] === 0) ready.push(other);
    }
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostSwaps(int n, int[][] offers) {
    List<List<Integer>> wantedBy = new ArrayList<>();
    for (int i = 0; i < n; i++) wantedBy.add(new ArrayList<>());
    int[] stillOpen = new int[n];                    //@ count
    for (int[] offer : offers) {
      wantedBy.get(offer[0]).add(offer[1]);
      stillOpen[offer[1]]++;                         //@ count
    }

    int[] swaps = new int[n];
    Deque<Integer> ready = new ArrayDeque<>();
    for (int x = 0; x < n; x++) if (stillOpen[x] == 0) ready.add(x);   //@ ready
    int best = 0;
    while (!ready.isEmpty()) {
      int thing = ready.poll();                      //@ take
      best = Math.max(best, swaps[thing]);
      for (int other : wantedBy.get(thing)) {
        swaps[other] = Math.max(swaps[other], swaps[thing] + 1);       //@ hand
        stillOpen[other]--;                          //@ hand
        if (stillOpen[other] == 0) ready.add(other);
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <vector>
using namespace std;

int mostSwaps(int n, const vector<vector<int>>& offers) {
  vector<vector<int>> wantedBy(n);
  vector<int> stillOpen(n, 0);                       //@ count
  for (const auto& offer : offers) {
    wantedBy[offer[0]].push_back(offer[1]);
    stillOpen[offer[1]]++;                           //@ count
  }

  vector<int> swaps(n, 0);
  queue<int> ready;
  for (int x = 0; x < n; x++) if (stillOpen[x] == 0) ready.push(x);    //@ ready
  int best = 0;
  while (!ready.empty()) {
    int thing = ready.front();                       //@ take
    ready.pop();
    best = max(best, swaps[thing]);
    for (int other : wantedBy[thing]) {
      swaps[other] = max(swaps[other], swaps[thing] + 1);              //@ hand
      stillOpen[other]--;                            //@ hand
      if (stillOpen[other] == 0) ready.push(other);
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the number with which a thing is first reached',
      js: `
function mostSwaps(n, offers) {
  const next = Array.from({ length: n }, () => []), into = Array(n).fill(0);
  for (const [a, b] of offers) { next[a].push(b); into[b]++; }
  const swaps = Array(n).fill(-1), waiting = [];
  for (let x = 0; x < n; x++) if (into[x] === 0) { swaps[x] = 0; waiting.push(x); }
  let best = 0;
  for (const x of waiting) for (const y of next[x]) {
    if (swaps[y] >= 0) continue;
    swaps[y] = swaps[x] + 1;
    best = Math.max(best, swaps[y]);
    waiting.push(y);
  }
  return best;
}
`,
    },
    {
      name: 'Goes over the offers once, in the order of the list',
      js: `
function mostSwaps(n, offers) {
  const swaps = Array(n).fill(0);
  let best = 0;
  for (const [a, b] of offers) {
    swaps[b] = Math.max(swaps[b], swaps[a] + 1);
    best = Math.max(best, swaps[b]);
  }
  return best;
}
`,
    },
    {
      name: 'Counts the things in the chain instead of the swaps',
      js: `
function mostSwaps(n, offers) {
  if (offers.length === 0) return 0;
  const next = Array.from({ length: n }, () => []), known = Array(n).fill(0);
  for (const [a, b] of offers) next[a].push(b);
  const longest = (x) => known[x] || (known[x] = 1 + Math.max(0, ...next[x].map(longest)));
  let best = 0;
  for (let x = 0; x < n; x++) best = Math.max(best, longest(x));
  return best;
}
`,
    },
    {
      name: 'Only begins with thing 0',
      js: `
function mostSwaps(n, offers) {
  const next = Array.from({ length: n }, () => []), known = Array(n).fill(-1);
  for (const [a, b] of offers) next[a].push(b);
  const longest = (x) => (known[x] >= 0 ? known[x] : (known[x] = Math.max(0, ...next[x].map((y) => 1 + longest(y)))));
  return longest(0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the first way to a thing', text: 'Walking ring by ring finds the fewest swaps to each thing, not the most. A thing that was reached early may be reached again later with more swaps, so its number is not final at the first visit.', wrong: 'Keeps the number with which a thing is first reached', shows: { n: 3, offers: [[0, 2], [0, 1], [1, 2]] } },
    { title: 'Using the offers in any order', text: 'If an offer is looked at while the number of the thing you give is still too small, it passes on a number that is too small. Either repeat until nothing changes, or take the things in order.', wrong: 'Goes over the offers once, in the order of the list', shows: { n: 3, offers: [[1, 2], [0, 1]] } },
    { title: 'Counting things', text: 'A chain of five things has four swaps between them. Begin with 0 for a thing you already have, not with 1.', wrong: 'Counts the things in the chain instead of the swaps', shows: { n: 2, offers: [[0, 1]] } },
    { title: 'Beginning with thing 0', text: 'The number of a thing is only a name. A longest chain always begins with a thing that no offer leads to, otherwise it could be longer. There may be several of them, so all have to be tried.', wrong: 'Only begins with thing 0', shows: { n: 4, offers: [[0, 1], [3, 2], [2, 1]] } },
  ],
  questions: [
    { q: 'Why is this easy without circles and hard with them?', a: 'Without circles the best chain to a thing never needs to know which things it has used. With circles it must, because no thing may appear twice, and then no way is known that is much better than trying everything.' },
    { q: 'How do I get the chain itself?', a: 'Whenever a number grows, write down which thing it came from. At the end, begin at the largest number and follow these notes back to a thing with 0.' },
    { q: 'What if the swaps have different values?', a: 'Put the value in place of the 1 that is added. As every number is final before it is used, the values may even be negative. The order through the network stays the same.' },
    { q: 'What has this to do with planning a project?', a: 'If the arrows are “has to be done before” and each has a duration, the longest way is the shortest time in which the project can be finished. Planners call it the critical path.' },
    { q: 'Can I turn the signs around and use a method for shortest ways?', a: 'Yes, with the method that goes in order: the shortest way with −1 for each arrow is the longest way with 1. Taking the nearest first does not work, as it cannot deal with negative numbers.' },
  ],
  related: ['order-tasks-by-what-they-need', 'fewest-rounds-for-all-tasks', 'longest-increasing-subsequence', 'is-there-a-circle-of-arrows'],
}
