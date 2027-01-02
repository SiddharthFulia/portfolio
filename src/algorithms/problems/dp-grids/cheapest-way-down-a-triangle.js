const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const coins = (n) => (n === 1 ? '1 coin' : `${n} coins`)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
// The lock in row r at place c has the number r(r + 1) / 2 + c in the drawing
const id = (r, c) => (r * (r + 1)) / 2 + c
const river = (rows) => ({
  pos: rows.flatMap((row, r) => row.map((_, c) => [c - r / 2, r * 0.8])),
  edges: rows.slice(1).flatMap((row, r) => upTo(r + 1).flatMap((c) => [[id(r, c), id(r + 1, c)], [id(r, c), id(r + 1, c + 1)]])),
})
const steps = (path) => path.slice(1).map((q, i) => [path[i], q])
// The cheapest rest of a trip from each lock, its own toll included
const fromBelow = (tolls) => {
  const best = tolls.map((row) => [...row])
  for (let r = tolls.length - 2; r >= 0; r--) best[r] = tolls[r].map((x, c) => x + Math.min(best[r + 1][c], best[r + 1][c + 1]))
  return best
}
// The trip that these numbers lead down, as places in the drawing
const bestTrip = (best) => { const path = [0]; for (let r = 1, c = 0; r < best.length; r++) { if (best[r][c + 1] < best[r][c]) c++; path.push(id(r, c)) } return path }

