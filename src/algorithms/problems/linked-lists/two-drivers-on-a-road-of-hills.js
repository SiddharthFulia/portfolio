const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pairsOf = (n) => (n === 1 ? '1 pair' : `${n} pairs`)

/** For a small road: the closest and the second closest town further east, or undefined. */
const picksOf = (h, town) => range(town + 1, h.length).sort((a, b) => Math.abs(h[a] - h[town]) - Math.abs(h[b] - h[town]) || h[a] - h[b]).slice(0, 2)
const inWords = (h, town) => {
  const [a, b] = picksOf(h, town), away = (x) => Math.abs(h[x] - h[town])
  if (a === undefined) return 'No town lies further east.'
  if (b === undefined) return `Only ${h[a]} lies further east, so there is no second closest.`
  return away(a) === away(b) ? `${h[a]} and ${h[b]} are both ${away(a)} away, and the lower one counts as closer.` : `Closest is ${h[a]} (${away(a)} away), then ${h[b]} (${away(b)}).`
}
const roadOf = (h) => (town, tone = {}, name = 'van') => ({ cells: h, at: town === undefined ? {} : { [name]: town }, tone })
const result = (answers) => `All trips are done. Return ${answers.map(([a, b]) => `${a} and ${b}`).join(', then ')}.`

/** The fast way in short, with one part changed: the wrong answers are made of it. */
const driving = ({ tie = '<=', direct = false, roles = '[second, near]', only = '', alone = true, fits = '<=' }) => `
function fuelUsed(heights, trips) {
  const n = heights.length, far = 1e10, h = [...heights, -far, far], near = [], second = [];
  const row = [n, ...heights.map((_, i) => i).sort((a, b) => h[a] - h[b]), n + 1];
  const before = Array(n + 2).fill(n), after = Array(n + 2).fill(n + 1);
  for (let i = 0; i <= n; i++) { after[row[i]] = row[i + 1]; before[row[i + 1]] = row[i]; }
  for (let town = 0; town < n; town++) {
    let low = before[town], high = after[town];
    for (const pick of [near, second]) {
      if (h[town] - h[low] ${tie} h[high] - h[town]) { pick[town] = low; low = ${direct ? 'n' : 'before[low]'}; }
      else { pick[town] = high; high = ${direct ? 'n + 1' : 'after[high]'}; }
    }
    ${only}
    after[before[town]] = after[town]; before[after[town]] = before[town];
  }
  const [one, two] = ${roles}, lone = Array(n + 1).fill(far);
  let to = Array(n + 1).fill(n), first = Array(n + 1).fill(far), other = Array(n + 1).fill(0);
  for (let town = 0; town < n; town++) {
    const middle = one[town], end = middle < n ? two[middle] : n;
    if (middle < n) lone[town] = Math.abs(h[middle] - h[town]);
    if (end < n) { to[town] = end; first[town] = lone[town]; other[town] = Math.abs(h[end] - h[middle]); }
  }
  const levels = [[to, first, other]];
  for (let pairs = 2; pairs <= n / 2; pairs *= 2) {
    const [t, f, o] = levels[0];
    levels.unshift([t.map((x) => t[x]), f.map((x, i) => x + f[t[i]]), o.map((x, i) => x + o[t[i]])]);
  }
  return trips.map(([town, fuel]) => {
    let a = 0, b = 0;
    for (const [t, f, o] of levels) {
      if (f[town] + o[town] ${fits} fuel) { a += f[town]; b += o[town]; fuel -= f[town] + o[town]; town = t[town]; }
    }
    ${alone ? `if (lone[town] ${fits} fuel) a += lone[town];` : ''}
    return [a, b];
  });
}
`

