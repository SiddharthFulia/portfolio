const list = (xs, last = 'and') => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
// Two points for each window: 2 · i for open, 2 · i + 1 for shut. Point v ^ 1 is the opposite
const point = (wish) => 2 * Math.abs(wish) - (wish > 0 ? 2 : 1)
const nameOf = (v) => (v % 2 ? -1 : 1) * ((v >> 1) + 1)
const state = (v) => (v % 2 ? 'shut' : 'open')
const spoken = (v) => `window ${(v >> 1) + 1} ${state(v)}`
const must = (v) => `window ${(v >> 1) + 1} has to be ${state(v)}`
const holds = (v) => `window ${(v >> 1) + 1} is ${state(v)}`
const card = ([a, b]) => `${a} or ${b}`
const granted = (plan, wish) => plan[Math.abs(wish) - 1] === (wish > 0 ? 1 : 0)
const suits = (plan, [a, b]) => granted(plan, a) || granted(plan, b)
const windows = (plan, tone = {}) => ({ rows: [plan.map((x) => (x === null ? '' : x ? 'open' : 'shut'))], top: plan.map((_, i) => i + 1), tone })
function followsOf(n, wishes) {
  const follows = upTo(2 * n).map(() => [])
  for (const [a, b] of wishes) { follows[point(a) ^ 1].push(point(b)); follows[point(b) ^ 1].push(point(a)) }
  return follows
}
// All points on an oval, so that no arrow runs through a third point. A window is a column: open above, shut below
function painter(n, wishes) {
  const pos = upTo(2 * n).map((v) => { const turn = Math.PI * (1 - ((v >> 1) + 0.5) / n); return [1.5 * Math.cos(turn), (v % 2 ? 1 : -1) * Math.sin(turn)] })
  const arrows = new Map()
  followsOf(n, wishes).forEach((out, v) => { for (const w of out) if (v !== w) arrows.set(`${v},${w}`, [v, w]) })
  const nodes = upTo(2 * n).map(nameOf), edges = [...arrows.values()]
  return (tone = {}, paths = {}, notes) => ({ nodes, edges, pos, tone, paths: Object.fromEntries(Object.entries(paths).map(([k, xs]) => [k, xs.filter(([v, w]) => arrows.has(`${v},${w}`))])), ...(notes ? { notes } : {}) })
}

