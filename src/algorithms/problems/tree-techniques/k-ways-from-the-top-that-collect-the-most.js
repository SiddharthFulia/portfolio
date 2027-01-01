const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// Which chambers one reaches directly from each one
function below(above) {
  const kids = above.map(() => [])
  above.forEach((p, i) => kids[p]?.push(i))
  return kids
}
const TREE = { type: 'tree', label: 'below each chamber: its gems' }
const map = (above, gems) => { const kids = below(above), cells = range(0, above.length); return (tone = {}, notes = gems) => ({ cells, kids, root: 0, notes: [...notes], tone }) }
// From a chamber downwards, always on to the one that the list names
const follow = (next, v) => { const way = []; for (; v >= 0; v = next[v]) way.push(v); return way }

// The answer for a long way 0, 2, 4 ... with a side chamber at each place: every side chamber is a piece of its own.
function combed({ gems, k }) {
  const aside = []
  let up = 0
  for (let i = (gems.length - 1) & ~1; i >= 0; i -= 2) {
    const side = gems[i + 1] ?? 0
    aside.push(Math.min(up, side))
    up = Math.max(up, side) + gems[i]
  }
  return sum([...aside, up].sort((a, b) => b - a).slice(0, k))
}

export default {
  rank: 14020,
  title: 'K ways from the top that collect the most',
  also: ['k root to leaf paths with the largest sum', 'choose k leaves with the largest union', 'long path decomposition greedy'],
  level: 'hard',
  sections: ['greedy', 'heaps'],
  parts: { 'tree-techniques': 'tree-dp' },
  tags: ['tree', 'greedy', 'heavy paths', 'sorting'],
  topics: ['trees', 'sorting'],
  about: 'Some divers go down into a cave that branches again and again. Which ways should they take to bring up the most gems?',

  task: [
    'A cave has many chambers. Chamber 0 is the entrance, and from there it only goes down. You get into chamber `i` from chamber `above[i]`, which has a smaller number. For the entrance the list says -1. In chamber `i` lie `gems[i]` gems.',
    '`k` divers go in. Each swims from the entrance down to a chamber from which it goes no further, and picks up all gems on the way. None can turn back to look into a side branch.',
    'What one diver has taken is gone for the others. Return the largest number of gems they can bring up together.',
  ],
  call: {
    name: 'mostGems',
    takes: {
      above: { type: 'int[]', label: 'Chamber above', min: -1, max: 99998, least: 1, upTo: 100000, most: 8 },
      gems: { type: 'int[]', label: 'Gems in it', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 8 },
      k: { type: 'int', label: 'Divers', min: 1, max: 100000 },
    },
    gives: 'long',
    valid({ above, gems }) {
      if (above.length !== gems.length) return 'Both rows need the same length, one entry for each chamber.'
      if (above[0] !== -1) return 'Chamber 0 is the entrance. Write -1 there.'
      const odd = above.findIndex((p, i) => i && (p < 0 || p >= i))
      return odd < 0 ? undefined : `Chamber ${odd} needs a chamber above it with a smaller number.`
    },
  },
  examples: [
    { in: { above: [-1, 0, 0, 1, 1, 2, 2, 3], gems: [3, 9, 2, 1, 5, 1, 6, 6], k: 2 }, out: 27, why: 'One diver takes chambers 0, 1, 3 and 7 with 19 gems. The other one goes through the empty entrance to 2 and 6 and finds 8 more.' },
    { in: { above: [-1, 0, 0, 2, 1], gems: [1, 5, 3, 8, 2], k: 1 }, out: 12, why: 'Chamber 1 looks better from the entrance. But behind chamber 2 lies 3, and 1 + 3 + 8 is more than 1 + 5 + 2.' },
    { in: { above: [-1, 0, 1, 1], gems: [4, 0, 7, 2], k: 5 }, out: 13, why: 'There are only two ways. Three divers find nothing, and all gems are brought up.' },
  ],
  limits: [
    { is: '1 to 100,000 chambers, 1 to 100,000 divers', so: 'To look through the whole cave anew for every diver can take billions of steps.' },
    { is: '`gems[i]` from 0 to 1,000,000,000', so: 'Together up to 100,000,000,000,000. So the sum needs 64 bits.' },
  ],
  hints: [
    'With a single diver you need the richest way down. How do you find it if you begin at the ends of the cave?',
    'Where several branches meet, a diver from above can only go on into one of them. Which one should it be? And what does the next diver find who comes to this chamber later?',
    'So every branch that is not the best one there begins a piece of its own. How many pieces does each diver bring up, and which ones should that be?',
  ],
  asks: {
    views: { tree: TREE },
    *steps({ above, gems }) {
      const tree = map(above, gems), without = (gone) => gems.map((g, i) => (gone.includes(i) ? 0 : g))
      yield { say: 'Eight chambers, and below each one is the number of its gems. It goes down from chamber 0.', tree: tree({ now: [0] }) }
      yield { say: 'The richest way goes through 1 and 3 to chamber 7. It has 3 + 9 + 1 + 6 = 19 gems.', tree: tree({ now: [0, 1, 3, 7] }) }
      yield { say: 'The way to chamber 4 has 17, which is the second most. But 12 of them are gone already, and only 5 are left.', tree: tree({ gone: [0, 1, 3, 7], bad: [4] }, without([0, 1, 3, 7])) }
      yield { say: 'The way to chamber 6 had only 11. From these, 8 are still there. That is better.', tree: tree({ gone: [0, 1, 3, 7], now: [2, 6] }, without([0, 1, 3, 7])) }
      yield { say: 'Two divers bring up 19 + 8 = 27 gems. Return 27.', tree: tree({ good: [0, 1, 3, 7, 2, 6] }) }
    },
  },
  hidden: [
    { name: 'One chamber', in: { above: [-1], gems: [6], k: 1 }, breaks: 'A solution that only looks at pairs of chambers. The entrance is the end as well.' },
    { name: 'More divers than ways', in: { above: [-1, 0, 1, 1, 0], gems: [2, 7, 1, 4, 3], k: 9 }, breaks: 'Reading past the end of the list. There are three ways, and then nothing is left to take.', catches: ['Reads past the end of the list'] },
    { name: 'The best two share nearly everything', in: { above: [-1, 0, 1, 2, 2, 0], gems: [5, 20, 30, 3, 2, 8], k: 2 }, breaks: 'Choosing the two ways that are the best ones alone. The second one brings only 2 new gems, the short way to chamber 5 brings 8.', catches: ['Takes the best ways one by one', 'Adds up whole ways'] },
    { name: 'A rich chamber with nothing behind', in: { above: [-1, 0, 0, 1, 1, 4], gems: [1, 4, 2, 9, 1, 15], k: 1 }, breaks: 'Going on to the chamber that has the most gems itself. In chamber 1 the way through 4 is better than the one to 3.', catches: ['Goes on to the richest next chamber'] },
    { name: 'A long branch without much', in: { above: [-1, 0, 1, 2, 3, 0], gems: [1, 1, 1, 1, 1, 10], k: 1 }, breaks: 'Keeping the deepest branch whole. Here the short one has more gems.', catches: ['Keeps the deepest branch whole'] },
    { name: 'Nothing there', in: { above: [-1, 0, 0, 1], gems: [0, 0, 0, 0], k: 2 }, breaks: 'Asking whether something was found instead of whether there is a way. The answer is 0.' },
    { name: 'Three hundred by chance', size: 300, make: 'random', breaks: 'Every rule of thumb for the choice, in a cave with many branches.', catches: ['Takes the best ways one by one', 'Adds up whole ways', 'Goes on to the richest next chamber'] },
    { name: 'Largest size, one way with side chambers', size: 100000, make: (r, n) => ({ above: range(0, n).map((i) => (i ? i - (i % 2 ? 1 : 2) : -1)), gems: range(0, n).map(() => r.int(1, 1e9)), k: Math.ceil(n / 4) }), want: combed, breaks: 'Looking through the whole cave again for each of 25,000 divers.', catches: ['look-again-for-every-diver'] },
    { name: 'Largest size, one long way', size: 100000, make: (r, n) => ({ above: range(-1, n - 1), gems: Array(n).fill(1e9), k: 2 }), breaks: 'A recursion that goes 100,000 chambers deep. And the sum is far too large for 32 bits.', catches: ['Reads past the end of the list'] },
    { name: 'Largest size, all from the entrance', size: 100000, make: (r, n) => ({ above: range(-1, n - 1).map((p) => Math.min(p, 0)), gems: range(0, n).map(() => r.int(0, 1000)), k: n }), want: ({ gems }) => sum(gems), breaks: 'Looking again for every diver, and reading past the end: there is one way fewer than divers.', catches: ['look-again-for-every-diver'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ above: range(0, n).map((i) => (i ? r.int(Math.max(0, i - 30), i - 1) : -1)), gems: range(0, n).map(() => r.int(0, 1e9)), k: 3 }), breaks: 'Many branches at every depth, and only three divers.' },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), most = r.pick([3, 9, 20])
    return { above: range(0, n).map((i) => (i ? r.int(near ? Math.max(0, i - 3) : 0, i - 1) : -1)), gems: range(0, n).map(() => r.int(0, most)), k: r.chance(0.8) ? r.int(1, Math.ceil(n / 3)) : r.int(1, n + 1) }
  },
  worst: (n) => ({ above: range(0, n).map((i) => (i ? i - (i % 2 ? 1 : 2) : -1)), gems: range(0, n).map((i) => (i * 37) % 101), k: Math.ceil(n / 4) }),

  approaches: [
    {
      id: 'look-again-for-every-diver',
      name: 'Look for the richest way again and again',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'Each diver needs a walk through the whole cave. With 100,000 chambers and 25,000 divers these are 2.5 billion steps.',
      idea: [
        'Send the first diver on the richest way. Then empty all chambers on it, and look for the richest way among what is left. Repeat that `k` times.',
        'For the richest way go through the chambers from the last to the first. Each one has its own gems and the best of what the chambers below it report. Note which one that was, and follow these notes down from the entrance.',
      ],
      right: 'Take any best plan, and follow the richest way down from the entrance as long as some diver of the plan is on it. Where the last one leaves it, send this diver on along it instead. What the others do not touch there is at least as much as what this diver would have found alone. So some best plan contains the richest way, and the same holds for the next diver with what is left.',
      use: 'With only a few divers this is fast enough. It also shows why it is no mistake to choose the best way each time.',
      views: { tree: TREE, found: { type: 'row', label: 'new gems of each diver' } },
      *steps({ above, gems, k }) {
        const tree = map(above, gems), n = above.length, left = [...gems], found = [], gone = []
        let total = 0
        yield { at: 'start', say: `${many(k, 'diver')}. Nothing is taken yet.`, vars: { total }, tree: tree(), found: { cells: [] } }
        for (let diver = 1; diver <= k; diver++) {
          const best = [...left], down = Array(n).fill(-1)
          for (let i = n - 1; i > 0; i--) if (best[i] + left[above[i]] > best[above[i]]) { best[above[i]] = best[i] + left[above[i]]; down[above[i]] = i }
          const way = follow(down, 0)
          total += best[0]
          way.forEach((v) => { left[v] = 0 })
          found.push(best[0])
          const gained = best[0]
          yield { at: ['total', 'empty'], say: gained ? `Diver ${diver} takes the richest way, ${way.join(', ')}, with ${many(gained, 'gem')}. Then these chambers are empty.` : `Diver ${diver} finds nothing any more.`, vars: { diver, total }, tree: tree({ now: way, gone: gone.filter((v) => !way.includes(v)) }, left), found: { cells: found.slice(-8), tone: { now: [Math.min(found.length, 8) - 1] } } }
          for (const v of way) if (!gone.includes(v)) gone.push(v)
        }
        yield { at: 'end', say: `Together that is ${many(total, 'gem')}.`, vars: { total }, tree: tree({ good: gone }), found: { cells: found.slice(-8) } }
        return total
      },
      code: {
        python: `
def most_gems(above, gems, k):
    n = len(above)
    left = gems[:]                                #@ start
    total = 0
    for _ in range(k):
        best = left[:]
        down = [-1] * n
        for i in range(n - 1, 0, -1):
            p = above[i]
            if best[i] + left[p] > best[p]:
                best[p] = best[i] + left[p]
                down[p] = i
        total += best[0]                          #@ total
        v = 0
        while v >= 0:
            left[v] = 0                           #@ empty
            v = down[v]
    return total                                  #@ end
`,
        js: `
function mostGems(above, gems, k) {
  const n = above.length, left = [...gems];       //@ start
  let total = 0;
  for (let diver = 0; diver < k; diver++) {
    const best = [...left], down = Array(n).fill(-1);
    for (let i = n - 1; i > 0; i--) {
      const p = above[i];
      if (best[i] + left[p] > best[p]) {
        best[p] = best[i] + left[p];
        down[p] = i;
      }
    }
    total += best[0];                             //@ total
    for (let v = 0; v >= 0; v = down[v]) {
      left[v] = 0;                                //@ empty
    }
  }
  return total;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long mostGems(int[] above, int[] gems, int k) {
    int n = above.length;
    long[] left = new long[n];
    for (int i = 0; i < n; i++) left[i] = gems[i];
    long total = 0;                               //@ start
    for (int diver = 0; diver < k; diver++) {
      long[] best = left.clone();
      int[] down = new int[n];
      Arrays.fill(down, -1);
      for (int i = n - 1; i > 0; i--) {
        int p = above[i];
        if (best[i] + left[p] > best[p]) {
          best[p] = best[i] + left[p];
          down[p] = i;
        }
      }
      total += best[0];                           //@ total
      for (int v = 0; v >= 0; v = down[v]) {
        left[v] = 0;                              //@ empty
      }
    }
    return total;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long mostGems(const vector<int>& above, const vector<int>& gems, int k) {
  int n = above.size();
  vector<long long> left(gems.begin(), gems.end());    //@ start
  long long total = 0;
  for (int diver = 0; diver < k; diver++) {
    vector<long long> best = left;
    vector<int> down(n, -1);
    for (int i = n - 1; i > 0; i--) {
      int p = above[i];
      if (best[i] + left[p] > best[p]) {
        best[p] = best[i] + left[p];
        down[p] = i;
      }
    }
    total += best[0];                             //@ total
    for (int v = 0; v >= 0; v = down[v]) {
      left[v] = 0;                                //@ empty
    }
  }
  return total;                                   //@ end
}
`,
      },
    },
    {
      id: 'only-the-longest-arm-goes-up',
      name: 'Hand up only the longest arm',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One walk through the chambers and one sort: for 100,000 chambers about 2 million steps, however many divers there are.',
      idea: [
        'All the richest ways can be found in a single walk. Call the most gems on a way from chamber `i` downwards its arm. Go from the last chamber to the first, so that everything below is done before.',
        'Where several arms meet, only the longest one goes on upwards and grows by the gems of the chamber above. Put each of the others aside: nobody can come up from there, so it is a piece for a diver of its own.',
        'In the end the cave is cut into pieces, one for each way down. Sort them and add up the `k` longest.',
      ],
      right: 'The longest piece is the richest way of all. If you empty it, exactly the arms that were put aside along it remain, and the longest of all pieces is the richest way for the next diver. So the sorted pieces are what the divers of the first solution find, one after the other. A piece that hangs on another one is never longer than it, so the way to its beginning has already been taken.',
      use: 'When you choose some ways from the root and what they share counts once. It works as long as no value is below 0.',
      views: { tree: TREE, longest: { type: 'row', label: 'longest arm from below, for each chamber' }, aside: { type: 'row', label: 'pieces put aside' } },
      *steps({ above, gems, k }) {
        const tree = map(above, gems), n = above.length, longest = Array(n).fill(0), from = Array(n).fill(-1), aside = [], done = []
        const row = (tone = {}) => ({ cells: [...longest], tone }), pieces = (tone = {}) => ({ cells: aside.map(([x]) => x), tone })
        yield { at: 'start', say: 'No arm is known yet. Begin with the last chamber.', vars: {}, tree: tree(), longest: row(), aside: pieces() }
        for (let i = n - 1; i > 0; i--) {
          const arm = gems[i] + longest[i], p = above[i], old = longest[p], way = follow(from, i), first = from[p] < 0
          const loser = arm > old || first ? (first ? [] : follow(from, from[p])) : way
          aside.push([Math.min(arm, old), loser])
          if (arm > old || first) from[p] = i
          longest[p] = Math.max(arm, old)
          done.push(...way)
          yield { at: ['arm', 'aside', 'up'], say: `The arm from chamber ${i} has ${longest[i] ? `${gems[i]} + ${longest[i]} = ${arm}` : arm}. ${first ? `It is the first one at ${p}, so it goes up and 0 is put aside.` : arm > old ? `That is more than the ${old} at ${p} so far. So ${old} is put aside.` : `Chamber ${p} already has ${old}, so ${arm} is put aside.`}`, vars: { i, arm }, tree: tree({ now: way, pair: [p], ...(loser !== way && loser.length ? { bad: loser } : {}) }), longest: row({ now: [p] }), aside: pieces({ now: [aside.length - 1] }) }
        }
        aside.push([gems[0] + longest[0], follow(from, 0)])
        yield { at: 'top', say: `The arm that comes out at the entrance has ${gems[0] + longest[0]}. It is a piece too.`, vars: {}, tree: tree({ now: follow(from, 0) }), longest: row({ now: [0] }), aside: pieces({ now: [n - 1] }) }
        aside.sort((a, b) => b[0] - a[0])
        const taken = range(0, Math.min(k, n)), total = sum(taken.map((i) => aside[i][0]))
        yield { at: ['sort', 'end'], say: `Sort the pieces and take the first ${k === 1 ? 'one' : k > n ? `${k}, or all there are` : k}: ${many(total, 'gem')}.`, vars: { total }, tree: tree({ good: taken.flatMap((i) => aside[i][1]) }), longest: row(), aside: pieces({ good: taken }) }
        return total
      },
      code: {
        python: `
def most_gems(above, gems, k):
    n = len(above)
    longest = [0] * n                             #@ start
    aside = []
    for i in range(n - 1, 0, -1):
        arm = gems[i] + longest[i]                #@ arm
        p = above[i]
        aside.append(min(arm, longest[p]))        #@ aside
        longest[p] = max(arm, longest[p])         #@ up
    aside.append(gems[0] + longest[0])            #@ top
    aside.sort(reverse=True)                      #@ sort
    return sum(aside[:k])                         #@ end
`,
        js: `
function mostGems(above, gems, k) {
  const n = above.length;
  const longest = Array(n).fill(0);               //@ start
  const aside = [];
  for (let i = n - 1; i > 0; i--) {
    const arm = gems[i] + longest[i];             //@ arm
    const p = above[i];
    aside.push(Math.min(arm, longest[p]));        //@ aside
    longest[p] = Math.max(arm, longest[p]);       //@ up
  }
  aside.push(gems[0] + longest[0]);               //@ top
  aside.sort((a, b) => b - a);                    //@ sort
  return aside.slice(0, k).reduce((a, b) => a + b, 0);    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long mostGems(int[] above, int[] gems, int k) {
    int n = above.length;
    long[] longest = new long[n], aside = new long[n];    //@ start
    for (int i = n - 1; i > 0; i--) {
      long arm = gems[i] + longest[i];            //@ arm
      int p = above[i];
      aside[i] = Math.min(arm, longest[p]);       //@ aside
      longest[p] = Math.max(arm, longest[p]);     //@ up
    }
    aside[0] = gems[0] + longest[0];              //@ top
    Arrays.sort(aside);                           //@ sort
    long total = 0;
    for (int i = n - 1; i >= Math.max(0, n - k); i--) total += aside[i];
    return total;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long mostGems(const vector<int>& above, const vector<int>& gems, int k) {
  int n = above.size();
  vector<long long> longest(n), aside;            //@ start
  for (int i = n - 1; i > 0; i--) {
    long long arm = gems[i] + longest[i];         //@ arm
    int p = above[i];
    aside.push_back(min(arm, longest[p]));        //@ aside
    longest[p] = max(arm, longest[p]);            //@ up
  }
  aside.push_back(gems[0] + longest[0]);          //@ top
  sort(aside.rbegin(), aside.rend());             //@ sort
  long long total = 0;
  for (int i = 0; i < n && i < k; i++) total += aside[i];
  return total;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    ...[
      ['Takes the best ways one by one', 'const taken = new Set();\n  for (const e of ends.slice(0, k)) for (let v = e; v >= 0 && !taken.has(v); v = above[v]) taken.add(v);\n  return [...taken].reduce((a, v) => a + gems[v], 0);'],
      ['Adds up whole ways', 'return ends.slice(0, k).reduce((a, e) => a + sum[e], 0);'],
    ].map(([name, rest]) => ({
      name,
      js: `
function mostGems(above, gems, k) {
  const sum = [], inner = new Set(above);
  above.forEach((p, i) => { sum[i] = gems[i] + (i ? sum[p] : 0); });
  const ends = above.map((_, i) => i).filter((i) => !inner.has(i)).sort((a, b) => sum[b] - sum[a]);
  ${rest}
}
`,
    })),
    ...[
      ['Goes on to the richest next chamber', 'gems[i] > gems[next[p]]'],
      ['Keeps the deepest branch whole', 'deep[i] > deep[next[p]]'],
    ].map(([name, rule]) => ({
      name,
      js: `
function mostGems(above, gems, k) {
  const n = above.length, next = Array(n).fill(-1), deep = Array(n).fill(1), arm = [...gems], aside = [];
  for (let i = n - 1; i > 0; i--) {
    const p = above[i];
    if (next[p] < 0 || ${rule}) next[p] = i;
    deep[p] = Math.max(deep[p], deep[i] + 1);
  }
  for (let i = n - 1; i >= 0; i--) {
    if (next[i] >= 0) arm[i] += arm[next[i]];
    if (!i || next[above[i]] !== i) aside.push(arm[i]);
  }
  return aside.sort((a, b) => b - a).slice(0, k).reduce((a, b) => a + b, 0);
}
`,
    })),
    {
      name: 'Reads past the end of the list',
      js: `
function mostGems(above, gems, k) {
  const longest = above.map(() => -1), aside = [];
  for (let i = above.length - 1; i >= 0; i--) {
    const arm = gems[i] + Math.max(0, longest[i]), p = above[i];
    if (!i) { aside.push(arm); break; }
    if (longest[p] >= 0) aside.push(Math.min(arm, longest[p]));
    longest[p] = Math.max(arm, longest[p]);
  }
  aside.sort((a, b) => b - a);
  let total = 0;
  for (let i = 0; i < k; i++) total += aside[i];
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Choosing the best ways by themselves', text: 'The second richest way often shares most of its chambers with the first. What they share is taken only once. So compare the ways by what they bring in addition.', wrong: 'Takes the best ways one by one', shows: { above: [-1, 0, 1, 2, 2, 0], gems: [5, 20, 30, 3, 2, 8], k: 2 } },
    { title: 'Looking only one chamber ahead', text: 'The next chamber with the most gems may be followed by nothing. What counts is the whole arm behind it, and that is known only if you begin at the ends.', wrong: 'Goes on to the richest next chamber', shows: { above: [-1, 0, 0, 2, 1], gems: [1, 5, 3, 8, 2], k: 1 } },
    { title: 'Taking k pieces that are not there', text: 'There can be more divers than ways down. Then all pieces are taken and the rest of the divers find nothing. In some languages reading past the end even gives a number without a warning.', wrong: 'Reads past the end of the list', shows: { above: [-1, 0, 1, 1, 0], gems: [2, 7, 1, 4, 3], k: 9 } },
    { title: 'Handing up two arms', text: 'For the longest way between any two nodes of a tree one adds the two best arms of a node. Here nobody swims up again, so a chamber passes on only one arm.' },
  ],
  questions: [
    { q: 'Why does each piece fit together with the others to real ways?', a: 'A piece begins at a side branch of another one. That other piece goes on from there with an arm that was at least as long, and has the chambers above in addition. So in the sorted list it comes first, and its chambers are open when the diver of the side branch comes by. With equal lengths you may choose in this order.' },
    { q: 'What if a chamber could cost something, with a value below 0?', a: 'Then the choice from the top no longer works, because a way through a bad chamber can pay only for two divers together. You need a table for each chamber: the best total with 0, 1, 2 and so on divers in it.' },
    { q: 'Do I have to sort all pieces?', a: 'No. You only need the k longest. A heap with k entries finds them in O(n log k) steps, and a method that splits the list around the k-th value needs O(n) on average.' },
    { q: 'Is this the same as cutting a tree into heavy paths?', a: 'Nearly. There the branch with the most nodes goes on, so that every way to the root crosses few pieces. Here the branch with the most gems goes on, so that the longest pieces are as long as possible.' },
  ],
  related: ['best-choice-when-parents-come-first', 'longest-way-in-a-tree-with-lengths', 'way-from-the-top-to-a-folder'],
}
