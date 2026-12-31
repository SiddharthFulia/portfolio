const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) || 0
const name = (p) => `(${p[0]}, ${p[1]})`
const between = (a, b, p) => (p[0] - a[0]) * (p[0] - b[0]) <= 0 && (p[1] - a[1]) * (p[1] - b[1]) <= 0
function meet(a, b, c, d) {
  const [s, t, u, v] = [turn(a, b, c), turn(a, b, d), turn(c, d, a), turn(c, d, b)].map(Math.sign)
  return (s !== t && u !== v) || (!s && between(a, b, c)) || (!t && between(a, b, d)) || (!u && between(c, d, a)) || (!v && between(c, d, b))
}
// Two pieces that share the hook s and end at u and v lie on each other if they leave it in one direction
const doubled = (s, u, v) => turn(s, u, v) === 0 && (u[0] - s[0]) * (v[0] - s[0]) + (u[1] - s[1]) * (v[1] - s[1]) > 0
function isClean(q) {
  const n = q.length
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n]
    if (doubled(b, a, q[(i + 2) % n])) return false
    for (let j = i + 2; j < n; j++) if ((j + 1) % n !== i && meet(a, b, q[j], q[(j + 1) % n])) return false
  }
  return true
}
const before = (hooks) => (i, j) => hooks[i][0] - hooks[j][0] || hooks[i][1] - hooks[j][1]
// The chain so far as lines, closed or still open
const chain = (order, closed, look = 'good') => [...order.slice(1).map((b, k) => [order[k], b, look]), ...(closed ? [[order.at(-1), order[0], look]] : [])]
const has = (lines, a, b) => lines.some(([i, j]) => (i === a && j === b) || (i === b && j === a))
const VIEWS = { hall: { type: 'plane', label: 'the hooks in the ceiling and the chain' }, order: { type: 'items', label: 'hook indices in the order of the chain' } }