export default {
  rank: 518,
  title: 'Cheapest way down a triangle',
  also: ['triangle', 'minimum path sum in a triangle', 'triangle path'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'Numbers lie in a triangle, and from each one you can step to two below it. Which way from the top to the lowest row has the smallest sum?',

  task: [
    'A river begins with one lock. Behind every lock it splits into two arms, one to the left and one to the right, and arms that lie next to each other meet again at the next lock. So the first row has one lock, the second row two, the third row three, and so on.',
    '`tolls[r][c]` says how many coins the lock at place `c` of row `r` costs. From there a boat comes to place `c` or to place `c + 1` of the next row. It never goes back up. Return the fewest coins for a trip from the first lock to any lock of the last row, with all tolls on the way.',
  ],
  call: {
    name: 'cheapestTrip',
    takes: { tolls: { type: 'int[][]', label: 'Tolls, row by row', min: 0, max: 100, least: 1, upTo: 300, most: 5 } },
    gives: 'int',
    valid: ({ tolls }) => (tolls.some((row, r) => row.length !== r + 1) ? 'Tolls: the first row has 1 number, the second 2, the third 3, and so on.' : undefined),
  },
  examples: [
    { in: { tolls: [[4], [2, 6], [7, 8, 1], [5, 9, 3, 8]] }, out: 14, why: '4 + 6 + 1 + 3 = 14. The way over the 2 looks cheaper at first, but it cannot get to the 1.' },
    { in: { tolls: [[3], [1, 1], [9, 9, 9], [9, 0, 9, 9]] }, out: 13, why: '3 + 1 + 9 + 0 = 13. All locks of the third row cost the same, so what counts is what lies below them.' },
    { in: { tolls: [[7]] }, out: 7, why: 'There is only one lock, and it has to be paid.' },
  ],
  limits: [
    { is: '1 to 300 rows', so: 'With 300 rows there are 45,150 locks, but the number of trips has 91 digits.' },
    { is: '0 to 100 coins for each lock', so: 'So a trip never costs more than 30,000 coins.' },
  ],
  hints: [
    'How much does the cheapest trip from the lock at the top cost, if you already know the cheapest trip from each of the two locks below it?',
    'For which locks do you know the answer without any thinking? Begin there.',
    'Locks in the middle are reached from two sides, but the way on from there is the same. How many different questions are there in all?',
  ],
  asks: {
    views: { river: { type: 'graph', label: 'locks of the river with their tolls', directed: true } },
    *steps({ tolls }) {
      const base = { nodes: tolls.flat(), ...river(tolls) }
      const draw = (say, path = [], tone = 'pair') => ({ say, river: { ...base, tone: { [tone]: path }, paths: { [tone]: steps(path) } } })
      yield draw('Four rows of locks. The number in a lock is its toll in coins, and the arrows are the arms of the river.')
      yield draw('From every lock two arms lead on, down to the left and down to the right. This trip costs 4 + 2 + 7 + 5 = 18.', [0, 1, 3, 6])
      yield { say: 'Below the 2 lie the 7 and the 8. No arm leads from the 2 to the cheap 1, so these two cannot be in one trip.', river: { ...base, tone: { bad: [1, 5] } } }
      yield draw('Over the 6 the boat gets to the 1: 4 + 6 + 1 + 3 = 14 coins.', [0, 2, 5, 8], 'good')
      yield draw('No other trip is cheaper. It does not matter at which lock of the last row it ends. Return 14.', [0, 2, 5, 8], 'good')
    },
  },
  hidden: [
    { name: 'Two rows', in: { tolls: [[1], [5, 2]] }, breaks: 'Code that lets a boat come in from outside the edge for nothing.', catches: ['Lets a boat come in from outside the edge for nothing'] },
    { name: 'Always to the left', in: { tolls: [[2], [1, 9], [1, 9, 9], [1, 9, 9, 9]] }, breaks: 'Code that reads the answer at the last lock of the last row.', catches: ['Lets a boat come in from outside the edge for nothing', 'Reads the answer at the last lock of the last row'] },
    { name: 'Always to the right', in: { tolls: [[2], [9, 1], [9, 9, 1], [9, 9, 9, 1]] }, breaks: 'Code that lets a boat come in from outside the edge for nothing.', catches: ['Lets a boat come in from outside the edge for nothing'] },
    { name: 'All locks cost the same', in: { tolls: [[5], [5, 5], [5, 5, 5]] }, breaks: 'Code that lets a boat come in from outside the edge for nothing.', catches: ['Lets a boat come in from outside the edge for nothing'] },
    { name: 'Nothing costs anything', in: { tolls: [[0], [0, 0], [0, 0, 0]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A free lock at the far end', in: { tolls: [[1], [2, 7], [2, 7, 7], [9, 9, 9, 0]] }, breaks: 'Code that adds the smallest toll of every row.', catches: ['Adds the smallest toll of every row', 'Lets a boat come in from outside the edge for nothing', 'Reads the answer at the last lock of the last row'] },
    { name: 'Cheap locks that do not touch', in: { tolls: [[1], [1, 8], [8, 8, 1], [1, 8, 8, 1]] }, breaks: 'Code that adds the smallest toll of every row, or that lets a boat come in from outside the edge for nothing.', catches: ['Adds the smallest toll of every row', 'Lets a boat come in from outside the edge for nothing'] },
    { name: 'Left, then right, then left', in: { tolls: [[1], [1, 9], [9, 1, 9], [9, 1, 9, 9], [9, 9, 1, 9, 9]] }, breaks: 'Code that reads the answer at the last lock of the last row, or that lets a boat come in from outside the edge for nothing.', catches: ['Lets a boat come in from outside the edge for nothing', 'Reads the answer at the last lock of the last row'] },
    { name: 'A dear start of the cheap way', in: { tolls: [[3], [20, 4], [0, 9, 9], [0, 9, 9, 9]] }, breaks: 'Code that always takes the cheaper of the next two locks.', catches: ['Always takes the cheaper of the next two locks', 'Adds the smallest toll of every row', 'Lets a boat come in from outside the edge for nothing', 'Reads the answer at the last lock of the last row'] },
    { name: 'Random, size 300', size: 300, make: 'random', breaks: 'Ways that are right but too slow. “Follow every trip to the end” runs out of time here.', catches: ['follow-every-trip', 'Always takes the cheaper of the next two locks', 'Adds the smallest toll of every row', 'Lets a boat come in from outside the edge for nothing', 'Reads the answer at the last lock of the last row'] },
    { name: 'Hardest, size 300', size: 300, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Follow every trip to the end” runs out of time here.', catches: ['follow-every-trip', 'Always takes the cheaper of the next two locks', 'Adds the smallest toll of every row', 'Lets a boat come in from outside the edge for nothing', 'Reads the answer at the last lock of the last row'] },
  ],
  random: (r, n) => { const most = n ? 100 : r.pick([3, 9, 19]); return { tolls: upTo(n ?? r.int(1, 5)).map((i) => r.ints(i + 1, 0, most)) } },
  worst: (n) => ({ tolls: upTo(n).map((r) => upTo(r + 1).map((c) => (r * 37 + c * 53 + r * c * 7) % 101)) }),

  approaches: [
    {
      id: 'follow-every-trip',
      name: 'Follow every trip to the end',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'n is the number of rows. Every row doubles the number of trips. 4 rows have 8 trips, 30 rows more than 500 million.',
      idea: [
        'Stand at a lock. Its toll has to be paid in any case. Then ask for both locks below: how much does the cheapest trip from there cost? Take the smaller answer and add the toll.',
        'In the last row nothing comes after the lock, so there its toll is the whole answer. The question is asked for the first lock.',
      ],
      right: 'A trip goes on either to the left or to the right, there is no third arm. Both are asked, and each time the cheapest rest is taken. A dearer rest can never help, because what was paid before does not change it. So the smaller of the two is the best that is possible from here.',
      use: 'To understand the rule. It is only fast enough for some 20 rows, since locks in the middle are asked about again for every trip that comes by.',
      views: { river: { type: 'graph', label: 'one trip after the other', directed: true } },
      *steps({ tolls }) {
        const n = tolls.length, base = { nodes: tolls.flat(), ...river(tolls) }, total = 2 ** (n - 1), all = tolls.flat()
        const been = Array(all.length).fill(0)
        let best = Infinity, count = 0
        const draw = (at, say, vars, path = [], tone = 'pair') => ({ at, say, vars, river: { ...base, tone: { [tone]: path }, paths: { [tone]: steps(path) } } })
        yield draw(n > 1 ? ['left', 'right'] : 'last', n > 1 ? `From each lock ask in both directions, first to the left. With ${n} rows that makes ${total} trips.` : 'There is only one row, so there is nothing to ask.', {}, [0])
        function* go(r, c, path) {
          const now = [...path, id(r, c)]
          been[id(r, c)]++
          if (r < n - 1) { yield* go(r + 1, c, now); yield* go(r + 1, c + 1, now); return }
          count++
          const parts = now.map((i) => all[i]), cost = parts.reduce((s, x) => s + x, 0), better = cost < best
          best = Math.min(best, cost)
          yield draw(n > 1 ? ['last', 'add'] : 'last', `Trip ${count}: ${parts.length > 1 ? `${parts.join(' + ')} = ` : ''}${coins(cost)}. ${count === 1 ? 'The first one, so the cheapest so far.' : better ? 'Cheaper than all before.' : `The cheapest stays at ${best}.`}`, { cost, best }, now, better ? 'good' : 'pair')
        }
        yield* go(0, 0, [])
        const most = Math.max(...been.slice(1, id(n - 1, 0)), 0)
        yield draw('end', `The cheapest of ${total === 1 ? 'the one trip' : `${total} trips`} costs ${coins(best)}.${most > 1 ? ` The lock with the ${all[been.indexOf(most, 1)]} in the middle was asked ${most === 2 ? 'twice' : `${most} times`} and always gave the same answer.` : ''}`, { best }, bestTrip(fromBelow(tolls)), 'good')
        return best
      },
      code: {
        python: `
def cheapest_trip(tolls):
    def cheapest(r, c):
        if r == len(tolls) - 1:
            return tolls[r][c]                       #@ last
        left = cheapest(r + 1, c)                    #@ left
        right = cheapest(r + 1, c + 1)               #@ right
        return tolls[r][c] + min(left, right)        #@ add

    return cheapest(0, 0)                            #@ end
`,
        js: `
function cheapestTrip(tolls) {
  function cheapest(r, c) {
    if (r === tolls.length - 1) return tolls[r][c];  //@ last
    const left = cheapest(r + 1, c);                 //@ left
    const right = cheapest(r + 1, c + 1);            //@ right
    return tolls[r][c] + Math.min(left, right);      //@ add
  }
  return cheapest(0, 0);                             //@ end
}
`,
        java: `
class Solution {
  static int cheapestTrip(int[][] tolls) {
    return cheapest(tolls, 0, 0);                    //@ end
  }

  static int cheapest(int[][] tolls, int r, int c) {
    if (r == tolls.length - 1) return tolls[r][c];   //@ last
    int left = cheapest(tolls, r + 1, c);            //@ left
    int right = cheapest(tolls, r + 1, c + 1);       //@ right
    return tolls[r][c] + Math.min(left, right);      //@ add
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int cheapest(const vector<vector<int>>& tolls, size_t r, size_t c) {
  if (r == tolls.size() - 1) return tolls[r][c];     //@ last
  int left = cheapest(tolls, r + 1, c);              //@ left
  int right = cheapest(tolls, r + 1, c + 1);         //@ right
  return tolls[r][c] + min(left, right);             //@ add
}

int cheapestTrip(const vector<vector<int>>& tolls) {
  return cheapest(tolls, 0, 0);                      //@ end
}
`,
      },
    },
    {
      id: 'from-the-top-downwards',
      name: 'From the top downwards, with care at the edges',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the number of rows, so there are n · (n + 1) / 2 locks. Each one is worked out once, from at most two others. Only the row above has to be kept.',
      idea: [
        'Write into every lock what it costs to get there, its own toll included. A lock in the middle is reached from two locks above it, so take the cheaper one. A lock at the edge is reached from one lock only.',
        'When the last row is full, there are as many answers as it has locks. The trip may end at any of them, so take the smallest.',
      ],
      right: 'Whoever stands at a lock came from one of the locks above it, and the cheapest way to here is the cheapest way to one of those plus this toll. The rows are filled from the top, so both numbers are ready. Every trip ends somewhere in the last row, and there the cheapest way to each lock is known.',
      use: 'When you want to know how much it costs to reach each lock, or when the rows come in one after the other and you cannot wait for the last one.',
      views: { river: { type: 'graph', label: 'what it costs to get to each lock', directed: true } },
      *steps({ tolls }) {
        const n = tolls.length, base = river(tolls), nodes = tolls.flat(), done = []
        const draw = (at, say, vars, tone = {}, from = []) => ({ at, say, vars, river: { ...base, nodes: [...nodes], tone: { kept: [...done], ...tone }, paths: { good: from } } })
        done.push(0)
        yield draw('begin', `Every trip begins at the first lock and pays its ${coins(nodes[0])}. From now on a violet lock shows the fewest coins to get there.`, {}, { good: [0] })
        for (let r = 1; r < n; r++) for (let c = 0; c <= r; c++) {
          const from = [...(c ? [id(r - 1, c - 1)] : []), ...(c < r ? [id(r - 1, c)] : [])], costs = from.map((i) => nodes[i]), i = costs.length > 1 && costs[1] < costs[0] ? 1 : 0, me = id(r, c), toll = nodes[me]
          nodes[me] = costs[i] + toll
          yield draw(from.length > 1 ? 'inner' : c ? 'right' : 'left', from.length > 1 ? `The lock with toll ${toll} is reached from two sides, for ${costs[0]} or for ${costs[1]}. Take ${costs[i]}: ${costs[i]} + ${toll} = ${nodes[me]}.` : `The lock with toll ${toll} lies at the ${c ? 'right' : 'left'} edge. Only one arm leads there: ${costs[0]} + ${toll} = ${nodes[me]}.`, { r, c }, { pair: from, good: [me] }, [[from[i], me]])
          done.push(me)
        }
        const last = upTo(n).map((c) => id(n - 1, c)), costs = last.map((i) => nodes[i]), best = Math.min(...costs)
        yield draw('end', n > 1 ? `The trip may end at any lock of the last row. The smallest of ${spoken(costs)} is ${best}.` : `There is no other row, so the answer is ${best}.`, {}, { pair: last, good: [last[costs.indexOf(best)]] })
        return best
      },
      code: {
        python: `
def cheapest_trip(tolls):
    cost = tolls[0]                                  #@ begin
    for r in range(1, len(tolls)):
        row = [cost[0] + tolls[r][0]]                #@ left
        for c in range(1, r):
            row.append(min(cost[c - 1], cost[c]) + tolls[r][c])   #@ inner
        row.append(cost[r - 1] + tolls[r][r])        #@ right
        cost = row
    return min(cost)                                 #@ end
`,
        js: `
function cheapestTrip(tolls) {
  let cost = tolls[0];                               //@ begin
  for (let r = 1; r < tolls.length; r++) {
    const row = [cost[0] + tolls[r][0]];             //@ left
    for (let c = 1; c < r; c++) {
      row.push(Math.min(cost[c - 1], cost[c]) + tolls[r][c]);   //@ inner
    }
    row.push(cost[r - 1] + tolls[r][r]);             //@ right
    cost = row;
  }
  return Math.min(...cost);                          //@ end
}
`,
        java: `
class Solution {
  static int cheapestTrip(int[][] tolls) {
    int[] cost = tolls[0];                           //@ begin
    for (int r = 1; r < tolls.length; r++) {
      int[] row = new int[r + 1];
      row[0] = cost[0] + tolls[r][0];                //@ left
      for (int c = 1; c < r; c++) {
        row[c] = Math.min(cost[c - 1], cost[c]) + tolls[r][c];   //@ inner
      }
      row[r] = cost[r - 1] + tolls[r][r];            //@ right
      cost = row;
    }
    int best = cost[0];
    for (int x : cost) best = Math.min(best, x);     //@ end
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int cheapestTrip(const vector<vector<int>>& tolls) {
  vector<int> cost = tolls[0];                       //@ begin
  for (size_t r = 1; r < tolls.size(); r++) {
    vector<int> row = {cost[0] + tolls[r][0]};       //@ left
    for (size_t c = 1; c < r; c++) {
      row.push_back(min(cost[c - 1], cost[c]) + tolls[r][c]);   //@ inner
    }
    row.push_back(cost[r - 1] + tolls[r][r]);        //@ right
    cost = row;
  }
  return *min_element(cost.begin(), cost.end());     //@ end
}
`,
      },
    },
    {
      id: 'from-the-last-row-upwards',
      name: 'From the last row upwards',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the number of rows. Each of the n · (n + 1) / 2 locks is worked out once from two others. One list is enough, and it gets shorter with every row.',
      idea: [
        'Turn the question round. Do not ask what it costs to get to a lock, ask what the rest of the trip costs from there. In the last row that is the toll itself.',
        'One row further up each lock takes the cheaper of the two below it and adds its own toll. So the triangle folds up from below, row by row, until only the first lock is left. Its number is the answer.',
      ],
      right: 'From every lock two arms lead down, also from those at the edge. So nothing has to be treated in a special way, and no smallest one has to be looked for at the end: all trips begin at the same lock. In the list the place `c` is overwritten first, and only then `c + 1`. The next lock needs `c + 1` and `c + 2`, which are still old.',
      use: 'The one to hand in. Working from the end to the start is worth a try whenever there is one start and many possible ends.',
      views: { river: { type: 'graph', label: 'what the rest of the trip costs', directed: true }, best: { type: 'row', label: 'best: the list that is written over' } },
      *steps({ tolls }) {
        const n = tolls.length, base = river(tolls), nodes = tolls.flat(), done = upTo(n).map((c) => id(n - 1, c)), best = [...tolls[n - 1]]
        const draw = (at, say, vars, tone = {}, from = [], inRow = {}) => ({ at, say, vars, river: { ...base, nodes: [...nodes], tone: { kept: [...done], ...tone }, paths: { good: from } }, best: { cells: best, tone: inRow } })
        yield draw('begin', 'From a lock of the last row the trip is over. The rest costs just its own toll, so these numbers can stay as they are.', {}, { good: [...done] }, [], { good: upTo(n) })
        for (let r = n - 2; r >= 0; r--) for (let c = 0; c <= r; c++) {
          const a = id(r + 1, c), b = id(r + 1, c + 1), me = id(r, c), toll = tolls[r][c], [x, y] = [best[c], best[c + 1]]
          best[c] = toll + Math.min(x, y)
          nodes[me] = best[c]
          yield draw('fold', `The lock with toll ${toll}: from there the rest costs ${x} on the left or ${y} on the right. ${x === y ? 'Both are the same' : `Take ${Math.min(x, y)}`}: ${toll} + ${Math.min(x, y)} = ${best[c]}.`, { r, c }, { pair: [a, b], good: [me] }, [[me, x <= y ? a : b]], { pair: [c + 1], good: [c], gone: upTo(n).slice(r + 2) })
          done.push(me)
        }
        const path = bestTrip(fromBelow(tolls)), paid = path.map((i) => tolls.flat()[i])
        yield draw('end', `The first lock is reached: ${coins(best[0])} for the whole trip.${n > 1 ? ` Follow the smaller number down and you see the way: ${paid.join(' + ')}.` : ''}`, {}, { good: path }, steps(path), { good: [0], gone: upTo(n).slice(1) })
        return best[0]
      },
      code: {
        python: `
def cheapest_trip(tolls):
    best = tolls[-1][:]                              #@ begin
    for r in range(len(tolls) - 2, -1, -1):
        for c in range(r + 1):
            best[c] = tolls[r][c] + min(best[c], best[c + 1])   #@ fold
    return best[0]                                   #@ end
`,
        js: `
function cheapestTrip(tolls) {
  const best = [...tolls[tolls.length - 1]];         //@ begin
  for (let r = tolls.length - 2; r >= 0; r--) {
    for (let c = 0; c <= r; c++) {
      best[c] = tolls[r][c] + Math.min(best[c], best[c + 1]);   //@ fold
    }
  }
  return best[0];                                    //@ end
}
`,
        java: `
class Solution {
  static int cheapestTrip(int[][] tolls) {
    int[] best = tolls[tolls.length - 1].clone();    //@ begin
    for (int r = tolls.length - 2; r >= 0; r--) {
      for (int c = 0; c <= r; c++) {
        best[c] = tolls[r][c] + Math.min(best[c], best[c + 1]);   //@ fold
      }
    }
    return best[0];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int cheapestTrip(const vector<vector<int>>& tolls) {
  vector<int> best = tolls.back();                   //@ begin
  for (int r = (int) tolls.size() - 2; r >= 0; r--) {
    for (int c = 0; c <= r; c++) {
      best[c] = tolls[r][c] + min(best[c], best[c + 1]);   //@ fold
    }
  }
  return best[0];                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the cheaper of the next two locks',
      js: `
function cheapestTrip(tolls) {
  let c = 0, cost = tolls[0][0];
  for (let r = 1; r < tolls.length; r++) { if (tolls[r][c + 1] < tolls[r][c]) c++; cost += tolls[r][c]; }
  return cost;
}
`,
    },
    {
      name: 'Adds the smallest toll of every row',
      js: `
function cheapestTrip(tolls) {
  return tolls.reduce((cost, row) => cost + Math.min(...row), 0);
}
`,
    },
    {
      name: 'Lets a boat come in from outside the edge for nothing',
      js: `
function cheapestTrip(tolls) {
  let cost = tolls[0];
  for (let r = 1; r < tolls.length; r++) cost = tolls[r].map((toll, c) => toll + Math.min(cost[c - 1] ?? 0, cost[c] ?? 0));
  return Math.min(...cost);
}
`,
    },
    {
      name: 'Reads the answer at the last lock of the last row',
      js: `
function cheapestTrip(tolls) {
  let cost = tolls[0];
  for (let r = 1; r < tolls.length; r++) cost = tolls[r].map((toll, c) => toll + Math.min(cost[c - 1] ?? Infinity, cost[c] ?? Infinity));
  return cost[cost.length - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only one step ahead', text: 'The cheaper lock of the next row can lead into a dear part of the river. What counts is the whole rest of the trip, and one toll says nothing about that.', wrong: 'Always takes the cheaper of the next two locks', shows: { tolls: [[1], [2, 3], [9, 9, 1]] } },
    { title: 'Forgetting that the locks have to touch', text: 'The cheapest locks of two rows can lie far apart, with no arm between them. Only `c` and `c + 1` can be reached from `c`.', wrong: 'Adds the smallest toll of every row', shows: { tolls: [[1], [1, 9], [9, 9, 1]] } },
    { title: 'Taking a missing lock for a free one', text: 'From the top down, a lock at the edge has only one lock above it. If the missing one counts as 0, trips begin in the middle of nowhere. It would have to count as infinitely dear.', wrong: 'Lets a boat come in from outside the edge for nothing', shows: { tolls: [[4], [1, 1]] } },
    { title: 'Stopping at a certain lock', text: 'All trips begin at the same lock, but they may end at any lock of the last row. From the top down you have to compare all of them at the end.', wrong: 'Reads the answer at the last lock of the last row', shows: { tolls: [[1], [2, 6]] } },
  ],
  questions: [
    { q: 'Why is it easier from below?', a: 'Because the triangle gets narrower. Every lock has two locks below it, but those at the edge have only one above. And the many ends come together in one start, so no search for the smallest is needed at the end.' },
    { q: 'How do I get the way and not only its price?', a: 'Keep all rows of numbers from below, or the triangle itself with the numbers written over the tolls. Then begin at the top and always go to the smaller of the two numbers below. No second search is needed.' },
    { q: 'Do tolls below 0 change anything?', a: 'No. Every trip has the same number of locks, and all possibilities are compared. Only one shortcut breaks: whoever gives up a trip early because its sum is already too high can miss a discount further down.' },
    { q: 'How is it different from the cheapest way through a grid?', a: 'In a grid there is one end, and a step leads right or down. Here there are many ends. If you push all rows to the left, a step leads straight down or diagonally, so it is a grid with other steps.' },
    { q: 'May I write into the triangle itself?', a: 'It saves the list, but the one who called your function finds other numbers afterwards. A list as long as the last row costs little and leaves the tolls as they were.' },
  ],
  related: ['cheapest-way-through-a-grid', 'cheapest-way-up-the-stairs'],
}
