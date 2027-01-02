const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const JOBS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const euros = (n) => (n === 1 ? '1 euro' : `${n} euros`)
const signed = (n) => (n < 0 ? `− ${-n}` : `+ ${n}`)
const orders = (n, way = []) => (way.length === n ? [way] : upTo(n).filter((j) => !way.includes(j)).flatMap((j) => orders(n, [...way, j])))
const sumOf = (prices, way) => way.reduce((s, j, h) => s + prices[h][j], 0)
const inSet = (set, j) => Math.floor(set / 2 ** j) % 2 === 1
const named = (set, n) => upTo(n).filter((j) => inSet(set, j)).map((j) => JOBS[j]).join('')
// The lowest price for each set of jobs, and the job the last helper does in it
const solve = (prices) => {
  const n = prices.length, best = [0], last = [-1]
  for (let set = 1; set < 2 ** n; set++) {
    const h = named(set, n).length - 1, jobs = upTo(n).filter((j) => inSet(set, j)), j = jobs.reduce((a, b) => (best[set - 2 ** b] + prices[h][b] < best[set - 2 ** a] + prices[h][a] ? b : a))
    best.push(best[set - 2 ** j] + prices[h][j]); last.push(j)
  }
  return { best, last }
}
const table = (prices, tone = {}) => ({ rows: prices, top: [...JOBS.slice(0, prices.length)], left: prices.map((_, h) => `${h + 1}`), tone })
const PRICES = { type: 'grid', label: 'price of each helper (row) for each job' }

