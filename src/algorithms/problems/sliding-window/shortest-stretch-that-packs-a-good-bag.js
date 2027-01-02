const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const bring = (n) => `${n === 1 ? '1 find brings' : `${n} finds bring`}`
const some = (n) => `${n} ${n === 1 ? 'find' : 'finds'}`
const said = ([kilos, euros]) => `${kilos} kg for ${euros} €`
const FINDS = { type: 'grid', label: 'finds on the sea floor, from left to right' }
/** The best value for each room from 0 on, with one more find to choose from */
const put = (bag, [kilos, euros]) => bag.map((v, k) => (k >= kilos ? Math.max(v, bag[k - kilos] + euros) : v))
const bagOf = (finds, room) => finds.reduce(put, Array(room + 1).fill(0))
/** One column for each find. `tone` names the columns. */
const seen = (finds, tone = {}) => ({ rows: [finds.map((f) => f[0]), finds.map((f) => f[1])], left: ['kg', '€'], tone: Object.fromEntries(Object.entries(tone).map(([t, ids]) => [t, ids.flatMap((i) => [[0, i], [1, i]])])) })
/** Which finds of the stretch a best bag takes */
const packed = (finds, from, to, room) => {
  const bags = [Array(room + 1).fill(0)], out = []
  for (let i = from; i < to; i++) bags.push(put(bags.at(-1), finds[i]))
  for (let i = to - 1, k = room; i >= from; i--) if (bags[i - from + 1][k] !== bags[i - from][k]) { out.unshift(i); k -= finds[i][0] }
  return out
}