export default {
  rank: 663,
  title: 'Draw a closed line through all points',
  known: ['simple polygon', 'polar angle sort'],
  also: ['simple polygonization', 'connect points without crossing', 'polygon through given points', 'star-shaped polygon'],
  level: 'medium',
  tags: ['geometry', 'sorting', 'maths'],
  topics: ['convex-hull', 'sorting'],
  about: 'Connect scattered points to one closed line that nowhere crosses or touches itself, by sorting them around a corner.',

  task: [
    'Hooks are screwed into the ceiling of a hall, at the places `hooks`, each `[x, y]`. A chain of lights is to run from hook to hook in straight pieces and at the end back to the first one. It uses every hook exactly once.',
    'The lamps break if they rub against each other. So two pieces of the chain may only meet at the hook that joins them: they must not cross, not touch, and not run along each other. Return the indices of the hooks in the order in which the chain visits them. There are often many ways. Each one is right, wherever it begins.',
    'No two hooks are at the same place, and they are not all on one line.',
  ],
  call: {
    name: 'chainOrder',
    takes: { hooks: { type: 'int[][]', label: 'Places of the hooks', min: -30000000, max: 30000000, least: 3, upTo: 2000, wide: 2, most: 8 } },
    gives: 'int[]',
    valid({ hooks }) {
      if (hooks.some((p) => p.length !== 2)) return 'Every hook needs exactly two numbers, x and y.'
      if (new Set(hooks.map(String)).size < hooks.length) return 'Two hooks are at the same place. Each place may be given once.'
      if (hooks.every((p) => turn(hooks[0], hooks[1], p) === 0)) return 'All hooks are on one line. The chain would have to come back along itself.'
    },
  },
  examples: [
    { in: { hooks: [[4, 2], [1, 5], [4, 8], [9, 7], [6, 0], [6, 4], [10, 2]] }, out: [4, 6, 3, 5, 2, 1, 0], why: 'From (6, 0) round to the right and back over (4, 2). In the order of the list the chain would cross itself.' },
    { in: { hooks: [[0, 0], [2, 2], [3, 0], [0, 4], [4, 4], [0, 2]] }, out: [0, 2, 1, 4, 3, 5], why: 'Three hooks lie on the left side. The chain comes down there, first over (0, 4), then over (0, 2).' },
    { in: { hooks: [[7, 1], [2, 2], [5, 6]] }, out: [0, 2, 1], why: 'With three hooks every order gives the same triangle.' },
  ],
  limits: [
    { is: '3 to 2,000 hooks', so: 'The orders of only 20 hooks can never be tried out. But any clean chain will do, so it can be built directly.' },
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'A turn is made of two products up to 3.6 million billion. That needs 64 bits, and JavaScript still has it exactly.' },
  ],
  hints: [
    'You do not need the shortest chain, just one that is clean. Which rule for the order makes a crossing impossible?',
    'Stand at a hook on the very edge, for example the lowest one, and turn slowly from right to left. You see the hooks one after another.',
    'Sometimes you see two hooks in the same direction. Which of them has to come first? Think of the first and of the last direction.',
  ],
  asks: {
    views: VIEWS,
    *steps({ hooks }) {
      const n = hooks.length, right = [4, 6, 3, 5, 2, 1, 0]
      yield { say: 'Seven hooks in a ceiling. One closed chain of lights is to use each of them once.', hall: { points: hooks }, order: { cells: [] } }
      yield { say: 'In the order of the list the chain crosses itself. The piece from (9, 7) to (6, 0) and the one from (6, 4) to (10, 2) rub.', hall: { points: hooks, lines: chain(range(0, n), true).map(([a, b]) => [a, b, a === 3 || a === 5 ? 'bad' : undefined]) }, order: { cells: range(0, n) } }
      yield { say: 'Going to the nearest free hook each time looks clever, but the last piece and the way back to the start then cross the one from (6, 0) to (6, 4).', hall: { points: hooks, lines: chain([0, 4, 5, 3, 2, 1, 6], true).map(([a, b]) => [a, b, a === 6 || b === 6 ? 'bad' : undefined]) }, order: { cells: [0, 4, 5, 3, 2, 1, 6], tone: { bad: [6] } } }
      yield { say: 'This chain is clean: every hook is used once, and the pieces meet only at the hooks. So this order is a right answer.', hall: { points: hooks, lines: chain(right, true), tone: { good: right } }, order: { cells: right, tone: { good: range(0, n) } } }
    },
  },
  cases: [
    { name: 'All but one hook on one line', in: { hooks: [[4, 0], [8, 0], [0, 0], [6, 0], [2, 0], [5, 3]] } },
    { name: 'The odd hook is below the line', in: { hooks: [[1, 5], [7, 5], [3, 5], [5, 5], [4, 1]] } },
    { name: 'Three hooks on the last ray', in: { hooks: [[3, 3], [10, 4], [9, 0], [5, 2], [7, 1], [6, 7]] } },
    { name: 'A row that falls to the right', in: { hooks: [[0, 6], [6, 0], [2, 4], [4, 2], [1, 9]] } },
    { name: 'Three hooks on the first ray', in: { hooks: [[7, 3], [3, 1], [1, 0], [5, 2], [2, 6]] } },
    { name: 'A grid of three by three', in: { hooks: [[1, 1], [0, 0], [2, 2], [0, 2], [2, 0], [1, 0], [0, 1], [2, 1], [1, 2]] } },
    { name: 'Two upright rows', in: { hooks: [[0, 0], [5, 1], [0, 3], [5, 4], [0, 6], [5, 7]] } },
    { name: 'One hook in the middle of four', in: { hooks: [[-4, -4], [4, 4], [0, 0], [4, -4], [-4, 4]] } },
    { name: 'The corners of the largest hall', in: { hooks: [[-30000000, -30000000], [30000000, 30000000], [30000000, -30000000], [-30000000, 30000000], [29999999, 29999998], [-29999999, 29999998]] } },
  ],
  large: [12, 2000],
  random(r, n) {
    const m = n ?? r.int(3, 7), side = n ? Math.ceil(Math.sqrt(m)) : 8
    for (;;) {
      const seen = new Map()
      while (seen.size < m) {
        const p = n && r.chance(0.4) ? [r.int(-30000000, 30000000), r.int(-30000000, 30000000)] : [r.int(0, side), r.int(0, n ? side : 6)]
        seen.set(String(p), p)
      }
      const hooks = [...seen.values()]
      if (!hooks.every((p) => turn(hooks[0], hooks[1], p) === 0)) return { hooks }
    }
  },
  // A square field of hooks: many of them in one direction, whatever corner you look from
  worst(n) {
    const side = Math.ceil(Math.sqrt(n)), step = n % 7919 ? 7919 : 7907
    return { hooks: range(0, n).map((i) => { const k = (i * step) % n; return [1000 * (k % side), 1000 * Math.floor(k / side)] }) }
  },
  same: (got, want, { hooks }) => Array.isArray(got) && got.length === hooks.length && new Set(got).size === got.length && got.every((i) => Number.isInteger(i) && i >= 0 && i < hooks.length) && isClean(got.map((i) => hooks[i])),

  approaches: [
    {
      id: 'try-the-orders',
      name: 'Try the orders and go back at a crossing',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'Ten hooks already have 362,880 orders from the first one on, and each new piece is compared with the earlier ones. Going back early saves much, but nothing guarantees it.',
      idea: [
        'Begin at hook 0 and lead the chain on to any free hook. Before you do so, compare the new piece with all earlier ones. If it meets one of them, this hook is no choice at the moment.',
        'If no free hook can be reached any more, the mistake was made earlier. Take the last hook off again and try the next one there. When all hooks are used, the piece back to the start has to be free as well.',
      ],
      right: 'A clean chain uses every hook, so it can also be read from hook 0 onwards. All its pieces are clean from the beginning, so the search never forbids one of them. In the end it either finds this chain or another clean one before. That there is one at all is shown by the other two ways.',
      use: 'For ten hooks or so, or as a judge for a faster way. The test of two pieces is worth knowing in any case.',
      views: VIEWS,
      *steps({ hooks }) {
        const n = hooks.length, order = [0], at = (i) => name(hooks[i])
        const clash = (a, b) => {
          for (let k = 0; k + 1 < order.length; k++) {
            const p = order[k], q = order[k + 1]
            if (q === a ? doubled(hooks[a], hooks[p], hooks[b]) : p === b ? doubled(hooks[b], hooks[q], hooks[a]) : meet(hooks[p], hooks[q], hooks[a], hooks[b])) return k
          }
          return -1
        }
        const draw = (more = [], look = {}, closed = false) => ({
          hall: { points: hooks, lines: [...chain(order, closed).map(([a, b, t]) => [a, b, look[a] === b ? 'bad' : t]), ...more], tone: { good: closed ? [...order] : order.slice(0, -1), now: closed ? [] : [order.at(-1)] } },
          order: { cells: [...order], tone: { good: range(0, order.length - (closed ? 0 : 1)), now: closed ? [] : [order.length - 1] } },
        })
        yield { at: 'start', say: `Begin at hook 0, at ${at(0)}, and lead the chain from one free hook to the next.`, vars: { n }, ...draw() }
        function* extend() {
          const a = order.at(-1)
          if (order.length === n) {
            const k = clash(a, 0)
            yield { at: 'close', say: k < 0 ? `All hooks are used, and the way back from ${at(a)} to ${at(0)} is free. The chain is closed.` : `All hooks are used, but the way back to ${at(0)} meets the piece from ${at(order[k])} to ${at(order[k + 1])}.`, vars: { n, a }, ...(k < 0 ? draw([], {}, true) : draw([[a, 0, 'bad']], { [order[k]]: order[k + 1] })) }
            return k < 0
          }
          for (let b = 1; b < n; b++) {
            if (order.includes(b)) continue
            const k = clash(a, b)
            if (k >= 0) {
              yield { at: 'free', say: `From ${at(a)} to ${at(b)} is not possible: it meets the piece from ${at(order[k])} to ${at(order[k + 1])}.`, vars: { n, a, b }, ...draw([[a, b, 'bad']], { [order[k]]: order[k + 1] }) }
              continue
            }
            order.push(b)
            yield { at: ['free', 'add'], say: `The way from ${at(a)} to ${at(b)} is free. Hang the chain on hook ${b}.`, vars: { n, a, b }, ...draw() }
            if (yield* extend()) return true
            order.pop()
            yield { at: 'back', say: `There is no way on from ${at(b)}. Take the chain off this hook and go back to ${at(a)}.`, vars: { n, a, b }, ...draw() }
          }
          return false
        }
        yield* extend()
        return order
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def doubled(s, u, v):                        # s-u and s-v leave s in one direction
    along = (u[0] - s[0]) * (v[0] - s[0]) + (u[1] - s[1]) * (v[1] - s[1])
    return turn(s, u, v) == 0 and along > 0

def split(a, b, c, d):                       # are c and d not on the same side of a-b
    t, u = turn(a, b, c), turn(a, b, d)
    return not (t > 0 and u > 0 or t < 0 and u < 0)

def meet(a, b, c, d):
    for k in range(2):                       # one lies completely beside the other
        if max(a[k], b[k]) < min(c[k], d[k]) or max(c[k], d[k]) < min(a[k], b[k]):
            return False
    return split(a, b, c, d) and split(c, d, a, b)

def chain_order(hooks):
    n = len(hooks)
    order = [0]                              #@ start

    def free(a, b):
        for p, q in zip(order, order[1:]):
            if q == a:
                bad = doubled(hooks[a], hooks[p], hooks[b])
            elif p == b:
                bad = doubled(hooks[b], hooks[q], hooks[a])
            else:
                bad = meet(hooks[p], hooks[q], hooks[a], hooks[b])
            if bad:
                return False
        return True

    def extend():
        if len(order) == n:
            return free(order[-1], 0)        #@ close
        for b in range(1, n):
            if b not in order and free(order[-1], b):   #@ free
                order.append(b)              #@ add
                if extend():
                    return True
                order.pop()                  #@ back
        return False

    extend()
    return order
`,
        js: `
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

function doubled(s, u, v) {                  // s-u and s-v leave s in one direction
  const along = (u[0] - s[0]) * (v[0] - s[0]) + (u[1] - s[1]) * (v[1] - s[1]);
  return turn(s, u, v) === 0 && along > 0;
}

function split(a, b, c, d) {                 // are c and d not on the same side of a-b
  const t = turn(a, b, c), u = turn(a, b, d);
  return !((t > 0 && u > 0) || (t < 0 && u < 0));
}

function meet(a, b, c, d) {
  for (let k = 0; k < 2; k++) {              // one lies completely beside the other
    if (Math.max(a[k], b[k]) < Math.min(c[k], d[k])) return false;
    if (Math.max(c[k], d[k]) < Math.min(a[k], b[k])) return false;
  }
  return split(a, b, c, d) && split(c, d, a, b);
}

function chainOrder(hooks) {
  const n = hooks.length;
  const order = [0];                         //@ start

  function free(a, b) {
    for (let k = 0; k + 1 < order.length; k++) {
      const p = order[k], q = order[k + 1];
      let bad;
      if (q === a) bad = doubled(hooks[a], hooks[p], hooks[b]);
      else if (p === b) bad = doubled(hooks[b], hooks[q], hooks[a]);
      else bad = meet(hooks[p], hooks[q], hooks[a], hooks[b]);
      if (bad) return false;
    }
    return true;
  }

  function extend() {
    const a = order[order.length - 1];
    if (order.length === n) return free(a, 0);     //@ close
    for (let b = 1; b < n; b++) {
      if (order.includes(b) || !free(a, b)) continue;   //@ free
      order.push(b);                         //@ add
      if (extend()) return true;
      order.pop();                           //@ back
    }
    return false;
  }

  extend();
  return order;
}
`,
        java: `
class Solution {
  static int[][] hooks;
  static int[] order;

  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  // do s-u and s-v leave s in one direction
  static boolean doubled(int[] s, int[] u, int[] v) {
    long x = (long) (u[0] - s[0]) * (v[0] - s[0]);
    long y = (long) (u[1] - s[1]) * (v[1] - s[1]);
    return turn(s, u, v) == 0 && x + y > 0;
  }

  // are c and d not on the same side of a-b
  static boolean split(int[] a, int[] b, int[] c, int[] d) {
    long t = turn(a, b, c), u = turn(a, b, d);
    return !((t > 0 && u > 0) || (t < 0 && u < 0));
  }

  static boolean meet(int[] a, int[] b, int[] c, int[] d) {
    for (int k = 0; k < 2; k++) {            // one lies completely beside the other
      if (Math.max(a[k], b[k]) < Math.min(c[k], d[k])) return false;
      if (Math.max(c[k], d[k]) < Math.min(a[k], b[k])) return false;
    }
    return split(a, b, c, d) && split(c, d, a, b);
  }

  static boolean free(int size, int a, int b) {
    for (int k = 0; k + 1 < size; k++) {
      int p = order[k], q = order[k + 1];
      boolean bad;
      if (q == a) bad = doubled(hooks[a], hooks[p], hooks[b]);
      else if (p == b) bad = doubled(hooks[b], hooks[q], hooks[a]);
      else bad = meet(hooks[p], hooks[q], hooks[a], hooks[b]);
      if (bad) return false;
    }
    return true;
  }

  static boolean extend(int size, boolean[] used) {
    int a = order[size - 1];
    if (size == hooks.length) return free(size, a, 0);   //@ close
    for (int b = 1; b < hooks.length; b++) {
      if (used[b] || !free(size, a, b)) continue;        //@ free
      order[size] = b;                       //@ add
      used[b] = true;                        //@ add
      if (extend(size + 1, used)) return true;
      used[b] = false;                       //@ back
    }
    return false;
  }

  static int[] chainOrder(int[][] places) {
    hooks = places;
    order = new int[places.length];          //@ start
    extend(1, new boolean[places.length]);
    return order;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

using Place = vector<int>;

long long turn(const Place& a, const Place& b, const Place& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

// do s-u and s-v leave s in one direction
bool doubled(const Place& s, const Place& u, const Place& v) {
  long long x = (long long)(u[0] - s[0]) * (v[0] - s[0]);
  long long y = (long long)(u[1] - s[1]) * (v[1] - s[1]);
  return turn(s, u, v) == 0 && x + y > 0;
}

// are c and d not on the same side of a-b
bool split(const Place& a, const Place& b, const Place& c, const Place& d) {
  long long t = turn(a, b, c), u = turn(a, b, d);
  return !((t > 0 && u > 0) || (t < 0 && u < 0));
}

bool meet(const Place& a, const Place& b, const Place& c, const Place& d) {
  for (int k = 0; k < 2; k++) {              // one lies completely beside the other
    if (max(a[k], b[k]) < min(c[k], d[k])) return false;
    if (max(c[k], d[k]) < min(a[k], b[k])) return false;
  }
  return split(a, b, c, d) && split(c, d, a, b);
}

struct Search {
  const vector<Place>& hooks;
  vector<int> order;

  bool free(int a, int b) {
    for (size_t k = 0; k + 1 < order.size(); k++) {
      int p = order[k], q = order[k + 1];
      bool bad;
      if (q == a) bad = doubled(hooks[a], hooks[p], hooks[b]);
      else if (p == b) bad = doubled(hooks[b], hooks[q], hooks[a]);
      else bad = meet(hooks[p], hooks[q], hooks[a], hooks[b]);
      if (bad) return false;
    }
    return true;
  }

  bool extend() {
    int a = order.back(), n = hooks.size();
    if ((int)order.size() == n) return free(a, 0);     //@ close
    for (int b = 1; b < n; b++) {
      bool used = find(order.begin(), order.end(), b) != order.end();
      if (used || !free(a, b)) continue;     //@ free
      order.push_back(b);                    //@ add
      if (extend()) return true;
      order.pop_back();                      //@ back
    }
    return false;
  }
};

vector<int> chainOrder(const vector<vector<int>>& hooks) {
  Search search{hooks, {0}};                 //@ start
  search.extend();
  return search.order;
}
`,
      },
    },
    {
      id: 'there-and-back',
      name: 'Go there below and come back above',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The hooks are sorted once from left to right. After that each one is looked at a fixed number of times.',
      idea: [
        'A line that always goes to the right cannot cross itself. So sort the hooks from left to right, and those above each other from bottom to top. But the chain has to come back, and on this way it must not meet the first part.',
        'So draw a straight line from the first hook to the last. On the way there use only the hooks below this line, on the way back only those above it. The line keeps the two ways apart.',
        'Hooks exactly on the line belong to the way back. Only if there is none below it do they belong to the way there, because then this way runs along the line itself.',
      ],
      right: 'Each of the two ways goes in one direction only, so it never meets itself. The way there runs below the line and touches it only at the two ends. The way back stays on the line or above it. So they have only the ends in common. If no hook is below, the way there is the line itself, and all hooks of the way back are really above it. There is at least one, as not all hooks are on one line.',
      use: 'When you want the simplest rule. The sorted order is also the start of a well-known way to find the outline of points.',
      views: { hall: { type: 'plane', label: 'blue below the line, violet on it or above' }, order: VIEWS.order },
      *steps({ hooks }) {
        const n = hooks.length, sorted = range(0, n).sort(before(hooks)), first = sorted[0], last = sorted[n - 1], inner = sorted.slice(1, -1)
        const side = (i) => turn(hooks[first], hooks[last], hooks[i]), below = inner.some((i) => side(i) < 0), low = (i) => side(i) < 0 || (side(i) === 0 && !below)
        const there = inner.filter(low), back = inner.filter((i) => !low(i)).reverse(), order = [first]
        const draw = (closed = false) => {
          const lines = chain(order, closed), left = inner.filter((i) => !order.includes(i))
          return { hall: { points: hooks, lines: has(lines, first, last) ? lines : [...lines, [first, last, 'kept']], tone: { good: order.slice(0, closed ? undefined : -1), now: closed ? [] : order.slice(-1), pair: left.filter(low), kept: left.filter((i) => !low(i)) } }, order: { cells: [...order], tone: { now: closed ? [] : [order.length - 1] } } }
        }
        yield { at: 'sort', say: `From left to right the hooks have the indices ${sorted.join(', ')}. The chain starts at ${name(hooks[first])} and turns round at ${name(hooks[last])}.`, vars: { first, last }, hall: { points: hooks, tone: { now: [first, last] } }, order: { cells: sorted } }
        yield { at: ['there', 'back'], say: `The line between them parts the others. ${below ? `Below it: ${there.length} for the way there. The other ${back.length} are for the way back.` : there.length ? 'None is below it, so those on the line are for the way there.' : 'None is below it, so the way there goes straight along the line.'}`, vars: { first, last }, ...draw() }
        for (const i of there) { order.push(i); yield { at: 'join', say: `The way there: go on to the right, to ${name(hooks[i])}${side(i) < 0 ? ' below the line' : ' on the line'}.`, vars: { first, last }, ...draw() } }
        order.push(last)
        yield { at: 'join', say: `${name(hooks[last])} is furthest to the right. Here the chain turns round.`, vars: { first, last }, ...draw() }
        for (const i of back) { order.push(i); yield { at: 'join', say: `The way back: go to the left, to ${name(hooks[i])}${side(i) > 0 ? ' above the line' : ' on the line'}.`, vars: { first, last }, ...draw() } }
        yield { at: 'join', say: `From here straight back to ${name(hooks[first])}. The way there and the way back meet only at the two ends.`, vars: { first, last }, ...draw(true) }
        return order
      },
      code: {
        python: `
def chain_order(hooks):
    order = sorted(range(len(hooks)), key=lambda i: hooks[i])   #@ sort
    first, last, inner = order[0], order[-1], order[1:-1]
    (ax, ay), (bx, by) = hooks[first], hooks[last]

    def side(i):                             # below 0: under the line, 0: on it
        x, y = hooks[i]
        return (bx - ax) * (y - ay) - (by - ay) * (x - ax)

    some_below = any(side(i) < 0 for i in inner)

    def on_way_there(i):
        return side(i) < 0 or (side(i) == 0 and not some_below)

    there = [i for i in inner if on_way_there(i)]          #@ there
    back = [i for i in inner if not on_way_there(i)]       #@ back
    return [first] + there + [last] + back[::-1]           #@ join
`,
        js: `
function chainOrder(hooks) {
  const order = hooks.map((_, i) => i);
  order.sort((i, j) => hooks[i][0] - hooks[j][0] || hooks[i][1] - hooks[j][1]);   //@ sort
  const first = order[0], last = order[order.length - 1], inner = order.slice(1, -1);
  const [ax, ay] = hooks[first], [bx, by] = hooks[last];

  function side(i) {                         // below 0: under the line, 0: on it
    const [x, y] = hooks[i];
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  }

  const someBelow = inner.some((i) => side(i) < 0);
  const onWayThere = (i) => side(i) < 0 || (side(i) === 0 && !someBelow);

  const there = inner.filter(onWayThere);              //@ there
  const back = inner.filter((i) => !onWayThere(i));    //@ back
  return [first, ...there, last, ...back.reverse()];   //@ join
}
`,
        java: `
import java.util.*;

class Solution {
  static long side(int[] a, int[] b, int[] p) {   // below 0: under the line, 0: on it
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static int compare(int[] p, int[] q) {
    return p[0] != q[0] ? Integer.compare(p[0], q[0]) : Integer.compare(p[1], q[1]);
  }

  static int[] chainOrder(int[][] hooks) {
    int n = hooks.length;
    Integer[] order = new Integer[n];
    for (int i = 0; i < n; i++) order[i] = i;
    Arrays.sort(order, (i, j) -> compare(hooks[i], hooks[j]));   //@ sort
    int[] a = hooks[order[0]], b = hooks[order[n - 1]];
    boolean someBelow = false;
    for (int[] p : hooks) if (side(a, b, p) < 0) someBelow = true;

    int[] chain = new int[n];
    int from = 0, to = n;
    chain[from++] = order[0];
    for (int k = 1; k < n - 1; k++) {
      long s = side(a, b, hooks[order[k]]);
      if (s < 0 || (s == 0 && !someBelow)) chain[from++] = order[k];   //@ there
      else chain[--to] = order[k];           //@ back
    }
    chain[from] = order[n - 1];              //@ join
    return chain;                            //@ join
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

using Place = vector<int>;

// below 0: under the line, 0: on it
long long side(const Place& a, const Place& b, const Place& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

vector<int> chainOrder(const vector<vector<int>>& hooks) {
  int n = hooks.size();
  vector<int> order(n);
  iota(order.begin(), order.end(), 0);
  auto before = [&](int i, int j) { return hooks[i] < hooks[j]; };
  sort(order.begin(), order.end(), before);  //@ sort
  const Place &a = hooks[order[0]], &b = hooks[order[n - 1]];
  bool someBelow = false;
  for (const Place& p : hooks) if (side(a, b, p) < 0) someBelow = true;

  vector<int> chain(n);
  int from = 0, to = n;
  chain[from++] = order[0];
  for (int k = 1; k < n - 1; k++) {
    long long s = side(a, b, hooks[order[k]]);
    if (s < 0 || (s == 0 && !someBelow)) chain[from++] = order[k];   //@ there
    else chain[--to] = order[k];             //@ back
  }
  chain[from] = order[n - 1];                //@ join
  return chain;                              //@ join
}
`,
      },
    },
    {
      id: 'around-the-lowest-hook',
      name: 'Turn once around the lowest hook',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Finding the lowest hook takes n looks. The sort makes about n log n comparisons with two products each.',
      idea: [
        'Stand at the lowest hook, and of several at the leftmost one. All others are above you or level with you on the right. Turn from right to left through half a circle and hang the chain on each hook the moment you see it. At the end it comes back to you.',
        'You need no angles for the sort. For two hooks, the sign of `ax · by - ay · bx`, measured from the lowest hook, says which of them you see first.',
        'Hooks in one direction are on one ray. Take the nearer one first, so that the chain runs outwards along the ray. On the last ray it is the other way round: from there the chain goes home, so it has to come in from far to near.',
      ],
      right: 'Between two neighbouring rays lies a sector like a slice of cake, and the chain has only one piece in each of them. Pieces in different sectors cannot meet, except on the ray between them, and there the chain passes each hook once. The first piece leaves the lowest hook along the first ray, and the last one comes back along the last ray. These two rays differ, as not all hooks are on one line.',
      use: 'The usual way. It gives a shape with a useful property: from the lowest hook you can see every place inside it.',
      views: { hall: { type: 'plane', label: 'the view from the lowest hook' }, order: VIEWS.order },
      *steps({ hooks }) {
        const n = hooks.length
        const low = range(0, n).reduce((a, i) => (hooks[i][1] < hooks[a][1] || (hooks[i][1] === hooks[a][1] && hooks[i][0] < hooks[a][0]) ? i : a), 0)
        const c = hooks[low], reach = (i) => Math.abs(hooks[i][0] - c[0]) + hooks[i][1] - c[1], order = range(0, n).filter((i) => i !== low).sort((i, j) => -turn(c, hooks[i], hooks[j]) || reach(i) - reach(j))
        // One ray for each direction, up to the hook furthest out
        const rays = order.filter((b, k) => k + 1 === order.length || turn(c, hooks[b], hooks[order[k + 1]]) !== 0)
        const at = (list) => rays.findIndex((r) => turn(c, hooks[r], hooks[list.at(-1)]) === 0)
        // Only the rays from the last one on are drawn, so that the finished part stays clear
        const draw = (list, { seen = [], closed = false, tone = {} } = {}) => { const lines = chain([low, ...list], closed), first = closed ? rays.length : list.length ? at(list) - 1 : 0; return { hall: { points: hooks, lines: [...rays.filter((i, k) => k >= first && !has(lines, low, i)).map((i) => [low, i, seen.includes(i) ? 'now' : 'gone']), ...lines], tone }, order: { cells: [low, ...list], tone: { now: seen.length ? [list.length] : [] } } } }
        yield { at: 'low', say: `The lowest hook is ${name(c)}. Stand there: no other one is below you.`, vars: { low }, hall: { points: hooks, tone: { now: [low] } }, order: { cells: [low] } }
        yield { at: 'sort', say: `Turn from right to left. You see the hooks along these rays. Sorted by direction, and on one ray by distance, they are ${order.join(', ')}.`, vars: { low }, ...draw([], { tone: { now: [low] } }), order: { cells: [low, ...order] } }
        let start = order.length - 1
        while (turn(c, hooks[order[start]], hooks[order[start - 1]]) === 0) start--
        const end = order.slice(start), done = [...order.slice(0, start), ...end.slice().reverse()]
        yield { at: 'last', say: end.length > 1 ? `The last ray has ${end.length} hooks. The chain goes home from there, so turn them round: the far one, ${name(hooks[end.at(-1)])}, comes first.` : `On the last ray there is only ${name(hooks[end[0]])}, so nothing has to be turned round.`, vars: { low, start }, ...draw([], { seen: [order.at(-1)], tone: { now: end, kept: [low] } }), order: { cells: [low, ...done], tone: { now: range(1 + start, n) } } }
        for (let k = 1; k <= done.length; k++) {
          const i = done[k - 1], on = rays.find((r) => turn(c, hooks[r], hooks[i]) === 0)
          yield { at: 'join', say: k === 1 ? `The first ray leads to ${name(hooks[i])}. Hang the chain on hook ${i}.` : k > start + 1 ? `Come in on the same ray to ${name(hooks[i])}. It is on the way home.` : k === start + 1 && end.length > 1 ? `The last ray: go past the nearer ${end.length > 2 ? 'hooks' : 'hook'} to its far end, to ${name(hooks[i])}.` : turn(c, hooks[done[k - 2]], hooks[i]) === 0 ? `Further out on the same ray is ${name(hooks[i])}. Go on to hook ${i}.` : `The next ray shows ${name(hooks[i])}. The new piece lies between two rays, where there is no other one.`, vars: { low, start }, ...draw(done.slice(0, k), { seen: [on], tone: { good: [low, ...done.slice(0, k - 1)], now: [i] } }) }
        }
        yield { at: 'join', say: 'From the last hook home to the lowest one. No piece meets another except at a hook.', vars: { low, start }, ...draw(done, { closed: true, tone: { good: range(0, n) } }) }
        return [low, ...done]
      },
      code: {
        python: `
from functools import cmp_to_key

def chain_order(hooks):
    low = min(range(len(hooks)), key=lambda i: (hooks[i][1], hooks[i][0]))   #@ low
    cx, cy = hooks[low]

    def compare(i, j):
        ax, ay = hooks[i][0] - cx, hooks[i][1] - cy
        bx, by = hooks[j][0] - cx, hooks[j][1] - cy
        turn = ax * by - ay * bx             # above 0: i is seen first
        return -turn if turn else abs(ax) + ay - abs(bx) - by

    order = [i for i in range(len(hooks)) if i != low]
    order.sort(key=cmp_to_key(compare))      #@ sort

    def same_ray(i, j):
        (px, py), (qx, qy) = hooks[i], hooks[j]
        return (px - cx) * (qy - cy) == (py - cy) * (qx - cx)

    start = len(order) - 1                   #@ last
    while same_ray(order[start - 1], order[-1]):   #@ last
        start -= 1
    return [low] + order[:start] + order[start:][::-1]   #@ join
`,
        js: `
function chainOrder(hooks) {
  let low = 0;
  hooks.forEach(([x, y], i) => {
    const [lowX, lowY] = hooks[low];
    if (y < lowY || (y === lowY && x < lowX)) low = i;   //@ low
  });
  const [cx, cy] = hooks[low];
  const turn = (i, j) =>                     // above 0: i is seen first
    (hooks[i][0] - cx) * (hooks[j][1] - cy) - (hooks[i][1] - cy) * (hooks[j][0] - cx);
  const reach = (i) => Math.abs(hooks[i][0] - cx) + hooks[i][1] - cy;

  const order = hooks.map((_, i) => i).filter((i) => i !== low);
  order.sort((i, j) => -turn(i, j) || reach(i) - reach(j));   //@ sort

  let start = order.length - 1;              //@ last
  while (turn(order[start - 1], order[order.length - 1]) === 0) start--;   //@ last
  return [low, ...order.slice(0, start), ...order.slice(start).reverse()];   //@ join
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] chainOrder(int[][] hooks) {
    int n = hooks.length, first = 0;
    for (int i = 1; i < n; i++) {
      int[] p = hooks[i], q = hooks[first];
      if (p[1] < q[1] || (p[1] == q[1] && p[0] < q[0])) first = i;   //@ low
    }
    int[] c = hooks[first];
    List<Integer> order = new ArrayList<>();
    for (int i = 0; i < n; i++) if (i != first) order.add(i);
    order.sort((i, j) -> {                   //@ sort
      int[] p = hooks[i], q = hooks[j];
      long turn = turn(c, p, q);             // above 0: i is seen first
      return turn != 0 ? Long.signum(-turn) : Long.compare(reach(c, p), reach(c, q));
    });

    int start = n - 2;                       //@ last
    int[] end = hooks[order.get(n - 2)];
    while (turn(c, hooks[order.get(start - 1)], end) == 0) start--;   //@ last
    Collections.reverse(order.subList(start, n - 1));
    int[] chain = new int[n];
    chain[0] = first;
    for (int k = 1; k < n; k++) chain[k] = order.get(k - 1);          //@ join
    return chain;
  }

  static long turn(int[] c, int[] a, int[] b) {
    long x = a[0] - c[0], y = a[1] - c[1];
    return x * (b[1] - c[1]) - y * (b[0] - c[0]);
  }

  static long reach(int[] c, int[] p) {
    return Math.abs((long) p[0] - c[0]) + p[1] - c[1];
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> chainOrder(const vector<vector<int>>& hooks) {
  int n = hooks.size(), low = 0;
  for (int i = 1; i < n; i++) {
    const auto &p = hooks[i], &q = hooks[low];
    if (p[1] < q[1] || (p[1] == q[1] && p[0] < q[0])) low = i;   //@ low
  }
  long long cx = hooks[low][0], cy = hooks[low][1];
  auto turn = [&](int i, int j) {            // above 0: i is seen first
    long long x = hooks[i][0] - cx, y = hooks[i][1] - cy;
    return x * (hooks[j][1] - cy) - y * (hooks[j][0] - cx);
  };
  auto reach = [&](int i) { return llabs(hooks[i][0] - cx) + hooks[i][1] - cy; };

  vector<int> order;
  for (int i = 0; i < n; i++) if (i != low) order.push_back(i);
  sort(order.begin(), order.end(), [&](int i, int j) {   //@ sort
    long long t = turn(i, j);
    return t != 0 ? t > 0 : reach(i) < reach(j);
  });

  int start = n - 2;                         //@ last
  while (turn(order[start - 1], order.back()) == 0) start--;   //@ last
  reverse(order.begin() + start, order.end());
  order.insert(order.begin(), low);          //@ join
  return order;                              //@ join
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Joins the hooks in the order of the list',
      js: `
function chainOrder(hooks) {
  return hooks.map((_, i) => i);
}
`,
    },
    {
      name: 'Always goes on to the nearest free hook',
      js: `
function chainOrder(hooks) {
  const order = [0], free = new Set(hooks.map((_, i) => i).slice(1));
  while (free.size) {
    const [x, y] = hooks[order[order.length - 1]];
    let next = -1, best = Infinity;
    for (const i of free) {
      const d = (hooks[i][0] - x) ** 2 + (hooks[i][1] - y) ** 2;
      if (d < best) { best = d; next = i; }
    }
    order.push(next);
    free.delete(next);
  }
  return order;
}
`,
    },
    {
      name: 'Sorts from left to right and closes the chain',
      js: `
function chainOrder(hooks) {
  return hooks.map((_, i) => i).sort((i, j) => hooks[i][0] - hooks[j][0] || hooks[i][1] - hooks[j][1]);
}
`,
    },
    {
      name: 'Takes the nearer hook first on the last ray too',
      js: `
function chainOrder(hooks) {
  let low = 0;
  hooks.forEach(([x, y], i) => { if (y < hooks[low][1] || (y === hooks[low][1] && x < hooks[low][0])) low = i; });
  const [cx, cy] = hooks[low];
  const turn = (i, j) => (hooks[i][0] - cx) * (hooks[j][1] - cy) - (hooks[i][1] - cy) * (hooks[j][0] - cx);
  const reach = (i) => Math.abs(hooks[i][0] - cx) + hooks[i][1] - cy;
  return [low, ...hooks.map((_, i) => i).filter((i) => i !== low).sort((i, j) => -turn(i, j) || reach(i) - reach(j))];
}
`,
    },
  ],
  mistakes: [
    { title: 'Always to the nearest hook', text: 'Short pieces rarely cross at the beginning. But hooks are left over, and at the end the chain has to fetch them with long pieces right across the hall. The way back home is not planned at all.', wrong: 'Always goes on to the nearest free hook', shows: { hooks: [[4, 4], [6, 4], [3, 7], [8, 1], [0, 0]] } },
    { title: 'Sorting without a way back', text: 'From left to right the chain is clean. But the closing piece runs back over the whole width, and hooks lie on both sides of it. Keep one side of this line free for the way back.', wrong: 'Sorts from left to right and closes the chain', shows: { hooks: [[0, 3], [2, 6], [5, 0], [8, 3]] } },
    { title: 'The last ray in the wrong direction', text: 'Sorting by direction and then by distance is right for all rays but the last one. There the chain would run out to the far hook and come back along itself over the near one.', wrong: 'Takes the nearer hook first on the last ray too', shows: { hooks: [[0, 0], [3, 0], [0, 2], [0, 4]] } },
    { title: 'Turning around a hook in the middle', text: 'Around a hook in the middle, the directions go through a full circle. Then this hook lies inside the chain and is not on it. At a corner, such as the lowest hook furthest left, everything fits into less than half a circle, and there the sign of the turn is enough to compare any two directions.' },
    { title: 'Sorting by a rounded angle', text: 'Two hooks on one ray can get angles that differ in the last digit, and then the nearer one does not come first. Compare with two products of whole numbers. They are exact.' },
  ],
  questions: [
    { q: 'Is this the shortest chain?', a: 'Usually not. The shortest one never crosses itself either, but to find it for sure is a famous hard problem, the one of the travelling salesman. Here any clean chain will do, and that makes it easy.' },
    { q: 'Can I start with any order and untangle it?', a: 'Yes. If two pieces cross, turn the part between them round. The two new pieces are shorter together, so the chain gets shorter each time and this has to end. It can take many rounds, and hooks on one line need special care.' },
    { q: 'Is there always more than one clean chain?', a: 'No. If the hooks are the corners of a shape without a dent, there is only one: the outline itself. Any other order would cross. As soon as a hook lies inside, there are several.' },
    { q: 'What does it have to do with the outline of points?', a: 'The turn around the lowest hook is the first half of the Graham scan. It then walks along this chain and drops every hook at which the chain has a dent. What is left is the tightest fence around all points.' },
    { q: 'Why does the lowest hook have to be the leftmost of several?', a: 'The one furthest right would do as well. But one in between has a hook on the same height to its left and one to its right. These two directions are exactly opposite, their turn is 0, and they would be taken for one ray.' },
  ],
  related: ['smallest-fence-around-points', 'sort-points-around-a-centre', 'do-two-segments-cross'],
}
