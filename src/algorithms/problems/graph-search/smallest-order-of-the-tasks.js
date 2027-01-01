const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const factorial = (n) => (n < 2 ? 1 : n * factorial(n - 1))
const count = (n) => n.toLocaleString('en-US')
// The first sample as two lines, each read from left to right
const spotsOf = (rules) => (JSON.stringify(rules) === '[[3,1],[4,0],[1,5],[2,4]]' ? [[2, 0], [1, 0.5], [0, 0], [0, 0.5], [1, 0], [2, 0.5]] : undefined)
// How many scenes can be shot at all: fewer than n when the rules run in a circle
function reachable(n, rules) {
  const later = Array.from({ length: n }, () => []), needs = Array(n).fill(0)
  for (const [a, b] of rules) { later[a].push(b); needs[b]++ }
  const free = upTo(n).filter((i) => !needs[i])
  for (const x of free) for (const y of later[x]) if (--needs[y] === 0) free.push(y)
  return free.length
}

export default {
  rank: 437,
  title: 'The smallest valid order of tasks',
  known: ['lexicographically smallest topological order'],
  also: ['smallest topological sort', 'topological sort with a heap', 'dictionary order'],
  level: 'medium',
  sections: ['heaps'],
  tags: ['topological order', 'heap', 'greedy', 'graph'],
  topics: ['topological-sort', 'heaps'],
  about: 'A film is shot scene by scene, and some scenes have to wait for others. Of all allowed orders, find the first one in the dictionary.',

  task: [
    'A film has `n` scenes, numbered from 0 to `n - 1`. They are shot one after the other. A rule `[a, b]` says that scene `a` has to be shot before scene `b`: the castle has to stand before it burns down.',
    'Usually many orders are allowed. The director wants the **smallest** one. Two orders are compared place by place from the left, like words in a dictionary: at the first place where they differ, the one with the smaller number wins, and nothing behind it counts.',
    'Return the smallest order that breaks no rule. The rules never run in a circle, so there always is one.',
  ],
  call: {
    name: 'smallestOrder',
    takes: {
      n: { type: 'int', label: 'Scenes', min: 1, max: 20000, most: 7 },
      rules: { type: 'int[][]', label: 'Rules (first, later)', min: 0, max: 19999, least: 0, upTo: 20000, most: 9 },
    },
    gives: 'int[]',
    valid({ n, rules }) {
      if (rules.some((r) => r.length !== 2)) return 'Each rule needs two scenes, such as [0, 3].'
      const far = rules.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no scene ${far}. With ${n} scenes the last one is ${n - 1}.`
      if (reachable(n, rules) < n) return 'These rules run in a circle, so no order is possible.'
    },
  },
  examples: [
    { in: { n: 6, rules: [[3, 1], [4, 0], [1, 5], [2, 4]] }, out: [2, 3, 1, 4, 0, 5], why: 'Only 2 and 3 can be the first, so 2 it is. Then 3 or 4 can follow, and 3 is smaller. The row 2, 4, 0, 3, 1, 5 is allowed too, but larger at its second place.' },
    { in: { n: 5, rules: [[2, 1], [1, 0]] }, out: [2, 1, 0, 3, 4], why: 'After 2 the way is free for 1, and after 1 for 0. Both are smaller than 3 and 4, so those two wait, although they could have started at once.' },
    { in: { n: 4, rules: [[3, 0]] }, out: [1, 2, 3, 0], why: 'Scene 0 waits for 3. Putting 3 first to have 0 early would be worse: the first place would hold a 3 and not a 1.' },
  ],
  limits: [
    { is: '1 to 20,000 scenes', so: 'Looking through all scenes for each place in the order would be up to 400 million steps.' },
    { is: '0 to 20,000 rules', so: 'Look at each rule a fixed number of times, not once for every scene.' },
    { is: 'The same rule may be there twice', met: ({ rules }) => new Set(rules.map(String)).size < rules.length },
  ],
  hints: [
    'What has to be true of a scene that stands at the very first place? Several may qualify. Which one do you want there?',
    'Could you regret that choice later on? Ask yourself whether taking a scene that is free can ever block another one.',
    'After each scene you need the smallest of those that are free now, and new ones keep joining. Which structure hands out the smallest again and again?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'a rule is an arrow: first this, later that', directed: true }, one: { type: 'row', label: 'one order' }, other: { type: 'row', label: 'another order' } },
    *steps({ n, rules }) {
      const nodes = upTo(n), pos = spotsOf(rules), first = [2, 4, 0, 3, 1, 5], best = [2, 3, 1, 4, 0, 5]
      const draw = (say, one, other, tone = {}, a = {}, b = {}, paths = {}) => ({ say, graph: { nodes, edges: rules, pos, tone, paths }, one: { cells: one, tone: a }, other: { cells: other, tone: b } })
      yield draw('Six scenes and four rules. The arrow from 3 to 1 says: shoot 3 before 1.', [], [], { pair: [3, 1] }, {}, {}, { pair: [[3, 1]] })
      yield draw('Here every scene comes after the ones it needs, so this order is allowed.', first, [], {}, { pair: nodes }, {}, { pair: rules })
      yield draw('This one is allowed as well. Which of the two is smaller?', first, best, {}, { pair: nodes }, { pair: nodes }, { pair: rules })
      yield draw('Compare from the left. Place 0 is the same. At place 1 there is a 4 above and a 3 below, so the lower row is smaller.', first, best, {}, { gone: [0], bad: [1] }, { gone: [0], good: [1] })
      yield draw('That the upper row has scene 0 much earlier does not count. The first difference has decided already.', first, best, {}, { gone: [0], bad: [2] }, { gone: [0], good: [1] })
      yield draw('And 2, 3, 0 as a beginning is not allowed: 0 needs 4, and 4 has not been shot yet.', [2, 3, 0], best, { bad: [4, 0] }, { bad: [2] }, {}, { bad: [[4, 0]] })
      yield draw('No allowed order is smaller than 2, 3, 1, 4, 0, 5. This row is what you return.', [], best, { good: nodes }, {}, { good: nodes })
    },
  },
  cases: [
    { name: 'One scene', in: { n: 1, rules: [] } },
    { name: 'No rules', in: { n: 5, rules: [] } },
    { name: 'A chain against the numbers', in: { n: 6, rules: [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4]] } },
    { name: 'The same rule twice', in: { n: 4, rules: [[2, 0], [2, 0], [1, 3]] } },
    { name: 'A small scene behind the largest one', in: { n: 6, rules: [[5, 0], [0, 1]] } },
    { name: 'A new scene is smaller than the others', in: { n: 7, rules: [[1, 0], [0, 2], [3, 5]] } },
    { name: 'One scene needs all the others', in: { n: 6, rules: [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0]] } },
    { name: 'Two chains that cross in number', in: { n: 6, rules: [[4, 1], [1, 3], [2, 5], [5, 0]] } },
    { name: 'A scene has to pass two others at once', in: { n: 7, rules: [[4, 1], [3, 4], [6, 0]] } },
    { name: 'Neighbours that cannot be swapped', in: { n: 5, rules: [[3, 2], [3, 0], [4, 1], [0, 2]] } },
  ],
  large: [2000, 20000],
  random(r, n) {
    if (n) { const mix = r.shuffle(upTo(n)); return { n, rules: r.list(n, () => { const a = r.int(0, n - 2); return [mix[a], mix[r.int(a + 1, Math.min(n - 1, a + 50))]] }) } }
    n = r.int(2, 7)
    const mix = r.shuffle(upTo(n)), rules = []
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (rules.length < 8 && r.chance(0.3)) rules.push([mix[a], mix[b]])
    return { n, rules: r.shuffle(rules) }
  },
  worst: (n) => ({ n, rules: Array.from({ length: n - 1 }, (_, i) => [i + 1, i]) }),

  approaches: [
    {
      id: 'read-the-dictionary',
      name: 'Go through all orders like a dictionary',
      time: 'O(m · n!)', space: 'O(n)',
      cost: 'There can be as many as 1 · 2 · 3 · … · n orders to look at, each held against the m rules. For 6 scenes that is 720, for 12 already 479 million.',
      idea: [
        'Write down all orders of the scenes the way a dictionary would: first all that begin with 0, then all that begin with 1, and so on. The first one is `0, 1, 2, …`, the last one the same row backwards.',
        'Take them one after the other and check the rules. The first order that breaks none is the answer, because all smaller ones stand before it and have been thrown out.',
      ],
      right: 'The dictionary holds every order, sorted from the smallest to the largest. Whatever is passed over breaks a rule. So the first allowed order has nothing allowed in front of it, and that is exactly what smallest means.',
      use: 'To see what smallest means, and to check a faster solution on small films of up to 8 scenes.',
      views: { graph: { type: 'graph', label: 'scenes and rules', directed: true }, order: { type: 'row', label: 'the order that is looked at' } },
      *steps({ n, rules }) {
        const nodes = upTo(n), pos = spotsOf(rules), front = []
        let tried = 0
        const row = (rest) => [...front, ...rest, ...nodes.filter((x) => !front.includes(x) && !rest.includes(x))]
        yield { at: 'begin', say: `Begin with the smallest order there is: ${row([]).join(', ')}. Then go on until one breaks no rule.`, graph: { nodes, edges: rules, pos }, order: { cells: row([]) } }
        while (front.length < n) {
          for (const x of nodes) {
            if (front.includes(x)) continue
            const broken = rules.find(([a, b]) => b === x && !front.includes(a))
            if (!broken) { front.push(x); break }
            const cells = row([x]), same = factorial(n - front.length - 1)
            tried += same
            yield { at: ['check', 'next'], say: `${cells.join(', ')}: ${x} comes before ${broken[0]}, against a rule. ${same > 2 ? `So do all ${count(same)} orders that begin with ${cells.slice(0, front.length + 1).join(', ')}.` : same > 1 ? 'The next one does the same.' : 'Take the next order.'}`, vars: { tried: count(tried) }, graph: { nodes, edges: rules, pos, tone: { bad: broken }, paths: { bad: [broken] } }, order: { cells, tone: { kept: front.map((_, i) => i), bad: [front.length, cells.indexOf(broken[0])] } } }
          }
        }
        yield { at: 'end', say: `${front.join(', ')} breaks no rule. ${tried ? `The ${count(tried)} orders before it all broke one` : 'It is the very first one'}, so this is the smallest.`, vars: { tried: count(tried) }, graph: { nodes, edges: rules, pos, tone: { good: nodes }, paths: { good: rules } }, order: { cells: [...front], tone: { good: nodes } } }
        return front
      },
      code: {
        python: `
from itertools import permutations

def smallest_order(n, rules):
    for order in permutations(range(n)):       #@ begin next
        place = [0] * n
        for i, scene in enumerate(order):
            place[scene] = i
        if all(place[a] < place[b] for a, b in rules):   #@ check
            return list(order)                 #@ end
`,
        js: `
function smallestOrder(n, rules) {
  const order = Array.from({ length: n }, (_, i) => i);   //@ begin
  while (breaksRule(order, rules)) nextOrder(order);      //@ next
  return order;                                //@ end
}

function breaksRule(order, rules) {
  const place = [];
  order.forEach((scene, i) => { place[scene] = i; });
  return rules.some(([a, b]) => place[a] > place[b]);     //@ check
}

// The order that follows in the dictionary
function nextOrder(order) {
  let i = order.length - 2;
  while (order[i] > order[i + 1]) i--;
  let j = order.length - 1;
  while (order[j] < order[i]) j--;
  [order[i], order[j]] = [order[j], order[i]];
  order.push(...order.splice(i + 1).reverse());
}
`,
        java: `
class Solution {
  static int[] smallestOrder(int n, int[][] rules) {
    int[] order = new int[n];
    for (int i = 0; i < n; i++) order[i] = i;  //@ begin
    while (breaksRule(order, rules)) nextOrder(order);   //@ next
    return order;                              //@ end
  }

  static boolean breaksRule(int[] order, int[][] rules) {
    int[] place = new int[order.length];
    for (int i = 0; i < order.length; i++) place[order[i]] = i;
    for (int[] rule : rules) {
      if (place[rule[0]] > place[rule[1]]) return true;  //@ check
    }
    return false;
  }

  // The order that follows in the dictionary
  static void nextOrder(int[] order) {
    int i = order.length - 2;
    while (order[i] > order[i + 1]) i--;
    int j = order.length - 1;
    while (order[j] < order[i]) j--;
    swap(order, i, j);
    for (int a = i + 1, b = order.length - 1; a < b; a++, b--) swap(order, a, b);
  }

  static void swap(int[] order, int a, int b) {
    int scene = order[a];
    order[a] = order[b];
    order[b] = scene;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool breaksRule(const vector<int>& order, const vector<vector<int>>& rules) {
  vector<int> place(order.size());
  for (int i = 0; i < (int)order.size(); i++) place[order[i]] = i;
  for (const auto& rule : rules) {
    if (place[rule[0]] > place[rule[1]]) return true;    //@ check
  }
  return false;
}

vector<int> smallestOrder(int n, const vector<vector<int>>& rules) {
  vector<int> order(n);
  for (int i = 0; i < n; i++) order[i] = i;    //@ begin
  while (breaksRule(order, rules)) {
    next_permutation(order.begin(), order.end());        //@ next
  }
  return order;                                //@ end
}
`,
      },
    },
    {
      id: 'smallest-free-scene',
      name: 'Fill each place with the smallest free scene',
      time: 'O(n² + m)', space: 'O(n + m)',
      cost: 'Each of the n places costs a walk over up to n scenes. The m rules are counted once and crossed off once.',
      idea: [
        'Look back at the dictionary. Once a beginning broke no rule, it could always be finished, and never had to be given up. So build the order from the left and keep what you have: at the first place the smallest scene that may stand there, then the same for the second place, and so on.',
        'A scene is allowed when everything it needs has been shot: it is **free**. Keep a number for each scene, how many of its rules are still open. Go from scene 0 upwards until you meet one with the number 0. Write it down and lower the number of all that were waiting for it.',
      ],
      right: 'A scene that is not free cannot stand at this place, and all free ones with a larger number would make the order larger right here. No later place can make up for that. It is no dead end either: shooting a free scene blocks nobody, so the rest can still be finished. That is why no place ever has to be changed again.',
      use: 'For a few hundred scenes, when you want to do without a heap. The walks always add up to n · (n + 1) / 2 looks, whatever the rules are.',
      views: { graph: { type: 'graph', label: 'scenes and rules', directed: true }, needs: { type: 'row', label: 'for each scene: how many rules are open' }, order: { type: 'row', label: 'the order so far' } },
      *steps({ n, rules }) {
        const nodes = upTo(n), pos = spotsOf(rules), later = nodes.map(() => []), needs = Array(n).fill(0), order = [], crossed = []
        for (const [a, b] of rules) { later[a].push(b); needs[b]++ }
        const draw = (at, say, tone = {}, now = []) => ({
          at, say,
          graph: { nodes, edges: rules, pos, tone: { kept: order, ...tone }, paths: { gone: crossed, now } },
          needs: { cells: needs.map((x, i) => (order.includes(i) ? '-' : x)), tone: { kept: order, ...tone } },
          order: { cells: order, tone: { [at === 'end' ? 'good' : 'kept']: order.map((_, i) => i), ...(at === 'take' && { now: [order.length - 1] }) } },
        })
        yield draw('count', 'Wanted is the smallest order. First count for each scene how many rules hold it back, that is how many arrows end at it.')
        while (order.length < n) {
          const waits = []
          let x = 0
          while (order.includes(x) || needs[x] > 0) { if (!order.includes(x)) waits.push(x); x++ }
          order.push(x)
          yield draw('take', `Place ${order.length - 1}: go up from scene 0. ${waits.length ? `${list(waits)} ${waits.length > 1 ? 'have' : 'has'} to wait, ${x} is free` : `${x} is free`}. No smaller one can stand here, so write down ${x}.`, { bad: waits, now: [x] })
          if (!later[x].length) continue
          const met = [...new Set(later[x])]
          for (const y of later[x]) { needs[y]--; crossed.push([x, y]) }
          const free = met.filter((y) => !needs[y]), still = met.filter((y) => needs[y])
          yield draw('cross', `Scene ${x} is shot, so its arrows are gone. ${free.length ? `${list(free)} ${free.length > 1 ? 'are' : 'is'} free now.` : ''}${free.length && still.length ? ' ' : ''}${still.length ? `${list(still)} still ${still.length > 1 ? 'wait' : 'waits'} for another one.` : ''}`, { pair: free, bad: still }, met.map((y) => [x, y]))
        }
        yield draw('end', `All ${n} places are filled, each with the smallest number that was possible there.`, { good: nodes })
        return order
      },
      code: {
        python: `
def smallest_order(n, rules):
    later = [[] for _ in range(n)]             #@ count
    needs = [0] * n                            #@ count
    for a, b in rules:
        later[a].append(b)                     #@ count
        needs[b] += 1                          #@ count

    order = []
    done = [False] * n
    while len(order) < n:
        scene = 0                              #@ take
        while done[scene] or needs[scene] > 0: #@ take
            scene += 1                         #@ take
        done[scene] = True                     #@ take
        order.append(scene)                    #@ take
        for other in later[scene]:             #@ cross
            needs[other] -= 1                  #@ cross
    return order                               #@ end
`,
        js: `
function smallestOrder(n, rules) {
  const later = Array.from({ length: n }, () => []);     //@ count
  const needs = Array(n).fill(0);              //@ count
  for (const [a, b] of rules) {
    later[a].push(b);                          //@ count
    needs[b]++;                                //@ count
  }

  const order = [];
  const done = Array(n).fill(false);
  while (order.length < n) {
    let scene = 0;                             //@ take
    while (done[scene] || needs[scene] > 0) {  //@ take
      scene++;                                 //@ take
    }
    done[scene] = true;                        //@ take
    order.push(scene);                         //@ take
    for (const other of later[scene]) {        //@ cross
      needs[other]--;                          //@ cross
    }
  }
  return order;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] smallestOrder(int n, int[][] rules) {
    List<List<Integer>> later = new ArrayList<>();       //@ count
    for (int i = 0; i < n; i++) later.add(new ArrayList<>());
    int[] needs = new int[n];                  //@ count
    for (int[] rule : rules) {
      later.get(rule[0]).add(rule[1]);         //@ count
      needs[rule[1]]++;                        //@ count
    }

    int[] order = new int[n];
    boolean[] done = new boolean[n];
    for (int place = 0; place < n; place++) {
      int scene = 0;                           //@ take
      while (done[scene] || needs[scene] > 0) {          //@ take
        scene++;                               //@ take
      }
      done[scene] = true;                      //@ take
      order[place] = scene;                    //@ take
      for (int other : later.get(scene)) {     //@ cross
        needs[other]--;                        //@ cross
      }
    }
    return order;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> smallestOrder(int n, const vector<vector<int>>& rules) {
  vector<vector<int>> later(n);                //@ count
  vector<int> needs(n, 0);                     //@ count
  for (const auto& rule : rules) {
    later[rule[0]].push_back(rule[1]);         //@ count
    needs[rule[1]]++;                          //@ count
  }

  vector<int> order;
  vector<bool> done(n, false);
  while ((int)order.size() < n) {
    int scene = 0;                             //@ take
    while (done[scene] || needs[scene] > 0) {  //@ take
      scene++;                                 //@ take
    }
    done[scene] = true;                        //@ take
    order.push_back(scene);                    //@ take
    for (int other : later[scene]) {           //@ cross
      needs[other]--;                          //@ cross
    }
  }
  return order;                                //@ end
}
`,
      },
    },
    {
      id: 'heap-of-free-scenes',
      name: 'Keep the free scenes in a heap',
      time: 'O(m + n log n)', space: 'O(n + m)',
      cost: 'Each scene goes into the heap once and comes out once, for log n steps each time. Each of the m rules is counted once and crossed off once.',
      idea: [
        'The slow part was the search: at every place the same waiting scenes were looked at again. But only a scene whose last rule was crossed off can become free, and that is noticed on the spot.',
        'So collect the free scenes, and from this collection always take the smallest. A **heap** does that: its smallest number lies on top, and putting in or taking out costs about log n steps.',
        'A plain queue would not do. It hands out the scene that has waited longest, and here a scene that has just become free may have to go before all others.',
      ],
      right: 'A scene enters the heap at the moment its last open rule is crossed off, and leaves it when it is shot. So the heap always holds all free scenes and no other. Its top is the smallest number that can stand at the next place, and as nothing gets blocked by taking it, place after place gets the best number it could have.',
      use: 'The usual choice. With another comparison in the heap it hands out by any other wish: the shortest task first, or the most urgent one.',
      views: { graph: { type: 'graph', label: 'scenes and rules', directed: true }, free: { type: 'heap', label: 'heap of free scenes, the smallest on top' }, order: { type: 'row', label: 'the order so far' } },
      *steps({ n, rules }) {
        const nodes = upTo(n), pos = spotsOf(rules), later = nodes.map(() => []), needs = Array(n).fill(0), order = [], crossed = [], heap = []
        for (const [a, b] of rules) { later[a].push(b); needs[b]++ }
        const swap = (i, j) => { [heap[i], heap[j]] = [heap[j], heap[i]] }
        const push = (x) => { heap.push(x); for (let i = heap.length - 1; i && heap[i] < heap[(i - 1) >> 1]; i = (i - 1) >> 1) swap(i, (i - 1) >> 1) }
        const pop = () => {
          const top = heap[0], last = heap.pop()
          if (heap.length) { heap[0] = last; for (let i = 0, k; (k = 2 * i + 1) < heap.length; i = k) { if (k + 1 < heap.length && heap[k + 1] < heap[k]) k++; if (heap[i] <= heap[k]) break; swap(i, k) } }
          return top
        }
        const draw = (at, say, tone = {}, now = [], hot = []) => ({
          at, say,
          graph: { nodes, edges: rules, pos, tone: { kept: order, pair: heap, ...tone }, paths: { gone: crossed, now } },
          free: { cells: heap, tone: { pair: heap.map((_, i) => i), now: hot.map((x) => heap.indexOf(x)) } },
          order: { cells: order, tone: { [at === 'end' ? 'good' : 'kept']: order.map((_, i) => i), ...(at === 'take' && { now: [order.length - 1] }) } },
        })
        yield draw('count', 'Wanted is the smallest order. Count for each scene how many arrows end at it. Only those with none can begin.')
        for (const x of nodes) if (!needs[x]) push(x)
        yield draw('fill', `${list(heap)} ${heap.length > 1 ? 'need' : 'needs'} nothing, so ${heap.length > 1 ? 'they go' : 'it goes'} into the heap. The smallest lies on top.`)
        while (heap.length) {
          const x = pop()
          order.push(x)
          yield draw('take', `Take ${x} from the top. ${heap.length ? `${list([...heap].sort((a, b) => a - b))} could go here too, but would make the order larger.` : 'It is the only free scene, so there is no choice.'}`, { now: [x] })
          for (const y of later[x]) {
            needs[y]--
            crossed.push([x, y])
            if (needs[y]) { yield draw('cross', `Cross off the arrow from ${x} to ${y}. Scene ${y} still waits for another one, so it stays out.`, { bad: [y] }, [[x, y]]); continue }
            push(y)
            yield draw(['cross', 'free'], `Cross off the arrow from ${x} to ${y}. Now ${y} is free and goes into the heap. ${heap.length === 1 ? 'It is alone in there.' : heap[0] === y ? `It is smaller than all that wait, so it moves to the top.` : `${heap[0]} is smaller and stays on top.`}`, { now: [y] }, [[x, y]], [y])
          }
        }
        yield draw('end', `The heap is empty and all ${n} scenes are written down: ${order.join(', ')}.`, { good: nodes })
        return order
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def smallest_order(n, rules):
    later = [[] for _ in range(n)]             #@ count
    needs = [0] * n                            #@ count
    for a, b in rules:
        later[a].append(b)                     #@ count
        needs[b] += 1                          #@ count

    free = [scene for scene in range(n) if needs[scene] == 0]   #@ fill
    heapify(free)                              #@ fill
    order = []
    while free:
        scene = heappop(free)                  #@ take
        order.append(scene)                    #@ take
        for other in later[scene]:
            needs[other] -= 1                  #@ cross
            if needs[other] == 0:              #@ cross
                heappush(free, other)          #@ free
    return order                               #@ end
`,
        js: `
function smallestOrder(n, rules) {
  const later = Array.from({ length: n }, () => []);     //@ count
  const needs = Array(n).fill(0);              //@ count
  for (const [a, b] of rules) {
    later[a].push(b);                          //@ count
    needs[b]++;                                //@ count
  }

  const free = [];
  for (let scene = 0; scene < n; scene++) {
    if (needs[scene] === 0) push(free, scene); //@ fill
  }
  const order = [];
  while (free.length > 0) {
    const scene = pop(free);                   //@ take
    order.push(scene);                         //@ take
    for (const other of later[scene]) {
      needs[other]--;                          //@ cross
      if (needs[other] === 0) push(free, other);         //@ cross free
    }
  }
  return order;                                //@ end
}

function push(heap, x) {
  let i = heap.length;
  heap.push(x);
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heap[up] <= x) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = x;
}

function pop(heap) {
  const top = heap[0], x = heap.pop();
  if (heap.length === 0) return top;
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let kid = 2 * i + 1;
    if (kid + 1 < heap.length && heap[kid + 1] < heap[kid]) kid++;
    if (x <= heap[kid]) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = x;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] smallestOrder(int n, int[][] rules) {
    List<List<Integer>> later = new ArrayList<>();       //@ count
    for (int i = 0; i < n; i++) later.add(new ArrayList<>());
    int[] needs = new int[n];                  //@ count
    for (int[] rule : rules) {
      later.get(rule[0]).add(rule[1]);         //@ count
      needs[rule[1]]++;                        //@ count
    }

    PriorityQueue<Integer> free = new PriorityQueue<>(); //@ fill
    for (int scene = 0; scene < n; scene++) {
      if (needs[scene] == 0) free.add(scene);  //@ fill
    }
    int[] order = new int[n];
    int size = 0;
    while (!free.isEmpty()) {
      int scene = free.poll();                 //@ take
      order[size++] = scene;                   //@ take
      for (int other : later.get(scene)) {
        needs[other]--;                        //@ cross
        if (needs[other] == 0) free.add(other);          //@ cross free
      }
    }
    return order;                              //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<int> smallestOrder(int n, const vector<vector<int>>& rules) {
  vector<vector<int>> later(n);                //@ count
  vector<int> needs(n, 0);                     //@ count
  for (const auto& rule : rules) {
    later[rule[0]].push_back(rule[1]);         //@ count
    needs[rule[1]]++;                          //@ count
  }

  priority_queue<int, vector<int>, greater<int>> free;   //@ fill
  for (int scene = 0; scene < n; scene++) {
    if (needs[scene] == 0) free.push(scene);   //@ fill
  }
  vector<int> order;
  while (!free.empty()) {
    int scene = free.top();                    //@ take
    free.pop();
    order.push_back(scene);                    //@ take
    for (int other : later[scene]) {
      needs[other]--;                          //@ cross
      if (needs[other] == 0) free.push(other); //@ cross free
    }
  }
  return order;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the scene that has waited longest, with a queue',
      js: `
function smallestOrder(n, rules) {
  const later = Array.from({ length: n }, () => []), needs = Array(n).fill(0), order = [];
  for (const [a, b] of rules) { later[a].push(b); needs[b]++; }
  for (let scene = 0; scene < n; scene++) if (!needs[scene]) order.push(scene);
  for (const scene of order) for (const other of later[scene]) if (--needs[other] === 0) order.push(other);
  return order;
}
`,
    },
    {
      name: 'Brings scene 0 as far to the front as possible, then scene 1',
      js: `
function smallestOrder(n, rules) {
  const before = Array.from({ length: n }, () => []), done = Array(n).fill(false), order = [];
  for (const [a, b] of rules) before[b].push(a);
  const shoot = (scene) => {
    if (done[scene]) return;
    done[scene] = true;
    for (const other of before[scene].sort((a, b) => a - b)) shoot(other);
    order.push(scene);
  };
  for (let scene = 0; scene < n; scene++) shoot(scene);
  return order;
}
`,
    },
    {
      name: 'Goes round by round and sorts the free scenes of each round',
      js: `
function smallestOrder(n, rules) {
  const later = Array.from({ length: n }, () => []), needs = Array(n).fill(0), order = [];
  for (const [a, b] of rules) { later[a].push(b); needs[b]++; }
  let round = [];
  for (let scene = 0; scene < n; scene++) if (!needs[scene]) round.push(scene);
  while (round.length) {
    round.sort((a, b) => a - b);
    order.push(...round);
    const next = [];
    for (const scene of round) for (const other of later[scene]) if (--needs[other] === 0) next.push(other);
    round = next;
  }
  return order;
}
`,
    },
    {
      name: 'Swaps neighbours in some allowed order as long as that helps',
      js: `
function smallestOrder(n, rules) {
  const later = Array.from({ length: n }, () => []), needs = Array(n).fill(0), order = [];
  for (const [a, b] of rules) { later[a].push(b); needs[b]++; }
  for (let scene = 0; scene < n; scene++) if (!needs[scene]) order.push(scene);
  for (const scene of order) for (const other of later[scene]) if (--needs[other] === 0) order.push(other);
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i + 1 < n; i++) {
      if (order[i] > order[i + 1] && !later[order[i]].includes(order[i + 1])) { [order[i], order[i + 1]] = [order[i + 1], order[i]]; changed = true; }
    }
  }
  return order;
}
`,
    },
  ],
  mistakes: [
    { title: 'A queue where a heap is needed', text: 'A queue gives an allowed order, but hands out the scenes in the order in which they became free. A small number that becomes free late has to overtake those that wait.', wrong: 'Takes the scene that has waited longest, with a queue', shows: { n: 3, rules: [[1, 0]] } },
    { title: 'Bringing the small numbers forward', text: 'Smallest does not mean that scene 0 stands as early as it can. The row is read from the left, and only the first difference counts. If scene 0 needs 3, then 1 and 2 still go before 3.', wrong: 'Brings scene 0 as far to the front as possible, then scene 1', shows: { n: 3, rules: [[2, 0]] } },
    { title: 'Sorting round by round', text: 'It is tempting to shoot all free scenes, sorted, and then look who is free next. But a scene that becomes free in the middle of a round may be smaller than the rest of this round.', wrong: 'Goes round by round and sorts the free scenes of each round', shows: { n: 4, rules: [[0, 1]] } },
    { title: 'Improving an order by swapping neighbours', text: 'Neighbours without a rule between them may change places, but this gets stuck. If 4 has to stay before 2, then nothing in 4, 2, 3 can be improved by one swap. And yet 3, 4, 2 is smaller: 3 has to pass both at once.', wrong: 'Swaps neighbours in some allowed order as long as that helps', shows: { n: 5, rules: [[0, 1], [1, 3], [4, 2]] } },
  ],
  questions: [
    { q: 'Why can the smallest free task never be a mistake?', a: 'Because a finished task holds nobody back. Everything that was free stays free, so you can go on from any choice. And as the front places count more than all the others together, a larger number at the front can never pay off.' },
    { q: 'How do I get the largest order instead?', a: 'Take the largest free task each time, so turn the comparison in the heap round. The reasoning stays the same, only with larger in the place of smaller.' },
    { q: 'And if each small number should stand as early as possible?', a: 'That is another question with another answer. Build the order from its end: among all tasks that nobody waits for any more, put the one with the largest number at the last place, then go on towards the front.' },
    { q: 'What happens when the rules run in a circle?', a: 'Then the heap runs empty before all tasks are written down, because those in the circle never become free. Compare the length of the order with n, and you know that no order exists.' },
    { q: 'Can the depth-first way give the smallest order too?', a: 'Not in general. It decides about the end of the order first, and there it cannot know which of the free tasks would be the smallest at the front. Counting open rules works from the front, which is the side that counts.' },
  ],
  related: ['which-tasks-can-start-now', 'order-tasks-by-what-they-need', 'fewest-rounds-for-all-tasks', 'order-of-letters-from-sorted-words'],
}