/** A right answer as a text. Some of the wrong ones are this text with one place changed. */
const STACKS = `
function put(bag, [kilos, euros]) {
  for (let k = bag.length - 1; k >= kilos; k--) if (bag[k - kilos] + euros > bag[k]) bag[k] = bag[k - kilos] + euros;
}
function bestBag(a, b) {
  let most = 0;
  for (let k = 0, rest = b.length - 1; rest >= 0; k++, rest--) if (a[k] + b[rest] > most) most = a[k] + b[rest];
  return most;
}
function shortestStretch(finds, room, goal) {
  const n = finds.length, front = [new Float64Array(room + 1)];
  let left = 0, middle = 0, best = n + 1, back = new Float64Array(room + 1);
  for (let right = 0; right < n; right++) {
    put(back, finds[right]);
    while (left <= right && bestBag(front[left], back) >= goal) {
      best = Math.min(best, right - left + 1);
      if (left === middle) {
        middle = right + 1;
        back = new Float64Array(room + 1);
        front[middle] = new Float64Array(room + 1);
        for (let j = right; j >= left; j--) { front[j] = front[j + 1].slice(); put(front[j], finds[j]); }
      }
      left++;
    }
  }
  return best <= n ? best : -1;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), STACKS)

export default {
  rank: 4037,
  title: 'Shortest stretch that packs a good bag',
  known: ['queue from two stacks', '0/1 knapsack problem'],
  also: ['shortest subarray with knapsack value at least v', 'sliding window knapsack with values', 'knapsack queue'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'dp-grids'],
  parts: { 'sliding-window': 'window-with-a-table', 'stacks-and-queues': 'simulate', 'dp-grids': 'knapsack' },
  tags: ['sliding window', 'stack', 'dynamic programming', 'two pointers'],
  topics: ['dp-knapsack', 'stacks', 'queues'],
  about: 'Divers rope off a stretch of a wreck and fill one bag from it. How short can the stretch be if the bag has to be worth enough?',

  task: [
    'The cargo of a wreck lies in a line on the sea floor. `finds` lists the things from left to right as pairs `[kilos, euros]`: what each weighs and what it will bring.',
    'The divers rope off **one** stretch of finds that lie side by side. They choose some things inside it and lift them in a single bag, which carries at most `room` kilos. Each thing is whole and there once. The others stay down.',
    'Return how many finds the shortest stretch holds from which a bag worth at least `goal` euros can be packed. If even the whole line is not enough, return -1.',
  ],
  call: {
    name: 'shortestStretch',
    takes: {
      finds: { type: 'int[][]', label: 'Finds [kilos, euros]', min: 1, max: 1000000000, least: 1, upTo: 10000, most: 7, width: 2 },
      room: { type: 'int', label: 'Kilos the bag carries', min: 1, max: 300, most: 7 },
      goal: { type: 'long', label: 'Euros it has to bring', min: 1, max: 1000000000000 },
    },
    gives: 'int',
    valid: ({ finds }) => (finds.some((f) => f[0] > 1000) ? 'A find weighs 1 to 1,000 kilos.' : undefined),
  },
  examples: [
    { in: { finds: [[2, 9], [5, 14], [2, 6], [4, 13], [3, 11], [2, 9], [3, 5]], room: 6, goal: 22 }, out: 3, why: 'The stretch with 13, 11 and 9 euros will do: 13 and 9 weigh 6 kilos and bring 22. The neighbours 13 and 11 would bring more, but they weigh 7 kilos.' },
    { in: { finds: [[3, 9], [2, 5]], room: 4, goal: 10 }, out: -1, why: 'Both together bring 14 euros and weigh 5 kilos, one too many. Each alone brings less than 10.' },
    { in: { finds: [[7, 50], [2, 6], [3, 9], [1, 4]], room: 5, goal: 15 }, out: 2, why: 'The first find is too heavy for the bag. 6 and 9 lie side by side, weigh 5 kilos and bring just 15.' },
  ],
  limits: [
    { is: '1 to 10,000 finds', so: 'There are 50 million stretches. Packing a bag for each of them, even step by step, takes 15 billion steps.' },
    { is: 'The bag carries 1 to 300 kilos', so: 'So a table with the best value for each number of kilos is short.' },
    { is: 'A find weighs 1 to 1,000 kilos', so: 'Some are too heavy for any bag. They still count for the length of the stretch.', met: ({ finds }) => finds.some((f) => f[0] === 1000) },
    { is: 'Each find brings 1 to 1,000,000,000 euros', so: 'Three of them can already be too much for 32 bits.' },
    { is: 'The goal is 1 to 1,000,000,000,000 euros', so: 'The best bag of all holds 300 finds of 1 kilo and brings 300 billion.' },
  ],
  hints: [
    'The more finds lie inside the ropes, the better the best bag, never worse. So if a stretch is enough, every longer one around it is too. What does that say about the left end while the right end moves on?',
    'With a table of best values for each number of kilos a new find is put in quickly. But nobody can take one out again. In which case is the find that has to leave also the one that was put in last?',
    'Cut the stretch in two parts. Build the tables of the left part from the cut to the left, one for each find, and keep them all. Then the left end leaves by throwing away one table. How do you get the best bag out of both parts?',
  ],
  asks: {
    views: { finds: FINDS },
    *steps({ finds, room, goal }) {
      const draw = (say, tone = {}) => ({ say, finds: seen(finds, tone) })
      yield draw(`Seven finds. The bag carries ${room} kilos and has to bring at least ${goal} euros.`)
      yield draw('13 and 11 euros would make 24. But these two weigh 7 kilos, one too many for the bag.', { bad: [3, 4] })
      yield draw('11 and 9 euros lie side by side and weigh only 5 kilos. They bring 20, which is not enough.', { bad: [4, 5] })
      yield draw('13 and 9 euros weigh 4 + 2 = 6 kilos and bring 22. That is enough.', { good: [3, 5] })
      yield draw('The ropes have to go round everything in between. The find for 11 euros stays down, but it counts: 3 finds.', { good: [3, 5], gone: [4] })
    },
  },
  hidden: [
    { name: 'One find will do', in: { finds: [[1, 1]], room: 1, goal: 1 }, breaks: 'Looking only for bags with two things in them. The single find fills the bag and reaches the goal.' },
    { name: 'One find, too heavy', in: { finds: [[3, 9]], room: 2, goal: 9 }, breaks: 'Forgetting the weight. The find is worth enough, but the bag cannot lift it.' },
    { name: 'The best one per kilo stays down', in: { finds: [[4, 12], [3, 10], [4, 12]], room: 8, goal: 24 }, breaks: 'Packing the most euros per kilo first. With the 10 in the bag there is no room for both finds of 12.', catches: ['Packs the most euros per kilo first'] },
    { name: 'A kilo that stays free', in: { finds: [[2, 8], [3, 10], [4, 13]], room: 6, goal: 21 }, breaks: 'Going by the price per kilo once more. 8 and 10 come first, leave one kilo free and bring only 18.', catches: ['Packs the most euros per kilo first'] },
    { name: 'Light and heavy parts', in: { finds: [[1, 5], [4, 7], [3, 9], [3, 8]], room: 4, goal: 14 }, breaks: 'Giving the whole room to both parts. Once 9 is on the left and 8 on the right, that looks like 17, but they weigh 6 kilos.', catches: ['Gives the whole room to both parts'] },
    { name: 'The newest one is still needed', in: { finds: [[2, 3], [2, 6], [3, 4], [1, 5]], room: 3, goal: 11 }, breaks: 'Losing the find that came in last when the right part is turned over. 6 and 5 make 11, three finds apart.', catches: ['Loses the newest find when it turns'] },
    { name: 'Two ways to the same value', in: { finds: [[2, 7], [1, 3], [1, 4], [3, 6]], room: 4, goal: 10 }, breaks: 'Striking the first find out of the table. The 7 can be made from the next two as well.', catches: ['Takes the oldest find out of the table'] },
    { name: 'A poorer one that begins later', in: { finds: [[2, 5], [1, 3], [3, 9]], room: 6, goal: 9 }, breaks: 'Keeping only the best value with its beginning. All three bring 17, but the last one alone is enough.', catches: ['Keeps one beginning for each best value'] },
    { name: 'Room for the same one again', in: { finds: [[2, 5], [3, 4]], room: 4, goal: 10 }, breaks: 'Filling the table from the light bags up. Then the find for 5 euros is packed twice.', catches: ['Packs the same find again'] },
    { name: 'Three very dear things', in: { finds: [[1, 1000000000], [1000, 5], [1, 1000000000], [1, 1000000000]], room: 3, goal: 3000000000 }, breaks: 'Counting euros in 32 bits. Three billion do not fit, and the find of 1,000 kilos only counts for the length.', catches: ['Counts the euros in 32 bits'] },
    { name: 'Largest size, by chance', size: 10000, make: 'random', breaks: 'Packing anew from every left end. Here it takes thousands of finds until a bag is good enough.', catches: ['each-left-end', 'Counts the euros in 32 bits'] },
    { name: 'Largest size, never enough', size: 10000, make: (r, n) => ({ finds: r.list(n, () => [r.int(1, 4), r.int(900000000, 1000000000)]), room: 300, goal: 1000000000000 }), want: () => -1, breaks: 'Hoping that a run ends early. No bag brings a thousand billion, so each run goes on to the end of the line.', catches: ['each-left-end'] },
    { name: 'Largest size, both ends are needed', size: 10000, make: (r, n) => ({ finds: r.list(n, (i) => (i === 0 || i === n >> 1 || i === n - 1 ? [100, 1000000000] : [r.int(1, 9), r.int(1, 1000000)])), room: 300, goal: 3000000000 }), want: ({ finds }) => finds.length, breaks: 'Beginning to forget too early. Only three finds together are enough, and they lie at both ends and in the middle.', catches: ['each-left-end', 'Counts the euros in 32 bits'] },
    { name: 'Largest size, partners far apart', size: 10000, make: (r, n) => { const far = Math.max(1, Math.floor(n / 6)); return { finds: r.list(n, (i) => (i % far === 0 ? [(i / far) % 2 ? 250 : 100, 900000000] : [r.int(1, 9), r.int(1, 10000)])), room: 300, goal: 1800000000 } }, want: ({ finds }) => 2 * Math.max(1, Math.floor(finds.length / 6)) + 1, breaks: 'Not looking at the weight of both parts. Neighbours among the dear finds weigh 350 kilos together, only every second one fits.', catches: ['each-left-end', 'Gives the whole room to both parts'] },
  ],
  random(r, n = r.int(1, 7)) {
    if (n > 7) return { finds: r.list(n, () => [r.int(1, 100), r.int(1, 1000000000)]), room: 300, goal: 9000000 * n }
    const room = r.int(2, 7)
    return { finds: r.list(n, () => [r.int(1, room), r.int(1, 12)]), room, goal: r.int(3, 26) }
  },
  worst: (n) => ({ finds: range(0, n).map((i) => [1 + ((i * 7) % 5), 500000 + ((i * 7919) % 1000)]), room: 300, goal: 1000000000000 }),

  approaches: [
    {
      id: 'each-left-end',
      name: 'Pack a new bag from every left end',
      time: 'O(n² · c)', space: 'O(c)', growth: false,
      cost: 'For n finds and a bag of c kilos. From each left end up to n finds are put into a table with c + 1 entries. If the goal is never reached, 10,000 finds and 300 kilos make 15 billion steps.',
      idea: [
        'Hold the left end and let the right end run. Keep a table that knows the best value for every number of kilos from 0 to `room`. At first all entries are 0.',
        'With each find there are two choices for a bag of `k` kilos: leave it, or take it and fill the other `k − kilos` as well as it was possible before. Go through the table from the heaviest bag down, so that the smaller bags do not hold this find yet.',
        'As soon as the last entry reaches the goal, note the length and begin again one find further right, with an empty table. A stretch that gets as long as the best one is not worth going on.',
      ],
      right: 'After each find the table is right for all finds from the left end to here: the best bag either leaves the newest find out or takes it, and both are compared. Values never fall while the stretch grows, so the first right end that reaches the goal is the nearest one. All left ends get their turn.',
      use: 'When a few finds are enough for the goal. Then every run is short, and there is nothing to keep but one table.',
      views: { finds: FINDS, bag: { type: 'grid', label: 'best euros for each number of kilos' } },
      *steps({ finds, room, goal }) {
        const n = finds.length, top = range(0, room + 1)
        let best = n + 1
        const vars = () => ({ goal, best: best > n ? '–' : best })
        yield { at: 'begin', say: `No stretch is known yet. The bag for ${room} kilos has to reach ${goal} euros.`, vars: vars(), finds: seen(finds), bag: { rows: [top.map(() => 0)], top } }
        for (let left = 0; left < n; left++) {
          let right = left, bag = top.map(() => 0), hit = false
          const most = Math.min(n, left + best - 1)
          while (right < most && !hit) { bag = put(bag, finds[right++]); hit = bag[room] >= goal }
          if (hit) best = right - left
          const which = right > left ? `From ${said(finds[left])} on, ` : ''
          yield { at: ['table', ...(right > left ? ['put'] : []), ...(hit ? ['hit'] : [])], say: hit ? `${which}${bring(best)} ${bag[room]} euros. That is the shortest stretch so far.` : right === left ? 'No shorter stretch than one find exists, so nothing is tried here.' : `${which}${bring(right - left)} ${bag[room]} euros at most. ${right < n ? 'One more would be no better than the best stretch.' : 'The line ends here.'}`, vars: vars(), finds: seen(finds, { [hit ? 'good' : 'now']: range(left, right), gone: range(0, left) }), bag: { rows: [bag], top, tone: { [hit ? 'good' : 'bad']: [[0, room]] } } }
        }
        yield { at: 'end', say: best > n ? 'No left end reached the goal, so the answer is -1.' : `Every left end had its turn. The shortest stretch holds ${some(best)}.`, vars: vars(), finds: seen(finds), bag: { rows: [top.map(() => 0)], top } }
        return best > n ? -1 : best
      },
      code: {
        python: `
