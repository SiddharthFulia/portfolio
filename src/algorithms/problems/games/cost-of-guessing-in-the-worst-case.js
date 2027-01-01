const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const from1 = (n) => upTo(n).map((i) => i + 1)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const few = (xs) => (xs.length > 6 ? `${xs.slice(0, 5).join(', ')} and so on` : spoken(xs))
const pay = (k) => (k === 1 ? '1 coin' : `${k} coins`)
const side = (lo, hi, coins) => (lo > hi ? 'is not possible' : lo === hi ? `leaves only the ${lo}, for free` : `leaves ${lo} to ${hi}, for ${coins}`)
// cost[lo][hi]: coins that are enough if the number is one of lo to hi
function costsOf(n) {
  const cost = upTo(n + 2).map(() => Array(n + 2).fill(0))
  for (let size = 2; size <= n; size++) for (let lo = 1; lo + size - 1 <= n; lo++) {
    const hi = lo + size - 1
    cost[lo][hi] = Math.min(...upTo(size).map((i) => lo + i + Math.max(cost[lo][lo + i - 1], cost[lo + i + 1][hi])))
  }
  return cost
}
// If several first guesses are equally good, take the highest one
const bestGuess = (cost, lo, hi) => upTo(hi - lo + 1).map((i) => hi - i).find((x) => x + Math.max(cost[lo][x - 1], cost[x + 1][hi]) === cost[lo][hi])
// The table of all ranges: row = lowest number, column = highest number
const table = (n, text, tone = {}) => ({ rows: from1(n).map((lo) => from1(n).map((hi) => (hi < lo ? '' : text(lo, hi) ?? ''))), left: from1(n), top: from1(n), tone: { gone: from1(n).flatMap((lo) => from1(lo - 1).map((hi) => [lo - 1, hi - 1])), ...tone } })
const at = (lo, hi) => [lo - 1, hi - 1]
// The guesses for a single number: naming it is free
const ONE = { rows: [[''], [''], [0]], top: [1], left: ['left', 'right', 'in all'] }

