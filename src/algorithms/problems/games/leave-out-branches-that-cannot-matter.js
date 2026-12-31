const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const chests = (k) => (k === 1 ? '1 chest' : `${k} chests`)
const coin = (x) => (x === Infinity ? '∞' : String(x))
// The largest full number of chests that is not above n: 1, 2, 4, 8 ...
const full = (n) => 2 ** Math.floor(Math.log2(n))

/* The tree in level order: forks 0 to n − 2, then the n chests. Fork i leads to 2i + 1 and 2i + 2.
   What is known about each place, from the chests in `seen` (null: closed): at least lo and at most hi. */
const shape = (n) => { const level = upTo(2 * n - 1).map((i) => Math.floor(Math.log2(i + 1))); return { kids: level.map((_, i) => (i < n - 1 ? [2 * i + 1, 2 * i + 2] : [])), mia: (i) => level[i] % 2 === 0 } }
function bounds(seen) {
  const n = seen.length, { mia } = shape(n), at = []
  for (let i = 2 * n - 2; i >= 0; i--) {
    if (i >= n - 1) at[i] = seen[i - n + 1] === null ? [0, Infinity] : [seen[i - n + 1], seen[i - n + 1]]
    else { const best = mia(i) ? Math.max : Math.min, [a, b] = [at[2 * i + 1], at[2 * i + 2]]; at[i] = [best(a[0], b[0]), best(a[1], b[1])] }
  }
  return at
}
const words = ([lo, hi]) => (lo === hi ? String(lo) : hi === Infinity ? (lo ? `≥${lo}` : '') : lo ? `${lo} to ${hi}` : `≤${hi}`)
const garden = (seen, tone = {}) => {
  const n = seen.length, { kids, mia } = shape(n), at = bounds(seen)
  return { cells: upTo(2 * n - 1).map((i) => (i >= n - 1 ? seen[i - n + 1] ?? '?' : mia(i) ? 'M' : 'T')), kids, notes: Object.fromEntries(upTo(n - 1).map((i) => [i, words(at[i])]).filter(([, w]) => w)), tone }
}
// All places below i, with i itself
const below = (i, n) => (i >= n - 1 ? [i] : [i, ...below(2 * i + 1, n), ...below(2 * i + 2, n)])
// Contents for which not one chest can be left out: Mia always finds more on the right, Tom always less
const nothingSkipped = (n) => { const out = []; const fill = (lo, hi, mia) => { if (hi - lo === 1) { out.push(lo); return } const mid = (lo + hi) / 2; if (mia) { fill(lo, mid, false); fill(mid, hi, false) } else { fill(mid, hi, true); fill(lo, mid, true) } }; fill(0, n, true); return out }