def shortest_stretch(finds, room, goal):
    n = len(finds)
    best = n + 1                                 #@ begin
    for left in range(n):
        bag = [0] * (room + 1)                   #@ table
        for right in range(left, min(n, left + best - 1)):
            kilos, euros = finds[right]          #@ put
            for k in range(room, kilos - 1, -1):   #@ put
                if bag[k - kilos] + euros > bag[k]:
                    bag[k] = bag[k - kilos] + euros
            if bag[room] >= goal:
                best = right - left + 1          #@ hit
                break                            #@ hit
    return best if best <= n else -1             #@ end
`,
        js: `
function shortestStretch(finds, room, goal) {
  const n = finds.length;
  let best = n + 1;                              //@ begin
  for (let left = 0; left < n; left++) {
    const bag = new Float64Array(room + 1);      //@ table
    for (let right = left; right < n && right - left + 1 < best; right++) {
      const [kilos, euros] = finds[right];       //@ put
      for (let k = room; k >= kilos; k--) {      //@ put
        if (bag[k - kilos] + euros > bag[k]) bag[k] = bag[k - kilos] + euros;
      }
      if (bag[room] >= goal) {
        best = right - left + 1;                 //@ hit
        break;                                   //@ hit
      }
    }
  }
  return best <= n ? best : -1;                  //@ end
}
`,
        java: `