export default {
  rank: 601,
  title: 'Cost of guessing in the worst case',
  known: ['guess the number, higher or lower'],
  also: ['guess number higher or lower ii', 'minimum money to guarantee a win', 'guessing game with cost', 'minimax interval dp'],
  level: 'medium',
  sections: ['dp-advanced'],
  tags: ['game theory', 'dynamic programming', 'sliding window', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'Every wrong guess costs as many coins as the number you named. How many coins are enough, whatever the secret number is?',

  task: [
    'At a fair a man behind a curtain has written down a secret number from 1 to `n`. You name a number. If it is the right one, the game is over and you pay nothing more. If it is wrong, you pay as many coins as the number you named, and he tells you whether the secret one is higher or lower. Then you name the next one.',
    'You want to put enough coins into your pocket before you begin, so that you can go on until the end even with the worst luck. You guess as cleverly as you can. Return the smallest number of coins that is always enough.',
  ],
  call: {
    name: 'coinsNeeded',
    takes: { n: { type: 'int', label: 'Largest number', min: 1, max: 300, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 5 }, out: 6, why: 'Begin with 4. If the number is lower, name 2, and after that you know it: 4 + 2 = 6. If you begin with 3 and it is higher, you pay 3 and then 4.' },
    { in: { n: 10 }, out: 16, why: 'Only a beginning with 7 gets along with 16. If the number is higher, 9 comes next. If it is lower, 8 coins are enough for 1 to 6.' },
    { in: { n: 2 }, out: 1, why: 'Name the 1. If it is wrong, it has to be the 2, and naming the right number costs nothing.' },
    { in: { n: 1 }, out: 0, why: 'There is only one number, and the right one is free.' },
  ],
  limits: [
    { is: '1 to 300 numbers', so: 'All ways of guessing are far too many. But after each answer the numbers that are left are a range such as 3 to 8, and there are only 45,150 of these.' },
  ],
  hints: [
    'Work out by hand what 2, 3 and 4 numbers cost. With 3 numbers one guess is enough: which one?',
    'You name x. The man answers what is worse for you. What do you pay all in all, if you know the cost of both sides?',
    'Does it make a difference whether 1 to 3 are left or 7 to 9? So what do you need to know about the numbers that are left?',
  ],
  asks: {
    views: { numbers: { type: 'row', label: 'numbers that are still possible', index: false } },
    *steps({ n }) {
      const draw = (say, paid, tone = {}) => ({ say, vars: { paid }, numbers: { cells: from1(n), tone } })
      yield draw('The secret number is one of 1 to 5. You name one. If it is wrong, you pay that many coins and hear: higher or lower.', 0)
      yield draw('Say you name 3, and the answer is: higher. That costs 3 coins, and 4 and 5 are left.', 3, { bad: [2], gone: [0, 1] })
      yield draw('Now you name 4. If you are unlucky, it is the 5, and you pay 4 more. That makes 7. The 5 itself is free, because it is right.', 7, { bad: [2, 3], good: [4], gone: [0, 1] })
      yield draw('Begin with 4 instead. If the number is lower, name 2, and then you know it: 4 + 2 = 6 coins. If it is higher, it can only be the 5.', 6, { bad: [1, 3], pair: [0, 2, 4] })
      yield draw('So 6 coins are enough, whatever the number is. No other way of guessing gets along with fewer. Return 6.', 6, { good: [3] })
    },
  },
  cases: [
    { name: 'Three numbers, one guess', in: { n: 3 } },
    { name: 'The middle is no longer best', in: { n: 4 } },
    { name: 'Six numbers', in: { n: 6 } },
    { name: 'Seven numbers', in: { n: 7 } },
    { name: 'Eight numbers', in: { n: 8 } },
    { name: 'The first step of three', in: { n: 12 } },
    { name: 'Thirteen numbers', in: { n: 13 } },
  ],
  large: [40, 300],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.int(1, 10) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'try-every-first-guess',
      name: 'Try every first guess',
      time: 'O(3ⁿ)', space: 'O(n)',
      cost: 'Each number more makes it three times as much work. For 5 numbers the function is called 135 times, for 10 numbers 32,805 times, and for 20 almost two billion times.',
      idea: [
        'After each answer the numbers that are left form a range from `lo` to `hi`. If only one is left, you know it, and it costs nothing.',
        'Otherwise try each number x of the range as the next guess. It costs x coins. Then either the lower part is left or the upper part. You cannot choose which: think of a mean man who gives the answer that is **dearer** for you. So x costs `x + the larger one of both sides`.',
        'But the guess is yours. So take the x for which this sum is **smallest**. What the two sides cost is the same question for a shorter range.',
      ],
      right: 'The coins have to be enough for each answer, so the dearer side counts. With this many coins both sides can be finished, because they have been worked out in the same way. And as every first guess is tried, no cheaper beginning is missed. Each guess makes the range shorter, so it comes to an end.',
      use: 'For up to about 15 numbers. It is the rule itself, written down as a program.',
      views: { numbers: { type: 'row', label: 'numbers that are still possible', index: false }, looks: { type: 'grid', label: 'times looked at: from (row) to (column)' } },
      *steps({ n }) {
        const cost = costsOf(n), looks = new Map(), key = (lo, hi) => lo * 1000 + hi, known = new Set(), done = []
        const inside = (lo, hi, times = 1) => { if (lo >= hi) return times; let sum = times; looks.set(key(lo, hi), (looks.get(key(lo, hi)) ?? 0) + times); for (let x = lo; x <= hi; x++) sum += inside(lo, x - 1, times) + inside(x + 1, hi, times); return sum }
        const calls = (size) => (size < 2 ? 1 : 5 * 3 ** (size - 2))
        let total = 0
        const draw = (where, say, lo, hi, best) => ({ at: where, say, vars: { lo, hi }, numbers: { cells: from1(n), tone: { gone: from1(n).filter((x) => x < lo || x > hi).map((x) => x - 1), good: best ? [best - 1] : [] } }, looks: table(n, (a, b) => looks.get(key(a, b)), { good: done.map(([a, b]) => at(a, b)), now: lo < hi ? [at(lo, hi)] : [] }) })
        yield draw('begin', `How many coins are enough for 1 to ${n}? Try each first guess, and work out both sides for it, down to the ranges with a single number.`, 1, n)
        function* visit(lo, hi) {
          if (known.has(key(lo, hi))) {
            inside(lo, hi)
            if (n <= 5) yield draw('try', `${lo} to ${hi} comes up again, and it costs ${cost[lo][hi]}. The program does not remember that, and needs ${calls(hi - lo + 1)} calls once more.`, lo, hi)
            return
          }
          looks.set(key(lo, hi), (looks.get(key(lo, hi)) ?? 0) + 1)
          for (let x = lo; x <= hi; x++) {
            if (lo < x - 1) yield* visit(lo, x - 1)
            if (x + 1 < hi) yield* visit(x + 1, hi)
          }
          known.add(key(lo, hi))
          done.push([lo, hi])
          const sums = upTo(hi - lo + 1).map((i) => lo + i + Math.max(cost[lo][lo + i - 1], cost[lo + i + 1][hi])), best = bestGuess(cost, lo, hi)
          yield draw(['try', 'best'], hi - lo === 1 ? `${lo} to ${hi}: name ${lo}. If it is wrong, it is ${hi}. So ${pay(lo)} ${lo > 1 ? 'are' : 'is'} enough.` : `${lo} to ${hi}: the first guess ${few(upTo(sums.length).map((i) => lo + i))} costs ${few(sums)} in the worst case. So name ${best}, and ${pay(cost[lo][hi])} ${cost[lo][hi] > 1 ? 'are' : 'is'} enough.`, lo, hi, best)
        }
        if (n > 1) yield* visit(1, n)
        total = calls(n)
        yield draw(n > 1 ? 'begin' : ['begin', 'sure'], n > 1 ? `1 to ${n} costs ${cost[1][n]}, so return ${cost[1][n]}. That took ${total} calls, and there ${known.size > 1 ? `are only ${known.size} different ranges` : 'is only 1 range'} with more than one number.` : 'There is only one number, and naming it is free. Return 0.', 1, n)
        return cost[1][n]
      },
      code: {
        python: `
def coins_needed(n):
    def cost(lo, hi):
        if lo >= hi:
            return 0                                   #@ sure
        best = float('inf')
        for x in range(lo, hi + 1):
            worse = max(cost(lo, x - 1), cost(x + 1, hi))   #@ try
            best = min(best, x + worse)                #@ best
        return best

    return cost(1, n)                                  #@ begin
`,
        js: `
function coinsNeeded(n) {
  function cost(lo, hi) {
    if (lo >= hi) return 0;                            //@ sure
    let best = Infinity;
    for (let x = lo; x <= hi; x++) {
      const worse = Math.max(cost(lo, x - 1), cost(x + 1, hi));   //@ try
      best = Math.min(best, x + worse);                //@ best
    }
    return best;
  }

  return cost(1, n);                                   //@ begin
}
`,
        java: `
class Solution {
  static int coinsNeeded(int n) {
    return cost(1, n);                                 //@ begin
  }

  static int cost(int lo, int hi) {
    if (lo >= hi) return 0;                            //@ sure
    int best = Integer.MAX_VALUE;
    for (int x = lo; x <= hi; x++) {
      int worse = Math.max(cost(lo, x - 1), cost(x + 1, hi));   //@ try
      best = Math.min(best, x + worse);                //@ best
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
using namespace std;

int cost(int lo, int hi) {
  if (lo >= hi) return 0;                              //@ sure
  int best = INT_MAX;
  for (int x = lo; x <= hi; x++) {
    int worse = max(cost(lo, x - 1), cost(x + 1, hi));   //@ try
    best = min(best, x + worse);                       //@ best
  }
  return best;
}

int coinsNeeded(int n) {
  return cost(1, n);                                   //@ begin
}
`,
      },
    },
    {
      id: 'short-ranges-first',
      name: 'Work out the short ranges first',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are about n²/2 ranges, and for each one every number in it is tried as a guess. For 300 numbers that is about 4.5 million guesses.',
      idea: [
        'A range is fixed by its lowest and its highest number. So there are few of them, and a table has room for all: row `lo`, column `hi`.',
        'Both sides of a guess are shorter than the range itself. So fill in all ranges with 2 numbers first, then those with 3, and so on. Then both sides can be looked up for every guess.',
        'Look at the two rows for left and right while x moves to the right: the left side becomes dearer, the right side cheaper. The numbers above are dearer than those below, so the right side has to be shorter. That is why the best guess lies above the middle for long ranges.',
      ],
      right: 'It is the same rule as before, and each range is worked out once. When its turn comes, all shorter ranges are in the table. The ranges with one number or none cost 0, and the table begins with these zeros.',
      use: 'The usual way for a few hundred numbers. It shows how to deal with all games in which a range falls into two parts.',
      views: { cost: { type: 'grid', label: 'coins: from (row) to (column)' }, guess: { type: 'grid', label: 'top: the guess, below: what it leads to' } },
      *steps({ n }) {
        const cost = costsOf(n), done = new Set(from1(n).map((x) => x * 1000 + x))
        const draw = (where, say, vars, tone = {}, guess = ONE) => ({ at: where, say, vars, cost: table(n, (a, b) => (done.has(a * 1000 + b) ? cost[a][b] : ''), tone), guess })
        let last = ONE
        yield draw('begin', 'A single number costs nothing, because you know it. These zeros are the start. Now come the ranges with two numbers, then three, and so on.', { size: 1 }, { now: from1(n).map((x) => at(x, x)) })
        for (let size = 2; size <= n; size++) for (let lo = 1; lo + size - 1 <= n; lo++) {
          const hi = lo + size - 1, xs = upTo(size).map((i) => lo + i), left = xs.map((x) => cost[lo][x - 1]), right = xs.map((x) => cost[x + 1][hi]), sums = xs.map((x, i) => x + Math.max(left[i], right[i])), x = bestGuess(cost, lo, hi), i = x - lo
          done.add(lo * 1000 + hi)
          const sides = [...(x - 1 >= lo ? [at(lo, x - 1)] : []), ...(x + 1 <= hi ? [at(x + 1, hi)] : [])]
          last = { rows: [left, right, sums], top: xs, left: ['left', 'right', 'in all'], tone: { pair: xs.map((_, k) => [left[k] > right[k] ? 0 : 1, k]).filter(([r, k]) => [left, right][r][k] > 0), good: [[2, i]] } }
          yield draw(['try', 'best'], size === 2 ? `${lo} to ${hi}: name ${lo}, and if it is wrong, you know that it is ${hi}. That costs ${lo}.` : `${lo} to ${hi}: name ${x}. Lower ${side(lo, x - 1, left[i])}, higher ${side(x + 1, hi, right[i])}. That is ${x} + ${Math.max(left[i], right[i])} = ${sums[i]} in the worst case, and no other guess is cheaper.`, { size, lo, hi, x }, { pair: sides, now: [at(lo, hi)] }, last)
        }
        yield draw('end', `1 to ${n} is the whole range. It costs ${cost[1][n]}, so return ${cost[1][n]}.`, { size: n, lo: 1, hi: n, x: bestGuess(cost, 1, n) }, { good: [at(1, n)] }, last)
        return cost[1][n]
      },
      code: {
        python: `
def coins_needed(n):
    cost = [[0] * (n + 2) for _ in range(n + 2)]       #@ begin
    for size in range(2, n + 1):
        for lo in range(1, n - size + 2):
            hi = lo + size - 1
            best = float('inf')
            for x in range(lo, hi + 1):
                worse = max(cost[lo][x - 1], cost[x + 1][hi])   #@ try
                best = min(best, x + worse)            #@ try
            cost[lo][hi] = best                        #@ best
    return cost[1][n]                                  #@ end
`,
        js: `
function coinsNeeded(n) {
  const cost = Array.from({ length: n + 2 }, () => Array(n + 2).fill(0));   //@ begin
  for (let size = 2; size <= n; size++) {
    for (let lo = 1; lo + size - 1 <= n; lo++) {
      const hi = lo + size - 1;
      let best = Infinity;
      for (let x = lo; x <= hi; x++) {
        const worse = Math.max(cost[lo][x - 1], cost[x + 1][hi]);   //@ try
        best = Math.min(best, x + worse);              //@ try
      }
      cost[lo][hi] = best;                             //@ best
    }
  }
  return cost[1][n];                                   //@ end
}
`,
        java: `
class Solution {
  static int coinsNeeded(int n) {
    int[][] cost = new int[n + 2][n + 2];              //@ begin
    for (int size = 2; size <= n; size++) {
      for (int lo = 1; lo + size - 1 <= n; lo++) {
        int hi = lo + size - 1;
        int best = Integer.MAX_VALUE;
        for (int x = lo; x <= hi; x++) {
          int worse = Math.max(cost[lo][x - 1], cost[x + 1][hi]);   //@ try
          best = Math.min(best, x + worse);            //@ try
        }
        cost[lo][hi] = best;                           //@ best
      }
    }
    return cost[1][n];                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int coinsNeeded(int n) {
  vector<vector<int>> cost(n + 2, vector<int>(n + 2, 0));   //@ begin
  for (int size = 2; size <= n; size++) {
    for (int lo = 1; lo + size - 1 <= n; lo++) {
      int hi = lo + size - 1;
      int best = INT_MAX;
      for (int x = lo; x <= hi; x++) {
        int worse = max(cost[lo][x - 1], cost[x + 1][hi]);   //@ try
        best = min(best, x + worse);                   //@ try
      }
      cost[lo][hi] = best;                             //@ best
    }
  }
  return cost[1][n];                                   //@ end
}
`,
      },
    },
    {
      id: 'follow-the-turning-point',
      name: 'Follow the turning point',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'For each upper end every number comes into the queue once and leaves it once at most, and the turning point only moves down. So each range costs a few steps on average.',
      idea: [
        'Move the guess x from the lowest number to the highest. The left side becomes dearer, the right side cheaper. Call the first x whose left side costs at least as much as its right side the **turning point**. Above it the left side decides, and it only gets dearer. So of all these guesses only the turning point itself is worth a look.',
        'Below the turning point the right side decides, and a guess costs `x + right side`. The right side reaches from x + 1 to `hi`. It does not matter where the range **begins**.',
        'So keep `hi` fixed and let the range grow downwards. Each time one number joins at the lower end, and the turning point moves down or stays. The guesses in between wait in a queue. A new one throws out all behind which are no cheaper. Those that the turning point has reached leave at the front. Then the cheapest one stands in front.',
      ],
      right: 'If the range grows downwards, each left side gets dearer or stays, and the right sides do not change. So the turning point never moves up, and what has left at the front is not needed again. A guess that was thrown out had a cheaper or equal one below it, which stays in the queue longer. So the smaller one of the front and the turning point is the cheapest guess.',
      use: 'For many numbers, if the table still fits into memory. The same thought helps wherever one side rises and the other falls.',
      views: { cost: { type: 'grid', label: 'coins: from (row) to (column)' }, guess: { type: 'grid', label: 'top: the guess, below: what it leads to' } },
      *steps({ n }) {
        const cost = costsOf(n), done = new Set(from1(n).map((x) => x * 1000 + x))
        let last = ONE, point = 1
        const draw = (where, say, vars, tone = {}, guess = ONE) => ({ at: where, say, vars, cost: table(n, (a, b) => (done.has(a * 1000 + b) ? cost[a][b] : ''), tone), guess })
        yield draw('begin', 'A single number costs nothing. Fill the table column by column: keep the highest number hi, and let the range grow downwards.', { hi: 1 }, { now: from1(n).map((x) => at(x, x)) })
        for (let hi = 2; hi <= n; hi++) {
          let turn = hi
          const wait = [], price = (x) => x + cost[x + 1][hi]
          for (let lo = hi - 1; lo >= 1; lo--) {
            const out = []
            while (wait.length && price(wait.at(-1)) >= price(lo)) out.push(wait.pop())
            wait.push(lo)
            const before = turn
            while (turn > lo && cost[lo][turn - 2] >= cost[turn][hi]) turn--
            while (wait.length && wait[0] >= turn) wait.shift()
            const own = turn + cost[lo][turn - 1], xs = upTo(hi - lo + 1).map((i) => lo + i), front = wait.length ? wait[0] : null, best = front !== null && price(front) < own ? front : turn
            done.add(lo * 1000 + hi)
            point = turn
            const text = hi - lo === 1 ? `${lo} to ${hi}: on both sides of ${lo} nothing is left to pay. So ${lo} is the turning point, and it costs ${lo}.`
              : `${lo} to ${hi}: ${turn < before ? `the turning point moves down to ${turn}. There` : `at the turning point ${turn}`} the left side costs ${cost[lo][turn - 1]}, the right side ${cost[turn + 1][hi]}: ${turn} + ${cost[lo][turn - 1]} = ${own}. ${front === null ? 'No guess below it is waiting' : `Below it the cheapest guess is ${front}, for ${price(front)}`}. Write ${cost[lo][hi]}.`
            last = {
              rows: [xs.map((x) => cost[lo][x - 1]), xs.map((x) => cost[x + 1][hi]), xs.map((x) => (x === turn ? own : wait.includes(x) ? price(x) : ''))], top: xs, left: ['left', 'right', 'in all'],
              tone: { gone: xs.flatMap((x, i) => (x === turn || wait.includes(x) ? [] : [[0, i], [1, i], [2, i]])), now: [[0, turn - lo]], pair: wait.map((x) => [1, x - lo]), good: [[2, best - lo]] },
            }
            yield draw(['join', 'turn', 'best'], text, { lo, hi, turn }, { now: [at(lo, hi)] }, last)
          }
        }
        yield draw('end', `The cell for 1 to ${n} holds ${cost[1][n]}. Return ${cost[1][n]}.`, { hi: n, lo: 1, turn: point }, { good: [at(1, n)] }, last)
        return cost[1][n]
      },
      code: {
        python: `
from collections import deque

def coins_needed(n):
    cost = [[0] * (n + 2) for _ in range(n + 2)]       #@ begin
    for hi in range(2, n + 1):
        turn = hi
        wait = deque()
        for lo in range(hi - 1, 0, -1):
            price = lo + cost[lo + 1][hi]
            while wait and wait[-1][1] >= price:
                wait.pop()
            wait.append((lo, price))                   #@ join
            while turn > lo and cost[lo][turn - 2] >= cost[turn][hi]:   #@ turn
                turn -= 1                              #@ turn
            while wait and wait[0][0] >= turn:
                wait.popleft()
            cheapest = wait[0][1] if wait else float('inf')
            cost[lo][hi] = min(cheapest, turn + cost[lo][turn - 1])   #@ best
    return cost[1][n]                                  #@ end
`,
        js: `
function coinsNeeded(n) {
  const cost = Array.from({ length: n + 2 }, () => Array(n + 2).fill(0));   //@ begin
  for (let hi = 2; hi <= n; hi++) {
    const wait = [], price = (x) => x + cost[x + 1][hi];
    let turn = hi, front = 0;
    for (let lo = hi - 1; lo >= 1; lo--) {
      while (wait.length > front && price(wait[wait.length - 1]) >= price(lo)) wait.pop();
      wait.push(lo);                                   //@ join
      while (turn > lo && cost[lo][turn - 2] >= cost[turn][hi]) turn--;   //@ turn
      while (front < wait.length && wait[front] >= turn) front++;
      const cheapest = front < wait.length ? price(wait[front]) : Infinity;
      cost[lo][hi] = Math.min(cheapest, turn + cost[lo][turn - 1]);   //@ best
    }
  }
  return cost[1][n];                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int coinsNeeded(int n) {
    int[][] cost = new int[n + 2][n + 2];              //@ begin
    for (int hi = 2; hi <= n; hi++) {
      int turn = hi;
      Deque<int[]> wait = new ArrayDeque<>();
      for (int lo = hi - 1; lo >= 1; lo--) {
        int price = lo + cost[lo + 1][hi];
        while (!wait.isEmpty() && wait.peekLast()[1] >= price) wait.pollLast();
        wait.addLast(new int[] {lo, price});           //@ join
        while (turn > lo && cost[lo][turn - 2] >= cost[turn][hi]) turn--;   //@ turn
        while (!wait.isEmpty() && wait.peekFirst()[0] >= turn) wait.pollFirst();
        int cheapest = wait.isEmpty() ? Integer.MAX_VALUE : wait.peekFirst()[1];
        cost[lo][hi] = Math.min(cheapest, turn + cost[lo][turn - 1]);   //@ best
      }
    }
    return cost[1][n];                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <deque>
#include <vector>
using namespace std;

int coinsNeeded(int n) {
  vector<vector<int>> cost(n + 2, vector<int>(n + 2, 0));   //@ begin
  for (int hi = 2; hi <= n; hi++) {
    int turn = hi;
    deque<pair<int, int>> wait;
    for (int lo = hi - 1; lo >= 1; lo--) {
      int price = lo + cost[lo + 1][hi];
      while (!wait.empty() && wait.back().second >= price) wait.pop_back();
      wait.push_back({lo, price});                     //@ join
      while (turn > lo && cost[lo][turn - 2] >= cost[turn][hi]) turn--;   //@ turn
      while (!wait.empty() && wait.front().first >= turn) wait.pop_front();
      int cheapest = wait.empty() ? INT_MAX : wait.front().second;
      cost[lo][hi] = min(cheapest, turn + cost[lo][turn - 1]);   //@ best
    }
  }
  return cost[1][n];                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always guesses the middle',
      js: `
function coinsNeeded(n) {
  const cost = (lo, hi) => {
    if (lo >= hi) return 0;
    const mid = Math.floor((lo + hi) / 2);
    return mid + Math.max(cost(lo, mid - 1), cost(mid + 1, hi));
  };
  return cost(1, n);
}
`,
    },
    {
      name: 'Works down from the top in steps of two',
      js: `
function coinsNeeded(n) {
  let coins = 0;
  for (let x = n - 1; x > 0; x -= 2) coins += x;
  return coins;
}
`,
    },
    {
      name: 'Hopes for the cheaper answer',
      js: `
function coinsNeeded(n) {
  const cost = Array.from({ length: n + 2 }, () => Array(n + 2).fill(0));
  for (let size = 2; size <= n; size++) {
    for (let lo = 1; lo + size - 1 <= n; lo++) {
      const hi = lo + size - 1;
      cost[lo][hi] = Infinity;
      for (let x = lo; x <= hi; x++) cost[lo][hi] = Math.min(cost[lo][hi], x + Math.min(cost[lo][x - 1], cost[x + 1][hi]));
    }
  }
  return cost[1][n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Guessing in the middle', text: 'Halving needs the fewest guesses, but here the guesses do not cost the same. The upper half is dearer than the lower one, so it should be shorter. With 4 numbers the middle, 2, costs up to 5 coins, and beginning with 3 costs 4.', wrong: 'Always guesses the middle', shows: { n: 4 } },
    { title: 'Trusting a pattern of small numbers', text: 'Up to 5 it is enough to begin one below the top and to go down in steps of two. With 6 numbers that costs 5 + 3 + 1 = 9, although 8 are enough: 3 first, then 5.', wrong: 'Works down from the top in steps of two', shows: { n: 6 } },
    { title: 'Paying for the last number', text: 'If only one number is left, you know it, and naming it is free. So a range with one number costs 0, not the number itself.' },
    { title: 'Counting on luck', text: 'The coins have to be enough in every case. So of the two sides the dearer one counts. Only the guess is your choice, the answer is not.', wrong: 'Hopes for the cheaper answer', shows: { n: 5 } },
  ],
  questions: [
    { q: 'What makes this a game for two?', a: 'Imagine that the man has written nothing down and answers each time as it is worst for you, as long as it fits his earlier answers. You choose the smallest cost, he the largest, in turn. The coins you need are the result of this game.' },
    { q: 'What if every guess costs the same?', a: 'Then the middle is right, and about log₂(n) guesses are enough. That is binary search. What makes the difference here is that a high number costs more than a low one.' },
    { q: 'How do I find out what to name first?', a: 'Keep the best x for each range, not only its cost. Begin with the one for 1 to n, and after each answer look up the one for the range that is left. With 10 numbers that is 7, then 9 if it is higher and 3 if it is lower.' },
    { q: 'What would the average cost be, instead of the worst?', a: 'Then both sides count, each one with the chance that the number lies there. Instead of the larger side take the sum of both, weighted. The table stays the same, but the best guesses are different ones.' },
    { q: 'Is it enough to store the cost for each length?', a: 'No. 1 to 3 costs 2 coins, but 7 to 9 costs 8, although both have three numbers. So lowest and highest number are both needed.' },
  ],
  related: ['from-which-floor-does-it-break', 'cheapest-order-to-multiply-tables', 'value-of-a-game-tree'],
}
