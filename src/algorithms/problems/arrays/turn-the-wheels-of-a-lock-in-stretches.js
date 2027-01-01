// How far each wheel has to turn forward, 0 to 9, and the same as steps between
// neighbours. In front of the first wheel and behind the last one nothing turns.
const needsOf = (now, goal) => [...now].map((c, i) => (goal[i] - c + 10) % 10)
const stepsOf = (needs) => [...needs, 0].map((need, i) => (need - (i ? needs[i - 1] : 0) + 10) % 10)
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => `${x}`.replace('-', '−')
const moves = (n) => (n === 1 ? '1 move' : `${n} moves`)

export default {
  rank: 1020,
  title: 'Turn the wheels of a lock in stretches',
  also: ['combination lock range rotation', 'minimum operations to match digits', 'increment or decrement a subarray modulo ten'],
  level: 'very hard',
  sections: ['greedy'],
  parts: { arrays: 'prefix-sums', greedy: 'best-first' },
  tags: ['difference array', 'greedy', 'remainders', 'dynamic programming'],
  topics: ['arrays'],
  about: 'One move turns several neighbouring wheels by one digit. Find the fewest moves that open a long lock.',

  task: [
    'A lock has a long row of wheels with the digits 0 to 9. They show `now`, and the lock opens at `goal`, a text of the same length.',
    'One move takes some wheels that stand side by side, one or more, and turns all of them by one digit, all forward or all back. Behind 9 comes 0 again, and behind 0 backwards comes 9.',
    'Return the fewest moves that open the lock.',
  ],
  call: {
    name: 'fewestMoves',
    takes: {
      now: { type: 'string', label: 'Digits now', letters: '0-9', lettersSay: 'only digits from 0 to 9', least: 1, upTo: 100000, most: 6 },
      goal: { type: 'string', label: 'Digits that open it', letters: '0-9', lettersSay: 'only digits from 0 to 9', least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int',
    valid: ({ now, goal }) => (now.length === goal.length ? undefined : 'Both rows need the same number of digits.'),
  },
  examples: [
    { in: { now: '38491', goal: '52090' }, out: 7, why: 'The wheels turn by +2, +4, +6, 0 and −1. Two moves take the first three wheels, two the second and third, two the third alone, and one turns the last wheel back. Turning the third wheel by −4 looks shorter, but needs 9 moves in all.' },
    { in: { now: '2222', goal: '1111' }, out: 1, why: 'All four wheels stand side by side and turn back by one digit together.' },
    { in: { now: '905', goal: '015' }, out: 1, why: 'The 9 becomes 0 and the 0 becomes 1, both by one digit forward.' },
  ],
  limits: [
    { is: '1 to 100,000 wheels', so: 'A table with all rounds a wheel may turn has 10 billion cells at that size.' },
  ],
  hints: [
    'The order of the moves does not matter. What counts is only how far each wheel turns in the end. What do neighbours that turn equally far cost?',
    'Write down how much further each wheel turns than its left neighbour, with a 0 in front and a 0 behind. Which of these steps does one move change?',
    'Each step is known only up to full rounds: 7 forward may be 3 back. All steps together have to come out at 0. How many of them have to go back, and which ones do you pick?',
  ],
  asks: {
    views: { now: { type: 'row', label: 'now' }, goal: { type: 'row', label: 'goal' } },
    *steps({ now, goal }) {
      const draw = (say, top = {}, low = {}) => ({ say, now: { cells: top.cells ?? now, tone: top.tone ?? {}, span: top.span ?? {} }, goal: { cells: goal, tone: low } })
      yield draw('Five wheels show 38491. The lock opens at 52090.')
      yield draw('One move turns neighbours together: the first two go forward by one and show 4 and 9.', { cells: '49491', span: { move: [0, 1] }, tone: { now: [0, 1] } })
      yield draw('Once more, and behind 9 comes 0. The first wheel is right now.', { cells: '50491', span: { move: [0, 1] }, tone: { good: [0], now: [1] } }, { good: [0] })
      yield draw('The first and the third wheel do not stand side by side, so one move cannot take just these two.', { tone: { bad: [0, 2] } })
      yield draw('In all, 7 moves are enough to show 52090, and fewer are not. Asked for is only this number.', { cells: goal, tone: { good: range(0, 5) } }, { good: range(0, 5) })
    },
  },
  hidden: [
    { name: 'One wheel from 0 to 9', in: { now: '0', goal: '9' }, breaks: 'Turning only forward. One digit back is enough here.', catches: ['Turns only forward'] },
    { name: 'One wheel half way round', in: { now: '3', goal: '8' }, breaks: 'Stopping at the last wheel. The turn has to end behind it, and without that step the sum of all steps is no multiple of 10.', catches: ['Forgets the place behind the last wheel'] },
    { name: 'All wheels by the same', in: { now: '137905', goal: '460238' }, breaks: 'Counting the moves of each wheel on its own. Here three moves turn all six together.', catches: ['Turns each wheel on its own'] },
    { name: 'The last wheel only', in: { now: '44444', goal: '44440' }, breaks: 'The same mistake in a longer row: the only stretch begins and ends at the last wheel.', catches: ['Forgets the place behind the last wheel'] },
    { name: 'The longer way round is better', in: { now: '0000', goal: '4664' }, breaks: 'Turning each wheel the shorter way first. 4, 6, 6, 4 forward needs 6 moves, 4 forward and 4 back needs 8.', catches: ['Takes the shorter way for each wheel'] },
    { name: 'More than a full round', in: { now: '000000', goal: '482840' }, breaks: 'Allowing a wheel at most 9 digits in one direction. The third one is best turned by 12, which shows 2.', catches: ['Turns only forward', 'Takes the shorter way for each wheel'] },
    { name: 'Steps that do not come level', in: { now: '0000', goal: '3690' }, breaks: 'Taking the smaller way for every step and halving the sum. Then the ups and downs do not match, and no set of moves fits them.', catches: ['Halves the sum of the smaller steps'] },
    { name: 'Nothing to do', in: { now: '7300', goal: '7300' }, breaks: 'Code that always makes at least one move, or stumbles over a sum of 0.' },
    { name: 'Largest size, every second wheel by 5', size: 100000, make: (r, n) => ({ now: '0'.repeat(n), goal: '50'.repeat(n / 2) }), want: ({ now }) => (now.length / 2) * 5, breaks: 'A table over all rounds: 100,000 wheels times 100,000 rounds.', catches: ['every-turn'] },
    { name: 'Largest size, 20,000 rounds deep', size: 100000, make: (r, n) => { let need = 0; return { now: '0'.repeat(n), goal: Array.from({ length: n }, (_, i) => (need = (need + (i < n / 2 ? 6 : 4)) % 10)).join('') } }, want: ({ now }) => now.length * 2, breaks: 'Any limit on how far a wheel may turn. The one in the middle goes 200,000 digits back.', catches: ['Takes the shorter way for each wheel', 'every-turn'] },
    { name: 'Largest size, digits by chance', size: 100000, make: 'random', breaks: 'Any choice that looks at one wheel alone. All ten digits stand side by side thousands of times, in every mixture.', catches: ['Takes the shorter way for each wheel', 'Turns only forward', 'every-turn'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ now: r.word(n, '0123456789'), goal: r.word(n, '0123456789') }),
  worst: (n) => ({ now: '0'.repeat(n), goal: Array.from({ length: n }, (_, i) => (i * 7 + 3) % 10).join('') }),

  approaches: [
    {
      id: 'every-turn',
      name: 'Try every turn of each wheel in a table',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A wheel never needs more than 5 · n digits in one direction, which are n / 2 full rounds each way. So each of the n wheels has about n possible turns, and each one is worked out in constant time.',
      idea: [
        'Look only at how far each wheel turns in the end, say +2 or −8. Going from left to right, a wheel that turns further forward than its left neighbour needs new moves that begin at it. One that turns less needs none, because some moves end before it.',
        'So the price of a whole plan is the sum of all its rises, from the 0 in front of the first wheel to the 0 behind the last one. Each wheel can choose its turn plus or minus full rounds of 10.',
        'Keep for every possible turn of the current wheel the lowest price so far. For the next wheel the cheapest earlier turn is either below the new one, then the rise is paid, or not below, then it is free. A running minimum from each side answers both.',
      ],
      right: 'A plan with these rises can be made with exactly so many moves, each one beginning where the turn rises and ending where it falls. Fewer are impossible, because one move lifts the turn at one place only. The table tries all turns that can matter: turning each wheel on its own takes at most 5 · n moves, so a better plan never turns a wheel further than that.',
      use: 'For up to about 2,000 wheels, or when the moves have prices that the faster ways cannot handle.',
      views: { wheels: { type: 'row', label: 'forward turn each wheel needs' }, table: { type: 'grid', look: 'table', label: 'lowest price for each turn of this wheel' } },
      *steps({ now, goal }) {
        const needs = needsOf(now, goal), n = needs.length, rounds = Math.floor(n / 2) + 1, width = 2 * rounds + 1, all = range(0, width), near = all.filter((j) => Math.abs(j - rounds) < 3)
        const show = (before, cost, chosen) => ({ rows: [near.map((j) => text(before + 10 * (j - rounds))), near.map((j) => (Number.isFinite(cost[j]) ? cost[j] : '–'))], left: ['turn', 'price'], tone: { pair: near.map((_, k) => [0, k]), ...(chosen >= 0 ? { good: [[1, chosen]] } : {}) } })
        let cost = all.map((j) => (j === rounds ? 0 : Infinity)), before = 0
        yield { at: 'begin', say: 'In front of the first wheel nothing turns. Turn 0 costs 0, all others are impossible there.', vars: { rounds }, wheels: { cells: needs }, table: show(0, cost) }
        for (let i = 0; i <= n; i++) {
          const need = i < n ? needs[i] : 0, next = []
          let below = Infinity, above = Infinity
          for (const j of all) { next[j] = Math.min(cost[j] + Math.max(0, need - before), below + need + 10 * (j - rounds)); below = Math.min(below, cost[j] - before - 10 * (j - rounds)) }
          for (const j of [...all].reverse()) { next[j] = Math.min(next[j], above); above = Math.min(above, cost[j]) }
          cost = next; before = need
          yield i < n
            ? { at: ['need', 'rise', 'free'], say: `Wheel ${i}: up to here, turning it by ${need} costs ${cost[rounds]}, and by ${text(need - 10)} it costs ${cost[rounds - 1]}. Rising above the wheel before is paid, falling below it is free.`, vars: { rounds, need }, wheels: { cells: needs, tone: { now: [i], gone: range(0, i) } }, table: show(need, cost) }
            : { at: ['need', 'rise', 'free'], say: `Behind the last wheel the turn has to be 0 again. Only the price of that counts: ${cost[rounds]}.`, vars: { rounds, need }, wheels: { cells: needs, tone: { gone: range(0, n) } }, table: show(0, cost, near.indexOf(rounds)) }
        }
        yield { at: 'end', say: `So the lock opens with ${moves(cost[rounds])}.`, vars: { rounds } }
        return cost[rounds]
      },
      code: {
        python: `
def fewest_moves(now, goal):
    n, rounds = len(now), len(now) // 2 + 1           #@ begin
    width, far = 2 * rounds + 1, 10 ** 9              #@ begin
    cost, before = [far] * width, 0                   #@ begin
    cost[rounds] = 0                                  #@ begin
    for i in range(n + 1):
        need = (int(goal[i]) - int(now[i])) % 10 if i < n else 0  #@ need
        here, below = max(0, need - before), far
        following = [0] * width
        for j in range(width):                        #@ rise
            shift = 10 * (j - rounds)
            following[j] = min(cost[j] + here, below + need + shift)  #@ rise
            below = min(below, cost[j] - before - shift)
        above = far
        for j in range(width - 1, -1, -1):            #@ free
            following[j] = min(following[j], above)   #@ free
            above = min(above, cost[j])
        cost, before = following, need
    return cost[rounds]                               #@ end
`,
        js: `
function fewestMoves(now, goal) {
  const n = now.length, rounds = Math.floor(n / 2) + 1, width = 2 * rounds + 1;  //@ begin
  let cost = new Array(width).fill(1e9), before = 0;                             //@ begin
  cost[rounds] = 0;                                                              //@ begin
  for (let i = 0; i <= n; i++) {
    const need = i < n ? (Number(goal[i]) - Number(now[i]) + 10) % 10 : 0;       //@ need
    const next = new Array(width).fill(0), here = Math.max(0, need - before);
    let below = 1e9, above = 1e9;
    for (let j = 0; j < width; j++) {                                            //@ rise
      const shift = 10 * (j - rounds);
      next[j] = Math.min(cost[j] + here, below + need + shift);                  //@ rise
      below = Math.min(below, cost[j] - before - shift);
    }
    for (let j = width - 1; j >= 0; j--) {                                       //@ free
      next[j] = Math.min(next[j], above);                                        //@ free
      above = Math.min(above, cost[j]);
    }
    cost = next;
    before = need;
  }
  return cost[rounds];                                                           //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestMoves(String now, String goal) {
    int n = now.length(), rounds = n / 2 + 1, width = 2 * rounds + 1, far = 1000000000;  //@ begin
    int[] cost = new int[width];                                                         //@ begin
    Arrays.fill(cost, far);                                                              //@ begin
    cost[rounds] = 0;                                                                    //@ begin
    int before = 0;
    for (int i = 0; i <= n; i++) {
      int need = i < n ? (goal.charAt(i) - now.charAt(i) + 10) % 10 : 0;                 //@ need
      int[] next = new int[width];
      int here = Math.max(0, need - before), below = far, above = far;
      for (int j = 0; j < width; j++) {                                                  //@ rise
        int shift = 10 * (j - rounds);
        next[j] = Math.min(cost[j] + here, below + need + shift);                        //@ rise
        below = Math.min(below, cost[j] - before - shift);
      }
      for (int j = width - 1; j >= 0; j--) {                                             //@ free
        next[j] = Math.min(next[j], above);                                              //@ free
        above = Math.min(above, cost[j]);
      }
      cost = next;
      before = need;
    }
    return cost[rounds];                                                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int fewestMoves(const string& now, const string& goal) {
  const int n = now.size(), rounds = n / 2 + 1, width = 2 * rounds + 1, far = 1000000000;  //@ begin
  vector<int> cost(width, far), next(width);                                               //@ begin
  cost[rounds] = 0;                                                                        //@ begin
  int before = 0;
  for (int i = 0; i <= n; i++) {
    int need = i < n ? (goal[i] - now[i] + 10) % 10 : 0;                                   //@ need
    int here = max(0, need - before), below = far, above = far;
    for (int j = 0; j < width; j++) {                                                      //@ rise
      int shift = 10 * (j - rounds);
      next[j] = min(cost[j] + here, below + need + shift);                                 //@ rise
      below = min(below, cost[j] - before - shift);
    }
    for (int j = width - 1; j >= 0; j--) {                                                 //@ free
      next[j] = min(next[j], above);                                                       //@ free
      above = min(above, cost[j]);
    }
    swap(cost, next);
    before = need;
  }
  return cost[rounds];                                                                     //@ end
}
`,
      },
    },
    {
      id: 'sort-the-steps',
      name: 'Sort the steps, send the largest back',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Working out the steps and adding them up takes one walk. Sorting the n + 1 steps is the only part that grows faster.',
      idea: [
        'Write down how much further each wheel turns than the one on its left, from 0 to 9, with one more step for the way back to 0 behind the last wheel. A move over a stretch changes just two of these steps: one goes up by 1 where it begins, one goes down by 1 behind its end.',
        'So the moves are paid by the upward steps alone. And each step has two faces: 7 up is the same as 3 down, because 10 is a full round.',
        'Ups and downs have to cancel out. The steps add up to 10 · q, so exactly q of them have to go down. Send the q largest ones down, for they are the most expensive ups. What is left is the answer.',
      ],
      right: 'Sending a step d down means using d − 10 and lowers the sum by 10, so exactly q steps go down, whichever they are. The price is the sum of the steps that stay up, and that is smallest when the largest ones go. Other faces such as d + 10 never help: a step of 10 or more up, set against any step down, gets cheaper when both move by a full round. And each up can be joined with a down by one move between the two places, so the price can really be reached.',
      use: 'When you want the answer and like to see the steps in order. The sorting is fast enough for millions of wheels.',
      views: { wheels: { type: 'row', label: 'forward turn each wheel needs' }, steps: { type: 'row', label: 'step from the left neighbour' }, sorted: { type: 'row', label: 'steps in order' } },
      *steps({ now, goal }) {
        const needs = needsOf(now, goal), steps = stepsOf(needs), n = needs.length, sum = steps.reduce((a, b) => a + b, 0), back = sum / 10, sorted = [...steps].sort((a, b) => a - b), stay = sorted.length - back
        const blank = steps.map(() => null)
        yield { at: 'need', say: `From ${now} to ${goal}: the wheels need ${needs.join(', ')} digits forward, counted without full rounds.`, vars: {}, wheels: { cells: needs }, steps: { cells: blank }, sorted: { cells: blank } }
        for (let i = 0; i <= n; i++) {
          const left = i ? needs[i - 1] : 0, here = i < n ? needs[i] : 0
          yield { at: i < n ? 'step' : 'close', say: i < n ? `From ${i ? left : 'the 0 in front'} to ${here} is a step of ${steps[i]}${here < left ? `, because ${here} − ${left} + 10 = ${steps[i]}` : ''}.` : `Behind the last wheel it goes back from ${left} to 0: a step of ${steps[i]}.`, vars: { sum: steps.slice(0, i + 1).reduce((a, b) => a + b, 0) }, wheels: { cells: needs, tone: { now: [i - 1, i].filter((k) => k >= 0 && k < n) } }, steps: { cells: steps.map((s, k) => (k <= i ? s : null)), tone: { now: [i] } } }
        }
        yield { at: 'sort', say: `The steps add up to ${sum}. Ups and downs have to cancel out, so ${back === 1 ? 'one step has' : `${back} steps have`} to go down, each by ten less.`, vars: { sum, back }, wheels: { cells: needs }, steps: { cells: steps }, sorted: { cells: sorted } }
        const down = range(stay, sorted.length)
        if (back) yield { at: 'sort', say: `Send the largest ${back === 1 ? 'one' : back} down: ${down.map((k) => `${sorted[k]} becomes ${text(sorted[k] - 10)}`).join(', ')}.`, vars: { sum, back }, sorted: { cells: sorted.map((s, k) => (k < stay ? s : s - 10)), tone: { bad: down } } }
        let total = 0
        for (let k = 0; k < stay; k++) {
          total += sorted[k]
          yield { at: 'add', say: sorted[k] ? `The step of ${sorted[k]} stays up and costs ${moves(sorted[k])}, ${total} so far.` : 'A step of 0 costs nothing: these neighbours turn together.', vars: { sum, back, moves: total }, sorted: { cells: sorted.map((s, j) => (j < stay ? s : s - 10)), tone: { good: range(0, k + 1), bad: down } } }
        }
        yield { at: 'end', say: `Each move takes one up and one down. ${total} up and ${total} down make ${moves(total)}.`, vars: { sum, back, moves: total } }
        return total
      },
      code: {
        python: `
def fewest_moves(now, goal):
    steps, before = [], 0
    for a, b in zip(now, goal):
        need = (int(b) - int(a)) % 10         #@ need
        steps.append((need - before) % 10)    #@ step
        before = need
    steps.append(-before % 10)                #@ close
    steps.sort()                              #@ sort
    back = sum(steps) // 10                   #@ sort
    return sum(steps[:len(steps) - back])     #@ add end
`,
        js: `
function fewestMoves(now, goal) {
  const steps = [];
  let before = 0, sum = 0, moves = 0;
  for (let i = 0; i <= now.length; i++) {
    const need = i < now.length ? (Number(goal[i]) - Number(now[i]) + 10) % 10 : 0;  //@ need
    const step = (need - before + 10) % 10;                                          //@ step close
    steps.push(step);                                                                //@ step close
    sum += step;
    before = need;
  }
  steps.sort((a, b) => a - b);                                                       //@ sort
  const stay = steps.length - sum / 10;                                              //@ sort
  for (let i = 0; i < stay; i++) moves += steps[i];                                  //@ add
  return moves;                                                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestMoves(String now, String goal) {
    int n = now.length(), before = 0, sum = 0, moves = 0;
    int[] steps = new int[n + 1];
    for (int i = 0; i <= n; i++) {
      int need = i < n ? (goal.charAt(i) - now.charAt(i) + 10) % 10 : 0;  //@ need
      steps[i] = (need - before + 10) % 10;                               //@ step close
      sum += steps[i];
      before = need;
    }
    Arrays.sort(steps);                                                   //@ sort
    int stay = n + 1 - sum / 10;                                          //@ sort
    for (int i = 0; i < stay; i++) moves += steps[i];                     //@ add
    return moves;                                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int fewestMoves(const string& now, const string& goal) {
  const int n = now.size();
  int before = 0, sum = 0, moves = 0;
  vector<int> steps(n + 1);
  for (int i = 0; i <= n; i++) {
    int need = i < n ? (goal[i] - now[i] + 10) % 10 : 0;  //@ need
    steps[i] = (need - before + 10) % 10;                 //@ step close
    sum += steps[i];
    before = need;
  }
  sort(steps.begin(), steps.end());                       //@ sort
  int stay = n + 1 - sum / 10;                            //@ sort
  for (int i = 0; i < stay; i++) moves += steps[i];       //@ add
  return moves;                                           //@ end
}
`,
      },
    },
    {
      id: 'count-the-steps',
      name: 'Count how often each step occurs',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk over the wheels, and then ten counters, however long the lock is.',
      idea: [
        'There are only ten different steps, 0 to 9. Sorting them is more than is needed: it is enough to know how often each one occurs.',
        'Go through the counters from 9 down. As long as steps have to go back, take them from the largest ones. All that remain cost their size.',
      ],
      right: 'The counters hold the same steps as the sorted list, only packed by size. Taking from 9 downwards removes exactly the q largest ones, so the same steps stay up and the sum is the same.',
      use: 'For very long locks, or when the digits come in one after the other and cannot be kept.',
      views: { steps: { type: 'row', label: 'step from the left neighbour' }, counts: { type: 'row', label: 'how often each step occurs' } },
      *steps({ now, goal }) {
        const needs = needsOf(now, goal), steps = stepsOf(needs), sum = steps.reduce((a, b) => a + b, 0), count = Array(10).fill(0)
        yield { at: 'begin', say: 'Ten counters, one for each step from 0 to 9.', vars: {}, steps: { cells: steps }, counts: { cells: count } }
        for (const [i, s] of steps.entries()) { count[s]++; yield { at: i < needs.length ? 'count' : 'close', say: i < needs.length ? `Wheel ${i} turns ${s} further than its left neighbour. Counter ${s} goes to ${count[s]}.` : `Back to 0 behind the last wheel is a step of ${s}. Counter ${s} goes to ${count[s]}.`, vars: {}, steps: { cells: steps, tone: { now: [i], gone: range(0, i) } }, counts: { cells: count, tone: { now: [s] } } } }
        let back = sum / 10, total = 0
        yield { at: 'back', say: `All steps add up to ${sum}, so ${back === 1 ? 'one of them has' : `${back} of them have`} to go back.`, vars: { back, moves: total }, steps: { cells: steps }, counts: { cells: count } }
        for (let s = 9; s > 0; s--) {
          const gone = Math.min(back, count[s]), stay = count[s] - gone
          if (!count[s]) continue
          back -= gone; total += s * stay
          yield { at: ['take', ...(stay ? ['add'] : [])], say: `${gone ? `${gone === 1 ? 'One step' : `${gone} steps`} of ${s} ${gone === 1 ? 'goes' : 'go'} back` : `No step has to go back any more`}${stay ? `, ${stay} of size ${s} ${stay === 1 ? 'stays' : 'stay'} up and ${stay === 1 ? 'costs' : 'cost'} ${s * stay}.` : `, to ${text(s - 10)}. That costs nothing, because only steps up are paid.${back ? ` ${back} more ${back === 1 ? 'has' : 'have'} to go back.` : ''}`}`, vars: { back, moves: total }, counts: { cells: count, tone: { [stay ? 'good' : 'bad']: [s] } } }
        }
        yield { at: 'end', say: `All counters are done. The lock needs ${moves(total)}.`, vars: { back, moves: total } }
        return total
      },
      code: {
        python: `
def fewest_moves(now, goal):
    count, before = [0] * 10, 0                 #@ begin
    for a, b in zip(now, goal):
        need = (int(b) - int(a)) % 10
        count[(need - before) % 10] += 1        #@ count
        before = need
    count[-before % 10] += 1                    #@ close
    back = sum(s * count[s] for s in range(10)) // 10  #@ back
    moves = 0
    for s in range(9, 0, -1):
        gone = min(back, count[s])              #@ take
        back -= gone                            #@ take
        moves += s * (count[s] - gone)          #@ add
    return moves                                #@ end
`,
        js: `
function fewestMoves(now, goal) {
  const count = new Array(10).fill(0);                           //@ begin
  let before = 0, sum = 0, moves = 0;
  for (let i = 0; i <= now.length; i++) {
    const need = i < now.length ? (Number(goal[i]) - Number(now[i]) + 10) % 10 : 0;
    const step = (need - before + 10) % 10;
    count[step]++;                                               //@ count close
    sum += step;
    before = need;
  }
  let back = sum / 10;                                           //@ back
  for (let s = 9; s > 0; s--) {
    const gone = Math.min(back, count[s]);                       //@ take
    back -= gone;                                                //@ take
    moves += s * (count[s] - gone);                              //@ add
  }
  return moves;                                                  //@ end
}
`,
        java: `
class Solution {
  static int fewestMoves(String now, String goal) {
    int[] count = new int[10];                                   //@ begin
    int n = now.length(), before = 0, sum = 0, moves = 0;
    for (int i = 0; i <= n; i++) {
      int need = i < n ? (goal.charAt(i) - now.charAt(i) + 10) % 10 : 0;
      int step = (need - before + 10) % 10;
      count[step]++;                                             //@ count close
      sum += step;
      before = need;
    }
    int back = sum / 10;                                         //@ back
    for (int s = 9; s > 0; s--) {
      int gone = Math.min(back, count[s]);                       //@ take
      back -= gone;                                              //@ take
      moves += s * (count[s] - gone);                            //@ add
    }
    return moves;                                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int fewestMoves(const string& now, const string& goal) {
  vector<int> count(10, 0);                                      //@ begin
  const int n = now.size();
  int before = 0, sum = 0, moves = 0;
  for (int i = 0; i <= n; i++) {
    int need = i < n ? (goal[i] - now[i] + 10) % 10 : 0;
    int step = (need - before + 10) % 10;
    count[step]++;                                               //@ count close
    sum += step;
    before = need;
  }
  int back = sum / 10;                                           //@ back
  for (int s = 9; s > 0; s--) {
    int gone = min(back, count[s]);                              //@ take
    back -= gone;                                                //@ take
    moves += s * (count[s] - gone);                              //@ add
  }
  return moves;                                                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Turns each wheel on its own',
      js: `
function fewestMoves(now, goal) {
  let moves = 0;
  for (let i = 0; i < now.length; i++) {
    const need = (Number(goal[i]) - Number(now[i]) + 10) % 10;
    moves += Math.min(need, 10 - need);
  }
  return moves;
}
`,
    },
    {
      name: 'Takes the shorter way for each wheel',
      js: `
function fewestMoves(now, goal) {
  let before = 0, moves = 0;
  for (let i = 0; i < now.length; i++) {
    let need = (Number(goal[i]) - Number(now[i]) + 10) % 10;
    if (need > 5) need -= 10;
    moves += Math.max(0, need - before);
    before = need;
  }
  return moves + Math.max(0, -before);
}
`,
    },
    {
      name: 'Turns only forward',
      js: `
function fewestMoves(now, goal) {
  let before = 0, moves = 0;
  for (let i = 0; i < now.length; i++) {
    const need = (Number(goal[i]) - Number(now[i]) + 10) % 10;
    moves += Math.max(0, need - before);
    before = need;
  }
  return moves;
}
`,
    },
    {
      name: 'Forgets the place behind the last wheel',
      js: `
function fewestMoves(now, goal) {
  const steps = [];
  let before = 0, sum = 0;
  for (let i = 0; i < now.length; i++) {
    const need = (Number(goal[i]) - Number(now[i]) + 10) % 10;
    steps.push((need - before + 10) % 10);
    sum += steps[i];
    before = need;
  }
  steps.sort((a, b) => a - b);
  return steps.slice(0, steps.length - Math.round(sum / 10)).reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Halves the sum of the smaller steps',
      js: `
function fewestMoves(now, goal) {
  let before = 0, sum = 0;
  for (let i = 0; i <= now.length; i++) {
    const need = i < now.length ? (Number(goal[i]) - Number(now[i]) + 10) % 10 : 0;
    const step = (need - before + 10) % 10;
    sum += Math.min(step, 10 - step);
    before = need;
  }
  return Math.ceil(sum / 2);
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting wheel by wheel', text: 'Neighbours that turn in the same direction share their moves. Only what a wheel turns further than the one on its left costs anything new.', wrong: 'Turns each wheel on its own', shows: { now: '2222', goal: '1111' } },
    { title: 'Choosing the shorter way too early', text: '6 forward looks worse than 4 back. But beside wheels that turn 4 forward the longer way is cheaper, because the wheels go most of it together. The choice belongs to the steps, not to the wheels.', wrong: 'Takes the shorter way for each wheel', shows: { now: '0000', goal: '4664' } },
    { title: 'Leaving out the end of the row', text: 'A stretch also has to end somewhere, and the last one may end behind the last wheel. Without the step back to 0 the sum of all steps is no multiple of 10.', wrong: 'Forgets the place behind the last wheel', shows: { now: '3', goal: '8' } },
    { title: 'Making every step as small as it can be', text: 'With each step at its smaller face the ups and downs rarely cancel out. Then there is a wheel whose turn does not end at 0, and the number of moves belongs to no real plan.', wrong: 'Halves the sum of the smaller steps', shows: { now: '0000', goal: '3690' } },
  ],
  questions: [
    { q: 'What is a difference array?', a: 'A list that holds for each place how much it differs from the one before. Adding the same number to a whole stretch changes only two of its entries, the one where the stretch begins and the one right behind it.' },
    { q: 'Why can I send just the largest steps back?', a: 'Each step that goes back lowers the sum by exactly 10, so their number is fixed. It does not matter where in the row they stand, because any up can be joined with any down. So only their size counts.' },
    { q: 'Can the lock need more than one full turn of a wheel?', a: 'Yes. From 00000 to 48284 the wheels turn by 4, 8, 12, 8 and 4 steps, and that takes 12 moves. The third one shows the same digit after 2 steps, but then it takes 14 moves: behind the dip the climb back to 8 has to be paid for again.' },
    { q: 'How do I get the moves themselves and not only their number?', a: 'Walk through the places and keep two lists, open ups and open downs. Whenever one of each is there, join them: a move over the wheels between the two places, forward when the up comes first, back when the down does.' },
  ],
  related: ['add-to-many-ranges', 'fewest-flips-of-k-neighbours'],
}
