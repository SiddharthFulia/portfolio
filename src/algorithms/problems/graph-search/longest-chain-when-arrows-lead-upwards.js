const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const FIRST = [[5, 6], [1, 2], [3, 5], [2, 3], [0, 4], [4, 7], [0, 3], [2, 5]]
// Time runs from left to right: the long chain above, the short one below
const spotsOf = (links) => (JSON.stringify(links) === JSON.stringify(FIRST) ? [[0, 0.8], [0, 0], [1, 0], [2, 0.4], [1.5, 0.8], [3, 0], [4, 0], [3, 0.8]] : undefined)
const story = (n, links, tone = {}, paths = {}) => ({ nodes: upTo(n), edges: links, pos: spotsOf(links), tone, paths })
const pairs = (chain) => chain.slice(1).map((b, i) => [chain[i], b])
const backFrom = (before, last) => { const chain = [last]; while (before[chain[0]] >= 0) chain.unshift(before[chain[0]]); return chain }
const table = (n, best, before, tone = {}) => ({ rows: [best, before.map((x) => (x < 0 ? '' : x))], top: upTo(n), left: ['length', 'before'], tone })
const both = (xs) => xs.flatMap((x) => [[0, x], [1, x]])

export default {
  rank: 448,
  title: 'The longest chain when arrows lead upwards',
  known: ['longest path in a directed acyclic graph'],
  also: ['longest path with numbered points', 'reconstruct the longest path'],
  level: 'easy',
  sections: ['dp-sequences'],
  tags: ['graph', 'dynamic programming', 'topological order'],
  topics: ['topological-sort', 'graph-traversal', 'graphs'],
  about: 'First the wheel, then the cart, then the coach. Which is the longest row of inventions where each one builds on the one before?',

  task: [
    'A museum shows `n` inventions. They are numbered from 0 to `n - 1` in the order in which they were made. An entry `[a, b]` in `links` says that invention `b` builds on invention `a`. Nothing can build on something that does not exist yet, so `a` is always smaller than `b`.',
    'For a new room the museum wants a chain: a row of inventions in which each one builds directly on the one before it. It should be as long as possible.',
    'Return the numbers of the longest chain, the oldest invention first. If several chains are equally long, any of them is right. A single invention is a chain too.',
  ],
  call: {
    name: 'longestChain',
    takes: {
      n: { type: 'int', label: 'Inventions', min: 1, max: 5000, most: 8 },
      links: { type: 'int[][]', label: 'What builds on what (old, new)', min: 0, max: 4999, least: 0, upTo: 10000, most: 11 },
    },
    gives: 'int[]',
    valid({ n, links }) {
      if (links.some((x) => x.length !== 2)) return 'Each entry needs two inventions, such as [0, 3].'
      const far = links.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no invention ${far}. With ${n} inventions the last one is ${n - 1}.`
      const back = links.find(([a, b]) => a >= b)
      if (back) return `${back[1]} was not made after ${back[0]}, so it cannot build on it. The smaller number comes first.`
    },
  },
  examples: [
    { in: { n: 8, links: FIRST }, out: [1, 2, 3, 5, 6], why: '2 builds on 1, 3 on 2, 5 on 3 and 6 on 5. No chain has six inventions. The newest one, 7, is only at the end of a short chain: 0, 4, 7.' },
    { in: { n: 5, links: [[0, 4], [1, 4], [2, 4], [3, 4]] }, out: [0, 4], why: '4 builds on four others, but these do not build on each other. So 1, 4 or 2, 4 or 3, 4 would be right as well.' },
    { in: { n: 2, links: [] }, out: [0], why: 'Nothing builds on anything, so every chain has just one invention. 1 alone would be right too.' },
  ],
  limits: [
    { is: '1 to 5,000 inventions', so: 'A chain can contain all of them. Trying every chain is hopeless, there can be more than anybody can count.' },
    { is: '0 to 10,000 entries in `links`, in any order', so: 'The list is not sorted. Whoever reads it once from front to back sees some links too early.', met: ({ links }) => links.some(([a], i) => i && a < links[i - 1][0]) },
  ],
  hints: [
    'Ask a smaller question first: how long is the longest chain that ends with invention 5? Of which other answers can it be made?',
    'It is one more than the longest chain of something that 5 builds on. When you work that out, those numbers have to be final. In which order do you go through the inventions?',
    'The length alone is not enough, the museum wants the chain. What do you write down next to each length so that you can find the way back later?',
  ],
  asks: {
    views: { story: { type: 'graph', label: 'an arrow: the new one builds on the old one', directed: true } },
    *steps({ n, links }) {
      const draw = (say, tone, paths) => ({ say, story: story(n, links, tone, paths) })
      yield draw('Eight inventions. The arrow from 1 to 2 says that 2 builds on 1. Every arrow leads from a smaller number to a larger one.', { now: [1, 2] }, { now: [[1, 2]] })
      yield draw('0, 4, 7 is a chain: 4 builds on 0, and 7 builds on 4. It has three inventions.', { pair: [0, 4, 7] }, { pair: [[0, 4], [4, 7]] })
      yield draw('0, 3, 5, 6 is longer, it has four.', { pair: [0, 3, 5, 6] }, { pair: [[0, 3], [3, 5], [5, 6]] })
      yield draw('1, 2, 5, 6 has four as well. But between 2 and 5 there is room for one more.', { pair: [1, 2, 5, 6] }, { pair: [[1, 2], [2, 5], [5, 6]] })
      yield draw('1, 2, 3, 5, 6 has five, and there is no longer one. Return these numbers, the oldest first.', { good: [1, 2, 3, 5, 6] }, { good: pairs([1, 2, 3, 5, 6]) })
    },
  },
  cases: [
    { name: 'One invention', in: { n: 1, links: [] } },
    { name: 'All in one chain, listed backwards', in: { n: 6, links: [[4, 5], [3, 4], [2, 3], [1, 2], [0, 1]] } },
    { name: 'The chain ends before the last one', in: { n: 6, links: [[3, 4], [0, 1], [1, 3], [2, 5]] } },
    { name: 'The newest one builds on nothing', in: { n: 5, links: [[2, 3], [0, 2]] } },
    { name: 'The chain does not begin with 0', in: { n: 6, links: [[4, 5], [0, 5], [1, 3], [3, 4]] } },
    { name: 'A shortcut past every invention', in: { n: 5, links: [[0, 4], [0, 3], [3, 4], [0, 2], [2, 3], [0, 1], [1, 2]] } },
    { name: 'The same link twice', in: { n: 4, links: [[2, 3], [2, 3], [0, 2]] } },
    { name: 'Two chains of the same length', in: { n: 6, links: [[3, 5], [0, 2], [1, 3], [2, 4]] } },
    { name: 'Many sources, one of them is better', in: { n: 6, links: [[4, 5], [3, 5], [2, 5], [0, 3], [1, 5]] } },
  ],
  large: [400, 5000],
  random(r, n) {
    const size = n || r.int(2, 7), links = [], count = size > 1 ? (n ? 2 * size : r.int(1, size + 2)) : 0
    for (let k = 0; k < count; k++) { const a = r.int(0, size - 2); links.push([a, r.int(a + 1, Math.min(size - 1, a + (n ? 40 : 4)))]) }
    return { n: size, links: r.shuffle(links) }
  },
  // One long chain whose links are listed from the end to the front, and as many links that bring nothing
  worst: (n) => ({ n, links: [...upTo(n - 1).reverse().map((a) => [a, a + 1]), ...upTo(Math.max(0, n - 2)).reverse().map((a) => [a, a + 2])] }),
  same: (got, want, { links }) => {
    if (!Array.isArray(got) || got.length !== want.length) return false
    const there = new Set(links.map(String))
    return got.every((b, i) => (i ? there.has(`${got[i - 1]},${b}`) : Number.isInteger(b)))
  },

  approaches: [
    {
      id: 'repeat-until-nothing-grows',
      name: 'Read the links until nothing grows',
      time: 'O(n · m)', space: 'O(n)', growth: false,
      cost: 'm is the number of links. If they are listed in a bad order, each round makes only one more invention right, so it can take n rounds with m links each.',
      idea: [
        'Write a number on each invention: the length of the longest chain found so far that ends there. At the start this is 1, the invention alone.',
        'Now read a link `[a, b]`. If the chain up to `a` and then `b` is longer than what `b` has, `b` gets the larger number. Write next to it that `a` comes `before` it.',
        'Some links are read too early, before the number of `a` has grown. So read the whole list again, until a round changes nothing.',
      ],
      right: 'After the first round all numbers are at least 2 where they should be, after the second at least 3 where they should be, and so on. When a round changes nothing, each number fits to everything it builds on, so all are final. The notes lead back from the largest one to the beginning of its chain.',
      use: 'When you do not see an order in which one round would be enough. For a short list it is quickly written.',
      views: { story: { type: 'graph', label: 'an arrow: the new one builds on the old one', directed: true }, table: { type: 'grid', label: 'longest chain that ends here, and its last step', look: 'table' } },
      *steps({ n, links }) {
        const best = Array(n).fill(1), before = Array(n).fill(-1)
        const kept = () => upTo(n).filter((x) => before[x] >= 0).map((x) => [before[x], x])
        let round = 0, changed = true
        yield { at: 'begin', say: 'Wanted is the longest chain. Each invention alone is a chain of 1.', vars: { round }, story: story(n, links), table: table(n, best, before) }
        while (changed) {
          changed = false
          round++
          let idle = 0
          for (const [a, b] of links) {
            if (best[a] + 1 <= best[b]) { idle++; continue }
            const lead = `Round ${round}. ${idle ? `${idle === 1 ? 'One link changes' : `${idle} links change`} nothing. ` : ''}`
            idle = 0
            changed = true
            best[b] = best[a] + 1
            before[b] = a
            yield { at: ['link', 'grow'], say: `${lead}${b} builds on ${a}, which ends a chain of ${best[a]}. So ${b} gets ${best[b]}, and before it comes ${a}.`, vars: { round }, story: story(n, links, { now: [b], pair: [a] }, { kept: kept(), now: [[a, b]] }), table: table(n, best, before, { now: both([b]), pair: [[0, a]] }) }
          }
          if (!changed) yield { at: 'again', say: `Round ${round} has changed nothing, so all numbers are final.`, vars: { round }, story: story(n, links, {}, { kept: kept() }), table: table(n, best, before) }
        }
        const last = best.indexOf(Math.max(...best)), chain = backFrom(before, last)
        yield { at: 'back', say: `The largest number is ${best[last]}, at ${last}. ${chain.length > 1 ? `Follow the notes back to ${chain[0]} and turn the row round: ${chain.join(', ')}.` : `Nothing comes before it, so the chain is ${last} alone.`}`, vars: { round }, story: story(n, links, { good: chain }, { good: pairs(chain) }), table: table(n, best, before, { good: both(chain) }) }
        return chain
      },
      code: {
        python: `
def longest_chain(n, links):
    best = [1] * n                             #@ begin
    before = [-1] * n
    changed = True
    while changed:                             #@ again
        changed = False
        for a, b in links:                     #@ link
            if best[a] + 1 > best[b]:
                best[b] = best[a] + 1          #@ grow
                before[b] = a                  #@ grow
                changed = True

    at = best.index(max(best))                 #@ back
    chain = []
    while at >= 0:
        chain.append(at)
        at = before[at]                        #@ back
    return chain[::-1]                         #@ back
`,
        js: `
function longestChain(n, links) {
  const best = Array(n).fill(1);               //@ begin
  const before = Array(n).fill(-1);
  let changed = true;
  while (changed) {                            //@ again
    changed = false;
    for (const [a, b] of links) {              //@ link
      if (best[a] + 1 > best[b]) {
        best[b] = best[a] + 1;                 //@ grow
        before[b] = a;                         //@ grow
        changed = true;
      }
    }
  }

  let at = 0;
  for (let i = 1; i < n; i++) if (best[i] > best[at]) at = i;      //@ back
  const chain = [];
  while (at >= 0) {
    chain.push(at);
    at = before[at];                           //@ back
  }
  return chain.reverse();                      //@ back
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestChain(int n, int[][] links) {
    int[] best = new int[n], before = new int[n];
    Arrays.fill(best, 1);                      //@ begin
    Arrays.fill(before, -1);
    boolean changed = true;
    while (changed) {                          //@ again
      changed = false;
      for (int[] link : links) {               //@ link
        int a = link[0], b = link[1];
        if (best[a] + 1 > best[b]) {
          best[b] = best[a] + 1;               //@ grow
          before[b] = a;                       //@ grow
          changed = true;
        }
      }
    }

    int at = 0;
    for (int i = 1; i < n; i++) if (best[i] > best[at]) at = i;    //@ back
    int[] chain = new int[best[at]];
    for (int place = chain.length - 1; place >= 0; place--) {
      chain[place] = at;                       //@ back
      at = before[at];                         //@ back
    }
    return chain;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestChain(int n, const vector<vector<int>>& links) {
  vector<int> best(n, 1), before(n, -1);       //@ begin
  bool changed = true;
  while (changed) {                            //@ again
    changed = false;
    for (auto& link : links) {                 //@ link
      int a = link[0], b = link[1];
      if (best[a] + 1 > best[b]) {
        best[b] = best[a] + 1;                 //@ grow
        before[b] = a;                         //@ grow
        changed = true;
      }
    }
  }

  int at = max_element(best.begin(), best.end()) - best.begin();   //@ back
  vector<int> chain;
  while (at >= 0) {
    chain.push_back(at);
    at = before[at];                           //@ back
  }
  reverse(chain.begin(), chain.end());         //@ back
  return chain;
}
`,
      },
    },
    {
      id: 'from-the-oldest-to-the-newest',
      name: 'Go from the oldest to the newest',
      time: 'O(n + m)', space: 'O(n + m)', growth: false,
      cost: 'm is the number of links. Each invention is taken once, and at that moment each of its links is looked at once. The way back takes at most n steps.',
      idea: [
        'The rounds were needed because links came too early. But here the numbers already tell the right order: whatever leads to invention `a` begins at a **smaller** number.',
        'So collect for each invention what builds on it, and go through the inventions from 0 upwards. When it is the turn of `a`, everything before it is finished, and its number is final. Hand it on: whoever builds on `a` can have a chain that is one longer.',
        'Whenever a number grows, write down who comes `before`. At the end go to the largest number and follow these notes back. That gives the chain from the end to the front, so turn it round.',
      ],
      right: 'All arrows into `a` come from smaller numbers, and these had their turn before `a`. So when `a` is taken, all of them have handed on their final numbers, and the best one is there. For the same reason the notes always lead to smaller numbers, so the way back comes to an end.',
      use: 'Always when the points come in an order that all arrows follow: dates, floors, sizes, places in a list. Without such an order you have to find one first, by a topological sort.',
      views: { story: { type: 'graph', label: 'an arrow: the new one builds on the old one', directed: true }, table: { type: 'grid', label: 'longest chain that ends here, and its last step', look: 'table' } },
      *steps({ n, links }) {
        const best = Array(n).fill(1), before = Array(n).fill(-1), next = upTo(n).map(() => []), done = []
        for (const [a, b] of links) next[a].push(b)
        const kept = () => upTo(n).filter((x) => before[x] >= 0).map((x) => [before[x], x])
        yield { at: 'begin', say: `Wanted is the longest chain. Each invention alone is a chain of 1. Go through them from the oldest, 0, to the newest, ${n - 1}.`, story: story(n, links), table: table(n, best, before) }
        for (const a of upTo(n)) {
          const more = [...new Set(next[a])].sort((x, y) => x - y), grown = more.filter((b) => best[a] + 1 > best[b]), same = more.filter((b) => !grown.includes(b))
          for (const b of grown) { best[b] = best[a] + 1; before[b] = a }
          const say = more.length ? `${grown.length ? `${list(grown)} build${grown.length > 1 ? '' : 's'} on it and get${grown.length > 1 ? '' : 's'} ${best[a] + 1}.` : ''}${same.length ? `${grown.length ? ' ' : ''}${list(same)} ${same.length > 1 ? 'have' : 'has'} a chain just as long or longer already.` : ''}` : 'Nothing builds on it.'
          yield { at: grown.length ? ['take', 'grow'] : 'take', say: `Take ${a}. Its number is final: the longest chain that ends here has ${best[a]}. ${say}`, story: story(n, links, { kept: [...done], now: [a], good: grown, pair: same }, { kept: kept(), now: grown.map((b) => [a, b]) }), table: table(n, best, before, { kept: both(done), now: both([a]), good: both(grown), pair: both(same) }) }
          done.push(a)
        }
        const last = best.indexOf(Math.max(...best)), chain = backFrom(before, last)
        yield { at: 'last', say: `All numbers are final. The largest is ${best[last]}, so the longest chain ends at ${last}.`, story: story(n, links, { good: [last] }, { kept: kept() }), table: table(n, best, before, { good: [[0, last]] }) }
        yield { at: 'back', say: chain.length > 1 ? `Follow the notes: ${[...chain].reverse().slice(0, 6).join(', then ')}${chain.length > 6 ? ' and so on' : ''}. Turned round, that is the chain ${chain.join(', ')}.` : `Nothing comes before ${last}, so the chain is ${last} alone.`, story: story(n, links, { good: chain }, { good: pairs(chain) }), table: table(n, best, before, { good: both(chain) }) }
        return chain
      },
      code: {
        python: `
def longest_chain(n, links):
    newer = [[] for _ in range(n)]
    for a, b in links:
        newer[a].append(b)

    best = [1] * n                             #@ begin
    before = [-1] * n
    for a in range(n):                         #@ take
        for b in newer[a]:
            if best[a] + 1 > best[b]:
                best[b] = best[a] + 1          #@ grow
                before[b] = a                  #@ grow

    at = best.index(max(best))                 #@ last
    chain = []
    while at >= 0:
        chain.append(at)                       #@ back
        at = before[at]                        #@ back
    return chain[::-1]                         #@ back
`,
        js: `
function longestChain(n, links) {
  const newer = Array.from({ length: n }, () => []);
  for (const [a, b] of links) newer[a].push(b);

  const best = Array(n).fill(1);               //@ begin
  const before = Array(n).fill(-1);
  for (let a = 0; a < n; a++) {                //@ take
    for (const b of newer[a]) {
      if (best[a] + 1 > best[b]) {
        best[b] = best[a] + 1;                 //@ grow
        before[b] = a;                         //@ grow
      }
    }
  }

  let at = 0;
  for (let i = 1; i < n; i++) if (best[i] > best[at]) at = i;      //@ last
  const chain = [];
  while (at >= 0) {
    chain.push(at);                            //@ back
    at = before[at];                           //@ back
  }
  return chain.reverse();                      //@ back
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestChain(int n, int[][] links) {
    List<List<Integer>> newer = new ArrayList<>();
    for (int i = 0; i < n; i++) newer.add(new ArrayList<>());
    for (int[] link : links) newer.get(link[0]).add(link[1]);

    int[] best = new int[n], before = new int[n];
    Arrays.fill(best, 1);                      //@ begin
    Arrays.fill(before, -1);
    for (int a = 0; a < n; a++) {              //@ take
      for (int b : newer.get(a)) {
        if (best[a] + 1 > best[b]) {
          best[b] = best[a] + 1;               //@ grow
          before[b] = a;                       //@ grow
        }
      }
    }

    int at = 0;
    for (int i = 1; i < n; i++) if (best[i] > best[at]) at = i;    //@ last
    int[] chain = new int[best[at]];
    for (int place = chain.length - 1; place >= 0; place--) {      //@ back
      chain[place] = at;                       //@ back
      at = before[at];                         //@ back
    }
    return chain;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestChain(int n, const vector<vector<int>>& links) {
  vector<vector<int>> newer(n);
  for (auto& link : links) newer[link[0]].push_back(link[1]);

  vector<int> best(n, 1), before(n, -1);       //@ begin
  for (int a = 0; a < n; a++) {                //@ take
    for (int b : newer[a]) {
      if (best[a] + 1 > best[b]) {
        best[b] = best[a] + 1;                 //@ grow
        before[b] = a;                         //@ grow
      }
    }
  }

  int at = max_element(best.begin(), best.end()) - best.begin();   //@ last
  vector<int> chain;
  while (at >= 0) {
    chain.push_back(at);                       //@ back
    at = before[at];                           //@ back
  }
  reverse(chain.begin(), chain.end());         //@ back
  return chain;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Reads the links only once, as they are listed',
      js: `
function longestChain(n, links) {
  const best = Array(n).fill(1), before = Array(n).fill(-1);
  for (const [a, b] of links) if (best[a] + 1 > best[b]) { best[b] = best[a] + 1; before[b] = a; }
  const chain = [];
  for (let at = best.indexOf(Math.max(...best)); at >= 0; at = before[at]) chain.push(at);
  return chain.reverse();
}
`,
    },
    {
      name: 'Returns the chain from the end to the front',
      js: `
function longestChain(n, links) {
  const best = Array(n).fill(1), before = Array(n).fill(-1);
  for (const [a, b] of [...links].sort((x, y) => x[0] - y[0])) if (best[a] + 1 > best[b]) { best[b] = best[a] + 1; before[b] = a; }
  const chain = [];
  for (let at = best.indexOf(Math.max(...best)); at >= 0; at = before[at]) chain.push(at);
  return chain;
}
`,
    },
    {
      name: 'Goes back from the newest invention',
      js: `
function longestChain(n, links) {
  const best = Array(n).fill(1), before = Array(n).fill(-1);
  for (const [a, b] of [...links].sort((x, y) => x[0] - y[0])) if (best[a] + 1 > best[b]) { best[b] = best[a] + 1; before[b] = a; }
  const chain = [];
  for (let at = n - 1; at >= 0; at = before[at]) chain.push(at);
  return chain.reverse();
}
`,
    },
    {
      name: 'Notes the last source and not the best one',
      js: `
function longestChain(n, links) {
  const best = Array(n).fill(1), before = Array(n).fill(-1);
  for (const [a, b] of [...links].sort((x, y) => x[0] - y[0])) { best[b] = Math.max(best[b], best[a] + 1); before[b] = a; }
  const chain = [];
  for (let at = best.indexOf(Math.max(...best)); at >= 0; at = before[at]) chain.push(at);
  return chain.reverse();
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the list once as it stands', text: 'If `[3, 5]` stands before `[2, 3]`, 5 is worked out with a number for 3 that is still too small. Go by the numbers of the inventions, not by the order of the list.', wrong: 'Reads the links only once, as they are listed', shows: { n: 3, links: [[1, 2], [0, 1]] } },
    { title: 'Forgetting to turn the chain round', text: 'The notes lead from the newest invention to the oldest. The museum wants to begin with the oldest one.', wrong: 'Returns the chain from the end to the front', shows: { n: 2, links: [[0, 1]] } },
    { title: 'Taking the last number for the longest chain', text: 'The longest chain can end anywhere. The newest invention may build on nothing at all. So look for the largest number first.', wrong: 'Goes back from the newest invention', shows: { n: 3, links: [[0, 1]] } },
    { title: 'Changing the note without the number', text: 'The note belongs to the length. Write it only when the length grows, or the way back leads into a shorter chain.', wrong: 'Notes the last source and not the best one', shows: { n: 4, links: [[0, 1], [1, 3], [2, 3]] } },
  ],
  questions: [
    { q: 'Can I do without the lists?', a: 'Yes. Sort the links by their first number and read them once. All links that lead to `a` begin with a smaller number, so they come before those that begin with `a`. Sorting makes it O(m log m), but the program gets shorter.' },
    { q: 'What if the numbers do not follow the time?', a: 'Then this walk gives wrong answers. Find an order first in which all arrows lead forwards, by a topological sort, and go through the points in that order. The rest stays the same.' },
    { q: 'Why does this not work with circles?', a: 'With a circle a chain could go round for ever and get longer each time. Here that cannot happen: every step leads to a larger number, and there are only n of them.' },
    { q: 'What if each invention had a value, and the most valuable chain is wanted?', a: 'Then begin each number with the value of the invention, and hand on the sum instead of the length. Order, notes and way back are the same. Only the Java code has to collect the chain in a list, because the largest number is no longer its length.' },
    { q: 'How do I find all longest chains?', a: 'Keep every source that gives the best length, not only one. Then start at every invention that has the largest number and follow all its notes back, for instance by a search in depth. There may be a great many of them, so it is often better to count them only.' },
  ],
  related: ['longest-way-through-arrows', 'longest-increasing-subsequence', 'order-tasks-by-what-they-need', 'count-the-ways-through-arrows'],
}
