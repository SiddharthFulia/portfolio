const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const weightsOf = (n) => `${n} ${n === 1 ? 'weight' : 'weights'}`
const placesOf = (n) => `${n} ${n === 1 ? 'place' : 'places'}`
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const some = (list) => listed(list.length > 7 ? [...list.slice(0, 6), 'more'] : list)
// Which sums from 0 to s can be made from these weights
function sumsOf(list, s) {
  const can = Array(s + 1).fill(false)
  can[0] = true
  for (const w of list) for (let t = s; t >= w; t--) if (can[t - w]) can[t] = true
  return can
}
const lit = (can) => can.map((c) => (c ? '●' : null))
const onesOf = (can) => range(0, can.length).filter((t) => can[t])

export default {
  rank: 4032,
  title: 'Shortest stretch whose weights make the sum',
  also: ['shortest subarray containing a subset with sum s', 'sliding window knapsack', 'smallest window with a subset sum'],
  level: 'hard',
  sections: ['stacks-and-queues', 'dp-grids'],
  parts: { 'sliding-window': 'window-with-a-table', 'stacks-and-queues': 'simulate', 'dp-grids': 'subset-sum' },
  tags: ['sliding window', 'dynamic programming', 'stack', 'bit tricks'],
  topics: ['dp-knapsack', 'stacks', 'arrays'],
  about: 'Find the shortest stretch of a list in which some of the numbers add up to exactly s. Others may be left out.',

  task: [
    'On a long shelf stand the weights of an old pair of scales, and `weights` says how heavy they are, from left to right. A clerk wants to weigh exactly `s` with them.',
    'He pushes a board under some weights that stand side by side and carries it to the scales. There he may use **some** of them, each once. The others stay on the board.',
    'Return how many weights the board has to hold at least, so that `s` can be made from them. If even all weights together don’t do, return -1.',
  ],
  call: {
    name: 'shortestBoard',
    takes: {
      weights: { type: 'int[]', label: 'Weights on the shelf', min: 1, max: 1000, least: 1, upTo: 5000, most: 8 },
      s: { type: 'int', label: 'To be weighed: s', min: 1, max: 1000, most: 9 },
    },
    gives: 'int',
  },
  examples: [
    { in: { weights: [2, 8, 4, 4, 3, 5, 5], s: 9 }, out: 3, why: 'The stretch 4, 3, 5 is enough: 4 + 5 makes 9, and the 3 stays on the board. There is no 9, and no two neighbours make 9 together.' },
    { in: { weights: [3, 5], s: 6 }, out: -1, why: 'Two of the 3 would do, but there is only one. The sums that can be made are 3, 5 and 8.' },
    { in: { weights: [4, 1, 1, 5, 4], s: 9 }, out: 2, why: 'The first 4 and the 5 make 9 too, but they stand four places wide. The 5 and the last 4 are neighbours.' },
  ],
  limits: [
    { is: '1 to 5,000 weights', so: 'There are 12.5 million stretches. Working through a table of sums for each of them is too slow.' },
    { is: 'Weights from 1 to 1,000, s from 1 to 1,000', so: 'A table over all sums up to s has at most 1,001 entries. A weight above s is of no use, but it takes up a place.' },
  ],
  hints: [
    'For one stretch this is a well-known question: go through the weights and keep a table of all sums that can be made. What is hard about letting the window move on?',
    'A table can’t forget a weight, because nobody knows which sums need it. Is there a way to split the window, so that on the left only the newest table has to be thrown away?',
    'Or ask the table for more than yes or no. If a sum can be made in several ways up to here, which of them is the best for a short stretch?',
  ],
  asks: {
    views: { weights: { type: 'row', label: 'weights on the shelf' } },
    *steps({ weights }) {
      const draw = (say, tone = {}, board) => ({ say, weights: { cells: weights, tone, span: board ? { board } : {} } })
      yield draw('Seven weights on the shelf. The clerk needs exactly 9.')
      yield draw('2 + 4 + 3 makes 9. But the board under them holds five weights, two of them for nothing.', { good: [0, 2, 4], gone: [1, 3] }, [0, 4])
      yield draw('8 and 4 stand side by side, but 12 is too much. The scales have to balance exactly.', { bad: [1, 2] }, [1, 2])
      yield draw('4 + 5 makes 9 as well, and here a board for three is enough.', { good: [3, 5], gone: [4] }, [3, 5])
      yield draw('It doesn’t count that only two weights are used. The board has to hold the 3 as well, so return 3.', { good: [3, 4, 5] }, [3, 5])
    },
  },
  hidden: [
    { name: 'One weight is enough', in: { weights: [1], s: 1 }, breaks: 'Looking for at least two weights. The 1 alone does it, on a board for one.' },
    { name: 'The same weight twice', in: { weights: [2, 7], s: 4 }, breaks: 'Filling the table upwards. Then the 2 is used for the 2 it has just made itself.', catches: ['Uses a weight twice'] },
    { name: 'Too heavy ones in between', in: { weights: [4, 1000, 4], s: 8 }, breaks: 'Adding up everything on the board. The 1,000 is carried along, but it stays off the scales.', catches: ['Puts the whole board on the scales', 'Counts the weights, not the places'] },
    { name: 'More than enough is not right', in: { weights: [6, 6, 8], s: 9 }, breaks: 'Stopping as soon as the sum is large enough. 12 is more than 9, and 9 can’t be made.', catches: ['Is content with s or more'] },
    { name: 'The same sum again, further right', in: { weights: [5, 3, 5, 4], s: 9 }, breaks: 'Keeping the first way to make 5. The second 5 stands nearer to the 4.', catches: ['Keeps the first beginning of a sum'] },
    { name: 'Two ways to make a sum', in: { weights: [4, 2, 2, 5], s: 9 }, breaks: 'Striking sums from the table when the 4 leaves. 4 can still be made from 2 and 2.', catches: ['Takes a weight out of the table'] },
    { name: 'The newest one is needed', in: { weights: [3, 1, 5, 3], s: 8 }, breaks: 'Losing the weight that came in last when the right part is turned over to the left. The 5 is needed twice.', catches: ['Loses a weight when the stacks turn'] },
    { name: 'All of them', in: { weights: [1, 1, 1, 1], s: 4 }, breaks: 'A table that ends one before s, or a board that may not be as long as the shelf.' },
    { name: 'Largest size, by chance', size: 5000, make: 'random', breaks: 'Small slips that need many weights. Most of them can be divided by 3, and 1,000 can’t, so few stretches will do.', catches: ['Puts the whole board on the scales'] },
    { name: 'Largest size, only even weights', size: 5000, make: (r, n) => ({ weights: r.ints(n, 1, 500).map((w) => 2 * w), s: 999 }), want: () => -1, breaks: 'Trying all stretches. No sum is odd, so nothing ever ends the search early.', catches: ['each-left-end', 'Is content with s or more'] },
    { name: 'Largest size, all ones', size: 5000, make: (r, n) => ({ weights: Array(n).fill(1), s: 1000 }), want: () => 1000, breaks: 'Beginning a new table at each weight, and filling 1,000 rows of it every time.', catches: ['each-left-end'] },
    { name: 'Largest size, a partner far away', size: 5000, make: (r, n) => ({ weights: range(0, n).map((i) => (i === Math.floor(n / 5) || i === Math.floor((4 * n) / 5) ? 5 : 3 * r.int(1, 12))), s: 1000 }), want: ({ weights: { length: n } }) => (3 * n) / 5 + 1, breaks: 'A table that forgets too much or too little. All weights but two can be divided by 3, and both of them are needed.', catches: ['each-left-end', 'Counts the weights, not the places'] },
  ],
  random: (r, n = r.int(1, 8)) => (n > 10 ? { weights: range(0, n).map(() => (r.int(1, 50) === 1 ? r.int(1, 1000) : 3 * r.int(1, 333))), s: 1000 } : { weights: r.ints(n, 1, r.pick([4, 8])), s: r.int(3, 9) }),
  worst: (n) => ({ weights: Array.from({ length: n }, (_, i) => 2 + 2 * ((i * 7) % 20)), s: 999 }),

  approaches: [
    {
      id: 'each-left-end',
      name: 'A new table for every left end',
      time: 'O(n² · s)', space: 'O(s)', growth: false,
      cost: 'For each left end the table is begun anew, and every weight to the right of it changes up to s entries. If s can’t be made, that is 12.5 million weights times 1,000 entries.',
      idea: [
        'Fix the left end of the board. Keep a table that says for every sum from 0 to `s` whether it can be made, at first only 0. Push the right end on, one weight at a time.',
        'With a new weight `w`, a sum `t` can be made if it could be made before, or if `t − w` could. Go through the table from `s` downwards, so that `t − w` still is the old entry and no weight is used twice.',
        'Once `s` can be made, note the length. And stop as soon as the board would not be shorter than the best one.',
      ],
      right: 'The table holds all sums of all choices: each choice leaves out the new weight or uses it, and both are looked at. For a fixed left end the first right end that makes `s` gives the shortest board, and all left ends are tried.',
      use: 'When the answer is short. With weights by chance it often is, then the search stops after a few steps each time.',
      views: { weights: { type: 'row', label: 'weights on the shelf' }, can: { type: 'row', label: 'sums that can be made from the board' } },
      *steps({ weights, s }) {
        const n = weights.length
        let best = 0
        yield { at: 'begin', say: 'Before the first weight, only the sum 0 can be made.', vars: { s, best: '–' }, weights: { cells: weights }, can: { cells: lit(sumsOf([], s)) } }
        for (let left = 0; left < n; left++) {
          const most = best ? Math.min(n, left + best - 1) : n
          let right = left
          while (right < most && !sumsOf(weights.slice(left, right + 1), s)[s]) right++
          const hit = right < most, can = sumsOf(weights.slice(left, hit ? right + 1 : most), s)
          if (hit) best = right - left + 1
          const made = onesOf(can).slice(1)
          yield { at: ['table', ...(hit ? ['hit'] : [])], say: hit ? `From ${weights[left]} on, ${s} can be made after ${weightsOf(best)}. The best so far.` : `From ${weights[left]} on: ${made.length ? `${some(made)} can be made` : 'nothing up to s can be made'}, but not ${s}. ${most < n ? `A board of ${best} would be no better, so stop.` : 'The shelf ends here.'}`, vars: { s, best: best || '–' }, weights: { cells: weights, span: { board: [left, Math.max(left, (hit ? right : most - 1))] }, tone: { [hit ? 'good' : 'now']: range(left, hit ? right + 1 : most), gone: range(0, left) } }, can: { cells: lit(can), tone: { [hit ? 'good' : 'bad']: [s], pair: onesOf(can).filter((t) => t !== s) } } }
        }
        yield { at: 'end', say: best ? `All left ends are tried. The shortest board holds ${weightsOf(best)}.` : `No left end made ${s}, so return -1.`, vars: { s, best: best || '–' }, weights: { cells: weights }, can: { cells: lit(sumsOf([], s)) } }
        return best || -1
      },
      code: {
        python: `
def shortest_board(weights, s):
    n = len(weights)
    best = n + 1                                 #@ begin
    for left in range(n):
        can = [True] + [False] * s               #@ table
        for right in range(left, min(n, left + best - 1)):  #@ table
            w = weights[right]                   #@ table
            for t in range(s, w - 1, -1):        #@ table
                if can[t - w]:                   #@ table
                    can[t] = True                #@ table
            if can[s]:                           #@ table
                best = right - left + 1          #@ hit
                break                            #@ hit
    return best if best <= n else -1             #@ end
`,
        js: `
function shortestBoard(weights, s) {
  const n = weights.length;
  let best = n + 1;                                  //@ begin
  for (let left = 0; left < n; left++) {
    const can = new Array(s + 1).fill(false);        //@ table
    can[0] = true;                                   //@ table
    for (let right = left; right < n && right - left + 1 < best; right++) {  //@ table
      const w = weights[right];                      //@ table
      for (let t = s; t >= w; t--) {                 //@ table
        if (can[t - w]) can[t] = true;               //@ table
      }
      if (can[s]) best = right - left + 1;           //@ table hit
    }
  }
  return best <= n ? best : -1;                      //@ end
}
`,
        java: `
class Solution {
  static int shortestBoard(int[] weights, int s) {
    int n = weights.length, best = n + 1;            //@ begin
    for (int left = 0; left < n; left++) {
      boolean[] can = new boolean[s + 1];            //@ table
      can[0] = true;                                 //@ table
      for (int right = left; right < n && right - left + 1 < best; right++) {  //@ table
        int w = weights[right];                      //@ table
        for (int t = s; t >= w; t--) {               //@ table
          if (can[t - w]) can[t] = true;             //@ table
        }
        if (can[s]) best = right - left + 1;         //@ table hit
      }
    }
    return best <= n ? best : -1;                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int shortestBoard(const vector<int>& weights, int s) {
  int n = weights.size(), best = n + 1;              //@ begin
  for (int left = 0; left < n; left++) {
    vector<char> can(s + 1, 0);                      //@ table
    can[0] = 1;                                      //@ table
    for (int right = left; right < n && right - left + 1 < best; right++) {  //@ table
      int w = weights[right];                        //@ table
      for (int t = s; t >= w; t--) {                 //@ table
        if (can[t - w]) can[t] = 1;                  //@ table
      }
      if (can[s]) best = right - left + 1;           //@ table hit
    }
  }
  return best <= n ? best : -1;                      //@ end
}
`,
      },
    },
    {
      id: 'two-stacks-of-tables',
      name: 'Two parts, and tables that can be popped',
      time: 'O(n · s)', space: 'O(n · s)', growth: false,
      cost: 'Each weight enters a table of the right part once and one of the left part once. Each step of the window asks the two parts once, and every one of these costs s.',
      idea: [
        'A table can’t give a weight back, but a stack of tables can: throw away the top one. So cut the window into two parts. The left part has one table for each of its weights, made from the middle outwards: `front[j]` knows the sums of the weights from `j` up to the middle. When the left weight leaves, the next table is there already.',
        'The right part needs only one table, because it only grows. When the left part is used up, the whole window is turned over into it: build its tables from right to left, and begin the right part anew.',
        'The board makes `s` if the left part makes some sum `t` and the right part the missing `s − t`. Lay both tables against each other, one of them turned round, and look for a place where both have a mark.',
      ],
      right: [
        'Every choice on the board splits into one from the left and one from the right part, so comparing all `t` with `s − t` finds `s` if it can be made. The tables of the left part are true after each leaving, for each was built only from the weights behind it.',
        'If a board makes `s`, every longer one around it does too. So both ends of the window only move to the right. A weight is turned over at most once, and that pays for all the tables.',
      ],
      use: 'For everything that is easy to add and can’t be taken back: the largest value, a common divisor, or the best value of a bag with limited room.',
      views: { weights: { type: 'row', label: 'weights, left and right part' }, front: { type: 'row', label: 'left part makes this sum' }, back: { type: 'row', label: 'right part makes what is missing to s' } },
      *steps({ weights, s }) {
        const n = weights.length
        let best = 0, left = 0, middle = 0
        const draw = (right, extra = {}) => {
          const a = sumsOf(weights.slice(left, middle), s), b = sumsOf(weights.slice(middle, right + 1), s).reverse(), meet = range(0, s + 1).filter((t) => a[t] && b[t])
          return { meet, show: { vars: { s, best: best || '–' }, weights: { cells: weights, span: { ...(left < middle ? { left: [left, middle - 1] } : {}), ...(middle <= right ? { right: [middle, right] } : {}) }, tone: { pair: range(left, middle), kept: range(middle, right + 1), gone: range(0, left), ...extra } }, front: { cells: lit(a), tone: { good: meet, pair: onesOf(a).filter((t) => !meet.includes(t)) } }, back: { cells: lit(b), tone: { good: meet, kept: onesOf(b).filter((t) => !meet.includes(t)) } } } }
        }
        yield { at: 'begin', say: `Both parts are empty and make only 0. In the lower row that is a mark at ${s}: with 0 from the right, all ${s} have to come from the left.`, ...draw(-1).show }
        for (let right = 0; right < n; right++) {
          let { meet, show } = draw(right, { now: [right] })
          yield { at: ['add', 'ask'], say: `${weights[right]} goes into the right part. ${meet.length ? `The marks meet at ${meet[0]}: ${meet[0]} from the left and ${s - meet[0]} from the right make ${s}.` : 'The marks don’t meet anywhere, go on.'}`, ...show }
          while (meet.length) {
            const size = right - left + 1, better = !best || size < best
            if (better) best = size
            const turn = left === middle, gone = weights[left]
            if (turn) middle = right + 1
            left++
            ;({ meet, show } = draw(right, { bad: [left - 1] }))
            yield { at: [...(better ? ['best'] : []), ...(turn ? ['turn'] : []), 'drop', 'ask'], say: `${better ? `A board of ${size}, the best so far. ` : `${placesOf(size)}, no better. `}${turn ? 'The left part is empty: turn all over to it. ' : ''}${gone} leaves. ${meet.length ? `Still ${meet[0]} + ${s - meet[0]} = ${s}.` : `Now ${s} can’t be made.`}`, ...show }
          }
        }
        yield { at: 'end', say: best ? `The right end has reached the end of the shelf. The shortest board holds ${weightsOf(best)}.` : `The marks never met, so return -1.`, ...draw(n - 1).show }
        return best || -1
      },
      code: {
        python: `
# A table is one number here: bit t of \`front\` is 1 if the left part makes t,
# bit t of \`back\` is 1 if the right part makes s - t.
def shortest_board(weights, s):
    n, all_sums = len(weights), (1 << (s + 1)) - 1
    front, back = [1] * (n + 1), 1 << s              #@ begin
    left, middle, best = 0, 0, n + 1                 #@ begin
    for right in range(n):
        back |= back >> weights[right]               #@ add
        while front[left] & back:                    #@ ask
            if right - left + 1 < best:
                best = right - left + 1              #@ best
            if left == middle:
                middle, back = right + 1, 1 << s     #@ turn
                for j in range(right, left - 1, -1): #@ turn
                    more = front[j + 1] << weights[j]    #@ turn
                    front[j] = (front[j + 1] | more) & all_sums  #@ turn
            left += 1                                #@ drop
    return best if best <= n else -1                 #@ end
`,
        js: `
function shortestBoard(weights, s) {
  const n = weights.length, front = new Array(n + 1);        //@ begin
  let left = 0, middle = 0, best = n + 1, back = emptyTable(s);  //@ begin
  front[0] = emptyTable(s);                                  //@ begin
  for (let right = 0; right < n; right++) {
    addTo(back, weights[right]);                             //@ add
    while (meet(front[left], back)) {                        //@ ask
      if (right - left + 1 < best) best = right - left + 1;  //@ best
      if (left === middle) {
        middle = right + 1;                                  //@ turn
        back = emptyTable(s);                                //@ turn
        front[middle] = emptyTable(s);                       //@ turn
        for (let j = right; j >= left; j--) {                //@ turn
          front[j] = front[j + 1].slice();                   //@ turn
          addTo(front[j], weights[j]);                       //@ turn
        }
      }
      left++;                                                //@ drop
    }
  }
  return best <= n ? best : -1;                              //@ end
}

function emptyTable(s) {
  const can = new Uint8Array(s + 1);
  can[0] = 1;
  return can;
}

function addTo(can, w) {
  for (let t = can.length - 1; t >= w; t--) {
    if (can[t - w]) can[t] = 1;
  }
}

// Does one part make t and the other one the rest?
function meet(a, b) {
  for (let t = 0, rest = b.length - 1; rest >= 0; t++, rest--) {
    if (a[t] && b[rest]) return true;
  }
  return false;
}
`,
        java: `
class Solution {
  static int shortestBoard(int[] weights, int s) {
    int n = weights.length, left = 0, middle = 0, best = n + 1;  //@ begin
    boolean[][] front = new boolean[n + 1][];                //@ begin
    boolean[] back = emptyTable(s);                          //@ begin
    front[0] = emptyTable(s);                                //@ begin
    for (int right = 0; right < n; right++) {
      addTo(back, weights[right]);                           //@ add
      while (meet(front[left], back)) {                      //@ ask
        if (right - left + 1 < best) best = right - left + 1;  //@ best
        if (left == middle) {
          middle = right + 1;                                //@ turn
          back = emptyTable(s);                              //@ turn
          front[middle] = emptyTable(s);                     //@ turn
          for (int j = right; j >= left; j--) {              //@ turn
            front[j] = front[j + 1].clone();                 //@ turn
            addTo(front[j], weights[j]);                     //@ turn
          }
        }
        left++;                                              //@ drop
      }
    }
    return best <= n ? best : -1;                            //@ end
  }

  static boolean[] emptyTable(int s) {
    boolean[] can = new boolean[s + 1];
    can[0] = true;
    return can;
  }

  static void addTo(boolean[] can, int w) {
    for (int t = can.length - 1; t >= w; t--) {
      if (can[t - w]) can[t] = true;
    }
  }

  // Does one part make t and the other one the rest?
  static boolean meet(boolean[] a, boolean[] b) {
    for (int t = 0, rest = b.length - 1; rest >= 0; t++, rest--) {
      if (a[t] && b[rest]) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

using Table = vector<char>;

Table emptyTable(int s) {
  Table can(s + 1, 0);
  can[0] = 1;
  return can;
}

void addTo(Table& can, int w) {
  for (int t = (int)can.size() - 1; t >= w; t--) {
    if (can[t - w]) can[t] = 1;
  }
}

// Does one part make t and the other one the rest?
bool meet(const Table& a, const Table& b) {
  for (int t = 0, rest = (int)b.size() - 1; rest >= 0; t++, rest--) {
    if (a[t] && b[rest]) return true;
  }
  return false;
}

int shortestBoard(const vector<int>& weights, int s) {
  int n = weights.size(), left = 0, middle = 0, best = n + 1;  //@ begin
  vector<Table> front(n + 1);                                //@ begin
  Table back = emptyTable(s);                                //@ begin
  front[0] = emptyTable(s);                                  //@ begin
  for (int right = 0; right < n; right++) {
    addTo(back, weights[right]);                             //@ add
    while (meet(front[left], back)) {                        //@ ask
      if (right - left + 1 < best) best = right - left + 1;  //@ best
      if (left == middle) {
        middle = right + 1;                                  //@ turn
        back = emptyTable(s);                                //@ turn
        front[middle] = emptyTable(s);                       //@ turn
        for (int j = right; j >= left; j--) {                //@ turn
          front[j] = front[j + 1];                           //@ turn
          addTo(front[j], weights[j]);                       //@ turn
        }
      }
      left++;                                                //@ drop
    }
  }
  return best <= n ? best : -1;                              //@ end
}
`,
      },
    },
    {
      id: 'latest-beginning',
      name: 'Keep the latest beginning of every sum',
      time: 'O(n · s)', space: 'O(s)', growth: false,
      cost: 'For each weight the table is gone through once, 5 million small steps for the largest input. There is one list with s + 1 places and nothing else.',
      idea: [
        'The table of sums says only yes or no. Let it say more: `latest[t]` is the place of the first weight used for the sum `t`. If there are several ways to make `t`, keep the one that begins furthest to the right.',
        'A new weight `w` at place `i` can be put on top of every way to make `t − w`. The new way begins where the old one began, so `latest[t]` becomes the larger one of `latest[t]` and `latest[t − w]`. If the weight is used alone, it begins at `i` itself: that is what `latest[0] = i` stands for.',
        'After each weight, the shortest board that ends here and makes `s` reaches from `latest[s]` to `i`.',
      ],
      right: [
        'A way to make `t` from the weights up to `i` leaves out the newest one, then it is an old way, or uses it on top of a way for `t − w`. In both cases only the latest beginning matters: whatever comes on top later, it stands further right and doesn’t move the beginning.',
        'The shortest board begins with a weight it uses and ends with one. When the walk is at this last one, the table knows the latest beginning for `s`, and so this board is measured.',
      ],
      use: 'The shortest way here, and worth remembering: often a table need not forget anything if it keeps, for each entry, the one that will stay useful longest.',
      views: { weights: { type: 'row', label: 'weights on the shelf' }, latest: { type: 'row', label: 'latest beginning of each sum' } },
      *steps({ weights, s }) {
        const latest = Array(s + 1).fill(-1), cells = () => latest.map((p) => (p < 0 ? null : p))
        let best = 0
        latest[0] = 0
        yield { at: 'begin', say: 'The places of the lower row are sums. An empty place is a sum that can’t be made yet.', vars: { s, best: '–' }, weights: { cells: weights }, latest: { cells: [null, ...cells().slice(1)] } }
        for (let i = 0; i < weights.length; i++) {
          const w = weights[i], old = [...latest]
          latest[0] = i
          for (let t = s; t >= w; t--) if (latest[t - w] > latest[t]) latest[t] = latest[t - w]
          const fresh = range(1, s + 1).filter((t) => latest[t] !== old[t]), from = latest[s], size = i - from + 1, better = from >= 0 && (!best || size < best)
          if (better) best = size
          const change = fresh.length ? `${w} at place ${i}: ${fresh.length === 1 ? `a new beginning for the sum ${fresh[0]}` : `new beginnings for ${some(fresh)}`}.` : w > s ? `${w} is heavier than ${s}, nothing changes.` : `${w} at place ${i} makes no beginning later.`
          yield { at: ['place', ...(w <= s ? ['table'] : []), ...(better ? ['best'] : [])], say: `${change} ${from < 0 ? `${s} can’t be made yet.` : `${s} begins at ${from}${fresh.includes(s) && w < s ? ` like ${s - w}` : ''}: ${placesOf(size)}${better ? ', the best so far' : ''}.`}`, vars: { s, best: best || '–' }, weights: { cells: weights, span: from >= 0 ? { board: [from, i] } : {}, tone: { now: [i], good: from >= 0 ? range(from, i) : [], gone: range(0, from < 0 ? 0 : from) } }, latest: { cells: cells(), tone: { now: fresh.filter((t) => t !== s), [from >= 0 ? 'good' : 'bad']: [s] } } }
        }
        yield { at: 'end', say: best ? `All weights are through. The shortest board holds ${weightsOf(best)}.` : `${s} was never made, so return -1.`, vars: { s, best: best || '–' }, weights: { cells: weights }, latest: { cells: cells() } }
        return best || -1
      },
      code: {
        python: `
def shortest_board(weights, s):
    latest = [-1] * (s + 1)                      #@ begin
    best = len(weights) + 1                      #@ begin
    for i, w in enumerate(weights):
        latest[0] = i                            #@ place
        for t in range(s, w - 1, -1):            #@ table
            if latest[t - w] > latest[t]:        #@ table
                latest[t] = latest[t - w]        #@ table
        if latest[s] >= 0 and i - latest[s] + 1 < best:
            best = i - latest[s] + 1             #@ best
    return best if best <= len(weights) else -1  #@ end
`,
        js: `
function shortestBoard(weights, s) {
  const n = weights.length, latest = new Array(s + 1).fill(-1);  //@ begin
  let best = n + 1;                                  //@ begin
  for (let i = 0; i < n; i++) {
    const w = weights[i];                            //@ place
    latest[0] = i;                                   //@ place
    for (let t = s; t >= w; t--) {                   //@ table
      if (latest[t - w] > latest[t]) latest[t] = latest[t - w];  //@ table
    }
    if (latest[s] >= 0 && i - latest[s] + 1 < best) {
      best = i - latest[s] + 1;                      //@ best
    }
  }
  return best <= n ? best : -1;                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int shortestBoard(int[] weights, int s) {
    int n = weights.length, best = n + 1;            //@ begin
    int[] latest = new int[s + 1];                   //@ begin
    Arrays.fill(latest, -1);                         //@ begin
    for (int i = 0; i < n; i++) {
      int w = weights[i];                            //@ place
      latest[0] = i;                                 //@ place
      for (int t = s; t >= w; t--) {                 //@ table
        if (latest[t - w] > latest[t]) latest[t] = latest[t - w];  //@ table
      }
      if (latest[s] >= 0 && i - latest[s] + 1 < best) {
        best = i - latest[s] + 1;                    //@ best
      }
    }
    return best <= n ? best : -1;                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int shortestBoard(const vector<int>& weights, int s) {
  int n = weights.size(), best = n + 1;              //@ begin
  vector<int> latest(s + 1, -1);                     //@ begin
  for (int i = 0; i < n; i++) {
    int w = weights[i];                              //@ place
    latest[0] = i;                                   //@ place
    for (int t = s; t >= w; t--) {                   //@ table
      if (latest[t - w] > latest[t]) latest[t] = latest[t - w];  //@ table
    }
    if (latest[s] >= 0 && i - latest[s] + 1 < best) {
      best = i - latest[s] + 1;                      //@ best
    }
  }
  return best <= n ? best : -1;                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Puts the whole board on the scales',
      js: `
function shortestBoard(weights, s) {
  let left = 0, sum = 0, best = Infinity;
  for (let right = 0; right < weights.length; right++) {
    sum += weights[right];
    while (sum > s) sum -= weights[left++];
    if (sum === s) best = Math.min(best, right - left + 1);
  }
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Is content with s or more',
      js: `
function shortestBoard(weights, s) {
  let left = 0, sum = 0, best = Infinity;
  for (let right = 0; right < weights.length; right++) {
    sum += weights[right];
    while (sum >= s) {
      best = Math.min(best, right - left + 1);
      sum -= weights[left++];
    }
  }
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Uses a weight twice',
      js: `
function shortestBoard(weights, s) {
  const latest = new Array(s + 1).fill(-1);
  let best = Infinity;
  for (let i = 0; i < weights.length; i++) {
    latest[0] = i;
    for (let t = weights[i]; t <= s; t++) latest[t] = Math.max(latest[t], latest[t - weights[i]]);
    if (latest[s] >= 0) best = Math.min(best, i - latest[s] + 1);
  }
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Counts the weights, not the places',
      js: `
function shortestBoard(weights, s) {
  const fewest = new Array(s + 1).fill(Infinity);
  fewest[0] = 0;
  for (const w of weights) {
    for (let t = s; t >= w; t--) fewest[t] = Math.min(fewest[t], fewest[t - w] + 1);
  }
  return fewest[s] < Infinity ? fewest[s] : -1;
}
`,
    },
    {
      name: 'Keeps the first beginning of a sum',
      js: `
function shortestBoard(weights, s) {
  const first = new Array(s + 1).fill(-1);
  let best = Infinity;
  for (let i = 0; i < weights.length; i++) {
    first[0] = i;
    for (let t = s; t >= weights[i]; t--) {
      if (first[t] < 0) first[t] = first[t - weights[i]];
    }
    if (first[s] >= 0) best = Math.min(best, i - first[s] + 1);
  }
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Takes a weight out of the table',
      js: `
function shortestBoard(weights, s) {
  const can = new Array(s + 1).fill(false);
  let left = 0, best = Infinity;
  can[0] = true;
  for (let right = 0; right < weights.length; right++) {
    for (let t = s; t >= weights[right]; t--) if (can[t - weights[right]]) can[t] = true;
    while (can[s]) {
      best = Math.min(best, right - left + 1);
      const w = weights[left++];
      for (let t = s; t >= w; t--) if (can[t - w]) can[t] = false;
    }
  }
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Loses a weight when the stacks turn',
      js: `
function shortestBoard(weights, s) {
  const n = weights.length, front = new Array(n + 1);
  const empty = () => { const can = new Uint8Array(s + 1); can[0] = 1; return can; };
  const add = (can, w) => { for (let t = s; t >= w; t--) if (can[t - w]) can[t] = 1; };
  const meet = (a, b) => { for (let t = 0; t <= s; t++) if (a[t] && b[s - t]) return true; return false; };
  let left = 0, middle = 0, best = n + 1, back = empty();
  front[0] = empty();
  for (let right = 0; right < n; right++) {
    add(back, weights[right]);
    while (left <= right && meet(front[left], back)) {
      if (right - left + 1 < best) best = right - left + 1;
      if (left === middle) {
        middle = right + 1;
        back = empty();
        front[middle] = empty();
        front[right] = empty();
        for (let j = right - 1; j >= left; j--) {
          front[j] = front[j + 1].slice();
          add(front[j], weights[j]);
        }
      }
      left++;
    }
  }
  return best <= n ? best : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'The window for positive sums', text: 'Adding on the right and taking off on the left works when everything in the window counts. Here weights may be left out, and a board whose sum is too large can still be right. In 4, 1000, 4 the sum says nothing at all.', wrong: 'Puts the whole board on the scales', shows: { weights: [4, 1000, 4], s: 8 } },
    { title: 'Striking sums when a weight leaves', text: 'The mark at 4 does not say who made it. In 4, 2, 2, 5 both the 4 and the two 2s do, so it has to stay when the 4 leaves. Yes and no are not enough to take something back.', wrong: 'Takes a weight out of the table', shows: { weights: [4, 2, 2, 5], s: 9 } },
    { title: 'Filling the table upwards', text: 'Going from small sums to large ones, `t − w` has already been changed by this very weight. Then a single 2 makes 2, 4 and 6. Downwards, every entry you read is still the old one.', wrong: 'Uses a weight twice', shows: { weights: [2, 7], s: 4 } },
    { title: 'Keeping what was there first', text: 'In a table of yes and no, a sum that can be made needs no second look. Here it does: a later way to make the same sum gives a shorter board, and the entry has to follow.', wrong: 'Keeps the first beginning of a sum', shows: { weights: [5, 3, 5, 4], s: 9 } },
  ],
  questions: [
    { q: 'Why may a single latest beginning stand for all ways to make a sum?', a: 'All ways to make `t` can be continued in the same manner by the weights that come later. The end of the board is then the same for all of them, so the one that begins latest gives the shortest board.' },
    { q: 'Then what are the two stacks good for?', a: 'For tables that have no such order. If every weight had a value too, and a bag of limited room should be worth as much as possible, no single beginning would be the best one. The stacks don’t care what stands in the tables, they only need to add.' },
    { q: 'How do I find out which weights to use?', a: 'Note for each entry which weight changed it last and where its rest came from, or take the shortest stretch you have found and run the plain table over it once, with one row for each weight.' },
    { q: 'Would it help to sort the weights first?', a: 'No. Sorting destroys the places, and the board can only hold neighbours on the shelf.' },
  ],
  related: ['can-some-numbers-reach-the-sum', 'shortest-stretch-with-enough-sum', 'take-from-both-ends-until-the-sum-is-x'],
}