export default {
  rank: 9031,
  title: 'Two drivers on a road of hills',
  also: ['alternating drivers nearest and second nearest', 'binary lifting on pairs of jumps', 'nearest height to the right with a linked list', 'road trip with two rules'],
  level: 'very hard',
  sections: ['tree-techniques', 'offline-methods'],
  parts: { 'linked-lists': 'neighbours-that-change', 'tree-techniques': 'ancestors', 'offline-methods': 'offline-queries' },
  tags: ['linked list', 'binary lifting', 'sorting', 'tree', 'offline queries'],
  topics: ['linked-lists', 'sorting'],
  about: 'Two drivers take turns and choose towns by different rules. Tell for many trips how much fuel each one uses.',

  task: [
    'A road runs from west to east through many towns. `heights` lists how high they lie, and no two are equal. Two drivers share a van and take turns, one drive each, always to a town further east. A drive uses as much fuel as the two heights differ.',
    'The first driver likes a little climbing and takes the town whose height is the **second closest** to the present one. The second driver takes the **closest**. If two heights are equally close, the lower town counts as closer.',
    'Each trip `[start, fuel]` begins at town `start`, counted from 0, with the first driver. It ends when no such town is left or the fuel does not reach for the next drive. Return for each trip how much fuel the first and the second driver have used.',
  ],
  call: {
    name: 'fuelUsed',
    takes: {
      heights: { type: 'int[]', label: 'Heights from west to east', min: 1, max: 1000000000, least: 1, upTo: 60000, most: 8 },
      trips: { type: 'int[][]', label: 'Trips (start, fuel)', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'int[][]',
    valid({ heights, trips }) {
      if (new Set(heights).size < heights.length) return 'No two towns may have the same height.'
      if (!trips.every((trip) => trip.length === 2 && trip[0] < heights.length)) return 'A trip needs two numbers: a town that exists, and its fuel.'
    },
  },
  examples: [
    { in: { heights: [17, 12, 15, 16, 9, 6, 30], trips: [[0, 40], [1, 14], [5, 50]] }, out: [[12, 25], [13, 1], [0, 0]], why: 'Trip 1 goes 17, 15, 16, 6, 30 and costs 2, 1, 10 and 24. Trip 2 goes 12, 15, 16, 6 and uses up the last drop. In trip 3 only one town lies further east, so there is no second closest.' },
    { in: { heights: [10, 12, 8], trips: [[0, 9]] }, out: [[2, 4]], why: '12 and 8 are both 2 away from 10. The lower one counts as closer, so the second closest is 12. From there only 8 is left, 4 away.' },
  ],
  limits: [
    { is: '1 to 60,000 towns', so: 'Comparing every town with all the others east of it takes 1.8 billion steps.' },
    { is: '1 to 50,000 trips', so: 'One trip can have 40,000 drives. Driving each of them town by town is billions of steps again.' },
    { is: 'Heights from 1 to 1,000,000,000, fuel from 0 to 1,000,000,000', so: 'No table with one place for each metre or each litre. And mind the ends: 0 is close to a town of height 1.' },
  ],
  hints: [
    'Where each driver would go from a town does not depend on the trip. Find both goals for each town first. Where do the closest heights stand if you sort the towns by height?',
    'Chain the sorted towns, and take them out from west to east. Then only towns further east are left in the chain, and the two closest are among four neighbours.',
    'The rule changes with every drive, but not with every second one. Make one arrow out of two drives. What do you get if you put two such arrows together, and two of those?',
  ],
  asks: {
    views: { road: { type: 'row', label: 'heights from west to east', bars: true } },
    *steps({ heights }) {
      const road = roadOf(heights)
      yield { say: 'Seven towns along a road. A trip starts in the town at the very left, with 40 litres.', road: road(0, { now: [0] }) }
      yield { say: 'Closest to 17 is 16, second closest is 15. The first driver takes the second closest and uses 2.', road: road(2, { kept: [0], now: [2], pair: [3] }) }
      yield { say: 'Now the second driver. Closest to 15 is 16, and that costs 1.', road: road(3, { kept: [0, 2], now: [3] }) }
      yield { say: 'The first driver again. 9 is closest to 16, so it goes on to 6, which costs 10. Towns further west do not count.', road: road(5, { kept: [0, 2, 3], now: [5], pair: [4], gone: [1] }) }
      yield { say: 'Only 30 is left for the second driver: 24. After that there is no town any more. The first one used 12, the second one 25.', road: road(6, { kept: [0, 2, 3, 5], now: [6], gone: [1, 4] }) }
    },
  },
  hidden: [
    { name: 'A single town', in: { heights: [5], trips: [[0, 10]] }, breaks: 'Reading the neighbours of the only town in the chain as if they were towns. Nobody drives anywhere here.' },
    { name: 'Two towns', in: { heights: [3, 8], trips: [[0, 100]] }, breaks: 'Sending the first driver to the only town that is left. There is a closest height, but no second closest.', catches: ['Takes the only town left as the second closest'] },
    { name: 'As far up as down', in: { heights: [10, 12, 8, 11], trips: [[0, 50]] }, breaks: 'A wrong choice when two are equally far. 11 is the closest to 10, then come 12 and 8, and the lower one counts as closer.', catches: ['Takes the higher town when two are equally close'] },
    { name: 'Both on the same side', in: { heights: [20, 19, 17, 30], trips: [[0, 50]] }, breaks: 'Comparing only the two direct neighbours in the sorted chain. The closest to 20 is 19, and the second closest is 17 behind it, not 30.', catches: ['Compares only the two direct neighbours'] },
    { name: 'The last drop', in: { heights: [5, 9, 2, 7, 1], trips: [[0, 4], [0, 3]] }, breaks: 'Asking for more fuel than a drive costs. Both trips end with an empty tank, and that is allowed.', catches: ['Wants some fuel left after each drive'] },
    { name: 'Enough for half a pair', in: { heights: [20, 19, 17, 30], trips: [[0, 10]] }, breaks: 'Driving only in pairs. The first drive costs 3, the second would cost 13, so the first driver goes alone.', catches: ['Drives only in full pairs'] },
    { name: 'No fuel at all', in: { heights: [4, 6, 9], trips: [[0, 0], [1, 0]] }, breaks: 'Driving first and looking at the tank afterwards.' },
    { name: 'From the lowest to the highest', in: { heights: [1, 500000000, 1000000000], trips: [[0, 1000000000]] }, breaks: 'A chain whose low end has the height 0. That would be closer to 1 than any town.' },
    { name: 'Largest size, one long way down', size: 60000, make: (r, n) => ({ heights: range(0, n).map((i) => 16000 * (n - i)), trips: r.list(Math.min(n, 50000), () => [r.int(0, Math.min(n - 1, 100)), r.int(900000000, 1000000000)]) }), breaks: 'Driving every trip town by town. Each of the 50,000 trips has about 40,000 drives.', catches: ['drive-it', 'Lets the second driver begin'] },
    { name: 'Largest size, closing in', size: 60000, make: 'worst', breaks: 'Taking one town below and one above for granted. High and low towns take turns, and both closest ones always lie on the same side.', catches: ['drive-it', 'Compares only the two direct neighbours'] },
    { name: 'Largest size, by chance', size: 60000, make: 'random', breaks: 'Comparing each town with all the others east of it: 1.8 billion steps before the first trip begins.', catches: ['drive-it', 'Lets the second driver begin', 'Compares only the two direct neighbours', 'Drives only in full pairs'] },
  ],
  random(r, n = r.int(1, 8)) {
    const small = n <= 8, width = small ? 2 : Math.floor(1000000000 / n)
    const heights = r.shuffle(range(0, n)).map((x) => x * width + r.int(1, width))
    return { heights, trips: r.list(small ? r.int(1, 4) : Math.min(n, 50000), () => [r.int(0, n - 1), r.int(0, small ? 25 : 1000000000)]) }
  },
  worst: (n) => ({ heights: range(0, n).map((i) => (i % 2 ? 1 + 12000 * ((i - 1) / 2) : 1000000000 - 12000 * (i / 2))), trips: range(0, Math.min(n, 50000)).map((i) => [i % 50, 1000000000 - i]) }),

  approaches: [
    {
      id: 'drive-it',
      name: 'Compare all towns, drive every trip',
      time: 'O(n² + n · q)', space: 'O(n)', growth: false,
      cost: '`n` is the number of towns, `q` the number of trips. Finding both goals compares each town with all east of it, 1.8 billion pairs. Then a single trip can visit more than half of the towns.',
      idea: 'Both goals of a town are always the same, whichever trip comes by. So find them once: look at all towns further east and keep the two with the smallest difference. Then drive each trip as it is told: the two drivers take turns, and it ends when a goal is missing or costs more than the tank holds.',
      right: 'The order of the towns by difference, and by height when two differences are equal, is exactly the rule of the task. The first two in this order are the closest and the second closest. The trips repeat the story drive by drive, so nothing can be missed.',
      use: 'For up to a few thousand towns, and to check the faster ways.',
      views: { road: { type: 'row', label: 'heights from west to east', bars: true } },
      *steps({ heights: h, trips }) {
        const n = h.length, road = roadOf(h), answers = []
        yield { at: 'begin', say: 'Find for each town the closest height further east and the second closest.', vars: {}, road: road() }
        for (let town = 0; town < n; town++) {
          const [a, b] = picksOf(h, town)
          yield { at: 'look', say: `From ${h[town]}: ${inWords(h, town)}`, vars: {}, road: road(town, { gone: range(0, town), now: [town], ...(a === undefined ? {} : { pair: [a] }), ...(b === undefined ? {} : { good: [b] }) }, 'town') }
        }
        for (const [i, [start, tank]] of trips.entries()) {
          let town = start, fuel = tank, turn = 0, fresh = true
          const used = [0, 0], seen = []
          for (;;) {
            const goal = picksOf(h, town)[1 - turn], who = turn ? 'The second driver' : 'The first driver'
            const cost = goal === undefined ? 0 : Math.abs(h[goal] - h[town]), at = fresh ? ['start', 'goal'] : ['goal'], head = fresh ? `Trip ${i + 1} from ${h[town]} with ${fuel} litres. ` : ''
            fresh = false
            if (goal === undefined || cost > fuel) {
              answers.push(used)
              yield { at: [...at, 'stop'], say: `${head}${who} ${goal === undefined ? 'has no goal' : `would need ${cost} for ${h[goal]}, ${fuel ? `and only ${fuel} ${fuel === 1 ? 'is' : 'are'} left` : 'but the tank is empty'}`}. Used: ${used[0]} and ${used[1]}.`, vars: { fuel }, road: road(town, { kept: seen, now: [town], ...(goal === undefined ? {} : { bad: [goal] }) }) }
              break
            }
            fuel -= cost
            used[turn] += cost
            seen.push(town)
            yield { at: [...at, 'drive'], say: `${head}${who} goes from ${h[town]} to ${h[goal]} and uses ${cost}.`, vars: { fuel }, road: road(goal, { kept: [...seen], now: [goal] }) }
            town = goal
            turn = 1 - turn
          }
        }
        yield { at: 'end', say: result(answers), vars: {}, road: road() }
        return answers
      },
      code: {
        python: `
def fuel_used(heights, trips):
    n = len(heights)
    near, second = [None] * n, [None] * n              #@ begin

    def key(town, other):
        return abs(heights[other] - heights[town]), heights[other]

    for town in range(n):                              #@ look
        for other in range(town + 1, n):               #@ look
            if near[town] is None or key(town, other) < key(town, near[town]):
                near[town], second[town] = other, near[town]
            elif second[town] is None or key(town, other) < key(town, second[town]):
                second[town] = other

    answers = []
    for town, fuel in trips:                           #@ start
        used, turn = [0, 0], 0                         #@ start
        while True:
            goal = near[town] if turn else second[town]   #@ goal
            if goal is None or abs(heights[goal] - heights[town]) > fuel:   #@ goal
                break                                  #@ stop
            cost = abs(heights[goal] - heights[town])  #@ drive
            used[turn] += cost                         #@ drive
            fuel -= cost                               #@ drive
            town, turn = goal, 1 - turn                #@ drive
        answers.append(used)                           #@ stop
    return answers                                     #@ end
`,
        js: `
function fuelUsed(heights, trips) {
  const n = heights.length, away = (a, b) => Math.abs(heights[a] - heights[b]);
  const near = Array(n).fill(-1), second = Array(n).fill(-1);   //@ begin
  function closer(town, a, b) {
    if (b < 0) return true;
    const x = away(town, a), y = away(town, b);
    return x < y || (x === y && heights[a] < heights[b]);
  }
  for (let town = 0; town < n; town++) {               //@ look
    for (let other = town + 1; other < n; other++) {   //@ look
      if (closer(town, other, near[town])) {
        second[town] = near[town];
        near[town] = other;
      } else if (closer(town, other, second[town])) {
        second[town] = other;
      }
    }
  }
  const answers = [];
  for (const [start, tank] of trips) {                 //@ start
    let town = start, fuel = tank, turn = 0;           //@ start
    const used = [0, 0];                               //@ start
    for (;;) {
      const goal = turn ? near[town] : second[town];   //@ goal
      if (goal < 0 || away(town, goal) > fuel) break;  //@ goal
      used[turn] += away(town, goal);                  //@ drive
      fuel -= away(town, goal);                        //@ drive
      town = goal;                                     //@ drive
      turn = 1 - turn;                                 //@ drive
    }
    answers.push(used);                                //@ stop
  }
  return answers;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean closer(int[] heights, int town, int a, int b) {
    if (b < 0) return true;
    int x = Math.abs(heights[a] - heights[town]), y = Math.abs(heights[b] - heights[town]);
    return x < y || (x == y && heights[a] < heights[b]);
  }

  static int[][] fuelUsed(int[] heights, int[][] trips) {
    int n = heights.length;
    int[] near = new int[n], second = new int[n];      //@ begin
    Arrays.fill(near, -1);                             //@ begin
    Arrays.fill(second, -1);                           //@ begin
    for (int town = 0; town < n; town++) {             //@ look
      for (int other = town + 1; other < n; other++) { //@ look
        if (closer(heights, town, other, near[town])) {
          second[town] = near[town];
          near[town] = other;
        } else if (closer(heights, town, other, second[town])) {
          second[town] = other;
        }
      }
    }
    int[][] answers = new int[trips.length][2];
    for (int i = 0; i < trips.length; i++) {           //@ start
      int town = trips[i][0], fuel = trips[i][1], turn = 0;   //@ start
      while (true) {
        int goal = turn == 1 ? near[town] : second[town];   //@ goal
        if (goal < 0 || Math.abs(heights[goal] - heights[town]) > fuel) break;   //@ goal
        int cost = Math.abs(heights[goal] - heights[town]);   //@ drive
        answers[i][turn] += cost;                      //@ drive
        fuel -= cost;                                  //@ drive
        town = goal;                                   //@ drive
        turn = 1 - turn;                               //@ drive
      }                                                //@ stop
    }
    return answers;                                    //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

bool closer(vector<int>& heights, int town, int a, int b) {
  if (b < 0) return true;
  int x = abs(heights[a] - heights[town]), y = abs(heights[b] - heights[town]);
  return x < y || (x == y && heights[a] < heights[b]);
}

vector<vector<int>> fuelUsed(vector<int>& heights, vector<vector<int>>& trips) {
  int n = heights.size();
  vector<int> near(n, -1), second(n, -1);              //@ begin
  for (int town = 0; town < n; town++) {               //@ look
    for (int other = town + 1; other < n; other++) {   //@ look
      if (closer(heights, town, other, near[town])) {
        second[town] = near[town];
        near[town] = other;
      } else if (closer(heights, town, other, second[town])) {
        second[town] = other;
      }
    }
  }
  vector<vector<int>> answers;
  for (auto& trip : trips) {                           //@ start
    int town = trip[0], fuel = trip[1], turn = 0;      //@ start
    vector<int> used = {0, 0};                         //@ start
    while (true) {
      int goal = turn ? near[town] : second[town];     //@ goal
      if (goal < 0 || abs(heights[goal] - heights[town]) > fuel) break;   //@ goal
      int cost = abs(heights[goal] - heights[town]);   //@ drive
      used[turn] += cost;                              //@ drive
      fuel -= cost;                                    //@ drive
      town = goal;                                     //@ drive
      turn = 1 - turn;                                 //@ drive
    }
    answers.push_back(used);                           //@ stop
  }
  return answers;                                      //@ end
}
`,
      },
    },
    {
      id: 'store-and-tree',
      name: 'Sorted store from the east, trips in a tree',
      time: 'O((n + q) log n)', space: 'O(n + q)', growth: false,
      cost: 'With a balanced tree as the store. A sorted array is good enough for 60,000 towns: finding a place takes 16 looks, and moving the numbers behind it goes fast. Each trip then needs one halving search.',
      idea: [
        'Walk from east to west and put each height into a sorted store. When a town is due, the store holds all towns further east, and the candidates stand two below and two above its place.',
        'Two drives in a row, first driver and then second, lead from each town to exactly one other. Seen from the end of the road these arrows are a tree: every town hangs below the one its pair leads to.',
        'Walk down this tree and keep the way from the end to the present town, together with the fuel each town on it needs to get to the end. These sums grow on the way down, so halving finds the furthest town a trip reaches. At last the first driver may go on alone.',
      ],
      right: 'The way from a town to the end in the tree is the trip with endless fuel. The fuel between two towns on it is the difference of their sums. The further a trip gets, the larger this difference, so the towns it can reach are one piece at the near side, and halving finds its border. Trips from the same town can share one visit, and their order does not matter, because each answer goes to its own place.',
      use: 'When all trips are known from the start. It needs no table of doubled arrows, only two numbers for each town.',
      views: { road: { type: 'row', label: 'heights from west to east', bars: true }, store: { type: 'row', label: 'sorted store', index: false }, tree: { type: 'tree', label: 'pairs of drives, with the fuel to the end' } },
      *steps({ heights: h, trips }) {
        const n = h.length, road = roadOf(h), goals = h.map((_, town) => picksOf(h, town)), away = (a, b) => Math.abs(h[a] - h[b])
        let store = []
        const draw = (tone = {}) => ({ cells: store.map((t) => h[t]), ids: store.map((t) => `t${t}`), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.filter((t) => t !== undefined).map((t) => store.indexOf(t))])) })
        yield { at: 'begin', say: 'The store is empty. Begin at the east end of the road.', vars: {}, road: road(), store: draw(), tree: { cells: ['end'], kids: [[]] } }
        for (let town = n - 1; town >= 0; town--) {
          const [a, b] = goals[town]
          store = [...store, town].sort((x, y) => h[x] - h[y])
          yield { at: ['place', 'pick', 'put'], say: `Put ${h[town]} in. ${inWords(h, town)}`, vars: {}, road: road(town, { now: [town], gone: range(0, town) }, 'town'), store: draw({ now: [town], pair: [a], good: [b] }) }
        }
        const to = h.map((_, town) => { const middle = goals[town][1]; return middle === undefined ? undefined : goals[middle][0] })
        const first = Array(n).fill(0), total = Array(n).fill(0), kids = range(0, n + 1).map(() => [])
        for (let town = n - 1; town >= 0; town--) {
          const end = to[town], middle = goals[town][1]
          if (end !== undefined) {
            first[town] = first[end] + away(town, middle)
            total[town] = total[end] + away(town, middle) + away(middle, end)
          }
          kids[end === undefined ? 0 : end + 1].unshift(town + 1)
        }
        const notes = Object.fromEntries(total.map((x, town) => [town + 1, `${x}`]))
        const forest = (tone = {}) => ({ cells: ['end', ...h], kids, notes, tone })
        const arrow = range(0, n).find((t) => to[t] !== undefined)
        yield { at: 'tree', say: arrow === undefined ? 'From no town two drives in a row are possible, so all hang directly below the end.' : `Make one arrow of two drives: from ${h[arrow]} over ${h[goals[arrow][1]]} to ${h[to[arrow]]}. All arrows together are a tree.`, vars: {}, road: road(undefined, arrow === undefined ? {} : { now: [arrow], pair: [goals[arrow][1]], good: [to[arrow]] }), store: draw(), tree: forest(arrow === undefined ? {} : { now: [arrow + 1], good: [to[arrow] + 1] }) }
        const answers = [], order = []
        const visit = (town) => { order.push(town); for (const kid of [...kids[town + 1]].reverse()) visit(kid - 1) }
        for (const top of [...kids[0]].reverse()) visit(top - 1)
        for (const town of order) {
          for (const [i, [start, fuel]] of trips.entries()) {
            if (start !== town) continue
            const way = [town]
            while (to[way[0]] !== undefined) way.unshift(to[way[0]])
            const last = way.find((t) => total[town] - total[t] <= fuel), spent = total[town] - total[last], rest = fuel - spent
            const goal = goals[last][1], lone = goal !== undefined && away(last, goal) <= rest ? away(last, goal) : 0
            const one = first[town] - first[last] + lone, two = spent - (first[town] - first[last])
            answers[i] = [one, two]
            const reach = last === town ? `No pair fits into ${fuel}.` : `Pairs get as far as ${h[last]} for ${spent}.`
            yield { at: ['down', 'find', ...(lone ? ['lone'] : []), 'write'], say: `Trip ${i + 1}, from ${h[town]} with ${fuel}. ${reach} ${lone ? `The first driver goes on alone to ${h[goal]} for ${lone}.` : 'Nobody goes on alone.'} Used: ${one} and ${two}.`, vars: { fuel }, road: road(lone ? goal : last, { now: [town], good: lone ? [goal] : last === town ? [] : [last] }), store: draw(), tree: forest({ now: [town + 1], ...(last === town ? {} : { good: [last + 1] }), pair: way.filter((t) => t !== town && t !== last && total[t] > total[last]).map((t) => t + 1) }) }
          }
        }
        yield { at: 'end', say: result(answers), vars: {}, road: road(), store: draw(), tree: forest() }
        return answers
      },
      code: {
        python: `
from bisect import bisect_left

def fuel_used(heights, trips):
    n = len(heights)
    store, town_at = [], {h: town for town, h in enumerate(heights)}   #@ begin
    near, second = [n] * (n + 1), [n] * (n + 1)        #@ begin
    for town in range(n - 1, -1, -1):
        h = heights[town]                              #@ place
        at = bisect_left(store, h)                     #@ place
        low, high = at - 1, at                         #@ place
        for pick in (near, second):                    #@ pick
            if low >= 0 and (high == len(store) or h - store[low] <= store[high] - h):   #@ pick
                pick[town] = town_at[store[low]]
                low -= 1
            elif high < len(store):
                pick[town] = town_at[store[high]]
                high += 1
        store.insert(at, h)                            #@ put

    def away(a, b):
        return abs(heights[a] - heights[b])

    first, total = [0] * (n + 1), [0] * (n + 1)        #@ tree
    kids, asked = [[] for _ in range(n + 1)], [[] for _ in range(n)]   #@ tree
    for town in range(n - 1, -1, -1):                  #@ tree
        middle = second[town]                          #@ tree
        end = near[middle]                             #@ tree
        if end < n:
            first[town] = first[end] + away(town, middle)
            total[town] = total[end] + away(town, middle) + away(middle, end)
        kids[end].append(town)                         #@ tree
    for i, trip in enumerate(trips):                   #@ tree
        asked[trip[0]].append(i)                       #@ tree

    answers = [None] * len(trips)
    way, sums = [n] * (n + 1), [0] * (n + 1)
    stack = [(town, 1) for town in kids[n]]
    while stack:
        town, depth = stack.pop()                      #@ down
        way[depth], sums[depth] = town, total[town]    #@ down
        for i in asked[town]:                          #@ down
            fuel = trips[i][1]                         #@ find
            last = way[bisect_left(sums, total[town] - fuel, 1, depth + 1)]   #@ find
            one, both = first[town] - first[last], total[town] - total[last]  #@ find
            goal = second[last]                        #@ find
            if goal < n and both + away(last, goal) <= fuel:   #@ find
                one += away(last, goal)                #@ lone
                both += away(last, goal)               #@ lone
            answers[i] = [one, both - one]             #@ write
        for kid in kids[town]:                         #@ down
            stack.append((kid, depth + 1))
    return answers                                     #@ end
`,
        js: `
function fuelUsed(heights, trips) {
  const n = heights.length, away = (a, b) => Math.abs(heights[a] - heights[b]);
  const store = [], townAt = new Map(heights.map((h, town) => [h, town]));   //@ begin
  const near = Array(n + 1).fill(n), second = Array(n + 1).fill(n);   //@ begin
  // first place from low on whose number is not smaller than x
  function search(list, x, low, high) {
    while (low < high) {
      const middle = (low + high) >> 1;
      if (list[middle] < x) low = middle + 1;
      else high = middle;
    }
    return low;
  }
  for (let town = n - 1; town >= 0; town--) {
    const h = heights[town], at = search(store, h, 0, store.length);   //@ place
    let low = at - 1, high = at;                       //@ place
    for (const pick of [near, second]) {               //@ pick
      if (low >= 0 && (high === store.length || h - store[low] <= store[high] - h)) {   //@ pick
        pick[town] = townAt.get(store[low--]);
      } else if (high < store.length) {
        pick[town] = townAt.get(store[high++]);
      }
    }
    store.splice(at, 0, h);                            //@ put
  }
  const first = Array(n + 1).fill(0), total = Array(n + 1).fill(0);   //@ tree
  const kids = Array.from({ length: n + 1 }, () => []);   //@ tree
  const asked = heights.map(() => []);                 //@ tree
  for (let town = n - 1; town >= 0; town--) {          //@ tree
    const middle = second[town], end = near[middle];   //@ tree
    if (end < n) {
      first[town] = first[end] + away(town, middle);
      total[town] = total[end] + away(town, middle) + away(middle, end);
    }
    kids[end].push(town);                              //@ tree
  }
  trips.forEach(([start], i) => asked[start].push(i)); //@ tree
  const answers = Array(trips.length), way = [n], sums = [0];
  const stack = kids[n].map((town) => [town, 1]);
  while (stack.length) {
    const [town, depth] = stack.pop();                 //@ down
    way[depth] = town;                                 //@ down
    sums[depth] = total[town];                         //@ down
    for (const i of asked[town]) {                     //@ down
      const fuel = trips[i][1];                        //@ find
      const last = way[search(sums, total[town] - fuel, 1, depth)];   //@ find
      let one = first[town] - first[last], both = total[town] - total[last];   //@ find
      const goal = second[last];                       //@ find
      if (goal < n && both + away(last, goal) <= fuel) {   //@ find
        one += away(last, goal);                       //@ lone
        both += away(last, goal);                      //@ lone
      }
      answers[i] = [one, both - one];                  //@ write
    }
    for (const kid of kids[town]) stack.push([kid, depth + 1]);   //@ down
  }
  return answers;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int away(int[] heights, int a, int b) { return Math.abs(heights[a] - heights[b]); }

  static int[][] fuelUsed(int[] heights, int[][] trips) {
    int n = heights.length;
    TreeMap<Integer, Integer> store = new TreeMap<>(); //@ begin
    int[] near = new int[n + 1], second = new int[n + 1];   //@ begin
    Arrays.fill(near, n);                              //@ begin
    Arrays.fill(second, n);                            //@ begin
    for (int town = n - 1; town >= 0; town--) {
      int h = heights[town];                           //@ place
      Map.Entry<Integer, Integer> low = store.lowerEntry(h), high = store.higherEntry(h);   //@ place
      for (int[] pick : new int[][] {near, second}) {  //@ pick
        if (low != null && (high == null || h - low.getKey() <= high.getKey() - h)) {   //@ pick
          pick[town] = low.getValue();
          low = store.lowerEntry(low.getKey());
        } else if (high != null) {
          pick[town] = high.getValue();
          high = store.higherEntry(high.getKey());
        }
      }
      store.put(h, town);                              //@ put
    }
    long[] first = new long[n + 1], total = new long[n + 1];   //@ tree
    List<List<Integer>> kids = new ArrayList<>(), asked = new ArrayList<>();   //@ tree
    for (int i = 0; i <= n; i++) kids.add(new ArrayList<>());    //@ tree
    for (int i = 0; i <= n; i++) asked.add(new ArrayList<>());   //@ tree
    for (int town = n - 1; town >= 0; town--) {        //@ tree
      int middle = second[town], end = near[middle];   //@ tree
      if (end < n) {
        int one = away(heights, town, middle);
        first[town] = first[end] + one;
        total[town] = total[end] + one + away(heights, middle, end);
      }
      kids.get(end).add(town);                         //@ tree
    }
    for (int i = 0; i < trips.length; i++) asked.get(trips[i][0]).add(i);   //@ tree
    int[][] answers = new int[trips.length][];
    int[] way = new int[n + 1], depth = new int[n + 1];
    long[] sums = new long[n + 1];
    Deque<Integer> stack = new ArrayDeque<>(kids.get(n));
    while (!stack.isEmpty()) {
      int town = stack.pop(), end = near[second[town]];   //@ down
      depth[town] = depth[end] + 1;                    //@ down
      way[depth[town]] = town;                         //@ down
      sums[depth[town]] = total[town];                 //@ down
      for (int i : asked.get(town)) {                  //@ down
        int fuel = trips[i][1], low = 1, high = depth[town];   //@ find
        while (low < high) {                           //@ find
          int middle = (low + high) / 2;
          if (sums[middle] < total[town] - fuel) low = middle + 1;
          else high = middle;
        }
        int last = way[low], goal = second[last];      //@ find
        long one = first[town] - first[last], both = total[town] - total[last];   //@ find
        if (goal < n && both + away(heights, last, goal) <= fuel) {   //@ find
          one += away(heights, last, goal);            //@ lone
          both += away(heights, last, goal);           //@ lone
        }
        answers[i] = new int[] {(int) one, (int) (both - one)};   //@ write
      }
      for (int kid : kids.get(town)) stack.push(kid);  //@ down
    }
    return answers;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <map>
#include <vector>
using namespace std;

vector<vector<int>> fuelUsed(vector<int>& heights, vector<vector<int>>& trips) {
  int n = heights.size();
  auto away = [&](int a, int b) { return abs(heights[a] - heights[b]); };
  map<int, int> store;                                 //@ begin
  vector<int> near(n + 1, n), second(n + 1, n);        //@ begin
  for (int town = n - 1; town >= 0; town--) {
    int h = heights[town];                             //@ place
    auto high = store.lower_bound(h);                  //@ place
    auto low = make_reverse_iterator(high);            //@ place
    for (auto pick : {&near, &second}) {               //@ pick
      bool up = high != store.end();                   //@ pick
      if (low != store.rend() && (!up || h - low->first <= high->first - h)) {   //@ pick
        (*pick)[town] = (low++)->second;
      } else if (up) {
        (*pick)[town] = (high++)->second;
      }
    }
    store[h] = town;                                   //@ put
  }
  vector<long long> first(n + 1, 0), total(n + 1, 0), sums(n + 1, 0);   //@ tree
  vector<vector<int>> kids(n + 1), asked(n + 1);       //@ tree
  for (int town = n - 1; town >= 0; town--) {          //@ tree
    int middle = second[town], end = near[middle];     //@ tree
    if (end < n) {
      first[town] = first[end] + away(town, middle);
      total[town] = total[end] + away(town, middle) + away(middle, end);
    }
    kids[end].push_back(town);                         //@ tree
  }
  for (size_t i = 0; i < trips.size(); i++) asked[trips[i][0]].push_back(i);   //@ tree
  vector<vector<int>> answers(trips.size());
  vector<int> way(n + 1, n), depth(n + 1, 0), stack = kids[n];
  while (!stack.empty()) {
    int town = stack.back(), d = depth[near[second[town]]] + 1;   //@ down
    stack.pop_back();                                  //@ down
    depth[town] = d;                                   //@ down
    way[d] = town;                                     //@ down
    sums[d] = total[town];                             //@ down
    for (int i : asked[town]) {                        //@ down
      int fuel = trips[i][1];                          //@ find
      auto from = sums.begin() + 1;                    //@ find
      int last = way[lower_bound(from, from + d, total[town] - fuel) - sums.begin()];   //@ find
      long long one = first[town] - first[last], both = total[town] - total[last];   //@ find
      int goal = second[last];                         //@ find
      if (goal < n && both + away(last, goal) <= fuel) {   //@ find
        one += away(last, goal);                       //@ lone
        both += away(last, goal);                      //@ lone
      }
      answers[i] = {(int)one, (int)(both - one)};      //@ write
    }
    for (int kid : kids[town]) stack.push_back(kid);   //@ down
  }
  return answers;                                      //@ end
}
`,
      },
    },
    {
      id: 'chain-and-doubling',
      name: 'Chain that loses towns, arrows that double',
      time: 'O((n + q) log n)', space: 'O(n log n)', growth: false,
      cost: '`n` towns are sorted once, and each leaves the chain in a few steps. 60,000 towns need 15 levels of arrows, and a trip asks each level once.',
      idea: [
        'Sort the towns by height and chain them. Take them out from west to east. When a town is due, all towns left in the chain lie further east, so its closest height is a neighbour. The second closest is the other neighbour or the next one on the same side: four candidates at most.',
        'The two rules take turns, which spoils the usual jumping ahead. But a **pair** of drives always follows the same rule: first driver, then second. Note for each town where a pair ends and what it costs each driver.',
        'Two arrows of one pair make an arrow of two pairs, two of those make four, and so on. A trip tries the longest arrows first and takes each one that fits into the tank. At the end the first driver may manage one more drive alone.',
      ],
      right: [
        'In the chain nobody stands between a town and its neighbour, so no other town on that side is closer. For the second closest the same holds after the closest is left out. Towns further west cannot disturb, they have left already.',
        'No drive gives fuel back. So if a trip can make m pairs, it can make every smaller number too. Written in powers of two, the largest possible m is found from the largest power down, as a number is from its first digit. After m pairs no further pair fits, so at most one drive of the first driver is left.',
      ],
      use: 'When many walkers follow fixed arrows and you ask where they are after a distance. If rules take turns in a fixed order, pack one full round into one arrow.',
      views: { road: { type: 'row', label: 'heights from west to east', bars: true }, chain: { type: 'row', label: 'chain by height, only towns further east', index: false }, jumps: { type: 'grid', label: 'where pairs of drives end' } },
      *steps({ heights: h, trips }) {
        const n = h.length, road = roadOf(h), goals = h.map((_, town) => picksOf(h, town)), away = (a, b) => Math.abs(h[a] - h[b])
        let chain = range(0, n).sort((a, b) => h[a] - h[b])
        const draw = (tone = {}) => ({ cells: chain.map((t) => h[t]), ids: chain.map((t) => `t${t}`), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.filter((t) => t !== undefined).map((t) => chain.indexOf(t))])) })
        const sizes = [1]
        while (2 * sizes[sizes.length - 1] <= n / 2) sizes.push(2 * sizes[sizes.length - 1])
        const levels = []
        const table = (tone = {}, arrows = []) => ({ rows: sizes.map((_, l) => range(0, n).map((t) => (levels[l]?.[t] ? h[levels[l][t].to] : ''))), top: h.map(String), left: sizes.map(pairsOf), tone, ...(arrows.length ? { arrows } : {}) })
        yield { at: 'begin', say: 'Sort the towns by height and chain them. Each one knows the next lower and the next higher town.', vars: {}, road: road(), chain: draw(), jumps: table() }
        for (let town = 0; town < n; town++) {
          const [a, b] = goals[town]
          yield { at: ['pick', 'leave'], say: `${h[town]} is due. ${inWords(h, town)} Then ${h[town]} leaves the chain.`, vars: {}, road: road(town, { gone: range(0, town), now: [town] }, 'town'), chain: draw({ now: [town], pair: [a], good: [b] }) }
          chain = chain.filter((t) => t !== town)
        }
        levels.push(h.map((_, town) => {
          const middle = goals[town][1], to = middle === undefined ? undefined : goals[middle][0]
          return to === undefined ? null : { to, one: away(town, middle), two: away(middle, to) }
        }))
        const some = (l) => levels[l].findIndex((x) => x)
        const t = some(0)
        yield { at: 'pairs', say: t < 0 ? 'From no town two drives in a row are possible.' : `One pair from ${h[t]}: the first driver to ${h[goals[t][1]]}, the second to ${h[levels[0][t].to]}. Note this for each town.`, vars: {}, road: road(undefined, t < 0 ? {} : { now: [t], pair: [goals[t][1]], good: [levels[0][t].to] }), chain: draw(), jumps: table(t < 0 ? {} : { now: [[0, t]] }, t < 0 ? [] : [[[0, t], [0, levels[0][t].to]]]) }
        for (let l = 1; l < sizes.length; l++) {
          const last = levels[l - 1]
          levels.push(last.map((x) => { const y = x && last[x.to]; return y ? { to: y.to, one: x.one + y.one, two: x.two + y.two } : null }))
          const s = some(l), half = s < 0 ? null : last[s]
          yield { at: 'double', say: s < 0 ? `Nobody can make ${pairsOf(sizes[l])}.` : `Put two arrows together: ${h[s]} to ${h[half.to]} and ${h[half.to]} to ${h[levels[l][s].to]} make ${pairsOf(sizes[l])}.`, vars: {}, road: road(undefined, s < 0 ? {} : { now: [s], pair: [half.to], good: [levels[l][s].to] }), chain: draw(), jumps: table(s < 0 ? {} : { now: [[l, s]], pair: [[l - 1, s], [l - 1, half.to]] }, s < 0 ? [] : [[[l - 1, s], [l - 1, half.to]], [[l - 1, half.to], [l - 1, levels[l][s].to]]]) }
        }
        const answers = []
        for (const [i, [start, tank]] of trips.entries()) {
          let town = start, fuel = tank, one = 0, two = 0, head = `Trip ${i + 1} from ${h[start]} with ${tank}. `
          let at = ['start', 'try']
          for (let l = sizes.length - 1; l >= 0; l--) {
            const x = levels[l][town]
            if (!x || x.one + x.two > fuel) continue
            one += x.one; two += x.two; fuel -= x.one + x.two
            yield { at: [...at, 'jump'], say: `${head}${pairsOf(sizes[l])} to ${h[x.to]} cost ${x.one} and ${x.two}. That fits.`, vars: { fuel }, road: road(x.to, { now: [town], good: [x.to] }), chain: draw(), jumps: table({ good: [[l, town]] }, [[[l, town], [l, x.to]]]) }
            town = x.to
            head = ''
            at = ['try']
          }
          const goal = goals[town][1], cost = goal === undefined ? 0 : away(town, goal), lone = goal !== undefined && cost <= fuel
          if (lone) one += cost
          answers.push([one, two])
          yield { at: [...at, 'ask', ...(lone ? ['lone'] : []), 'write'], say: `${head}No ${head ? '' : 'further '}pair fits. ${goal === undefined ? 'The first driver has no goal either' : lone ? `The first driver goes on alone to ${h[goal]} for ${cost}` : `Alone the first driver would need ${cost}, too much`}. Used: ${one} and ${two}.`, vars: { fuel: lone ? fuel - cost : fuel }, road: road(lone ? goal : town, { now: [town], ...(goal === undefined ? {} : { [lone ? 'good' : 'bad']: [goal] }) }), chain: draw(), jumps: table() }
        }
        yield { at: 'end', say: result(answers), vars: {}, road: road(), chain: draw(), jumps: table() }
        return answers
      },
      code: {
        python: `
def fuel_used(heights, trips):
    n, far = len(heights), 10 ** 10
    h = heights + [-far, far]                          #@ begin
    row = [n] + sorted(range(n), key=heights.__getitem__) + [n + 1]   #@ begin
    before, after = [n] * (n + 2), [n + 1] * (n + 2)   #@ begin
    for a, b in zip(row, row[1:]):                     #@ begin
        after[a], before[b] = b, a                     #@ begin
    near, second = [n] * n, [n] * n                    #@ begin
    for town in range(n):
        low, high = before[town], after[town]          #@ pick
        for pick in (near, second):                    #@ pick
            if h[town] - h[low] <= h[high] - h[town]:  #@ pick
                pick[town], low = low, before[low]
            else:
                pick[town], high = high, after[high]
        after[before[town]] = after[town]              #@ leave
        before[after[town]] = before[town]             #@ leave

    # n stands for "nowhere", and getting there costs too much for any tank
    lone, to = [far] * (n + 1), [n] * (n + 1)          #@ pairs
    first, other = [far] * (n + 1), [0] * (n + 1)      #@ pairs
    for town in range(n):                              #@ pairs
        middle = second[town]                          #@ pairs
        if middle < n:                                 #@ pairs
            lone[town] = abs(h[middle] - h[town])
            if near[middle] < n:
                to[town], first[town] = near[middle], lone[town]
                other[town] = abs(h[near[middle]] - h[middle])
    levels = [(to, first, other)]                      #@ pairs
    while 2 ** len(levels) <= n / 2:
        to, first, other = levels[-1]                  #@ double
        levels.append(([to[t] for t in to],            #@ double
                       [x + first[t] for x, t in zip(first, to)],    #@ double
                       [x + other[t] for x, t in zip(other, to)]))   #@ double

    answers = []
    levels.reverse()
    for town, fuel in trips:                           #@ start
        one = two = 0                                  #@ start
        for to, first, other in levels:                #@ try
            cost = first[town] + other[town]           #@ try
            if cost <= fuel:                           #@ try
                one += first[town]                     #@ jump
                two += other[town]                     #@ jump
                fuel -= cost                           #@ jump
                town = to[town]                        #@ jump
        if lone[town] <= fuel:                         #@ ask
            one += lone[town]                          #@ lone
        answers.append([one, two])                     #@ write
    return answers                                     #@ end
`,
        js: `
function fuelUsed(heights, trips) {
  const n = heights.length, far = 1e10;
  const h = [...heights, -far, far];                   //@ begin
  const order = heights.map((_, town) => town).sort((a, b) => h[a] - h[b]);   //@ begin
  const row = [n, ...order, n + 1];                    //@ begin
  const before = Array(n + 2).fill(n), after = Array(n + 2).fill(n + 1);   //@ begin
  for (let i = 0; i <= n; i++) {                       //@ begin
    after[row[i]] = row[i + 1];                        //@ begin
    before[row[i + 1]] = row[i];                       //@ begin
  }
  const near = Array(n).fill(n), second = Array(n).fill(n);   //@ begin
  for (let town = 0; town < n; town++) {
    let low = before[town], high = after[town];        //@ pick
    for (const pick of [near, second]) {               //@ pick
      if (h[town] - h[low] <= h[high] - h[town]) {     //@ pick
        pick[town] = low;
        low = before[low];
      } else {
        pick[town] = high;
        high = after[high];
      }
    }
    after[before[town]] = after[town];                 //@ leave
    before[after[town]] = before[town];                //@ leave
  }
  // n stands for "nowhere", and getting there costs too much for any tank
  const lone = Array(n + 1).fill(far), levels = [];    //@ pairs
  let to = Array(n + 1).fill(n);                       //@ pairs
  let first = Array(n + 1).fill(far), other = Array(n + 1).fill(0);   //@ pairs
  for (let town = 0; town < n; town++) {               //@ pairs
    const middle = second[town];                       //@ pairs
    if (middle >= n) continue;                         //@ pairs
    lone[town] = Math.abs(h[middle] - h[town]);
    if (near[middle] >= n) continue;
    to[town] = near[middle];
    first[town] = lone[town];
    other[town] = Math.abs(h[to[town]] - h[middle]);
  }
  levels.push({ to, first, other });                   //@ pairs
  for (let pairs = 2; pairs <= n / 2; pairs *= 2) {
    const last = levels[0];                            //@ double
    to = last.to.map((t) => last.to[t]);               //@ double
    first = last.first.map((x, i) => x + last.first[last.to[i]]);   //@ double
    other = last.other.map((x, i) => x + last.other[last.to[i]]);   //@ double
    levels.unshift({ to, first, other });              //@ double
  }
  return trips.map(([start, tank]) => {                //@ end
    let town = start, fuel = tank, one = 0, two = 0;   //@ start
    for (const { to, first, other } of levels) {       //@ try
      const cost = first[town] + other[town];          //@ try
      if (cost > fuel) continue;                       //@ try
      one += first[town];                              //@ jump
      two += other[town];                              //@ jump
      fuel -= cost;                                    //@ jump
      town = to[town];                                 //@ jump
    }
    if (lone[town] <= fuel) {                          //@ ask
      one += lone[town];                               //@ lone
    }
    return [one, two];                                 //@ write
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] fuelUsed(int[] heights, int[][] trips) {
    int n = heights.length, size = 1;
    long far = 10_000_000_000L;
    long[] h = new long[n + 2];                        //@ begin
    Integer[] order = new Integer[n];                  //@ begin
    for (int i = 0; i < n; i++) { h[i] = heights[i]; order[i] = i; }   //@ begin
    h[n] = -far;                                       //@ begin
    h[n + 1] = far;                                    //@ begin
    Arrays.sort(order, (a, b) -> heights[a] - heights[b]);   //@ begin
    int[] before = new int[n + 2], after = new int[n + 2];   //@ begin
    int last = n;                                      //@ begin
    for (int town : order) { before[town] = last; after[last] = town; last = town; }   //@ begin
    after[last] = after[n + 1] = n + 1;                //@ begin
    before[n + 1] = last;                              //@ begin
    before[n] = n;                                     //@ begin
    int[] near = new int[n], second = new int[n];      //@ begin
    for (int town = 0; town < n; town++) {
      int low = before[town], high = after[town];      //@ pick
      for (int[] pick : new int[][] {near, second}) {  //@ pick
        if (h[town] - h[low] <= h[high] - h[town]) { pick[town] = low; low = before[low]; }   //@ pick
        else { pick[town] = high; high = after[high]; }
      }
      after[before[town]] = after[town];               //@ leave
      before[after[town]] = before[town];              //@ leave
    }
    while (1 << size <= n / 2) size++;                 //@ pairs
    // n stands for "nowhere", and getting there costs too much for any tank
    int[][] to = new int[size][n + 1];                 //@ pairs
    long[][] first = new long[size][n + 1], other = new long[size][n + 1];   //@ pairs
    long[] lone = new long[n + 1];                     //@ pairs
    Arrays.fill(to[0], n);                             //@ pairs
    Arrays.fill(first[0], far);                        //@ pairs
    Arrays.fill(lone, far);                            //@ pairs
    for (int town = 0; town < n; town++) {             //@ pairs
      int middle = second[town];                       //@ pairs
      if (middle >= n) continue;                       //@ pairs
      lone[town] = Math.abs(h[middle] - h[town]);
      if (near[middle] >= n) continue;
      to[0][town] = near[middle];
      first[0][town] = lone[town];
      other[0][town] = Math.abs(h[near[middle]] - h[middle]);
    }
    for (int j = 1; j < size; j++) {
      for (int town = 0; town <= n; town++) {          //@ double
        int half = to[j - 1][town];                    //@ double
        to[j][town] = to[j - 1][half];                 //@ double
        first[j][town] = first[j - 1][town] + first[j - 1][half];   //@ double
        other[j][town] = other[j - 1][town] + other[j - 1][half];   //@ double
      }
    }
    int[][] answers = new int[trips.length][];
    for (int i = 0; i < trips.length; i++) {           //@ start
      int town = trips[i][0];                          //@ start
      long fuel = trips[i][1], one = 0, two = 0;       //@ start
      for (int j = size - 1; j >= 0; j--) {            //@ try
        long cost = first[j][town] + other[j][town];   //@ try
        if (cost > fuel) continue;                     //@ try
        one += first[j][town];                         //@ jump
        two += other[j][town];                         //@ jump
        fuel -= cost;                                  //@ jump
        town = to[j][town];                            //@ jump
      }
      if (lone[town] <= fuel) {                        //@ ask
        one += lone[town];                             //@ lone
      }
      answers[i] = new int[] {(int) one, (int) two};   //@ write
    }
    return answers;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

vector<vector<int>> fuelUsed(vector<int>& heights, vector<vector<int>>& trips) {
  int n = heights.size(), size = 1;
  const long long far = 10000000000LL;
  vector<long long> h(heights.begin(), heights.end()); //@ begin
  h.push_back(-far);                                   //@ begin
  h.push_back(far);                                    //@ begin
  vector<int> order(n), before(n + 2, n), after(n + 2, n + 1);   //@ begin
  iota(order.begin(), order.end(), 0);                 //@ begin
  sort(order.begin(), order.end(), [&](int a, int b) { return h[a] < h[b]; });   //@ begin
  int last = n;                                        //@ begin
  for (int town : order) before[town] = last, after[last] = town, last = town;   //@ begin
  after[last] = n + 1;                                 //@ begin
  before[n + 1] = last;                                //@ begin
  vector<int> near(n, n), second(n, n);                //@ begin
  for (int town = 0; town < n; town++) {
    int low = before[town], high = after[town];        //@ pick
    for (auto pick : {&near, &second}) {               //@ pick
      bool down = h[town] - h[low] <= h[high] - h[town];   //@ pick
      (*pick)[town] = down ? low : high;               //@ pick
      if (down) low = before[low];
      else high = after[high];
    }
    after[before[town]] = after[town];                 //@ leave
    before[after[town]] = before[town];                //@ leave
  }
  while (1 << size <= n / 2) size++;                   //@ pairs
  // n stands for "nowhere", and getting there costs too much for any tank
  vector<vector<int>> to(size, vector<int>(n + 1, n)); //@ pairs
  vector<vector<long long>> first(size, vector<long long>(n + 1, far));   //@ pairs
  vector<vector<long long>> other(size, vector<long long>(n + 1, 0));     //@ pairs
  vector<long long> lone(n + 1, far);                  //@ pairs
  for (int town = 0; town < n; town++) {               //@ pairs
    int middle = second[town];                         //@ pairs
    if (middle >= n) continue;                         //@ pairs
    lone[town] = llabs(h[middle] - h[town]);
    if (near[middle] >= n) continue;
    to[0][town] = near[middle];
    first[0][town] = lone[town];
    other[0][town] = llabs(h[near[middle]] - h[middle]);
  }
  for (int j = 1; j < size; j++) {
    for (int town = 0; town <= n; town++) {            //@ double
      int half = to[j - 1][town];                      //@ double
      to[j][town] = to[j - 1][half];                   //@ double
      first[j][town] = first[j - 1][town] + first[j - 1][half];   //@ double
      other[j][town] = other[j - 1][town] + other[j - 1][half];   //@ double
    }
  }
  vector<vector<int>> answers;
  for (auto& trip : trips) {                           //@ start
    int town = trip[0];                                //@ start
    long long fuel = trip[1], one = 0, two = 0;        //@ start
    for (int j = size - 1; j >= 0; j--) {              //@ try
      long long cost = first[j][town] + other[j][town];   //@ try
      if (cost > fuel) continue;                       //@ try
      one += first[j][town];                           //@ jump
      two += other[j][town];                           //@ jump
      fuel -= cost;                                    //@ jump
      town = to[j][town];                              //@ jump
    }
    if (lone[town] <= fuel) {                          //@ ask
      one += lone[town];                               //@ lone
    }
    answers.push_back({(int)one, (int)two});           //@ write
  }
  return answers;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Lets the second driver begin', js: driving({ roles: '[near, second]' }) },
    { name: 'Takes the higher town when two are equally close', js: driving({ tie: '<' }) },
    { name: 'Compares only the two direct neighbours', js: driving({ direct: true }) },
    { name: 'Drives only in full pairs', js: driving({ alone: false }) },
    { name: 'Wants some fuel left after each drive', js: driving({ fits: '<' }) },
    { name: 'Takes the only town left as the second closest', js: driving({ only: 'if (second[town] >= n) second[town] = near[town];' }) },
  ],
  mistakes: [
    { title: 'Looking only at the direct neighbours', text: 'The two closest heights may both lie below the town, or both above it. After the first one is chosen, the next one behind it joins the comparison.', wrong: 'Compares only the two direct neighbours', shows: { heights: [30, 28, 25, 50], trips: [[0, 60]] } },
    { title: 'Doubling single drives', text: 'An arrow of two drives cannot be put together from two equal arrows of one drive, because the rules take turns. Begin the doubling with a pair: first driver, then second.' },
    { title: 'Forgetting the last single drive', text: 'When no pair fits any more, the first half of one may still fit. It belongs to the first driver, and it is at most one drive.', wrong: 'Drives only in full pairs', shows: { heights: [5, 6, 8], trips: [[0, 3]] } },
    { title: 'Leaving “no town” without a price', text: 'Give the arrow to nowhere a cost that no tank can pay. It stays too dear in every doubled arrow, and no search needs an extra question. The sums need 64 bits then.' },
    { title: 'Taking the higher of two equal ones', text: 'With equal distances the lower town is the closer one. So it is the goal of the second driver, and the higher one may be the goal of the first.', wrong: 'Takes the higher town when two are equally close', shows: { heights: [6, 8, 4], trips: [[0, 9]] } },
  ],
  questions: [
    { q: 'Why take the towns out instead of putting them in?', a: 'To put a town into a sorted chain you have to search its place first. To take one out you only need its own two arrows. So the chain is built once by sorting, and then it only gets shorter.' },
    { q: 'What if three drivers take turns?', a: 'Then pack three drives into one arrow. At the end up to two single drives may be left over, by the first and the second driver.' },
    { q: 'Which start gives the first driver the smallest share?', a: 'Ask one trip for each start and compare the pairs of numbers. To compare two shares a : b and c : d without rounding, multiply crosswise, in 64 bits.' },
    { q: 'Could I save the memory for 16 levels?', a: 'Yes, with the tree: it keeps one way at a time and finds the end of a trip by halving. For that it has to know all trips before it starts.' },
    { q: 'Why does a trip try the long arrows first?', a: 'Because each length is then needed at most once. If an arrow of 8 pairs fitted twice, the one of 16 would have been taken before. Beginning with the short ones, you would have to come back to them.' },
  ],
  related: ['closest-earlier-value-for-every-day', 'where-am-i-after-k-steps', 'common-ancestor-for-many-pairs', 'middle-value-while-numbers-leave'],
}