export default {
  rank: 354,
  title: 'Cheapest way to share out jobs',
  known: ['assignment problem', 'Hungarian method'],
  also: ['minimum cost matching', 'one job for each worker'],
  level: 'very hard',
  sections: ['advanced-graphs'],
  tags: ['dynamic programming', 'bitmask', 'matching', 'graph', 'shortest path'],
  topics: ['graphs'],
  about: 'Every helper does exactly one job, and each of them asks another price for each job. Share the jobs out so that the total is lowest.',

  task: [
    'A street party needs as many jobs done as there are helpers. `prices` says what each of them asks for: `prices[h][j]` is the number of euros that helper h wants for job j. Somebody may be cheap for one job and dear for another.',
    'Every helper gets exactly one job, and every job is done by exactly one helper. Return the lowest sum of prices with which all jobs are shared out.',
  ],
  call: {
    name: 'cheapestShare',
    takes: { prices: { type: 'int[][]', label: 'Prices, a row for each helper', min: 0, max: 1000, least: 1, upTo: 100, most: 4 } },
    gives: 'int',
    valid: ({ prices }) => (prices.some((row) => row.length !== prices.length) ? 'Prices: there have to be as many jobs as helpers.' : undefined),
  },
  examples: [
    { in: { prices: [[4, 5, 3], [3, 6, 1], [7, 9, 2]] }, out: 10, why: 'Helper 1 does B for 5, helper 2 does A for 3 and helper 3 does C for 2. Each of them asks least for C, but only one can have it.' },
    { in: { prices: [[6, 2], [9, 4]] }, out: 10, why: 'A for 6 and B for 4. If helper 1 takes the job for 2 euros, helper 2 is left with the one for 9.' },
    { in: { prices: [[8]] }, out: 8, why: 'One helper and one job.' },
  ],
  limits: [
    { is: '1 to 100 helpers and as many jobs', so: 'Already 20 helpers can share the jobs in more than two billion billion ways. The sets of 100 jobs are too many as well.', met: ({ prices }) => prices.length === 100 },
    { is: 'Prices from 0 to 1,000 euros', so: 'So the answer is at most 100,000.', met: ({ prices }) => prices.flat().includes(1000) },
  ],
  hints: [
    'Let the helpers choose one after the other. What do you have to know about the first ones before the next one chooses?',
    'It is enough to know which jobs are taken, not by whom. How many sets of jobs are there, and what is the lowest price for each?',
    'For many helpers think of one more who joins. If the job he wants is taken, its owner can move to another job. What does such a chain of moves cost?',
  ],
  asks: {
    views: { prices: PRICES },
    *steps({ prices }) {
      const draw = (say, way = [], tone = 'good', more = {}) => ({ say, prices: table(prices, { [tone]: way.flatMap((j, h) => (j === null ? [] : [[h, j]])), ...more }) })
      yield draw('Three helpers and three jobs A, B and C. Each number is what this helper asks for this job.')
      yield draw('Helper 1 takes his cheapest job, C for 3. Then 2 takes A for 3, and only B for 9 is left for helper 3. That makes 15.', [2, 0, 1], 'pair')
      yield draw('C for 3, for 1 and for 2: the cheapest price in each row, but it is the same job three times. That is not allowed.', [2, 2, 2], 'bad')
      yield draw('B for 5, A for 3 and C for 2. Every row and every column has exactly one marked price, and the sum is 10.', [1, 0, 2])
      yield draw('No other way to share the jobs is cheaper. Return the sum, 10.', [1, 0, 2])
    },
  },
  hidden: [
    { name: 'All prices are equal', in: { prices: [[5, 5, 5], [5, 5, 5], [5, 5, 5]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Everybody has another favourite', in: { prices: [[9, 1, 8], [2, 7, 9], [6, 8, 3]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All want the same job', in: { prices: [[1, 4, 9], [1, 5, 8], [1, 6, 6]] }, breaks: 'Code that lets each helper in turn take his cheapest free job.', catches: ['Lets each helper in turn take his cheapest free job', 'Always takes the lowest price that is still possible'] },
    { name: 'The cheapest pair is a trap', in: { prices: [[1, 2], [2, 9]] }, breaks: 'Code that adds the lowest price of each job.', catches: ['Lets each helper in turn take his cheapest free job', 'Always takes the lowest price that is still possible', 'Adds the lowest price of each job'] },
    { name: 'Two swaps do not help, three do', in: { prices: [[2, 1, 9], [9, 2, 1], [1, 9, 2]] }, breaks: 'Code that swaps two helpers as long as it gets cheaper.', catches: ['Swaps two helpers as long as it gets cheaper'] },
    { name: 'Some work for nothing', in: { prices: [[0, 3, 0], [0, 0, 7], [4, 0, 0]] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'One very dear helper', in: { prices: [[1000, 900], [3, 1]] }, breaks: 'Code that always takes the lowest price that is still possible.', catches: ['Always takes the lowest price that is still possible', 'Adds the lowest price of each job'] },
    { name: 'Four helpers in a circle', in: { prices: [[5, 4, 9, 9], [9, 5, 4, 9], [9, 9, 5, 4], [4, 9, 9, 5]] }, breaks: 'Code that swaps two helpers as long as it gets cheaper.', catches: ['Swaps two helpers as long as it gets cheaper'] },
    { name: 'A long chain of moves', in: { prices: [[1, 2, 9, 9], [1, 3, 4, 9], [9, 1, 3, 5], [1, 9, 2, 8]] }, breaks: 'Code that lets each helper in turn take his cheapest free job, or that adds the lowest price of each job.', catches: ['Lets each helper in turn take his cheapest free job', 'Always takes the lowest price that is still possible', 'Adds the lowest price of each job'] },
    { name: 'Random, size 100', size: 100, make: 'random', breaks: 'Ways that are right but too slow. “Try every way to share” and “The lowest price for each set of jobs” do not get through here.', catches: ['every-way-to-share', 'lowest-price-for-each-set', 'Lets each helper in turn take his cheapest free job', 'Always takes the lowest price that is still possible', 'Adds the lowest price of each job', 'Swaps two helpers as long as it gets cheaper'] },
    { name: 'Hardest, size 100', size: 100, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every way to share” and “The lowest price for each set of jobs” do not get through here.', catches: ['every-way-to-share', 'lowest-price-for-each-set', 'Lets each helper in turn take his cheapest free job', 'Always takes the lowest price that is still possible', 'Adds the lowest price of each job'] },
  ],
  random: (r, n) => { const size = n ?? r.int(1, 4), most = n ? 99 : r.pick([9, 20]); return { prices: r.list(size, () => r.ints(size, 1, most)) } },
  worst: (n) => ({ prices: upTo(n).map((h) => upTo(n).map((j) => 1 + Math.floor(((h + 1) * (j + 1) * 999) / (n * n)))) }),

  approaches: [
    {
      id: 'every-way-to-share',
      name: 'Try every way to share',
      time: 'O(n!)', space: 'O(n)',
      cost: 'n is the number of helpers. The first one has n jobs to choose from, the next one n − 1, and so on. For 9 helpers that is 362,880 ways, for 15 already more than a trillion.',
      idea: [
        'Let the helpers choose one after the other. The first one takes any job, the second one any of those that are left. When all have chosen, the sum is known.',
        'Go through all choices and keep the lowest sum.',
      ],
      right: 'A way to share says for each helper which job he does, and no job comes up twice. Exactly these ways are tried, each of them once. So the lowest sum of all is among them.',
      use: 'For up to 9 helpers, or to check a faster solution. In the tree the same jobs are left again and again, only shared out differently before.',
      views: { prices: PRICES, ways: { type: 'tree', label: 'job of helper 1, 2, 3, and the sum below' } },
      *steps({ prices }) {
        const n = prices.length, small = n < 4, nodes = [{ way: [], kids: [] }]
        const grow = (id) => { for (const j of upTo(n)) if (!nodes[id].way.includes(j)) { const kid = nodes.push({ way: [...nodes[id].way, j], kids: [] }) - 1; nodes[id].kids.push(kid); grow(kid) } }
        if (small) grow(0)
        const cells = nodes.map(() => ''), kids = nodes.map((x) => x.kids), notes = {}
        cells[0] = '–'
        const draw = (at, say, way, tone, tree = {}, vars = {}) => ({ at, say, vars, prices: table(prices, { [tone]: way.map((j, h) => [h, j]) }), ...(small && { ways: { cells, kids, notes, tone: tree } }) })
        yield draw('choose', 'Nobody has a job yet. Helper 1 chooses first, then the next one among the jobs that are left. `least` is the lowest whole sum so far.', [], 'now', { now: [0] })
        let least = Infinity, best = null
        for (const way of orders(n)) {
          const sum = sumOf(prices, way), less = sum < least, had = least, path = nodes.flatMap((x, id) => (way.slice(0, x.way.length).join() === x.way.join() ? [id] : []))
          for (const id of path.slice(1)) cells[id] = JOBS[nodes[id].way.at(-1)]
          if (small) notes[path.at(-1)] = sum
          if (less) { least = sum; best = way }
          yield draw(['done', 'least'], `${way.map((j) => JOBS[j]).join(' ')}: ${way.length > 1 ? `${way.map((j, h) => prices[h][j]).join(' + ')} = ` : ''}${sum}.${had === Infinity ? ' That is the first sum.' : less ? ` Less than ${had}, so keep it.` : ` ${sum === had ? 'Not less than' : 'More than'} ${had}.`}`, way, less ? 'good' : 'pair', { [less ? 'good' : 'pair']: path }, { least })
        }
        if (n === 3) {
          const find = (way) => nodes.findIndex((x) => x.way.join() === way.join()), one = prices[0][0] + prices[1][1], two = prices[0][1] + prices[1][0], low = one <= two
          yield draw('choose', `Look at A B and B A: both leave only C for helper 3, for the same price. Before that they cost ${one} and ${two}. ${one === two ? 'One of them is enough.' : `Whatever follows, the one with ${Math.max(one, two)} cannot win.`}`, low ? [0, 1] : [1, 0], 'good', { good: [find(low ? [0, 1] : [1, 0])], bad: [find(low ? [1, 0] : [0, 1])] })
        }
        yield draw('end', `${orders(n).length === 1 ? 'There is no other way' : `All ${orders(n).length} ways were tried`}. The lowest sum is ${least}.`, best, 'good', {}, { least })
        return least
      },
      code: {
        python: `
def cheapest_share(prices):
    n = len(prices)
    taken = [False] * n

    def rest(helper):
        if helper == n:
            return 0                                     #@ done
        least = float("inf")
        for job in range(n):
            if taken[job]:
                continue
            taken[job] = True                            #@ choose
            least = min(least, prices[helper][job] + rest(helper + 1))   #@ least
            taken[job] = False
        return least

    return rest(0)                                       #@ end
`,
        js: `
function cheapestShare(prices) {
  const n = prices.length;
  const taken = new Array(n).fill(false);

  function rest(helper) {
    if (helper === n) return 0;                          //@ done
    let least = Infinity;
    for (let job = 0; job < n; job++) {
      if (taken[job]) continue;
      taken[job] = true;                                 //@ choose
      least = Math.min(least, prices[helper][job] + rest(helper + 1));   //@ least
      taken[job] = false;
    }
    return least;
  }
  return rest(0);                                        //@ end
}
`,
        java: `
class Solution {
  static int cheapestShare(int[][] prices) {
    return rest(prices, new boolean[prices.length], 0);  //@ end
  }

  static int rest(int[][] prices, boolean[] taken, int helper) {
    int n = prices.length;
    if (helper == n) return 0;                           //@ done
    int least = Integer.MAX_VALUE;
    for (int job = 0; job < n; job++) {
      if (taken[job]) continue;
      taken[job] = true;                                 //@ choose
      least = Math.min(least, prices[helper][job] + rest(prices, taken, helper + 1));   //@ least
      taken[job] = false;
    }
    return least;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int rest(const vector<vector<int>>& prices, vector<bool>& taken, int helper) {
  int n = prices.size();
  if (helper == n) return 0;                             //@ done
  int least = INT_MAX;
  for (int job = 0; job < n; job++) {
    if (taken[job]) continue;
    taken[job] = true;                                   //@ choose
    least = min(least, prices[helper][job] + rest(prices, taken, helper + 1));   //@ least
    taken[job] = false;
  }
  return least;
}

int cheapestShare(const vector<vector<int>>& prices) {
  vector<bool> taken(prices.size(), false);
  return rest(prices, taken, 0);                         //@ end
}
`,
      },
    },
    {
      id: 'lowest-price-for-each-set',
      name: 'The lowest price for each set of jobs',
      time: 'O(n · 2ⁿ)', space: 'O(2ⁿ)', growth: false,
      cost: 'n is the number of helpers. There are 2ⁿ sets of jobs, and for each of them every job in it is tried once as the job of the last helper. For 18 helpers that is under five million steps.',
      idea: [
        'One entry belongs to a set of jobs. It says the lowest price at which the first helpers do exactly these jobs. How many helpers that are follows from the set: two jobs, so helpers 1 and 2.',
        'The last of these helpers does one of the jobs in the set. Try each of them: his price for it, plus the entry for the set without this job.',
        'In the code a set is a number: A counts 1, B counts 2, C counts 4, and so on. A set without one of its jobs is a smaller number, so counting upwards finds everything ready.',
      ],
      right: 'For the helpers who come later it only matters which jobs are gone, not who does them. So for each set the cheapest way is enough. In it the last helper does some job of the set, and the others share the rest as cheaply as possible, otherwise the whole could be made cheaper.',
      use: 'For up to about 20 helpers. It also works if a price depends on more than the pair, for instance on how many jobs are done already.',
      views: { prices: PRICES, best: { type: 'map', label: 'best: jobs that are done, lowest price' } },
      *steps({ prices }) {
        const n = prices.length, full = 2 ** n - 1, { best, last } = solve(prices), known = [[0, 0]], name = (set) => named(set, n) || 'none'
        const draw = (at, say, vars, cells = [], tone = {}, how = 'pair') => ({ at, say, vars, prices: table(prices, { [how]: cells }), best: { pairs: known.map(([s, p]) => [name(s), p]), tone } })
        yield draw('begin', 'An entry says the lowest price at which the first helpers do exactly these jobs. Without any job no helper is needed, and that costs 0.', {}, [], { good: ['none'] })
        for (let set = 1; set <= full; set++) {
          const jobs = upTo(n).filter((j) => inSet(set, j)), h = jobs.length - 1, without = jobs.map((j) => set - 2 ** j)
          known.push([set, best[set]])
          const sums = jobs.map((j, k) => `${JOBS[j]} after ${name(without[k])} ${prices[h][j]} + ${best[without[k]]} = ${prices[h][j] + best[without[k]]}`)
          yield draw(['last', 'least'], jobs.length === 1 ? `${name(set)}: one job, so only helper 1. He asks ${prices[0][jobs[0]]}.` : jobs.length < 4 ? `${name(set)}: ${jobs.length} jobs, so helper ${h + 1} comes last. ${sums.join(', ')}. The least is ${best[set]}.` : `${name(set)}: helper ${h + 1} comes last. With the jobs one after the other that costs ${spoken(jobs.map((j, k) => prices[h][j] + best[without[k]]))}. The least is ${best[set]}.`, { jobs: set }, jobs.map((j) => [h, j]), { good: [name(set)], pair: without.map(name) })
        }
        const way = Array(n)
        for (let set = full, h = n - 1; h >= 0; h--) { way[h] = last[set]; set -= 2 ** last[set] }
        if (n > 1) yield draw('least', `How the code stores a set: ${spoken(upTo(n).map((j) => `${JOBS[j]} is ${2 ** j}`))}. ${name(3)} is 1 + 2 = 3, and all jobs together are ${full}. Taking a job out makes the number smaller.`, { jobs: full }, [], { pair: [name(3), name(full)].filter((x, k, xs) => xs.indexOf(x) === k) })
        yield draw('end', `The entry with all jobs is the answer: ${best[full]}. Going back, ${way.map((j, h) => `helper ${h + 1} does ${JOBS[j]}`).reverse().join(', ')}.`, {}, way.map((j, h) => [h, j]), { good: [name(full)] }, 'good')
        return best[full]
      },
      code: {
        python: `
def cheapest_share(prices):
    n = len(prices)
    best = [0]                                           #@ begin
    for jobs in range(1, 1 << n):
        helper = bin(jobs).count("1") - 1
        least = float("inf")
        for job in range(n):
            if jobs >> job & 1:
                before = best[jobs - (1 << job)]         #@ last
                least = min(least, prices[helper][job] + before)   #@ least
        best.append(least)
    return best[-1]                                      #@ end
`,
        js: `
function cheapestShare(prices) {
  const n = prices.length;
  const best = [0];                                      //@ begin
  for (let jobs = 1; jobs < 2 ** n; jobs++) {
    let helper = -1;
    for (let job = 0; job < n; job++) helper += jobs >> job & 1;
    let least = Infinity;
    for (let job = 0; job < n; job++) {
      if (!(jobs >> job & 1)) continue;
      const before = best[jobs - 2 ** job];              //@ last
      least = Math.min(least, prices[helper][job] + before);   //@ least
    }
    best.push(least);
  }
  return best.at(-1);                                    //@ end
}
`,
        java: `
class Solution {
  static int cheapestShare(int[][] prices) {
    int n = prices.length;
    int[] best = new int[(int) Math.pow(2, n)];          //@ begin
    for (int jobs = 1; jobs < 1 << n; jobs++) {
      int helper = Integer.bitCount(jobs) - 1;
      int least = Integer.MAX_VALUE;
      for (int job = 0; job < n; job++) {
        if ((jobs >> job & 1) == 0) continue;
        int before = best[jobs - (1 << job)];            //@ last
        least = Math.min(least, prices[helper][job] + before);   //@ least
      }
      best[jobs] = least;
    }
    return best[(1 << n) - 1];                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int cheapestShare(const vector<vector<int>>& prices) {
  int n = prices.size();
  vector<int> best(1ull << min(n, 62), 0);               //@ begin
  for (int jobs = 1; jobs < 1 << n; jobs++) {
    int helper = -1;
    for (int job = 0; job < n; job++) helper += jobs >> job & 1;
    int least = INT_MAX;
    for (int job = 0; job < n; job++) {
      if (!(jobs >> job & 1)) continue;
      int before = best[jobs - (1 << job)];              //@ last
      least = min(least, prices[helper][job] + before);  //@ least
    }
    best[jobs] = least;
  }
  return best.back();                                    //@ end
}
`,
      },
    },
    {
      id: 'one-more-helper-with-a-chain',
      name: 'One more helper, with a chain of moves',
      time: 'O(r · n³)', space: 'O(n)', growth: false,
      cost: 'n is the number of helpers and r the number of rounds until no chain gets cheaper. A round looks at up to n · n moves, and there is at least one for each new helper. r is at most n, but mostly only a few.',
      idea: [
        'Leave the sets behind and let the helpers join one by one. Those who are there always share their jobs as cheaply as possible.',
        'A new helper wants a job. If somebody has it, this one moves to another job and pays or saves the difference between the two prices. If that job is taken too, its owner moves on, until a free job is reached.',
        'An entry says for each job: what does it cost at least that one more helper joins and this job is the last one in the chain? Keep looking for a cheaper chain until nothing changes. Then carry out the one that ends at the cheapest free job.',
      ],
      right: 'Compare the cheapest sharing with one helper more to the one before. Following who has which job in both, you get a chain from the new helper to a job that was free, and perhaps some circles of swaps. A circle cannot save anything, or the old sharing would not have been the cheapest. So the cheapest chain is enough.',
      use: 'When you need a short program for some hundred helpers, or if one person joins later and not everything should be worked out again.',
      views: { prices: { ...PRICES, label: 'prices, marked: who does what' }, chain: { type: 'grid', label: 'cost of a chain that ends at this job' } },
      *steps({ prices }) {
        const n = prices.length, owner = Array(n).fill(-1)
        let total = 0
        const held = () => owner.flatMap((h, j) => (h < 0 ? [] : [[h, j]]))
        const draw = (at, say, cost, tone = {}, row = {}) => ({ at, say, vars: { total }, prices: table(prices, { kept: held(), ...tone }), chain: { rows: [cost], top: [...JOBS.slice(0, n)], left: ['cost'], tone: row } })
        for (const h of upTo(n)) {
          const cost = [...prices[h]], came = Array(n).fill(-1), free = () => upTo(n).filter((j) => owner[j] < 0)
          yield draw('ask', `Helper ${h + 1} joins. ${h ? `Taking a job directly costs ${spoken(cost)}. Free ${free().length > 1 ? 'are' : 'is'} ${spoken(free().map((j) => JOBS[j]))}.` : `An entry says what it costs that one more helper joins and the chain ends at this job. All jobs are free, so these are just his prices.`}`, [...cost], { now: upTo(n).map((j) => [h, j]) }, { pair: h ? [] : upTo(n).map((j) => [0, j]), gone: upTo(n).filter((j) => owner[j] >= 0).map((j) => [0, j]) })
          for (let changed = true; changed;) {
            changed = false
            for (const j of upTo(n)) {
              if (owner[j] < 0) continue
              const o = owner[j], better = upTo(n).filter((k) => cost[j] - prices[o][j] + prices[o][k] < cost[k])
              if (!better.length) continue
              const told = better.map((k) => { const move = prices[o][k] - prices[o][j]; const text = `to ${JOBS[k]} ${cost[j]} ${signed(move)} = ${cost[j] + move}, not ${cost[k]}`; cost[k] = cost[j] + move; came[k] = j; return text })
              changed = true
              yield draw('move', `${JOBS[j]} costs ${cost[j]} so far, and helper ${o + 1} has it. He could move away: ${told.slice(0, 2).join(', ')}.${told.length > 2 ? ' One more gets cheaper too.' : ' These chains are cheaper.'.replace('These chains are', told.length > 1 ? 'These chains are' : 'This chain is')}`, [...cost], { pair: [[o, j]], now: better.map((k) => [o, k]) }, { pair: [[0, j]], good: better.map((k) => [0, k]) })
            }
          }
          const open = free(), end = open.reduce((a, b) => (cost[b] < cost[a] ? b : a)), moves = []
          total += cost[end]
          let at = end
          while (came[at] >= 0) { moves.unshift(`helper ${owner[came[at]] + 1} moves to ${JOBS[at]}`); owner[at] = owner[came[at]]; at = came[at] }
          owner[at] = h
          yield draw(['free', 'pay', ...(moves.length ? ['swap'] : []), 'take'], `${open.length > 1 ? `The cheapest free job is ${JOBS[end]}` : `The free job ${JOBS[end]} is reached`} for ${cost[end]}. Helper ${h + 1} takes ${JOBS[at]}${moves.length ? `, ${moves.join(', ')}` : ''}. Together ${euros(total)}.`, [...cost], { good: held() }, { good: [[0, end]] })
        }
        yield draw('end', `All ${n > 1 ? `${n} helpers have` : 'helpers have'} a job. The prices add up to ${total}.`.replace('All helpers have', 'The helper has'), Array(n).fill(''), { good: held() })
        return total
      },
      code: {
        python: `
def cheapest_share(prices):
    n = len(prices)
    owner = [-1] * n
    total = 0
    for helper in range(n):
        cost = prices[helper][:]                         #@ ask
        came = [-1] * n
        changed = True
        while changed:
            changed = False
            for j in range(n):
                if owner[j] < 0:
                    continue
                row = prices[owner[j]]
                for k in range(n):
                    chain = cost[j] - row[j] + row[k]    #@ move
                    if chain < cost[k]:
                        cost[k], came[k], changed = chain, j, True   #@ move
        end = min((j for j in range(n) if owner[j] < 0), key=lambda j: cost[j])   #@ free
        total += cost[end]                               #@ pay
        while came[end] >= 0:
            owner[end] = owner[came[end]]                #@ swap
            end = came[end]
        owner[end] = helper                              #@ take
    return total                                         #@ end
`,
        js: `
function cheapestShare(prices) {
  const n = prices.length, owner = new Array(n).fill(-1);
  let total = 0;
  for (let helper = 0; helper < n; helper++) {
    const cost = [...prices[helper]];                    //@ ask
    const came = new Array(n).fill(-1);
    let changed = true;
    while (changed) {
      changed = false;
      for (let j = 0; j < n; j++) {
        if (owner[j] < 0) continue;
        const row = prices[owner[j]];
        for (let k = 0; k < n; k++) {
          const chain = cost[j] - row[j] + row[k];       //@ move
          if (chain >= cost[k]) continue;
          cost[k] = chain;                               //@ move
          came[k] = j;
          changed = true;
        }
      }
    }
    let end = -1;
    for (let j = 0; j < n; j++) {
      if (owner[j] < 0 && (end < 0 || cost[j] < cost[end])) end = j;   //@ free
    }
    total += cost[end];                                  //@ pay
    while (came[end] >= 0) {
      owner[end] = owner[came[end]];                     //@ swap
      end = came[end];
    }
    owner[end] = helper;                                 //@ take
  }
  return total;                                          //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int cheapestShare(int[][] prices) {
    int n = prices.length, total = 0;
    int[] owner = new int[n], came = new int[n];
    Arrays.fill(owner, -1);
    for (int helper = 0; helper < n; helper++) {
      int[] cost = prices[helper].clone();               //@ ask
      Arrays.fill(came, -1);
      boolean changed = true;
      while (changed) {
        changed = false;
        for (int j = 0; j < n; j++) {
          if (owner[j] < 0) continue;
          int[] row = prices[owner[j]];
          for (int k = 0; k < n; k++) {
            int chain = cost[j] - row[j] + row[k];       //@ move
            if (chain >= cost[k]) continue;
            cost[k] = chain;                             //@ move
            came[k] = j;
            changed = true;
          }
        }
      }
      int end = -1;
      for (int j = 0; j < n; j++) {
        if (owner[j] < 0 && (end < 0 || cost[j] < cost[end])) end = j;   //@ free
      }
      total += cost[end];                                //@ pay
      while (came[end] >= 0) {
        owner[end] = owner[came[end]];                   //@ swap
        end = came[end];
      }
      owner[end] = helper;                               //@ take
    }
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int cheapestShare(const vector<vector<int>>& prices) {
  int n = prices.size(), total = 0;
  vector<int> owner(n, -1);
  for (int helper = 0; helper < n; helper++) {
    vector<int> cost = prices[helper];                   //@ ask
    vector<int> came(n, -1);
    bool changed = true;
    while (changed) {
      changed = false;
      for (int j = 0; j < n; j++) {
        if (owner[j] < 0) continue;
        const vector<int>& row = prices[owner[j]];
        for (int k = 0; k < n; k++) {
          int chain = cost[j] - row[j] + row[k];         //@ move
          if (chain >= cost[k]) continue;
          cost[k] = chain;                               //@ move
          came[k] = j;
          changed = true;
        }
      }
    }
    int end = -1;
    for (int j = 0; j < n; j++) {
      if (owner[j] < 0 && (end < 0 || cost[j] < cost[end])) end = j;   //@ free
    }
    total += cost[end];                                  //@ pay
    while (came[end] >= 0) {
      owner[end] = owner[came[end]];                     //@ swap
      end = came[end];
    }
    owner[end] = helper;                                 //@ take
  }
  return total;                                          //@ end
}
`,
      },
    },
    {
      id: 'a-share-for-each-row-and-column',
      name: 'A share for each helper and each job',
      time: 'O(n³)', space: 'O(n)',
      cost: 'n is the number of helpers. For each new one at most n jobs are reached, one after the other, and each time one row is looked through once. With the shares no job has to be looked at a second time.',
      idea: [
        'Split each price in thought: a share for the helper and a share for the job. The two shares of a pair may never be more than its price. What the price has on top of them is left over, and the drawing shows only this rest.',
        'A new helper raises his share until nothing is left over at one of the jobs. If this job is free, he takes it. If not, its owner looks around as well: all who look raise their shares together, and the shares of the jobs they have reached go down by the same amount. So everything that fitted before still fits.',
        'When a free job is reached, move along the chain as before. In the end every helper has a job at which nothing is left over.',
      ],
      right: 'Every sharing costs at least the sum of all shares, because each helper and each job comes up in it exactly once, and no pair costs less than its two shares. The sharing at the end consists only of pairs with nothing left over, so it costs exactly this sum. Nothing can be cheaper.',
      use: 'The usual way for many helpers, known as the Hungarian method. The shares are useful on their own: they show how much a job is fought over.',
      views: { prices: { ...PRICES, label: 'prices, marked: who does what' }, over: { type: 'grid', label: 'left over: price minus both shares' } },
      *steps({ prices }) {
        const n = prices.length, ofHelper = Array(n).fill(0), ofJob = Array(n).fill(0), owner = Array(n).fill(-1), all = upTo(n)
        const held = () => owner.flatMap((h, j) => (h < 0 ? [] : [[h, j]])), num = (x) => (x < 0 ? `−${-x}` : x), floor = () => [...ofHelper, ...ofJob].reduce((a, b) => a + b, 0)
        const draw = (at, say, tone = {}, tone2 = {}) => ({ at, say, vars: {}, prices: table(prices, { kept: held(), ...tone2 }), over: { rows: [...prices.map((row, h) => [...row.map((p, j) => num(p - ofHelper[h] - ofJob[j])), num(ofHelper[h])]), [...ofJob.map(num), floor()]], top: [...JOBS.slice(0, n), 'share'], left: [...all.map((h) => `${h + 1}`), 'share'], tone: { kept: held(), ...tone } } })
        yield draw('begin', 'The lower table shows what is left over of each price without its two shares. The shares stand at the edge, their sum in the corner. At first all are 0.', { now: [...all.map((h) => [h, n]), ...all.map((j) => [n, j])] })
        for (const start of all) {
          const over = Array(n).fill(Infinity), came = Array(n).fill(-1), seen = Array(n).fill(false), looking = [start]
          let helper = start, last = -1
          while (helper >= 0) {
            let next = -1
            for (const j of all) {
              if (seen[j]) continue
              const x = prices[helper][j] - ofHelper[helper] - ofJob[j]
              if (x < over[j]) { over[j] = x; came[j] = last }
              if (next < 0 || over[j] < over[next]) next = j
            }
            const raise = over[next], reached = all.filter((j) => seen[j]), who = owner[next], by = came[next] < 0 ? start : owner[came[next]]
            ofHelper[start] += raise
            for (const j of all) if (seen[j]) { ofHelper[owner[j]] += raise; ofJob[j] -= raise } else over[j] -= raise
            seen[next] = true
            const many = looking.length > 1, names = spoken(looking.map((h) => h + 1).sort((a, b) => a - b)), marks = { now: [[by, next]], pair: [...looking.map((h) => [h, n]), ...reached.map((j) => [n, j])] }
            const gets = who < 0 ? `${JOBS[next]} is free.` : `${JOBS[next]} belongs to ${who + 1}, so he looks around too.`
            yield draw(['look', 'raise', ...(reached.length ? ['others'] : [])], many ? `Helpers ${names} look. The smallest rest at a new job is ${raise}, helper ${by + 1} at ${JOBS[next]}. ${raise ? `Their shares go up by ${raise}, ${reached.length > 1 ? 'those of' : 'that of'} ${spoken(reached.map((j) => JOBS[j]))} down.` : 'No share has to change.'} ${gets}`
              : `Helper ${start + 1} joins. His smallest rest is ${raise}, at ${JOBS[next]}. ${raise ? `His share goes up by ${raise}, and there nothing is left over now.` : 'Nothing is left over there already.'} ${gets}`, marks, { now: [[by, next]] })
            last = next; helper = who
            if (who >= 0) looking.push(who)
          }
          const moves = []
          while (last >= 0) { const from = came[last], h = from < 0 ? start : owner[from]; moves.unshift(`helper ${h + 1} ${from < 0 ? 'takes' : 'moves to'} ${JOBS[last]}`); owner[last] = h; last = from }
          yield draw('swap', `${moves.join(', ')}. All these pairs have a rest of 0. The shares add up to ${floor()}, and so do the prices.`.replace(/^h/, 'H'), { good: held() }, { good: held() })
        }
        const total = floor()
        yield draw('end', `No sharing can cost less than all shares together, and this one costs exactly as much: ${total}.`, { good: [...held(), [n, n]] }, { good: held() })
        return total
      },
      code: {
        python: `
def cheapest_share(prices):
    n = len(prices)
    of_helper, of_job, owner = [0] * n, [0] * n, [-1] * n   #@ begin
    for start in range(n):
        over, came, seen = [float("inf")] * n, [-1] * n, [False] * n
        helper, last = start, -1
        while helper >= 0:
            nearest = -1
            for j in range(n):
                if seen[j]:
                    continue
                rest = prices[helper][j] - of_helper[helper] - of_job[j]   #@ look
                if rest < over[j]:
                    over[j], came[j] = rest, last
                if nearest < 0 or over[j] < over[nearest]:
                    nearest = j
            raised = over[nearest]
            of_helper[start] += raised                   #@ raise
            for j in range(n):
                if seen[j]:
                    of_helper[owner[j]] += raised        #@ others
                    of_job[j] -= raised                  #@ others
                else:
                    over[j] -= raised
            seen[nearest] = True
            helper, last = owner[nearest], nearest
        while last >= 0:
            before = came[last]
            owner[last] = start if before < 0 else owner[before]   #@ swap
            last = before
    return sum(of_helper) + sum(of_job)                  #@ end
`,
        js: `
function cheapestShare(prices) {
  const n = prices.length, zeros = () => new Array(n).fill(0);
  const ofHelper = zeros(), ofJob = zeros(), owner = new Array(n).fill(-1);   //@ begin
  for (let start = 0; start < n; start++) {
    const over = new Array(n).fill(Infinity), came = new Array(n).fill(-1);
    const seen = new Array(n).fill(false);
    let helper = start, last = -1;
    while (helper >= 0) {
      let nearest = -1;
      for (let j = 0; j < n; j++) {
        if (seen[j]) continue;
        const rest = prices[helper][j] - ofHelper[helper] - ofJob[j];   //@ look
        if (rest < over[j]) {
          over[j] = rest;
          came[j] = last;
        }
        if (nearest < 0 || over[j] < over[nearest]) nearest = j;
      }
      const raised = over[nearest];
      ofHelper[start] += raised;                         //@ raise
      for (let j = 0; j < n; j++) {
        if (seen[j]) {
          ofHelper[owner[j]] += raised;                  //@ others
          ofJob[j] -= raised;                            //@ others
        } else over[j] -= raised;
      }
      seen[nearest] = true;
      last = nearest;
      helper = owner[nearest];
    }
    while (last >= 0) {
      const before = came[last];
      owner[last] = before < 0 ? start : owner[before];  //@ swap
      last = before;
    }
  }
  return [...ofHelper, ...ofJob].reduce((sum, share) => sum + share, 0);   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int cheapestShare(int[][] prices) {
    int n = prices.length, total = 0;
    int[] ofHelper = new int[n], ofJob = new int[n], owner = new int[n];   //@ begin
    Arrays.fill(owner, -1);
    for (int start = 0; start < n; start++) {
      int[] over = new int[n], came = new int[n];
      Arrays.fill(over, Integer.MAX_VALUE);
      Arrays.fill(came, -1);
      boolean[] seen = new boolean[n];
      int helper = start, last = -1;
      while (helper >= 0) {
        int nearest = -1;
        for (int j = 0; j < n; j++) {
          if (seen[j]) continue;
          int rest = prices[helper][j] - ofHelper[helper] - ofJob[j];   //@ look
          if (rest < over[j]) {
            over[j] = rest;
            came[j] = last;
          }
          if (nearest < 0 || over[j] < over[nearest]) nearest = j;
        }
        int raised = over[nearest];
        ofHelper[start] += raised;                       //@ raise
        for (int j = 0; j < n; j++) {
          if (seen[j]) {
            ofHelper[owner[j]] += raised;                //@ others
            ofJob[j] -= raised;                          //@ others
          } else over[j] -= raised;
        }
        seen[nearest] = true;
        last = nearest;
        helper = owner[nearest];
      }
      while (last >= 0) {
        int before = came[last];
        owner[last] = before < 0 ? start : owner[before];   //@ swap
        last = before;
      }
    }
    for (int k = 0; k < n; k++) total += ofHelper[k] + ofJob[k];
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

int cheapestShare(const vector<vector<int>>& prices) {
  int n = prices.size(), total = 0;
  vector<int> ofHelper(n, 0), ofJob(n, 0), owner(n, -1);   //@ begin
  for (int start = 0; start < n; start++) {
    vector<int> over(n, INT_MAX), came(n, -1);
    vector<bool> seen(n, false);
    int helper = start, last = -1;
    while (helper >= 0) {
      int nearest = -1;
      for (int j = 0; j < n; j++) {
        if (seen[j]) continue;
        int rest = prices[helper][j] - ofHelper[helper] - ofJob[j];   //@ look
        if (rest < over[j]) {
          over[j] = rest;
          came[j] = last;
        }
        if (nearest < 0 || over[j] < over[nearest]) nearest = j;
      }
      int raised = over[nearest];
      ofHelper[start] += raised;                         //@ raise
      for (int j = 0; j < n; j++) {
        if (seen[j]) {
          ofHelper[owner[j]] += raised;                  //@ others
          ofJob[j] -= raised;                            //@ others
        } else over[j] -= raised;
      }
      seen[nearest] = true;
      last = nearest;
      helper = owner[nearest];
    }
    while (last >= 0) {
      int before = came[last];
      owner[last] = before < 0 ? start : owner[before];  //@ swap
      last = before;
    }
  }
  for (int k = 0; k < n; k++) total += ofHelper[k] + ofJob[k];
  return total;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets each helper in turn take his cheapest free job',
      js: `
function cheapestShare(prices) {
  const taken = new Set();
  let sum = 0;
  for (const row of prices) {
    let best = -1;
    for (let j = 0; j < row.length; j++) {
      if (!taken.has(j) && (best < 0 || row[j] < row[best])) best = j;
    }
    taken.add(best);
    sum += row[best];
  }
  return sum;
}
`,
    },
    {
      name: 'Always takes the lowest price that is still possible',
      js: `
function cheapestShare(prices) {
  const pairs = prices.flatMap((row, h) => row.map((price, j) => [price, h, j])).sort((a, b) => a[0] - b[0]);
  const helpers = new Set(), jobs = new Set();
  let sum = 0;
  for (const [price, h, j] of pairs) {
    if (helpers.has(h) || jobs.has(j)) continue;
    helpers.add(h);
    jobs.add(j);
    sum += price;
  }
  return sum;
}
`,
    },
    {
      name: 'Adds the lowest price of each job',
      js: `
function cheapestShare(prices) {
  let sum = 0;
  for (let j = 0; j < prices.length; j++) sum += Math.min(...prices.map((row) => row[j]));
  return sum;
}
`,
    },
    {
      name: 'Swaps two helpers as long as it gets cheaper',
      js: `
function cheapestShare(prices) {
  const n = prices.length, job = prices.map((_, h) => h);
  let better = true;
  while (better) {
    better = false;
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        const now = prices[a][job[a]] + prices[b][job[b]], then = prices[a][job[b]] + prices[b][job[a]];
        if (then < now) {
          [job[a], job[b]] = [job[b], job[a]];
          better = true;
        }
      }
    }
  }
  return job.reduce((sum, j, h) => sum + prices[h][j], 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'First come, first served', text: 'If each helper in turn takes what is cheapest for him, the last ones get what nobody wanted. It can be right that somebody leaves a cheap job to another one.', wrong: 'Lets each helper in turn take his cheapest free job', shows: { prices: [[3, 4], [2, 8]] } },
    { title: 'Always the lowest price', text: 'The lowest number in the table looks like a safe choice. But it takes a helper and a job out of the game, and what is left for the others may be very dear.', wrong: 'Always takes the lowest price that is still possible', shows: { prices: [[2, 3], [4, 11]] } },
    { title: 'Giving one helper two jobs', text: 'The lowest price in each column may come from the same helper several times. The sum is then too low, and nobody is there to do all of that.', wrong: 'Adds the lowest price of each job', shows: { prices: [[1, 2], [6, 6]] } },
    { title: 'Only swapping pairs', text: 'Sometimes no swap of two helpers saves anything, but a ring of three does. Therefore the chain of moves may be as long as it has to be.', wrong: 'Swaps two helpers as long as it gets cheaper', shows: { prices: [[3, 2, 9], [9, 3, 2], [2, 9, 3]] } },
  ],
  questions: [
    { q: 'What if there are more jobs than helpers?', a: 'Add helpers who do not exist and ask 0 for each job. What they get is not done. The other way round, jobs that do not exist cost nothing, and whoever gets one has the day off.' },
    { q: 'How can a share be below 0?', a: 'A job that several helpers want gets a lower share each time they raise theirs. It is only a number for the calculation, nobody pays it. What counts is that the two shares of a pair are never more than its price.' },
    { q: 'Why does an entry of the table not say who does which job?', a: 'Because nobody who comes later has to know it. For him it only matters what is left. If you want to know it in the end, go back from the full set and look each time which job gave the lowest price.' },
    { q: 'How do I find the highest sum instead?', a: 'Turn all prices round: take the highest price in the table and subtract each one from it. The cheapest sharing of the new table is the dearest one of the old.' },
    { q: 'What has this to do with graphs?', a: 'Draw the helpers on the left, the jobs on the right and a line with a price for each pair. A sharing is a set of lines that touches every point exactly once, called a perfect matching. The chain of moves is a shortest path in this drawing.' },
  ],
  related: ['shortest-round-trip-through-all-towns', 'all-arrangements-of-a-list'],
}