export default {
  rank: 461,
  title: 'Make every either-or wish come true',
  known: ['2-SAT', 'implication graph'],
  also: ['2-satisfiability', '2 sat with strongly connected components', 'boolean rules with two literals', 'either or constraints'],
  level: 'very hard',
  tags: ['strong components', 'graph', 'depth-first search', 'backtracking'],
  topics: ['graph-traversal', 'graphs'],
  about: 'Every guest of a mountain hut names two wishes about the windows and is content with one. Can all of them sleep well?',

  task: [
    'The dormitory of a mountain hut has `n` windows, numbered from 1 to `n`. For the night each of them is either open or shut.',
    'Every guest names two wishes. The number 4 means “window 4 open”, and -4 means “window 4 shut”. So `[2, -4]` in `wishes` is a guest who wants window 2 open or window 4 shut. One of the two is enough, both are fine too. The two wishes may be about the same window.',
    'Return a list with an entry for each window, from 1 to `n`: 1 for open and 0 for shut, so that every guest has at least one wish granted. If several plans do, any of them is right. If there is none, return an empty list.',
  ],
  call: {
    name: 'arrangeWindows',
    takes: {
      n: { type: 'int', label: 'Windows', min: 1, max: 10000, most: 4 },
      wishes: { type: 'int[][]', label: 'Guests, two wishes each', min: -10000, max: 10000, least: 0, upTo: 20000, most: 6 },
    },
    gives: 'int[]',
    valid({ n, wishes }) {
      if (wishes.some((w) => w.length !== 2)) return 'Each guest names two wishes, such as [2, -1].'
      if (wishes.some(([a, b]) => !a || !b)) return 'Windows are counted from 1. A wish is 1 or more for open, -1 or less for shut.'
      const far = wishes.flat().find((w) => Math.abs(w) > n)
      if (far !== undefined) return `There is no window ${Math.abs(far)}. The last one is ${n}.`
    },
  },
  same: (got, want, { n, wishes }) => Array.isArray(got) && (want.length ? got.length === n && got.every((x) => x === 0 || x === 1) && wishes.every((w) => suits(got, w)) : got.length === 0),
  examples: [
    { in: { n: 3, wishes: [[2, -1], [1, 3], [-3, -2], [-1, -2]] }, out: [0, 0, 1], why: 'With only window 3 open, the first and the last guest are glad that 1 is shut, the second that 3 is open, the third that 2 is shut.' },
    { in: { n: 2, wishes: [[1, 2], [-1, 2], [1, -2], [-1, -2]] }, out: [], why: 'The two windows can stand in four ways, and in each of them another guest gets neither wish.' },
    { in: { n: 4, wishes: [[4, -2], [-4, -3], [1, 1], [2, 3]] }, out: [1, 1, 0, 1], why: 'The third guest names window 1 twice, so it has to be open. Then [1, 0, 1, 0] is right as well.' },
  ],
  limits: [
    { is: '1 to 10,000 windows', so: 'Already 60 windows can stand in more than a quintillion ways. Going through all plans is out of the question.' },
    { is: '0 to 20,000 guests with two wishes each', so: 'Trying one window after the other can still take a hundred million steps. Two walks over all wishes are enough.' },
  ],
  hints: [
    'A guest says “2 open or 1 shut”. Suppose window 1 is open tonight. What do you know about window 2? And what if window 2 is shut?',
    'So one decision forces others, and these force more. Follow all of them. What may you conclude when a window would have to be open and shut at once?',
    'If “1 open” leads to “2 shut” over some steps, and “2 shut” leads back to “1 open”, both hold or none does. Which points belong together in this way?',
  ],
  asks: {
    views: { windows: { type: 'grid', label: 'the windows tonight' }, guests: { type: 'items', label: 'wishes of the guests: a minus means shut' } },
    *steps({ wishes }) {
      const cells = wishes.map(card)
      const draw = (say, plan, tone, own = {}) => ({ say, windows: windows(plan, own), guests: { cells, tone } })
      yield draw('Three windows and four guests. “2 or -1” means: this guest wants window 2 open or window 1 shut.', [null, null, null], {})
      yield draw('Wanted is a plan for the night in which every guest gets at least one wish.', [null, null, null], { now: [0, 1, 2, 3] })
      yield draw('Say 1 and 2 are open. The first guest has wanted 2 open, so one wish is granted. That is enough, although 1 is not shut.', [1, 1, 0], { good: [0] }, { good: [[0, 1]] })
      yield draw('But the last guest wants 1 shut or 2 shut. Neither is true, so this plan is no good.', [1, 1, 0], { good: [0, 1, 2], bad: [3] }, { bad: [[0, 0], [0, 1]] })
      yield draw('With only window 3 open everybody has a wish granted.', [0, 0, 1], { good: [0, 1, 2, 3] }, { good: [[0, 0], [0, 1], [0, 2]] })
      yield draw('The answer lists the windows in their order, 1 for open and 0 for shut: 0, 0, 1. If there were no plan, the list would be empty.', [0, 0, 1], { good: [0, 1, 2, 3] })
    },
  },
  hidden: [
    { name: 'Nobody has a wish', in: { n: 3, wishes: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One window has to be shut', in: { n: 1, wishes: [[-1, -1]] }, breaks: 'Code that never tries a window shut after open has failed.', catches: ['Never tries a window shut after open has failed'] },
    { name: 'One window, open and shut', in: { n: 1, wishes: [[1, 1], [-1, -1]] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'A guest who is always content', in: { n: 2, wishes: [[1, -1], [-2, -2]] }, breaks: 'Code that never tries a window shut after open has failed.', catches: ['Never tries a window shut after open has failed'] },
    { name: 'Not both open', in: { n: 2, wishes: [[-1, -2]] }, breaks: 'Code that decides each window on its own, without telling the others.', catches: ['Decides each window on its own, without telling the others'] },
    { name: 'The last window shuts the first', in: { n: 3, wishes: [[-3, -1], [3, 3], [2, 1]] }, breaks: 'Code that grants each guest the first wish that is still possible.', catches: ['Grants each guest the first wish that is still possible', 'Never tries a window shut after open has failed', 'Draws only one of the two arrows for each guest'] },
    { name: 'Exactly one of two', in: { n: 3, wishes: [[1, 2], [-1, -2], [-2, 3], [-3, 2]] }, breaks: 'Code that decides each window on its own, without telling the others.', catches: ['Decides each window on its own, without telling the others'] },
    { name: 'All alike, and one shut', in: { n: 4, wishes: [[-1, 2], [-2, 3], [-3, 4], [-4, 1], [-3, -3]] }, breaks: 'Code that never tries a window shut after open has failed.', catches: ['Never tries a window shut after open has failed'] },
    { name: 'A long chain with a bad end', in: { n: 4, wishes: [[-1, 2], [-2, 3], [-3, 4], [-4, -1], [1, 4], [1, -3]] }, breaks: 'Code that never tries a window shut after open has failed.', catches: ['Never tries a window shut after open has failed'] },
    { name: 'All alike, but one open and one shut', in: { n: 4, wishes: [[-1, 2], [-2, 3], [-3, 4], [-4, 1], [-3, -3], [1, 1]] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Ways that are right but too slow. “Try every plan for the night” runs out of time here.', catches: ['try-every-plan', 'Grants each guest the first wish that is still possible', 'Draws only one of the two arrows for each guest'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Decide one window and follow what it forces” runs out of time here in Python.', catches: ['decide-and-follow: python', 'Never tries a window shut after open has failed'], near: ['decide-and-follow: js, java, cpp'] },
  ],
  random(r, n) {
    const size = n || r.int(1, 4), sign = (x) => (r.chance(0.5) ? x : -x), wish = () => sign(r.int(1, size))
    if (!n) return { n: size, wishes: r.list(r.int(0, 6), () => [wish(), wish()]) }
    // With a plan in mind, so that there is an answer
    const plan = r.ints(n, 0, 1), wishes = []
    while (wishes.length < 2 * n) { const w = [wish(), wish()]; if (suits(plan, w)) wishes.push(w) }
    return { n, wishes }
  },
  // Each window that is opened forces all later ones, and only the last one shows that it was wrong
  worst(n) {
    const wishes = upTo(n - 1).map((i) => [-(i + 1), i + 2])
    for (let i = 1; i + 2 <= n; i++) wishes.push([-i, i + 2])
    wishes.push([-n, -n])
    return { n, wishes }
  },

  approaches: [
    {
      id: 'try-every-plan',
      name: 'Try every plan for the night',
      time: 'O(m · 2ⁿ)', space: 'O(n)',
      cost: 'm is the number of guests. n windows can stand in 2ⁿ ways, and each plan is held against all wishes. 20 windows make a million plans, 30 a billion.',
      idea: [
        'A plan is a row of n digits, 0 for shut and 1 for open. So count from 0 to 2ⁿ - 1 and read each number in base two: its last digit is window 1, the one before it window 2, and so on.',
        'For each plan ask all guests. The first plan that suits everybody is the answer. If all plans fail, there is none.',
      ],
      right: 'Every way in which the windows can stand is one number, and none is left out. A plan is only returned after every single guest has agreed to it.',
      use: 'Up to about twenty windows, and to check a faster solution. It works for any kind of rule too, also for guests with three wishes.',
      views: { windows: { type: 'grid', label: 'the plan' }, guests: { type: 'items', label: 'wishes: a minus means shut' } },
      *steps({ n, wishes }) {
        const cells = wishes.map(card), total = 2 ** n
        yield { at: 'next', say: `Wanted is a plan that suits every guest. ${n} ${n === 1 ? 'window' : 'windows'} can stand in ${total} ways, so go through these ${total} plans.`, vars: { plan: 0 }, windows: windows(Array(n).fill(null)), guests: { cells } }
        for (let plan = 0; plan < total; plan++) {
          const now = upTo(n).map((i) => (plan >> i) & 1), sad = wishes.findIndex((w) => !suits(now, w)), open = upTo(n).filter((i) => now[i]).map((i) => i + 1)
          const what = `Plan ${plan}: ${open.length ? `${list(open)} open${open.length < n ? ', the rest shut' : ''}` : 'all shut'}.`
          if (sad < 0) {
            yield { at: ['check', 'good'], say: `${what} ${wishes.length ? 'Every guest gets at least one wish' : 'There is no guest who could complain'}. This is the answer: ${now.join(', ')}.`, vars: { plan }, windows: windows(now, { good: now.map((_, i) => [0, i]) }), guests: { cells, tone: { good: upTo(wishes.length) } } }
            return now
          }
          yield { at: 'check', say: `${what} “${card(wishes[sad])}” gets neither wish, so this plan is out.`, vars: { plan }, windows: windows(now, { bad: [...new Set(wishes[sad].map((w) => Math.abs(w) - 1))].map((i) => [0, i]) }), guests: { cells, tone: { good: upTo(sad), bad: [sad] } } }
        }
        yield { at: 'none', say: `All ${total} plans have left somebody without a wish. There is no answer, so the list is empty.`, vars: { plan: total }, windows: windows(Array(n).fill(null)), guests: { cells } }
        return []
      },
      code: {
        python: `
def arrange_windows(n, wishes):
    for plan in range(2 ** n):                 #@ next
        def granted(wish):
            is_open = plan >> (abs(wish) - 1) & 1
            return is_open == (wish > 0)

        if all(granted(a) or granted(b) for a, b in wishes):   #@ check
            return [plan >> i & 1 for i in range(n)]   #@ good
    return []                                  #@ none
`,
        js: `
function arrangeWindows(n, wishes) {
  for (let plan = 0; plan < 2 ** n; plan++) {  //@ next
    const granted = (wish) => {
      const isOpen = (plan >> (Math.abs(wish) - 1)) & 1;
      return isOpen === (wish > 0 ? 1 : 0);
    };
    if (wishes.every(([a, b]) => granted(a) || granted(b))) {   //@ check
      return Array.from({ length: n }, (_, i) => (plan >> i) & 1);   //@ good
    }
  }
  return [];                                   //@ none
}
`,
        java: `
class Solution {
  static boolean granted(long plan, int wish) {
    boolean isOpen = (plan >> (Math.abs(wish) - 1) & 1) == 1;
    return isOpen == (wish > 0);
  }

  static int[] arrangeWindows(int n, int[][] wishes) {
    for (long plan = 0; plan < 1L << n; plan++) {   //@ next
      boolean fits = true;
      for (int[] w : wishes) {
        if (!granted(plan, w[0]) && !granted(plan, w[1])) fits = false;   //@ check
      }
      if (fits) {
        int[] answer = new int[n];             //@ good
        for (int i = 0; i < n; i++) answer[i] = (int) (plan >> i & 1);   //@ good
        return answer;
      }
    }
    return new int[0];                         //@ none
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

bool granted(long long plan, int wish) {
  bool isOpen = plan >> (abs(wish) - 1) & 1;
  return isOpen == (wish > 0);
}

vector<int> arrangeWindows(int n, const vector<vector<int>>& wishes) {
  for (long long plan = 0; plan < 1LL << n; plan++) {   //@ next
    bool fits = true;
    for (const auto& w : wishes) {
      if (!granted(plan, w[0]) && !granted(plan, w[1])) fits = false;   //@ check
    }
    if (fits) {
      vector<int> answer(n);                   //@ good
      for (int i = 0; i < n; i++) answer[i] = plan >> i & 1;   //@ good
      return answer;
    }
  }
  return {};                                   //@ none
}
`,
      },
    },
    {
      id: 'decide-and-follow',
      name: 'Decide one window and follow what it forces',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'Each of the n windows begins a try at most twice, once open and once shut. In each try the arrows are followed, and there are 2 · m of them.',
      idea: [
        'Turn every guest into two arrows. “2 open or 1 shut” says: if 1 is open, this wish fails, so 2 **has to** be open. That is the arrow 1 → 2. In the same way 2 shut forces 1 shut, the arrow -2 → -1.',
        'Open the first window that is not decided and follow the arrows. All that they lead to has to hold as well. If a window would have to be open and shut at once, the beginning was wrong: take all of it back and try the same window shut.',
        'If shut leads to such a clash too, there is no plan. Otherwise all stays decided, and the next free window has its turn.',
      ],
      right: 'If opening a window leads to a clash, it is shut in every plan. The second reason is the important one: when a round ends well, nothing leads out of it any more. A guest with one refused wish has got the other one, because the arrow was followed. So the guests who still wait only talk about free windows, and what was decided will never have to be taken back.',
      use: 'For a few thousand windows. It is easy to write, needs only the arrows and a list, and in most cases it is far quicker than its bound says.',
      views: { arrows: { type: 'graph', label: 'above: open, below (minus): shut', directed: true }, line: { type: 'queue', label: 'forced, arrows not followed yet' } },
      *steps({ n, wishes }) {
        const follows = followsOf(n, wishes), paint = painter(n, wishes), chosen = Array(2 * n).fill(false)
        const done = () => upTo(2 * n).filter((v) => chosen[v])
        const draw = (at, say, tone = {}, paths = {}, line = []) => ({ at, say, vars: {}, arrows: paint({ good: done(), ...tone }, paths), line: { cells: line.map(nameOf) } })
        if (wishes.length) {
          const [a, b] = wishes[0], [p, q] = [point(a), point(b)]
          yield draw('arrows', `The guest “${card(wishes[0])}”: if ${holds(p ^ 1)}, ${must(q)}. That is the arrow ${nameOf(p ^ 1)} → ${b}. ${a === b ? 'Both wishes are the same, so one arrow is enough.' : `And if ${holds(q ^ 1)}, ${must(p)}: ${nameOf(q ^ 1)} → ${a}.`}`, { now: [p ^ 1, q ^ 1], pair: [p, q] }, { now: [[p ^ 1, q], [q ^ 1, p]] })
          if (wishes.length > 1) yield draw('arrows', `Every guest gives such arrows. Wanted is one point of each column, so that no arrow leads from a chosen point to one that is not chosen.`)
        } else yield draw('arrows', 'There are no guests, so there is no arrow either. Every window may stand as it likes.')
        const attempt = function* (first, second) {
          const line = [first]
          chosen[first] = true
          yield draw(second ? 'other' : 'try', second ? `So ${must(first)}. That is the only way left for it.` : `Window ${(first >> 1) + 1} is not decided yet. Try it open, and see what follows.`, { now: [first] }, {}, line)
          for (let k = 0; k < line.length; k++) {
            const v = line[k], fresh = []
            for (const w of follows[v]) {
              if (chosen[w ^ 1]) {
                yield draw('clash', `${w === (v ^ 1) ? `${nameOf(v)} leads to its own opposite` : fresh.includes(w ^ 1) ? `The arrows from ${nameOf(v)} want ${spoken(w ^ 1)} and also ${spoken(w)}` : `${nameOf(v)} wants ${spoken(w)}, but ${must(w ^ 1)} already`}. Both at once cannot be. So ${spoken(first)} was wrong: take back all of this try.`, { bad: [w, w ^ 1] }, { bad: [[v, w], ...(fresh.includes(w ^ 1) ? [[v, w ^ 1]] : [])] }, line.slice(k + 1))
                for (const x of line) chosen[x] = false
                return false
              }
              if (!chosen[w]) { chosen[w] = true; line.push(w); fresh.push(w) }
            }
            if (follows[v].length) yield draw(fresh.length ? ['follow', 'choose'] : 'follow', fresh.length ? `From ${nameOf(v)} ${fresh.length > 1 ? 'arrows lead' : 'an arrow leads'} to ${list(fresh.map(nameOf))}. So ${list(fresh.map(must))} too.` : `${nameOf(v)} leads only to ${list([...new Set(follows[v])].map(nameOf))}, and that is chosen already.`, { now: [v, ...fresh] }, { now: follows[v].map((w) => [v, w]) }, line.slice(k + 1))
          }
          return true
        }
        for (const v of upTo(n).map((i) => 2 * i)) {
          if (chosen[v] || chosen[v ^ 1]) continue
          if (!(yield* attempt(v, false)) && !(yield* attempt(v ^ 1, true))) {
            yield draw('none', `Window ${(v >> 1) + 1} can be neither open nor shut. There is no plan, so the list is empty.`, { bad: [v, v ^ 1] })
            return []
          }
        }
        const answer = upTo(n).map((i) => (chosen[2 * i] ? 1 : 0))
        yield draw('end', `Every window is decided, and no arrow leads from a chosen point to one that is not chosen. The answer is ${answer.join(', ')}.`)
        return answer
      },
      code: {
        python: `
def arrange_windows(n, wishes):
    def point(wish):               # 0, 2, 4 … for open, 1, 3, 5 … for shut
        return 2 * abs(wish) - (2 if wish > 0 else 1)

    follows = [[] for _ in range(2 * n)]
    for a, b in wishes:
        follows[point(a) ^ 1].append(point(b))   #@ arrows
        follows[point(b) ^ 1].append(point(a))   #@ arrows

    chosen = [False] * (2 * n)

    def attempt(first):
        line = [first]
        chosen[first] = True
        for v in line:
            for w in follows[v]:               #@ follow
                if chosen[w ^ 1]:              #@ clash
                    for x in line:             #@ clash
                        chosen[x] = False      #@ clash
                    return False
                if not chosen[w]:
                    chosen[w] = True           #@ choose
                    line.append(w)             #@ choose
        return True

    for v in range(0, 2 * n, 2):
        if chosen[v] or chosen[v + 1]:
            continue
        if attempt(v):                         #@ try
            continue
        if not attempt(v + 1):                 #@ other
            return []                          #@ none
    return [int(chosen[v]) for v in range(0, 2 * n, 2)]   #@ end
`,
        js: `
function arrangeWindows(n, wishes) {
  // 0, 2, 4 … for open, 1, 3, 5 … for shut
  const point = (wish) => 2 * Math.abs(wish) - (wish > 0 ? 2 : 1);
  const follows = Array.from({ length: 2 * n }, () => []);
  for (const [a, b] of wishes) {
    follows[point(a) ^ 1].push(point(b));      //@ arrows
    follows[point(b) ^ 1].push(point(a));      //@ arrows
  }
  const chosen = Array(2 * n).fill(false);

  function attempt(first) {
    const line = [first];
    chosen[first] = true;
    for (const v of line) {
      for (const w of follows[v]) {            //@ follow
        if (chosen[w ^ 1]) {                   //@ clash
          for (const x of line) chosen[x] = false;   //@ clash
          return false;                        //@ clash
        }
        if (!chosen[w]) {
          chosen[w] = true;                    //@ choose
          line.push(w);                        //@ choose
        }
      }
    }
    return true;
  }

  for (let v = 0; v < 2 * n; v += 2) {
    if (chosen[v] || chosen[v + 1]) continue;
    if (attempt(v)) continue;                  //@ try
    if (!attempt(v + 1)) return [];            //@ other none
  }
  return Array.from({ length: n }, (_, i) => (chosen[2 * i] ? 1 : 0));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> follows;
  static boolean[] chosen;

  static int point(int wish) {     // 0, 2, 4 … for open, 1, 3, 5 … for shut
    return 2 * Math.abs(wish) - (wish > 0 ? 2 : 1);
  }

  static boolean attempt(int first) {
    List<Integer> line = new ArrayList<>(List.of(first));
    chosen[first] = true;
    for (int k = 0; k < line.size(); k++) {
      for (int w : follows.get(line.get(k))) { //@ follow
        if (chosen[w ^ 1]) {                   //@ clash
          for (int x : line) chosen[x] = false;   //@ clash
          return false;                        //@ clash
        }
        if (!chosen[w]) {
          chosen[w] = true;                    //@ choose
          line.add(w);                         //@ choose
        }
      }
    }
    return true;
  }

  static int[] arrangeWindows(int n, int[][] wishes) {
    follows = new ArrayList<>();
    for (int v = 0; v < 2 * n; v++) follows.add(new ArrayList<>());
    for (int[] w : wishes) {
      follows.get(point(w[0]) ^ 1).add(point(w[1]));   //@ arrows
      follows.get(point(w[1]) ^ 1).add(point(w[0]));   //@ arrows
    }
    chosen = new boolean[2 * n];

    for (int v = 0; v < 2 * n; v += 2) {
      if (chosen[v] || chosen[v + 1]) continue;
      if (attempt(v)) continue;                //@ try
      if (!attempt(v + 1)) return new int[0];  //@ other none
    }
    int[] answer = new int[n];                 //@ end
    for (int i = 0; i < n; i++) answer[i] = chosen[2 * i] ? 1 : 0;   //@ end
    return answer;                             //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

struct Hut {
  vector<vector<int>> follows;
  vector<bool> chosen;

  bool attempt(int first) {
    vector<int> line{first};
    chosen[first] = true;
    for (size_t k = 0; k < line.size(); k++) {
      for (int w : follows[line[k]]) {         //@ follow
        if (chosen[w ^ 1]) {                   //@ clash
          for (int x : line) chosen[x] = false;   //@ clash
          return false;                        //@ clash
        }
        if (!chosen[w]) {
          chosen[w] = true;                    //@ choose
          line.push_back(w);                   //@ choose
        }
      }
    }
    return true;
  }
};

int point(int wish) {              // 0, 2, 4 … for open, 1, 3, 5 … for shut
  return 2 * abs(wish) - (wish > 0 ? 2 : 1);
}

vector<int> arrangeWindows(int n, const vector<vector<int>>& wishes) {
  Hut hut;
  hut.follows.resize(2 * n);
  hut.chosen.assign(2 * n, false);
  for (const auto& w : wishes) {
    hut.follows[point(w[0]) ^ 1].push_back(point(w[1]));   //@ arrows
    hut.follows[point(w[1]) ^ 1].push_back(point(w[0]));   //@ arrows
  }

  for (int v = 0; v < 2 * n; v += 2) {
    if (hut.chosen[v] || hut.chosen[v + 1]) continue;
    if (hut.attempt(v)) continue;              //@ try
    if (!hut.attempt(v + 1)) return {};        //@ other none
  }
  vector<int> answer(n);                       //@ end
  for (int i = 0; i < n; i++) answer[i] = hut.chosen[2 * i];   //@ end
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'groups-that-hold-together',
      name: 'Find the groups that hold together',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'There are 2 · n points and at most 2 · m arrows. The first walk visits each of them once, the second walk once more.',
      idea: [
        'Points that lead to each other in both directions form a group: all of them hold or none does. So the question is only which **groups** to choose. If a point and its opposite are in the same group, there is no plan.',
        'The groups come out of two walks. The first follows the arrows and writes a point down when nothing new can be reached from it. The second begins with the point written down last and goes against the arrows: whoever it reaches belongs to the same group. These groups are numbered 1, 2, 3 …, and arrows between them only lead to larger numbers.',
        'So for each window compare the numbers of open and shut, and take the **larger** one. Turned arrows need no list of their own: v → w always comes with (opposite of w) → (opposite of v).',
      ],
      right: [
        'Suppose a chosen point x has an arrow to y, and y is not chosen. Then its opposite -y was chosen, so the number of -y is larger than that of y. The arrow -y → -x is there too. So the numbers go up from x to y, on to -y and on to -x.',
        'But then -x has a larger number than x, and we would have taken -x. So every arrow from a chosen point leads to a chosen point, and that means every guest has a wish granted.',
      ],
      use: 'For large inputs, and when only yes or no is asked for: then comparing the group of each point with that of its opposite is all there is to do.',
      views: { arrows: { type: 'graph', label: 'above: open, below: shut, note: group', directed: true }, order: { type: 'row', label: 'order: written down, the last one on the right', index: false } },
      *steps({ n, wishes }) {
        const follows = followsOf(n, wishes), paint = painter(n, wishes), order = [], seen = Array(2 * n).fill(false), group = Array(2 * n).fill(0)
        const notes = () => Object.fromEntries(upTo(2 * n).map((v) => [v, group[v] ? group[v] : '']))
        const draw = (at, say, tone = {}, paths = {}, own = {}) => ({ at, say, vars: {}, arrows: paint(tone, paths, notes()), order: { cells: order.map(nameOf), tone: own } })
        yield draw('arrows', wishes.length ? `Each guest gives two arrows. For “${card(wishes[0])}”: ${nameOf(point(wishes[0][0]) ^ 1)} forces ${wishes[0][1]}, and ${nameOf(point(wishes[0][1]) ^ 1)} forces ${wishes[0][0]}. Which points hold together?` : 'There are no guests, so there are no arrows. Each point is a group of its own.', {}, wishes.length ? { now: [[point(wishes[0][0]) ^ 1, point(wishes[0][1])], [point(wishes[0][1]) ^ 1, point(wishes[0][0])]] } : {})
        for (const start of upTo(2 * n)) {
          const stack = [start], way = []
          let fresh = []
          while (stack.length) {
            const v = stack.pop()
            if (v < 0) {
              if (fresh.length) yield draw('walk', `First walk: ${fresh.length > 1 ? `from ${nameOf(fresh[0])} go along the arrows to a new point, as long as there is one: ${list(fresh.slice(1).map(nameOf))}` : `the next new point is ${nameOf(fresh[0])}`}.`, { gone: order, pair: way }, { now: fresh.slice(1).map((w, k) => [fresh[k], w]) })
              fresh = []
              order.push(~v); way.pop()
              yield draw('close', `${follows[~v].length ? `No arrow of ${nameOf(~v)} leads to a new point any more` : `No arrow leads away from ${nameOf(~v)}`}. So ${nameOf(~v)} is done: write it down${way.length ? ` and go back to ${nameOf(way.at(-1))}` : ''}.`, { gone: order.slice(0, -1), pair: way, now: [~v] }, {}, { now: [order.length - 1] })
            } else if (!seen[v]) { seen[v] = true; fresh.push(...(fresh.length || !way.length ? [v] : [way.at(-1), v])); way.push(v); stack.push(~v, ...follows[v].filter((w) => !seen[w])) }
          }
        }
        let count = 0
        for (const start of [...order].reverse()) {
          if (group[start]) continue
          group[start] = ++count
          const stack = [start], members = [start], used = []
          while (stack.length) { const v = stack.pop(); for (const w of follows[v ^ 1]) if (!group[w ^ 1]) { group[w ^ 1] = count; stack.push(w ^ 1); members.push(w ^ 1); used.push([w ^ 1, v]) } }
          yield draw('group', `${nameOf(start)} was done last${count > 1 ? ' of the rest' : ''}, so it reaches everybody who reaches it. ${members.length > 1 ? `Go against the arrows, to ${list(members.slice(1).map(nameOf))}. These hold together: group ${count}` : `Against the arrows there is nobody without a group. It is group ${count} alone`}.`, { gone: upTo(2 * n).filter((v) => group[v] && group[v] < count), good: members }, { good: used }, { good: members.map((v) => order.indexOf(v)) })
        }
        const answer = []
        for (const i of upTo(n)) {
          const [a, b] = [2 * i, 2 * i + 1]
          if (group[a] === group[b]) {
            yield draw('clash', `${nameOf(a)} and ${nameOf(b)} are both in group ${group[a]}, so each of them forces the other. There is no plan, and the list is empty.`, { bad: [a, b] })
            return []
          }
          const best = group[a] > group[b] ? a : b
          answer.push(best === a ? 1 : 0)
          yield draw('choose', `Window ${i + 1}: open is in group ${group[a]}, shut in group ${group[b]}. Arrows only lead to larger numbers, so take the larger one: ${state(best)}.`, { good: answer.map((x, k) => 2 * k + 1 - x), now: [best] })
        }
        yield draw('choose', `No arrow leads from a chosen point to one that is not chosen, so every guest is content. The answer is ${answer.join(', ')}.`, { good: answer.map((x, k) => 2 * k + 1 - x) })
        return answer
      },
      code: {
        python: `
def arrange_windows(n, wishes):
    def point(wish):               # 0, 2, 4 … for open, 1, 3, 5 … for shut
        return 2 * abs(wish) - (2 if wish > 0 else 1)

    follows = [[] for _ in range(2 * n)]
    for a, b in wishes:
        follows[point(a) ^ 1].append(point(b))   #@ arrows
        follows[point(b) ^ 1].append(point(a))   #@ arrows

    order = []
    seen = [False] * (2 * n)
    for start in range(2 * n):
        stack = [start]
        while stack:
            v = stack.pop()
            if v < 0:
                order.append(~v)               #@ close
            elif not seen[v]:                  #@ walk
                seen[v] = True                 #@ walk
                stack.append(~v)               # comes up again when v is done
                stack += [w for w in follows[v] if not seen[w]]

    group = [0] * (2 * n)
    count = 0
    for start in reversed(order):              #@ group
        if group[start]:
            continue
        count += 1
        group[start] = count
        stack = [start]
        while stack:
            v = stack.pop()
            for w in follows[v ^ 1]:           # so the opposite of w leads to v
                if not group[w ^ 1]:
                    group[w ^ 1] = count       #@ group
                    stack.append(w ^ 1)

    if any(group[v] == group[v + 1] for v in range(0, 2 * n, 2)):   #@ clash
        return []                              #@ clash
    return [int(group[v] > group[v + 1]) for v in range(0, 2 * n, 2)]   #@ choose
`,
        js: `
function arrangeWindows(n, wishes) {
  // 0, 2, 4 … for open, 1, 3, 5 … for shut
  const point = (wish) => 2 * Math.abs(wish) - (wish > 0 ? 2 : 1);
  const follows = Array.from({ length: 2 * n }, () => []);
  for (const [a, b] of wishes) {
    follows[point(a) ^ 1].push(point(b));      //@ arrows
    follows[point(b) ^ 1].push(point(a));      //@ arrows
  }

  const order = [], seen = Array(2 * n).fill(false);
  for (let start = 0; start < 2 * n; start++) {
    const stack = [start];
    while (stack.length > 0) {
      const v = stack.pop();
      if (v < 0) {
        order.push(~v);                        //@ close
      } else if (!seen[v]) {                   //@ walk
        seen[v] = true;                        //@ walk
        stack.push(~v);                        // comes up again when v is done
        for (const w of follows[v]) if (!seen[w]) stack.push(w);
      }
    }
  }

  const group = Array(2 * n).fill(0);
  let count = 0;
  for (const start of order.reverse()) {       //@ group
    if (group[start]) continue;
    group[start] = ++count;
    const stack = [start];
    while (stack.length > 0) {
      const v = stack.pop();
      for (const w of follows[v ^ 1]) {        // so the opposite of w leads to v
        if (group[w ^ 1]) continue;
        group[w ^ 1] = count;                  //@ group
        stack.push(w ^ 1);
      }
    }
  }

  const answer = [];
  for (let v = 0; v < 2 * n; v += 2) {
    if (group[v] === group[v + 1]) return [];  //@ clash
    answer.push(group[v] > group[v + 1] ? 1 : 0);   //@ choose
  }
  return answer;
}
`,
        java: `
import java.util.*;

class Solution {
  static int point(int wish) {     // 0, 2, 4 … for open, 1, 3, 5 … for shut
    return 2 * Math.abs(wish) - (wish > 0 ? 2 : 1);
  }

  static int[] arrangeWindows(int n, int[][] wishes) {
    List<List<Integer>> follows = new ArrayList<>();
    for (int v = 0; v < 2 * n; v++) follows.add(new ArrayList<>());
    for (int[] w : wishes) {
      follows.get(point(w[0]) ^ 1).add(point(w[1]));   //@ arrows
      follows.get(point(w[1]) ^ 1).add(point(w[0]));   //@ arrows
    }

    List<Integer> order = new ArrayList<>();
    boolean[] seen = new boolean[2 * n];
    Deque<Integer> stack = new ArrayDeque<>();
    for (int start = 0; start < 2 * n; start++) {
      stack.push(start);
      while (!stack.isEmpty()) {
        int v = stack.pop();
        if (v < 0) {
          order.add(~v);                       //@ close
        } else if (!seen[v]) {                 //@ walk
          seen[v] = true;                      //@ walk
          stack.push(~v);                      // comes up again when v is done
          for (int w : follows.get(v)) if (!seen[w]) stack.push(w);
        }
      }
    }

    int[] group = new int[2 * n];
    int count = 0;
    Collections.reverse(order);
    for (int start : order) {                  //@ group
      if (group[start] > 0) continue;
      group[start] = ++count;
      stack.push(start);
      while (!stack.isEmpty()) {
        int v = stack.pop();
        for (int w : follows.get(v ^ 1)) {     // so the opposite of w leads to v
          if (group[w ^ 1] > 0) continue;
          group[w ^ 1] = count;                //@ group
          stack.push(w ^ 1);
        }
      }
    }

    int[] answer = new int[n];
    for (int i = 0; i < n; i++) {
      if (group[2 * i] == group[2 * i + 1]) return new int[0];   //@ clash
      answer[i] = group[2 * i] > group[2 * i + 1] ? 1 : 0;   //@ choose
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int point(int wish) {              // 0, 2, 4 … for open, 1, 3, 5 … for shut
  return 2 * abs(wish) - (wish > 0 ? 2 : 1);
}

vector<int> arrangeWindows(int n, const vector<vector<int>>& wishes) {
  vector<vector<int>> follows(2 * n);
  for (const auto& w : wishes) {
    follows[point(w[0]) ^ 1].push_back(point(w[1]));   //@ arrows
    follows[point(w[1]) ^ 1].push_back(point(w[0]));   //@ arrows
  }

  vector<int> order, stack;
  vector<bool> seen(2 * n, false);
  for (int start = 0; start < 2 * n; start++) {
    stack.push_back(start);
    while (!stack.empty()) {
      int v = stack.back();
      stack.pop_back();
      if (v < 0) {
        order.push_back(~v);                   //@ close
      } else if (!seen[v]) {                   //@ walk
        seen[v] = true;                        //@ walk
        stack.push_back(~v);                   // comes up again when v is done
        for (int w : follows[v]) if (!seen[w]) stack.push_back(w);
      }
    }
  }

  vector<int> group(2 * n, 0);
  int count = 0;
  reverse(order.begin(), order.end());
  for (int start : order) {                    //@ group
    if (group[start]) continue;
    group[start] = ++count;
    stack.push_back(start);
    while (!stack.empty()) {
      int v = stack.back();
      stack.pop_back();
      for (int w : follows[v ^ 1]) {           // so the opposite of w leads to v
        if (group[w ^ 1]) continue;
        group[w ^ 1] = count;                  //@ group
        stack.push_back(w ^ 1);
      }
    }
  }

  vector<int> answer(n);
  for (int i = 0; i < n; i++) {
    if (group[2 * i] == group[2 * i + 1]) return {};   //@ clash
    answer[i] = group[2 * i] > group[2 * i + 1];   //@ choose
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Grants each guest the first wish that is still possible',
      js: `
function arrangeWindows(n, wishes) {
  const state = Array(n + 1).fill(null);
  const holds = (w) => state[Math.abs(w)] === (w > 0 ? 1 : 0);
  for (const [a, b] of wishes) {
    if (holds(a) || holds(b)) continue;
    if (state[Math.abs(a)] === null) state[Math.abs(a)] = a > 0 ? 1 : 0;
    else if (state[Math.abs(b)] === null) state[Math.abs(b)] = b > 0 ? 1 : 0;
    else return [];
  }
  return state.slice(1).map((x) => x ?? 0);
}
`,
    },
    {
      name: 'Never tries a window shut after open has failed',
      js: `
function arrangeWindows(n, wishes) {
  const p = (w) => 2 * Math.abs(w) - (w > 0 ? 2 : 1), out = Array.from({ length: 2 * n }, () => []), on = Array(2 * n).fill(false);
  for (const [a, b] of wishes) { out[p(a) ^ 1].push(p(b)); out[p(b) ^ 1].push(p(a)); }
  for (let v = 0; v < 2 * n; v += 2) {
    if (on[v] || on[v + 1]) continue;
    const line = [v];
    on[v] = true;
    for (const x of line) for (const w of out[x]) { if (on[w ^ 1]) return []; if (!on[w]) { on[w] = true; line.push(w); } }
  }
  return Array.from({ length: n }, (_, i) => (on[2 * i] ? 1 : 0));
}
`,
    },
    {
      name: 'Draws only one of the two arrows for each guest',
      js: `
function arrangeWindows(n, wishes) {
  const p = (w) => 2 * Math.abs(w) - (w > 0 ? 2 : 1), out = Array.from({ length: 2 * n }, () => []), on = Array(2 * n).fill(false);
  for (const [a, b] of wishes) out[p(a) ^ 1].push(p(b));
  const attempt = (v) => {
    const line = [v];
    on[v] = true;
    for (const x of line) for (const w of out[x]) { if (on[w ^ 1]) { for (const y of line) on[y] = false; return false; } if (!on[w]) { on[w] = true; line.push(w); } }
    return true;
  };
  for (let v = 0; v < 2 * n; v += 2) if (!on[v] && !on[v + 1] && !attempt(v) && !attempt(v + 1)) return [];
  return Array.from({ length: n }, (_, i) => (on[2 * i] ? 1 : 0));
}
`,
    },
    {
      name: 'Decides each window on its own, without telling the others',
      js: `
function arrangeWindows(n, wishes) {
  const p = (w) => 2 * Math.abs(w) - (w > 0 ? 2 : 1), out = Array.from({ length: 2 * n }, () => []);
  for (const [a, b] of wishes) { out[p(a) ^ 1].push(p(b)); out[p(b) ^ 1].push(p(a)); }
  const possible = (v) => { const seen = new Set([v]); for (const x of seen) for (const w of out[x]) seen.add(w); return ![...seen].some((x) => seen.has(x ^ 1)); };
  const answer = [];
  for (let v = 0; v < 2 * n; v += 2) {
    if (possible(v)) answer.push(1); else if (possible(v + 1)) answer.push(0); else return [];
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Granting the first wish that comes along', text: 'The first guest would like 1 open and gets it. Now the second needs 2 open and the third needs 2 shut, so one of them goes empty. With 1 shut and 2 open all three would have been content. A window that suits one guest can take the last chance from another, so each decision has to be followed to its end.', wrong: 'Grants each guest the first wish that is still possible', shows: { n: 2, wishes: [[1, 2], [-1, 2], [-1, -2]] } },
    { title: 'Reading an either-or in one direction', text: '“1 open or 2 open” means that 1 shut forces 2 open, and also that 2 shut forces 1 open. With only one of the two arrows, half of what follows is never noticed.', wrong: 'Draws only one of the two arrows for each guest', shows: { n: 2, wishes: [[-2, -1], [2, 2]] } },
    { title: 'Stopping at the first clash', text: 'If open leads to a clash, only one thing is certain: this window is not open. Shut may still be fine. There is no plan only when both lead to a clash.', wrong: 'Never tries a window shut after open has failed', shows: { n: 1, wishes: [[-1, -1]] } },
    { title: 'Asking for each window alone', text: 'Window 1 may be open, and window 2 may be open, but perhaps not both in the same night. What you decide for one window has to count for all that follow.', wrong: 'Decides each window on its own, without telling the others', shows: { n: 2, wishes: [[-1, -2]] } },
    { title: 'A function that calls itself too often', text: 'A chain of 10,000 windows makes a walk 10,000 calls deep, and Python stops long before that. A list for the open way does the same work without calls.' },
  ],
  questions: [
    { q: 'Why does it get so much harder with three wishes for each guest?', a: 'With two wishes a refused one leaves exactly one way out, so everything follows by itself. With three there are still two ways left, and you have to guess again. That problem is called 3-SAT, and nobody knows a method that is quick in every case.' },
    { q: 'What do such rules look like in other tasks?', a: '“Not both” is (not a) or (not b). “If a, then b” is (not a) or b. “Exactly one of two” is two rules: a or b, and (not a) or (not b). “a must hold” is a or a. Whatever can be said with such pairs can be solved like this.' },
    { q: 'Can a point and its opposite reach each other in only one direction?', a: 'Yes, and that is useful to know. If 1 leads to -1, but not back, window 1 has to be shut in every plan. Only when both directions exist there is no plan.' },
    { q: 'Do I get all plans this way?', a: 'No, just one of them. There can be very many: without any guests all 2ⁿ plans are right. To count them is a hard problem, even though finding one is quick.' },
    { q: 'What can I use it for?', a: 'Whenever each thing has two possibilities and pairs exclude each other: labels on a map that may stand left or right of their dot, lessons with two possible hours, or parts that can be built in either way round.' },
  ],
  related: ['strongly-connected-groups', 'can-the-points-be-split-into-two-camps', 'colour-a-map-with-k-colours'],
}