export default {
  rank: 600,
  title: 'Leave out branches that cannot matter',
  known: ['alpha-beta pruning'],
  also: ['alpha beta cutoff', 'minimax with pruning', 'number of leaves visited by alpha beta', 'game tree search'],
  level: 'medium',
  tags: ['game theory', 'tree', 'recursion', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'Two players choose the way down a tree in turn. Which ends need no look at all, because they cannot change the result any more?',

  task: [
    'In a cellar each corridor forks into two, always equally often, and each way ends at a closed chest. `coins` tells what is in the chests, from left to right, so their number is 1, 2, 4, 8 and so on. Mia chooses the way at the first fork, Tom at the second, then Mia again. She gets the coins from the chest where they end. She wants many, he wants her to get few.',
    'Before they start, a scout has to find out how many coins Mia gets if both choose as well as possible. He takes the chests from left to right and **opens** one only if its content can still change this number. Otherwise he leaves it closed. He does not know how much fits into a chest. It can also be empty.',
    'Return how many chests the scout opens.',
  ],
  call: {
    name: 'chestsOpened',
    takes: { coins: { type: 'int[]', label: 'Coins in the chests', min: 0, max: 9999, least: 1, upTo: 4096, most: 16 } },
    gives: 'int',
    valid: ({ coins }) => (Number.isInteger(Math.log2(coins.length)) ? undefined : `Every corridor forks into two, so the number of chests is 1, 2, 4, 8, 16 and so on. Here there are ${coins.length}.`),
  },
  examples: [
    { in: { coins: [5, 3, 7, 9, 4, 2, 8, 6] }, out: 5, why: 'On the left Mia gets 5. In the right half Tom can hold her down to 4, so she will not go there, whatever is in the 8 and the 6. The 9 stays closed as well: beside the 7 it is too good for Tom to let her come there.' },
    { in: { coins: [9, 13, 7, 4, 14, 19, 5, 12, 10, 16, 2, 17, 6, 1, 8, 18] }, out: 10, why: 'The left half brings Mia 9. Far down on the right Tom can hold her at 6. That is less than the 9 she has for sure since the first fork, so the chest beside the 6 stays closed.' },
    { in: { coins: [1, 2, 3, 4] }, out: 4, why: 'On the left Mia gets 1. On the right Tom would first find a 3, and that is more. So the last chest has to be opened too.' },
  ],
  limits: [
    { is: '1 to 4,096 chests', so: 'That is a cellar with 12 forks one after the other. With random contents the scout opens about 890 of 4,096 chests, in the best order only 127.' },
    { is: '0 to 9,999 coins in a chest', so: 'The scout does not know this limit. For him there is always the chance of a chest with more.' },
  ],
  hints: [
    'Mia has found a way that brings her 5 for sure. At another fork Tom can hold her down to 4. Does it matter what else is behind that fork?',
    'Two numbers are enough on the way down: how much Mia already has for sure, and to how much Tom can already hold her down.',
    'What does it mean for the chests further right if the first number is as large as the second one?',
  ],
  asks: {
    views: { cellar: { type: 'tree', label: 'M: Mia chooses, T: Tom chooses, ?: closed chest' } },
    *steps({ coins }) {
      const n = coins.length, all = garden(coins, {})
      const draw = (say, opened, tone = {}) => ({ say, vars: { opened }, cellar: { ...garden(coins.map((x, i) => (i < opened ? x : null))), tone } })
      yield { say: 'The cellar with all chests open. Mia chooses at the first fork, Tom at the second, Mia at the third. The scout does not see these numbers beforehand.', vars: { opened: 0 }, cellar: { ...all, notes: {} } }
      yield draw('For the scout every chest is closed. He goes from left to right and asks each time: can it still change what Mia gets?', 0, { now: upTo(2 * n - 1).slice(n - 1) })
      yield draw('5 and 3 have to be opened, and the 7 as well. If Mia comes to the fork above the 7, she gets 7 or more. So Tom sends her to the 5.', 3, { now: [4], pair: [1, 3], good: [7] })
      yield { ...draw('The chest beside the 7 cannot change that. With 100 coins in it Tom would only be more careful. It stays closed.', 3, { gone: [10], now: [4], good: [1, 3, 7] }) }
      yield { say: 'The 4 and the 2 are opened. Then the last two stay closed: Mia has 5 on the left, and here Tom can hold her at 4. 5 chests are open, return 5.', vars: { opened: 5 }, cellar: garden(coins.map((x, i) => ([3, 6, 7].includes(i) ? null : x)), { gone: [10, ...below(6, n)], good: [0, 1, 3, 7], now: [2] }) }
    },
  },
  cases: [
    { name: 'One chest and no fork', in: { coins: [7] } },
    { name: 'Two chests', in: { coins: [4, 9] } },
    { name: 'As good is not better', in: { coins: [5, 9, 5, 1] } },
    { name: 'An empty chest settles it for Tom', in: { coins: [0, 9, 3, 4] } },
    { name: 'All chests are equal', in: { coins: [6, 6, 6, 6, 6, 6, 6, 6] } },
    { name: 'Nothing can be left out', in: { coins: nothingSkipped(8) } },
    { name: 'The best ways come first', in: { coins: [8, 7, 12, 11, 4, 3, 9, 10, 2, 1, 14, 13, 6, 5, 15, 16] } },
    { name: 'The bound comes from far above', in: { coins: [11, 15, 5, 10, 20, 12, 2, 16, 1, 6, 17, 14, 9, 4, 7, 18] } },
    { name: 'Full to the brim', in: { coins: [9999, 0, 9999, 9999, 9999, 9999, 1, 9999] } },
  ],
  large: [64, 4096],
  random: (r, n) => ({ coins: n ? r.ints(full(n), 0, 9999) : r.ints(2 ** r.int(0, 4), 0, 20) }),
  worst: (n) => ({ coins: nothingSkipped(full(n)) }),

  approaches: [
    {
      id: 'empty-or-full-of-gold',
      name: 'Try each chest empty and full of gold',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n chests the whole tree with its 2n − 1 places is worked out twice. With 4,096 chests that is 67 million places.',
      idea: [
        'Take the rule at its word. A chest counts if its content can change the result. So pretend: what would Mia get if it were **empty**, and what if it held a **fortune**? If both times the same comes out, everything in between gives the same too.',
        'The result is worked out from the bottom up, as always: at her forks Mia takes the larger number, at his forks Tom takes the smaller one.',
        'And the other closed chests? Leave them aside: if only one way of a fork is known, take that one. That gives the chest its best chance to matter. If it changes nothing even so, it never will.',
      ],
      right: 'What Mia gets never falls when a chest becomes fuller, so empty and full are the two ends of what is possible. A closed way beside ours can only take away influence: at a fork of Mia it may be better than ours, at a fork of Tom it may be worse. If it is left aside, ours has all the influence it can have. So a chest stays closed exactly if it cannot change anything.',
      use: 'To check a faster solution, because it does nothing but follow the rule. For the scout himself it is far too much work.',
      views: { cellar: { type: 'tree', label: 'M: Mia, T: Tom, below: what is known so far' } },
      *steps({ coins }) {
        const n = coins.length, seen = Array(n).fill(null), skipped = []
        let opened = 0
        const { mia } = shape(n)
        const result = (i = 0) => {
          if (i >= n - 1) return seen[i - n + 1]
          const a = result(2 * i + 1), b = result(2 * i + 2)
          return a === null ? b : b === null ? a : mia(i) ? Math.max(a, b) : Math.min(a, b)
        }
        const draw = (at, say, vars = {}, now = []) => ({ at, say, vars: { opened, ...vars }, cellar: garden(seen, { gone: skipped, now }) })
        yield draw('begin', 'All chests are closed. Go from left to right and ask at each one: does it make a difference for Mia whether it is empty or full of gold?')
        for (let i = 0; i < n; i++) {
          seen[i] = 0
          const empty = result()
          seen[i] = Infinity
          const gold = result()
          if (empty === gold) {
            seen[i] = null
            skipped.push(n - 1 + i)
            yield draw(['empty', 'gold', 'skip'], `The next chest: if it is empty, Mia gets ${empty}. If it is full of gold, she gets ${empty} as well. So it cannot matter, and it stays closed.`, { 'if empty': empty, 'if full': coin(gold) }, [n - 1 + i])
          } else {
            seen[i] = coins[i]
            opened++
            yield draw(['empty', 'gold', 'open'], `The next chest: if it is empty, Mia gets ${empty || 'nothing'}. If it is full of gold, she gets ${gold === Infinity ? 'all of it' : gold}. That is a difference, so open it. It holds ${coins[i]}.`, { 'if empty': empty, 'if full': coin(gold) }, [n - 1 + i])
          }
        }
        yield draw('end', `Mia will get ${result()}, and for that ${chests(opened)} had to be opened${skipped.length ? `. ${skipped.length === 1 ? 'One stays' : `${skipped.length} stay`} closed` : ''}. Return ${opened}.`)
        return opened
      },
      code: {
        python: `
def chests_opened(coins):
    n = len(coins)
    seen = [None] * n                                  #@ begin

    def result(lo, hi, mia):
        if hi - lo == 1:
            return seen[lo]
        mid = (lo + hi) // 2
        left = result(lo, mid, not mia)
        right = result(mid, hi, not mia)
        if left is None or right is None:
            return right if left is None else left
        return max(left, right) if mia else min(left, right)

    opened = 0
    for i in range(n):
        seen[i] = 0
        empty = result(0, n, True)                     #@ empty
        seen[i] = float('inf')
        gold = result(0, n, True)                      #@ gold
        if empty == gold:
            seen[i] = None                             #@ skip
        else:
            seen[i] = coins[i]                         #@ open
            opened += 1
    return opened                                      #@ end
`,
        js: `
function chestsOpened(coins) {
  const n = coins.length;
  const seen = Array(n).fill(null);                    //@ begin

  function result(lo, hi, mia) {
    if (hi - lo === 1) return seen[lo];
    const mid = (lo + hi) / 2;
    const left = result(lo, mid, !mia);
    const right = result(mid, hi, !mia);
    if (left === null) return right;
    if (right === null) return left;
    return mia ? Math.max(left, right) : Math.min(left, right);
  }

  let opened = 0;
  for (let i = 0; i < n; i++) {
    seen[i] = 0;
    const empty = result(0, n, true);                  //@ empty
    seen[i] = Infinity;
    const gold = result(0, n, true);                   //@ gold
    if (empty === gold) {
      seen[i] = null;                                  //@ skip
    } else {
      seen[i] = coins[i];                              //@ open
      opened++;
    }
  }
  return opened;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int CLOSED = -1;
  static int[] seen;

  static int result(int lo, int hi, boolean mia) {
    if (hi - lo == 1) return seen[lo];
    int mid = (lo + hi) / 2;
    int left = result(lo, mid, !mia);
    int right = result(mid, hi, !mia);
    if (left == CLOSED) return right;
    if (right == CLOSED) return left;
    return mia ? Math.max(left, right) : Math.min(left, right);
  }

  static int chestsOpened(int[] coins) {
    int n = coins.length;
    seen = new int[n];
    Arrays.fill(seen, CLOSED);                         //@ begin
    int opened = 0;
    for (int i = 0; i < n; i++) {
      seen[i] = 0;
      int empty = result(0, n, true);                  //@ empty
      seen[i] = Integer.MAX_VALUE;
      int gold = result(0, n, true);                   //@ gold
      if (empty == gold) {
        seen[i] = CLOSED;                              //@ skip
      } else {
        seen[i] = coins[i];                            //@ open
        opened++;
      }
    }
    return opened;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

const int CLOSED = -1;

int result(const vector<int>& seen, int lo, int hi, bool mia) {
  if (hi - lo == 1) return seen[lo];
  int mid = (lo + hi) / 2;
  int left = result(seen, lo, mid, !mia);
  int right = result(seen, mid, hi, !mia);
  if (left == CLOSED) return right;
  if (right == CLOSED) return left;
  return mia ? max(left, right) : min(left, right);
}

int chestsOpened(const vector<int>& coins) {
  int n = coins.size(), opened = 0;
  vector<int> seen(n, CLOSED);                         //@ begin
  for (int i = 0; i < n; i++) {
    seen[i] = 0;
    int empty = result(seen, 0, n, true);              //@ empty
    seen[i] = INT_MAX;
    int gold = result(seen, 0, n, true);               //@ gold
    if (empty == gold) {
      seen[i] = CLOSED;                                //@ skip
    } else {
      seen[i] = coins[i];                              //@ open
      opened++;
    }
  }
  return opened;                                       //@ end
}
`,
      },
    },
    {
      id: 'carry-two-bounds',
      name: 'Carry two bounds on the way down',
      time: 'O(n)', space: 'O(log n)',
      cost: 'Each place is visited once at most, and whole branches are left out. Only the open calls of the function are kept, one for each fork on the way.',
      idea: [
        'Go down the left way first, always. On the way carry two numbers. `low` is what Mia already has **for sure** by a way further left. `high` is what Tom can already **hold her down to** by one.',
        'When the left way of a fork is known, one of them may move. At a fork of Mia the result raises `low`, at a fork of Tom it lowers `high`.',
        'As soon as `low` is as large as `high`, the right way of this fork can be left out. For if Tom can hold her at 4 here, and she has 5 for sure elsewhere, she never comes here. And if she would get 7 here, and he can hold her at 5 elsewhere, he never lets her come here. In both cases the rest of this fork plays no part.',
      ],
      right: 'A result further down reaches the first fork only if it is larger than `low` and smaller than `high`. Otherwise one of the two chooses a different way before that. If nothing lies between them, no chest behind this fork can change anything. If there is room between them, a chest can: empty it means `low` or less, full of gold `high` or more. So exactly the right ones are opened.',
      use: 'In programs that play chess, draughts and similar games. The better the order, the more is left out: try the moves first that are probably good.',
      views: { cellar: { type: 'tree', label: 'M: Mia, T: Tom, below: what is known so far' } },
      *steps({ coins }) {
        const n = coins.length, seen = Array(n).fill(null), skipped = [], { mia } = shape(n)
        let opened = 0, ends = [0, Infinity]
        const draw = (at, say, low, high, i, way = []) => ({ at, say, vars: { low, high: coin(high), opened }, cellar: garden(seen, { gone: skipped, kept: way, now: i === undefined ? [] : [i] }) })
        yield draw('begin', 'Mia has nothing for sure yet, so low = 0. Tom cannot hold her down to anything yet, so high = ∞. Go down, and always the left way first.', 0, Infinity)
        function* visit(i, low, high, way) {
          if (i >= n - 1) {
            seen[i - n + 1] = coins[i - n + 1]
            opened++
            yield draw('open', `low is ${low} and high is ${coin(high)}, so there is room between them. Open the chest: ${coins[i - n + 1]}.`, low, high, i, way)
            return coins[i - n + 1]
          }
          const left = yield* visit(2 * i + 1, low, high, [...way, i]), who = mia(i), mark = who ? 'mia' : 'tom', before = who ? low : high
          if (who) low = Math.max(low, left)
          else high = Math.min(high, left)
          const moved = (who ? low : high) !== before
          if (!i) ends = [low, high]
          if (low >= high) {
            skipped.push(...below(2 * i + 2, n))
            const gone = skipped.filter((x) => x >= n - 1 && below(2 * i + 2, n).includes(x)).length
            yield draw([mark, 'skip'], who
              ? `At this fork Mia gets ${left} or more. But Tom can hold her at ${high} on another way, so he does not let her come here. ${gone > 1 ? `${gone} chests stay` : 'The other chest stays'} closed.`
              : `At this fork Tom holds Mia at ${left} or less. But she has ${low} for sure on another way, so she does not come here. ${gone > 1 ? `${gone} chests stay` : 'The other chest stays'} closed.`, low, high, i, way)
            return left
          }
          yield draw([mark, 'right'], who
            ? `The left way of this fork brings Mia ${left}. ${moved ? `She has that for sure now, so low = ${low}` : `She has ${low} for sure already, so low stays`}. Now the right way.`
            : `On the left way of this fork Tom can hold Mia at ${left}. ${moved ? `So high = ${high}` : `He can hold her at ${high} already, so high stays`}. Now the right way.`, low, high, i, way)
          const right = yield* visit(2 * i + 2, low, high, [...way, i]), best = who ? Math.max(left, right) : Math.min(left, right)
          yield draw('better', `Both ways of this fork are done, ${left} and ${right}. ${who ? 'Mia takes the larger' : 'Tom takes the smaller'} one, ${best}.`, low, high, i, way)
          return best
        }
        const value = yield* visit(0, 0, Infinity, [])
        yield draw('end', `Mia gets ${value}. The scout has opened ${opened} of ${chests(n)}. Return ${opened}.`, ...ends)
        return opened
      },
      code: {
        python: `
def chests_opened(coins):
    opened = 0

    def visit(lo, hi, mia, low, high):
        nonlocal opened
        if hi - lo == 1:
            opened += 1                                #@ open
            return coins[lo]
        mid = (lo + hi) // 2
        left = visit(lo, mid, not mia, low, high)
        if mia:
            low = max(low, left)                       #@ mia
        else:
            high = min(high, left)                     #@ tom
        if low >= high:
            return left                                #@ skip
        right = visit(mid, hi, not mia, low, high)     #@ right
        return max(left, right) if mia else min(left, right)   #@ better

    visit(0, len(coins), True, 0, float('inf'))        #@ begin
    return opened                                      #@ end
`,
        js: `
function chestsOpened(coins) {
  let opened = 0;

  function visit(lo, hi, mia, low, high) {
    if (hi - lo === 1) {
      opened++;                                        //@ open
      return coins[lo];
    }
    const mid = (lo + hi) / 2;
    const left = visit(lo, mid, !mia, low, high);
    if (mia) low = Math.max(low, left);                //@ mia
    else high = Math.min(high, left);                  //@ tom
    if (low >= high) return left;                      //@ skip
    const right = visit(mid, hi, !mia, low, high);     //@ right
    return mia ? Math.max(left, right) : Math.min(left, right);   //@ better
  }

  visit(0, coins.length, true, 0, Infinity);           //@ begin
  return opened;                                       //@ end
}
`,
        java: `
class Solution {
  static int[] coins;
  static int opened;

  static int visit(int lo, int hi, boolean mia, int low, int high) {
    if (hi - lo == 1) {
      opened++;                                        //@ open
      return coins[lo];
    }
    int mid = (lo + hi) / 2;
    int left = visit(lo, mid, !mia, low, high);
    if (mia) low = Math.max(low, left);                //@ mia
    else high = Math.min(high, left);                  //@ tom
    if (low >= high) return left;                      //@ skip
    int right = visit(mid, hi, !mia, low, high);       //@ right
    return mia ? Math.max(left, right) : Math.min(left, right);   //@ better
  }

  static int chestsOpened(int[] given) {
    coins = given;
    opened = 0;
    visit(0, coins.length, true, 0, Integer.MAX_VALUE);   //@ begin
    return opened;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int visit(const vector<int>& coins, int& opened, int lo, int hi, bool mia,
          int low, int high) {
  if (hi - lo == 1) {
    opened++;                                          //@ open
    return coins[lo];
  }
  int mid = (lo + hi) / 2;
  int left = visit(coins, opened, lo, mid, !mia, low, high);
  if (mia) low = max(low, left);                       //@ mia
  else high = min(high, left);                         //@ tom
  if (low >= high) return left;                        //@ skip
  int right = visit(coins, opened, mid, hi, !mia, low, high);   //@ right
  return mia ? max(left, right) : min(left, right);    //@ better
}

int chestsOpened(const vector<int>& coins) {
  int opened = 0;
  visit(coins, opened, 0, coins.size(), true, 0, INT_MAX);   //@ begin
  return opened;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Opens every chest',
      js: `
function chestsOpened(coins) {
  return coins.length;
}
`,
    },
    {
      name: 'Compares only with the fork straight above',
      js: `
function chestsOpened(coins) {
  let opened = 0;
  const visit = (lo, hi, mia, above) => {
    if (hi - lo === 1) { opened++; return coins[lo]; }
    const mid = (lo + hi) / 2, left = visit(lo, mid, !mia, null);
    if (above !== null && (mia ? left >= above : left <= above)) return left;
    const right = visit(mid, hi, !mia, left);
    return mia ? Math.max(left, right) : Math.min(left, right);
  };
  visit(0, coins.length, true, null);
  return opened;
}
`,
    },
    {
      name: 'Leaves a branch out only if low is larger than high',
      js: `
function chestsOpened(coins) {
  let opened = 0;
  const visit = (lo, hi, mia, low, high) => {
    if (hi - lo === 1) { opened++; return coins[lo]; }
    const mid = (lo + hi) / 2, left = visit(lo, mid, !mia, low, high);
    if (mia) low = Math.max(low, left);
    else high = Math.min(high, left);
    if (low > high) return left;
    const right = visit(mid, hi, !mia, low, high);
    return mia ? Math.max(left, right) : Math.min(left, right);
  };
  visit(0, coins.length, true, 0, Infinity);
  return opened;
}
`,
    },
    {
      name: 'Leaves out single chests, but never a whole branch',
      js: `
function chestsOpened(coins) {
  let opened = 0;
  const visit = (lo, hi, mia, low, high) => {
    if (hi - lo === 1) { opened++; return coins[lo]; }
    const mid = (lo + hi) / 2, left = visit(lo, mid, !mia, low, high);
    if (mia) low = Math.max(low, left);
    else high = Math.min(high, left);
    if (low >= high && hi - lo === 2) return left;
    const right = visit(mid, hi, !mia, low, high);
    return mia ? Math.max(left, right) : Math.min(left, right);
  };
  visit(0, coins.length, true, 0, Infinity);
  return opened;
}
`,
    },
  ],
  mistakes: [
    { title: 'Opening everything to be on the safe side', text: 'The number for Mia comes out right that way too. But the point is that a chest can be left out without any risk: not because it is probably bad, but because no content at all could change the result.', wrong: 'Opens every chest', shows: { coins: [5, 9, 4, 1] } },
    { title: 'Keeping only the bound from the last fork', text: 'What Mia has for sure at the first fork holds in the whole cellar, not only one fork further down. So hand both numbers down unchanged, and move only one of them at each fork.', wrong: 'Compares only with the fork straight above', shows: { coins: [9, 13, 7, 4, 14, 19, 5, 12, 10, 16, 2, 17, 6, 1, 8, 18] } },
    { title: 'Going on when both are equal', text: 'If Mia has 5 for sure and Tom can hold her at 5 here, this fork can bring her 5 at most. That is no gain. So equal numbers are enough to leave out the rest.', wrong: 'Leaves a branch out only if low is larger than high', shows: { coins: [5, 9, 5, 1] } },
    { title: 'Testing only at the last forks', text: 'The largest saving is further up, where a whole branch falls away at once. So the test belongs after the left way of every fork, not only where two chests follow.', wrong: 'Leaves out single chests, but never a whole branch', shows: { coins: [5, 3, 7, 9, 4, 2, 8, 6] } },
  ],
  questions: [
    { q: 'Is the result still exact, although so much is left out?', a: 'At the first fork yes. At other forks the scout often knows only a bound, such as 7 or more. That is enough there, because the fork above would not choose this way for any number from 7 on.' },
    { q: 'How much can be left out at best?', a: 'If the better way comes first everywhere, about 2 · √n chests are enough: 7 of 16, 63 of 1,024 and 127 of 4,096. So with the same work one can look about twice as many moves ahead.' },
    { q: 'Can it happen that nothing is left out?', a: 'Yes. If at every fork the better way is the second one, each chest brings something new. That is why programs for board games put much effort into guessing the best move first.' },
    { q: 'What if the scout knew that no chest holds more than 100 coins?', a: 'Then begin with high = 100. As soon as Mia has 100 for sure, everything else can be left out. Such knowledge about the largest and the smallest result saves work in many games.' },
    { q: 'Does it matter that every corridor forks into two?', a: 'No. With more ways at a fork, go through them one after the other and test after each one whether low has reached high. The rest of the ways is left out then. Ways of different length do no harm either.' },
  ],
  related: ['value-of-a-game-tree', 'best-move-in-noughts-and-crosses'],
}