class Solution {
  static int shortestStretch(int[][] finds, int room, long goal) {
    int n = finds.length, best = n + 1;          //@ begin
    for (int left = 0; left < n; left++) {
      long[] bag = new long[room + 1];           //@ table
      for (int right = left; right < n && right - left + 1 < best; right++) {
        int kilos = finds[right][0], euros = finds[right][1];   //@ put
        for (int k = room; k >= kilos; k--) {    //@ put
          if (bag[k - kilos] + euros > bag[k]) bag[k] = bag[k - kilos] + euros;
        }
        if (bag[room] >= goal) {
          best = right - left + 1;               //@ hit
          break;                                 //@ hit
        }
      }
    }
    return best <= n ? best : -1;                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int shortestStretch(const vector<vector<int>>& finds, int room, long long goal) {
  int n = finds.size(), best = n + 1;            //@ begin
  for (int left = 0; left < n; left++) {
    vector<long long> bag(room + 1, 0);          //@ table
    for (int right = left; right < n && right - left + 1 < best; right++) {
      int kilos = finds[right][0], euros = finds[right][1];   //@ put
      for (int k = room; k >= kilos; k--) {      //@ put
        if (bag[k - kilos] + euros > bag[k]) bag[k] = bag[k - kilos] + euros;
      }
      if (bag[room] >= goal) {
        best = right - left + 1;                 //@ hit
        break;                                   //@ hit
      }
    }
  }
  return best <= n ? best : -1;                  //@ end
}
`,
      },
    },
    {
      id: 'two-stacks-of-tables',
      name: 'Two parts that only ever take finds in',
      time: 'O(n · c)', space: 'O(n · c)', growth: false,
      cost: 'For n finds and a bag of c kilos. Each find goes into a table twice, and the tops are joined at most twice for each find. For 10,000 finds and 300 kilos that is about 12 million steps.',
      idea: [
        'Both ends only ever move to the right: let the right end take in a find, and as long as the goal is reached, let the left end leave one behind. For that the table would have to forget a find, and it cannot.',
        'So cut the stretch into a left and a right part. The right part has one table that new finds go into. The left part was built from the cut to the left, and every table on the way was kept, like plates on a stack. If the find at the left end leaves, take the top plate away: the one below never knew it.',
        'When the left part is used up, turn the right part over: build its plates from the newest find to the oldest, and begin the right part anew.',
        'To ask for the best bag, **share the room**. If the left part gets `k` kilos, the right part gets the other `room − k`. Add the two entries for each `k` and take the largest sum.',
      ],
      right: [
        'In the best bag, the things out of the left part weigh some `k` kilos and the others at most `room − k`. Both tables know the best value for just these shares, and every `k` is tried. So the largest sum is the best bag of the whole stretch.',
        'No stretch is missed: think of the shortest one that is enough, and of the moment when the right end comes to its last find. The left end cannot be past its first find, because it leaves one only when a stretch beginning there was enough, and that one would have been shorter. So now it moves up to this find, and the length is noted.',
      ],
      use: 'Whenever a window has to forget its oldest member and your summary can only take in: best bags, largest common divisors, products of matrices. It needs a way to join two summaries.',
      views: { finds: FINDS, plates: { type: 'grid', label: 'tables of the left part, the top one counts' }, both: { type: 'grid', label: 'share the room: kilos for the left part' } },
      *steps({ finds, room, goal }) {
        const n = finds.length, top = range(0, room + 1), none = top.map(() => 0), front = []
        let left = 0, middle = 0, best = n + 1, back = none
        front[0] = none
        const sums = () => top.map((k) => front[left][k] + back[room - k])
        const draw = (tone = {}, right = n - 1) => {
          const all = sums(), most = Math.max(...all), k = all.indexOf(most), plates = range(left, middle)
          return {
            vars: { left, middle, best: best > n ? '–' : best },
            finds: seen(finds, { gone: range(0, left), kept: plates, pair: range(Math.max(left, middle), right + 1), ...tone }),
            plates: { rows: plates.length ? plates.map((j) => front[j]) : [none], left: plates.length ? plates.map((j) => some(middle - j)) : ['empty'], top, tone: { [plates.length ? 'kept' : 'gone']: top.map((c) => [0, c]) } },
            both: { rows: [front[left], [...back].reverse(), all], left: ['left part', 'right part', 'together'], top, tone: { [most >= goal ? 'good' : 'bad']: [[2, k]], kept: [[0, k]], pair: [[1, k]] } },
          }
        }
        yield { at: 'begin', say: `Both parts are empty. The bag has to reach ${goal} euros.`, ...draw({}, -1) }
        for (let right = 0; right < n; right++) {
          back = put(back, finds[right])
          const now = () => Math.max(...sums()), share = () => { const k = sums().indexOf(now()); return front[left][k] && back[room - k] ? `${front[left][k]} + ${back[room - k]} = ${now()}` : `${now()}` }
          yield { at: ['put', 'ask'], say: `${said(finds[right])} ${finds[right][0] > room ? 'is too heavy, but goes' : 'goes'} into the right part. The best bag brings ${share()} euros, ${now() >= goal ? 'enough' : 'not enough'}.`, ...draw({ now: [right] }, right) }
          while (now() >= goal) {
            const size = right - left + 1, better = size < best, empty = left === middle
            if (better) best = size
            if (empty) {
              middle = right + 1
              back = none
              front[middle] = none
              for (let j = right; j >= left; j--) front[j] = put(front[j + 1], finds[j])
              yield { at: [...(better ? ['best'] : []), 'turn'], say: `${better ? `${some(size)} will do. ` : ''}The left part is empty, so turn the right one over: ${size} plates, built from the newest find to the oldest.`, ...draw({}, right) }
            }
            const gone = finds[left++]
            yield { at: [...(better && !empty ? ['best'] : []), 'drop', 'ask'], say: `${better && !empty ? `${some(size)} will do. ` : ''}Leave ${said(gone)} behind: take the top plate away. ${left > right ? 'Nothing is left.' : `Now ${share()}, ${now() >= goal ? 'still enough' : 'not enough'}.`}`, ...draw({}, right) }
          }
        }
        yield { at: 'end', say: best > n ? 'The right end has come to the end, and the goal was never reached: -1.' : `The right end has come to the end. The shortest stretch holds ${some(best)}.`, ...draw() }
        return best > n ? -1 : best
      },
      code: {
        python: `
from operator import add

def put(bag, find):
    kilos, euros = find
    if kilos >= len(bag):
        return bag
    taken = [value + euros for value in bag[:len(bag) - kilos]]
    left_out = bag[kilos:]
    return bag[:kilos] + [a if a > b else b for a, b in zip(taken, left_out)]

def shortest_stretch(finds, room, goal):
    n, empty = len(finds), [0] * (room + 1)
    left, middle, best = 0, 0, n + 1             #@ begin
    front, back = [empty] * (n + 1), empty       #@ begin
    for right in range(n):
        back = put(back, finds[right])           #@ put
        while max(map(add, front[left], reversed(back))) >= goal:   #@ ask
            if right - left + 1 < best:
                best = right - left + 1          #@ best
            if left == middle:
                middle, back = right + 1, empty  #@ turn
                for j in range(right, left - 1, -1):   #@ turn
                    front[j] = put(front[j + 1], finds[j])   #@ turn
            left += 1                            #@ drop
    return best if best <= n else -1             #@ end
`,
        js: `
function put(bag, [kilos, euros]) {
  for (let k = bag.length - 1; k >= kilos; k--) {
    if (bag[k - kilos] + euros > bag[k]) bag[k] = bag[k - kilos] + euros;
  }
}

function bestBag(a, b) {
  let most = 0;
  for (let k = 0, rest = b.length - 1; rest >= 0; k++, rest--) {
    if (a[k] + b[rest] > most) most = a[k] + b[rest];
  }
  return most;
}

function shortestStretch(finds, room, goal) {
  const n = finds.length, front = new Array(n + 1);   //@ begin
  let left = 0, middle = 0, best = n + 1;        //@ begin
  let back = new Float64Array(room + 1);         //@ begin
  front[0] = new Float64Array(room + 1);         //@ begin
  for (let right = 0; right < n; right++) {
    put(back, finds[right]);                     //@ put
    while (bestBag(front[left], back) >= goal) {   //@ ask
      if (right - left + 1 < best) {
        best = right - left + 1;                 //@ best
      }
      if (left === middle) {
        middle = right + 1;                      //@ turn
        back = new Float64Array(room + 1);       //@ turn
        front[middle] = new Float64Array(room + 1);   //@ turn
        for (let j = right; j >= left; j--) {    //@ turn
          front[j] = front[j + 1].slice();       //@ turn
          put(front[j], finds[j]);               //@ turn
        }
      }
      left++;                                    //@ drop
    }
  }
  return best <= n ? best : -1;                  //@ end
}
`,
        java: `
class Solution {
  private static void put(long[] bag, int[] find) {
    int kilos = find[0], euros = find[1];
    for (int k = bag.length - 1; k >= kilos; k--) {
      if (bag[k - kilos] + euros > bag[k]) bag[k] = bag[k - kilos] + euros;
    }
  }

  private static long bestBag(long[] a, long[] b) {
    long most = 0;
    for (int k = 0, rest = b.length - 1; rest >= 0; k++, rest--) {
      most = Math.max(most, a[k] + b[rest]);
    }
    return most;
  }

  static int shortestStretch(int[][] finds, int room, long goal) {
    int n = finds.length, left = 0, middle = 0, best = n + 1;   //@ begin
    long[][] front = new long[n + 1][];          //@ begin
    long[] back = new long[room + 1];            //@ begin
    front[0] = new long[room + 1];               //@ begin
    for (int right = 0; right < n; right++) {
      put(back, finds[right]);                   //@ put
      while (bestBag(front[left], back) >= goal) {   //@ ask
        if (right - left + 1 < best) {
          best = right - left + 1;               //@ best
        }
        if (left == middle) {
          middle = right + 1;                    //@ turn
          back = new long[room + 1];             //@ turn
          front[middle] = new long[room + 1];    //@ turn
          for (int j = right; j >= left; j--) {  //@ turn
            front[j] = front[j + 1].clone();     //@ turn
            put(front[j], finds[j]);             //@ turn
          }
        }
        left++;                                  //@ drop
      }
    }
    return best <= n ? best : -1;                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

typedef vector<long long> Bag;

void put(Bag& bag, const vector<int>& find) {
  int kilos = find[0], euros = find[1];
  for (int k = (int)bag.size() - 1; k >= kilos; k--) {
    bag[k] = max(bag[k], bag[k - kilos] + euros);
  }
}

long long bestBag(const Bag& a, const Bag& b) {
  long long most = 0;
  for (int k = 0, rest = (int)b.size() - 1; rest >= 0; k++, rest--) {
    most = max(most, a[k] + b[rest]);
  }
  return most;
}

int shortestStretch(const vector<vector<int>>& finds, int room, long long goal) {
  int n = finds.size(), left = 0, middle = 0, best = n + 1;   //@ begin
  vector<Bag> front(n + 1);                      //@ begin
  Bag empty(room + 1, 0), back = empty;          //@ begin
  front[0] = empty;                              //@ begin
  for (int right = 0; right < n; right++) {
    put(back, finds[right]);                     //@ put
    while (bestBag(front[left], back) >= goal) {   //@ ask
      if (right - left + 1 < best) {
        best = right - left + 1;                 //@ best
      }
      if (left == middle) {
        middle = right + 1;                      //@ turn
        back = front[middle] = empty;            //@ turn
        for (int j = right; j >= left; j--) {    //@ turn
          front[j] = front[j + 1];               //@ turn
          put(front[j], finds[j]);               //@ turn
        }
      }
      left++;                                    //@ drop
    }
  }
  return best <= n ? best : -1;                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Packs the most euros per kilo first',
      js: `
function shortestStretch(finds, room, goal) {
  const n = finds.length;
  let best = n + 1, work = 0;
  for (let left = 0; left < n; left++) {
    for (let right = left; right < n && right - left + 1 < best; right++) {
      if ((work += right - left) > 2e7) throw new Error('takes too long');
      let free = room, sum = 0;
      for (const [kilos, euros] of finds.slice(left, right + 1).sort((a, b) => b[1] * a[0] - a[1] * b[0])) {
        if (kilos <= free) { free -= kilos; sum += euros; }
      }
      if (sum >= goal) best = right - left + 1;
    }
  }
  return best <= n ? best : -1;
}
`,
    },
    { name: 'Gives the whole room to both parts', js: but(['bestBag(front[left], back) >= goal', 'front[left][room] + back[room] >= goal']) },
    { name: 'Loses the newest find when it turns', js: but(['front[middle] = new Float64Array(room + 1);', 'front[middle] = new Float64Array(room + 1); front[right] = front[middle];'], ['let j = right;', 'let j = right - 1;']) },
    {
      name: 'Takes the oldest find out of the table',
      js: `
function shortestStretch(finds, room, goal) {
  const n = finds.length, bag = new Float64Array(room + 1);
  let left = 0, best = n + 1;
  for (let right = 0; right < n; right++) {
    const [kilos, euros] = finds[right];
    for (let k = room; k >= kilos; k--) bag[k] = Math.max(bag[k], bag[k - kilos] + euros);
    while (left <= right && bag[room] >= goal) {
      best = Math.min(best, right - left + 1);
      const [less, lost] = finds[left++];
      for (let k = less; k <= room; k++) if (bag[k] === bag[k - less] + lost) bag[k] = bag[k - less];
    }
  }
  return best <= n ? best : -1;
}
`,
    },
    {
      name: 'Keeps one beginning for each best value',
      js: `
function shortestStretch(finds, room, goal) {
  const n = finds.length, bag = new Float64Array(room + 1), first = new Int32Array(room + 1).fill(-1);
  let best = n + 1;
  for (let i = 0; i < n; i++) {
    const [kilos, euros] = finds[i];
    for (let k = room; k >= kilos; k--) {
      const value = bag[k - kilos] + euros, start = first[k - kilos] < 0 ? i : first[k - kilos];
      if (value > bag[k] || (value === bag[k] && start > first[k])) { bag[k] = value; first[k] = start; }
    }
    if (bag[room] >= goal) best = Math.min(best, i - first[room] + 1);
  }
  return best <= n ? best : -1;
}
`,
    },
    { name: 'Packs the same find again', js: but(['for (let k = bag.length - 1; k >= kilos; k--)', 'for (let k = kilos; k < bag.length; k++)']) },
    { name: 'Counts the euros in 32 bits', js: but(['new Float64Array', 'new Int32Array'], ['a[k] + b[rest]', '((a[k] + b[rest]) | 0)']) },
  ],
  mistakes: [
    { title: 'Taking a find out again', text: 'An entry of the table is the best of many bags, and it does not say which one. If the oldest find was in it, the second best bag would be needed, and that was never written down. So no subtraction brings the old table back.', wrong: 'Takes the oldest find out of the table', shows: { finds: [[2, 6], [1, 9], [2, 3]], room: 5, goal: 16 } },
    { title: 'Giving all the room twice', text: 'The last entries of the two top tables are the best bags of the two parts, each with the whole room. Together they may weigh nearly twice as much as the bag carries. Add entries whose kilos make `room` together.', wrong: 'Gives the whole room to both parts', shows: { finds: [[1, 3], [5, 5], [3, 8], [2, 7]], room: 4, goal: 11 } },
    { title: 'Remembering one beginning for each weight', text: 'If only sums are asked for, it is enough to keep for each sum the stretch that begins last. Here a rich bag that begins early and a poorer one that begins late can both be the right one later, and no table entry can hold them all.', wrong: 'Keeps one beginning for each best value', shows: { finds: [[2, 8], [2, 5], [1, 4]], room: 3, goal: 9 } },
    { title: 'Trusting the price per kilo', text: 'Whoever takes the finds with the most euros per kilo first may leave a few kilos empty at the end. Two others that fill the bag to the last kilo can bring more.', wrong: 'Packs the most euros per kilo first', shows: { finds: [[3, 9], [2, 8], [3, 9]], room: 6, goal: 18 } },
    { title: 'Joining the two parts at every weight', text: 'A new table for the whole stretch, made from the two top ones, would need `room` · `room` steps, 90,000 for each move. But only the entry for the full bag is asked for, and for this one sum per kilo is enough.' },
  ],
  questions: [
    { q: 'Why does each find cost only two entries into a table?', a: 'It is put into the right part once, when the right end takes it in. Later it is turned over to the left part, once. After that it only leaves, which costs nothing, and it never goes back to the right.' },
    { q: 'What if there is no goal, and I want the best bag of every stretch of k finds?', a: 'The same two parts do it. Take the next find in, let the oldest one leave, and ask once per step. Only the rule for moving the left end is different.' },
    { q: 'Could a search for the length be quicker?', a: 'You can halve: is there a stretch of 50 finds that is enough? For one length the line is cut into blocks of this length, and every stretch is the end of one block and the beginning of the next. That takes about 14 such rounds here, and the two stacks take one.' },
    { q: 'Do I have to keep all the tables of the left part?', a: 'All those that can still get to the top, yes. In the worst case these are 10,000 tables with 301 entries, 24 megabytes of 64-bit numbers. If that is too much, keep only every hundredth table and build the ones in between when they are needed.' },
    { q: 'Why may the left end never go back?', a: 'If the stretch from a find to the right end was enough, its length is noted already. With a later right end, a stretch that begins at the same find would only be longer. So nothing is lost by leaving this find behind.' },
  ],
  related: ['shortest-stretch-whose-weights-make-the-sum', 'bag-when-one-thing-is-missing', 'pack-a-bag-with-single-items', 'queue-from-two-stacks', 'shortest-stretch-without-a-common-factor'],
}
